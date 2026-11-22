# Holding a tester report

Read by the two sites that save a `ui-tester` report: the close stage's test checkpoint ([`../../close-stage/SKILL.md`](../../close-stage/SKILL.md), its save and its fix-loop rewrite of `05-tests.md`) and ship's end-of-run write-back ([`../../ship/references/ui-verification.md`](../../ship/references/ui-verification.md) step 4). It is never injected into a `ui-tester` prompt. The tester's contract is [`ui-checks.md`](ui-checks.md), whose §6 defines the three acceptance-criterion results a report is held to here.

Before the save, hold the report to [`ui-checks.md`](ui-checks.md) §6, each moved entry carrying the tester's text as its reason:

- A criterion with no result, a result other than §6's three, or `n/a (no browser surface)` on a criterion naming rendered text, a state, a message or a control goes under `## Failed Criteria` — once per criterion, beside any entry the tester already listed for it.
- An `## Observations` entry that describes a criterion's promised user-visible behaviour as missing or not shown goes under `## Failed Criteria` against that criterion.
- An `## Observations` entry that describes any other functional gap moves to `## Out-of-scope observations`.

A criterion the brief scoped out of the pass (§6) is not held.
