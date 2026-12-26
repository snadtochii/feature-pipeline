# Tracker

What `lean` needs to know about this project: where its tickets are, how their state changes, and how work is checked, branched and proven here. Written by `/lean:setup`. Edit it when the project changes.

## Tickets

Tickets are rows on the personal server, written by `feature:discover`. Reach them only through the `pipeline_*` tools of the `server-native` plugin (`mcp__plugin_server-native_ps__pipeline_*`), with `project_id` `{{project}}`. When a call fails, stop and name it: ticket files are never a fallback.

**Fetch a ticket.** `pipeline_get_ticket` returns its fields: `title`; `status`; `complexity`; `kind`, one of `solo`, `child` and `epic`; `parent_id`, a child's epic; `blocked_by`, the tickets that must be `done` or `cancelled` first. They are enough to check a state, a blocker or a title. A row names no repository: every ticket's code is in this one.

Its spec is the artifact `01-spec.md`, and an epic's is `prd.md`, read with `pipeline_get_artifact`: the acceptance criteria are the contract. For an epic's child, read the epic's `prd.md` too, because its cross-cutting constraints bind every child. An `exploration.md` artifact on either holds earlier notes on the code: a head start to verify. That one call fails when there is none, which is no reason to stop.

**A ticket's folder** is `claudedocs/tickets/work/<ID>/` in the main checkout, which is the first path `git worktree list` prints. Git ignores it, and a linked worktree holds none. Reviewers cannot reach the server, so whoever reads a spec to build or review against it saves it, word for word and under the artifact's name, into the folder of the ticket or epic it belongs to, unless the copy there is newer than the artifact's `updated_at`. Later in the same run those files are the spec: pass their paths, and do not read it from the server again.

**Artifacts** go into the ticket's folder, and an epic's own into the epic's folder. Whoever writes `02-plan.md` or `04-review.md`, or adds to a spec, also saves it on that ticket or epic with `pipeline_write_artifact`, each time it changes.

## State

Only `/lean:ship` changes a ticket's state, with `pipeline_transition_ticket`: `from` lists the one status the ticket has now, read just before, and `to` is the new one. A ticket already there needs no call. When the call reports a conflict, read the ticket again and decide again.

- **Start**, when work begins or begins again: `in-progress`.
- **Review**, when its work is in an open pull request, its own or its epic's: `in-review`. Record that pull request's URL on the ticket as `pr_url`, with `pipeline_update_ticket`.
- **Done**, when that pull request has merged into the default branch: `done`.

**An epic follows its children**, which are the rows `pipeline_list_tickets` returns with the epic as their `parent_id`. After each change to a child, read its siblings again with `pipeline_get_ticket` and move the epic's row as a ticket moves, to the first of these that applies: `done` when every child is `done`, `cancelled` or `partial-completion`; `in-review` when no child is `backlog` or `in-progress`; otherwise `in-progress`. An epic is never moved for another reason. Its pull request's URL goes on its row as soon as that pull request is open.

**Frontier.** List an epic's children once in a run, with `pipeline_list_tickets` and the epic as `parent_id`, and after that read each child with `pipeline_get_ticket`. A child is ready when it is `backlog` or `in-progress` and each of its blockers has landed: it is `done` or `cancelled`, or it is a sibling that is `in-review`, whose work is on the integration branch. The frontier is complete once no child is `backlog` or `in-progress` and at least one is `in-review`.

## Checks

Run in this order, from the repository's root. All must pass.

{{checks}}

## Branches and pull requests

- Default branch: {{default-branch}}
- Pull requests: {{pull-requests}}
- Reviewers on GitHub: {{github-reviewers}}

## Worktrees

A ticket's worktree is `<repository>/../<repository-name>-worktrees/<ID>`. {{worktree-preparation}}

## Browser proof

{{browser-proof}}

## Lessons

{{lessons}}
