---
name: task-close
description: Close a task while preventing terminal parents from retaining non-terminal descendants.
---

# Close a task

Read and follow [the write policy](../../domain/write-policy.md) first. Use its preflight, decision check and verified execution for every change.

1. Validate `.devlab/config.yaml`. Require `search`, `fetch`, `query`, and `update` using `../../domain/notion-capabilities.md`.
2. Resolve the task by issue key, name, or URL; ask the user to choose if ambiguous.
3. Query every descendant. If any is non-terminal, require explicit scope for recursive closure of the listed descendants or cancel. Parent-only closure is invalid.
4. Show every affected issue key, current status, target status, and End Date in the plan. Validate each edge and its effects with [task-transition](../task-transition/SKILL.md), projecting earlier child closures during preflight and checking live descendants before each write.
5. After authorization, close descendants from leaves upward and close the parent last. Stop on the first connector failure and report completed and remaining updates.
6. If the selected item has a parent and all siblings are terminal, offer a separate confirmed closure of that parent.

Done and Won't Do are terminal. A parent cannot become terminal while any descendant is not terminal.
