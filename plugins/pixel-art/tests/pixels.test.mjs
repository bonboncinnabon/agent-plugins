import assert from "node:assert/strict";
import test from "node:test";
import { compareStrip, inspect, phases } from "../scripts/pixels.mjs";

// Synthetic RGBA samples. No proprietary illustrations or editor are required.
function frame(width, height, points = []) {
  const pixels = Buffer.alloc(width * height * 4);
  for (const [x, y, rgb = 0xabcdef, alpha = 255] of points) {
    const offset = (y * width + x) * 4;
    pixels.writeUIntBE(rgb, offset, 3);
    pixels[offset + 3] = alpha;
  }
  return { width, height, pixels };
}

test("detects a clipped effect and partial-alpha fringe", () => {
  const report = inspect(frame(8, 6, [[2, 1], [5, 4], [7, 1, 0x123456, 120]]));
  assert.equal(report.gutter, 0);
  assert.equal(report.partial, 1);
  assert.deepEqual(report.bounds, { left: 2, top: 1, width: 6, height: 4 });
  assert.deepEqual(report.palette, { abcdef: 2, "123456": 1 });
});

test("transparent pixels never expand the bounds or palette", () => {
  const blank = inspect(frame(4, 6, [[0, 0, 0xabcdef, 0]]));
  assert.equal(blank.bounds, null);
  assert.equal(blank.gutter, null);
  assert.deepEqual(blank.palette, {});
  assert.equal(inspect(frame(6, 6, [[2, 2]])).gutter, 2);
});

test("all offsets retain two features when both occupy complete blocks", () => {
  const points = [0, 1].flatMap(y => [0, 1, 6, 7].map(x => [x, y]));
  const report = phases(frame(8, 4, points), "ABCDEF");
  assert.deepEqual(report.map(r => r.areas), [[1, 1], [1, 1], [1, 1], [1, 1]]);
});

test("a one-cell eye vanishes in three registrations", () => {
  const image = frame(8, 4, [[0, 0], [1, 0], [1, 1], [0, 1], [7, 1]]);
  assert.deepEqual(phases(image, "abcdef").map(r => r.areas.length), [1, 1, 1, 2]);
});

test("diagonal pixels join, opposite row ends do not wrap", () => {
  const image = frame(10, 6, [[8, 0], [0, 2], [2, 4]]);
  assert.deepEqual(phases(image, "abcdef")[0].areas, [2, 1]);
  assert.throws(() => phases(image, "bad"), /RRGGBB/);
  assert.throws(() => phases(frame(3, 4), "abcdef"), /even/);
});

const a = frame(3, 2, [[0, 1]]);
const b = frame(3, 2, [[2, 0]]);
const strip = frame(6, 2, [[0, 1], [5, 0], [4, 1, 0x112233, 0]]);

test("same visible pixels match despite hidden RGB", () => {
  assert.deepEqual(compareStrip(strip, [a, b]).map(r => r.changed), [0, 0]);
});

test("reversed references fail even with matching dimensions and palette", () => {
  const report = compareStrip(strip, [b, a]);
  assert.deepEqual(report.map(r => r.changed), [2, 2]);
  assert.deepEqual(report[1].first, { x: 2, y: 0 });
});

test("a palette-only variant preserves the silhouette but fails exact verification", () => {
  const altered = frame(3, 2, [[0, 1, 0x123456]]);
  const [result] = compareStrip(a, [altered]);
  assert.equal(result.alphaChanged, 0);
  assert.equal(result.changed, 1);
});

test("an earlier accent change cannot hide the first alpha mismatch", () => {
  const both = frame(6, 2, [[0, 1, 0xaabbcc], [5, 0]]);
  const changed = frame(6, 2, [[0, 1, 0x123456], [5, 0], [3, 1]]);
  const [result] = compareStrip(both, [changed]);
  assert.deepEqual(result.first, { x: 0, y: 1 });
  assert.deepEqual(result.firstAlpha, { x: 3, y: 1 });
});

test("one changed eye and an alpha error are attributed to the right frames", () => {
  const revised = frame(6, 2, [[0, 1, 0xabcdee], [5, 0, 0xabcdef, 254]]);
  const report = compareStrip(revised, [a, b]);
  assert.deepEqual(report.map(r => [r.changed, r.alphaChanged]), [[1, 0], [1, 1]]);
  assert.deepEqual(report[1].first, { x: 2, y: 0 });
});

test("wrong geometry, missing references and truncated data fail closed", () => {
  assert.throws(() => compareStrip(strip, []), /approved/);
  assert.throws(() => compareStrip(strip, [a]), /dimensions/);
  assert.throws(() => compareStrip(strip, [a, frame(2, 2)]), /index 1/);
  assert.throws(() => inspect({ ...a, pixels: Buffer.alloc(4) }), /RGBA/);
});
