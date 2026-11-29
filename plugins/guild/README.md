# guild

Proven shared craft skills for Angular, Astro, Qwik, comment cleanup, docs-first work and git conventions, and a hook that refuses reading env and key files or printing the environment.

Every machine that enables `guild` gets the same skills and the same protection. Claude Code only: the hook guards Claude Code's file-read tools (`Read`, `Grep`), which Codex does not have, and guild's Codex support is not built.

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

`hooks/block-env-reads.sh` is a `PreToolUse` hook bound by `hooks/hooks.json` to `Bash`, `Read` and `Grep`. A refused call gets one fixed reason, never the matched path.

It refuses:

- **Shell commands that name an env file** — `.env`, `.env.local`, `.env.production`, `app/.env.local` and any other `.env` or `.env.*` name, wherever it appears in the command. The check matches names, not reads, so `ls .env` is refused too. `.env.example` is allowed, and so is one exemption: a bare two-path `cp` with plain paths, either `cp <a>.env <b>.env` or a copy of a `.env.*` file to the same name elsewhere (`cp <repo>/.env.local <worktree>/.env.local`), which copies the file without showing it.
- **Shell commands that print the environment** — `printenv` with or without arguments, and `env` with no command after its options and `VAR=value` words (`env`, `env -i`, `env | sort`), at any command position: after `;`, `&&`, `||`, `|`, `&`, `(`, `$(` (inside double quotes too), a backtick or a newline, behind `sudo`, `command`, `exec`, `nohup`, `time` or `env` itself, and whatever its redirections (`env > out`, `env 2>&1 | sort`).
- **Names in any letter case** — `.ENV` and `server.PEM` are refused like `.env` and `server.pem`, because a macOS volume opens the same file for both.
- **File reads and searches of env and key files** — a `Read` whose file, or a `Grep` whose path, is named `.env`, `.env.*` (other than `.env.example`), `.npmrc`, `*.pem`, `*.key` or `*.p12`, and a `Grep` whose glob names any of them (`*.pem`, `.env*`, `**/*.{pem,key}`).

It lets through everything else, including `env` as a wrapper (`env FOO=1 npm test`, `/usr/bin/env node`), `printenv` inside a quoted argument (`git commit -m "drop printenv"`), `.envrc`, `environment.ts` and the `dotenv` package.

It needs bash and nothing else — no `jq`, `grep` or `sed` — and runs the same on macOS (bash 3.2) and Linux. It finds itself through `${CLAUDE_PLUGIN_ROOT}`, so no machine path is involved. A shell payload it cannot read, and any failure it did not plan for, are refused rather than let through. `scripts/check-guild-hook.sh` at the repository root runs its decision table with an empty `PATH`, so a dependency on any other tool fails the check.

Known gaps:

- A `Grep` over a directory that contains a secret file searches that file; only a path or glob naming it is refused.
- Environment dumps through `export -p`, `set`, `declare -p` or `/proc/self/environ`, and a command word hidden inside `bash -c "…"`, after `xargs`, behind `env -u <name>` or inside a backtick substitution within double quotes (backticks inside double quotes are read as text, so Markdown in a commit message passes).
- `Glob` lists names only and is not bound; `Edit` and `Write` are not bound either.

## Admission rule

`guild` holds proven skills only. A new skill starts as a plain folder in `~/.claude/skills` and enters `guild` by pull request once it is proven in use. A prototype stays a plain folder.

## Sources

- `angular-developer` is Google's Angular agent skill (MIT, copyright Google LLC, kept in its frontmatter).
- `read-the-damn-docs` comes from agent-native's skills collection.

Each is a snapshot; an upstream change comes in by pull request, like any other skill. The cross-skill names inside `astro-developer` and `qwik-developer`, and the usage examples of `comment-cleanup`, `git-workflow` and `read-the-damn-docs`, carry the `guild:` prefix so they resolve inside the plugin.
