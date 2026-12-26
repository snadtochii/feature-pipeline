# Multi-Repo Workspaces — the `repos` Frontmatter Convention

Canonical logic for discover's multi-repo handling. Read when Phase 1's workspace-shape detection lands on multi-repo — a single-repo workspace never needs this file. Referenced by `discover`, which writes the field; later stages find each ticket's repository by it.

- **Record the child-repo directory names verbatim** — exact on-disk names (e.g. `big-leaves-api`, never shortened). They are the vocabulary for the `repos` frontmatter field.
- **The repos-append convention** (every `repos` mention in discover defers here): each artifact discovery writes (solo spec, epic PRD, child spec) gets `repos: [<exact-dir-names>]` **appended** as real frontmatter — never a commented placeholder; the templates carry only the fields every ticket has. A solo or child ticket names one repo, and the field is written for it anyway (explicitness beats omission once the workspace is multi-repo).
- **Which repos go in each list**, decided per artifact at its write step:
  - Solo spec — exactly one repo, from Phase 2 exploration reconciled with the Phase 3 confirmation below
  - Epic PRD — the union of the children's repos
  - Child spec — exactly one repo, from the Phase 3.5 decomposition table. A child whose scope touches two repos splits further.
- **Phase 3 confirmation** (one line of the Technical Considerations theme): "This looks like it touches `<repo-a>` + `<repo-b>` — correct?" — inferred by matching the explorer output's file paths against the detected child-repo directory names. The user's answer wins over the inference.
- **Repo gate** (Phase 3.5): the gate reads the reconciled list — the user's answer at the confirmation, or the explorer's inference when the user moved on before it. Two or more repos means Phase 3.5 lands on N>1 with per-repo children and its checkpoint runs, whatever the scope signals say. Correcting the list to one repo at the confirmation keeps N=1. Discover offers no way to keep one ticket across repos.
- **No repo matched**: ask which repo, and keep asking until the user names one. Never write `repos: []` or omit the field.
