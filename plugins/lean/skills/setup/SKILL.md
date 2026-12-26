---
name: setup
description: "Prepare a project for lean: write its tracker file and point the project's instructions at it."
disable-model-invocation: true
---

# Setup

Settle once, for this project, everything the `lean` skills would otherwise work out on every run. The result is two edits in the project root: a **tracker file**, and a pointer to it in the project's instructions.

The project root is the folder that holds the project's config or `claudedocs/tickets/`. It is a repository, or a workspace: a folder above several repositories that is not a repository itself.

## Steps

1. **Explore before asking.** Read the project's instructions (`CLAUDE.md`, `AGENTS.md`), its config (`.feature-pipeline.yaml`, else `claudedocs/tickets/config.yaml`), the git remotes, `.worktreeinclude` and `claudedocs/tickets/`. An existing `docs/agents/tracker.md` makes this a re-run: start from it and change only what is no longer true.
2. **Pick the template.** A config with `mode: server-native` takes [tracker-server.md](tracker-server.md), and any other project takes [tracker-files.md](tracker-files.md). A server-native workspace ends the run: a ticket on the server names no repository.
3. **Settle every slot** of the template from what you found. Ask the owner only where the project gives no answer, one question at a time, your recommendation first. Confirm the checks with the owner even when they are documented.
   - `project`, on the server only. The config's `project` value.
   - `root`, for ticket files only. A repository: ``the main checkout, which is the first path `git worktree list` prints``. A workspace: `the workspace root, the folder above the repositories`.
   - `repos`, for ticket files only. A repository: `absent here, because the root is the repository`. A workspace: `the one repository, a directory under the root, that holds the ticket's code`.
   - `checks`. A numbered list of commands: format, lint, types and tests, as far as the project has them. In a workspace, one list per repository.
   - `default-branch`. The branch `origin/HEAD` points at. In a workspace, per repository where they differ.
   - `pull-requests`. With an `origin` on GitHub and `gh auth status` passing: ``GitHub, through `gh`.`` Otherwise: ``None, so `/lean:ship` cannot deliver here. Run `/lean:implement` on a branch of your own.``
   - `github-reviewers`. `claude`, `codex` or both, when `feature:review` runs on this project's pull requests on a schedule or an event. The last pull requests show it: their reviews end with `<!-- fp-review agent=<name>`. Otherwise: `None.`
   - `worktree-preparation`. What a fresh checkout needs before the checks can run: the files `.worktreeinclude` lists, copied from the main checkout, then the config's `worktree.setup` command or the install command the owner names. With nothing needed: `A new one needs no preparation.`
   - `browser-proof`. With the `verify:run` skill available and a `test:` block in the config: ``For a ticket that changes what a user sees, invoke `verify:run <ID>` and fix what it fails.`` Otherwise: `None. The pull request says the change was not browser-verified.`
   - `lessons`. On the server: ``Call `pipeline_list_lessons` with `words`: the file names, tools and terms the spec names, each as its own entry. It returns the newest lessons that contain any of them. When the list is as long as the limit the tool states, older matches may be missing: search again with more specific words. Never write a lesson.`` For ticket files, with `claudedocs/tickets/_lessons.md` present: ``The log is `claudedocs/tickets/_lessons.md` under the root. Grep it for the paths, tools and terms the ticket touches, and read only the matching lines. Never write to it.`` Otherwise: `None.`
4. **Write** `docs/agents/tracker.md` in the project root from the template, with every slot filled.
5. **Point the instructions at it.** Edit whichever of `CLAUDE.md` or `AGENTS.md` exists; with both, the one the other imports; with neither, ask which to create. A section that already names `docs/agents/tracker.md` is this block from an earlier run: update it where it is, with `Tracker` as its heading. Otherwise add the block, as `### Tracker` at the end of the file's `## Agent skills` section when it has one:

   ```markdown
   ## Tracker

   The tracker for the `lean` skills is `docs/agents/tracker.md`: this project's tickets, their state, its checks, branches, worktrees and browser proof.
   ```

6. **Check the access.** Run `command -v lean-tracker && command -v lean-comments && command -v lean-threads`: if one is missing, the plugin is not enabled in this session, so say so. On the server, call `ping`: with no answer, the `server-native` plugin is not connected, so say so. Then run `git check-ignore -q claudedocs/tickets/work/x`: if Git does not ignore that folder, ask the owner to add `claudedocs/tickets/work/` to `.gitignore`.

End by listing what you settled, one line per slot. In a repository, ask the owner to commit both files, so that every worktree carries them.
