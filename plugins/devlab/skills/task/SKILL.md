---
name: task
description: Plan, create or correct Notion tasks individually or in explicit batches, with optional proposer and critic review.
---

# Plan tasks

Read and follow [the write policy](../../domain/write-policy.md) first, including preflight, decision check and verified execution. Preserve the caller's mode and scope, including capture restrictions.

1. Validate `.devlab/config.yaml`, the configured project and Tasks relation. Require search, fetch, query and the needed mutation capabilities from [the connector contract](../../domain/notion-capabilities.md). Resolve requested parents and fetch siblings.
2. Enumerate requested outcomes and dependencies. Use [the task rules](reference/task-schema.md) and [page template](templates/story-output.md). Validate the complete hierarchy, point totals, required properties and each intended parent relation before writing. Start new tasks in Backlog. Route status changes through [task-transition](../task-transition/SKILL.md).
3. For interactive planning, collaborate on scope and acceptance criteria. If requested, use [proposer](reference/proposer.md) and [critic](reference/critic.md) perspectives, in separate passes when isolated agents are unavailable. For clear authorized requests proceed without debate or section approvals.
4. Present the full itemized plan when confirmation is needed. Check duplicates across all items and existing records. Create parents before children and verify each returned relation. For corrections preserve unrelated fields. Count each Task's points once.
