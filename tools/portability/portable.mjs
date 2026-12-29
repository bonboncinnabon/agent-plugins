import { execFileSync } from "node:child_process";
import { lstat, mkdir, readFile, readdir, realpath, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCanonical } from "./sync-plugins.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const runtime = /^(skills|scripts|domain|references|schemas|standards)\/|^(LICENSE|config\.example\.yaml|profile\.example\.json)$/;
const guidance = `Use the standards skill at the start of engineering tasks. Read the commandments and resolve the repository overlay for the session. Before proposing a plan, check plan rules. For each changed path, apply edit rules and verify the result. Give delegated agents the applicable subagent rules and their role. Respect repository instructions, report conflicts and verification gaps, and keep guidance advisory. Never grant permissions or approve actions on the user's behalf.`;

function projectText(text, plugin, names, skill) {
  if (plugin === "butler") {
    text = text.replace(/\/?butler:/g, "butler-")
      .replace("Butler runs in Claude Code and Codex.", "Butler uses an owner-selected data directory.")
      .replace(/^- Resolve the persistent plugin data directory .*$/m,
        "- Ask the owner for an absolute persistent data directory outside the package, or use their explicit host instructions. Stop if unresolved.")
      .replace("host-provided", "owner-selected")
      .replace(/^2\. .*harness-substituted.*$/m, "2. Follow `../../references/paths.md` to resolve storage before writing.");
  }
  if (skill) {
    if (!text.startsWith(`---\nname: ${skill}\n`)) throw Error(`Invalid skill name: ${skill}`);
    text = text.replace(`name: ${skill}\n`, `name: ${names.get(skill)}\n`)
      .replace("\n---\n", "\n---\n\nResolve bundled paths from the directory containing this SKILL.md. The plugin root is two directories above it. Keep the target repository as the working directory and use absolute paths to bundled scripts.\n")
      .replaceAll("${PLUGIN_ROOT}/", "../../");
    if (names.get(skill) === "gaming-setup") {
      text = text.replace(/7\. \*\*Permissions\.\*\*[^]*?\n8\. /,
        "7. **Permissions.** Explain any required access to the owner. Never edit host settings or bypass permission requests.\n\n8. ")
        .replace("The permission entries were shown", "Required permissions were explained");
    }
  }
  // Includes relative ES module imports as well as links in supporting Markdown.
  return text.replace(/(\.\.\/|skills\/)([a-z0-9-]+)\//g,
    (_, prefix, id) => prefix + (names.get(id) ?? id) + "/");
}

export async function portableFiles() {
  const { marketplace, plugins } = await loadCanonical(root);
  const files = new Map();
  const ids = new Set();
  for (const entry of marketplace.plugins) {
    if (entry.kind !== "local") continue;
    const { name, version, description, components } = plugins.get(entry.name);
    files.set(`${name}/plugin.json`, JSON.stringify({ name, version, description }, null, 2) + "\n");
    const names = new Map();
    for (const skill of components.skills) {
      const id = skill.name === name || skill.name.startsWith(name + "-") ? skill.name : name + "-" + skill.name;
      if (ids.has(id)) throw Error(`Duplicate portable skill: ${id}`);
      ids.add(id);
      names.set(skill.name, id);
    }
    const cwd = path.join(root, entry.path);
    const tracked = execFileSync("git", ["ls-files", "-z"], { cwd, encoding: "utf8" });
    for (const source of tracked.split("\0").filter(file => runtime.test(file))) {
      if (source.endsWith("/agents/openai.yaml")) continue;
      const [dir, skill, ...rest] = source.split("/");
      const target = dir === "skills" ? `skills/${names.get(skill)}/${rest.join("/")}` : source;
      if (dir === "skills" && !names.has(skill)) throw Error(`Unregistered skill: ${source}`);
      const file = path.join(cwd, source);
      if (await realpath(file) !== file) throw Error(`Unexpected symlink: ${source}`);
      const data = await readFile(file);
      const isSkill = source === `skills/${skill}/SKILL.md`;
      files.set(`${name}/${target}`, /\.(md|mjs)$/.test(source)
        ? projectText(data.toString(), name, names, isSkill ? skill : null) : data);
    }
    for (const id of names.values()) {
      if (!files.has(`${name}/skills/${id}/SKILL.md`)) throw Error(`Missing tracked skill: ${id}`);
    }
  }
  if (plugins.has("standards")) {
    files.set("standards/instructions.md", guidance + "\n");
    files.set("standards/rules/standards.md", "---\ntrigger: always_on\n---\n\n" + guidance + "\n");
  }
  return files;
}

export async function syncPortable(destination, check = false) {
  const files = await portableFiles();
  const errors = [];
  if (!check) await mkdir(destination, { recursive: true });
  if (!(await lstat(destination)).isDirectory()) throw Error("Expected a portable directory");
  const existing = new Set();
  for (const item of await readdir(destination, { recursive: true, withFileTypes: true })) {
    const relative = path.relative(destination, path.join(item.parentPath, item.name));
    if (item.isDirectory()) continue;
    if (!item.isFile()) throw Error(`Unexpected portable entry: ${relative}`);
    existing.add(relative);
  }
  for (const relative of existing) {
    if (!files.has(relative)) errors.push(`Extra: ${relative}`);
  }
  if (!check && errors.length) throw Error(errors.join("\n"));
  for (const [relative, content] of files) {
    const file = path.join(destination, relative);
    if (existing.has(relative) && (await readFile(file)).equals(Buffer.from(content))) continue;
    if (check) errors.push(`Missing or stale: ${relative}`);
    else {
      await mkdir(path.dirname(file), { recursive: true });
      const temp = file + ".tmp-" + process.pid;
      await writeFile(temp, content, { flag: "wx" });
      await rename(temp, file);
    }
  }
  if (errors.length) throw Error(errors.join("\n"));
  console.log(`${check ? "Checked" : "Generated"} ${files.size} portable files.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await syncPortable(path.join(root, ".portable"), process.argv.includes("--check"));
}
