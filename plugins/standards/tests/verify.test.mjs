import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = new URL("../skills/review-once/verify.mjs", import.meta.url);
const digest = source => createHash("sha256").update(source).digest("hex");

test("only an approved regular verifier runs once and failures stay secret-safe", async () => {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "verify-"));
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(script), ...args],
    { cwd, encoding: "utf8", timeout: 5000 });
  const source = 'console.error("sensitive-output"); process.exit(7)';
  await mkdir(path.join(cwd, ".standards"));
  const file = path.join(cwd, ".standards/verify.mjs");
  assert.match(run(digest(source)).stdout, /unavailable/);
  for (const invalid of ["", " ".repeat(65_537)]) {
    await writeFile(file, invalid);
    assert.match(run(digest(invalid)).stdout, /unapproved/);
  }
  await writeFile(file, source);
  for (const args of [[], ["echo bad"], [digest("different")], [digest(source), "extra"]]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /unapproved/);
  }
  const failure = run(digest(source));
  assert.equal(failure.status, 1);
  assert.match(failure.stdout, /exit 7/);
  assert.match(failure.stderr, /Learnings lookup read-only/);
  assert.doesNotMatch(failure.stdout + failure.stderr, /sensitive-output/);
  await writeFile(file, "process.exit(0)");
  assert.equal(run(digest("process.exit(0)")).status, 0);
  const other = await mkdtemp(path.join(os.tmpdir(), "verify-"));
  await mkdir(path.join(other, ".standards"));
  await symlink(file, path.join(other, ".standards/verify.mjs"));
  const linked = spawnSync(process.execPath, [fileURLToPath(script), digest("process.exit(0)")], { cwd: other });
  assert.equal(linked.status, 1);
});

test("timeout terminates an unresponsive verifier", async () => {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "verify-"));
  await mkdir(path.join(cwd, ".standards"));
  const source = "while (true) {}";
  await writeFile(path.join(cwd, ".standards/verify.mjs"), source);
  const result = spawnSync(process.execPath, ["--input-type=module", "--eval",
    `import { verify } from '${script}'; console.log(await verify('${digest(source)}', 150))`],
    { cwd, timeout: 5000, encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /timeout/);
});

test("documented repository example requires opt-in and validates the retry boundary", async () => {
  const cwd = await mkdtemp(path.join(os.tmpdir(), "verify-example-"));
  await mkdir(path.join(cwd, ".standards"));
  const file = path.join(cwd, ".standards/verify.mjs");
  await copyFile(new URL("../examples/verify.mjs", import.meta.url), file);
  const approved = "dcbd8bfa15f9ed5cc4181ba420bb0847764d167ea5ee9dd14a5e839aa3c16eb1";
  const run = (...args) => spawnSync(process.execPath, [fileURLToPath(script), ...args],
    { cwd, encoding: "utf8", timeout: 5000 });
  const config = path.join(cwd, "config.json");
  await writeFile(config, '{"retries":3}');
  assert.match(run().stdout, /unapproved/);
  assert.equal(run(approved).status, 0);
  await writeFile(config, '{"retries":4}');
  const failure = run(approved);
  assert.equal(failure.status, 1);
  assert.match(failure.stdout, /exit 1/);
  await writeFile(file, "process.exit(0)");
  assert.match(run(approved).stdout, /unapproved/);
});
