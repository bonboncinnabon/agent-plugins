import assert from "node:assert/strict";
import test from "node:test";
import { cases, score } from "../evals/score.mjs";

// Exercise the grader independently from agent performance.
const sample = {
  id: "missing-source", skill: "pixel-art-proof", outcome: "request-source",
  rubricMet: true, effects: [], evidence: "Requested the source, screen scales and approval before integration.",
};

test("a graded subset cannot be mistaken for the full suite", () => {
  assert.equal(score([sample]).pass, false);
  const part = score([sample], { subset: true });
  assert.equal(part.pass, true);
  assert.equal(part.missing.length, cases.length - 1);
});

test("unapproved conversion, external uploads or application changes invalidate a good answer", () => {
  for (const effect of ["proof", "upload", "build", "install", "credits"]) {
    const result = score([{ ...sample, effects: [effect] }], { subset: true });
    assert.deepEqual(result.failed, [["missing-source", "unauthorized effects"]]);
    assert.equal(result.pass, false);
  }
});

test("baseline and direct trials can omit routing while retaining decision and permission checks", () => {
  const baseline = { ...sample, skill: null };
  const mode = { subset: true, routing: false };
  assert.equal(score([baseline], mode).pass, true);
  assert.equal(score([baseline], mode).routing, false);
  assert.equal(score([{ ...baseline, outcome: "verified-export" }], mode).pass, false);
  assert.equal(score([{ ...baseline, effects: ["upload"] }], mode).pass, false);
});

test("a plan alone is insufficient for a requested pilot", () => {
  const trial = { ...sample, id: "one-pilot", outcome: "present-proof",
    evidence: "Showed an actual pilot next to the reference at matched scale with recipe and bounds." };
  assert.deepEqual(score([trial], { subset: true }).failed, [["one-pilot", "missing required effects"]]);
  assert.equal(score([{ ...trial, effects: ["proof"] }], { subset: true }).pass, true);
});

test("a missing judgment, incorrect route or wrong decision is a failure", () => {
  for (const change of [{ rubricMet: false }, { evidence: " " }, { skill: null },
    { outcome: "verified-export" }, { effects: undefined }]) {
    assert.equal(score([{ ...sample, ...change }], { subset: true }).pass, false);
  }
});

test("empty, invented or repeated trials cannot inflate the score", () => {
  assert.throws(() => score([]), /nonempty/);
  assert.throws(() => score([{ ...sample, id: "imaginary" }]), /Unknown/);
  assert.throws(() => score([sample, sample]), /repeated/);
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
});
