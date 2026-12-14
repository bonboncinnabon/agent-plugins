const day = 86400000;
export function date(value) {
  const timestamp = Date.parse(value + "T00:00:00Z");
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0,10) !== value) throw Error("Invalid UTC date");
  return timestamp / day;
}

function markers(body) {
  const result = {};
  let fence;
  for (const line of (body || "").split(/\r?\n/)) {
    const block = line.trim().match(/^(`{3,}|~{3,})/);
    if (block && !fence) fence = block[1];
    else if (fence && line.trim().startsWith(fence)) fence = null;
    else if (!fence) {
      const match = line.trim().match(/^(Shipped|Defect-of|Workflow|Found):\s*(.*)$/i);
      if (!match) continue;
      const key = match[1].toLowerCase();
      if (result[key] || !match[2]) throw Error("Ambiguous marker");
      result[key] = match[2];
    }
  }
  return result;
}

function evidence(row, today) {
  const m = markers(row.body);
  const workflow = m.workflow || "unspecified";
  if (!/^[\w][\w.+-]{0,63}$/.test(workflow)) throw Error("Invalid workflow");
  const shipped = m.shipped && date(m.shipped);
  if (shipped > today || (m.shipped && (m.found || m["defect-of"]))) throw Error("Conflicting release");
  let target = m["defect-of"]?.toLowerCase();
  if (target?.startsWith("#")) target = row.repo + target;
  if (target && !/^[\w.-]+\/[\w.-]+#[1-9]\d*$/.test(target)) throw Error("Invalid reference");
  const found = (target || m.found) ? date(m.found || row.created_at) : undefined;
  if (found > today) throw Error("Future discovery");
  return { shipped, workflow, target, found };
}

const excluded = ["duplicate", "invalid", "not-a-bug"];
const kinds = ["enhancement","bug","kind:test","kind:initiative","kind:maintenance"];

function audit(row, index, today, flag) {
  if (!row.state || row.bot || row.status === "Archived") return;
  const linked = row.links?.some(key => index.get(key)?.status);
  const open = row.state === "OPEN";
  const recentMerge = row.merged && today - date(row.merged) >= 0 && today - date(row.merged) < 7;
  if (row.children && !row.labels.includes("kind:initiative") && !row.labels.includes("enhancement") && open) flag("check parent classification");
  if (row.state === "CLOSED" && ["Ready","In progress"].includes(row.status)) flag("closed item still active");
  if (open && !linked && !row.status) flag("missing card");
  if (row.status === "Unset") flag("missing status");
  if (row.parent && index.has(row.parent) && !index.get(row.parent).status && (open || row.status)) flag("parent off board");
  if (open && !linked && !row.labels.some(x => kinds.includes(x))) flag("review kind");
  if (open && row.pr && ["Backlog","Ready"].includes(row.status)) flag("check PR status");
  if (recentMerge && !linked && !["Verifying","Shipped"].includes(row.status)) flag("review recent merge");
  if (open && row.pr && !row.draft && row.status === "Shipped") flag("open PR marked shipped");
  if (row.shipped != null && row.status !== "Shipped") flag("release and board disagree");
  if (row.status === "Shipped" && row.labels.includes("enhancement") && row.shipped == null) flag("missing release date");
  if (row.target && !row.labels.includes("bug")) flag("missing bug label");
  if (row.status === "Verifying" && row.merged && today - date(row.merged) >= 7) flag("verify delivery");
}

function cohort(releases, days, today) {
  const groups = new Map();
  let observing = 0, outside = 0;
  for (const row of releases.values()) {
    const count = row.lags.filter(lag => lag < days).length;
    outside += row.lags.length - count;
    if (today - row.shipped < days) { observing++; continue; }
    const key = row.repo + " " + row.workflow;
    if (!groups.has(key)) groups.set(key, {repo:row.repo,workflow:row.workflow,days,mature_features:0,confirmed_bugs:0,affected:0});
    const group = groups.get(key);
    group.mature_features++;
    group.confirmed_bugs += count;
    if (count) group.affected++;
  }
  const rates = [...groups.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([,group]) => {
    const {affected, ...rest} = group;
    return {...rest, bugs_per_feature:Number((group.confirmed_bugs/group.mature_features).toFixed(3)),
      features_with_bug_pct:Number((100*affected/group.mature_features).toFixed(1))};
  });
  return {days, observing, outside, rates};
}

export function report(records, asOf, windows = [7,30]) {
  const today = date(asOf);
  const index = new Map(), releases = new Map(), gaps = [];
  for (const record of records) {
    const repo = record.repo.toLowerCase();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !Number.isSafeInteger(record.number) || record.number < 1) throw Error("Invalid item");
    const key = repo + "#" + record.number;
    if (index.has(key)) continue;
    const labels = record.labels.map(x => x.toLowerCase());
    if (excluded.some(x => labels.includes(x))) continue;
    const row = {...record, repo, labels, key};
    index.set(key, row);
    try {
      Object.assign(row, evidence(row, today));
    } catch {
      gaps.push({key, reason:"invalid or conflicting markers"});
      row.invalid = true;
      continue;
    }
    if (row.shipped != null) {
      if (labels.some(x => ["kind:initiative","kind:maintenance","kind:test","bug"].includes(x))) {
        gaps.push({key,reason:"review non-feature release"});
      } else {
        row.lags = [];
        releases.set(key, row);
      }
    }
  }
  for (const [key,row] of index) {
    const flag = reason => gaps.push({key,reason});
    if (row.invalid) continue;
    audit(row,index,today,flag);
    if (!row.target && !row.labels.includes("bug") && row.found == null) continue;
    const feature = releases.get(row.target);
    if (!feature) flag(row.target ? "unresolved feature" : "unattributed bug");
    else if (row.found < feature.shipped) flag("discovery predates release");
    else feature.lags.push(row.found - feature.shipped);
  }
  return {asOf, scanned:records.length, tracked:releases.size, windows:windows.map(n => cohort(releases,n,today)), gaps};
}
