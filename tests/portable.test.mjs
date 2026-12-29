import assert from "node:assert/strict";
import { mkdtemp, readFile, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { syncPortable } from "../tools/portability/portable.mjs";
import { loadCanonical } from "../tools/portability/sync-plugins.mjs";

const root = path.resolve(import.meta.dirname, "..");

test("portable packages preserve local skills, sibling dependencies and Standards guidance", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "portable packages "));
  const read = file => readFile(path.join(dir, file), "utf8");
  await syncPortable(dir);
  await syncPortable(dir, true);
  const { plugins } = await loadCanonical(root);
  const ids = new Set();
  for (const { name, version, description, components } of plugins.values()) {
    assert.deepEqual(JSON.parse(await read(name + "/plugin.json")), { name, version, description });
    for (const skill of components.skills) {
      const expected = skill.name === name ? name : name + "-" + skill.name.replace(new RegExp("^" + name + "-"), "");
      assert(!ids.has(expected));
      ids.add(expected);
      const base = `${name}/skills/${expected}`;
      const text = await read(base + "/SKILL.md");
      assert(text.startsWith(`---\nname: ${expected}\ndescription: `));
      assert.doesNotMatch(text, /PLUGIN_ROOT|writable_roots|additionalDirectories/);
      for (const [, link] of text.matchAll(/\]\(([^)# ]+\.md)\)/g)) {
        if (!link.includes("://")) await read(path.join(base, link));
      }
    }
  }
  await import(path.join(dir, "standards/skills/standards-project-outcomes/outcomes.mjs"));
  for (const file of ["devlab/skills/devlab-dashboard/scripts/render.py", "gaming/scripts/gaming_profile.py",
    "standards/standards/commandments.md", "devlab/domain/write-policy.md", "learnings/references/discovery.md"]) {
    assert.equal(await read(file), await readFile(path.join(root, "plugins", file.replace("devlab-dashboard", "dashboard")), "utf8"));
  }
  assert.doesNotMatch(await read("butler/references/paths.md"), /PLUGIN_DATA/);
  const guidance = await read("standards/instructions.md");
  assert.equal(await read("standards/rules/standards.md"), "---\ntrigger: always_on\n---\n\n" + guidance);
  await assert.rejects(read("standards/hooks.json"), { code: "ENOENT" });
  await writeFile(path.join(dir, "gaming/plugin.json"), "{}");
  await unlink(path.join(dir, "standards/instructions.md"));
  await writeFile(path.join(dir, "extra"), "unknown");
  await assert.rejects(syncPortable(dir, true), error =>
    ["gaming/plugin.json", "standards/instructions.md", "Extra: extra"].every(item => error.message.includes(item)));
  await assert.rejects(syncPortable(dir), /Extra/);
  assert.equal(await read("extra"), "unknown");
});
