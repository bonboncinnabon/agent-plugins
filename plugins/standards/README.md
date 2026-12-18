# Standards

Portable engineering commandments and low-noise lifecycle guidance for Claude Code and Codex.

## What it does

- Loads all ten commandments in root sessions, after compaction, and for newly started subagents.
- Selects supporting rules by lifecycle, role, and affected path.
- Uses compact rule IDs after the initial load.
- Keeps successful or irrelevant hooks silent.
- Stores only minimal delivery metadata for deduplication and prunes it after seven days.
- Never blocks a tool, approves a permission, or forces a continuation loop in version 1.

Hooks provide the automatic behavior. You do not need to invoke a command or
skill to receive Standards. `/standards:standards` in Claude and `$standards` in
Codex are optional inspection tools; the initialization skill only proposes a
repository overlay and must ask before writing.

The canonical policy is under `standards/`. Generated host manifests, skill metadata, and hook maps are produced from the repository's neutral plugin records.

Claude Code and Codex may request a one-time hook review after installation or
whenever hook definitions change. Marketplace addition, plugin installation, and
hook confirmation remain separate host-controlled steps. Codex CLI and Desktop
share the installed plugin but maintain explicit hook trust.

## Repository overlays

Place an overlay at `.standards/standards.json`:

```json
{
  "schemaVersion": 1,
  "extends": "default",
  "rules": []
}
```

With `extends: "default"`, repository rules add to or override supporting defaults. Without it, repository rules replace supporting defaults. The ten commandments and precedence rule are immutable.

## Boundaries

Version 1 supports macOS and Linux with Node 22. It is language-neutral and does
not run formatters, compilers, linters, regex security scans, or an MCP server.

## Optional review tools

Request `review-once BASE HEAD` in a fresh thread with the actual acceptance
criteria. Use pinned commits in a clean checkout. This is an AI review instruction,
not a Stop hook or a sandbox. Keep the reviewer read-only. Require a changed line,
reachable failure or explicit rule, and a way to verify it. Ask for verification
of named issues separately. There is no automatic fix or resubmission.

For implementation, run `node skills/review-once/checks.mjs src/main.rs --symbols getDisplayScale`
from the plugin directory with known changed names. It suggests zero to two checks
for preview accuracy, recovery, integration contracts, platform differences or UI
state. Generic names can miss risks. Confirm relevance in the diff and reuse tests.
Retest a failure once after a fix, then report any remaining blocker. These are
agent instructions. Only the suggestion cap is enforced by the selector.
Static review gets the same hints in its existing path budget without running tests.

`plannotator-manual` opens an existing plan or a Git diff for human feedback
only on request. Install the Plannotator CLI separately. No Inbox, account or
extra integration is required. Both skills also work as ordinary skill folders
in hosts without a plugin marketplace. Use one delivery mechanism per host.

Use `dev-tools` for optional ast-grep, Difftastic, Playwright CLI, Portless
and existing build runners. The skill uses tools on PATH and does not install
binaries or select an agent. Keep host names and machine-specific build
credentials outside the plugin.

## Personal GitHub Projects (opt-in)

Create `~/.config/standards/project.json` on each participating personal machine.
Use the exact owner login, personal project number and node ID from
`gh project view NUMBER --owner LOGIN --format json`.

```json
{"owner":"example","project":1,"id":"PVT_replace_with_actual_id"}
```

Use a private board with Backlog, Ready, In progress, Verifying and Shipped.
Disable automatic shipping on close or merge and automatic issue closure.
Node 22 and authenticated gh with project and repository access are required.
Session start reads local config and origin only. The lead agent calls the
[project-track skill](skills/project-track/SKILL.md) at task boundaries.
Hosts without hooks can load this skill directly. Preview from a checkout with
`node /absolute/path/to/skills/project-track/track.mjs 123 --kind feature --estimate 3`.
Only add `--apply` to commit the proposed board and private repository changes.
Use an existing numeric Estimate field. Choose 1, 2, 3 or 5 before adding an
issue or updating an unsized one. The skill gives examples. A preview with
`estimateRequired: true` needs another preview with `--estimate N` before apply.
Only `--reestimate --estimate N` replaces a saved estimate. Apply rereads the
card to verify the result. Missing or incompatible fields block issue updates.
Apply may create missing labels. For new issues, follow the
[issue approval rules](skills/project-track/SKILL.md#issue-approval). Public edits
and outcome markers require separate approval. Remove the config to opt out. Concurrent updates
are verified but GitHub does not provide a transaction across these operations.

### Project outcomes

The [project-outcomes skill](skills/project-outcomes/SKILL.md) reads GitHub
metadata for all active owned non-fork repos visible to gh. It scans history
without checking out repositories. Board checks omit archived cards and bots.
A linked PR can be represented by its issue. Missing parent cards, ambiguous
metadata, recent merges and stale statuses need review. No fixes run automatically.

Run `node skills/project-outcomes/outcomes.mjs` from the plugin directory.
Append `--csv` for grouped rates. The optional `--daily` mode stores only
aggregate results and gap identifiers under `~/.config/standards/outcomes-PROJECT_ID.json`.
A single external scheduler can invoke this mode. Ordinary reports do not
advance the baseline. Remove the snapshot to reset it.

Use a standalone Shipped line with a UTC calendar date on one canonical
feature, and a Defect-of line on one confirmed bug per root cause. Workflow
is optional. Found defaults to bug creation. Windows include the release day
and exclude day 7 or 30 respectively. A feature enters the denominator after
the whole window has elapsed. The report cannot detect unreported defects.
Offline JSON is an array of records with repo, number, created_at (UTC date),
labels (strings) and body. Use a point-in-time export for historical reports.
