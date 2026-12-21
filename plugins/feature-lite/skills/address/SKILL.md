---
name: address
description: "Judge one round of feature-lite review findings against the code on the current branch, fix the real ones and record every decision. Started by feature-lite's review skill."
argument-hint: "<ticket-id | epic-id | spec-file>"
---

# Address

Handle one review round's findings for `$ARGUMENTS` on the branch that is checked out. The reviewers' reports are in your conversation, each labelled with its reviewer. Reviewers find. You judge each finding against the code.

The **tracker** is the file the project's instructions name for `feature-lite`. With none named, stop and ask the owner to run `/feature-lite:setup`. The **review folder** is the ticket's or epic's folder, or the folder of a spec file that is no ticket.

## Each finding

Two reviewers reporting the same defect are one finding. Read the code it names, then decide:

- **Accept** what is real. Fix it, test-first where a test can prove it, run the tracker's checks and commit as `<ID>: <what changed>`.
- **Dismiss** what is wrong, with the reason.
- **Defer** only a minor or a nit that lies outside the spec's scope. A blocking or major finding, and any finding about an acceptance criterion, is fixed or dismissed, never deferred.

## Record

Rewrite `04-review.md` in the review folder, with every round's findings:

```markdown
verdict: reviewed
fix-step: complete

Rounds: <n>. Reviewers: <who ran, per round>.

- [F1] <severity> · round <n> · <claude|codex|both> · <path>:<line> — <title>
  - decision: accepted | dismissed — <reason> | deferred — <reason>
  - outcome: applied | fix-failed — <why> | not attempted
```

Where the review folder has a `pr-body.md`, bring its review lines up to date: the rounds, the counts by decision, each finding deferred or left unfixed, and, after a third round, that its fixes were not reviewed.

## Answer

One line per finding of this round, `[F<n>] <severity> <decision>`, then a last line: `open: <the accepted blocking or major findings left unfixed, or none>`.
