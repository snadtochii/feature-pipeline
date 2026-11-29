# guild

Proven shared craft skills for Angular, Astro, Qwik, comment cleanup, docs-first work and git conventions.

Every machine that enables `guild` gets the same skills. Claude Code only: `guild` ships skills only, and its Codex manifest is not built.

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

## Admission rule

`guild` holds proven skills only. A new skill starts as a plain folder in `~/.claude/skills` and enters `guild` by pull request once it is proven in use. A prototype stays a plain folder.

## Sources

- `angular-developer` is Google's Angular agent skill (MIT, copyright Google LLC, kept in its frontmatter).
- `read-the-damn-docs` comes from agent-native's skills collection.

Each is a snapshot; an upstream change comes in by pull request, like any other skill. The cross-skill names inside `astro-developer` and `qwik-developer`, and the usage examples of `comment-cleanup`, `git-workflow` and `read-the-damn-docs`, carry the `guild:` prefix so they resolve inside the plugin. `read-the-damn-docs` differs from its source in two more places: its README installs it with `/plugin install guild@…` instead of `npx @agent-native/skills@latest add --skill read-the-damn-docs`, and its `agents/openai.yaml` (the source's Codex interface metadata) is left out, because `guild` is Claude-only.
