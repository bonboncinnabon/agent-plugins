---
name: capture
description: Recognize opted-in private capture of clear personal commitments, standalone tasks, durable preferences and corrections in the user's own message, even without an explicit save request.
---

# Capture private commitments and preferences

Read and follow [the write policy](../../domain/write-policy.md) first. Check trusted active-profile capture authorization before any lookup. Without it, skip inference. An explicit task request belongs to [task](../task/SKILL.md).

1. Screen each statement independently using capture eligibility. Identify the allowed category and verify its private destination. Never search across profiles.
2. For project tasks follow [task](../task/SKILL.md) with capture restrictions intact. For standalone tasks and preferences use only the policy's inbox and live native memory routes respectively.
3. Run shared preflight, deduplication, correction and verified execution for the full set. Stop for review on ambiguity. Report only minimal outcomes.

This skill runs when invoked or selected by the host. It installs no background listener.
