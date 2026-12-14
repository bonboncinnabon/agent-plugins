import { execFileSync } from "node:child_process";

function query(document, variables) {
  const args = ["api", "--hostname", "github.com", "graphql", "-f", "query=" + document];
  for (const [key, value] of Object.entries(variables)) {
    if (value != null) args.push(typeof value === "number" ? "-F" : "-f", key + "=" + value);
  }
  try {
    const result = JSON.parse(execFileSync("gh", args, {
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 45000, maxBuffer: 32 * 1024 * 1024,
    }));
    if (result.errors || !result.data) throw Error();
    return result.data;
  } catch {
    throw Error("Incomplete GitHub read. Check gh, repository and project access, network and rate limits");
  }
}

const page = "pageInfo{endCursor hasNextPage}";
function* pages(get) {
  let cursor;
  do {
    const connection = get(cursor);
    if (!connection?.nodes || connection.nodes.includes(null)) throw Error("Incomplete GitHub page");
    yield* connection.nodes;
    if (!connection.pageInfo.hasNextPage) return;
    if (!connection.pageInfo.endCursor || connection.pageInfo.endCursor === cursor) throw Error("Missing pagination cursor");
    cursor = connection.pageInfo.endCursor;
  } while (cursor);
}

const inventory = `query($project:Int!,$cursor:String){
  viewer{login projectV2(number:$project){id public}
    repositories(affiliations:[OWNER],isArchived:false,isFork:false,first:100,after:$cursor){
      nodes{nameWithOwner id issues{totalCount} pullRequests{totalCount}} ${page}
    }}
}`;
const cards = `query($id:ID!,$cursor:String){
  node(id:$id){... on ProjectV2{public items(first:100,after:$cursor,archivedStates:[ARCHIVED,NOT_ARCHIVED]){
    nodes{isArchived content{... on Issue{id} ... on PullRequest{id}} fieldValueByName(name:"Status"){
      ... on ProjectV2ItemFieldSingleSelectValue{name}
    }} ${page}
  }}}
}`;

const fields = `id number createdAt state body author{__typename login} labels(first:100){nodes{name} pageInfo{hasNextPage}}`;
function history(kind) {
  const extra = kind === "issues"
    ? "parent{number repository{nameWithOwner}} subIssues{totalCount}"
    : "mergedAt isDraft closingIssuesReferences(first:10){nodes{number repository{nameWithOwner}} pageInfo{hasNextPage}}";
  return `query($id:ID!,$cursor:String){
    viewer{login}
    node(id:$id){... on Repository{nameWithOwner isArchived isFork
      ${kind}(first:50,after:$cursor,orderBy:{field:CREATED_AT,direction:ASC}){
        nodes{${fields} ${extra}} ${page}
      }
    }}
  }`;
}

const ref = issue => issue.repository.nameWithOwner.toLowerCase() + "#" + issue.number;

export function scan({owner, project, id}, read = query) {
  const repos = [...pages(cursor => {
    const { viewer } = read(inventory, {project, cursor});
    if (viewer.login !== owner || viewer.projectV2?.id !== id || viewer.projectV2.public !== false) {
      throw Error("Expected configured account and pinned private project");
    }
    return viewer.repositories;
  })];
  const board = new Map();
  for (const card of pages(cursor => {
    const { node } = read(cards, {id, cursor});
    if (node?.public !== false) throw Error("Private board unavailable");
    return node.items;
  })) {
    if (card.content?.id) board.set(card.content.id, card.isArchived ? "Archived" : card.fieldValueByName?.name || "Unset");
  }
  const records = [];
  for (const repo of repos) {
    if (repo.nameWithOwner.split("/")[0] !== owner) throw Error("Unexpected repository owner");
    for (const kind of ["issues", "pullRequests"]) {
      if (!repo[kind].totalCount) continue;
      const rows = pages(cursor => {
        const {viewer, node} = read(history(kind), {id:repo.id, cursor});
        if (viewer.login !== owner || node?.nameWithOwner !== repo.nameWithOwner || node.isArchived || node.isFork) {
          throw Error("Repository scope changed during scan");
        }
        return node[kind];
      });
      for (const row of rows) {
        if (row.labels.pageInfo.hasNextPage || row.closingIssuesReferences?.pageInfo.hasNextPage) {
          throw Error("Too many labels or linked issues on " + repo.nameWithOwner + "#" + row.number);
        }
        records.push({
          repo:repo.nameWithOwner, number:row.number, body:row.body, created_at:row.createdAt.slice(0,10),
          labels:row.labels.nodes.map(x => x.name), status:board.get(row.id), state:row.state,
          pr:kind === "pullRequests", merged:row.mergedAt?.slice(0,10), draft:row.isDraft,
          parent:row.parent && ref(row.parent), children:row.subIssues?.totalCount,
          links:row.closingIssuesReferences?.nodes.map(ref) || [],
          bot:row.author?.__typename === "Bot" || row.author?.login?.endsWith("[bot]"),
        });
      }
    }
  }
  return { repositories:repos.length, records };
}
