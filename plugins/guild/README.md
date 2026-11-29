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

- **Shell commands that name an env file** — `.env`, `.env.local`, `.env.production`, `app/.env.local` and any other `.env` or `.env.*` name, wherever it appears in the command, also when quotes or backslashes split it (`.e""nv`, `.\env`) and as a glob that starts `.e` or contains `env` and matches `.env` (`.e*`, `.en?`, `*.env`). The check matches names, not reads, so `ls .env` is refused too. `.env.example` is allowed as a whole name (`.env.example.local` is refused), and so is one exemption: a bare two-path `cp` with plain paths that copies a `.env` or `.env.*` file to the same name elsewhere (`cp .env ../wt/.env`, `cp <repo>/.env.local <worktree>/.env.local`), which copies the file without showing it.
- **Shell commands that print the environment** — `printenv` with or without arguments; `env` with no command after its options and `VAR=value` words (`env`, `env -i`, `env -u HOME`, `env | sort`); `export`, `declare` or `typeset` with options only (`export -p`, `declare -x`); `set` with no word; and any mention of `/proc/<pid>/environ`. They are refused at any command position: after `;`, `&&`, `||`, `|`, `&`, `(`, `$(` (inside double quotes and unquoted heredocs too), a backtick (in unquoted heredocs too), a newline or a blank line after a line continuation, anywhere in the body of a heredoc fed to a shell (`bash <<'EOF'`, `cat <<'EOF' | sh`; a line naming `sh`, `bash`, `zsh`, `dash`, `ksh`, `source`, `.` or `eval` marks its heredocs as shell input, and a heredoc nested in that body is refused), behind `sudo`, `command`, `exec`, `nohup`, `time` or `env` itself and the options they take an argument for (`sudo -u postgres printenv`), whatever its redirections (`env > out`, `env > "env dump"`, `env 2>&1 | sort`), and whatever quotes or backslashes spell the command (`"printenv"`, `\printenv`, `e\nv`). A quoted or escaped separator is text, so `echo \"; printenv; echo \"` is refused and `echo "a; env"` is not.
- **Names in any letter case** — `.ENV` and `server.PEM` are refused like `.env` and `server.pem`, because a macOS volume opens the same file for both; `.ENV.EXAMPLE` is allowed like `.env.example`.
- **File reads and searches of env and key files** — a `Read` whose file, or a `Grep` whose path, is named `.env`, `.env.*` (other than `.env.example`), `.npmrc`, `*.pem`, `*.key` or `*.p12`, and a `Grep` whose glob names any of them (`*.pem`, `.env*`, `**/*.{pem,key}`, `**/.npmrc`).
- **Payloads over 64 KB** — refused unread, with their own reason, so the check never runs near the hook timeout; a hook killed at its timeout would let the call through. Every pass over a payload is linear in its size, and the largest adversarial shapes under the bound take a few seconds.

It lets through everything else, including `env` as a wrapper (`env FOO=1 npm test`, `/usr/bin/env node`), `printenv` inside a quoted argument (`git commit -m "drop printenv"`) or a quoted heredoc body that no shell reads, `<<` as a shift inside `((…))` and `$((…))`, `set -euo pipefail`, `export FOO=1`, `.envrc`, `environment.ts` and the `dotenv` package.

It needs bash and nothing else — no `jq`, `grep` or `sed` — and runs the same on macOS (bash 3.2) and Linux. It finds itself through `${CLAUDE_PLUGIN_ROOT}`, so no machine path is involved. A shell payload it cannot read, a heredoc that never reaches its delimiter, an unquoted heredoc body line that ends in an unescaped backslash (bash joins it to the next line before it looks for the delimiter), a heredoc body fed to a shell that leaves a paren, backtick, quote or line continuation open, and any failure it did not plan for, are refused rather than let through. `scripts/check-guild-hook.sh` at the repository root runs its decision table with an empty `PATH`, so a dependency on any other tool fails the check, and times its large-payload cases.

Known gaps:

- A `Grep` over a directory that contains a secret file searches that file; only a path or glob naming it is refused.
- Shell commands that read a key file (`cat ~/.npmrc`, `cat server.key`) pass: the shell rule names env files only, as the deny list it replaces did, because a key file is usually handed to the command that uses it (`ssh -i id.pem`, `curl --cert client.p12`).
- Names the shell builds at run time: a variable (`f=.e; cat ${f}nv`), ANSI-C quoting (`$'.\x65nv'`) and globs that neither start `.e` nor contain `env` (`.?nv`, `.[e]nv`).
- A command word hidden inside `bash -c "…"`, after `xargs` or `env -S`, or inside a backtick substitution within double quotes (backticks inside double quotes are read as text, so Markdown in a commit message passes).
- A heredoc body run by a program the guard does not recognize as a shell is read as text, not as commands:
  - a shell named only after the body (`cat <<'EOF' |`, the body, `EOF`, then `sh`; `{ cat <<'EOF' … EOF } | sh`; `( … ) | sh`);
  - a shell whose name is built at run time (`$SHELL <<'EOF'`);
  - a shell missing from the list (`ash`, `mksh`, `fish`, `busybox sh`);
  - an interpreter (`python - <<'EOF'`, `perl`, `node`).
- `Glob` lists names only and is not bound; `Edit` and `Write` are not bound either.

The guard filters what an agent is likely to run by accident, in front of the settings deny list; it is not a boundary against a command written to get around it.

## Admission rule

`guild` holds proven skills only. A new skill starts as a plain folder in `~/.claude/skills` and enters `guild` by pull request once it is proven in use. A prototype stays a plain folder.

## Sources

- `angular-developer` is Google's Angular agent skill (MIT, copyright Google LLC, kept in its frontmatter).
- `read-the-damn-docs` comes from agent-native's skills collection.

Each is a snapshot; an upstream change comes in by pull request, like any other skill. The cross-skill names inside `astro-developer` and `qwik-developer`, and the usage examples of `comment-cleanup`, `git-workflow` and `read-the-damn-docs`, carry the `guild:` prefix so they resolve inside the plugin. `read-the-damn-docs` differs from its source in two more places: its README installs it with `/plugin install guild@…` instead of `npx @agent-native/skills@latest add --skill read-the-damn-docs`, and its `agents/openai.yaml` (the source's Codex interface metadata) is left out, because `guild` is Claude-only.
