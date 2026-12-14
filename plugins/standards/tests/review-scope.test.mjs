import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../skills/review-once/scope.mjs", import.meta.url));

test("review map pins merge base, handles unusual paths, does not emit contents or change files", t => {
  const cwd = mkdtempSync(join(tmpdir(), "scope-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const scope = (...refs) => spawnSync(process.execPath, [script, ...refs], { cwd, encoding: "utf8" });
  git("init", "-q", "-b", "base");
  const commit = () => {
    git("add", ".");
    git("-c", "user.name=Fixture", "-c", "user.email=test@example.invalid",
      "-c", "commit.gpgsign=false", "commit", "--allow-empty", "-qm", "fixture");
  };
  commit();
  const common = git("rev-parse", "HEAD");
  assert.match(scope("HEAD", "HEAD").stdout, /0 paths/);
  assert.notEqual(scope("HEAD").status, 0);
  assert.notEqual(scope("--help", "HEAD").status, 0);
  git("checkout", "-qb", "topic");
  writeFileSync(join(cwd, "a\tb\nc"), "private-content");
  writeFileSync(join(cwd, "b.bin"), Buffer.from([0, 1]));
  commit();
  git("checkout", "-q", "base");
  writeFileSync(join(cwd, "unrelated"), "other");
  commit();
  const result = scope("base", "topic");
  assert.equal(result.status, 0);
  assert.ok(result.stdout.includes("merge-base " + common));
  assert.ok(result.stdout.includes(JSON.stringify("a\tb\nc")));
  assert.match(result.stdout, /2 paths, 1 binary/);
  assert.doesNotMatch(result.stdout, /private-content|unrelated/);
  for (let i = 0; i < 100; i++) writeFileSync(join(cwd, "long-path-for-truncation-" + i), "data");
  writeFileSync(join(cwd, "zz-dry-run.ts"), "data");
  commit();
  const large = scope(common, "HEAD");
  assert.match(large.stdout, /Truncated:/);
  assert.match(large.stdout, /PARITY:/);
  assert.ok(large.stdout.length < 2700);
  assert.equal(git("status", "--porcelain"), "");
});
