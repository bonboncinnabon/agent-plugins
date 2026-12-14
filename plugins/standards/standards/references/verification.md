# Verification

- Define the observable contract before choosing the test surface.
- Run the narrowest relevant test first, then broaden in proportion to blast radius.
- Exercise absence, boundaries, failures, concurrency, and external effects when relevant.
- Treat fresh command output as evidence; do not infer a check passed because a related step was green.
- Report unverified surfaces and accepted races explicitly.

## Change-specific checks (VERIFY-BEHAVIOR and VERIFY-BOUNDARIES)

The lead implementer selects once per change at handoff. From the installed plugin use
`node skills/review-once/checks.mjs <changed paths> [--symbols <identifiers>]`.
Use only paths in this task and meaningful changed identifiers already in context.
Quote arguments literally. Never pass source, values or credentials. Skip this step
for docs, test-only, generated or cosmetic work. Do not scan the checkout for inputs.

- Confirm the trigger in the changed behavior. Discard incidental matches, including renames. Replace a suggestion if a more important risk is evident. Prioritize data loss and user-visible failures. No match means no extra default check.
- Spend at most two extra behavioral checks across the whole change. Reuse fresh evidence for this revision. Prefer one existing focused test or fixture per risk. Do not touch live resources. When a device or service is unavailable, report the gap. Never substitute a mock for a real-device claim.
- After an authorized fix, rerun only the failing check once. If still failing, report the blocker and evidence. Do not launch a new review, agent or retry cycle. Carry used checks and outcomes into handoffs and compaction. Explicit instructions and mandatory repository checks take precedence.
- For static review use only the pinned scope map and already budgeted evidence. Never run repository scripts, repair code or start another pass.
