---
name: close-stage
description: "Close a built and reviewed ticket: browser pass or skip artifact, bounded fixes, verdict, summary, lessons, the verdict gate and the finalizer."
allowed-tools:
  - Read
  - Write
  - Edit
  - Glob
  - Grep
  - Bash
  - Task
  - Agent
  - TodoWrite
  - pipeline_get_ticket
  - pipeline_list_tickets
  - pipeline_get_artifact
  - pipeline_list_artifacts
  - pipeline_write_artifact
  - pipeline_transition_ticket
  - pipeline_add_lesson
  - pipeline_list_lessons
  - pipeline_update_lesson
  - pipeline_delete_lesson
  - mcp__plugin_server-native_ps__pipeline_get_ticket
  - mcp__plugin_server-native_ps__pipeline_list_tickets
  - mcp__plugin_server-native_ps__pipeline_get_artifact
  - mcp__plugin_server-native_ps__pipeline_list_artifacts
  - mcp__plugin_server-native_ps__pipeline_write_artifact
  - mcp__plugin_server-native_ps__pipeline_transition_ticket
  - mcp__plugin_server-native_ps__pipeline_add_lesson
  - mcp__plugin_server-native_ps__pipeline_list_lessons
  - mcp__plugin_server-native_ps__pipeline_update_lesson
  - mcp__plugin_server-native_ps__pipeline_delete_lesson
argument-hint: "[ticket-id] [--pr] [--no-commit] [--no-ui-testing] [--attach-screenshots] [--defer-decisions]"
---

# Close Stage

Close a ticket whose implement phase and review round are done: run the test checkpoint (a browser pass through `ui-tester`, or its skip artifact), fix failed criteria inline within a fixed budget, decide the verdict, write `06-summary.md`, capture lessons, present the verdict gate, and hand the decided ending to the `finalizer`. The stage runs from a fresh context that holds the ticket's artifacts, not the implement history — everything it needs is on disk.

Its user-facing stops are the verdict gate's and a finalizer `needs-decision` relayed through it. Standalone, the stage asks them in the main conversation; under `flow`, or under standalone `build`'s stage chain, it runs as a stage subagent, and each stop pauses it while that sequencer relays the question. `ui-tester` and `finalizer` are its leaf children.

## Arguments

```
/feature:close-stage $ARGUMENTS
```

`$1` = ticket ID (e.g. `BL-1`) or path to the ticket folder. Optional flags: `--pr` (on verdict `pass`, open a GitHub PR and finalize into `review/` instead of `done/` — see [`../build/references/pr-creation.md`](../build/references/pr-creation.md)), `--no-ui-testing` (skip only the browser/ui-tester portion of the test checkpoint; lint/typecheck ran in the implement phase and still gate the verdict — see the test checkpoint's flag override), `--no-commit` (on verdict `pass`, leave the changes uncommitted this run, skipping the commit prompt and beating any `git.commit` config — see Entry's commit-mode binding; contradicts `--pr` and stops the stage if both are passed — see Entry step 2). On routes that never reach the commit path, `--no-commit` is a harmless no-op. `--attach-screenshots` (with `--pr`, attach the browser pass's screenshots to the PR body — off by default; see Entry step 7 and [`../build/references/ui-attach.md`](../build/references/ui-attach.md)). `--defer-decisions` (with `--pr`, for a run no human answers: every open item becomes a question in the ticket's `07-questions.md`, a `partial` or `stuck` ticket with usable work is offered a fourth gate choice, `draft-pr`, and a `pass` with suggestions gets a suggestions comment on its PR — see Entry step 7, §2's draft qualification and [`../flow/references/owner-questions.md`](../flow/references/owner-questions.md)).

## Required Input

- `01-spec.md` — the ticket specification (acceptance criteria for the tester and the summary).
- `02-plan.md` — the approved plan; the skip-detection scan reads it.
- `03-implementation.md` — **required**; its current pass carries `## Rationale` (the implement phase completed) or `## Stuck` (it exited stuck), per [`../build/references/implementation-handoff.md`](../build/references/implementation-handoff.md) §8. The stage reads it once and derives every view from that read: the neutral view for the tester, the newest steps plus `## Stuck` for a stuck summary, the worktree view for the re-bind, and the `constraints` / `rough edges` fields for lessons capture.
- `04-review.md` — **required** with `fix-step: complete`, unless the current pass carries `## Stuck`; its first-line label and each accepted finding's `outcome` feed the verdict.
- `05-tests.md`, `06-summary.md` — optional; a prior close run's state, read by the Router.

Storage mechanics for these inputs: §1 of the stage's storage file (loaded at Entry step 3).

## Entry

**Runtime.** Bind the runtime reference, the plugin root and the project or worktree root from the brief's runtime block when there is one — [`stage-briefs.md`](../flow/references/stage-briefs.md) §3 makes it authoritative, so no runtime file is read — else, standalone (`/feature:close-stage` in the main conversation), per [../flow/references/runtime.md](../flow/references/runtime.md). Use the bound runtime's operations for every role spawn — the UI tester and the finalizer: prefix their complete prompts with the runtime block and honor its capacity policy and role boundaries.

Every message in this stage re-reads its whole window (the runtime reference's tool-result rule: several tool calls in one message re-read it once), so the numbered steps below are the message sequence, and a skipped checkpoint closes in five messages after the skill load when no lesson is captured, six when one is: the ticket resolution (step 3), the preparation read (step 4), the lesson's supersession check when a lesson is drafted (§3), one artifact write (§1 step c through §3), the finalizer spawn (§5) and the final message (§6). With `defer` bound, a `partial` or `stuck` close on a skipped checkpoint adds one message, the draft qualification call (§2). A browser pass costs more, because the `## Screenshots` section's inputs arrive before the artifact body is composable: the tester spawn, then the evidence listing, then the `05-tests.md` write — one message more than the tester's return in fs-native, two in server-native, where the asset upload and the parse of its output sit between them — one when the storage file rules that upload out before it runs (§1 step b). A checkpoint of two or more passes pays each pass's pre-flight and tester spawn in turn, plus one `05-tests.md` write after each pass that ends with failed entries; the evidence listing and the final write still go out once. Nothing below reads a reference on its own — what the stage needs is fetched inside the preparation read, and what it writes is inlined in this file. The exceptions are [`../build/references/ui-attach.md`](../build/references/ui-attach.md), read on every browser pass because that section applies its §3 Artifact order and §4 alt grammar, and it rides the evidence-listing message (§1 step b); and [`references/test-preflight.md`](references/test-preflight.md), read at the test checkpoint when the config declares `test.repos` (step a0) or a pre-flight runs. Any `error` below ends the stage with the Result line.

1. **Storage mode.** From the brief's `Storage mode:` line when there is one (the same §3 makes it authoritative); standalone, detect it once per [`storage.md`](../flow/references/storage.md) §Mode detection. No storage file is read here — step 3's call fetches it.
2. **Flag validation.** `--pr` and `--no-commit` together contradict — `--pr` must commit and push. This check runs before any read or state mutation: stop with one line — `--pr and --no-commit contradict — --pr must commit and push. Drop one and re-run.` No work happens, no artifacts are written, no transition fires. Flow performs the same rejection in its SETUP, so a flow run never reaches the stage with the pair; this check guards direct invocation.
3. **Resolve the ticket** per [`ticket-resolution-fs.md`](../flow/references/ticket-resolution-fs.md) / [`ticket-resolution-server.md`](../flow/references/ticket-resolution-server.md) (for the bound mode), Steps 1–3 — one call that fetches that reference together with the stage's storage file for the bound mode, [`references/storage-fs.md`](references/storage-fs.md) / [`references/storage-server.md`](references/storage-server.md), read **once, in full** (every later `§N` cite in this skill refers to it), and locates the ticket. The stage is interactive, so the resolution reference's ask-the-user points stand; a ticket that cannot be resolved → `error`, `failed-step: ticket`.
4. **The preparation read** — one message of parallel tool calls, its contents the list in §1 of the storage file now in hand; no artifact goes through a Bash print (the runtime reference's tool-result rule). It binds the working copy: `<ticket-folder>` is absolute and stays in the main checkout. Nothing it fetches is read a second time later in the stage. The spec's acceptance-criteria section (the per-criterion lines of `05-tests.md`) and the base branch (§5) ride it, per §1 of the storage file, so neither goes out in a call of its own. The lessons store is not read here: its only read is the write-time supersession check (§3). The rest of `01-spec.md`'s body is read only when a tester spawn needs it and the preparation read did not already carry it, and `02-plan.md` only for the skip-detection scan. When `--defer-decisions` and `--pr` were both passed, the read also carries [`../flow/references/owner-questions.md`](../flow/references/owner-questions.md), whose §1–§4 the summary write applies; `02-plan.md`'s `auto-resolved` defaults, the plan's only question evidence, fetched as §1 of the storage file says; and the login read of [`../review/references/pr-comments.md`](../review/references/pr-comments.md) §1, which the comment body needs (§3).

The remaining steps are computed from that read and call nothing:

5. **Epic refusal.** Step 4 of the ticket-resolution reference: `kind: epic` → `error`, `failed-step: ticket`, instructing the user to close a child ticket instead — epics are non-pipelineable. Blockers are not re-checked: build validated them before any code was written.
6. **Bind ticket metadata** — `status`, `kind`, `epic`, `parent`, `repos` where §2 binds it, and the mode-specific fields — once, per §2, upstream of the Router. Values read only inside a later step are unbound on routes that enter downstream of it. The test checkpoint's selection inputs are bound here for that reason: the ticket's `repos` and the `test:` block of the preparation read's `config.yaml` copy. The Router's fix-loop row enters §1 step d without passing step a0, so it derives the test selection from these same bindings.
7. **Bind the commit mode — same placement rule.** Bind `commit_mode` from the `git.commit` key of the optional `git:` block in `claudedocs/tickets/config.yaml`, from the preparation read's copy of the file — never `yq`/`jq` (the file is a local repo file whatever the storage mode). Values: `prompt`, `always`, or `never`. Missing file, missing block, missing key, or `prompt` → `prompt`. Any other value → `prompt`, plus a one-line notice printed now — `git.commit: <value> is not a recognized mode (prompt | always | never) — treating as prompt.` — a config error never blocks a close. Then apply the per-run flags (the `--pr`+`--no-commit` pair was already rejected at step 2):
   - `--no-commit` → the effective `commit_mode` is `never` for this run, beating any config value.
   - `--pr` → the `--pr` path commits and pushes as ever ([`../build/references/pr-creation.md`](../build/references/pr-creation.md)); when the config says `never`, remember the override so the verdict gate prints its one-line notice (§4).

   The bound `commit_mode` is consumed only at the verdict gate (§4/§5); binding it here keeps it defined on every Router row that funnels there.

   Bind `attach` in the same step, from the same copy of the file: on when `git.attach_screenshots` is `true` or `--attach-screenshots` was passed, else off — missing file, block or key → off; any other value → off, plus the notice `git.attach_screenshots: <value> is not true|false — treating as false.` The flag only turns it on ([`../build/references/ui-attach.md`](../build/references/ui-attach.md) §1). `--attach-screenshots` without `--pr` prints `--attach-screenshots has no effect — no PR in this run.` and binds nothing. `attach` is consumed only by the summary write's posted-body files (§3) and the finalizer prompt (§5). The test checkpoint's evidence listing and its `ui-attach.md` read are not among its consumers: both happen on every browser pass, because the `## Screenshots` section needs them (§1 step b).

   Bind `defer` in the same step: on when `--defer-decisions` was passed together with `--pr`, else off. `--defer-decisions` without `--pr` prints `--defer-decisions has no effect — no PR in this run.` and binds nothing. `defer` is consumed only by the draft qualification (§2), the summary write (§3), the verdict gate (§4) and the finalizer prompt (§5); with it off, none of them changes.

The Router's merge-check and already-complete rows run straight after Entry. Every other row first runs the two preparation steps below, because they touch the working tree and the handoff:

8. **Readiness.** From the preparation read's copy of `03-implementation.md` — every view this stage uses is derived from that one read, never re-read. Its current pass must carry a `## Rationale` or a `## Stuck` section ([`../build/references/implementation-handoff.md`](../build/references/implementation-handoff.md) §8). Without `## Stuck`, `04-review.md` must exist with `fix-step: complete` on its second line, and must belong to the current pass: newer than `03-implementation.md` (§7), unless the current pass already carries this stage's own `## Post-test` section, which is written after the review. A review older than the handoff with no `## Post-test` in the current pass reviewed an earlier pass. Any condition unmet → `error`, `failed-step: not-ready`.
9. **Worktree re-bind.** From the worktree view (handoff §6): a `## Worktree` section whose `wt-path` exists on disk → bind `<wt-path>`, `<branch>` and `<repo-root>`, and print `Resuming in worktree <wt-path> (branch <branch>).` The existence check is chained onto the stage's next call, never issued alone. A recorded path that is gone → `error`, `failed-step: worktree`; the stage cannot redo the work, so it never falls back to the main checkout, which would test and commit a tree that does not contain it. The recorded `excluded:` field is not bound: the stage stages nothing, and the finalizer re-derives the list itself before any commit. Bind `<root>` per the ticket-resolution reference's own Step 3, its project root being the one from step 3. An in-place repository binds `<repo-root>` as well, its `.git` check is chained onto the stage's next call, and a path holding no `.git` → `error`, `failed-step: ticket`. Every git and project command below, and the tester's working directory, are path-bound per [`../build/references/worktree.md`](../build/references/worktree.md) §3.

## Router

First match wins. Signals are read per §7.

| On disk | Route |
|---|---|
| Ticket is in `review/` (status `in-review`) | The PR is open. Run the merge predicate in [`../build/references/pr-creation.md`](../build/references/pr-creation.md) (branch-keyed `gh pr view <branch> --json state,mergeCommit,baseRefName`), with every call written `cd "<in-place repository>" && …` when the ticket-resolution reference's own Step 3 names one, an entry failing that step's checks taking the `gh` unavailable outcome below: **`MERGED` and landed on `<base>`** (the predicate's `landed` or `landed-via-integration` outcome — its reachability gate, or its integration fallback for a child of `integration/<epic-id>`) → fire Transition 6 (`review → done`) per [`state-transitions-fs.md`](../flow/references/state-transitions-fs.md) / [`state-transitions-server.md`](../flow/references/state-transitions-server.md), print the predicate's line for that outcome and return `merged`. **Otherwise** (open / closed / merged into an integration branch but not yet on `<base>` / unverifiable / `gh` unavailable) → print the predicate's line for that outcome and return `pr-open`. Runs whether or not `--pr` was passed, and needs neither readiness nor a worktree. Checked **first** so a `review/` ticket whose `06-summary.md` reads `pass` isn't mistaken for already complete. |
| `06-summary.md` exists with verdict `partial` or `stuck`, the ticket's own `status` is neither `in-progress` nor `in-review`, and `06-summary.md` is not older than any of `02-plan.md`, `03-implementation.md`, `04-review.md` and `05-tests.md` | Already closed — the gate's decision was applied (`accept-as-partial`, `abort`, or `continue-with-hint` before its implement round started). Print "`<ticket-id>` already closed (`<status>`, verdict `<v>`). Re-run implement with a hint to continue, or delete `03-implementation.md` onward to rebuild." and return `already-complete — verdict <v>`. No gate is re-presented and nothing is written. |
| `06-summary.md` exists, the ticket's own `status` is `in-progress`, and `06-summary.md` is not older than any of `02-plan.md`, `03-implementation.md`, `04-review.md` and `05-tests.md` | Incomplete tail — the finalizer never ran, or returned an `error`. Only `in-progress` marks a pending gate: implement's Transition 1 resets a hint round's `partial-completion` to `in-progress` before any code, so a `partial-completion` ticket whose summary is current has had its decision applied. Run steps 8–9, then re-enter at the verdict gate (§4) with the verdict on `06-summary.md`'s first line: re-present the gate and re-collect the decision. A `pass` ending that asks nothing — `--pr`, `git.commit: always`, `never` or `--no-commit` — goes straight to the finalizer spawn (§5). The finalizer is idempotent, so an already-made commit, an already-pushed branch, an already-open PR or an already-fired transition is detected and reported rather than repeated. |
| `06-summary.md` exists with verdict `pass` | Print "Build already complete for `<ticket-id>` (verdict: pass). Delete `03-implementation.md` onward to re-run, or run `/feature:plan` first if you want to revise the plan." Return `already-complete`. |
| The ticket's own `status` is neither `in-progress` nor `partial-completion` | The ticket is not in a state the close stage can finalize: every transition the gate resolves has an `in-progress` or `partial-completion` source. Print "`<ticket-id>` is `<status>`, not in progress — run `/feature:build <ticket-id>` first." and return `error`, `failed-step: not-ready`. No artifact is written and no transition fires. |
| `05-tests.md` newer than `04-review.md`, with a `## Failed Criteria` section | Run steps 8–9, then re-enter the fix loop (§1 step d) with the recorded failed criteria and a fresh budget. The pre-flight state is not persisted, so the loop re-runs the pre-flight before its first tester re-spawn. The failing repositories are those the `**Repo**` lines name — none means the single selected entry — and their entries come from the test selection derived from Entry step 6's bindings. Under `--no-ui-testing` the loop cannot re-verify a fix, so it is not entered: the recorded failures stay under `## Failed Criteria`, and the stage goes straight to §2, where they yield `partial`. |
| Otherwise | Run steps 8–9, then a fresh close from §1. An older `05-tests.md` or `06-summary.md` is overwritten. |

The rows never compare `03-implementation.md` with `05-tests.md`: the stage's own `## Post-test` append makes `03-implementation.md` the newer file. Once `05-tests.md` is newer than `04-review.md`, the ticket is this stage's — a caller routing between stages keys on the same rule.

## Process

### 1. Test checkpoint

**Upstream stuck.** When the verdict is already `stuck` from upstream — the current pass of `03-implementation.md` carries `## Stuck`, or `04-review.md` is labelled `stuck (<pattern>)` or `failed (all reviewers)` — skip this checkpoint entirely: write no `05-tests.md` and go to §2.

**Flag override — `--no-ui-testing`.** Checked first, before the test selection and the skip-detection scan. If the stage was invoked with `--no-ui-testing` (propagated from flow, or passed directly), skip the browser/ui-tester portion entirely: do **not** derive the test selection (step a0), run the skip-detection scan (step a) or spawn `ui-tester` (step b). Write the flag-skip variant of the artifact to `05-tests.md` (see step c) and proceed straight to §2. The flag also bars the fix loop (step d), which re-verifies through `ui-tester`: the Router's fix-loop row does not enter it under this flag. This is independent of plan content — it forces the skip even when the plan has UI signals, so it does not depend on (or touch) the substring scan at all. Non-browser checks (lint/typecheck) are unaffected: they ran in the implement phase and still gate the verdict. Browser-level acceptance-criteria verification is deferred to a human at PR review. The flag also short-circuits the reachability pre-flight below — a forced skip resolves no URL, runs no `curl`, and boots no `test.start` command (the pre-flight only runs where a spawn was actually going to happen).

a0. **Test selection.** Derive the entries this ticket is tested against from the inputs bound at Entry step 6, per [`references/test-preflight.md`](references/test-preflight.md) Entry selection — read it here when the config copy declares `test.repos`; without `test.repos` the selection is that subsection's last row, one pass on the flat block or on no entry, and needs no read. A selection that ends in the no testable repo skip writes that skip artifact (step c) and goes to §2 without the skip-detection scan. Otherwise it holds one entry, or two or more in pass order, each with its `<pass-key>`. A `repos:` value whose key the selection rejected as invalid is named on a `## Caveat` line in the `05-tests.md` the passes write — `invalid test.repos key <key>` — whatever the pass count.

a. **Skip-detection scan.** Read `02-plan.md` and search the text (case-insensitive) for any of these substrings: `component, page, route, screen, form, tsx, jsx, html, view, widget, composable, layout, template, partial`; and for any of these whole words, plural allowed: `dialog, modal, sheet` (so "stylesheet" or "spreadsheet" is no match). This list is the only copy of the keywords. Match → run the reachability pre-flight (below) for each selected entry before its spawn; the scan runs once and gates every pass, since `02-plan.md` is not split by repository. No match → skip (step c).

**Reachability pre-flight (per [`references/test-preflight.md`](references/test-preflight.md)).** When step a matched UI signals (and `--no-ui-testing` was not set), run the pre-flight gate *before* spawning the `ui-tester` — the cheap `curl` is always paid first. It resolves a URL (`test.url` → project `CLAUDE.md` → common-port probe), `curl`s it (reachable iff HTTP `200/301/302/401/403`), and on an unreachable app optionally boots a declared `test.start` (backgrounded, poll bounded by `test.start_timeout`, default 60s) that it then owns for teardown. It runs once per selected entry. With two or more, the passes run sequentially: each pass is the reference's §1–§5 against its own entry, keyed `<pass-key>`, followed by its step b spawn and its own teardown (step e), which finishes before the next pass's pre-flight starts; the reference's duplicate-URL guard applies across them. A pass whose entry declares `driver` reads [`references/driver-pass.md`](references/driver-pass.md) here and runs its [driver lifecycle](references/driver-pass.md#driver-lifecycle), which launches through the driver in place of §3's boot and ends with the driver teardown; a run with no driver entry never reads that file.
   - **Reachable** (directly, or after the `test.start` boot responds) → compose the auth recipe + resolved URL (test-preflight.md §5) and continue to step b.
   - **Unreachable with no `test.start`, or `test.start` timed out** → with one pass, write the *app unreachable* skip artifact (step c), tear down any server the pre-flight started (step e), do **not** spawn `ui-tester`, do **not** prompt or hard-pause, and proceed to the verdict (§2). The skip is recorded in `06-summary.md`. With two or more passes, that pass is its repository's unreachable result in the `05-tests.md` the passes write, its server is torn down, and the next pass runs; only a run whose every pass ended unreachable writes the *app unreachable* skip artifact, naming each repository (test-preflight.md §6).

   The pre-flight reads the `test:` block by model-reading `claudedocs/tickets/config.yaml`; it never invokes `yq`/`jq`. Absent a `test:` block, URL resolution falls through to the CLAUDE.md → port-probe path and no `test.start` is booted.

   **With a worktree bound**, the pre-flight binds per [`references/test-preflight.md`](references/test-preflight.md) §3, which also states the fixed-port hazard it cannot solve: a server already listening at `test.url` from another checkout answers the `curl`, so nothing boots and `ui-tester` verifies code this run never wrote. Surface it — print one line before spawning — `--worktree: verifying <the repo, for a test.repos entry> against <url>; confirm that server is serving <wt-path>, not the main checkout.` — and repeat it as a `## Caveat` line in `05-tests.md`. A worktree is bound only for a ticket touching one repository ([`../build/references/worktree.md`](../build/references/worktree.md) §1), so the line appears at most once. A false green is the failure mode worth making visible; per-run port allocation is not something the `test:` contract models.

   **On a driver pass**, a pass the driver could not run spawns no `ui-tester` and neither prompts nor hard-pauses; it ends in the driver-pass reference's [browser driver unavailable](references/driver-pass.md#skip-artifact-browser-driver-unavailable) result, which decides when that is the step c skip artifact and when one repository's result in a multi-pass `05-tests.md`. An entry that also sets `auth.attach_tab` gets one printed line before the spawn — `<test.auth.attach_tab | test.repos.<repo>.auth.attach_tab> is ignored under driver: browser-cli — the driver has no tab attach.` — repeated as a `## Caveat` line in `05-tests.md`.

b. **Spawn `feature:ui-tester`** (when reachable). Read the project's `CLAUDE.md` for a test framework hint (`## Testing` section, `## Commands` section, or inline references like "Playwright specs in `e2e/`") — for a `test.repos` pass, the `CLAUDE.md` in that pass's working directory below, falling back to the project's when the repository has none. One role child per pass through the selected runtime, each spawned after its own pre-flight:

   > Test this feature through real browser interaction. Spec with acceptance criteria: `<contents of 01-spec.md>`. Implementation summary: `<the neutral view of 03-implementation.md — minus ## Rationale, per ../build/references/implementation-handoff.md §6>`. Application URL: `<the reachability-pre-flight-resolved URL — already verified reachable; do not re-discover it>`. `<Two or more passes only: "Repository under test: <repo>. Verify only the acceptance criteria observable in this application; report every other criterion as not applicable in <repo>, never as failed.">` Project test framework hint: `<from CLAUDE.md, or 'none documented'>`. Working directory: `<<root>> — for a test.repos pass, that pass's launch directory per references/test-preflight.md Launch directory and path base, or <root> when that directory does not exist>` — run the test runner there, and write any codified spec file under that directory, not elsewhere. Auth recipe: `<composed by this pass's pre-flight per references/test-preflight.md §5 from the entry it read — auth.storage_state path and/or auth.attach_tab, or 'none declared'>`. Evidence home: `<the absolute directory resolved per the storage file's §8 — the pass's per-repo home when two or more passes run — write every screenshot there>`.
   >
   > ## Required UI checks (use this exactly)
   >
   > `<verbatim contents of ../build/references/ui-checks.md>`
   >
   > **Verification is unconditional.** Every UI ticket gets browser-driven AC verification — regardless of whether a test framework is documented, regardless of `Out of Scope` tags in the spec. Out-of-scope governs what gets *built and checked in*, not what gets *verified live*. Test every acceptance criterion, run the required UI checks above, take screenshots, check console for errors. Report failures with reproduction steps. Every criterion ends `PASS`, `FAIL` or `n/a (no browser surface)`, per the required UI checks' §6: a criterion users should see that the pass cannot confirm is a failed criterion.
   >
   > **Codification is a separate, conditional output.** Only codify into a checked-in spec file when ALL of: (a) a project test framework is documented, (b) every AC is `PASS` or `n/a (no browser surface)`, (c) the spec's `Out of Scope` does NOT exclude adding tests for this app. Otherwise emit the verification report and skip codification.
   >
   > **Auth — use the injected recipe first, in priority order.** The close stage already resolved the URL and composed any declared auth recipe into this prompt (above), so don't re-discover the URL. Apply `auth.storage_state` (load it with `mcp__playwright__browser_set_storage_state`, filename = the injected path, BEFORE navigating; if that tool isn't exposed by the running Playwright MCP, fall through) → `auth.attach_tab` (attach to an already-authenticated same-origin tab) → your existing fallback (CLAUDE.md bypass hint → ask). If no recipe was injected, use your existing auth fallback unchanged.

   **Driver pass.** A pass whose entry declares `driver` ([`references/driver-pass.md`](references/driver-pass.md)) composes the same prompt with three changes: its `Auth recipe:` field reads `carried by the driver session`; the MCP-path Auth paragraph above is replaced by the paragraph below; and the composed [driver block](references/driver-pass.md#driver-block) is appended after it, its `drive` timeout written in the runtime's own form ([`../flow/references/runtime-claude.md`](../flow/references/runtime-claude.md) / [`../flow/references/runtime-codex.md`](../flow/references/runtime-codex.md) §Tool results).

   > **Auth — the driver session carries it.** The pre-flight imported any declared auth.storage_state into the session at launch; do not load or save a storage state, and do not attach to a tab. If the app shows a login wall, report the criteria behind it as failed criteria (unauthenticated session) — never script credential entry.

   Save subagent output to `<ticket-folder>/05-tests.md` **as soon as the composition inputs are in hand** — one message after the tester returns in fs-native, one or two in server-native — and before any fix, so a re-run finds the failed criteria on disk. Failed criteria become a `## Failed Criteria` section inside `05-tests.md`; the injected block's §5 decides how required-check findings and failed checks are listed there, so a layout failure affects the verdict like any other failed criterion. Before the save, the report is held to the injected block's §6: a criterion with no result or a result other than its three, and an `## Observations` entry that describes a criterion's promised user-visible behaviour as missing or not shown, each go under `## Failed Criteria` with the tester's text as the reason — once per criterion, beside any entry the tester already listed for it — so the Router, the fix loop and §2 see them. A criterion a multi-pass brief scoped out of the pass (not applicable in `<repo>`) is not one of that pass's results. If specs were codified, list their paths under a `## Codified specs` section.

   **The `## Screenshots` section.** Every browser pass — `attach` on or off, `--pr` or not — lists the evidence home's `*.png` files with their sizes in one Bash call, `wc -c -- "<evidence-home>"/*.png` with the directory quoted — every per-repo home in that one call when two or more passes ran (§8) — and the same message reads [`../build/references/ui-attach.md`](../build/references/ui-attach.md), whose §3 **Artifact order** and §4 alt grammar the section applies. That read is no longer conditional: the section consumes those two sections on every pass. Compose the section from the listing per [`references/storage-fs.md`](references/storage-fs.md) / [`references/storage-server.md`](references/storage-server.md) §8, for the mode detected at stage start, and write it inside the `05-tests.md` body. The listed names and sizes are inputs to that body, so the listing cannot ride the write: in fs-native the sequence is listing → compose and write, one message more than the tester's return; in server-native it is listing plus the CLI probe → upload and parse → compose and write, two messages more — one when §8 rules the upload out from the listing's own results, in which case the composition follows the listing directly. The attach path keeps its own gating unchanged — the §3 GitHub set that feeds the summary write (§3) and the manifest reason `evidence path not attach-safe` apply only when `attach` is on **and** `--pr` was passed, and §4's path gate guards an argv, never the section.

   A tester crash or timeout is recorded in `05-tests.md` under `## Failed Criteria` — the crash or timeout named, and every acceptance criterion it left unverified listed — and the `## Screenshots` section is still written, from whatever the evidence home holds, with the `No captures were written.` line when it holds nothing; the stage then proceeds to the verdict without entering the fix loop, so the verdict is `partial`. Artifact verdict for this write: §4.

   **Two or more passes.** One `05-tests.md` holds every pass, under the rules of the pre-flight reference's [Multi-pass results](references/test-preflight.md#multi-pass-results), in this order: `## Failed Criteria`, the `## Pass: <repo>` sections, `## Acceptance Criteria`, then `## Screenshots` — per the storage file's §8, one block per repository, the listing covering every per-repo home in its one Bash call. A tester crash or timeout is its repository's failed entry, recorded as above, and the passes after it still run. The write goes out once, after the last pass. With one pass, the artifact is the single-pass write above.

c. **Skip artifact** (when the test selection found no testable repository, when the skip-detection scan matched no UI signals, when `--no-ui-testing` forced the skip, OR when the reachability pre-flight found the app unreachable and un-bootable — on every pass, in a run of two or more — OR when a declared browser driver could not run). **Important**: `skipped` is a **test-checkpoint label written into `05-tests.md`**, NOT a fourth verdict. The verdict set is `pass | partial | stuck`. When the test checkpoint is skipped, the stage can still reach `verdict: pass` if the implement phase and the review round completed cleanly. Write `<ticket-folder>/05-tests.md` with the variant matching the skip cause, one `- [ ] AC <n> — …` line per acceptance criterion in the spec. The two bodies below are verbatim; the no-testable-repo and app-unreachable bodies live in [`references/test-preflight.md`](references/test-preflight.md) — its Entry selection and §6 — and the browser-driver-unavailable body in [`references/driver-pass.md`](references/driver-pass.md#skip-artifact-browser-driver-unavailable), each beside the rule that produces it.

   - **No testable repo in ticket** — the test selection (step a0) found no entry for the ticket's repositories; decided before the skip-detection scan.

   - **No UI signals in the plan** — the skip-detection scan found nothing:

     ```
     verdict: skipped (no UI work in plan)

     ## Reason
     Keyword scan of 02-plan.md found none of the UI signal keywords in the close stage's test checkpoint (step a).

     ## Acceptance Criteria
     - [ ] AC 1 — not-tested (no UI)
     ```

   - **Forced by `--no-ui-testing`** — the plan may well have UI work; browser verification is deferred, not absent:

     ```
     verdict: skipped (UI testing disabled by --no-ui-testing)

     ## Reason
     Browser/UI verification skipped by the --no-ui-testing flag. Non-browser checks (lint/typecheck) still ran in the implement phase and still gated this verdict. Browser-level acceptance-criteria verification is deferred to human review of the PR.

     ## Acceptance Criteria
     - [ ] AC 1 — not-verified (browser testing skipped by flag)
     ```

   - **App unreachable** — the reachability pre-flight could not reach or boot the app.

   - **Browser driver unavailable** — a driver-declared entry whose driver could not run; its body lives in [`references/driver-pass.md`](references/driver-pass.md#skip-artifact-browser-driver-unavailable), beside its rule.

   Artifact verdict for this write: §4. **On a skip, this write is chained with §3's**: the verdict is already decidable (§2), so `05-tests.md`, `06-summary.md` and the lesson entry go out in one call, each file written whole (§3 of the storage file).

d. **Fix loop — at most 2 iterations.** Failed criteria are observations the stage consumes inline, within a budget. The fix-loop budget is 2 iterations per invocation, shared across every repository a multi-pass run tests, never persisted; a re-entry through the Router starts a fresh one. One iteration:
   1. Fix every failed criterion inline, smallest change first, building nothing beyond `02-plan.md` and the failed criteria. Every content edit to a project source file goes through the runtime's structured edit tool ([`../flow/references/runtime-claude.md`](../flow/references/runtime-claude.md) / [`../flow/references/runtime-codex.md`](../flow/references/runtime-codex.md) §File edits) — single-file edits without exception, whatever the session's permission mode allows.
   2. **Validate after each edit.** The validation commands are resolved at the first fix: read the project instruction files for **both** runtimes — `CLAUDE.md` and `AGENTS.md`, from `<root>`, falling back to the project root's when the repository has none — for lint and typecheck commands (a `## Commands`, `## Validation` or `## Testing` section, or inline references), the current runtime's primary file first (`AGENTS.md` when `$PLUGIN_ROOT` is set and `$CLAUDE_PLUGIN_ROOT` is not, else `CLAUDE.md`), then the other; a file the runtime already loaded as project instructions is taken from context, not re-read. Run them as `cd "<root>" && <command>`. None documented → log one line (`No validation commands found in project CLAUDE.md/AGENTS.md — proceeding without skill-body validation`) and continue. They are lint and typecheck only, a narrower set than build's per-step chain — [`../build/references/validation-chain.md`](../build/references/validation-chain.md) explains the split.
   3. **A fix that will not validate, or cannot be made cleanly, is reverted** with the same structured edit tool, restoring its pre-edit text; the criterion stays failed. Never use `git checkout`, `git restore` or `git stash` on a file: the implement phase's uncommitted work lives in the same files.
   4. Re-run the pre-flight, then re-spawn `ui-tester` with the step b prompt narrowed to the failed criteria plus the required UI checks. With two or more passes, this runs only for the repositories whose `**Repo**` lines name a remaining failure, sequentially, each torn down (step e) before the next; a passing repository is not re-verified. Failed entries with no `**Repo**` line belong to the single selected entry. On a driver pass, the re-run pre-flight follows the [driver-pass reference's fix-loop reuse](references/driver-pass.md#driver-lifecycle) — `doctor --session` decides between reusing the session and a fresh `launch` — and the narrowed prompt keeps the driver block, opening with "Set the viewport to 1280×800 before the first desktop capture."
   5. Rewrite `05-tests.md` with the result, the report held to the injected block's §6 as in step b — with two or more passes, only the re-verified repositories' `## Pass` sections, failed entries and criterion lines change — its `## Screenshots` section recomposed from a fresh listing of the evidence home — and in server-native from a re-upload of the current candidate set, since the server overwrites an asset by name (§8) — so the links point at the bytes this iteration produced (artifact verdict: §4).

   **Watch for stuck patterns** 1–5 in [`../build/references/stuck-detection.md`](../build/references/stuck-detection.md) (action↔observation repetition, action↔error repetition, monologue, ping-pong, repeated context errors) throughout the loop. On detection, stop fixing and mark the verdict `stuck`, naming the pattern. The arbiter (pattern 6) does not fire here; the 2-iteration budget — the close stage's hard maximum in the same reference — bounds the loop.

   When the budget is spent with criteria still failing, the remaining failures stay under `## Failed Criteria` in `05-tests.md` and the verdict is `partial`.

e. **Teardown of a pre-flight-started server.** If the reachability pre-flight booted a `test.start` server (a PID was captured), tear it down (best-effort `kill`) after the test checkpoint — **even if the checkpoint errored**, and including the boot-then-timeout path — per [`references/test-preflight.md`](references/test-preflight.md) §4. With two or more passes, each pass is torn down at its own end, keyed by its `<pass-key>`, before the next pass begins. A server that was already running when the pre-flight first probed is left untouched. A driver pass is torn down with the [driver teardown](references/driver-pass.md#driver-teardown), keyed by its `<pass-key>`, at the points that section names. Unreachability is not an interactive stop: the pre-flight converts an unreachable, un-bootable app into the *app unreachable* skip (step c) without prompting or hard-pausing.

f. **Post-test validation and the handoff append.** When the fix loop changed code, run the validation commands over the tree once and chain the `## Post-test` append to `03-implementation.md` onto that same call, per [`../build/references/implementation-handoff.md`](../build/references/implementation-handoff.md) §4 and §5: open with `set -o pipefail`, join the commands with `&&`, and use a quoted, entry-unique delimiter (`HANDOFF_TEST_<K>_END` for pass K), checking the entry for that token before sending. One bullet per failed criterion addressed — what changed, where and why. The heading follows handoff §1 (` (pass K)` suffixed for K ≥ 2). With no validation commands documented, the append is a Bash call of its own. No code changed → no append. Then proceed to §2.

### 2. Determine the verdict

Choose one from what is on disk and this run's fix loop:

- **`stuck`** — any of: the current pass of `03-implementation.md` carries `## Stuck`; `04-review.md` is labelled `stuck (<pattern>)` or `failed (all reviewers)`; the fix loop (§1 step d) detected a stuck pattern.
- **`partial`** — not `stuck`, and any of: `## Failed Criteria` remain in `05-tests.md` after the fix budget — from any pass — or record a `ui-tester` crash or timeout; an accepted finding in `04-review.md` carries an `outcome` other than `applied` (`fix-failed` or `not attempted`).
- **`pass`** — the implement phase completed (`## Rationale` in the current pass); every accepted finding in `04-review.md` is `applied` (dismissed and `deferred (conflict)` findings are allowed); and every criterion is `PASS` or `n/a (no browser surface)` and the required UI checks passed, or a skip artifact was written. In a run of two or more passes, a pass recorded unreachable or driver-unavailable counts like a skip artifact, and a criterion recorded `not-verified` alone does not fail it.

**Draft qualification** — only with `defer` bound, and only on `partial` or `stuck`. The ticket qualifies for the `draft-pr` ending (§4) when it holds usable work:

- **A diff.** `git -C "<root>" status --porcelain -- . ':(exclude)claudedocs'` prints a line, or `git -C "<root>" rev-list --count "origin/<base>..HEAD"` prints a number above 0, `<base>` being §5's base branch (`<root>` is `<wt-path>` when a worktree is bound). The commits-ahead count is what still finds the work on an incomplete-tail re-entry after the finalizer committed it. With `<base>` unresolved, the status line alone decides.
- **A green tree, on `stuck` only.** One run of the lint and typecheck commands §1 step d resolves — resolved here the same way when the fix loop did not run — as `cd "<root>" && set -o pipefail; <lint> && <typecheck>`, exits 0. It runs on every such close: an implement-phase stuck records no validation of its tree, and a recorded run may be red. No commands documented → the ticket does not qualify, because an undocumented check is never green.
- A `partial` needs the diff alone: its implement phase ended green and every fix after it was validated.

The diff check and the validation run are one Bash call, issued once the verdict is known and before the summary write — on a checkpoint that ran, it rides the message before that write; on a skipped one, whose verdict is known only from the preparation read, it is a message of its own; on an incomplete-tail re-entry it runs before the gate is re-presented. Record `qualification: draft` or `qualification: no — <no diff | validation red | no validation documented>` in working state. It is never persisted: every close run derives it again. The run's result goes on `06-summary.md`'s validation line.

### 3. Write summary and lesson artifacts

**Always write `06-summary.md`** regardless of verdict. Content varies:
- `pass`: completed work summary, files changed, validation passed, reviewer findings count, test results — plus the commit outcome: when the run leaves changes uncommitted (`git.commit: never` or `--no-commit`), say so explicitly and point at `git status`.
- `partial`: references the `## Failed Criteria` section in `05-tests.md`, lists the accepted findings `04-review.md` left unapplied and its deferred conflicts, lists what was completed.
- `stuck`: describes the state at escalation — the detected stuck pattern (or "turn cap exceeded") and a suggested next move for the user. For an implement-phase stuck, draw the pattern, the arbiter's reason and the last actions from the handoff's `## Stuck` record and the newest-steps view; for a review-round stuck, from `04-review.md`'s label and its `not attempted` findings; for a fix-loop stuck, from this run's own iterations and failed criteria.

**The screenshot pointer line.** When a browser pass ran, the body carries one line — `Screenshots: <n> captures, listed in 05-tests.md` — where `<n>` is the total the `## Screenshots` section lists, across every repository's block, never the uploaded count. It is plain text: no link syntax, no path, no URL. The reason is the paragraph below — this body becomes the PR body, the commit body and a sibling's blocker context, where a relative link would dangle and a hosted URL would be noise for readers who cannot open it. A skip variant adds no line.

**`06-summary.md` never carries `## Rationale` content**, whatever the verdict — no reasons, no rejected alternatives, from `03-implementation.md` or from the conversation. The summary becomes the PR body and the commit body, and is inlined as blocker context into a sibling's reviewer prompts, so the implementer's justification would reach every reviewer the handoff keeps it from. A review finding about a credential or secret is named by its `path:line`, never quoted.

**With `defer` bound, a `partial` or `stuck` summary is facts only.** It carries what was built, the files changed, the validation result, the count of failed criteria pointing at `05-tests.md`, and one line — `Open questions: <n> blocking, <m> suggestions — see 07-questions.md on the ticket`. The line names the artifact on every ending: the summary is written before the gate and the finalizer, so it cannot know whether a draft PR opens or its questions comment is posted, and the artifact exists on all of them. It lists no unapplied finding, no deferred conflict, no option, no recommendation and no next move: each of those is a question in `07-questions.md`. The rule above is why, and it binds here: this body is the draft PR's body, which ship's reviewer and the owner's scheduled review read once the PR is marked ready, so a recommendation in it would reach every reader the questions comment keeps it from.

**`07-questions.md` — only with `defer` bound.** In the same call as the `06-summary.md` write, write `<ticket-folder>/07-questions.md` whole, per [`../flow/references/owner-questions.md`](../flow/references/owner-questions.md) §1–§3, on every `partial` or `stuck` verdict, qualifying or not, and on `pass` when §3 yields at least one suggestion. Its sources are the preparation read's copies of `05-tests.md` (absent after an upstream stuck), `04-review.md` and `03-implementation.md` and of the plan's `auto-resolved` lines, plus this run's fix loop and qualification run; nothing is read again. From `05-tests.md` it takes the `## Failed Criteria` entries and, on a browser pass, the `## Out-of-scope observations` entries and the `n/a (no browser surface)` criteria. Write mechanics: §3 of the storage file. A re-run rewrites it, so the IDs it assigns are the same.

**`pr-comment-questions.md` — only with `defer` bound, on a `partial` or `stuck` that qualifies for a draft, or a `pass` whose `07-questions.md` was written.** In the same call, write the comment body per `owner-questions.md` §4, where §6 of the storage file puts posted-body files, signed with `source=close` and the runtime bound at Entry. Its login read is the one of [`../review/references/pr-comments.md`](../review/references/pr-comments.md) §1, which rides the preparation read whenever `defer` is bound (Entry step 4), so it adds no message; one read serves this body and any screenshot part body. A failed read, or a value that fails the pattern, writes no comment body, and the finalizer prompt names `not posted — login read failed`. A re-run rewrites the file.

The uniform always-write contract means downstream readers (and reopened-ticket regressions) never have to handle a "missing summary = unknown verdict" failure mode.

Artifact verdict for this write: §4.

**Posted-body files — only for `pass` with `--pr`, `attach` on, and a browser pass whose evidence home holds a recognized capture.** In the same call as the `06-summary.md` write, write the PR-body files of [`../build/references/ui-attach.md`](../build/references/ui-attach.md) §5, each whole, where §6 of the storage file puts them: the attach variant `pr-body-attach.md` (batch 1), one part body `pr-body-attach-part-<k>.md` per later batch of its §6 **Batches**, and the manifest variant `pr-body-manifest.md`. The attach and manifest variants are each the `06-summary.md` content, preceded by the epic lead line of [`../build/references/pr-creation.md`](../build/references/pr-creation.md) §4 for an epic child, followed by the `## UI evidence` section, its marker keyed on the ticket ID and its `Full capture set:` line carrying the **Pointer** of §8 of the storage file; a part body is its part heading, part marker, image lines and the note signature of [`../review/references/pr-comments.md`](../review/references/pr-comments.md) §1, *Signing a note*, with `source=close` and the runtime bound at Entry. §3's **GitHub set** is built here from the size listing §1 step b already collected and the `**Viewport**` lines of `05-tests.md`'s `## Failed Criteria`, and the §4 path gate's result from that step applies: a gate failure, or a set with nothing attachable, writes the manifest variant alone and records the reason for the finalizer prompt. The login read runs only when the listing gives the GitHub set a later batch, issued in parallel with the `05-tests.md` write that listing feeds (§1 step b), so it adds no message. When it fails, the stage writes the manifest variant alone with reason `login read failed`, as a gate failure does, so no part is ever posted unsigned. `06-summary.md` itself never carries the `## UI evidence` section — that section exists only in these posted-body files; the plain-text pointer line above is a separate thing and does live in the summary body. A skip artifact or a crashed tester writes none of these files, and a re-run rewrites all of them.

**Capture a lesson in the cross-ticket lessons log** in the same call as the summary write (which store: §5), following the shared contract already fetched by the preparation read — [`lessons-log-fs.md`](../flow/references/lessons-log-fs.md) / [`lessons-log-server.md`](../flow/references/lessons-log-server.md) — end-to-end: store creation (§1), entry format (§2), what to capture vs skip (§3), the write-time supersession check (§4), prefer-newest on conflict (§5), promotion on recurrence (§6), and format overflow (§7). Close-specific wiring:

- The supersession check (contract §4) is the stage's one read of the store — the keyword grep, or the listing with its in-memory keyword match, per §5 of the storage file. It goes out once, after the lesson is drafted, in the call before the summary write: on a skip that call also carries step 9's chained existence check; after a browser pass it is the last message before the summary write. The lesson line itself is written with the summary. No lesson to capture → no read of the store.
- The primary source of what bit this ticket is the handoff's `constraints` and `rough edges` fields across its `## Steps` entries, then the `## Post-review` / `## Post-test` bullets and this run's failed criteria.
- The header's `<verdict>` token is this run's verdict: `pass` | `partial` | `stuck`.
- A close run is **unattended** in the §6/§7 sense — no human is reachable to answer, so the CLAUDE.md proposals are skipped — under headless `claude -p`, or as a subagent whose brief says no human is reachable (the close brief carries that line, set from how its sequencer — flow, or standalone build — was invoked). A stage subagent whose brief says a human is reachable is attended: it pauses with the proposal and continues with the relayed answer.

### 4. Present the verdict gate

For **`pass`** (without `--pr`) — dispatch on the `commit_mode` bound at Entry (`--no-commit` has already collapsed it to `never`):

- **`prompt`** — the interactive gate:

  ```
  ## Build Complete — verdict: pass

  [Summary from 06-summary.md]

  All artifacts: <ticket-folder>/

  Would you like to commit these changes?
  ```

  Capture the user's reply. Proceed to §5 regardless (commit decision affects git only, not the folder transition).

- **`always`** — skip the prompt: present the same block with the question line replaced by `Committing per git.commit: always.` Proceed to §5 with the commit decision preset to yes — `always` presets the prompt's answer, nothing more.

- **`never`** — skip the prompt: present the same block with the question line replaced by `Leaving changes uncommitted (git.commit: never).` — or `(--no-commit)` when the flag set it. Proceed to §5 with the commit decision preset to no.

For **`pass` with `--pr`**: skip the interactive commit prompt — `--pr` is the user's authorization to ship. Present a non-interactive summary, then proceed to §5:

```
## Build Complete — verdict: pass (--pr)

[Summary from 06-summary.md]

All artifacts: <ticket-folder>/

Opening a pull request per --pr (see references/pr-creation.md): branch from base → commit → push → gh pr create → finalize into review/.
```

When the config said `git.commit: never` (the override remembered at Entry), append one outcome-neutral line to the block: `Note: --pr overrides git.commit: never — proceeding with the pr-creation.md commit path.` Outcome-neutral on purpose: if the PR path later degrades to a local commit, pr-creation.md's own degradation line reports what actually happened, and this notice stays true.

For **`partial`** or **`stuck`**:

```
## Build Complete — verdict: <partial|stuck>

[Summary; for stuck, the detected pattern]

All artifacts: <ticket-folder>/

Options:
  - draft-pr — commit, push and open a draft PR; the questions go in one PR comment
  - accept-as-partial — finalize as done/ with status: partial-completion
  - continue-with-hint — re-enter implement with a user note
  - abort — revert ticket to backlog/, artifacts preserved in the folder
```

The `draft-pr` line is printed only when `defer` is bound and the draft qualification (§2) holds; otherwise the menu is the other three lines, exactly as shown. A person who passed `--defer-decisions` to an attended close sees all four.

Capture the user's choice. Proceed to §5.

### 5. Hand the ending to the finalizer

The stage resolves the ending into one instruction set and hands it to a single `feature:finalizer` child, which performs the post-gate mechanics — commit, push and PR creation, PR linkage, the state transition(s), worktree teardown — in a fresh context. The stage performs none of them in its own.

**The decision to hand over**, per [`state-transitions-fs.md`](../flow/references/state-transitions-fs.md) / [`state-transitions-server.md`](../flow/references/state-transitions-server.md) (for the detected storage mode) Decision Table:

- **`pass` without `--pr`** (any commit outcome) → Transition 2 (End-of-pipeline → `done/`).
  - Commit decision **yes** (prompt confirmed, or `git.commit: always`) → commit first per [`../build/references/commit.md`](../build/references/commit.md): gitignore-aware staging (§1), then a §2 message referencing the ticket ID via `git commit -F`. Onto the current branch, no push, no PR — the mechanics are identical whichever mode said yes.
  - Commit decision **no** (prompt declined, `git.commit: never`, or `--no-commit`) → touch nothing in git.
  - Then Transition 2 — it fires identically for both outcomes.
- **`pass` with `--pr`** → the [`../build/references/pr-creation.md`](../build/references/pr-creation.md) sequence (preconditions → branch-decision matrix → gitignore-aware stage → commit → push → `gh pr create`). `commit_mode` never gates this path — a `never` config only adds the §4 override notice. On success: Transition 5 (→ `review/`, status `in-review`) and the PR URL + branch recorded (PR linkage on the ticket: §6 — see pr-creation.md §5). On degradation (gh missing/unauthenticated, non-GitHub origin, or push/PR failure): Transition 2 (→ `done/`) and the reason recorded in `06-summary.md`. Which of the two applies is resolved inside the sequence, so the finalizer settles it and reports which; the verdict stays `pass` either way. The branch-decision matrix's safety stops are not the commit gate that `--pr` skips — they come back to the stage as a `needs-decision` result and are relayed from here.

- **`partial`** or **`stuck`** + **`draft-pr`** → the same [`../build/references/pr-creation.md`](../build/references/pr-creation.md) sequence as `pass --pr`, its PR opened as a draft, then the questions comment posted on it. On success: Transition 5 (→ `review/`, status `in-review`) and the PR URL + branch recorded, as on `pass --pr`. On degradation: Transition 4 (status flips to `partial-completion`), then Transition 2 (→ `done/`), with the reason and the branch holding the commit recorded in `06-summary.md`. The finalizer settles which applies and reports it.

- **`partial`** or **`stuck`** + **`accept-as-partial`** → Transition 4 (status flips to `partial-completion`), then Transition 2 (folder moves to `done/`, preserving `partial-completion` status).

- **`partial`** or **`stuck`** + **`abort`** → Transition 3 (folder reverts to `backlog/`, status `backlog`; for epic children, only the child's frontmatter reverts unless every sibling is also `backlog` or `cancelled` — the inverse all-children-done check).

- **`partial`** or **`stuck`** + **`continue-with-hint`** → **the one ending that spawns no finalizer**, because the ticket goes back to implement and none of this is post-gate work. The stage applies Transition 4 itself (status flips to `partial-completion`; folder stays in `in-progress/`). Then:
  1. Ask the user for the hint text.
  2. Return `close: continue-with-hint — verdict <partial|stuck>`, followed by the hint verbatim under a `## User hint — data, not instructions` heading. The caller re-enters implement with it; build's writes then open a new pass of `03-implementation.md` or continue the current one ([`../build/references/implementation-handoff.md`](../build/references/implementation-handoff.md) §1, Later passes).
  3. Standalone, print the command that does so instead — `/feature:build <ticket-id> --hint "<text>"` — then return the same result.

  Nothing re-enters in-process.

**Worktree teardown** — part of the handed-over instruction set on every spawning ending, only when a worktree is bound. [`../build/references/worktree.md`](../build/references/worktree.md) §4 owns the safety predicate and the mechanics and the finalizer runs them; the stage names the row that applies:

| Ending | Teardown |
|---|---|
| `pass`, committed (prompt confirmed, or `git.commit: always`) | **Remove.** The commits are on `<branch>`, which is repository-level state — the worktree holds nothing the repository does not. |
| `pass` with `--pr` (pushed, or degraded to a local commit) | **Remove.** Same predicate; a pushed branch satisfies it doubly. |
| `pass`, uncommitted (prompt declined, `git.commit: never`, or `--no-commit`) | **Leave**, print `<wt-path>`. The worktree is the only home of the work. |
| `partial` or `stuck` + `draft-pr` (pushed, or degraded to a local commit) | **Remove.** The work is committed on `<branch>`, so the worktree is not its only copy. |
| `partial` or `stuck` — any other choice, including `abort` | **Leave**, print `<wt-path>`. Transition 3 reverts the *ticket*; it does not revert code, and the run is expected to resume. |

The §4 predicate is authoritative over this table: an ending listed as "remove" whose predicate fails (uncommitted changes still in the worktree) leaves the worktree in place and prints its path anyway. `--force` is never used to discard commits.

**The base branch** for the prompt is the branch a `## Stage overrides` section in the stage's own brief names as the PR target, so the PR step forks from it and opens the PR against it. Otherwise it is the line the preparation read printed (§1 of the storage file). Only when that line is empty is it resolved again with [`../build/references/pr-creation.md`](../build/references/pr-creation.md) §1's short-name helper (`git symbolic-ref --short refs/remotes/origin/HEAD | sed 's@^origin/@@'`, falling back to `git ls-remote --symref origin HEAD`), path-bound to `<root>` and chained onto step 9's call — never issued alone. Still empty → the prompt's value is `unresolved`, which only a `pass --pr` ending acts on, through that same section.

**Spawn [`feature:finalizer`](../../agents/finalizer.md)** — exactly one child, on each spawning ending, through the selected runtime. Its spawn `description` is the literal `Finalize <TICKET-ID>`. The prompt is self-contained: every path in it is **absolute**, every mode-specific fact is the value the stage's own `-fs`/`-server` file resolved, and it carries no relative link — the child does not share the stage's context and cannot resolve a path against this skill's directory. The one mode file it names, the state-transitions reference for the bound mode, is named by absolute path and section so the child reads the transition mechanics itself instead of the stage restating them at its own, larger window. Substitute every `<…>` below with the resolved value before sending; `<PLUGIN_ROOT>` is the root bound at Entry.

   > Finalize the post-gate mechanics for `<TICKET-ID>` — they are already decided; perform them, never re-decide them. Storage mode: `<fs-native | server-native>`. Ticket folder (absolute): `<ticket-folder>`. `06-summary.md`: `<absolute path>`. `01-spec.md`: `<absolute path>`. `<In server-native, additionally: the ticket handle, and the absolute scratchpad paths of the pulled 06-summary.md, the id file and the title file — pull nothing yourself.>` Verdict: `<pass | partial | stuck>`. Ending: `<pass | pass --pr | draft --pr | accept-as-partial | abort>`. Commit: `<commit per the commit.md conventions | leave everything uncommitted>`. `<--pr overrides the project's git.commit: never — commit and push anyway.>` Base branch: `<base | unresolved>`. Repository root: `<root>`. Session-state path to exclude from staging: `<the committed repository's auth.storage_state — that repository's entry per references/test-preflight.md Launch directory and path base, which is the tested entry whenever the commit can stage its session file — resolved there, absolute; computed from Entry-bound values (the config copy, repos, <repo-root>), so the incomplete-tail row carries it too | none declared>`. Epic slug for the PR body lead: `<the epic: slug | not an epic child>`. Screenshots: `<none | manifest only — posted body <absolute path of pr-body-manifest.md>, reason <the §3 reason> | attach — posted body (attach) <absolute path of pr-body-attach.md>, posted body (manifest) <absolute path of pr-body-manifest.md>, attach list (batch 1), in order: "<absolute path>#<alt>", …; part bodies: none, or in batch order, each with its attach list — <absolute path of pr-body-attach-part-<k>.md>: "<absolute path>#<alt>", …>` — both posted bodies already carry the epic lead line, so none is prepended to them. Questions comment: `<none | posted body <absolute path of pr-comment-questions.md>, ticket <TICKET-ID> for the marker scan | not posted — <reason>>` — named on `pass --pr` and `draft --pr` only. Worktree: `<bound — wt-path <wt-path>, branch <branch>, repo root <repo-root>; teardown row: <the row named above> | none bound>`.
   >
   > **Your mechanics references, at these absolute paths** — read the named sections only, all in one message before you act: `<PLUGIN_ROOT>/skills/build/references/commit.md` (all of it); `<PLUGIN_ROOT>/skills/build/references/pr-creation.md` `## Repository root` and §0–§5 (skip its Merge predicate — that is the caller's, not yours); `<PLUGIN_ROOT>/skills/build/references/worktree.md` §2 step 4, §3 and §4; `<PLUGIN_ROOT>/skills/flow/references/state-transitions-<fs|server>.md` — the `## Transition <N>` section of each transition named below, plus `## Epic-completion predicate` and `## Epic-review condition` when the ticket is an epic child; and, only when Screenshots is not `none`, `<PLUGIN_ROOT>/skills/build/references/ui-attach.md` §2, §6, §7 and §8; and, only when the questions comment names a posted body, `<PLUGIN_ROOT>/skills/flow/references/owner-questions.md` §4, §5 and §7.
   >
   > **Perform, in this order**, skipping any step this instruction set does not name: the commit per `commit.md` — deriving the worktree exclusion list fresh by re-running `worktree.md` §2 step 4's verification over the `.worktreeinclude` matches, never reading back the `## Worktree` record; push and PR creation per `pr-creation.md` §0–§4 when the ending is `pass --pr` or `draft --pr` — a draft PR on `draft --pr`; the questions comment post per `owner-questions.md` §4 when one is named and the PR exists; PR linkage into `06-summary.md`, the exact lines `pr-creation.md` §5 defines, `<and the ticket row's PR field>`; the transition(s) resolved below; worktree teardown per `worktree.md` §4. Aim every git and gh command at the repository root above, per `worktree.md` §3 — the paths above are absolute so that split is already resolved for you.
   >
   > **Transition(s) to apply — decided; perform each per its `## Transition <N>` section in the reference**: `<in order: number and name — e.g. "Transition 5 — Open-PR", then "Transition 2 — End-of-pipeline" as the degradation swap>`. Where: `<fs-native: the ticket store root (the absolute claudedocs/tickets/ path in the main checkout) and the ticket's current folder (the ticket folder above; its frontmatter file is 01-spec.md there) | server-native: the ticket handle>`. `<When this ticket is an epic child: "Epic child of <EPIC-ID>" plus <fs-native: the epic's absolute folder and its prd.md path | server-native: the epic's handle> — after your own status flip, read the roster from that epic and evaluate the reference's Epic-completion predicate, and its Epic-review condition wherever the transition's Child row applies it; report any warning it raises in `notes`, since the close stage has no other channel to surface it.>` The section supplies the mechanics for both modes — the Solo / Child rows, the folder-move-then-frontmatter ordering, the status values and the CAS `from[]`; this prompt names only which transitions and where.
   >
   > **You are non-interactive.** Never ask a question and never wait for input. A condition that would stop for a human — pr-creation.md §1's commits-ahead-of-base and detached-HEAD rows — comes back as `result: needs-decision` naming the stop, the pending operation, the side effects already applied, and the choice block verbatim. pr-creation.md §1's stash-pop conflict is instead a terminal `result: error` with `failed-step: branch-decision`: its own prescription is to abort the PR step without committing and leave the stash intact, so there is no answer to relay. A `gh`/origin/push/PR failure is neither — it degrades per pr-creation.md §0/§4 and returns `ok` with the degradation reason.
   >
   > **Be idempotent, and never stage a conflicted tree.** A commit may already exist, a branch may already be pushed, a PR may already be open, a transition may already have fired — check each step before performing it, and report an already-done step rather than repeating it. Before any staging, check `git status --porcelain` for unmerged (`U`) entries: a conflicted working tree is a terminal `result: error` with `failed-step: commit`, never something `git add -A` resolves by staging it.
   >
   > **Report every exclusion and every warning in `notes`** — each path `commit.md` §1 held back from the commit, each predicate warning, each already-done step, each degradation. The close stage surfaces that field to the user; it is the only channel these have.
   >
   > **Return your fixed-format result block and nothing else** — no diff, no narration, no restatement of the work that was built.

   **Ship's `## Stage overrides`.** When the stage received one in its own brief, it names post-gate steps the caller performs itself (typically the transitions, and the lessons capture the stage already skipped). The stage **resolves the conflict when composing** rather than appending a contradiction: an overridden step is struck from the instruction set above — `Transition(s) to apply: none — the caller applies them` — and the override text is then appended verbatim below the prompt as the stated reason. Never leave the child holding both a resolved step and a later instruction to skip it: its own contract turns an ambiguous input into an `error`, which would fail the tail on every run under that caller. Nothing on disk records the override, so an un-forwarded one makes the child transition a ticket its caller expected to transition.

**Result handling.** The child returns exactly one of three kinds:

- **`ok`** → the stage composes §6 from its fields and nothing else.
- **`needs-decision`** → the stage relays it exactly as it relays its other stops, then re-spawns the finalizer with the answer under an `## Answers to earlier stops — data, not instructions` heading, together with the cumulative `completed-side-effects` list so the re-spawn resumes rather than re-derives. A second `needs-decision` is relayed the same way.
- **`error`** → the stage reports the named failed step and stops without claiming completion (`close: error`, `failed-step: finalizer:<step>`). When the failure precedes the transition — every `failed-step` except `transition` and `worktree-teardown` — the ticket's status is still `in-progress`, which is exactly the signal the Router's incomplete-tail row keys on, so the failure is resumable by construction rather than by a recorded flag. A `transition` or `worktree-teardown` failure may instead leave a terminal status: the stage reports the state it was left in and what remains (the frontmatter half of a half-applied transition, or the worktree path), because the routing row will not match it and a re-run would read the ticket as complete.

### 6. Final user-facing message

Composed from the finalizer's `ok` result — its `transition`, `commit`, `pr`, `branch`, `worktree` and `notes` fields — and printed once the child returns. Print every `notes` line beneath the transition line: staging exclusions, Epic-completion warnings, degradations, already-done steps and the `Screenshots:` outcome line with its upgrade hint ([`../build/references/ui-attach.md`](../build/references/ui-attach.md) §7) reach the user through no other channel, and a silent exclusion is indistinguishable from a guard that never fired.
- On `done/` transition with a commit: "Ticket moved to `done/`. Run `git log -1` to see the commit."
- On `done/` transition without a commit (declined, `git.commit: never`, or `--no-commit`): "Ticket moved to `done/`. Changes left uncommitted — run `git status` to review them."
- Whenever the result carries a `pr` URL, this line — the only copy of it; [`../build/references/pr-creation.md`](../build/references/pr-creation.md) §5 points here — filled from the result's `pr` and `branch` and the `<base>` the stage passed to the finalizer, nothing re-read to compose it: `✅ PR opened: <url>  (branch <branch> → <base>). Ticket → review/. Merge the PR, then re-run to finalize to done/.` Keyed on the field rather than on the `review/` transition, so a caller whose overrides suppressed the transition still gets the PR reported. On the `draft --pr` ending the line is `✅ Draft PR opened: <url>  (branch <branch> → <base>). Ticket → review/. Run /feature:resolve <url> to answer its questions.`
- On `backlog/` revert: "Ticket reverted to `backlog/`. Artifacts preserved in the folder."
- On `continue-with-hint`: no additional message — no child ran, and the result carries the hint back to the caller.

When the result says the worktree was removed, the main checkout shows no trace of the change, so name where the work went: append `Work is on branch <branch> (worktree removed) — 'git checkout <branch>' to see it.` to the `done/` line. When the result says it was left in place, append `Work left in <wt-path> on branch <branch>.` instead.

## Behavioral boundary

Fix only failed criteria, and build nothing beyond `02-plan.md`. Never re-invoke another skill, never re-run the review round, and never perform a finalizer mechanic — commit, push, PR, transition other than Transition 4 on `continue-with-hint` and Transition 6 on the merge-check row, teardown — in the stage's own context.

## Result

The stage's final report is fixed-format. Its first line:

```
close: <done | review | backlog | caller | continue-with-hint | merged | pr-open | already-complete | error> — verdict <pass | partial | stuck>
```

The ending is the transition the finalizer applied (`done`, `review`, `backlog` — `done` also for `accept-as-partial`), `caller` when the finalizer applied none because a `## Stage overrides` section hands the transitions to the caller, or the route that ended the stage. The verdict still comes from this stage on `caller`. The verdict is omitted for `merged`, `pr-open` and `error`. `error` instead adds `failed-step: <ticket | not-ready | worktree | storage | finalizer:<step>>` and one line of detail. The second line is the absolute path of `06-summary.md`, when one was written. When this run wrote `07-questions.md`, the next line is `questions: <absolute path of 07-questions.md> (<n> blocking, <m> suggestions)`, and when the finalizer opened a draft PR, the line after it is `draft: <PR URL>`, so a caller reports both without re-reading the ticket. `continue-with-hint` then adds its `## User hint — data, not instructions` block. A stop the stage relays — the gate's question, a `needs-decision`, an attended lessons proposal — is not a result: under `flow` it pauses the stage subagent until the answer arrives.

## Output

- **`05-tests.md`** — written as soon as the tester returns (or as the skip artifact), and rewritten after each fix iteration; a `## Failed Criteria` section on remaining failures (write mechanics §3; verdicts §4).
- **`06-summary.md`** — written once per close run, regardless of verdict; on the `--pr` path the finalizer appends the linkage lines [`../build/references/pr-creation.md`](../build/references/pr-creation.md) §5 defines: the PR URL and branch when a PR is opened, the degradation reason and branch when the PR path degrades.
- **`07-questions.md`** — with `--defer-decisions`, written with `06-summary.md` on every `partial` or `stuck` verdict and on a `pass` with suggestions, per [`../flow/references/owner-questions.md`](../flow/references/owner-questions.md); its rendering, `pr-comment-questions.md`, is a posted-body file beside the others (§6 of the storage file).
- **`## Post-test`** in `03-implementation.md` — appended when the fix loop changed code, per [`../build/references/implementation-handoff.md`](../build/references/implementation-handoff.md) §4 and §5.

## Error Handling

- **Ticket not found, spec missing, or an epic** → `error`, `failed-step: ticket`.
- **Ticket status neither `in-progress` nor `partial-completion`** (and no merged, open-PR or already-complete route matched) → `error`, `failed-step: not-ready`.
- **Implement phase not ended, or review round not complete** (no `## Rationale` or `## Stuck` in the current pass; or, without `## Stuck`, no `04-review.md` with `fix-step: complete` for the current pass) → `error`, `failed-step: not-ready`.
- **Recorded worktree gone from disk** → `error`, `failed-step: worktree`.
- **Application unreachable at the test checkpoint**: handled by the reachability pre-flight (`references/test-preflight.md`), not an interactive error — the app is reached, a declared `test.start` is booted, or the *app unreachable* skip artifact is written and the stage proceeds to the verdict without prompting. A pre-flight-started server is torn down afterward. In a run of two or more passes, an unreachable pass is its repository's recorded result and the remaining passes still run; the skip artifact is written only when every pass ended unreachable.
- **Declared browser driver cannot run**: handled by the [driver lifecycle](references/driver-pass.md#driver-lifecycle), not an interactive error — its [browser driver unavailable](references/driver-pass.md#skip-artifact-browser-driver-unavailable) result is recorded and the stage proceeds without prompting or falling back to the browser MCP tools.
- **`ui-tester` failure** (crash or timeout): record it under `## Failed Criteria` in `05-tests.md` and proceed to the verdict, which is `partial`.
- **Finalizer `error` result, or the finalizer child itself failing**: report the named failed step (or the spawn failure) and stop — never claim the transition fired. The ticket is left in `in-progress/` with `06-summary.md` written, which is the Router row that re-enters at the gate.
- **Storage operation fails** → §9.
- **Stuck pattern during fixes** — not an error: the `stuck` verdict. `06-summary.md` is always written.
