import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../scripts/check.mjs", import.meta.url));
function check(exit, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
  assert.equal(result.status, exit, result.stderr || result.stdout);
  return exit === 2 ? result.stderr : JSON.parse(result.stdout);
}

test("the PNG CLI rejects invalid inputs before decoding", () => {
  assert.match(check(2, "inspect", cli), /Invalid PNG/);
  assert.match(check(2, "verify", cli), /node check/);
});

test("the PNG CLI checks real order, recolors and exit codes", t => {
  if (spawnSync("magick", ["-version"]).error?.code === "ENOENT")
    return t.skip("Install ImageMagick 7 to exercise PNG decoding");
  const dir = mkdtempSync(join(tmpdir(), "sprite check-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [a, b, strip, blank] = ["a", "b", "strip", "blank"].map(n => join(dir, n + ".png"));
  for (const [path, color] of [[a, "red"], [b, "blue"], [blank, "none"]])
    execFileSync("magick", ["-size", "2x2", "xc:" + color, "PNG32:" + path]);
  execFileSync("magick", [a, b, "+append", "PNG32:" + strip]);
  assert.equal(check(0, "inspect", a, "ff0000").offsets.length, 4);
  assert.equal(check(1, "inspect", blank).visible, 0);
  assert.equal(check(0, "pair", a, b).results[0].changed, 4);
  assert.equal(check(1, "pair", a, blank).results[0].alphaChanged, 4);
  assert.equal(check(0, "verify", strip, a, b).pass, true);
  assert.deepEqual(check(1, "verify", strip, b, a).results.map(r => r.changed), [4, 4]);
  assert.match(check(2, "verify", strip, a), /dimensions/);
  const huge = Buffer.alloc(33);
  huge.write("89504e470d0a1a0a0000000d49484452", "hex");
  huge.writeUInt32BE(4096, 16);
  huge.writeUInt32BE(4096, 20);
  writeFileSync(strip, huge);
  assert.match(check(2, "inspect", strip), /megapixels/);
});
