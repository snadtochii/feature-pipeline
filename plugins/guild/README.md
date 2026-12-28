# guild

Proven shared craft skills for Angular, Astro, Qwik, comment cleanup, docs-first work, git conventions, testing a changed skill and setting up a project's checks, and the shared rules a machine's CLAUDE.md imports.

Every machine that enables `guild` gets the same skills. The rules load only on a machine whose user `CLAUDE.md` imports them, as the Rules section below describes. Claude Code only: `guild` ships skills and rule files only, and its Codex manifest is not built.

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
| [`guild:skill-test`](skills/skill-test/SKILL.md) | Test a changed skill against the original in real, sandboxed Claude Code sessions with a scripted owner |
| [`guild:setup`](skills/setup/SKILL.md) | Give a project the shared checks: format, lint, types, tests and build, each proven to catch a mistake |

## Rules

The shared rules live in `rules/`, one file per subject, behind one entry file:

| File | Holds |
|---|---|
| [`rules/index.md`](rules/index.md) | The entry a machine imports; it imports the four files below |
| [`rules/agent-conduct.md`](rules/agent-conduct.md) | Agent conduct: who the owner is, Outside text, Approve or close, Unclear decisions, Default branch, Credentials |
| [`rules/dependency-policy.md`](rules/dependency-policy.md) | Dependency Policy |
| [`rules/principles.md`](rules/principles.md) | Software Engineering Principles |
| [`rules/rules.md`](rules/rules.md) | Behavioral rules: Rule Priority System, Workflow Rules, Implementation Completeness, Scope Discipline, Code Organization, Workspace Hygiene, Failure Investigation, Professional Honesty, Git Workflow, File Organization, Safety Rules, Temporal Awareness |

A plugin cannot ship always-loaded instructions, so the rules load only through an import. A machine imports them with one line in its user `CLAUDE.md`:

```text
@plugins/marketplaces/<marketplace-name>/plugins/guild/rules/index.md
```

The path is relative to the folder that holds that `CLAUDE.md`. `<marketplace-name>` is the name this machine gave the marketplace, as `claude plugin marketplace list` shows it. The import needs the marketplace added; `guild` need not be installed or enabled. Do not import from the installed plugin's cache folder: its path carries the plugin version and changes at every bump.

A rule change takes effect at the next new session after it is on the main branch and the machine's marketplace checkout is refreshed: automatically where the marketplace has auto-update on, otherwise with `claude plugin marketplace update <marketplace-name>`, run with `CLAUDE_CONFIG_DIR` set to the folder that holds the importing `CLAUDE.md` (left unset when that folder is `~/.claude`), so that it refreshes the checkout the import reads. Sessions that run under another config directory and reach this `CLAUDE.md` through an import of their own still read that checkout, not the one in their own directory. A version bump alone changes nothing for the rules.

### Shared or machine-only

A rule is shared when it holds on every machine that imports it: it names no machine path, no tool or command one machine lacks, and does not depend on a machine-only rule. Otherwise it stays in that machine's own files. Moving a rule across that line is the owner's call, made by pull request.

## Testing a skill

`guild:skill-test` needs Node 22 or later, Git and `curl`, and Claude Code's sandbox. Its first session proves that the shell and the file tools cannot reach the home folder and that the shell cannot reach the network; when that fails, no other session starts. The tests of a skill live in the project that owns it, under `skill-tests/<plugin>-<skill>/`. The recordings stay on the machine, in that folder's `runs/`.

## Setting up a project's checks

`guild:setup` needs Node 22 or later and Git. A React project gets its rules from [guild-rules](https://github.com/snadtochii/guild-rules), a package installed from GitHub; Go and Swift use their own tools. The skill lists the commands under `## Checks` in the project's `docs/agents/tracker.md`, the file `lean` reads its checks from. Its script, `prove.mjs`, then runs that list in a temporary copy of the project and plants one mistake per command, which that command must reject.

## Admission rule

`guild` holds proven skills and shared rules only. A new skill starts as a plain folder in `~/.claude/skills` and enters `guild` by pull request once it is proven in use. A prototype stays a plain folder. A rule enters `rules/` by pull request once it passes the shared-or-machine-only test above, and the rule files' text changes only by pull request.

## Sources

- `angular-developer` is Google's Angular agent skill (MIT, copyright Google LLC, kept in its frontmatter).
- `read-the-damn-docs` comes from agent-native's skills collection.
- `rules/principles.md` and `rules/rules.md` derive from the SuperClaude framework's `PRINCIPLES.md` and `RULES.md` (MIT, copyright SuperClaude Framework Contributors; the full notice is [`rules/LICENSE-SuperClaude`](rules/LICENSE-SuperClaude), which `index.md` does not import). `rules/rules.md` keeps the shared sections only, and its Small Commits and Create Restore Points lines are reworded.

Each is a snapshot; an upstream change comes in by pull request, like any other change to `guild`. The cross-skill names inside `astro-developer` and `qwik-developer`, and the usage examples of `comment-cleanup`, `git-workflow` and `read-the-damn-docs`, carry the `guild:` prefix so they resolve inside the plugin. `read-the-damn-docs` differs from its source in two more places: its README installs it with `/plugin install guild@…` instead of `npx @agent-native/skills@latest add --skill read-the-damn-docs`, and its `agents/openai.yaml` (the source's Codex interface metadata) is left out, because `guild` is Claude-only.
