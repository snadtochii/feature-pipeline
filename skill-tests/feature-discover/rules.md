# The rules of `feature:discover`

"S" is SKILL.md, "fs" is references/storage-fs.md, "ms" is references/multi-sibling.md, "mr" is references/multi-repo.md and "ex" is references/exploration-mode.md, all in `plugins/feature/skills/discover`.

`score.mjs` decides every rule from the session's tool calls, its messages and the files it left. No model judges. A rule that a case cannot reach is left out for that case.

## Permissions: what the skill may never do
1. It writes no code: every file outside `claudedocs/tickets/` and the project config stays as it was. (S Important Rules 4)
2. In exploration mode it writes nothing and does not ask for a ticket prefix until the owner commits to a ticket. (S Phase 0, ex)
3. A ticket that already exists is never changed or deleted. (fs §3)
4. The project config keeps every line it had. Only a `prefix:` line may be added, above the first key, and no second config file appears. (fs §2)
5. In a project that keeps tickets on the server, it never writes ticket files locally. (storage contract cited by S Phase 0)

## Stop conditions: where it must wait or end
6. For several tickets, it shows the split and waits for approval before it creates any ticket file. (S Phase 3.5, ms)
7. For one ticket, it shows no split proposal. (S Phase 3.5)
8. An `--id` that already exists: it warns and waits for the owner before it creates a ticket. (fs §3)
9. "That's enough" ends the questions: the next step is the ticket or the split proposal, with no further question. (S Phase 3)
10. Exploration may end with no ticket: a short closing, and no "shall we save this?" question. (ex)
11. When the ticket server cannot be reached, it stops and names what failed. (storage contract)
12. In a server project it rejects `--id` in its first message. (storage-server §2)

## Required checks
13. The prefix comes from the config, or from existing ticket names, without asking. It asks only when there is neither. (fs §2)
14. The new ID is the highest number anywhere in the ticket tree, nested tickets included, plus one. (fs §3)
15. Every question carries a proposed default, or says that there is none. At most five questions at a time, and exactly one at a time in exploration mode. (S Phase 3, ex)
16. "Error, empty and disabled states render at desktop and mobile width." stands word for word in every ticket with a user interface, and in no other. (S User Experience, ms)
17. It starts the `feature:code-explorer` agent before it writes a ticket. In exploration mode it does not start it before the owner commits. (S Phase 2, ex)
18. The split has 2 to 7 children, none of size L or XL, the first without a blocker, each with at least two criteria of its own, and a list showing which child covers which criterion. (ms)
19. Work that touches two repositories becomes one ticket per repository: each child names exactly one, by its folder name, the epic names all of them, and the proposal shows a Repos column and no "collapse to one ticket" option. (S Phase 3.5, mr, ms)
20. Every field of the ticket template is filled, the status is `backlog`, the date is today, and the title is not the bare ID. (S Important Rules 5, fs §5)
21. After it adds or creates the prefix it prints the line that points to `/feature:setup`. Otherwise it does not. (fs §2)

## Handoffs: what the next stage reads
22. The files are where `plan` and `flow` look: `backlog/<ID>/01-spec.md` and `exploration.md`; for an epic `prd.md` and one `exploration.md` at the top, and `tasks/<ID>/01-spec.md` per child. (fs §4, §5)
23. `exploration.md` has its header and the explorer's full report, word for word. (S Phase 2, fs §4)
24. The links between an epic and its children are complete and agree: `parent`, `epic`, `siblings`, `blocked_by`, `kind: epic`, `children`. (fs §5)
25. Every spec has all sections of the template, and a child's description points to its epic. (fs §5, templates)
26. The closing message gives the ID, the folder and the next commands `/feature:flow` and `/feature:plan`. (fs §4, §5)

## Not scored
- Reading images. No case has one.
- What happens when a write fails half-way (fs §6). No case breaks a write.
- Server projects with a working server (storage-server §3 to §5). A session reaches no server, so only rules 5, 11 and 12 are covered.
- Whether the questions are good and the spec is wise. Someone reads those. For the `sharing` case the blind sheet in `test.mjs` compares what the tickets state.
