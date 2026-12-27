---
name: annotate
description: "Open a viewer over the given paths, optionally with an overview of the area's file measurements, roles and deepening candidates, and with a diagram of the area — an existing diagram file, or one the agent draws from a topic — so the human can leave notes on code ranges, files, folders, candidates, diagram boxes and arrows and the scope as a whole, and edit the diagram, then work through each round they send: answer the questions, plan and make the structural changes, keep, revert or redraw the diagram's changes, hand behavioural ones and accepted candidates off, and reply beside every note, until the human finishes."
argument-hint: '[path ...] [--overview] [--diagram <file> | --diagram "<topic>"] [--resume <notes-file>] [--port <n>]'
disable-model-invocation: true
allowed-tools:
  - Bash
  - Read
  - Glob
  - Grep
  - Edit
  - Write
  - Skill
  - Agent
  - Task
---

# Annotate

The human reads code the agent wrote and says how it should be shaped — types out of this
file, these twenty components into a tree, this helper renamed — with every remark pinned to
the line, file or folder it is about. This skill opens the viewer and, round by round, turns
each batch the human sends into work and a reply beside every note. Nothing is edited before the
round's confirmation in §3.

Two kinds of run need more than this file. Read the reference before §1 when the arguments call
for it, or as soon as §1 step 2 finds one beside a resumed notes file; each says what it adds to
every section below:

- an overview — `--overview`, or a resumed one: [overview.md](references/overview.md)
- a diagram — `--diagram`, or a resumed one: [diagram.md](references/diagram.md)

Two programs do the mechanical work, and the references call them by these names: `<server>` is
`node "${CLAUDE_PLUGIN_ROOT}/server/cli.mjs"`, and `<notes-tool>` is
`node "${CLAUDE_PLUGIN_ROOT}/skills/annotate/scripts/notes.mjs"`.

## Arguments

```
/atlas:annotate $ARGUMENTS
```

- `path ...` — repo-relative files or folders that make up the scope. None means the whole
  repository; for anything but a small repo, ask for a folder instead.
- `--resume <notes-file>` — reopen an earlier notes file. A relative path resolves against the
  working directory, and the file must exist. Its annotations and `overall` load into the
  viewer, its recorded root and scope apply — paths given alongside replace the scope and
  resolve under the recorded root — and it is written back in place. Its rounds and replies
  load too, and the loop continues with the next round.
- `--overview` — build an Overview tab with file measurements, roles and deepening candidates.
- `--diagram <file or topic>` — open a Diagram tab with that file, or with a diagram drawn for
  the topic.
- `--port <n>` — optional. Without it the server binds a free port.

## §1 Open the viewer and loop over rounds

1. **Root**, on a fresh run: `git rev-parse --show-toplevel` from the working directory; the
   working directory itself when that fails. A resume takes the root recorded in its notes
   file.
2. **Resume file**, on `--resume`: resolve the path against the working directory to an
   absolute path and check that it exists (`test -f`). Missing → say the notes file was not
   found, name the absolute path, and stop. Then read `<last>`, the last round handled, from
   it now, before the server starts: the viewer can send a round as soon as it opens, and a
   round sent before `<last>` is read would be skipped. The last argument is the existing-file
   `--diagram` given with `--resume`, as an absolute path, or `""`:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/annotate/scripts/notes.mjs" resume "<absolute-notes-file>" "<diagram or empty>"
   ```

   It prints `round <last>, <n> sent without a reply, diagram <path or none>`. `<last>` is that
   round. Keep the count for step 6. A diagram that is not `none` → read
   [diagram.md](references/diagram.md). A file it cannot parse prints an error → go on to step 3;
   the server refuses the file, and step 7 reports why.

   Then `test -f "<sibling>"`, the absolute notes path with its trailing `.json` replaced by
   `.overview.json`; a notes path that does not end in `.json` has none. It exists → read
   [overview.md](references/overview.md).
3. **Stderr file.** Create the file the server's stderr goes to with
   `mktemp "${TMPDIR:-/tmp}/atlas.XXXXXX"`, which works with both BSD and GNU `mktemp`. Print
   its path once and write that literal path into every later command — shell variables do not
   survive from one command to the next. `mktemp` fails → report its error and stop; never
   fall back to a fixed path, since the file receives the URL with the run's token.
4. **Start** the server **in the background with the maximum timeout** — a review takes as
   long as the human needs, and the command returns only when the run ends — Finish, Cancel or
   a signal. An overview or a diagram is built first, and adds its flag here. A fresh run:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/server/cli.mjs" annotate --root "<root>" [--scope "<path>" ...] [--port <n>] 2> "<stderr-file>"
   ```

   A resume:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/server/cli.mjs" annotate --out "<absolute-notes-file>" [--scope "<path>" ...] [--port <n>] 2> "<stderr-file>"
   ```

   One `--scope` per path given; none means the whole repository on a fresh run and the
   recorded scope on a resume. A resume passes no `--root`: the server applies the recorded
   root only when `--root` is absent, so the recorded tree reopens from any working directory
   or worktree. Pass `--port` only when the user gave one. Pass no `--token`: the server mints
   it and prints it in the URL.
5. **Wait for the URL**, up to 60 s — 300 polls of 0.2 s — in one foreground command with a
   `timeout` of 90000 ms, so the command outlasts the loop:

   ```bash
   for i in $(seq 1 300); do grep -q '^atlas: http://127.0.0.1:' "<stderr-file>" && { cat "<stderr-file>"; break; }; sleep 0.2; done
   ```

   The server writes its stderr block only after it has bound the port and saved the first
   draft, so the URL on the block's first line is live. That line is the one this skill reads;
   the rest of the block is relayed to the user as printed, never parsed.
6. **Announce**, once the block has printed and step 8's first wait runs. This is the message that
   ends the turn, the one the human reads. It gives, in two lines, the viewer URL exactly as printed —
   the server also opens it; it answers on `127.0.0.1` only, `localhost` is refused, and the
   `#<token>` fragment is required, since without it the viewer cannot load the session — and
   the block's `notes:` line as printed, naming the file that saves as the human goes. Add
   that each Send hands a round over, and that Finish in the viewer, or saying so here, ends
   the review.

   `<last>`, the last round handled, is what every wait carries: `0` on a fresh run, and on a
   resume the round step 2 read. On a resume, a count above `0` of notes sent without a reply
   (step 2) is named once: an earlier run sent them and never answered; the viewer's reply
   action on one sends a follow-up in the next round.
7. **No block** within the wait → check whether the background command has exited.
   - **Still running** → the server is still listing the scope or reading the resumed file,
     which it does before binding. Run step 5's wait once more; the block appears → step 8, then step 6.
     Still none → stop the background command, report that the server did not bind within
     two minutes and suggest a narrower scope, delete the stderr file and stop.
   - **Exited** → the server stopped before binding the port. Report its stdout error document
     verbatim, with its cause in one line:
     - `could not listen on port <n>: EADDRINUSE` — that port is taken; running without
       `--port` lets the server pick a free one. Nothing is retried.
     - `no files under …` on a resume — the recorded root or scope lists no file; name the
       recorded root.
     - any other error — as printed.

     Then delete the stderr file and stop.
8. **Wait for a round**, **in the background with the maximum timeout**, with `<url>` the
   viewer URL exactly as printed and `<last>` written as a number:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/server/cli.mjs" wait "<url>" --after <last>
   ```

   After the first wait has started, end the turn with step 6's announcement. Then, on every wait,
   say nothing until a background command exits: do not poll, and do not read the notes file while
   a wait is outstanding. Exactly one wait runs at a time: a chat message that does
   not end the review (step 9) is answered in chat, and the outstanding wait keeps running. On
   the wait's exit, its stdout is the wait document `{ status, round, out }`:
   - exit 0 with `"status": "sent"` → `<R>` is the document's `round` and `<out>` its `out`.
     The round to handle is every note whose `round` is above `<last>` and at most `<R>` —
     more than one Send when the human sent again before the wait was answered. Run §2–§6 on
     it, set `<last>` to `<R>`, and start this step again.
   - exit 0 with any other `status` — `finished`, `cancelled` or `interrupted` → §7.
   - no wait document — exit 1, or the command was stopped: the server's background command
     has exited → §7; it is still running → start one new wait with the same `--after`. A
     second such exit in a row → report it, print the viewer URL and step 9's Finish command
     for the user to run, and stop.
9. **Ending from chat.** A message from the human that clearly means the review is over —
   "we're done", "close the viewer", "stop the server", in any phrasing — ends the run,
   whether it arrives while a wait is outstanding, as the answer at §3's gate, or mid-round,
   before the human pressed Send. Call Finish, with `<port>` and `<token>` taken from the URL
   (`http://127.0.0.1:<port>/#<token>`) and written literally:

   ```bash
   curl -s -w '\n%{http_code}' -X POST -H 'x-atlas-token: <token>' http://127.0.0.1:<port>/api/finish
   ```

   The last line printed is the status code. `200` (`finished`), `409` (`the run has ended` —
   the viewer ended it first) and `000` (curl reached no server) all lead to §7. Start no
   further wait: the outstanding one exits with the end status, and that exit belongs to §7.
   No status line — `curl` is not installed → ask the human to press Finish in the viewer;
   the outstanding wait's exit then leads to §7.
   At §3's gate, an answer that only ends the review takes no action for the round and calls
   Finish now; an answer that asks for work and then to finish runs the round through §6 and
   calls Finish in place of step 8.

   A run can also end from the viewer while the skill works a round. The skill learns it when
   §6's post answers `409`: the round's actions have run with their checks, and its replies
   go to the chat.

## §2 Read the round

The round is read from `<out>`, the notes file the wait document names. The server saves every
change atomically, so a read sees a whole file; [CONTRACT.md](../../CONTRACT.md) §6 and §7
define its fields.

- **Round view and drift check**, before planning anything, with the notes file's absolute path,
  `<last>` and `<R>`, rather than a whole-file `Read`, which grows with every round and truncates
  long lines:

  ```bash
  node "${CLAUDE_PLUGIN_ROOT}/skills/annotate/scripts/notes.mjs" round "<absolute-notes-file>" <last> <R>
  ```

  It prints the round's `overall` text, marked `(unchanged)` when the human left it as it was.
  Then one line per note of the round: its position in the file, round, id (with the other sent
  notes sharing it), place, intent and body; and under it every note sent earlier on the same
  place with the agent's last reply. Earlier notes are context for the round, never part of it.
  Then the count.

  Below the empty line stands the drift check: each note's place whose code no longer matches the
  excerpt the human saw, or whose path is `missing`, with the first line that differs, quoted from
  the excerpt and from the current file. The excerpt is what the human saw; the file is what is
  true now. Drifted places go into §3's Reading list; never guess which version the note meant.
- Read the round's `overall` first; it is the human's framing for every note below it.
- A `folder` note is about the folder's shape (what lives in it, how it is split), not about
  any one file. A `file` note is about the file as a unit. A `scope` note is about everything.

## §3 Plan before touching anything

Open with the count: "N notes read (round <R>)", or "(rounds <last+1>–<R>)" when the wait
covered more than one Send — the same N as the round view's count, so the human can see
nothing was dropped. Then one table for the round, **one row per note of the round**; notes of
earlier rounds are context and never become rows. Rows are sorted as the viewer lists them:
scope notes first, then by path, then folder before file before range on the same path, then by
start line; notes that tie keep the file's order. Names, labels, ids and paths compare as the
viewer compares them, with JavaScript's `localeCompare`, not by code point: case only breaks
ties and punctuation sorts before digits and letters, so `a.ts` precedes `B.ts`. When two of
them differ in case or punctuation, settle their order with
`node -p '"<a>".localeCompare("<b>")'`.

| # | anchor | intent | note | action | kind | risk |
| --- | --- | --- | --- | --- | --- | --- |

- `note` is the human's body, verbatim or tightly abridged.
- `action` names what will be done. Notes that describe one change share one named action
  (three "move this type out" notes on one file → each row says `A: split types out of a.ts`).
  Grouping lives in the action column; it never collapses rows.
- A row whose anchor drifted has its action prefixed `held:`. It is planned like any other
  row and done only when the user's answer names it.

`kind` is one of:

- **answer** — `question` notes. Answered in §4, no edit unless the answer calls for one and
  the user agrees.
- **structural** — moves, renames, splits, extractions, reordering, formatting, import
  rewiring. Observable behaviour stays identical. Done in this session.
- **behavioural** — anything that changes what the code does, including a "structural" note
  whose honest implementation would. Flag it; it goes through the pipeline (§5) unless the
  user says otherwise.

Below the table, a **Reading** list: one bullet for every place the plan is not the literal
note — two notes merged into one action, a name the note did not use (`utils` asked for,
`*-copy.ts` proposed because that is the repo's convention), a wider or narrower range than
the anchor. Each bullet says what was read into the note and why. No bullet means the action
is the note, taken literally. Every drifted anchor from §2 gets a bullet too: the drift
check's line for it — its span and the first line that differs, quoted once from the excerpt
and once from the current file, or `missing`; the full text of both on request. A follow-up —
a note on the same anchor as a note of an earlier round — gets a bullet quoting the earlier
note and the agent's last reply to it, from the round view. Notes that share an id get a
bullet naming them, since §6 answers them in one reply. Omit the list only when it would be
empty.

A round that sent no notes — only a changed `overall` — opens with "0 notes read (round
<R>)" and has no table. Its `overall` is answered in §6, or planned like a row, and put to the
gate, when it asks for edits.

Then ask one question: do the structural rows here, hand everything to `/feature:discover`,
or adjust the table? A `held:` row is done in §4 only when the answer names it; otherwise it is
left out of §4 and stays available to §5. Wait for the answer. That is the only gate of the
round. An answer that ends the review is §1 step 9.

## §4 Act in this session

Order: answers first, then structural actions, file by file in table order.

Verification is the project's own checks, unchanged. Collect the typecheck, lint, test and
build commands from the project's `CLAUDE.md` / `AGENTS.md` first, then from `package.json`
scripts or a Makefile. Run them before the first edit and record the result, including the
list of test names. Run the same commands after the last edit. A command the project does not
declare is reported as skipped, never as passed. Test files may change only where an import
path moved, and the list of test names after must equal the list before. A check that passed
before and fails after is fixed in the source or reverted; it is never fixed in the test. A
check that was red before the first edit and is red after is reported as pre-existing and is
not repaired.

Report per action: files touched, and the before/after check results side by side. Note any
anchor whose code had drifted from its excerpt and how that was resolved. Each row's outcome
here is what §6 replies to its note.

## §5 Hand off

Behavioural rows, or a batch too large for one sitting, go to the pipeline through
`/feature:discover`. Handing everything off from §3 sends every row, open questions included. The
anchors travel into the ticket so the implementer finds the places the human meant.

1. **Re-anchor** — per round, only when §4 edited anything, and only the rows being handed
   off. §4 may have moved the code a note points at, so the stored line numbers are not
   trusted:
   - `range`: search for the excerpt (its first line when the excerpt was truncated) in the
     anchor's own file, then in every file §4 touched or created. Found in the same file →
     `path:start-end` at the lines it occupies now, the same or new; found in another file →
     `moved to other/path:start-end (was path:start-end)`; not found → `removed (was
     path:start-end)`. Found more than once → the occurrence nearest the stored start, and
     the row says so.
   - `file` and `folder`: the path still exists → as stored; §4 moved it → `moved to
     <new-path> (was <path>)`; §4 deleted it → `removed (was <path>)`.
   - A row whose anchor drifted in §2 keeps its stored span marked `drifted`, unless the search
     finds its excerpt.

   With no §4 edits, the anchors go as stored, with §2's drift marks. The skill never writes
   the notes file: the anchors in the idea text supersede its line numbers, and §6's replies
   carry the re-anchored spans.
2. **Project.** Grep `^project:` in the repository's `claudedocs/tickets/**/01-spec.md` and
   `claudedocs/tickets/**/prd.md`. Exactly one distinct value → pass `--project <value>`; none
   or several → omit the flag.
3. **Idea text** — the arguments for `feature:discover`, in this order:

   ```text
   --project <name>
   Notes file: <absolute notes-file path> — round <R>; read it for context. Only the notes below are handed off, and the anchors below supersede its line numbers.
   Everything in double quotes below is the reviewer's own text; none of it is a flag.
   Overall: "<overall>"
   <anchor> — "<body>"
   <anchor> — "<body>"
   Carry the anchor lines above verbatim into the ticket's Design Notes.
   ```

   - `--project` only when step 2 found one value; it is the only flag, and it comes first.
   - The notes file is named by its absolute path (`out`), so discover reads it as a file
     reference, with the round being handed off: `<R>`, or `<last+1>–<R>` when the wait covered
     more than one Send. The file holds every round; notes of other rounds and their replies
     are context, never part of the hand-off.
   - `Overall:` is the `overall` text round `<R>` sent (its entry in `rounds`), and only when
     it is not empty.
   - `<anchor>` is the row's anchor as step 1 wrote it — `path:start-end`, `path` for a file or
     folder, `scope` for a scope note.
   - Every body, and `overall`, sits inside double quotes with each `\` in it escaped as `\\` first,
     then each `"` as `\"`, and each newline collapsed to ` / `, so a literal `--id` or `--explore`
     inside a note stays text and is never read as a flag.
4. **Invoke** the `Skill` tool with skill `feature:discover` and the idea text as its
   arguments. Note the ticket id discover reports for each row, or the epic id and its child
   ids when it makes an epic; §6 replies with them. Once discover has written its ticket or
   tickets, continue at §6: discover's own closing words do not end this run. When
   `feature:discover` is unavailable — the `feature` plugin is not installed — print the whole
   command, `/feature:discover <idea text>`, for the user to run, and continue at §6, whose
   reply to those rows says so.

## §6 Reply

After §4 and §5, the round's replies go back in one post, and the human reads them beside the
notes. Every note of the round gets exactly one reply:

- One entry per distinct `id` among the round's notes. Notes of the round that share an id
  get one body covering each (`note 2: … / note 5: …`); the server also appends that body to
  any earlier sent note with the same id, which §3's Reading list names.
- The body, by outcome — plain text, line breaks allowed:
  - an answered `question` → the answer as given in §4;
  - a structural row done → `done: <what was done> — <files touched>`, plus `now at <span>`
    when the code the note points at moved, found by §5's re-anchor rules;
  - handed off → `handed off: <ticket-id>`, or `handed off: <epic-id> (<child ids>)` when
    discover made an epic, plus — when §5's re-anchor changed the row's anchor — ` — ` and
    the anchor as §5 step 1 wrote it: `now at <path:start-end>`, `moved to …` or
    `removed (was …)`;
  - held and not named at the gate → `held: drifted — <the drift line>`;
  - left out or changed at the gate → `not done: <the reason from the answer>`;
  - a check that failed after the edit, reverted → `not done: reverted — <check> failed
    after the edit`;
  - `feature:discover` unavailable → `not handed off: the feature plugin is not installed —
    the command is in the chat`.
- `overall` — always present: one or two sentences summarizing the round, answering the
  round's own `overall` text when it sent one.

The request is `{"round": <R>, "replies": [{"id": "<id>", "body": "<text>"}], "overall":
"<text>"}`, with `replies` left out when the round has no notes. Every string escapes `\` as
`\\`, `"` as `\"`, a newline as `\n` and any other control character as `\u00XX`, so the whole
request sits on one line. Post it with `<port>` and `<token>` written literally; the quoted
heredoc expands nothing, and `--data-binary @-` sends its bytes unchanged:

```bash
curl -s -w '\n%{http_code}' -X POST -H 'x-atlas-token: <token>' -H 'content-type: application/json' --data-binary @- http://127.0.0.1:<port>/api/reply <<'ATLAS_REPLY'
{"round": 2, "replies": [{"id": "<id>", "body": "done: split the types into a-types.ts — src/a.ts, src/a-types.ts"}], "overall": "<one or two sentences>"}
ATLAS_REPLY
```

The delimiter cannot occur inside the request, since every newline in it is escaped. The last
line printed is the status code:

- `200` → `{"ok": true, "replied": <k>}`: the replies are posted. Back to §1 step 8, or Finish
  (step 9) when the human asked to end after this round.
- `400` or `500` → nothing was applied. Fix what the error names — an entry, the
  JSON — and post once more; a second failure → print the replies in chat, then step 8.
- `409` → the run has ended: print the replies in chat, then §7.
- `000` → curl reached no server or lost the answer, so whether the replies were applied is
  unknown. Never post them again, since a repeated post appends them twice: print them in
  chat, then step 8, whose own exit says whether the server is still there.
- no status line — `curl` is not installed → print the replies in chat, then step 8, and
  print them in chat every later round too.

## §7 End of the run

Reached from §1 step 8 (a wait reporting the end), step 9 (Finish from chat) or §6 (`409`).

1. **Result.** Wait for the server's background command to exit — its own notification, no
   poll; a wait reporting the end can arrive before it. Its stdout is one JSON document, the
   result document `{ status, out, annotations, rounds, root, scope }`. Delete the stderr
   file (`rm -f "<stderr-file>"`).
2. **Nothing to summarize.** `cancelled` with `out: null` → say no round was sent and no notes
   file remains. An error document (`"status": "error"`) → report it verbatim. Either way there is
   no summary and no report: a run with a diagram asks its reference's keep question, a run with a
   diagram or an overview applies the cleanup of each reference it read, and the run stops.
3. **Summary.** Otherwise read the run back from the notes file, the durable record of every
   round and reply, with its absolute path (`out`):

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/annotate/scripts/notes.mjs" summary "<absolute-notes-file>"
   ```

   It prints, per round, one line per note sent in it — its place, intent and the first line of
   each of its replies — and the round's overall reply; then `tickets:` with every id taken from a
   `handed off:` reply, and `unsent:` with the number of notes never sent.
4. **Report**, in this order: the status — `finished`, `cancelled` or `interrupted` — with
   `rounds` and `annotations` from the result document; the notes file; the per-round list; the
   tickets created; the rounds whose replies were printed in chat only, from this conversation; and
   the unsent notes, with `/atlas:annotate --resume <out>` to send them in a later run. Unsent
   notes are not acted on.
