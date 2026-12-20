// RGBA8, row major. Keep input decoding separate from the comparisons.
function dimensions({ width, height, pixels }) {
  if (![width, height].every(n => Number.isSafeInteger(n) && n > 0) ||
      pixels.length !== width * height * 4) throw Error("Invalid RGBA frame dimensions");
}

function same(a, i, b, j) {
  if (a[i + 3] !== b[j + 3]) return false;
  return !a[i + 3] || (a[i] === b[j] && a[i + 1] === b[j + 1] && a[i + 2] === b[j + 2]);
}

export function inspect(image) {
  dimensions(image);
  const { width, height, pixels } = image;
  const colors = new Map();
  let left = width, top = height, right = -1, bottom = -1, visible = 0, partial = 0;
  for (let p = 0; p < width * height; p++) {
    const i = 4 * p, a = pixels[i + 3];
    if (!a) continue;
    visible++;
    if (a !== 255) partial++;
    const x = p % width, y = Math.floor(p / width);
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
    const rgb = pixels.readUIntBE(i, 3);
    if (colors.size < 256 || colors.has(rgb)) colors.set(rgb, (colors.get(rgb) ?? 0) + 1);
  }
  const bounds = visible ? { left, top, width: right - left + 1, height: bottom - top + 1 } : null;
  const gutter = visible ? Math.min(left, top, width - 1 - right, height - 1 - bottom) : null;
  const palette = colors.size === 256 ? null : Object.fromEntries(
    [...colors].map(([rgb, count]) => [rgb.toString(16).padStart(6, "0"), count])
  );
  return { width, height, visible, partial, bounds, gutter, palette };
}

// Sample all registration offsets, counting eight-connected islands of one RGB value.
export function phases(image, hex) {
  dimensions(image);
  const { width, height, pixels } = image;
  if (width % 2 || height % 2) throw Error("2× sampling requires even dimensions");
  if (!/^[a-f0-9]{6}$/i.test(hex)) throw Error("Expected RRGGBB");
  const color = Number.parseInt(hex, 16);
  const result = [];
  for (const dy of [0, 1]) for (const dx of [0, 1]) {
    const remaining = new Set();
    for (let y = dy; y < height; y += 2) for (let x = dx; x < width; x += 2) {
      const p = y * width + x, i = 4 * p;
      if (pixels[i + 3] && pixels.readUIntBE(i, 3) === color) remaining.add(p);
    }
    const areas = [];
    for (const seed of remaining) {
      remaining.delete(seed);
      const stack = [seed];
      let count = 0;
      while (stack.length) {
        const p = stack.pop();
        count++;
        for (const row of [-2, 0, 2]) for (const col of [-2, 0, 2]) {
          const x = p % width + col;
          if (x < 0 || x >= width) continue;
          const next = p + row * width + col;
          if (remaining.delete(next)) stack.push(next);
        }
      }
      areas.push(count);
    }
    result.push({ dx, dy, areas: areas.sort((a, b) => b - a) });
  }
  return result;
}

export function compareStrip(sheet, frames) {
  dimensions(sheet);
  if (!frames.length) throw Error("Supply the approved PNGs in frame order");
  const { width, height } = frames[0];
  if (sheet.width !== frames.length * width || sheet.height !== height)
    throw Error("Strip dimensions do not match frame count and grid");
  return frames.map((frame, index) => {
    dimensions(frame);
    if (frame.width !== width || frame.height !== height)
      throw Error("Unexpected reference dimensions at index " + index);
    let changed = 0, alphaChanged = 0, first = null, firstAlpha = null;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = 4 * (y * sheet.width + index * width + x), j = 4 * (y * width + x);
      if (same(sheet.pixels, i, frame.pixels, j)) continue;
      changed++;
      if (sheet.pixels[i + 3] !== frame.pixels[j + 3]) {
        alphaChanged++;
        firstAlpha ??= { x, y };
      }
      first ??= { x, y };
    }
    return { index, changed, alphaChanged, first, firstAlpha };
  });
}
