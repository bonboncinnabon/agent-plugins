import { selectChecks } from "./checks.mjs";
import { execFileSync } from "node:child_process";

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", timeout: 10000,
    stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
}

try {
  const refs = process.argv.slice(2);
  if (refs.length !== 2 || refs.some(ref => !ref)) throw Error("usage: node scope.mjs BASE HEAD");
  const [base, head] = refs.map(ref => git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}"));
  const common = git("merge-base", base, head);
  const rows = git("diff", "--no-ext-diff", "--no-textconv", "--numstat", "-z",
    "--no-renames", common, head, "--").split("\0").filter(Boolean);
  console.log(`base ${base} head ${head} merge-base ${common}`);
  const text = rows.filter(row => !row.startsWith("-\t-\t"));
  console.log(`${rows.length} paths, ${rows.length - text.length} binary. Renames count as delete + add.`);
  const paths = text.map(row => row.split("\t").slice(2).join("\t"));
  const hints = selectChecks(paths);
  for (const hint of hints) console.log(hint);
  let remaining = 2400 - hints.join("\n").length - hints.length;
  let shown = 0;
  for (const row of text) {
    const [added, removed] = row.split("\t");
    const line = `+${added} -${removed} ${JSON.stringify(paths[shown])}`;
    if (line.length + 1 > remaining) break;
    console.log(line);
    remaining -= line.length + 1;
    shown++;
  }
  if (shown !== text.length) console.log(`Truncated: ${text.length - shown} text paths omitted.`);
} catch (error) {
  console.error(error.stderr?.trim() || error.message);
  process.exitCode = 1;
}
