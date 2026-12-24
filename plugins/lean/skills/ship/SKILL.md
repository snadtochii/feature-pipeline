---
name: ship
description: "Deliver tickets or an epic to pull requests: one implementer per ticket in its own worktree, reviewed, pushed and opened for the owner. Use only when the user directly asks to ship."
argument-hint: "<ticket-id>... | <epic-id>"
---

# Ship

Deliver `$ARGUMENTS`, one or more tickets or an epic, to pull requests that are ready for the owner, who merges them. You orchestrate: you own ticket state, worktrees, branches, pushes and pull requests, and one **implementer** per ticket does the work.

The **tracker** is the file the project's instructions name for `lean`. With none named, stop and ask the owner to run `/lean:setup`.

## How you work

- **Thin.** Read no code and no diffs. Give an implementer pointers, never content: the ticket ID, the tracker file, its worktree and its base branch. Keep only its report's closing lines. Run every review as the `lean:review` skill says: invoke it once, follow it for each review, and pass the reviewers' reports on without judging them.
- **Worktrees.** The main checkout stays on its branch. Each ticket gets a worktree, placed and prepared as the tracker says, on `feature/<ID>-<slug>`. Reuse a worktree and branch that exist, here or on `origin`. Cut worktrees from, and name as a base, the branch on `origin`, fetched first: a local branch may trail it. When you remove a worktree, delete its local branch too, once that branch is on `origin`.
- **Implementers** are `lean:implementer` subagents described `Implementer for <ID>`. Run at most three at a time, and start independent ones together.
- **State follows facts.** Mark a ticket started before its implementer starts, and in review only once the pull request carrying its work exists.
- **A ticket that comes back `failed` or `question`** keeps its state and its worktree. Report it and go on with the rest. Write the owner's answer into its spec, which the reviewers read too, then continue its implementer or start a new one.
- **A re-run** resumes from the tracker and the branches. Leave alone, and report, what is `done`, `cancelled` or in an open pull request marked ready.
- **Open findings.** A review ends with `open`: the accepted blocking or major findings left unfixed. Work with any open finding is never marked ready and never enters an integration branch.

## A ticket

1. Fetch it from the tracker. While a blocker is neither `done` nor `cancelled`, skip it and name the blocker.
2. Mark it started, add its worktree from the default branch on `origin`, and start its implementer with that branch as the base.
3. On `ready`, invoke `lean:review` with the ticket ID and the base. The builder is that implementer.
4. Push the branch and open or update its pull request against the default branch, titled `<ID>: <ticket title>`, with the ticket's `pr-body.md` as the body file: ready for review, or a draft while a finding is open. Once it exists, mark the ticket in review and remove the worktree.

## An epic

An epic lands on one **integration branch**, `integration/<EPIC-ID>`, behind one pull request.

1. Read the epic's frontier from the tracker. Stop if its children name more than one repository. If its pull request has merged, mark done every `in-review` child with `<ID>:` commits in it, and stop. Create and push the integration branch from the default branch on `origin`, or reuse the one that exists.
2. Start an implementer for each ready child as for a ticket, with `origin/integration/<EPIC-ID>` as its worktree's source and its base.
3. On `ready`, review the child as a ticket's step 3 says. A child with an open finding is `failed`. Otherwise fast-forward the integration branch on `origin` to the child's branch. If it will not, the integration branch moved: have that implementer, or a new one, merge the new tip. After the first child, open the pull request as a draft, titled `<EPIC-ID>: <epic title>`, its body one line saying the epic is still being built. Then mark the child in review and remove its worktree.
4. Read the frontier again, and repeat from step 2 for each ready child this run has not started, until none is left and nothing is running.
5. **Review the whole.** When the frontier is `complete`, add a worktree on the integration branch and start an implementer in it for the epic. On `ready`, invoke `lean:review` with the epic ID and that implementer as the builder. Push what it committed and remove the worktree.
6. **Finish the pull request.** Write its body for the owner: one line per ticket with its outcome, the checks run on the integration branch, the review's rounds and counts, and each ticket left out with the reason. Add, from its tickets' `pr-body.md` and its own `04-review.md`, each choice a spec left open and each finding deferred, open, or dismissed though blocking or major. Mark it ready when step 5 ran and its review left no finding open. Otherwise the body says why it stays a draft.

## Report

One line per ticket: pull request open, on the integration branch, failed, question or skipped, with the reason and any question word for word. Then each pull request's URL, ready or draft.
