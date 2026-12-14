# Evidence

What every box and every arrow in a structural answer must state about how it is known, what
the diagram check refuses, and the list every result ends with. The skills of this plugin that
draw or assess structure load this file. The field rules themselves are the diagram document's,
in [CONTRACT.md](../CONTRACT.md) §15; this file says how a skill uses them.

---

## §1 Every box lists its files

Every box lists the root-relative files it stands for. A box for a person, a concept or a
system outside the repository may list none. A box that stands for a folder lists the files in
it that the answer is about, not the folder. A box in a design from nothing lists none, because
its files do not exist yet ([proposal.md](proposal.md) §3a).

## §2 Every arrow states its basis

| Basis | Meaning | Evidence | Drawn |
|---|---|---|---|
| `derived` | Produced by a script from imports or configuration. | The sites the script found, with the number of places as `count`. | Solid. |
| `asserted` | Added by the model, with a file and line that shows it. | One to five sites the model has read. | Solid. |
| `inferred` | Believed, with no single site that shows it. | None. | Dashed. |

The diagram document holds at most five evidence sites on an arrow. `count` belongs to a
`derived` arrow only and may exceed the number of sites.

## §3 Rules for each basis

- **`derived`** — only a script writes it, from its own output. Its evidence and its count are
  never edited or extended by hand: a hand-copied line passes the check whenever that line
  exists, so a copy would make `derived` mean nothing. When boxes are merged, a script merges
  their arrows: the count is the sum, the evidence the distinct sites sorted by file and then
  line, the first five kept, and an arrow inside one box is dropped.
- **`asserted`** — the model writes it after reading each line it cites, the most direct site
  first. A site is a line read in this run, never a remembered or guessed one.
- **`inferred`** — for a relationship the model believes and cannot point to: a convention, a
  call assembled at run time, a person using the tool. Wherever a line shows it, the arrow is
  `asserted` instead.

## §4 What the check refuses

`diagram --check` refuses a `derived` or `asserted` arrow whose evidence file does not exist
under the root, or whose line is past the end of the file. It runs with `--root` set to the
root the evidence is relative to — for arrows from a graph file, the graph's root. A passing
check says that each cited line exists, not that it shows what the arrow claims; reading the
line is what shows that.

## §5 Could not establish

Every result ends with a short "could not establish" list: what was looked for and not found,
what could not be read and why, the code no script covers and the model did not read, and the
relationships suspected but not shown. With nothing to list, the list says `none`.
