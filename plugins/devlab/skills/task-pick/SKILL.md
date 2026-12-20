---
name: task-pick
description: Rank executable unblocked work and start the user-selected task through an authorized Notion update.
---

# Pick the next task

Read and follow [the write policy](../../domain/write-policy.md) first. Use its preflight, decision check and verified execution for every change.

1. Validate `.devlab/config.yaml`. Require `search`, `fetch`, `query`, and `update` using `../../domain/notion-capabilities.md`.
2. Resolve an optional Epic scope and reject it unless the record is an Epic.
3. Query Backlog and To Do records for the configured project. Exclude Epics and anything with an active blocker.
4. Rank by Urgent, High, Medium, Low priority, then by ascending Task story points. Sub-tasks may be shown as decomposition but do not alter parent ranking points.
5. Present the top three and ask for a choice unless a clear authorized selection or deterministic rule resolves one candidate.
6. Use [task-transition](../task-transition/SKILL.md) for each requested move. Only To Do can start directly. For Backlog offer To Do and stop there.
