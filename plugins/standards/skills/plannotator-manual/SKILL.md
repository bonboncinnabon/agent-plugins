---
name: plannotator-manual
description: Open a local interactive Plannotator plan or diff only when the user explicitly asks to annotate with Plannotator.
---

Use the local plannotator executable. If it is missing from PATH, check ~/.local/bin/plannotator. Never install hooks, start an inbox, share a URL or send feedback to another agent automatically.

- For an existing plan, run `plannotator annotate "path/to/plan.md"`. Confirm the file is the requested plan. For a plan in the conversation, pass only that plan to `plannotator annotate-last --stdin` via standard input.
- For local working changes use `plannotator review --git --no-git-remote-check`. For a branch, confirm the base and use `plannotator review --git --no-git-remote-check --diff-type branch --base <ref>`. If the target cannot be determined, ask.
- Keep the process attached while the user annotates. Return a concise summary of submitted notes, distinguish cancellation and errors from approval, and stop. Do not modify code or repeat a review unless asked.
