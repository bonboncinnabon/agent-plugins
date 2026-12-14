import { parseArgs } from "node:util";
import { homedir } from "node:os";
import { join } from "node:path";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { settings } from "../project-track/config.mjs";
import { scan } from "./github.mjs";
import { report } from "./report.mjs";

export function reconcile(result, path) {
  let previous;
  try {
    previous = JSON.parse(readFileSync(path,"utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw Error("Cannot read previous snapshot");
  }
  const key = gap => gap.key + " " + gap.reason;
  const before = new Set((previous?.gaps || []).map(key));
  const after = new Set(result.gaps.map(key));
  const added = result.gaps.filter(x => !before.has(key(x)));
  const cleared = (previous?.gaps || []).filter(x => !after.has(key(x)));
  const outcomesChanged = JSON.stringify(previous?.windows) !== JSON.stringify(result.windows);
  const temp = path + "." + process.pid;
  writeFileSync(temp,JSON.stringify(result),{flag:"wx",mode:0o600});
  renameSync(temp,path);
  const { gaps, windows, ...summary } = result;
  const recentMerges = {};
  for (const gap of added) {
    if (gap.reason !== "review recent merge") continue;
    const [repo, number] = gap.key.split("#");
    (recentMerges[repo] ??= []).push(Number(number));
  }
  const other = gap => gap.reason !== "review recent merge";
  return {...summary, recentMerges, baseline:!previous, totalGaps:gaps.length, added:added.filter(other), cleared:cleared.filter(other),
    outcomesChanged, windows:outcomesChanged ? windows : undefined};
}

function main() {
  const string = {type:"string"};
  const { values } = parseArgs({options:{
    file:string, "as-of":string, days:string, csv:{type:"boolean"}, daily:{type:"boolean"},
  }});
  if (values.daily && Object.keys(values).length > 1) throw Error("Run --daily alone");
  if (values.days !== undefined && !["7","30"].includes(values.days)) throw Error("Expected 7 or 30 days");
  const config = values.file ? null : settings();
  const source = config ? scan(config) : {records:JSON.parse(readFileSync(values.file,"utf8"))};
  const today = values["as-of"] ?? new Date().toISOString().slice(0,10);
  const result = {repositories:source.repositories, ...report(source.records,today,values.days ? [Number(values.days)] : undefined)};
  if (values.csv) {
    console.log("repo,workflow,days,mature_features,confirmed_bugs,bugs_per_feature,features_with_bug_pct");
    for (const window of result.windows) {
      for (const group of window.rates) console.log(Object.values(group).join(","));
      if (!window.rates.length) console.error(window.days + " days: no mature features, rates unknown");
    }
    console.error(result.gaps.length + " gaps. Run without --csv to inspect");
  } else if (values.daily) {
    const file = join(homedir(),".config","standards","outcomes-" + config.id + ".json");
    console.log(JSON.stringify(reconcile(result,file)));
  } else console.log(JSON.stringify(result));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch (error) {
    console.error(error instanceof SyntaxError ? "Invalid input JSON" : error.message);
    process.exitCode = 1;
  }
}
