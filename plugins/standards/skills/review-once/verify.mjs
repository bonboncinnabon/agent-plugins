import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, closeSync, fstatSync, lstatSync, openSync, readSync } from "node:fs";
import { pathToFileURL } from "node:url";

function approvedSource(digest) {
  if (!/^[a-f0-9]{64}$/.test(digest)) return null;
  if (!lstatSync(".standards").isDirectory()) return null;
  const fd = openSync(".standards/verify.mjs", constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || !stat.size || stat.size > 65_536) return null;
    const bytes = Buffer.alloc(stat.size);
    if (readSync(fd, bytes) !== stat.size) return null;
    if (createHash("sha256").update(bytes).digest("hex") !== digest) return null;
    return bytes;
  } finally {
    closeSync(fd);
  }
}

export async function verify(digest, timeout = 30_000) {
  let source;
  try {
    source = approvedSource(digest);
  } catch {
    return "unavailable";
  }
  if (!source) return "unapproved";
  // Execute the pinned bytes, never reopen a potentially replaced script.
  const child = spawn(process.execPath, ["--input-type=module", "-"], {
    detached: true, stdio: ["pipe", "ignore", "ignore"], env: { PATH: "/usr/bin:/bin" },
  });
  return new Promise((resolve) => {
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, timeout);
    function killGroup() {
      if (!child.pid) return;
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch (error) {
        if (error.code !== "ESRCH") throw error;
      }
    }
    let inputFailed = false;
    child.stdin?.on("error", () => { inputFailed = true; });
    child.stdin?.end(source);
    child.once("error", () => {
      clearTimeout(timer);
      resolve("launch failed");
    });
    child.once("exit", (code, signal) => {
      clearTimeout(timer);
      killGroup();
      if (timedOut) resolve("timeout");
      else if (inputFailed) resolve("input failed");
      else resolve(signal ?? (code === 0 ? "passed" : `exit ${code}`));
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await verify(process.argv.length === 3 ? process.argv[2] : "");
  console.log(`Repository verification: ${result}`);
  if (result !== "passed") {
    process.exitCode = 1;
    console.error("Report the blocker. For recurring failures use Learnings lookup read-only if available.");
  }
}
