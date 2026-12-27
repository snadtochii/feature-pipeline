# Show

What the architecture skill does with no flag: show the current structure as checked views, a
write-up and a text summary. It follows [SKILL.md](../SKILL.md) §2. `<root>`, `<dir>` and
`<maps>` are bound there.

---

## §1 The views

Read the code for all of them first, then write the context and the fold file in one message and
draw them with one run of [map.md](map.md) §3, `--facts` included. The views, in this order:

1. **Context.** The application, who uses it and the external systems it touches. Drawn only
   when the users and external systems together number more than one; otherwise a few lines
   of prose in the write-up. Drawn → `Write` `<dir>/context.diagram.json` by
   [views.md](../../../references/views.md) §4: one `process` box for the application, its
   `files` its entry files; one `actor` box per kind of user and one `external` box per external
   system, each with no `files`. An arrow to an external system is `asserted` with the import or
   call site that reaches it, found with `Grep` in the code. An arrow from a user is `inferred`
   unless an entry point gives a line to cite.
2. **Module map** — [map.md](map.md).
3. **Facts table** — the table `map --facts` prints: files, lines, churn, fan-in, fan-out and
   cycles over the drawn arrows. Files it names as `not measured` go in the "could not establish"
   list. Churn is `-` outside git. A table it could not make → the write-up's Facts section says
   so, and the run goes on.
4. **Scenarios.** Two to four flows that matter, as the fold file's `walkthroughs`. Each step
   names the arrows of the map it follows. A hop with no arrow gets a relation, or is told in the
   step's text with an empty `arrows` — never a step naming an id the map does not hold. A small
   tool with fewer than two flows worth showing gets what it has, and the write-up says so: the
   budget is a ceiling.
5. **Crosscutting.** What recurs across modules — error handling, persistence, configuration,
   authentication, logging — as found, each in a few lines of prose with the files that show
   it. Nothing found for one of them → leave it out.
6. **Decisions found.** Each decision visible in the intent documents or the code — a chosen
   library, a dependency direction, a storage format, a process split — with its source path,
   and its reason where a document gives one, else "reason unknown".

## §2 Questions

The draft is complete once the map is drawn. Put at most three questions about the
assumptions it exposed, by [questions.md](../../../references/questions.md): a few lines summing
up the draft — the boxes, the main arrows, the cycles, what was folded — then each question
with its recommended answer and one line on what the answer changes. Then stop and wait for
the reply.

- A reply → apply each answer, redoing what it changes — a re-fold, a box renamed, an arrow
  added — with one more run of [map.md](map.md) §3, `--facts` included.
- A question the reply skips, or a reply that only says to go on → its recommended answer is
  taken as a marked assumption.
- No question worth asking → no stop; go on.

## §3 Write-up

`Write` `<dir>/architecture.md`, sized by the code it describes and as short as its facts allow:
a single-folder command-line tool gets a page, not the full set of sections filled with little.
Leave out the date and revision line and the Mermaid section: [finish.md](finish.md) §1 adds
both. Start with what the next reader must know first: when you read the structure, or a part of
it, one line that says which, and that no import graph was computed for it. Then these headings,
in this order:

- `## Context` — the context diagram's path, or the prose of §1.
- `## Module map` — the diagram's path; a table `| Module | Directory | Responsibility | Hides |`
  with the graph modules each box stands for as its directory; what was folded; that its
  Mermaid copy is in the last section.
- `## Facts` — the line `[facts]` alone. [finish.md](finish.md) §1 puts the table there as the
  program wrote it.
- `## Scenarios` — each walkthrough by name, its steps as a numbered list; that its sequence is
  in the last section under the same name.
- `## Crosscutting` and `## Decisions` — §1's prose and list.
- `## Findings` — intent against code, modules without a one-sentence description, modules
  that hide nothing, cycles. A finding that suggests a change names its justification
  ([justification.md](../../../references/justification.md)) or is dropped, and a deferred table
  follows only when such a finding has one.
- `## Assumptions` — from §2, each with the statements that depend on it.
- `## Could not establish` — [extraction.md](../../../references/extraction.md) §4.

Diagram paths are written in full, starting with `<dir>`. A view that never passed its check is
named as not shown. The write-up holds no drawing in text, and its own text never uses the line
`## Diagrams in Mermaid`: that marks the section [finish.md](finish.md) §1 adds.

## §4 The last message

Finish by [finish.md](finish.md) §1 and §2, then print, in text and with no drawing in
characters: each module with its one-sentence responsibility; the main arrows, up to ten, highest
count first, as `<from> -> <to>` with the label and count; the cycles; what was folded; the parts
you read; the findings, one line each; the "could not establish" list; and the path of
`<dir>/architecture.md`. The viewer's announcement and the offer of [finish.md](finish.md) §3 end
the same message.
