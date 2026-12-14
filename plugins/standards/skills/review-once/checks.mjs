import { pathToFileURL } from "node:url";

// Rules see names only. Never inspect repository content or execute a proposed check.
const checks = [
  ["PARITY", /\b(dry run|dryrun|preview|preflight|plan apply|cleanup|would delete|eligible|unpushed)\b/,
    "If predicting effects, compare preview and actual affected items on the same disposable fixture, including skips."],
  ["RECOVERY", /\b(resume|restart|rollback|retry|recover(y)?|checkpoint|interrupt(ed)?|restore|offload|migration|replay|backup|queue|persist|sync$|sync engine|storage|shutdown)\b/,
    "If work can be interrupted, stop after a partial write and resume in a fixture. Check for loss or duplicate effects."],
  ["CONTRACT", /\b(api client|client|protocol|adapter|integration(s)?|webhook|rpc|acp|handshake|schema|serializer|deserialize|plugin api|plugin manifest|request permission|parse review output|subprocess|stdin|transport)\b/,
    "If a boundary changed, test a real-format fixture and one relevant failure, such as a malformed reply or timeout."],
  ["PLATFORM", /\b(dpi|win32|windows|macos|linux|darwin|androidmanifest|android manifest|joystick|gamepad|d ?pad|display scale|device|platform|on pause|on resume|mount|wake|on new intent)\b/,
    "If behavior differs by environment, check the affected OS, device or lifecycle edge. Flag missing real-device evidence."],
  ["UI", /\b(progress|picker|dialog|modal|reducer|view model|viewmodel|screen|onboarding|timeline|carousel|focus|state machine|toast|spinner|selection|render|navbar)\b/,
    "If UI behavior changed, check the risky transition and final visible state against the underlying result."],
];

const ignored = /(^|\/)(docs?|openspec|__tests__|tests?|androidtest|testfixtures|fixtures?|__snapshots__|generated|vendor|node_modules|dist|build|coverage)(\/|$)|(^|[._-])(test|spec|generated|min)\.|\.(snap|lock|mdx?|rst|txt|png|webp|jpe?g|gif|svg|pdf|map)$|(^|\/)(package-lock\.json|pnpm-lock\.yaml|go\.sum)$/i;
const words = name => name.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
  .replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function selectChecks(paths, symbols = []) {
  const scores = new Map();
  function consider(name, weight) {
    const tokens = words(name);
    for (const [id, pattern] of checks) {
      if (pattern.test(tokens)) scores.set(id, Math.max(weight, scores.get(id) ?? 0));
    }
  }

  for (const path of paths) {
    if (ignored.test(path)) continue;
    const parts = path.split("/");
    const file = parts.pop();
    const stem = file.replace(/\.[^.]+$/, "");
    if (/\b(tests?|spec|snapshots?|fixture|mock)\b/.test(words(stem))) continue;
    consider(stem, 2);
    consider(parts.slice(-2).join("/"), 1);
  }
  for (const name of symbols) consider(name, 3);

  // Repeated paths never outvote a more specific signal. Rule order breaks ties.
  return checks.filter(([id]) => scores.has(id))
    .sort(([a], [b]) => scores.get(b) - scores.get(a))
    .slice(0, 2).map(([id, , action]) => id + ": " + action);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = process.argv.slice(2);
  const split = paths.indexOf("--symbols");
  const symbols = split < 0 ? [] : paths.splice(split).slice(1);
  const hints = selectChecks(paths, symbols);
  if (hints.length) console.log(hints.join("\n"));
}
