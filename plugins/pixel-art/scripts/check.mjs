#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { compareStrip, inspect, phases } from "./pixels.mjs";

const usage = `node check.mjs inspect sprite.png [RRGGBB]
node check.mjs pair light.png dark.png
node check.mjs verify strip.png frame0.png [frame1.png ...]`;

// Decode only bounded local PNG bytes. No shell interpolation or image-filename syntax.
function readPng(path) {
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 16 * 1024 * 1024) throw Error("Expected a PNG file up to 16 MiB");
  const bytes = readFileSync(path);
  if (bytes.length < 33 || bytes.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
      bytes.toString("ascii", 12, 16) !== "IHDR") throw Error("Invalid PNG header");
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (!width || !height || width > 16384 || height > 16384 || width * height > 4194304 ||
      bytes[24] > 8) throw Error("Expected a sprite PNG up to 4 megapixels, at most 8 bits per channel");
  const { status, stdout, error } = spawnSync("magick",
    ["-limit", "memory", "128MiB", "-limit", "disk", "0", "png:-", "-depth", "8", "rgba:-"],
    { input: bytes, timeout: 15000, maxBuffer: 4 * width * height + 1024 });
  if (error?.code === "ENOENT") throw Error("ImageMagick 7 (magick) is required to decode PNGs");
  if (error || status !== 0 || stdout.length !== 4 * width * height) throw Error("PNG decoding failed for " + path);
  return { width, height, pixels: stdout, sha256: createHash("sha256").update(bytes).digest("hex") };
}

function main(mode, args) {
  if (mode === "--help") return console.log(usage);
  const [file, ...rest] = args;
  if (!file || args.length > 129) throw Error(usage);
  if (mode === "inspect" && rest.length <= 1) {
    const frame = readPng(file);
    const report = { file, sha256: frame.sha256, ...inspect(frame) };
    if (rest.length) report.offsets = phases(frame, rest[0]);
    console.log(JSON.stringify(report, null, 2));
    if (!report.visible) process.exitCode = 1;
    return;
  }
  const pair = mode === "pair";
  if (pair ? rest.length !== 1 : mode !== "verify" || !rest.length) throw Error(usage);
  const sheet = readPng(file);
  if (sheet.width % rest.length) throw Error("Uneven strip or incorrect frame count");
  const frames = rest.map(name => {
    const frame = readPng(name);
    if (frame.width !== sheet.width / rest.length || frame.height !== sheet.height)
      throw Error("Unexpected dimensions for " + name);
    return frame;
  });
  const results = compareStrip(sheet, frames).map(result => ({
    ...result, reference: rest[result.index], sha256: frames[result.index].sha256,
  }));
  const pass = results.every(r => (pair ? r.alphaChanged : r.changed) === 0);
  console.log(JSON.stringify({ mode, file, sha256: sheet.sha256, pass, results }, null, 2));
  if (!pass) process.exitCode = 1;
}

try {
  main(process.argv[2], process.argv.slice(3));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
