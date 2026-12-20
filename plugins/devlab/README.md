# DevLab

DevLab is a Claude Code and Codex plugin for task-centric project management backed by an independently authenticated Notion connector.

## Install surfaces

- Claude Code exposes the nine skills through the plugin's `/devlab:<skill>` namespace.
- Codex exposes the same installed skills through its native skill selector.

Available skills: `setup`, `sync`, `dashboard`, `brainstorm`, `task`, `task-pick`, `task-close`, `task-transition`, and `capture`.

## Configuration

Each project owns `.devlab/config.yaml`:

```yaml
schema_version: 1
project_name: "Example Project"
notion:
  project_page: "project-page-id"
  product_spec: null
  tasks_db: "tasks-database-id"
  task_template: "task-template-id"
sync:
  sources:
    - AGENTS.md
    - CLAUDE.md
    - openspec/
    - docs/plans/
```

Setup includes only sources that exist. Existing legacy configuration is previewed and migrated only after confirmation; it is never deleted automatically.

## Safety and portability

DevLab maps provider-neutral search, fetch, query, create, and update capabilities to the active authenticated Notion connector. It fails closed when a required capability is unavailable, never substitutes web access, and never stores credentials. Interactive review is the default. Task planning supports optional debate and explicit batches without requiring subagents.

## Optional authorization

Read the [shared write policy and instruction syntax](domain/write-policy.md). Choose only the grants needed in trusted user instructions for each profile. For example, with synthetic names only,

```text
DevLab direct: Example | Private / Launch | create tasks including batches
DevLab recurring: Example | weekly review each Friday | approved checklist, open entries only | Private / Launch | update task notes only | 5 items
DevLab capture: Example | standalone tasks, preferences | Private / designated inbox and native profile memory
DevLab private inbox: Example | Example service and account | Private / Personal inbox
```

Never store grants or inbox details in repository configuration. Remove a grant to disable it. Recurring grants require an independently invoked matching workflow. Capture depends on host skill selection or invocation. Standalone capture needs no project configuration. Preferences require live native memory support. A project grant never supplies a fallback inbox.

Run the bundled decision check with Python 3. It evaluates host-supplied facts locally and has no connector access. Both hosts must verify scope and read back writes. Stop on uncertain results and reconcile before resuming.

The canonical plugin metadata is `plugin.json`. Bonboncinnabon's portability generator owns the Claude manifest, Codex manifest, skill UI metadata, and marketplace projections.

Supported hosts are Claude Code and Codex on macOS and Linux. Windows and public marketplace submission are outside this release.
