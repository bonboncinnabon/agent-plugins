import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { report } from "../skills/project-outcomes/report.mjs";
import { reconcile } from "../skills/project-outcomes/outcomes.mjs";
import { scan } from "../skills/project-outcomes/github.mjs";

const issue = (number,body="",extra={}) => ({repo:"demo/app",number,body,created_at:"2026-01-02",labels:[],...extra});
const feature = issue(1,"Shipped: 2026-01-01\nWorkflow: v1");
const defect = (n,day) => issue(n,"Defect-of: #1\nFound: 2026-01-" + day);

test("counts cross-repo defects once, separates severity of churn from affected share", () => {
  const rows = [feature,feature,issue(2,feature.body),defect(3,"01"),defect(4,"08"),defect(5,"31"),
    issue(6,"Defect-of: DEMO/app#1",{repo:"demo/other"}),issue(7,"Defect-of: #1",{labels:["duplicate"]})];
  const {windows:[week,month]} = report(rows,"2026-01-31");
  assert.deepEqual(week.rates[0], {repo:"demo/app",workflow:"v1",days:7,mature_features:2,
    confirmed_bugs:2,bugs_per_feature:1,features_with_bug_pct:50});
  assert.equal(month.rates[0].confirmed_bugs,3);
  assert.equal(month.outside,1);
});

test("complete UTC windows only, unknown denominator and malformed evidence", () => {
  const rows = [feature,issue(2,"Shipped: 2026-02-30"),issue(3,"Defect-of: #99"),
    issue(4,"Shipped: 2025-12-01\nShipped: 2025-12-02"),issue(5,"~~~\nShipped: 2025-10-10\n~~~"),
    issue(6,"Defect-of: #1\nFound: 2025-12-31"),issue(7,feature.body,{labels:["kind:test"]})];
  const result = report(rows,"2026-01-07");
  assert.deepEqual(result.windows[0].rates,[]);
  assert.equal(result.windows[0].observing,1);
  assert.equal(result.gaps.length,5);
  assert.equal(report(rows,"2026-01-08").windows[0].rates[0].confirmed_bugs,0);
  assert.equal(report([],"2026-01-31").tracked,0);
});

test("reconcile existing links and board gaps without treating a PR as a second issue", () => {
  const open = {state:"OPEN",labels:["enhancement"]};
  const rows = [issue(1,"",open),issue(2,"",{...open,parent:"demo/app#1",status:"Shipped"}),
    issue(3,"",{...open,pr:true,links:["demo/app#2"]}),issue(4,"",{...open,bot:true}),
    issue(5,"",{...open,status:"Archived"}),issue(6,"",{...open,labels:["bug"],status:"Backlog"}),
    issue(7,"",{state:"MERGED",pr:true,merged:"2026-01-29"})];
  assert.deepEqual(report(rows,"2026-01-31").gaps.map(x=>x.reason),
    ["missing card","parent off board","missing release date","unattributed bug","review recent merge"]);
});

test("daily snapshot omits bodies, suppresses repeats, reports cleared gaps", t => {
  const dir = mkdtempSync(join(tmpdir(),"outcomes-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,"state");
  const data = report([issue(1,"not-for-storage",{labels:["bug"]})],"2026-02-01");
  assert.equal(reconcile(data,file).added.length,1);
  assert.ok(!readFileSync(file,"utf8").includes("not-for-storage"));
  assert.equal(reconcile(data,file).added.length,0);
  assert.equal(reconcile(data,file).outcomesChanged,false);
  assert.equal(reconcile(report([],"2026-02-01"),file).cleared.length,1);
});

test("paginates reads and fails closed on identity, access or partial scans", () => {
  const config = {owner:"demo",id:"PVT_demo",project:2};
  const page = (nodes,more=false) => ({nodes,pageInfo:{hasNextPage:more,endCursor:"next"}});
  const viewer = {login:"demo",projectV2:{id:config.id,public:false}};
  const repo = {id:"x",nameWithOwner:"demo/app",issues:{totalCount:1},pullRequests:{totalCount:0}};
  const read = (query,{cursor,id}) => {
    assert.match(query,/^query/);
    if (!id) return {viewer:{...viewer,repositories:cursor?page([repo]):page([],true)}};
    if (id===config.id) return {node:{public:false,items:page([])}};
    return {viewer,node:{...repo,issues:page([{number:1,id:"row",labels:page([]),createdAt:"2026-01-01T00:00:00Z"}])}};
  };
  assert.equal(scan(config,read).records.length,1);
  assert.throws(()=>scan({...config,owner:"wrong"},read));
  assert.throws(()=>scan({...config,id:"wrong"},read));
  assert.throws(()=>scan(config,(q,v)=>v.id==="x"?null:read(q,v)));
});
