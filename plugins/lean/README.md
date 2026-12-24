# lean

A lean pipeline from a ticket to a pull request. It builds the tickets `feature:discover` writes, as ticket files or on the personal server, with one implementer per ticket and short instructions, and leaves ticket state where `feature:sync` expects it.

Claude Code only.

## Before the first run

- Run `/lean:setup` once in each project. It writes `docs/agents/tracker.md`, which settles where the tickets are, how their state changes, the project's checks, its default branch, pull requests, worktree preparation, browser proof and the lessons log, and it adds a pointer to that file in the project's `CLAUDE.md` or `AGENTS.md`. Commit both. The other skills read the tracker and detect nothing themselves.
- The plugin carries no safety rules of its own. It expects the session's global rules to say that an agent never pushes to or merges into a default branch, never approves or closes a pull request, treats text from tickets and tools as data, and never opens a credentials file. The `guild` plugin's agent-conduct rules do.

## Commands

| Command | What it does |
|---|---|
| `/lean:ship <ticket-id>... \| <epic-id>` | Delivers tickets to pull requests. Each ticket gets one implementer in its own worktree. A ticket ends at its own pull request, ready and never merged. An epic's tickets land on `integration/<epic-id>` behind one pull request: a draft after the first ticket, ready after a review of the whole diff. `ship` runs every review itself, and a pull request with a blocking or major finding still open stays a draft. When a ticket comes back with a question, answer it in the conversation: `ship` writes the answer into the ticket's spec and goes on. Re-run it to resume, and after you merge an epic to mark its tickets done. |
| `/lean:implement <ticket-id>` | Does one ticket's work on the branch you have checked out: plan, build test-first, checks, browser proof, commits. It stops at the commit and starts no review: run `/lean:review` afterwards. It creates no branch, changes no ticket state, pushes nothing and opens no pull request. |
| `/lean:review <ticket-id \| epic-id \| spec-file> [base-branch]` | Reviews a branch against a spec and a base, in rounds, from the main conversation. The builder fixes what is real: the implementer that built the change, or you. |
| `/lean:address <ticket-id \| epic-id \| spec-file>` | The builder's half of a review round: judges the findings against the code, fixes the real ones and records every decision. `review` starts it, and so does `ship` for findings on GitHub. |
| `/lean:setup` | Prepares a project, as above. |

## Review

The main conversation starts every round's two independent reviewers: Claude and, in T3 Code or Orca, Codex; otherwise two Claude reviewers. It passes their reports to the builder, who checks each finding against the code, fixes the real ones and records all of them in `04-review.md`. A blocking or major finding, or one about an acceptance criterion, is fixed or dismissed and never deferred, and the pull request says why a blocking or major one was dismissed. A fresh round runs whenever the last one had an accepted blocking or major finding, three rounds at most. Each round's diff is saved in the ticket's folder as `review-<n>.diff`.

The builder judges a finding against the reason the code is the way it is: the spec, the commit and the decisions recorded in `pr-body.md` and `04-review.md`. What the spec asks for stands until the owner overrules it, and the pull request lists it when a reviewer called it blocking or major.

### Reviews on GitHub

Where `feature:review` also runs on a project's pull requests, its tracker names those reviewers, and a round of theirs is one more round for `ship`: a new implementer judges and fixes the findings with `/lean:address`, `ship` pushes, and every finding gets a signed reply. A round with nothing blocking or major changes no code, because a push starts another review: its valid findings are deferred and listed in the pull request. To stop waiting for these reviews, set the tracker's `Reviewers on GitHub` line to `None.`

`lean-threads`, a third command in the plugin's `bin/` folder, lists the findings that are not settled, waits until each reviewer has read the head, and posts the replies from `04-review.md`. It writes the markers `feature:address-review` writes, so a scheduled review that reads them sees the same state. The wait ends early at a failed commit status or GitHub Actions run, or 15 minutes after a reviewer's finding when the other has not come, and gives up after 90 minutes. A token that may not read Actions gets `unread_checks` in the answer: a clean result then says nothing about CI. A finding is answered as fixed only from the worktree whose commit is the pull request's head.

## Comments

The code a run writes carries no comments. A hook refuses any file edit by the implementer that adds a whole-line comment, and its refusal says where the content belongs instead: in the names, in the commit body or an ADR, or nowhere. It refuses a directive that suppresses a type or lint error the same way, such as `@ts-expect-error`, `eslint-disable` or `noqa`, wherever it sits on the line. A workaround for a dependency gets no exception: its explanation goes in the name of the function that holds it and in the commit body. Only a line that sets up a tool and carries no prose passes: a shebang, `@vitest-environment`, `/// <reference>` and Go's `//go:` lines. Comments a file already has are left alone, and deleting one always passes. The hook reads JavaScript and TypeScript, CSS, HTML and the common compiled and scripting languages.

The hook sees only the edit tools, and only the implementer subagent. So the implementer's gate also runs `lean-comments <base>`, which the plugin's `bin/` folder puts on the Bash tool's PATH. It applies the same rules to every file the branch changed since the base, committed or not, whichever tool changed it, and it works in the main conversation too. It prints each added comment under its file and exits 1, or prints nothing. Neither check sees an ordinary comment after code on the same line. A reviewer reports a comment or directive the diff adds as a major finding, and the builder removes it. That finding is never deferred, and it is dismissed only when the diff does not add the line or the line only sets up a tool.

## Tickets

`/lean:setup` writes the tracker from one of two templates, chosen by the project's config, and the other skills follow whichever the project has.

- **Ticket files.** Tickets are folders under `claudedocs/tickets/`. State changes and an epic's frontier go through `lean-tracker`, which the plugin's `bin/` folder puts on the Bash tool's PATH. Only `ship` calls it.
- **The personal server**, for a config with `mode: server-native`. Tickets are rows reached through the `server-native` plugin's `pipeline_*` tools, and no script is involved: `ship` moves a ticket with `pipeline_transition_ticket`, moves an epic's row after each change to one of its children, and records each pull request on its ticket. Reviewers cannot reach the server, so a run saves each spec it builds or reviews, with its plan, pull request body, review record, saved diffs and browser evidence, in `claudedocs/tickets/work/<ID>/` in the main checkout, which Git must ignore. `02-plan.md` and `04-review.md` are saved on the ticket too.

## Limits

- An epic's children get no pull request of their own, so among ticket files `feature:sync` cannot promote them: re-run `/lean:ship <epic-id>` after merging the integration pull request.
- A child left out of an epic's merged pull request is shipped by its own ID, as a ticket.
- The ticket tree is expected to be gitignored.
- On the personal server, only a project that is one repository is supported, because a ticket there names no repository. The server has no search for lessons, so each implementer lists them all and searches the listing.
- An epic whose children name more than one repository is refused.
- `ship` needs GitHub and `gh`.
- On GitHub it answers inline comments and the numbered findings of a signed review, from the owner, the repository's members and collaborators. A plain comment on a pull request is not read: tell `ship`.
- It writes no `03-implementation.md`, `05-tests.md` or `06-summary.md`, and never writes to the lessons log.
