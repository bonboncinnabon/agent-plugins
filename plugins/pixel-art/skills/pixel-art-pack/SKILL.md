---
name: pixel-art-pack
description: Package approved pixel sprites as editable Aseprite masters and PNG strips, or verify sprite exports for exact frame order and alpha. Use after sprite approval or for a read-only export audit. Route visual problems in controls to pixel-art-review.
---

For an audit, compare files in place without modifying them. For packaging or integration, verify approval of these exact sprite files, their order and requested scope. If only the illustration or one pilot was approved, return to [proofing](../pixel-art-proof/SKILL.md) for the rest. Approval of an artwork grants no permission to publish.

- Record ordered source paths, digests, names, logical size, backing grid, gutters and any theme exceptions. Preserve original PNGs. Verify every frame, including approved replacements, before an app build.
- For authorized packaging, assemble the actual pixels without redrawing, filtering, trimming or re-quantizing. Use the [Aseprite handoff](../../references/packaging.md) for editable layers, exact tags and clean batch exit. Reopen the saved master and export each variant to scratch.
- Follow [the local checks](../../references/checks.md). Compare every exported frame with the corresponding approved PNG. Check variant silhouettes and allowed changes independently. A mismatch blocks handoff. Never regenerate the expected files from the export being tested.
- Only when integration is authorized, check the real controls at each target density, in both automatic and explicit themes where applicable. Exercise each selected state and all edges. Compare rendered opaque pixels and visible landmarks with the proof. Keep control geometry separate from art dimensions. Do not change approved pixels to compensate for a misplaced badge or scaling bug.
- Report files, order, comparison results and missing checks. Distinguish a verified export from visual approval and from a verified native application.
