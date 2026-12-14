import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { selectChecks } from "../skills/review-once/checks.mjs";

const ids = (...args) => selectChecks(...args).map(line => line.split(":")[0]);

test("risk hints accept common naming styles and generic files with known identifiers", () => {
  assert.deepEqual(ids(["MobileSync.kt"]), ["RECOVERY"]);
  assert.deepEqual(ids(["sync-plugins.mjs"]), []);
  assert.deepEqual(ids(["dry-run.go"]), ["PARITY"]);
  assert.deepEqual(ids(["src/retry_queue.rs"]), ["RECOVERY"]);
  assert.deepEqual(ids(["src/transport/main.ts"]), ["CONTRACT"]);
  assert.deepEqual(ids(["lib.rs"], ["getDpiForSystem"]), ["PLATFORM"]);
  assert.deepEqual(ids(["CartViewModel.kt"]), ["UI"]);
});

test("no fallback checklist for empty, incidental or excluded paths", () => {
  assert.deepEqual(ids([]), []);
  assert.deepEqual(ids(["main.rs", "docs/preview.js", "ScreenTest.kt", "modal.spec.ts",
    "generated/api-client.ts", "plugins/package-lock.json", "restart.md", "dialog.svg",
    "plugins/example/src/index.js", "acpLifecycleTest.ts"]), []);
});

test("two distinct hints at most, prioritizing identifiers then files over directories", () => {
  const paths = ["windows/main.go", "preview.go", "preview.go", "transport.go", "dialog.ts"];
  assert.deepEqual(ids(paths, ["resume"]), ["RECOVERY", "PARITY"]);
  assert.deepEqual(ids(paths.reverse(), ["resume"]), ["RECOVERY", "PARITY"]);
  assert.deepEqual(ids(["windows/dialog.ts"]), ["UI", "PLATFORM"]);
});

test("CLI emits only fixed suggestions", () => {
  const script = fileURLToPath(new URL("../skills/review-once/checks.mjs", import.meta.url));
  const run = (...args) => execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });
  assert.equal(run(), "");
  assert.equal(run("private\nname.ts", "--symbols", "privateRollback"), selectChecks(["rollback.ts"])[0] + "\n");
});
