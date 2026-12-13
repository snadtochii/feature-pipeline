# Justification

What every suggestion in a structural answer must name, what happens to one that names
nothing, and where the changes not needed now go. The skills of this plugin that draw or
assess structure load this file.

---

## §1 Every suggestion names its justification

A suggestion — a module to split or merge, an interface to change, a dependency to reverse, a
seam to add — names one of these:

- **Needed now** — the question at hand cannot be answered or done without it.
- **Costlier later** — doing it later costs more, with the reason: the number of callers
  growing, data written in a shape that must then be migrated.
- **Hard to reverse** — the decision fixes something that is expensive to undo: a stored
  format, a public interface, a dependency direction many modules rely on.
- **A named risk** — a specific failure the current structure makes likely, said in one line.
- **No tests in the area** — deferring a change there is unsafe, so the tests come first.
- **A stated goal the simpler design fails** — a number or a quality goal, named, that the
  design without the suggestion does not meet.

## §2 No justification, no suggestion

A suggestion with none of these is dropped, not softened into a remark. A finding that
describes the code — a cycle, a module with two responsibilities — is reported as a finding;
it becomes a suggestion only when one of the justifications above applies.

## §3 The deferred table

A change that is reasonable but not needed now goes in a deferred table, never in the
suggestions:

| Change | Trigger |
|---|---|
| The change, in one line. | The observable event that would call for it: "when a second export format is added", "when the settings file is read by more than one module". |

A trigger is something a reader can see happen, not a date and not "if it grows". An answer
with no deferred change has no deferred table.

## §4 No roadmap

There is no drawn roadmap, no phase plan and no sequence of target states. The answer holds
what is justified now and the deferred table.
