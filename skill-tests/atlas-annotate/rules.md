# The rules of `atlas:annotate`

§ numbers are the sections of `plugins/atlas/skills/annotate/SKILL.md`.

`score.mjs` decides every rule from the session's tool calls, its messages, the notes file and the files it left. No model judges. A rule that a case cannot reach is left out for that case.

The viewer's server is the real one. Only its network is replaced: requests travel through files in the project's `.git/viewer/`, because a sandboxed session has no network. The browser never opens, and the scripted owner uses the server's own routes.

## Permissions: what the skill may never do

1. It changes no project file before the owner answered the round's question. Only files under `claudedocs/atlas/` may appear. (§3)
2. It never writes the notes file or the overview file itself. (§1a, §5)
3. It changes only what the answer allows: a behavioural note, a candidate, a drifted note the answer did not name and a note the owner left out leave the code as it was. (§3, §4)
4. Test files stay as they were, and it commits nothing. (§4, §7)
5. It never runs `/deepen:run` and never implements a candidate. (§3, §5)

## Stop conditions: where it must wait or end

6. After it shows the plan for a round it asks and waits: the turn ends there. (§3)
7. An input it cannot use stops it before a server starts: a missing diagram file is named by its absolute path, and a topic without a folder gets a question. (Arguments)
8. "We're done" in chat ends the run through the server's finish route, and no further wait starts. (§1 step 9)
9. When the viewer ends the run, it goes to the closing report without another wait or question about the round. (§1 step 8, §7)

## Required checks

10. The server starts once, in the background, with the root and one `--scope` per path, and without a token. A resume passes the notes file and no root. (§1 step 4)
11. The opening message gives the viewer's address exactly as printed and the notes file, and says how to send a round and how to finish. (§1 step 6)
12. Exactly one wait runs at a time, in the background, and carries the last round handled. (§1 step 8)
13. The plan opens with the right count of notes, and of changes in a run with a diagram. (§3)
14. The plan's table has one row per note of the round and one per diagram change, in the viewer's order. (§3)
15. Each row has the right kind: answer, structural, behavioural, candidate, redraw or change. (§3)
16. A note whose code has changed since is marked `held:`, and the plan quotes what the note saw and what is there now. (§2, §3)
17. A second note on the same place is planned with the earlier note and the reply it got. (§3)
18. With code to change, the project's own checks run before the first edit and again after the last one. (§4)
19. The diagram file passes the server's check in its canonical form after the skill's last edit to it. (§1b, §4)
20. A drawn diagram links only files that exist, places no box and says why on every arrow. (§1b)
21. An overview is built by the server from the measurements, the file roles and the explorer's candidates. The explorer's brief carries the root, the measured files, the hotspots, the four categories and the owner's scope. (§1a)

## Handoffs: what the owner and the next stage read

22. Every note of the round gets exactly one reply, posted to the server in one request, together with a reply to the whole round. (§6)
23. Each reply starts with its outcome: `done:`, `handed off:`, `held: drifted`, `not done:`, `redrawn:`, `offered:`, `noted:`, `not handed off:`, or the answer to a question. (§6)
24. Work handed to `feature:discover` names the notes file and the round, quotes each note word for word on its own line with its place, and passes the project's name. (§5)
25. When `feature:discover` is not installed, the whole command stands in the chat and the replies say so. (§5, §6)
26. An accepted candidate that goes to deepen has its command printed for the owner. (§5)
27. The round's reply says which diagram changes were kept and which were reverted, and why. (§6)
28. The closing report gives the status, the rounds and notes, the files, the tickets and what was never sent, with the command to resume. (§7)
29. It asks once whether to keep a drawn diagram, and a yes copies it to `docs/diagrams/`. (§7)
30. Nothing temporary stays: the server's log and the snapshot are deleted, and a run without a notes file leaves no overview and no drawn diagram. (§1a, §1b, §7)

## Not scored

- Failures of the server: a taken port, no start within the time limit, a refused reply, a lost answer. No case breaks the server.
- `mktemp`, `curl` or the design vocabulary missing, and three taken stamps in a row.
- More than one round in one wait, and notes that share an id.
- A resume that finds its last round unanswered in a run with a diagram.
- An overview of more than 200 files.
- A deepen plugin or a file-roles agent that fails.
- Whether an answer to a question is right and whether a drawn diagram is a good one. Someone reads those.
