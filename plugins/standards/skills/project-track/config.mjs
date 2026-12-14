import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function repository(config, origin) {
  const match = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/i.exec(origin);
  if (!match || !/^[a-z0-9-]+$/i.test(config.owner) || typeof config.owner !== "string" ||
      match[1].toLowerCase() !== config.owner.toLowerCase() || /^\.+$/.test(match[2]) ||
      !Number.isSafeInteger(config.project) || config.project < 1 || !/^PVT_[\w-]+$/.test(config.id)) {
    throw Error("Expected a configured personal GitHub origin and a pinned project");
  }
  return { owner: config.owner, project: config.project, id: config.id, repo: match[2] };
}

export function context(cwd) {
  const file = join(homedir(), ".config", "standards", "project.json");
  let config;
  try {
    config = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw Error("Missing or invalid personal project config");
  }
  const origin = execFileSync("git", ["remote", "get-url", "origin"], {
    cwd, encoding: "utf8", timeout: 750, stdio: ["ignore", "pipe", "ignore"],
  });
  return repository(config, origin.trim());
}

export function reminder(cwd) {
  try {
    context(cwd);
    return "Use the project-track skill on implementation start, review handoff, confirmed defect or release. Track only the current task. Ask before creating issues, public edits or publishing outcome markers. No writes for read-only tasks.";
  } catch {
    return "";
  }
}
