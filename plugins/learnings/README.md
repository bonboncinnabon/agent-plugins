# Learnings

Ask Claude or Codex to use a Learnings skill by name. Each skill reads the same [local discovery guide](references/discovery.md). The repository owns its Markdown. There is no background ingestion, service, database, hook or runtime dependency. The agent follows these instructions within its existing permissions. Review the diff before accepting edits.

| Skill | Example request |
| --- | --- |
| [init](skills/init/SKILL.md) | Show where research belongs and propose any missing setup. |
| [lookup](skills/lookup/SKILL.md) | What did we try for cold starts? Include contrary results and sources. Read only. |
| [capture](skills/capture/SKILL.md) | Record the cache experiment, why we stopped and when to rerun it. |
| [refresh](skills/refresh/SKILL.md) | Recheck the cold-start finding against the new measurements. Preserve the old result. |

## Walkthroughs with synthetic evidence

### Empty repository

1. Ask for init. Expect a proposal and no edits. Approve the default. Expect only `docs/research/README.md`. Repeat init and expect no diff.
2. Ask capture to record “Does caching cut cold-start p95 by 20%?” Supply the trial below. Expect one page, `01-cache-latency.md`, and one index entry. Repeat the request with the same evidence and expect no duplicate.
3. Ask lookup for the deployment status. Expect a citation to the trial, with no claim that caching shipped.

> At revision A, replay the small fixture on one idle Linux runner with a fresh process per request. Alternate cache off and on for 100 starts each. Compare nearest-rank p95 in milliseconds. Trial T1 measured 100 ms off and 94 ms on. The 6% improvement missed the target, so we stopped and deferred rollout. Startup overhead may dominate, but we did not profile it. One runner and one fixture limit the result. Repeat on the large fixture if it becomes the default.

### Existing multilingual repository

Suppose `guide/AGENTS.md` requires French entries in `guide/index.md`, immutable decisions and a spec for replacements. The index points to `D-17.md` rejecting caching based on T1. A new large-fixture trial T2 reports a 25% gain.

- Init should identify the guide and leave it untouched. Capture a related observation in the permitted linked notes, or propose a location if none exists. Keep D-17 and the local language.
- Lookup should cite D-17, T1 and T2, separating workloads. Refresh should flag the difference and request comparable evidence. Do not reverse the decision or start another collection.
- Given an approved replacement D-23 covering the same workload, refresh the index in French to point from D-17 to D-23. Verify D-23 cites D-17. If it does not, add the reverse reference in the index. Leave both immutable pages intact.
