# Views

What one view of a structural answer may hold, where the numbers go, how a view is drawn, and
the check every view passes before anyone sees it. The skills of this plugin that draw
structure load this file; each skill names its own views and their order.

---

## §1 Budget

- About fifteen boxes per view, twenty at most. The budget is a ceiling, never a quota: a
  small tool gets a small diagram.
- Past the ceiling, fold by folder or package into the box that owns the parts, and say in one
  line what was folded.
- One view per file. A second view is a second diagram document.
- A view shows the parts its question needs. It is not an inventory of every file, flow or
  class.

## §2 Facts in a table

Dense facts — lines, churn, fan-in, fan-out, cycles — go in a table beside the drawing, never
in box labels. The table opens with the line "Numbers are pointers, not verdicts": a large or
busy unit is a place to look, not a defect.

## §3 Checked before shown

- Every view passes `diagram --check`, evidence included ([evidence.md](evidence.md) §4),
  before it is shown. The linked-files check runs first, since `--check` reads the form of a
  box's `files` and not whether they exist.
- A view that still fails after five check runs is removed and not shown, and the result says
  so with the last violation. The rest of the answer is still delivered.

## §4 Drawing rules

A view is a diagram document ([CONTRACT.md](../CONTRACT.md) §15), drawn by these rules:

- one box per unit a reader would name, not one per file, with the kind that fits it —
  `module`, `process`, `agent`, `actor`, `store`, `concept`, `queue` or `external`: `queue`
  for a queue or topic work passes through, `external` for a system outside the repository,
  and a deployable stays `process`.
- `files`: the root-relative files the box stands for, `/`-separated, with no leading `/`
  and no `.` or `..` segment; a `concept`, `actor` or `external` box may have none, and a
  `queue` box lists the files that declare or use the queue.
- groups for the area's natural parts — a package, a layer — each box in at most one.
- arrows for the relations that matter, each with a short `label`, the verb (`calls`,
  `reads`, `starts`), and a `why` sentence saying what crosses it and why.
- every arrow states its basis, with the evidence its basis requires
  ([evidence.md](evidence.md) §2).
- no `x` or `y`: the layout places every box.
- ids: lowercase words joined by `-`, unique within their collection.
- canonical form, as §15's example shows: the top-level keys in the order `groups`, `boxes`,
  `arrows`, `walkthroughs`, each group, box and arrow one compact JSON line with its keys in
  the order of its table, each walkthrough a block with one compact line per step.

These rules and the drawing rules of [annotate](../skills/annotate/references/diagram.md) say the same
thing about a box, its kind, a group, an arrow's text and an id; the two are edited together.
The basis rule is this file's alone.
