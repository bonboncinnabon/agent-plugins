# Pixel Art

A local workflow for making pixel sprites look like the artwork you approved. Use the same plugin in Claude Code and Codex.

| Request | Skill |
| --- | --- |
| “Turn this approved illustration into one 28 px sprite proof.” | [pixel-art-proof](skills/pixel-art-proof/SKILL.md) |
| “Which version still reads as jumping at normal size?” | [pixel-art-review](skills/pixel-art-review/SKILL.md) |
| “Check this strip against these ordered approved frames.” | [pixel-art-pack](skills/pixel-art-pack/SKILL.md) |

Install `pixel-art@bonboncinnabon` using the [marketplace instructions](../../README.md). In Claude Code, use `/pixel-art:pixel-art-review`. In Codex, use `$pixel-art-review`. You can also describe the work directly.

Keep concept approval, sprite approval and authorization to integrate separate. Visual inspection comes first. A pixel-perfect export of a weak drawing is still a weak drawing.

[The checks](references/checks.md) use Node 22 and ImageMagick 7. [Grid recovery](references/workflow.md) can use Sprite Fusion Pixel Snapper. [Editable exports](references/packaging.md) can use Aseprite. The plugin includes no generators, third-party extensions, cloud accounts, credentials, hooks or background uploads. Use the host's image generator when available. [Tool options](references/tools.md) cover alternatives.

Run `npm run test:pixel-art` from the repository for offline tests. See [behavioral evaluations](evals/README.md) for the separate agent trials.
