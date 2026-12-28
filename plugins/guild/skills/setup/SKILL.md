---
name: setup
description: "Give a project the shared checks: format, lint, types, tests and build, each proven to catch a mistake and listed for fp-checks. Use when scaffolding a new project, or when asked to set up or replace a project's checks."
---

# Setup

Give the repository you are in its checks without writing them again. The rules come from the shared `guild-rules` package or from the language's own tools. The project keeps a short config, one command per check, and a list of those commands. `fp-checks`, the owner's runner, runs that list on every pull request.

Run it once the project builds. It asks nothing, and the commit stays with whoever started it.

## Steps

1. **Add the checks**, one command each.
   - React with TypeScript: follow [react.md](react.md).
   - Go or Swift: take the commands from [go-and-swift.md](go-and-swift.md).
   - Any other stack: use its own formatter, linter, type checker and test runner, and say in the report that `guild-rules` has nothing for it.

2. **Get every command green.** Fix the code a check complains about. The rule stays as strict as it came, with no exception and no suppression; only generated files are ignored. An empty test suite counts as red, so write one test for something the project already does.

3. **List the commands** in `docs/agents/tracker.md`, in the form [below](#the-list).

4. **Prove the list** with planted mistakes. A mistake is a file, at its path in the project, that one command must reject. For React they are ready. For another stack, make a folder outside the repository with one subfolder per mistake, named `<word of the command>-<message you expect>`: `vet-wrong type/internal/greet/planted.go` is for `go vet ./...`, which must fail and say `wrong type`. A formatter's subfolder is the word alone, because it rewrites the file instead of failing. Every command needs a mistake. Then run, from the repository:

   ```sh
   node "${CLAUDE_SKILL_DIR}/prove.mjs" <folder of mistakes>
   ```

   It copies what Git would commit into a temporary folder and works only there. First it installs from the lockfile and runs the list the way `fp-checks` does. Then it tries each mistake on its command. Fix what it reports and run it again. The step is done when it prints `Proven.`

5. **Report**, in a few lines: the commands, the mistake each one caught, and what you had to fix. Say that `fp-checks` starts to use the list once it reaches the default branch. When the tracker holds nothing but the list, add that `/lean:setup` fills in the rest for a project that uses `lean`.

## The list

```markdown
## Checks

Run in this order, from the repository's root. All must pass.

1. `pnpm format`
2. `pnpm lint`
```

- This section is the only part of the tracker you write: `/lean:setup` owns the others. With no tracker yet, create the file with the title `# Tracker` and this section.
- A line is a number and one command in backticks, and nothing else. `fp-checks` skips any other line silently.
- A formatter comes first. It rewrites files, and `fp-checks` fails a commit whose tracked files a check changes.
- `fp-checks` runs the list in a fresh clone, with `CI=1`, none of your variables and at most six minutes per command. A check that needs a secret or a running service gets a stand-in, such as `pnpm build --mode development` for a production build that needs a key. With no stand-in it stays off the list and goes into the report.
- Once a project has a list, `fp-checks` also fails a pull request that adds code comments. Remove a rule in `AGENTS.md` or `CLAUDE.md` that asks for comments, and name it in the report.
