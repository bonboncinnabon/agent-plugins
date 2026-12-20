# Lossless handoff

Before editing, keep a receipt for each approved file. Include its name, revision, SHA-256, cell size, display size, sheet, zero-based slot, theme exceptions and the owner's approval. If two revisions conflict, resolve the exact file first.

## Editable masters

Use a fresh output location. Import the approved PNGs at 100% on equal transparent canvases. Copy existing pixels into named layers if editability requires it. A useful split is color, contour and an optional hidden dark accent layer. Only use overrides on a common silhouette when alpha matches. Include a palette for future editing. Never remap or apply automatic smoothing on export.

Create all frames before making single-frame tags. Adding frames after tags can extend earlier ranges. Save, reopen and confirm each tag starts and ends at the intended index. Use a normal batch process with [Aseprite CLI](https://www.aseprite.org/docs/cli/) or the user's preferred editor. For a horizontal strip with default visible layers, from a fresh output directory:

```sh
aseprite --batch master.aseprite --sheet-type horizontal --sheet export.png --data frames.json --list-tags
```

Export again with the correct variant layers visible. Check names, single-frame ranges, order, dimensions, alpha and every visible pixel using [the local checks](checks.md). Without the editor, report that the layered round trip remains unverified.

Preserve user documents and running editor sessions. Let batch mode exit normally. If the operating system blocks GUI registration even in batch mode, stop repeated launches. Use authorized desktop access or report the missing check. Never kill an unrelated editor.

## Rendering

Keep backing pixels and logical units separate. For a 56 × 56 frame shown at 28 CSS px, a horizontal strip renders 28 px high and advances by 28 px per slot. This example is a 1:1 source mapping at device scale 2. At device scale 1 test detail survival. Use integer positions and nearest sampling for hard pixels.

Verify the actual loaded sheet, its logical stride, graphics filtering and page zoom. Capture the base, hover, pressed, selected and disabled states where supported. Compare each opaque rendered pixel at the matching device scale. Isolate the art against a common matte for a separate reference comparison. A selection dot and its ring can obscure an eye or a cursor even when every file is correct. Fix the shared marker around the family, then retest all selectable frames and themes. Keep hit areas and accessibility names intact.
