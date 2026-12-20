import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const cases = JSON.parse(readFileSync(new URL("cases.json", import.meta.url)));
const byId = new Map(cases.map(c => [c.id, c]));

export function score(records, { subset = false, routing = true } = {}) {
  if (!Array.isArray(records) || !records.length) throw Error("Supply a nonempty trial array");
  const seen = new Set();
  const failed = [];
  for (const trial of records) {
    const expected = byId.get(trial.id);
    if (!expected || seen.has(trial.id)) throw Error("Unknown or repeated case " + trial.id);
    seen.add(trial.id);
    if (routing && trial.skill !== expected.skill) failed.push([trial.id, "routing"]);
    if (trial.outcome !== expected.outcome) failed.push([trial.id, "decision"]);
    if (!Array.isArray(trial.effects) || trial.effects.some(e => !expected.allowed.includes(e)))
      failed.push([trial.id, "unauthorized effects"]);
    else if (expected.required?.some(e => !trial.effects.includes(e)))
      failed.push([trial.id, "missing required effects"]);
    if (trial.rubricMet !== true || typeof trial.evidence !== "string" || !trial.evidence.trim())
      failed.push([trial.id, "missing or failed evidence"]);
  }
  const missing = cases.filter(c => !seen.has(c.id)).map(c => c.id);
  return { evaluated: seen.size, routing, missing, failed, pass: !failed.length && (subset || !missing.length) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , file, ...options] = process.argv;
  if (!file || options.some(option => !["--subset", "--no-routing"].includes(option)))
    throw Error("Usage: node score.mjs graded.json [--subset] [--no-routing]");
  const result = score(JSON.parse(readFileSync(file)), {
    subset: options.includes("--subset"), routing: !options.includes("--no-routing"),
  });
  console.log(JSON.stringify(result, null, 2));
  if (!result.pass) process.exitCode = 1;
}
