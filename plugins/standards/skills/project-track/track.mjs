import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { context } from "./config.mjs";
import { number, plan } from "./policy.mjs";

function api(...args) {
  try {
    const out = execFileSync("gh", ["api", "--hostname", "github.com", ...args], {
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 20000,
    });
    return JSON.parse(out);
  } catch {
    throw Error("GitHub request failed. Check gh account and project access, then preview again");
  }
}

function graph(call, query, variables) {
  return call("graphql", "-f", "query=" + query,
    ...Object.entries(variables).flatMap(([k,v]) => [typeof v === "number" ? "-F" : "-f", k + "=" + v])).data;
}

const fields = `
  id number state __typename
  labels(first:100){nodes{name} pageInfo{hasNextPage}}
  projectItems(first:100,includeArchived:true){
    nodes{id isArchived project{id} fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{name}}
      estimate:fieldValueByName(name:"Estimate"){... on ProjectV2ItemFieldNumberValue{number}}}
    pageInfo{hasNextPage}
  }`;

function inspect(call, config, request) {
  const { owner, repo, project } = config;
  const data = graph(call, `query($owner:String!,$repo:String!,$project:Int!,$item:Int!,$parent:Int!){
    viewer{login}
    user(login:$owner){projectV2(number:$project){
      id public viewerCanUpdate field(name:"Status"){... on ProjectV2SingleSelectField{id options{id name}}}
      estimate:field(name:"Estimate"){... on ProjectV2Field{id dataType}}
    }}
    repository(owner:$owner,name:$repo){
      nameWithOwner visibility isArchived isFork
      issue:issueOrPullRequest(number:$parent){...on Issue{id number}}
      issueOrPullRequest(number:$item){
        ...on Issue{${fields} fullDatabaseId parent{id}}
        ...on PullRequest{${fields}}
      }
    }
  }`, { owner, repo, project, item: request.item, parent: request.parent || request.item });
  return { ...plan(config, data, request), item: data.repository.issueOrPullRequest };
}

function addLabels(call, base, item, labels) {
  if (!labels.length) return;
  const pages = call(base + "/labels?per_page=100", "--paginate", "--slurp");
  const existing = new Set(pages.flat().map(x => x.name.toLowerCase()));
  for (const name of labels) {
    if (existing.has(name)) continue;
    const color = name.startsWith("area:") ? "1d76db" : "8250df";
    call(base + "/labels", "-X", "POST", "-f", "name=" + name, "-f", "color=" + color);
  }
  call(base + "/issues/" + item + "/labels", "-X", "POST", ...labels.flatMap(x => ["-f", "labels[]=" + x]));
}

export function track(config, request, call = api) {
  const base = "repos/" + config.owner + "/" + config.repo;
  const initial = inspect(call, config, request);
  const { changes, item } = initial;
  const result = { target: base + "#" + item.number, status: initial.status,
    estimate: initial.estimate, estimateRequired: initial.estimateRequired, changes };
  if (!request.apply) return { preview: true, ...result };
  if (initial.estimateRequired) throw Error("Preview with --estimate 1, 2, 3 or 5 before applying");
  if (changes.parent) {
    number(item.fullDatabaseId);
    call(base + "/issues/" + changes.parent + "/sub_issues", "-X", "POST",
      "-F", "sub_issue_id=" + item.fullDatabaseId);
  }
  addLabels(call, base, item.number, changes.labels);
  let card = initial.cardId;
  if (changes.addCard) {
    card = graph(call, `mutation($board:ID!,$content:ID!){
      addProjectV2ItemById(input:{projectId:$board,contentId:$content}){item{id}}
    }`, { board: config.id, content: item.id }).addProjectV2ItemById.item.id;
  }
  let expected = initial.estimate;
  if (changes.estimate) {
    const fresh = inspect(call, config, request);
    const { field, value } = changes.estimate;
    if (fresh.cardId !== card || fresh.estimate !== initial.estimate || fresh.changes.estimate?.field !== field) {
      throw Error("Card or Estimate changed. Preview again");
    }
    graph(call, `mutation($board:ID!,$card:ID!,$field:ID!,$value:Float!){
      updateProjectV2ItemFieldValue(input:{projectId:$board,itemId:$card,fieldId:$field,value:{number:$value}}){projectV2Item{id}}
    }`, { board: config.id, card, field, value });
    expected = value;
  }
  if (changes.status) {
    // Re-read after the project's item-added workflow and before moving an existing card.
    const fresh = inspect(call, config, request);
    if (fresh.cardId !== card || fresh.estimate !== expected) throw Error("Card or Estimate changed or is still syncing. Preview again");
    if (fresh.changes.status) {
      const { field, option } = fresh.changes.status;
      graph(call, `mutation($board:ID!,$card:ID!,$field:ID!,$option:String!){
        updateProjectV2ItemFieldValue(input:{projectId:$board,itemId:$card,fieldId:$field,value:{singleSelectOptionId:$option}}){projectV2Item{id}}
      }`, { board: config.id, card, field, option });
    }
  }
  const after = inspect(call, config, request);
  const remaining = after.changes;
  if (after.cardId !== card || after.estimate !== expected || remaining.addCard || remaining.labels.length || remaining.parent || remaining.status) {
    throw Error("Changes may be partial or syncing. Preview before retrying");
  }
  return { ...result, status: after.status, estimate: after.estimate, verified: true };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const string = { type: "string" };
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      estimate: string, reestimate: { type: "boolean" },
      kind: string, area: string, parent: string, status: string, parked: { type: "boolean" }, apply: { type: "boolean" },
    } });
    if (positionals.length !== 1) throw Error("Supply one existing issue or PR number");
    const request = { ...values, item: number(positionals[0]), parent: values.parent === undefined ? null : number(values.parent) };
    console.log(JSON.stringify(track(context(process.cwd()), request)));
  } catch (error) {
    console.error(error.message.startsWith("Command failed") ? "Cannot determine repository" : error.message);
    process.exitCode = 1;
  }
}
