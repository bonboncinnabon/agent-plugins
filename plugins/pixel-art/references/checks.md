# Read-only checks

Resolve `PIXEL_ART` to the plugin directory two levels above this skill's directory. Use Node 22 and ImageMagick 7 on PATH. No account or service is needed. Read stdout as JSON. Exit 0 means the requested mechanical check completed, 1 indicates a comparison mismatch or empty inspection, and 2 means invalid input or a tool failure. If unavailable, report the gap and continue applicable visual checks.

```sh
node "$PIXEL_ART/scripts/check.mjs" inspect focused.png FFF3BD
node "$PIXEL_ART/scripts/check.mjs" pair light.png dark.png
node "$PIXEL_ART/scripts/check.mjs" verify strip.png idle.png run.png jump.png
```

- **inspect** reports the SHA-256 of the input file, visible count, partial alpha count, ink bounds, smallest clear margin and RGB histogram. A null palette means at least 256 colors. Require binary alpha and a clear gutter when the brief calls for hard, isolated sprites. A grounded character may intentionally touch the floor. Do not trim by default.
- The optional six-digit RGB value measures a small feature on an even grid. Each offset lists areas of eight-connected clusters after sampling one pixel per 2 × 2 block. For a pair of eyes in a unique color, inspect all four offsets for a missing eye, a merger or an unstable single cell. Other uses of the same color can inflate this count. This diagnostic is a stress test. It cannot describe the actual renderer or judge the expression.
- **pair** checks identical alpha at every coordinate and counts all visible differences. `first` includes recolors. `firstAlpha` locates the first silhouette mismatch. A passing pair can have completely different colors. Confirm the allowed accent changes against both approved files with **verify**.
- **verify** accepts one row of equal-size PNGs, up to 128 frames. Supply every reference in explicit order. It checks geometry, alpha and visible RGB, ignoring RGB only under zero alpha. Indexes and mismatch coordinates are zero-based. Verify each theme and the reopened editor export separately. A matching strip can still contain bad art or the wrong approved revision. Cross-check source hashes, labels and runtime indices.

Use ordinary static sprite PNGs up to 16 MiB and 4 megapixels, at most 8 bits per channel. Preserve original files. Audit color profiles separately when display color management matters.
