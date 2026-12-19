# Changelog

## [0.7.0] - 2026-12-20

- Keep the commandments on demand, scope rule delivery by role and path, and limit selector reminders to relevant implementation edits.
- Add an opt-in, digest-pinned repository verifier and read-only Learnings guidance for recurring failures.

Release tag: `standards--v0.7.0`.

## [0.6.0] - 2026-12-18

### Added

- Project Track previews and verifies numeric issue estimates. Status changes preserve existing estimates unless explicitly resized.

### Fixed

- Project tracking respects explicit standing approval in a personal Orca profile for a requested implementation issue after verifying the private repository and account.

Release tag: `standards--v0.6.0`.

## [0.5.0] - 2026-12-15

### Added

- Shared, bounded change-specific verification hints for implementation and static review. No new hooks, model calls or test execution by the selector.

Release tag: `standards--v0.5.0`.

## [0.4.0] - 2026-12-15

### Added

- Read-only project reconciliation and release outcomes across owned repositories with optional local snapshot comparison.

Release tag: `standards--v0.4.0`.

## [0.3.0] - 2026-12-15

### Added

- Opt-in GitHub project tracking for owned repositories, with a local session reminder, private board updates, sub-issues, labels and approval gates for outcome tracking.

Release tag: `standards--v0.3.0`.

## [0.2.0] - 2026-12-14

### Added

- Opt-in single-pass review and local Plannotator skills. No new hooks.
- Added provider-independent developer tool guidance for local verification and remote builds.

Release tag: `standards--v0.2.0`.

## [0.1.2] - 2026-07-31

### Added

- Added bounded, edit-time guidance for durable source comments, including
  legitimate contracts and safety exceptions without heuristic scoring or
  automatic comment removal.

Release tag: `standards--v0.1.2`.

## [0.1.1] - 2026-07-31

### Fixed

- Restored Claude's conventional `hooks/hooks.json` package layout and moved
  the Codex hook map to the explicitly declared `hooks/codex-hooks.json`, so
  Claude no longer auto-discovers and runs the Codex commands alongside its own.

Release tag: `standards--v0.1.1`.

## [0.1.0] - 2026-07-30

### Added

- Ten canonical engineering commandments and precedence rule.
- Structured supporting-rule registry and repository overlays.
- Advisory host-specific Claude and Codex lifecycle hooks with bounded, deduplicated output.
- Automatic root-session, compacted-continuation, plan, edit, and subagent delivery.
- Safe compact Git context and minimal seven-day delivery state.
- `standards` and `standards-init` skills with native host metadata.
- Dual-host manifests and deterministic package-shape validation.

### Changed

- Removed the unreleased completion lifecycle and invalid `PreCompact`/`Stop`
  advisory responses before the initial release.
- Codex declares its hook map explicitly and pins host validation to `0.146.0`.

Release tag: `standards--v0.1.0`.
