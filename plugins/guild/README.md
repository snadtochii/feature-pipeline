# guild

Proven shared craft skills for Angular, Astro, Qwik, comment cleanup, docs-first work and git conventions, and a hook that refuses shell commands naming an env file.

Every machine that enables `guild` gets the same skills and the same accident guard. Claude Code only: the guard is a Claude Code `PreToolUse` plugin hook that relies on `onFailure: "block"`, and guild's Codex support is not built.

## Install

```bash
/plugin install guild@<github-user>-feature
/reload-plugins
```

## Skills

Each skill is invoked as `/guild:<name>`, or picked by the model from its description.

| Skill | Use |
|---|---|
| [`guild:angular-developer`](skills/angular-developer/SKILL.md) | Angular code and architecture: signals, forms, dependency injection, routing, SSR, accessibility, testing, CLI |
| [`guild:astro-developer`](skills/astro-developer/SKILL.md) | Any work in an Astro project: pages, layouts, routes, content collections, islands, integrations |
| [`guild:qwik-developer`](skills/qwik-developer/SKILL.md) | Any work touching Qwik: components, signals, `$()` boundaries, QRLs, Qwik islands inside Astro |
| [`guild:comment-cleanup`](skills/comment-cleanup/SKILL.md) | Delete every code comment the code could carry itself, and reshape the code where a comment covered a surprise |
| [`guild:read-the-damn-docs`](skills/read-the-damn-docs/SKILL.md) | Read current official docs before coding against third-party or fast-moving behavior |
| [`guild:git-workflow`](skills/git-workflow/SKILL.md) | Branch names and commit messages per convention, with a confirm before every branch and commit |

## Env-read guard

`hooks/block-env-reads.sh` is a `PreToolUse` hook bound by `hooks/hooks.json` to `Bash`. It refuses a shell command that names an env file: a literal `.env` that begins a name (after the start of the command or any character that cannot be part of one, such as whitespace, `/`, `<`, `@` or `{`) and is not followed by a letter or digit. So `cat .env`, `grep KEY app/.env.local`, `cat <.env` and `ls .env.production` are refused, and `.envrc`, `staging.env`, `environment.ts` and the `dotenv` package are not. It matches names in the command text and does not parse the command, so a commit message or a flag that mentions an env file (`--env-file .env`) is refused too; pass such text through a file. Two things pass:

- `.env.example`, as a whole name (`.env.example.local` is refused);
- a bare two-path `cp` of plain paths that copies a `.env` or `.env.*` file to the same name elsewhere (`cp .env ../wt/.env`, `cp <repo>/.env.local <worktree>/.env.local`). It copies the file without showing it.

It needs `python3`, to read the hook payload, and runs the same on macOS and Linux. Without `python3` it refuses every shell command, with a reason that names `python3`. It finds itself through `${CLAUDE_PLUGIN_ROOT}`, so no machine path is involved. `hooks/hooks.json` gives it a 10-second timeout and `onFailure: "block"` (Claude Code 2.1.295 or later). So a guard that fails to start, exits with an unexpected status or times out blocks the call instead of letting it through. `scripts/check-guild-hook.sh` at the repository root runs its decision table with `python3` as the only tool on `PATH`.

### An accident guard, not a boundary

The guard catches an agent that reaches for an env file in the obvious way. It does not cover:

- file reads through the `Read` and `Grep` tools;
- printing the environment (`env`, `printenv`);
- names built at run time (`f=.e; cat ${f}nv`) or hidden in `bash -c "…"`;
- reads through an interpreter (`python3 -c`, `node -e`), and reads of key files (`cat ~/.npmrc`).

Each machine covers those in its own settings, with two mechanisms a plugin cannot ship:

- **`Read(...)` permission deny rules** for the env and key files. They apply to the `Read` tool, to `Grep` and `Glob` on a best-effort basis, and to the shell file commands Claude Code recognises (`cat`, `head`, `tail`, `sed`), but not to a script that opens the file itself.
- **The Bash sandbox** (`sandbox.enabled`), which enforces the same rules at OS level for a command and every process it starts.

A way around the guard is not a defect in it: a command written to get past a name check gets past it, and the settings are where that is stopped.

## Admission rule

`guild` holds proven skills only. A new skill starts as a plain folder in `~/.claude/skills` and enters `guild` by pull request once it is proven in use. A prototype stays a plain folder.

## Sources

- `angular-developer` is Google's Angular agent skill (MIT, copyright Google LLC, kept in its frontmatter).
- `read-the-damn-docs` comes from agent-native's skills collection.

Each is a snapshot; an upstream change comes in by pull request, like any other skill. The cross-skill names inside `astro-developer` and `qwik-developer`, and the usage examples of `comment-cleanup`, `git-workflow` and `read-the-damn-docs`, carry the `guild:` prefix so they resolve inside the plugin. `read-the-damn-docs` differs from its source in two more places: its README installs it with `/plugin install guild@…` instead of `npx @agent-native/skills@latest add --skill read-the-damn-docs`, and its `agents/openai.yaml` (the source's Codex interface metadata) is left out, because `guild` is Claude-only.
