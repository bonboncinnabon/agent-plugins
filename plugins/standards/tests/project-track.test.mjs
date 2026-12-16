import assert from "node:assert/strict";
import test from "node:test";
import { issueApprovalReminder, repository } from "../skills/project-track/config.mjs";
import { number, plan } from "../skills/project-track/policy.mjs";
import { track } from "../skills/project-track/track.mjs";

const config = { owner: "example", repo: "lib", project: 3, id: "PVT_test" };
const page = (nodes = []) => ({ nodes, pageInfo: { hasNextPage: false } });
function fixture() {
  const board = { id: config.id, public: false, viewerCanUpdate: true,
    field: { id: "status", options: [{ id: "active", name: "In progress" }] } };
  const item = { id: "child", __typename: "Issue", number: 8, fullDatabaseId: "6000000000",
    state: "OPEN", labels: page(), projectItems: page() };
  const repo = { nameWithOwner: "example/lib", visibility: "PRIVATE", issueOrPullRequest: item,
    issue: { id: "parent", number: 5 } };
  return { board, item, repo, data: { viewer: { login: "example" }, user: { projectV2: board }, repository: repo } };
}
const request = { item: 8, parent: 5, kind: "feature", area: "ui", status: "In progress" };
const card = name => ({ id: "card", project: { id: config.id }, fieldValueByName: { name } });

test("only Orca can consider a profile exception, with approval still required by default", () => {
  for (const env of [{}, { ORCA_CLI_COMMAND: "", ORCA_TERMINAL_HANDLE: "" }]) {
    assert.equal(issueApprovalReminder(env), "Ask before creating issues.");
  }
  for (const env of [{ ORCA_CLI_COMMAND: "orca" }, { ORCA_TERMINAL_HANDLE: "terminal" }]) {
    const rule = issueApprovalReminder(env);
    assert.match(rule, /^Ask before creating issues unless/);
    assert.match(rule, /personal profile explicitly preapproves/);
    assert.match(rule, /requested substantial implementation/);
    assert.match(rule, /matching account.*owned private repository.*not a fork/);
  }
});

test("accepts owned GitHub origins and strict item numbers", () => {
  for (const url of ["git@github.com:example/lib.git", "https://github.com/example/lib", "ssh://git@github.com/example/lib.git"]) {
    assert.deepEqual(repository(config, url), config);
  }
  for (const url of ["git@github.com:other/lib", "https://github.com.invalid/example/lib", "git@github.com:example/.."]) {
    assert.throws(() => repository(config, url));
  }
  for (const n of ["0", "-2", "1.2", "1/labels", "1e2"]) assert.throws(() => number(n));
});

test("check identity, board privacy, access, fork and incomplete metadata before writes", () => {
  for (const change of [
    f => f.data.viewer.login = "other", f => f.board.public = true, f => f.board.id = "other",
    f => f.board.viewerCanUpdate = false, f => f.repo.isFork = true, f => f.repo.isArchived = true,
    f => f.item.labels.pageInfo.hasNextPage = true, f => f.item.projectItems.pageInfo.hasNextPage = true,
  ]) {
    const f = fixture();
    change(f);
    assert.throws(() => plan(config, f.data, request));
  }
});

test("never overwrite a parent, classify a PR as a child, regress or infer release", () => {
  for (const change of [
    f => f.item.parent = { id: "another" }, f => f.item.__typename = "PullRequest",
    f => f.item.projectItems.nodes.push(card("Verifying")), f => f.item.projectItems.nodes.push(card("Shipped")),
    f => f.item.labels.nodes.push({ name: "state:parked" }), f => f.item.labels.nodes.push({ name: "bug" }),
    f => f.item.state = "CLOSED",
  ]) {
    const f = fixture();
    change(f);
    assert.throws(() => plan(config, f.data, request));
  }
  assert.throws(() => plan(config, fixture().data, { ...request, status: "Shipped" }));
});

for (const visibility of ["PRIVATE", "PUBLIC"]) {
  test(visibility + " preview, apply, verify and replay without duplicate writes", () => {
    const { repo, item, data } = fixture();
    repo.visibility = visibility;
    const writes = [];
    function call(route, ...args) {
      if (route === "graphql" && args[1].startsWith("query=query")) return { data };
      if (route.includes("?per_page")) return [[{ name: "enhancement" }]];
      writes.push(route);
      if (route.endsWith("/sub_issues")) {
        assert.ok(args.includes("sub_issue_id=6000000000"));
        item.parent = repo.issue;
      } else if (route.endsWith("/issues/8/labels")) {
        item.labels.nodes = args.filter(a => a.startsWith("labels[]=")).map(a => ({ name: a.slice(9) }));
      } else if (route === "graphql" && args[1].includes("addProjectV2ItemById")) {
        item.projectItems.nodes = [card("Backlog")];
        return { data: { addProjectV2ItemById: { item: { id: "card" } } } };
      } else if (route === "graphql" && args[1].includes("updateProjectV2ItemFieldValue")) {
        item.projectItems.nodes = [card("In progress")];
        return { data: {} };
      } else assert.equal(route, "repos/example/lib/labels");
    }
    assert.ok(track(config, request, call).preview);
    assert.equal(writes.length, 0);
    const apply = () => track(config, { ...request, apply: true }, call);
    const result = apply();
    assert.equal(result.status, "In progress");
    assert.equal(result.changes.pending.length, visibility === "PUBLIC" ? 3 : 0);
    assert.equal(writes.length, visibility === "PUBLIC" ? 2 : 5);
    if (visibility === "PUBLIC") assert.deepEqual(writes, ["graphql", "graphql"]);
    writes.length = 0;
    assert.ok(apply().verified);
    assert.deepEqual(writes, []);
  });
}
