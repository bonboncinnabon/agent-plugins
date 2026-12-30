# Antigravity CLI and OpenCode 2

Use a trusted, stable Git checkout on macOS or Linux with Node 22. From the checkout root run these commands after each update.

```sh
npm run portable:build
npm run portable:check
checkout="$(pwd -P)"
```

No dependency installation is needed for these commands. The build reads working copies of Git-tracked runtime files. It writes only under `.portable/`. If a removed or renamed file is reported as extra, inspect it and move the old output aside before rebuilding. Keep configuration and personal data outside the generated directory.

Choose any of `standards`, `devlab`, `gaming`, `learnings`, `butler`, `pixel-art` and `artifacts`. Skills have unique IDs such as `devlab-setup`, `gaming-setup`, `standards` and `standards-project-track`. Keep every package intact for relative links and script imports. External services and tools still require separate setup. For Butler, specify an absolute persistent data directory outside the checkout.

## Antigravity CLI

Validate and install only the packages you want. Repeat the install after rebuilding to refresh installed copies.

```sh
for name in standards devlab gaming learnings; do
  agy plugin validate "$checkout/.portable/$name" --strict &&
    agy plugin install "$checkout/.portable/$name" || break
done
agy plugin list
```

Standards includes an always-on rule. To remove a package use `agy plugin uninstall standards` with the appropriate name.

## OpenCode 2.7

Merge the following entries into the top-level arrays of your `opencode.json` or `opencode.jsonc`. Replace `/absolute/checkout` with the actual checkout path. Add one skills directory per selected plugin. Include the instructions file only when using Standards.

```json
{
  "skills": [
    "/absolute/checkout/.portable/standards/skills",
    "/absolute/checkout/.portable/devlab/skills",
    "/absolute/checkout/.portable/gaming/skills",
    "/absolute/checkout/.portable/learnings/skills"
  ],
  "instructions": ["/absolute/checkout/.portable/standards/instructions.md"]
}
```

Start a fresh session. Check `opencode debug config` and `opencode api skill.list` against the running instance. Discovery can take a moment. Repeat on that same instance if the first result is empty. Remove the entries to disconnect the checkout.

Both hosts receive persistent guidance for session start, planning, edits and delegation. The agent follows the instructions and loads the Standards skill to resolve repository rules. There are no automatic per-tool callbacks, permission changes or approval grants. See the [provider references and verification notes](research/2026-12-29-portable-plugins.md).
