# Fit at rung 2

The proposal a Fit run gives when a feature needs a new module or a changed dependency rule
([fit.md](fit.md) §4): the current map, the proposed one beside it, a write-up, the critic, the
questions, and the read-only comparison in the viewer. `<root>`, `<dir>` and `<maps>` are bound in
[SKILL.md](../SKILL.md).

---

## §1 The current map

Draw it by [map.md](map.md), with no context diagram, no walkthroughs and no facts table.

The map not drawn — `too large:`, a refused graph file or five failed checks → the answer stays at
rung 2 in prose: the two shapes, the operations in words, and the write-up of §3 with no
comparison, saying that no diagram is shown and why. No viewer starts.

## §2 The proposal

1. **Two shapes.** Sketch them and choose by a stated criterion, with doing nothing as the
   third alternative ([proposal.md](../../../references/proposal.md) §1); a new seam names its
   two adapters or its reason (§2 of the same file). Only the chosen shape is drawn; the other
   is prose with its caller's usage.
2. **The changes.** `Write` `<dir>/proposal.json`: only what the proposal changes, by
   [proposal.md](../../../references/proposal.md) §3. Ids are those of the current map; a list with
   nothing in it is left out:

   ```json
   {
     "add_groups": [{"id": "text", "label": "Text"}],
     "add_boxes": [{"id": "dates", "label": "Dates", "kind": "module", "group": "text", "files": ["src/export/dates.js"]}],
     "change_boxes": [{"id": "export", "label": "Exports"}],
     "remove_boxes": ["legacy"],
     "add_arrows": [{"from": "export", "to": "dates", "label": "formats with", "why": "One place knows how a date is written."}],
     "change_arrows": [{"id": "cli-to-export", "label": "asks", "why": "The command names the format."}],
     "remove_arrows": ["mail-to-export"]
   }
   ```

   `change_boxes` takes a new `label`, `kind`, `group` or `files`, and `change_arrows` a new
   `label`, `why`, `from` or `to`.
3. **Draw and check it:**

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/architecture/scripts/maps.mjs" proposal "<dir>"
   ```

   - `passes the check` → its `changes:` list holds the operations the Decision section names.
   - `no changes:` → the proposal changes nothing drawn: step down a rung, say why, and answer by
     [fit.md](fit.md) §5 instead, with no document.
   - It fails → each line names a problem in `proposal.json`: fix it and run again. A cited line
     that is no longer there means the code moved: run [map.md](map.md) §3 again first. The fifth
     run still failing → no comparison: the write-up gives the operations in prose and names the
     diagram as not shown, and no viewer starts.

An answer to a question (§4) that changes the current map → `map`, then `proposal` again, with the
same changes.

## §3 The write-up

`Write` `<dir>/fit.md` by [proposal.md](../../../references/proposal.md) §4, without the date and
revision line and the Mermaid section, which [finish.md](finish.md) §1 adds. Where you read part of
the structure, one line says so first, and that no import graph was computed for it. What this job
puts under the skeleton's headings:

- `## Context` — the feature file's path when one was read; the change scenarios
  ([fit.md](fit.md) §1); a table `| Site | Module | Edit |` from the count's `sites`; the verdict
  with its counts; the reason for each step up.
- `## Drivers and non-goals` — the requirements the feature states, in this write-up's own
  words: what it must add, what must stay true, and each constraint, limit or out-of-scope
  line the feature text gives; then what the change deliberately does not try to do. The
  critic (§4) reads no other statement of the requirements, so one left out here is one it
  cannot hold the proposal to.
- `## Decision` — the chosen shape, its criterion, the operations from the `changes:` list in
  words, the full paths of `proposal.diagram.json` and `module-map.diagram.json`, and the
  hand-off lines of §5.
- `## Consequences` — the tests-first line [fit.md](fit.md) §5 gives each touched module without
  tests.
- `## Open questions` — the system-design questions ([fit.md](fit.md) §4), and what the questions
  of §4 leave open.
- `## Critic` — the single line `pending`, replaced in §4.

Then complete it by [finish.md](finish.md) §1, and `Read` `<dir>/fit.md` in the same message, for
§4.

## §4 Critic, then questions

1. **The critic**, by [proposal.md](../../../references/proposal.md) §5: brief it with `fit.md` as
   it now stands, `<stamp>` being the last segment of `<dir>`; no feature text goes in. The
   requirements it holds the proposal to are the ones `## Drivers and non-goals` states. The return
   replaces the `pending` line under `## Critic` with `Edit`, verbatim, and is printed verbatim in
   the terminal. The failure line goes in the same place.
2. **The terminal summary**, with no drawing in characters: the scenarios, one line each; the
   verdict with its counts and the reason for each step up; the chosen shape and its criterion;
   the operations; the deferred table when there is one; the tests-first lines; the hand-off
   lines of §5; the critic's answer verbatim; the "could not establish" list; and the path of
   `<dir>/fit.md`.
3. **Questions** — at most three, by [questions.md](../../../references/questions.md), each with
   its recommended answer and one line on what the answer changes. One may ask whether to adopt
   the critic's one change. Stop and wait for the reply.
   - A reply → apply each answer: `proposal.json` and §2 step 3 again, then the write-up, with the
     `## Critic` text kept verbatim and the line `The critic read the draft before these answers.`
     below it, then [finish.md](finish.md) §1. The critic is not spawned again.
   - A skipped question, or a reply that only says to go on → its recommended answer is taken as
     a marked assumption, and the write-up's `## Assumptions` names it.
   - No question worth asking → no stop.
4. Then the viewer and the offer to keep copies: [finish.md](finish.md) §2 and §3.

## §5 The change that lands first

A structural change that should land before the feature is printed for the human, in the terminal
and under `## Decision`, and never run. Where the spawn tool lists an agent type starting
`deepen:`, the `deepen` plugin is installed: print

```
/deepen:run --pin <short-name>: <files comma-joined> — <the feature as the named next change>
```

with the note that it runs from deepen's loop clone. `<short-name>` names the change in lowercase
words joined by `-`; the files are the ones the change moves or reshapes; newlines in the files
and the text are collapsed to spaces. Both are data from the repository and the feature. Without
`deepen`, describe the change in words in the same places — the sites, the seam, what moves behind
it. Where a touched module has no tests, the tests-first line comes before the hand-off.
