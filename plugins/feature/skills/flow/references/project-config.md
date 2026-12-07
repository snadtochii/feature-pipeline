# Project config — lookup rule

Canonical rule for finding a project's config file. Read whenever a skill reads the config: mode detection per [storage.md](storage.md) §Mode detection, and every reader of `prefix`, `project` or a `test:`, `git:`, `worktree:` or `incident:` block. Referenced by `storage.md` and by the skills and references that read the project config.

## The rule

The project config is one YAML file, found at the project root — the session's working directory, or the root a stage brief names. In a multi-repo workspace that is the workspace root.

1. `.feature-pipeline.yaml`, when it exists;
2. else `claudedocs/tickets/config.yaml`, when it exists;
3. else there is no project config: the missing file of storage.md §Mode detection — fs-native, with no blocks.

The file selected is the **active** file, and it is the whole config. When both exist the root file wins, and no key is ever taken from the other file — the two are never merged. Both locations are current locations; the order above is the only thing that ranks them.

Existence decides, never content: an empty or comment-only `.feature-pipeline.yaml` is still the active file. A directory at either path counts as absent.

**A named file.** When the brief a skill runs under carries a `Project config:` line in its `## Stage overrides`, that absolute path is the active file for the whole run: mode detection and every block read take it, and the lookup above is not run. The line comes from a caller that read the config in the main checkout and runs its children in a worktree, where the lookup could select another file or none.

## Config errors

Every rule of storage.md §Mode detection, config errors included, is judged on the active file alone. A `.feature-pipeline.yaml` with `mode: server-native` and no `project` is a config error even when `claudedocs/tickets/config.yaml` holds a complete server-native config; the stop names the active file.

## Reading it

- **Read form** — one message carrying a `Read` of `<project-root>/.feature-pipeline.yaml` and a `Read` of `<project-root>/claudedocs/tickets/config.yaml`. A `Read` that fails is that path's absence. When the first succeeds it is the config, and the second result is not consulted for any key.
- **Command form** — for a Bash call run from the project root:

  ```bash
  if [ -f .feature-pipeline.yaml ]; then echo '== config: .feature-pipeline.yaml'; cat .feature-pipeline.yaml; elif [ -f claudedocs/tickets/config.yaml ]; then echo '== config: claudedocs/tickets/config.yaml'; cat claudedocs/tickets/config.yaml; fi
  ```

  The marker line names the active file; no output means no project config. It exits 0 either way, so it sits among `;`-separated commands without stopping the rest.

Either form is a model-read: never `yq`/`jq`, and never a `Glob` probe.

## Naming it

`<config-path>` is the active file's path relative to the project root, bound when the config is read. With no project config, a message uses this phrase: `no project config (.feature-pipeline.yaml or claudedocs/tickets/config.yaml)`. A message template in any other file names `<config-path>` or this phrase, never a literal path. Setup's location messages are the exception: the move, its report lines about a specific location and `--check`'s `config.location` lines name `.feature-pipeline.yaml` and `claudedocs/tickets/config.yaml` literally, because each one is about that one file rather than about the active config.

## Children

A spawn prompt never links this rule. A stage brief carries the resolved `Storage mode:` line ([stage-briefs.md](stage-briefs.md) §3). A stage that reads a config block takes the file its brief names on a `Project config:` line (§The rule, **A named file**) when there is one, and otherwise applies this rule itself, from its project root. A role child's spawn prompt inlines the config values its caller read.
