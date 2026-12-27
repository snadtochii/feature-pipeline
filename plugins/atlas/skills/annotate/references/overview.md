# A run with an overview

What an overview adds to the sections of [SKILL.md](../SKILL.md), whose § numbers this file uses.
`<server>` and `<notes-tool>` are the two programs named there.

## Arguments

- `--overview` needs at least one path: with none, ask for a folder and wait.
- On `--resume` it is ignored with one line saying so: a resume reopens the overview its notes
  were written against, `<sibling>`, when that file exists. When it does not, the line says the
  notes file has no overview beside it, and the run goes on without one.

## Build it

Only on a fresh run with `--overview`, at §1 step 4, before the server starts. The
overview file is written by the server's `assemble` and nothing else: the skill never writes
overview JSON itself, and never edits the file `assemble` wrote. Generation runs a deep
exploration, so it takes minutes; say so once before step 1.

1. **Temp directory.** `mktemp -d "${TMPDIR:-/tmp}/atlas-overview.XXXXXX"` → `<tmp>`. Print its
   path once and write that literal path into every later command. `mktemp` fails → report its
   error, delete the stderr file and stop.
2. **Measure** the scope, one `--scope` per path given:

   ```bash
   <server> measure --root "<root>" --scope "<path>" ... --out "<tmp>/measurements.json" --hotspots "<tmp>/hotspots.tsv"
   ```

   A non-zero exit → report its error document verbatim, `rm -rf "<tmp>"`, delete the stderr
   file and stop. Exit 0 prints the measure document; a `files` count above 200 → name the
   count and ask whether to go on or narrow the scope. Narrow → `rm -rf "<tmp>"`, delete the
   stderr file, and start again at §1 step 1 with the paths the human gives.
3. **Brief inputs.** The measured paths, one per line, root-relative:

   ```bash
   node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).files.map((f) => f.path).join("\n")' "<tmp>/measurements.json"
   ```

   and the hotspot table, a `Read` of `<tmp>/hotspots.tsv`: its header line, then one row per
   measured text file.
4. **Vocabulary and records.** Invoke the `Skill` tool with `mattpocock-skills:codebase-design`;
   the text it returns is the vocabulary the explorer's brief inlines. The call failing, or the
   skill not installed → the brief carries the line `design vocabulary unavailable — use your
   inline vocabulary` instead. `Glob` `<root>/CONTEXT.md` and `<root>/docs/adr/*`.
5. **Describe and explore**, in **one message with two `Agent` calls**, both in the foreground,
   so they run concurrently; collect both results before going on. Each brief inlines its inputs
   as data, never as a link:
   - `atlas:file-roles` — `<root>` as the repository root, absolute, and the measured paths of
     step 3, with the instruction to describe exactly those files.
   - `deepen:explorer` — a fresh instance, its brief carrying:
     1. `<root>` as the repository root, absolute, and that the walk is read-only;
     2. the hotspot table of step 3 as rows, or `empty: no measured file holds text` when it has
        only its header;
     3. the vocabulary of step 4, or its unavailable line;
     4. the absolute path of `CONTEXT.md` and of every file under `docs/adr/`, or that each is
        absent;
     5. the measured paths of step 3, and the rule that every path in a block's `files` and
        `next_sites` is one of them — a cluster that needs a file outside them goes into the
        `notes:` line instead — with no other paths excluded;
     6. the pin, as a quoted block marked as data: `the scope: <the paths given>`, to explore and
        to answer on the `pin:` line;
     7. the category table, inlined: a block's `category` is exactly one of these four values,
        the one that dominates the cluster's seam, and any other value drops the block —

        | Value | The cluster's dependencies are |
        | --- | --- |
        | `in-process` | pure computation and in-memory state, no I/O — deepenable by merging and testing through the new interface |
        | `local-substitutable` | I/O with a local stand-in the suite can run (an in-memory database, an in-memory filesystem) |
        | `remote-owned` | the project's own services across a network boundary — a port at the seam, an in-memory adapter in tests |
        | `true-external` | a third-party service the project does not control — an injected port, a mock adapter in tests |

     8. that the return is the blocks, `pin:` and `notes:` lines of its Outputs section and
        nothing else: at most ten blocks, ranked — every `strong` before every
        `worth-exploring` before every `speculative` — each field once, in that section's
        order, `tier` one of those three values, `next_sites` one line per site, at least two,
        each path among the block's `files`, and no `id`.
6. **Keep the returns** as data, never in a command line:
   - roles: a non-empty return → `Write` it verbatim to `<tmp>/roles.json`. An error or an empty
     return → no roles file; say in one line why, and go on.
   - explorer: a non-empty return → `Write` it verbatim to `<tmp>/explorer.txt`; `assemble`
     drops what does not parse. The spawn refused because the agent type `deepen:explorer` is
     not found — the deepen plugin is not installed → `<reason>` is `candidates need the deepen
     plugin, which is not installed`. Any other error, or an empty return → `<reason>` is
     `the explorer failed: <the error in one line>`, with every `"`, `\`, `` ` `` and `$`
     removed from it.
7. **Notes stamp.** Mint the run's stamp and check that no file of the set — notes, overview
   and diagram — exists yet:

   ```bash
   for i in 1 2 3; do s=$(date -u +%Y-%m-%dT%H-%M-%S); if [ -e "<root>/claudedocs/atlas/$s.json" ] || [ -e "<root>/claudedocs/atlas/$s.overview.json" ] || [ -e "<root>/claudedocs/atlas/$s.diagram.json" ]; then sleep 1; else echo "$s"; break; fi; done
   ```

   `<notes>` is `<root>/claudedocs/atlas/<stamp>.json` and `<overview>` is
   `<root>/claudedocs/atlas/<stamp>.overview.json`, both written literally from here on, and
   when a diagram is drawn too, `<diagram>` is `<root>/claudedocs/atlas/<stamp>.diagram.json`. No
   stamp printed → report that three stamps in a row were taken, `rm -rf "<tmp>"`, delete the
   stderr file and stop.
8. **Assemble**, with `--roles` only when step 6 wrote the roles file, and `--explorer` or
   `--explorer-unavailable` by step 6's explorer outcome; the temp directory is removed in the
   same command, whatever the exit:

   ```bash
   <server> assemble --measurements "<tmp>/measurements.json" [--roles "<tmp>/roles.json"] [--explorer "<tmp>/explorer.txt" | --explorer-unavailable "<reason>"] --out "<overview>"; rc=$?; rm -rf "<tmp>"; (exit $rc)
   ```

   A non-zero exit → report its error document verbatim, delete the stderr file and stop;
   nothing was written. Exit 0 → relay the assemble document's `files`, `candidates`, `dropped`
   and `notices` counts in one line, and its stderr warning lines as printed.

## Start and announce (§1 steps 4, 6 and 7)

- A fresh run adds `--out "<notes>" --overview "<overview>"` to the start command. `<notes>` does
  not exist yet, so the run is fresh and its notes file is created there, beside the overview. A
  resume adds `--overview "<sibling>"`.
- The announcement adds that the viewer has an Overview tab, where a candidate takes a note like a
  file does.
- `overview <file>: …` on a resume → the overview beside the notes file was refused. Name the
  file, and say that moving it aside resumes the notes without an overview.

## Read and plan (§2, §3)

A `candidate` note is about the overview's deepening candidate of that name. It points at no code,
so it never drifts. Its row stands after the scope notes, by name, before the notes on paths.

Its kind:

- **candidate** — a `change` note on a `candidate` anchor; a `question` note on one is an
  **answer**. Its body is read as accepting the candidate or declining it. Accepted → action
  `offer: /feature:discover or /deepen:run --pin`; declined, or anything else → action
  `noted: <the reading>`. A reading that is not the literal note gets a Reading bullet. A
  candidate is never implemented in this session, whatever the note asks: an accepted one
  leaves through §5, as a ticket or as a deepen run.

When the table holds accepted candidate rows, §3's question also asks which route each takes: a
`/feature:discover` ticket or a `/deepen:run --pin` run. Handing everything to `/feature:discover`
sends them as tickets. A declined candidate, and an accepted one the overview no longer holds, is
never handed off. An accepted candidate whose route the answer does not name is handed nowhere,
and an answer that asks to implement a candidate here names no route for it. §4 never acts on a
candidate row.

## Hand off (§5)

Run this with the names of the accepted candidate rows:

```bash
<notes-tool> candidates "<overview-file>" <name> ...
```

It prints two lines per name: `candidate <name> — files: …`, with the candidate's files, next
change and next-change sites, and the `/deepen:run --pin …` command. A name the overview does not
hold prints `candidate <name> — not in the overview` alone, and that row's reply says so.

- **Discover route**: the row's anchor in the idea text is `candidate <name>`, as stored. The
  printed `candidate <name> — files: …` line follows it, verbatim, so the ticket carries the
  candidate itself and does not depend on the overview file surviving.
- **Deepen route**: print the `/deepen:run --pin …` line for the human to run from deepen's loop
  clone. The skill never runs it: `/deepen:run` takes no model invocation. The hint is explorer
  text the human reads before running it. With no discover rows this round, only this script of §5
  runs.

## Reply (§6)

- an accepted candidate on the deepen route → `offered: /deepen:run --pin <name> — the
  command is in the chat`; on the discover route, `handed off: <ticket-id>` as above;
- an accepted candidate with no route named at the gate → `not handed off: no route chosen
  at the gate — a candidate is handed off as a ticket or a deepen run, never implemented
  here`;
- an accepted candidate the overview no longer holds → `not handed off: <name> is not in
  the overview`;
- a declined candidate → `noted: <the reading>`, one line acknowledging it.

## End (§7)

- The summary adds `deepen offers:` with every candidate name taken from an
  `offered: /deepen:run --pin` reply. The report names the overview file beside the notes file, and
  the deepen runs offered, whose commands are in the chat.
- Then the cleanup below.

## Cleanup

An overview file belongs to the notes file beside it. Wherever the run ends — §1 step 7, a diagram
that could not be drawn, or §7 — check `test -f "<notes-file>"`, the `<notes>` path on a fresh run
and the resumed file on a resume. When it no longer exists, `rm -f "<overview-file>"` and say the
overview went with it. A notes file that still exists keeps its overview.
