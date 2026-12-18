import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function validate(config) {
  if (typeof config?.owner !== "string" || !/^[a-z0-9-]+$/i.test(config.owner) ||
      !Number.isSafeInteger(config.project) || config.project < 1 || !/^PVT_[\w-]+$/.test(config.id)) {
    throw Error("Expected a personal account and pinned project");
  }
  return {owner: config.owner, project: config.project, id: config.id};
}

export function repository(config, origin) {
  const board = validate(config);
  const match = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/i.exec(origin);
  if (!match || match[1].toLowerCase() !== board.owner.toLowerCase() || /^\.+$/.test(match[2])) {
    throw Error("Expected a configured personal GitHub origin");
  }
  return { ...board, repo: match[2] };
}

export function settings() {
  const file = join(homedir(), ".config", "standards", "project.json");
  let config;
  try {
    config = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw Error("Missing or invalid personal project config");
  }
  return validate(config);
}

export function context(cwd) {
  const config = settings();
  const origin = execFileSync("git", ["remote", "get-url", "origin"], {
    cwd, encoding: "utf8", timeout: 750, stdio: ["ignore", "pipe", "ignore"],
  });
  return repository(config, origin.trim());
}

export function issueApprovalReminder(env) {
  if (!env.ORCA_CLI_COMMAND && !env.ORCA_TERMINAL_HANDLE) return "Ask before creating issues.";
  return "Ask before creating issues unless the personal profile explicitly preapproves the requested substantial implementation and you verify all project-track conditions, including a matching account and an owned private repository that is not a fork.";
}

export function reminder(cwd, env = process.env) {
  try {
    context(cwd);
    return `Use the project-track skill at issue creation, implementation start, review handoff, confirmed defect or release. Size new or unsized issues with numeric Estimate before applying. Track only the current task. ${issueApprovalReminder(env)} Ask before public edits or publishing outcome markers. No writes for read-only tasks.`;
  } catch {
    return "";
  }
}
