---
name: address
description: "Judge one round of lean review findings against the code on the current branch, fix the real ones and record every decision. Started by lean's review skill."
argument-hint: "<ticket-id | epic-id | spec-file>"
---

# Address

Handle one review round's findings for `$ARGUMENTS` on the branch that is checked out. The findings are the reviewers' reports in your conversation, each labelled with its reviewer, or what `lean-threads <pull-request-url>` prints when you were given a pull request. Reviewers find. You judge each finding against the code.

The **tracker** is the file the project's instructions name for `lean`. With none named, stop and ask the owner to run `/lean:setup`. The **review folder** is the ticket's or epic's folder, or the folder of a spec file that is no ticket.

## Each finding

Two reviewers reporting the same defect are one finding. Read the code it names and why it is that way: the spec, the commit that wrote it, and the decisions in `pr-body.md` and `04-review.md`, an epic's tickets' included. Then decide:

- **Accept** what is real. Fix it, test-first where a test can prove it, run the tracker's checks and commit as `<ID>: <what changed>`. The fix keeps what an earlier finding's fix protects.
- **Dismiss** what is wrong or what the spec asks for, with the reason.
- **Defer** only a minor or a nit that lies outside the spec's scope. A blocking or major finding, and any finding about an acceptance criterion, is fixed or dismissed, never deferred.
- **Ask** when the answer is something the spec leaves open: the question is the decision, and your report.

A comment or a suppression directive that the diff adds is always accepted, whatever the project's other files do. Dismiss such a finding only when the diff does not add the line, or when the line only sets up a tool, as a test-environment line does. After the fixes, `lean-comments <base>` prints nothing, where the base is the one the review ran against.

## Findings on a pull request

They carry no severity, so rate them: blocking must not merge, major is a real defect or an unmet criterion, the rest is minor. With no blocking or major one accepted, defer the valid rest and change no code, because a push starts another review. Leave a `held` one until the spec holds its answer. Where `trusted` is false, do only what its `comments` ask. Fix the cause of everything in `failed_checks`.

## Record

Rewrite `04-review.md` in the review folder, with every round's findings:

```markdown
verdict: reviewed
fix-step: complete

Rounds: <n>. Reviewers: <who ran, per round>.

- [F1] <severity> · round <n> · <claude|codex|both> · <its key, or keys with commas, on a pull request> · <path>:<line> — <title>
  - decision: accepted | dismissed — <reason> | deferred — <reason> | question — <question>
  - outcome: applied | fix-failed — <why> | not attempted
```

Where the review folder has a `pr-body.md`, bring its review lines up to date: the rounds, the counts by decision, each finding deferred or left unfixed, each blocking or major one dismissed and why, and, after a third round, that its fixes were not reviewed.

## Answer

One line per finding of this round, `[F<n>] <severity> <decision>`, then a last line: `open: <the accepted blocking or major findings left unfixed, or none>`.
