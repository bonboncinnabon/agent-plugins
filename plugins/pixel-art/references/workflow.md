# Recovery from an approved illustration

Find the approved raster, not a scaled screenshot or a rejected redraw. Keep an untouched copy and digest. Mark the tilt, contact points, repeating shapes, smallest gaps, eyes, motion marks, shadow and other signatures. Choose a crop with space around them. When two themes exist, prefer the version with the cleanest separation. Check whether any matte colors occur inside the art.

## A repeatable trial

Use an empty temporary directory. These are optional local tools. Set SOURCE to an isolated square crop and PALETTE to a comma-separated list of six-digit hex colors without hashes, including the matte. Preserve aspect ratio by padding a rectangular crop first. Record the actual versions. Use ImageMagick 7 and [Sprite Fusion Pixel Snapper](https://github.com/Hugo-Dz/spritefusion-pixel-snapper) 1.0.0 for this example.

```sh
spritefusion-pixel-snapper "$SOURCE" auto.png
N=56
magick "$SOURCE" -sample "${N}x${N}" -sample 400% cells.png
spritefusion-pixel-snapper cells.png fixed.png 40 --pixel-size 4 --palette "$PALETTE"
magick identify -format '%f %wx%h %k colors\n' auto.png fixed.png
```

The automatic grid can change proportions. In the fixed trial, nearest sampling sets the drawing grid and 4× replication gives the grid detector a known spacing. The 40 is an intermediate quantization budget, independent of the number of final colors. This process cannot restore a missing gesture. If Snapper is unavailable, a direct nearest sample can serve as a labeled baseline. Never call it a recovered original grid.

For a target of 28 logical pixels on a 2× display, try 56 first. Compare other densities at **the same** visual size if warranted. A 32- or 48-cell option may need fractional scaling. Preserve intentional chunkiness and avoid a universal size rule.

## Choose the registration

1. Check every outer row and column. A run may add a bottom or right row. Remove it only after proving it contains exclusively padding. Reject a crop that clips ink, effects or shadow. Never stretch a non-square result back into shape.
2. If the sampling loses features, test a few crop origins and extents for the entire motif. Judge the same landmarks in each. If a source has a heavy outline around every repeated form, preserve that rhythm. Do not thin one isolated edge.
3. Separate the exterior with a connected background fill when a global color key would punch holes in the art. Verify internal gaps and disconnected effects separately. For paired backgrounds, compare registered mattes before relying on differences. Keep the silhouette shared when required.
4. Consolidate colors by material. Control stray edge shades without losing intentional glints. Inspect the result on both target backgrounds and use [the local checks](checks.md) for small features and variants.
5. Record source crop coordinates, padding, scale, grid alignment, settings, palette, transparency method, output hashes and grounds for each rejection. Keep a labeled history in the owner's approved location. If no shared location is authorized, keep it local.

## Proof sheet

Show the approved reference, best conversion and neighbors at the same control size first. Follow with unfiltered integer close-ups of the original PNGs. Keep raw downloads separate. A 2× sample preview is not a native screenshot. Distinguish source flaws, conversion damage and renderer problems. Present only viable choices and stop at the applicable approval boundary.
