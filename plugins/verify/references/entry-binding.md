# Entry binding

The rules every `verify` skill applies when it binds a `test:` entry from the project config
(§5): where that file is found, the entry's label and root, which `test.repos` keys are
valid, which `feature_map` values are valid, and how `auth.storage_state` becomes a path
below the entry root. `verify:setup` writes with them, `verify:run` reads with them and
`verify:map-check` checks with them, so all three agree on the same entry. This file fixes the
rules only; each skill decides what a value that fails one of them does to its run.

---

## §1 Label and root

An entry is the flat `test:` block or one `test.repos.<dir>` entry.

- `<entry-label>` — `test` for the flat block, `test.repos.<dir>` for an entry.
- `<entry-root>` — `<project-root>` for the flat block, `<project-root>/<dir>` for an entry.
  The feature map, every repository search and the `start` launch directory resolve against
  it.

## §2 `test.repos` keys

A `test.repos` key is valid when it:

- matches `^[A-Za-z0-9._-]+$`;
- is neither `.` nor `..`;
- names an existing directory under `<project-root>`, checked with `Glob`.

## §3 `<map-path>`

A `feature_map` value is a valid `<map-path>` when it:

- matches `^[A-Za-z0-9._/-]+\.md$`;
- is relative and carries no empty, `.` or `..` segment;
- sits under neither `.git/` nor `claudedocs/`.

## §4 `<storage-state>`

When the entry declares `auth.storage_state`, `<storage-state>` is its path relative to
`<entry-root>`:

- the value itself, when it is relative with no `..` segment;
- the part below `<entry-root>` of an absolute value that lies under it.

Any other value lies outside `<entry-root>` and leaves `<storage-state>` unbound. A bound
`<storage-state>` is excluded from every repository search
([feature-map.md](feature-map.md) §3), and its content is never read.

## §5 Project config

Source: `plugins/feature/skills/flow/references/project-config.md`, The rule, Config errors and
Naming it.

The project config is one YAML file, looked up at `<project-root>`:

1. `.feature-pipeline.yaml`, when it exists;
2. else `claudedocs/tickets/config.yaml`, when it exists;
3. else there is no project config.

The file selected is the **active** file, and it is the whole config: when both exist the root
file wins, and no key is ever taken from the other file. Both are current locations; the order
above is the only thing that ranks them. Existence decides, never content — an empty or
comment-only `.feature-pipeline.yaml` is still the active file — and a directory at either path
counts as absent.

Read it with one message carrying a `Read` of `<project-root>/.feature-pipeline.yaml` and a
`Read` of `<project-root>/claudedocs/tickets/config.yaml`. A `Read` that fails is that path's
absence; when the first succeeds, the second result is not consulted for any key. The file is
model-read — never `yq` or `jq`, and never a `Glob` probe.

`<config-path>` is the active file's path relative to `<project-root>`, bound by that read.
Every rule a skill applies to the config's content — a parse failure, a missing `test:` block,
a storage-mode error — is judged on the active file alone, and a message about it names
`<config-path>`. With no project config, a skill's message names no path, and its remedy says
how to create one — a deliberate difference from the source's Naming it, whose no-config
phrase spells out both paths. A skill that edits the config edits `<config-path>` only, and never creates
a file at either location.
