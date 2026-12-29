# Local Antigravity and OpenCode packages, 2026-12-29

[Rulesync](https://github.com/dyoshikawa/rulesync) generates rules and skills for multiple agents from shared sources. Its target-specific feature matrix is a good precedent for keeping lifecycle integration host-specific. This repository already validates plugin metadata and skill inventories. Migrating them into a second configuration system would introduce another source of truth.

[vercel-labs/skills](https://github.com/vercel-labs/skills) supports local installation, renaming and updates. A single skill folder is too small a unit here. DevLab links to a shared domain directory and Project Outcomes imports Project Track. Build whole plugin trees, including the renamed sibling paths.

[Antigravity plugins](https://antigravity.google/docs/plugins/) support local directories, skills and persistent rules. With agy 1.5.32, validating the canonical Standards directory reported ignored metadata, commands and nested hooks. A minimal root manifest and a Markdown rule with an always_on trigger passed strict validation and installed with all seven skills. No host hook payload translation is required.

[OpenCode v2 skills](https://opencode.ai/docs/skills/) use directory names for IDs and accept absolute local sources. [Instructions](https://opencode.ai/docs/instructions/) accept absolute files. A JavaScript [plugin](https://opencode.ai/docs/plugins/) would add executable code for guidance that can travel as text. In 2.7.0 a fresh temporary server initially returned no skills, then listed all 34 local IDs alongside three built-ins on the next GET /api/skill. Query the same running instance after discovery.
