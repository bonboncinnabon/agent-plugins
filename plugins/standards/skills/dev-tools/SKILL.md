---
name: dev-tools
description: Use shared command-line tools for syntax search, structural diffs, isolated web previews, browser checks and existing remote build runners. Use when asked for these tools or a portable development setup.
---

# Shared developer tools

Use only the requested capability. Respect repository instructions, machine configuration and existing running sessions. Keep provider, model, global Git defaults and agent permissions unchanged. Check the chosen command with `command -v`. If absent, report it instead of installing software or silently substituting another tool.

- Search with `rg -l` first. For syntax, use `ast-grep run -l LANGUAGE -p 'PATTERN' PATH` on those files. Quote patterns so the shell preserves metavariables. Follow symbol references when checking callers. Bound results to the relevant lines.
- For structural inspection use `git -c diff.external=difft diff BASE...HEAD -- PATH` or omit the range for unstaged changes. Check `git diff --name-status` separately for renames, deletions and binaries. Use plain Git for patches and review line numbers.
- For web worktrees with a dev script, use `PORTLESS_PORT=1355 PORTLESS_HTTPS=0 PORTLESS_SYNC_HOSTS=0 portless run` if the project supports HTTP. Use the printed URL. Do not take over a route, modify host mappings, expose a service to the network or trust a certificate without permission. Stop only the processes you started.
- Test the actual preview using `playwright-cli -s=UNIQUE open URL`, then `snapshot`, interact by current element references, verify the expected result and `close` the same session. Avoid recording credentials or unrelated pages.
- For a remote build, use the project's documented runner and existing SSH configuration. When available, use `savehouse-build status` from the chosen checkout before `savehouse-build android`. Confirm the local and remote commit and clean state. If out of sync, stop and report the mismatch. Never transfer credentials, force a checkout, enable agent forwarding, bypass a lock or deploy. Check the command exit and report the tested revision.
