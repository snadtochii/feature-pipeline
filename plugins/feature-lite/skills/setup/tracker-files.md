# Tracker

What `feature-lite` needs to know about this project: where its tickets are, how their state changes, and how work is checked, branched and proven here. Written by `/feature-lite:setup`. Edit it when the project changes.

## Tickets

Tickets are folders under `claudedocs/tickets/` in {{root}}, written by `feature:discover`. A linked worktree holds none.

A ticket's folder is named by its ID and sits in a state folder (`backlog/`, `in-progress/`, `review/`, `done/`):

- `<state>/<ID>/01-spec.md` is a ticket.
- `<state>/<ID>/prd.md` is an epic. Its children are `<state>/<ID>/tasks/<CHILD-ID>/01-spec.md`.

**Fetch a ticket.** Glob there for `*/<ID>/` and `*/*/tasks/<ID>/`, then read `01-spec.md`: its acceptance criteria are the contract. For an epic's child, read the epic's `prd.md` too, because its cross-cutting constraints bind every child. An `exploration.md` beside either holds earlier notes on the code: a head start to verify.

**Frontmatter.** `status`; `complexity`; `blocked_by`, the tickets that must be `done` or `cancelled` first; `repos`, {{repos}}.

**Artifacts** go into the ticket's folder, and an epic's own into the epic's folder. The folder moves when the state changes.

## State

Only `/feature-lite:ship` changes a ticket's state, and only with these commands, run from anywhere in the project:

```bash
feature-lite-tracker start <ID>            # work begins, or begins again
feature-lite-tracker review <ID>           # its work is in an open pull request, its own or its epic's
feature-lite-tracker done <ID>             # that pull request has merged into the default branch
feature-lite-tracker frontier <EPIC-ID>    # the epic's children, and the ones ready to build
```

Each prints JSON with the ticket's new `dir`, or exits non-zero with an `error`, having changed nothing. An epic follows its children and is never moved by name.

`frontier` lists the epic's `children` and the `ready` ones: unfinished, with every blocker landed. A sibling that is `in-review` has landed, because its work is on the integration branch. `missing` lists declared children that have no spec yet. `complete` is true once every declared child is in review or finished and at least one is in review.

## Checks

Run in this order, from the repository's root. All must pass.

{{checks}}

## Branches and pull requests

- Default branch: {{default-branch}}
- Pull requests: {{pull-requests}}

## Worktrees

A ticket's worktree is `<repository>/../<repository-name>-worktrees/<ID>`. {{worktree-preparation}}

## Browser proof

{{browser-proof}}

## Lessons

{{lessons}}
