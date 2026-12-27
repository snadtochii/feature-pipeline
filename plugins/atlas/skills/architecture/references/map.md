# The module map

How a Show run, and a Fit run at rung 2, draw the current structure as
`<dir>/module-map.diagram.json`. `<root>`, `<dir>` and `<maps>` are bound in
[SKILL.md](../SKILL.md).

---

## §1 What goes in

1. **Modules.** Read each module's files as far as needed — its entry files, its exports, what
   its largest files do — to give it:
   - a short label, the name a reader would use;
   - one sentence of responsibility;
   - what it hides, in the terms of [vocabulary.md](../../../references/vocabulary.md) §2.

   A module that cannot be described in one sentence is a finding: say what its two or more
   responsibilities are. A module whose interface hides nothing is a finding too. Compare each
   with the intent list. Responsibility and what is hidden go in the write-up and the terminal;
   the box label stays the short name.
2. **Code no graph covers** — the whole scope, or the part `start` listed as not read. Read it
   enough to name its units, give each the same three things, and find what calls, imports,
   starts, reads or writes what.
3. **More than twenty modules** → merge modules that share a parent folder into one box, never
   splitting a module and never mixing depths, until twenty boxes or fewer remain. Note in one
   line what was folded into what.
4. **One module** → the code is flat at this scope. Draw the one box, say the structure is
   flat, and give its files' roles in the write-up instead.
5. **What imports cannot show** ([extraction.md](../../../references/extraction.md) §1): a call
   through a registry or a table of handlers, an event, a spawned command, a file one module
   writes and another reads. Each is a relation, with one to five lines read in this run, the
   most direct first, or a belief with none.
6. **Intent against code.** A statement the code contradicts — a layer that imports the one
   above it, a module documented as independent that another imports — is a finding naming both
   sources.

## §2 The fold file

`Write` the whole map at once as `<dir>/fold.json`:

```json
{
  "groups": [{"id": "core", "label": "Core"}],
  "boxes": [
    {"id": "parser", "label": "Parser", "kind": "module", "group": "core", "modules": ["src/parser"]},
    {"id": "cli", "label": "Command line", "kind": "process", "modules": ["src/cli", "."]},
    {"id": "report", "label": "Weekly report", "kind": "process", "files": ["jobs/report.py"]}
  ],
  "arrows": [
    {"from": "cli", "to": "parser", "label": "calls", "why": "The command line hands each input file to the parser."}
  ],
  "relations": [
    {"from": "cli", "to": "report", "label": "starts", "why": "The report is a program of its own.", "evidence": [{"file": "src/cli/run.js", "line": 12}]}
  ],
  "walkthroughs": [
    {"name": "Formatting one file", "steps": [{"arrows": ["cli-to-parser"], "text": "The command line passes the file's text to the parser."}]}
  ]
}
```

- `boxes`: one per box, in the order the map lists them, with an id, label, kind and optional
  group by [views.md](../../../references/views.md) §4, and `modules`, the graph module ids it
  stands for. Every graph module is in exactly one box. Box ids are chosen here, never derived
  from a path. Twenty boxes at most. A box for code the graph does not scan lists its
  root-relative files in `files` instead; a file the graph lists belongs to its module, never to
  `files`.
- `arrows`: the text of the arrow between two boxes the graph joins — `label`, the verb, and
  `why`, what crosses it and why. Every such pair is drawn, with or without text, and carries the
  graph's own sites and count.
- `relations`: §1's step 5, and every arrow of code no graph covers. One with `evidence` is drawn
  `asserted`, one without `inferred`. Its id is `<from>-to-<to>`; where an arrow has that id
  already, give the relation an `id` of its own.
- `walkthroughs`: the scenarios of a Show run ([show.md](show.md) §1); left out on a Fit run.
- With no graph at all, no box has `modules`, there are no `arrows`, and the result says that you
  read the structure and no import graph was computed.

## §3 Draw and check

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/architecture/scripts/maps.mjs" map "<dir>" [--facts]
```

It draws the map from the graph and the fold file and checks it: the format, that every linked
file exists, and that every cited line does. It checks `<dir>/context.diagram.json` too when that
exists, and puts both in canonical form. `--facts`, on a Show run, also prints the facts table and
writes it to `<dir>/facts.md`. No diagram is shown before it passes
([views.md](../../../references/views.md) §3).

- **`passes the check`** → relay the counts in one line.
- **`unfinished:`** → add the text it asks for in the fold file and run it again. Every arrow
  between two boxes of one cycle names the cycle in its `why` by every member's label ("part of
  the cycle Parser, Lexer, Syntax tree"). Run it until nothing is unfinished; the facts table and
  the summary list a finished `cycle` all the same.
- **It fails** → each line names a problem, in the fold file or the context diagram, and the
  diagram was not written: fix it with `Edit` and run again. Two are not yours to fix:
  - `too large:` — every box lists its files, so folding moves files between boxes but never
    lowers their total, and the scope fixes the size. Report the line, say the module map is not
    drawn, and name narrower paths to run the skill on — the largest graph modules. A Show run
    then stops.
  - `graph <file>:` — the graph file is refused. Report it verbatim, say the module map is not
    drawn, and stop.

  A fifth failure in a row → that diagram is deleted with `rm -f` and the result says that the
  view is not shown, with the last violation. The rest of the run goes on; without a module map
  no viewer starts.

The fold file is the only way to change the map. An answer that renames a box, moves a module or
adds an arrow is an `Edit` there, or in the context diagram, and one more run. Never edit the
drawn map, and never its evidence.
