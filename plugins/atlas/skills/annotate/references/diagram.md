# A run with a diagram

What a diagram adds to the sections of [SKILL.md](../SKILL.md), whose § numbers this file uses.
`<server>` and `<notes-tool>` are the two programs named there.

## Arguments

The viewer gets a Diagram tab, where the human edits the diagram and leaves notes on its boxes and
arrows ([CONTRACT.md](../../../CONTRACT.md) §15). `--diagram <value>` resolves against the working
directory, never the root:

- an existing regular file → that diagram is opened. Paths given alongside are the scope as
  usual; with none, the listing is the diagram's linked files, so the rule about the
  whole repository does not apply.
- an existing path that is not a regular file, or a missing path ending in `.json` → say
  `diagram file not found: <absolute path>` and stop.
- anything else is a topic: draw it before the viewer opens, as [below](#draw-it). A topic needs at
  least one path: with none, ask for a folder and wait.
- no value, or an empty one → say that `--diagram` takes a diagram file or a topic, and stop.

A drawn diagram is a throwaway, `<root>/claudedocs/atlas/<stamp>.diagram.json` beside the notes
file; at the end the human is asked whether to keep a copy. With `--overview` too, the overview is
built first and the drawing follows, all three files under one stamp. On `--resume`, the diagram the
notes file records reopens with it; an existing-file `--diagram` reopens the notes against that file
instead, and a topic is ignored with one line saying so.

## Draw it

Only on a fresh run with a topic, at §1 step 4, after the overview when there is one. The main
conversation draws: no subagent.

1. **Stamp.** After an overview, the stamp it minted. Without one:

   ```bash
   for i in 1 2 3; do s=$(date -u +%Y-%m-%dT%H-%M-%S); if [ -e "<root>/claudedocs/atlas/$s.json" ] || [ -e "<root>/claudedocs/atlas/$s.diagram.json" ]; then sleep 1; else echo "$s"; break; fi; done
   ```

   No stamp printed → report that three stamps in a row were taken, delete the stderr file and
   stop. `<notes>` is
   `<root>/claudedocs/atlas/<stamp>.json` and `<diagram>` is
   `<root>/claudedocs/atlas/<stamp>.diagram.json`, both written literally from here on.
2. **Read the code** in scope with `Read`, `Glob` and `Grep` — enough to name the units the topic
   is about, what each one does, and what calls, starts, reads or writes what.
3. **Draw** the document by [CONTRACT.md](../../../CONTRACT.md) §15 and these rules:
   - one box per unit a reader would name, not one per file, with the kind that fits it —
     `module`, `process`, `agent`, `actor`, `store`, `concept`, `queue` or `external`: `queue`
     for a queue or topic work passes through, `external` for a system outside the repository,
     and a deployable stays `process`. Past about fifteen units, fold the small ones into the
     box that owns them and say in one line what was folded.
   - `files`: the root-relative files the box stands for, `/`-separated, with no leading `/`
     and no `.` or `..` segment; a `concept`, `actor` or `external` box may have none, and a
     `queue` box lists the files that declare or use the queue.
   - groups for the area's natural parts — a package, a layer — each box in at most one.
   - arrows for the relations that matter, each with a short `label`, the verb (`calls`,
     `reads`, `starts`), and a `why` sentence saying what crosses it and why.
   - one walkthrough when the topic names a flow — one step per hop, each naming the arrows it
     follows and saying what happens — and none otherwise.
   - no `x` or `y`: the layout places every box.
   - ids: lowercase words joined by `-`, unique within their collection.
   - canonical form, as §15's example shows: the top-level keys in the order `groups`, `boxes`,
     `arrows`, `walkthroughs`, each group, box and arrow one compact JSON line with its keys in
     the order of its table, each walkthrough a block with one compact line per step.
4. **Write** the document to `<diagram>` with `Write`, which creates `claudedocs/atlas/` when
   it does not exist yet.
5. **Check** it, the linked files first — `--check` checks the form of a box's `files`, not
   that the files exist:

   ```bash
   <notes-tool> links "<diagram>" "<root>"
   ```

   Each line it prints names a box and a link with no regular file under `<root>`: fix the
   box's `files` and `Write` the file again, then run it again. Then the format:

   ```bash
   <server> diagram --check --root "<root>" "<diagram>"
   ```

   Exit 0 with `"canonical": true` → relay its `groups`, `boxes`, `arrows` and `walkthroughs`
   counts in one line, and go on. Exit 0 with `"canonical": false` → rewrite the file in
   canonical form. Exit 1 → its error document names the first violation; fix it, and rerun the
   linked-files check when a box's `files` changed. At most five `--check` runs: the fifth
   still failing → report its last violation, `rm -f "<diagram>"`, delete the stderr file, apply
   the overview's cleanup and stop.

## Keep the starting file

On every run with a diagram, before the server starts. The skill keeps the round's starting file of
its own: the notes file's `baseline` moves to the sent document at Send, and a revert in §4 needs
the file the human started the round from. `mktemp -d "${TMPDIR:-/tmp}/atlas-diagram.XXXXXX"` →
`<snap>`; print its path once and write that literal path into every later command. `mktemp` fails →
report its error, delete the stderr file, apply the overview's cleanup and the cleanup below, and
stop. Then, before the server starts, write `<snap>/start.diagram.json` — on a fresh run with `""`
for the notes file and `<diagram>` for the diagram; on a resume with the resumed notes file and the
existing-file `--diagram` given with it, as an absolute path, or `""`:

```bash
<notes-tool> snapshot "<snap>" "<notes-file or empty>" "<diagram or empty>"
```

It takes the round's starting file as the server does ([CONTRACT.md](../../../CONTRACT.md) §5): the
notes file's `baseline` when the run reopens the diagram the notes record, else the file as
read. On a resume, `<diagram>` is the path it prints, written literally from here on. Every
later command carries `<diagram>` inside double quotes, where the shell still expands `$`
and backticks, and a resumed path comes from the notes file, not from the human: a path
holding `$`, a backtick, `"`, `\` or a control character prints `diagram path not usable in a
command: <path>` and exits 2 → report that line, `rm -rf "<snap>"`, delete the stderr file
and stop, naming `--resume <notes-file> --diagram <file>` as the way to reopen the notes
against a file at a plain path. It fails otherwise — the file missing or unreadable → start the
server without a snapshot: it refuses the same file, and §1 step 7 reports why.

## Start and announce (§1 steps 2, 4, 6 and 7)

- **Resume.** The diagram the notes file records reopens by itself; an existing-file `--diagram`
  given with `--resume` is passed on, and the notes reopen against it. With `last round out` at the
  end of the `resume` line, an earlier run sent that round and never replied, so the server keeps
  the diagram read-only until it is answered. `<last>` is then the printed round minus one, and the
  first wait returns that round at once. Its starting file is no longer recoverable — the recorded
  `baseline` is the document it sent. The count of notes without a reply leaves that round's notes
  out, and the announcement adds that the out round is answered first, in this run.
- **Start.** Add `--diagram "<diagram>"`, the absolute path of the opened or drawn file, and
  `--out "<notes>"` when a stamp was minted. On a resume, `--diagram` only for the existing file
  given with it.
- **Announce** that the viewer has a Diagram tab: an edit saves to the diagram file as it is made,
  the diagram is read-only from a Send until that round's reply, and N leaves a note on the selected
  box or arrow. A diagram outside `<root>` adds one line: its file links resolve under `<root>`.
- **Refused**, `diagram <file>: …` → the diagram named, or the one the notes file records, was
  refused; name the file. On a resume, `--resume <notes-file> --diagram <file>` reopens the notes
  against another diagram file. Every early stop also applies the cleanup below.

## Read (§2)

A `box` note is about that box — what it stands for, its kind, its files — and an `arrow` note about
the relation that arrow draws; each names its element by `id`, with the `label` it had when the note
was written. They point at no code, so they never drift.

The round view adds `changes (round <r>): <m>` and one numbered line per structural edit the human
made since the round before: `remove-box`, `add-box`, `rename-box`, `change-kind`, `move-box`,
`remove-arrow`, `add-arrow`, `relabel-arrow`. An arrow whose ends the human changed is one
`rewire-arrow` line, the starting ends on the left. The server locks the diagram from a Send to its
reply, so in a wait that covered more than one Send only the first round can carry changes.

## Plan (§3)

Open with "N notes and M changes read", M the round view's change count; "0 notes and M changes
read (round <R>)" when the round sent no note. Box notes and then arrow notes stand after the scope
notes, and after candidate notes, each by label and then by id, before the notes on paths.

After every note row comes **one row per structural change** of the round, in the round view's
order, numbered on from the notes: anchor `box <label>` or `arrow <label>`, intent `edit`, the
op as the round view printed it in the note column, and kind `change`. A `rewire-arrow` is one
row, kept or reverted as a whole: reverting one half of it alone would leave two arrows with
one id, or none. A round that resumed with its last round out (§1 step 2) offers no `revert`
for its `remove-box` and `remove-arrow` rows: their action is `keep`, and a Reading bullet says
the starting file was not recoverable. A `rewire-arrow` row still offers one, since the row
itself holds the ends to return to.

The two kinds a diagram adds:

- **redraw** — a `change` note on a `box` or `arrow` anchor: a correction to the diagram — a
  box that stands for something else, a missing relation, a wrong kind — done in §4 by
  rewriting the diagram file; action `redraw: <what changes in the diagram>`. A `question`
  note on one is an **answer**. One whose honest reading asks for a change to the code is
  **structural** or **behavioural**, with a Reading bullet.
- **change** — a structural change the human made to the diagram. Action `keep` — the file
  stays as the human left it — by default; `revert` only when the change contradicts the code,
  with a Reading bullet giving the evidence (the file and lines that show it); `redraw:
  <action>` when a redraw row's action replaces it.

A note and a change row on the same box or arrow get a Reading bullet tying them, saying how the one
action covers both.

§3's question also asks keep, revert or redraw for each change row, defaulting to its planned
action, and names any removal a resumed round cannot revert. Handing everything to
`/feature:discover` hands off no `redraw` or `change` row: they are the round's edits to the diagram,
which only this round's reply can bring back to the server, so each still takes its planned action.

## Change the diagram (§4)

Order: answers, then the diagram rows — reverts, then redraws — then structural actions. A change
row whose action is `keep` needs nothing: the file stays as the human left it.

Every edit to the diagram file is made here, before §6's post: the reply that
closes the round is the one time the server reads the file again ([CONTRACT.md](../../../CONTRACT.md)
§8), so an edit made after it is never adopted. Before the first one, `cp "<diagram>"
"<snap>/round.diagram.json"` — the file as the human sent it.

- **Revert** from `<snap>/start.diagram.json`, the round's starting file, with `Edit` on
  `<diagram>`. A `remove-box` or `remove-arrow` copies the entry back verbatim, with the
  arrow's references in the snapshot's walkthrough steps where those steps remain; a box whose
  group is gone returns in no group, and an arrow whose end box is gone cannot return — the
  reply says either. An `add-box` removes the box, its arrows and their step references, and an
  `add-arrow` the arrow and its step references; a `rename-box`, `change-kind`, `move-box` or
  `relabel-arrow` sets the field back to `was`. A `rewire-arrow` sets the arrow's `from`, `to`
  and `label` back to the row's left side, in place, keeping its `why` and every step that
  names it; when a box on that side is not in the diagram after the round's other reverts, the
  arrow stays re-wired and the reply says so.
- **Redraw** with `Edit` on `<diagram>`, or a `Write` of the whole file when the redraw is wide, by
  the rules of [Draw it](#draw-it) step 3, leaving every kept change as it is. A redraw that removes
  a box or an arrow carrying a sent note leaves the note on a removed element — the viewer shows it
  as `on removed box ‹label›` — and that note's reply says so.
- After the last diagram edit, both checks of [Draw it](#draw-it) step 5, until
  exit 0 with `"canonical": true`, at most five `--check` runs. The fifth still failing →
  `cp "<snap>/round.diagram.json" "<diagram>"`, and every diagram row of the round replies
  `not done: the redraw did not pass --check — <its last violation>`.

A round whose actions touch only the diagram file runs none of the project's checks: its
check is `diagram --check`, reported as such. A round with code rows runs them as §4 says; its
diagram edits are left out of the rule on test files.

## Hand off (§5)

Run this with one `box:<id>` or `arrow:<id>` per box or arrow row being handed off, after §4:

```bash
<notes-tool> elements "<diagram>" box:<id> arrow:<id> ...
```

It prints one line per element: a box's label, kind and files, or an arrow's label, ends and `why`.
An id the diagram no longer holds prints `<kind> <id> — not in the diagram`.

- The row's anchor in the idea text is `box "<label>" (<id>)` or `arrow "<label>" (<id>)`, its label
  quoted and escaped as bodies are, or `removed (was box "<label>")` when the element is gone. The
  printed line follows it, verbatim, so the ticket carries what the element stood for.
- `Diagram file: <absolute diagram path>` stands after the `Notes file:` line.

## Reply (§6)

- a redraw row done → `redrawn: <what changed in the diagram>`, plus — when it removed the
  element the note sits on — that the note now sits on a removed box or arrow.
- a change row has no note to reply beside, so `overall` gives their outcomes: `kept <n> changes`,
  then each other one — `reverted <op> "<label>" — <the evidence>`, `redrew: <what>`, or
  `not done: <reason>`.

The answer to the post:

- `200` → the reply closed the round, and the file as it stands is the next round's starting file:
  `cp "<diagram>" "<snap>/start.diagram.json"`.
- `400` whose error starts `diagram ` → the server refused the rewritten diagram file and
  applied nothing. Fix the file, run both checks again, and post once more. A second such
  failure → `cp "<snap>/round.diagram.json" "<diagram>"`, the file as the human sent it, which
  the server checked when it was saved; post the replies once more with each redraw and revert
  reply turned into `not done: the diagram was refused — <reason>` and an `overall` saying the
  diagram was left as sent; print the intended redraw in chat.
- `409` → a diagram edit made for the round stays in the file; say so.

## End (§7)

The report names the diagram file, and the summary gives each round's `changes: <m>`.

Last, also when no round was sent or the result was an error document, ask once whether to **keep
the diagram** — only for a throwaway:
one drawn here, or on a resume a `<diagram>` that is the notes path with `.json` replaced by
`.diagram.json`. A diagram opened from another file is already where the human keeps it. Kept, a copy
goes to `<root>/docs/diagrams/<slug>.diagram.json`, `<slug>` the topic in lowercase words joined by
`-` (on a resume, a name the human gives), or to a path the human names, relative to `<root>`.
`test -e "<target>"` succeeds → ask before overwriting it. Then:

```bash
mkdir -p "<target-parent>" && cp "<diagram>" "<target>"
```

It is a copy: the throwaway stays where the notes file records it, so `--resume` still reopens it.
The skill never commits it — name the copy and print `git -C "<root>" add "<target>"` as the human's
next step. Then, kept or not, the cleanup below.

## Cleanup

Wherever the run ends — §1 step 7, a drawing that failed its checks, or §7 after the question above —
`rm -rf "<snap>"` when one was made. A drawn diagram belongs to the notes file beside it: when
`test -f "<notes-file>"` fails and `<diagram>` is the notes path with its trailing `.json` replaced
by `.diagram.json`, `rm -f "<diagram>"` and say the diagram went with the notes file. A diagram the
human named, and a kept copy, is never deleted.
