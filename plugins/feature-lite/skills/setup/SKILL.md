---
name: setup
description: "Prepare a project for feature-lite: write its tracker file and point the project's instructions at it."
disable-model-invocation: true
---

# Setup

Settle once, for this project, everything the `feature-lite` skills would otherwise work out on every run. The result is two edits in the project root: a **tracker file**, and a pointer to it in the project's instructions.

The project root is the folder that holds `claudedocs/tickets/`. It is a repository, or a workspace: a folder above several repositories that is not a repository itself.

## Steps

1. **Explore before asking.** Read the project's instructions (`CLAUDE.md`, `AGENTS.md`), its config (`.feature-pipeline.yaml`, else `claudedocs/tickets/config.yaml`), the git remotes, `.worktreeinclude` and `claudedocs/tickets/`. A config with `mode: server-native` ends the run: only ticket files are supported. An existing `docs/agents/tracker.md` makes this a re-run: start from it and change only what is no longer true.
2. **Settle every slot** of [tracker-files.md](tracker-files.md) from what you found. Ask the owner only where the project gives no answer, one question at a time, your recommendation first. Confirm the checks with the owner even when they are documented.
   - `root`. A repository: ``the main checkout, which is the first path `git worktree list` prints``. A workspace: `the workspace root, the folder above the repositories`.
   - `repos`. A repository: `absent here, because the root is the repository`. A workspace: `the one repository, a directory under the root, that holds the ticket's code`.
   - `checks`. A numbered list of commands: format, lint, types and tests, as far as the project has them. In a workspace, one list per repository.
   - `default-branch`. The branch `origin/HEAD` points at. In a workspace, per repository where they differ.
   - `pull-requests`. With an `origin` on GitHub and `gh auth status` passing: ``GitHub, through `gh`.`` Otherwise: ``None, so `/feature-lite:ship` cannot deliver here. Run `/feature-lite:implement` on a branch of your own.``
   - `worktree-preparation`. What a fresh checkout needs before the checks can run: the files `.worktreeinclude` lists, copied from the main checkout, then the config's `worktree.setup` command or the install command the owner names. With nothing needed: `A new one needs no preparation.`
   - `browser-proof`. With the `verify:run` skill available and a `test:` block in the config: ``For a ticket that changes what a user sees, invoke `verify:run <ID>` and fix what it fails.`` Otherwise: `None. The pull request says the change was not browser-verified.`
   - `lessons`. With `claudedocs/tickets/_lessons.md` present: ``The log is `claudedocs/tickets/_lessons.md` under the root. Grep it for the paths, tools and terms the ticket touches, and read only the matching lines. Never write to it.`` Otherwise: `None.`
3. **Write** `docs/agents/tracker.md` in the project root from the template, with every slot filled.
4. **Point the instructions at it.** Edit whichever of `CLAUDE.md` or `AGENTS.md` exists; with both, the one the other imports; with neither, ask which to create. Add this block, or update the one already there:

   ```markdown
   ## feature-lite

   The tracker for the `feature-lite` skills is `docs/agents/tracker.md`: this project's tickets, their state, its checks, branches, worktrees and browser proof.
   ```

5. **Check the command.** Run `command -v feature-lite-tracker`. If it is missing, the plugin is not enabled in this session: say so.

End by listing what you settled, one line per slot. In a repository, ask the owner to commit both files, so that every worktree carries them.
