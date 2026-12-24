---
name: implement
description: "Do one ticket's work on the current branch: plan, build test-first, check, commit."
argument-hint: "<ticket-id>"
---

# Implement

Do ticket `$ARGUMENTS` on the branch that is checked out, from its spec and any work already there to commits that pass the gate below. You are its only implementer. Its review comes afterwards, from `/lean:review`, run by whoever started this work.

The **tracker** is the file the project's instructions name for `lean`. With none named, stop and ask the owner to run `/lean:setup`.

## Steps

1. **Fetch the ticket** from the tracker and state its title. Check the lessons the way the tracker says.
2. **Plan.** Above complexity S, write `02-plan.md` before any code: approach, files, order and risks, in under 40 lines. At S, plan in your head.
3. **Build** the smallest change that meets every acceptance criterion, test-first. For each criterion a test can prove, write one test at the public interface, see it fail, then write the code that passes it, one criterion at a time. Delete the code and styles your change leaves unused. Write no code comments, and suppress no type or lint error. Run the tracker's checks until they pass. Commit as `<ID>: <what changed>`, with the reasoning a reviewer needs in the body.
4. **Prove UI work** the way the tracker says, when the ticket changes what a user sees. Move the screenshots and reports the proof leaves into the ticket's folder: a worktree is removed with everything in it.
5. **Hand over.** Write `pr-body.md` beside the spec, for the owner: what changed and why, each choice the spec left open, the checks run and their results, the browser proof or its absence, each criterion no test can prove, anything unmet. Then report in a few lines: what you built and whether the gate holds.

## Gate

All true on the last commit:

- Every acceptance criterion is met, or `pr-body.md` names each one that is not.
- The tracker's checks pass.
- `lean-comments <base>` prints nothing. The base is the branch yours was cut from: the default branch on `origin`, unless you were given another.
- The working tree is clean.

## When you cannot finish

Ask when the spec leaves open something that changes what gets built, or when the gate cannot pass. Decide everything else yourself.
