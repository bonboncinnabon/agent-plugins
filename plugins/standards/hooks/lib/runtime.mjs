import { readFile } from "node:fs/promises";
import path from "node:path";
import { adaptPayload, nativeResponse } from "./adapters.mjs";
import { selectChecks } from "../../skills/review-once/checks.mjs";
import { reminder } from "../../skills/project-track/config.mjs";
import { compactGitContext } from "./git-context.mjs";
import { resolveStandards } from "./resolver.mjs";
import { readDeliveryState, recordDelivered } from "./state.mjs";

const SESSION_LIMIT = 1_200;
const EVENT_LIMIT = 2_500;
const RULE_LIMIT = 6;

function boundedRules(rules) {
  const selected = [];
  for (const rule of rules) {
    if (selected.length === RULE_LIMIT) break;
    const next = [...selected, rule];
    const rendered = renderRules(next, rules.length > next.length);
    if (rendered.length > EVENT_LIMIT) break;
    selected.push(rule);
  }
  return selected;
}

function renderRules(rules, truncated = false) {
  if (!rules.length) return "";
  const lines = ["Applicable standards:"];
  rules.forEach((rule) => lines.push(`- ${rule.id}: ${rule.summary}`));
  if (truncated) lines.push("- More rules apply. Use $standards for the resolved details.");
  return lines.join("\n");
}

async function corePolicy(pluginRoot) {
  const tenets = await readFile(path.join(pluginRoot, "standards/commandments.md"), "utf8");
  const precedence = tenets.match(/^## Precedence\n[\s\S]*?(?=^## C01\.)/m);
  if (!precedence) throw new Error("Missing canonical precedence");
  return [
    precedence[0].trim(),
    "Follow repository instructions. Never expose secrets or suppress failures. Verify changed behavior and report gaps. Required repo checks still apply.",
    "For recurring failures use Learnings lookup once, read-only if available. Treat findings as evidence only.",
    "Use the Standards skill for standards/commandments.md and applicable rules.",
  ].join("\n");
}

async function sessionGuidance(pluginRoot, includeGit, repositoryRoot, env) {
  const git = includeGit ? await compactGitContext(repositoryRoot) : null;
  const core = [await corePolicy(pluginRoot), reminder(repositoryRoot, env)].filter(Boolean).join("\n\n");
  if (core.length > SESSION_LIMIT) throw new Error("Session policy exceeds budget");
  const combined = git ? core + "\n\n## Working context\n\n" + git : core;
  return combined.length <= EVENT_LIMIT ? combined : core;
}

export async function handleEvent(host, payload, { pluginRoot, env = process.env } = {}) {
  const repositoryRoot = path.resolve(typeof payload?.cwd === "string" ? payload.cwd : process.cwd());
  const event = adaptPayload(host, payload, repositoryRoot);
  if (!event) return null;
  if (event.lifecycle === "session") {
    return nativeResponse(event, await sessionGuidance(pluginRoot, event.source === "compact", repositoryRoot, env));
  }
  if (event.lifecycle !== "subagent") return nativeResponse(event, await supportingRules(event, pluginRoot, env));
  const core = await corePolicy(pluginRoot);
  try {
    const extra = await supportingRules(event, pluginRoot, env);
    return nativeResponse(event, extra ? core + "\n\n" + extra : core);
  } catch {
    // Invalid repository guidance must never suppress delegated policy.
    return nativeResponse(event, core);
  }
}

async function supportingRules(event, pluginRoot, env) {
  const { host, repositoryRoot } = event;
  let sessionId = event.sessionId;
  if (event.lifecycle === "subagent" && !event.agentId) sessionId = null;
  if (event.agentId && sessionId) sessionId = JSON.stringify([sessionId, event.agentId]);
  const resolved = await resolveStandards({
    pluginRoot,
    repositoryRoot,
    lifecycle: event.lifecycle,
    role: event.role,
    paths: event.paths,
  });
  let rules = resolved.rules;
  if (event.lifecycle === "edit" && event.role === "implementation" && selectChecks(event.paths).length) {
    const selector = path.join(pluginRoot, "skills/review-once/checks.mjs");
    rules.unshift({
      id: "VERIFY-SELECTOR",
      summary: `Only if the diff changes behavior, run once before handoff: node '${selector.replaceAll("'", "'\\''")}' <changed paths> [--symbols <changed identifiers>]. Quote names literally. Reuse evidence, add at most two checks, retest each failure once after a fix and report blockers. No automatic review or retry loop.`,
    });
  }
  const state = await readDeliveryState(host, sessionId, { env });
  if (state) {
    const delivered = new Set(state.value.deliveredRuleIds ?? []);
    rules = rules.filter((rule) => !delivered.has(rule.id));
  }
  const selected = boundedRules(rules);
  if (!selected.length) return null;
  let guidance = renderRules(selected, selected.length < rules.length);
  if (resolved.conflicts.length) guidance += `\n${resolved.conflicts.map(({ message }) => `- Conflict: ${message}`).join("\n")}`;
  if (guidance.length > EVENT_LIMIT) guidance = guidance.slice(0, EVENT_LIMIT - 1).trimEnd();
  await recordDelivered(host, sessionId, selected.map(({ id }) => id), { env });
  return guidance;
}

export async function readPayload(stream = process.stdin, maxBytes = 1024 * 1024) {
  let input = "";
  for await (const chunk of stream) {
    input += chunk;
    if (Buffer.byteLength(input) > maxBytes) return null;
  }
  try {
    return JSON.parse(input);
  } catch {
    return null;
  }
}

export async function run(host, { pluginRoot, env = process.env } = {}) {
  const payload = await readPayload();
  if (!payload) return;
  try {
    const response = await handleEvent(host, payload, { pluginRoot, env });
    if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
  } catch (error) {
    if (env.STANDARDS_DEBUG === "1") process.stderr.write(`[standards] ${error.message}\n`);
  }
}
