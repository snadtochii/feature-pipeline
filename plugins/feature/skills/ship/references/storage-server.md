# Ship — server-native Storage Mechanics

Canonical logic for ship's storage-touching steps in server-native storage mode. Read when the storage mode detected at ship's SETUP per [`../../flow/references/storage.md`](../../flow/references/storage.md) is server-native — an fs-native run never needs this file. Referenced by `ship`, and by [`parallel-walk.md`](parallel-walk.md) / [`reviewer-prompt.md`](reviewer-prompt.md) / [`ui-verification.md`](ui-verification.md) on ship's behalf. Operations named below are defined in [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md); sections are numbered so the skill body and its references cite `§N`. Every `pipeline_*` call passes `project_id` verbatim from the `project:` UUID bound at ship's SETUP — never resolved from a name ([`../../flow/references/storage-server.md`](../../flow/references/storage-server.md)). Subagent briefs inline the text §3 resolves — a subagent never reads this file.

## §1 Ticket metadata and roster

Read ticket metadata reads the ticket row: `kind`, `status`, `parent_id`, `blocked_by`. The row has no `repos` field, so every run is one lane, whose repo path is the project root — there is nothing to partition on — and the end-of-run UI pass takes [`test-preflight.md`](../../close-stage/references/test-preflight.md) Entry selection's rows for a ticket without `repos:`, applied per [`ui-verification.md`](ui-verification.md) step 0: the flat `test:` block when present. An **epic's roster** is derived: `pipeline_list_tickets` filtered client-side to rows whose `parent_id` is the epic's ID; every listed row is materialized (a child exists only once created), so nothing is skipped.

**Not found or unreadable.** `pipeline_get_ticket` reporting no such ticket is SETUP step 1's `ticket not found`, with no question to the user; any other tool failure stays a run stop.

**Merged test.** SETUP step 2 decides an unselected `in-review` sibling blocker with the merged-sibling commands of [`ticket-resolution-server.md`](../../flow/references/ticket-resolution-server.md) Step 6, as written there, except for how the URL reaches its temp file: ship holds no `Write`, so the blocker row's `pr_url` goes into a `mktemp -d` file through a single-quoted heredoc whose fresh nonce delimiter is verified absent from the value, then is loaded and checked the same way. The lane's `<repo-path>` is the `<build checkout>`, and `origin/<the branch SETUP step 2 names for the dependent>` takes the place of `HEAD`. Exit 0 is met; anything else fails closed.

## §2 Lessons store

The store is the lesson rows. Consume it per [`../../flow/references/lessons-log-server.md`](../../flow/references/lessons-log-server.md) §8 — `pipeline_list_lessons` plus the same subject-keyword match in memory, pulling only the matched entries. Each ticket's lessons write applies that contract's §4–§5 (supersession scan, merge-in-place, prefer-newest) with `pipeline_list_lessons` for the scan and `pipeline_add_lesson` / `pipeline_update_lesson` for the writes, one candidate at a time, and lesson text travels only as tool arguments.

## §3 Ground truth in subagent briefs

Four placeholders in the brief templates resolve here; the orchestrator fills them immediately before each spawn.

- **`<TICKET_ARG_BLOCK>`** — the ticket's identity is its **bare ticket ID**; the orchestrator pulls the frontmatter-free `01-spec.md` body via `pipeline_get_artifact` and inlines it into the brief (there is no spec file to point at). The bare ID is also flow's ticket argument: resolution is a server round-trip independent of the worker's cwd, and the worker's stage skills read and write artifacts through the pipeline tools (per-ticket rows, so concurrent workers never collide and nothing is written into the checkout's tree).
- **`<GROUND_TRUTH_BLOCK>`** — the orchestrator pulls the frontmatter-free `01-spec.md` body via `pipeline_get_artifact` and the matching lesson rows via `pipeline_list_lessons` (subject-keyword match in memory, per the lessons contract §8 — only the matched entries, never the full store), then fills the reviewer template's placeholder with:
  ```
  GROUND TRUTH is the ticket spec, inlined below — judge the diff against it.
  --- SPEC (01-spec.md) ---
  <spec body>
  --- END SPEC ---
  Carry-forward gotchas from prior tickets (pre-matched to this ticket's areas; may be empty):
  <matched lesson entries, one per line>
  ```
  These are neutral ticket inputs (spec + lessons), not the implementer's narrative — inlining them preserves bias isolation.
- **`<AC_SOURCE_BLOCK>`** — the `ui-tester` brief carries the acceptance-criteria section of the spec body the orchestrator already pulled, inlined.
- **`<STATE_CLAUSE_BLOCK>`** (worker briefs) — "Do not perform ticket state transitions: never call `pipeline_transition_ticket`. Do not write to the lessons store: never call the lesson tools."

## §4 PR linkage

The post-PR linkage step: after each implementer returns, confirm the ticket row's `pr_url` is set — the close stage's finalizer records it at PR creation (`pr-creation.md` §5); if it is missing (a degraded or interrupted close), backfill it via `pipeline_update_ticket` with the verified PR's URL. An integration PR's title is read from the epic row (`pipeline_get_ticket` on the child's `parent_id`, since a run that selected children may not have named the epic), and the integration PR's URL, opened or reused, is recorded on the **epic row** via `pipeline_update_ticket` `pr_url` — ship owns this PR, so ship owns its linkage (per-ticket `pr_url`s were already set by each build).

## §5 In-review evidence and recovery

A ticket ship built sits at row status `in-review` (the orchestrator's Transition 5). On recovery the ticket **row** is authoritative: `pipeline_get_ticket` (or `pipeline_list_tickets` for the roster) gives `status` and `pr_url`, `pipeline_list_artifacts` shows how far the build's artifact trail got, and `pr_url` locates the existing PR directly (fall back to the `<ID>:` title search, against the lane's repository and keeping only same-repository PRs (`isCrossRepository` false), only when it is null). **Pending Transition 5:** an `in-progress` row whose `pr_url` names an open PR died between the PR opening and the transition; apply `SKILL.md` Recovery's base check, fire Transition 5 and skip Step 1; the base check's `isDraft` true then takes `SKILL.md` Recovery's draft handling — the Deferred epic children decision for an integration ticket under `--headless`, else the draft skip. Recovery reconciles ticket state against that evidence as row statuses — the orchestrator owns status, so a crash can leave a merged PR with a stale `in-review`; `/feature:sync` fixes those.

## §6 Orchestrator state forms

Every shared mutation in a run is orchestrator-only, in the forms [`../../flow/references/state-transitions-server.md`](../../flow/references/state-transitions-server.md) prescribes — `pipeline_transition_ticket` under the CAS conflict doctrine in [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md) (re-read, re-evaluate, proceed-or-stop, never widen `from[]`); being the sole transition caller changes none of those rules:

- **Worker brief, state clause** — the `<STATE_CLAUSE_BLOCK>` (§3).
- **Transition 1** — before the ticket's first worker: the transition's solo or child form, whichever fits the ticket. The child form carries the epic row's CAS flip.
- **Transition 5** — solo ticket: CAS the row to `in-review`. Epic child: CAS the child row to `in-review`; the epic row's own `in-review` flip per T5's epic variant is the whole move. While a child failed or was skipped in this run, the child row flips only, with no epic-row flip.
- **Transition 4** (a failed ticket) — the `partial-completion` CAS write.

## §7 UI evidence home and hosting

Screenshots go to the evidence home declared in [the close stage's `storage-server.md`](../../close-stage/references/storage-server.md) §8 — its location, its epic form and its gitignore expectation live there — with the filenames fixed by [`ui-checks.md`](../../build/references/ui-checks.md) §3. A pass on an integration branch whose suffix is not every covered ticket's parent writes to `claudedocs/ui-evidence/<suffix>/`, as an absolute path under the project root. Every other integration branch's pass keeps the epic-level home. The evidence home is never committed, so there is no Tracked outcome and no `git check-ignore` probe. With attaching enabled the post tries the **Attached** outcome in `ui-verification.md` step 3 first — the upload goes to GitHub only, never the server — and a refused or unavailable attach goes straight to the path manifest, [`ui-attach.md`](../../build/references/ui-attach.md) §7 having no hosted-link tier here. With attaching off, the post takes the path-manifest outcome: the per-AC verdict plus the manifest. Every outcome's post carries one `Full capture set:` line per covered ticket, its `<pointer>` the **Pointer** of [the close stage's `storage-server.md`](../../close-stage/references/storage-server.md) §8.

## §8 UI verification write-back

`ui-verification.md` step 4 invokes this section once per covered ticket, with that ticket's parsed tester result in hand. It upserts two artifacts on the ticket's row: `05-tests.md` as a whole, and one section of `06-summary.md`.

**Target row.** The ticket's own ID — for an epic child, the child's ID, never the epic's. There is no epic-level tests artifact.

**`05-tests.md` body.** A whole-body overwrite; nothing of the `05-tests.md` the ticket's close stage wrote is kept — its `--no-ui-testing` skip body, or a driver ticket's own browser record or driver skip.

```
Source: ship end-of-run UI verification — branch <assembled-branch> @ <sha>
verdict: <pass | partial>

## Acceptance Criteria
- [x] AC <n> — PASS — <tester's note>
- [ ] AC <n> — FAIL — <tester's note>
- [ ] AC <n> — n/a (no browser surface) — <tester's reason>

## Failed Criteria
<one entry per failed criterion or failed required UI check: what failed, where, the screenshot name and its `**Viewport**: desktop | mobile | both` line; for an epic child, the epic-wide required-check failures too, each marked epic-wide>

## Observations
<the tester's non-failing notes; for an epic child, the epic-wide notes too, each marked epic-wide>

## Out-of-scope observations
<the tester's functional gaps outside the ticket's criteria, one gap per entry; for an epic child, the epic-wide ones too, each marked epic-wide>

## Screenshots
<one entry per capture, or the empty-home line>
```

- `<sha>` is the commit under test: `git -C "<tested-path>" rev-parse HEAD` of the checked-out assembled branch at test time, `<tested-path>` being the checkout the pass tested ([`ui-verification.md`](ui-verification.md) step 1).
- The provenance line is first and `verdict:` second on purpose. Routers take the verdict from `06-summary.md`, never from this artifact's opening lines, and the provenance line is what tells a reader this result came from ship's pass rather than a close-stage checkpoint.
- One `## Acceptance Criteria` line per criterion of this ticket, numbered as its own spec numbers them.
- `## Failed Criteria` is present only when a criterion or a required UI check failed — a required-check failure the tester listed against the implicit `UI states (required check)` criterion counts, even with no numbered criterion to attach it to. `## Observations` holds only non-failing notes, never a failure. `## Out-of-scope observations` is present only when the report carries one.

**Verdict rule.** Every criterion passed or `n/a (no browser surface)` and every required UI check passed → `pass`. `## Failed Criteria` present → `partial`. `fail` is never written. The Write artifact operation (`pipeline_write_artifact`) carries it as the row's `verdict` argument alongside the body, so the board's Tests tab shows the verdict.

**`## Screenshots` section.** Composed by the rules in [the close stage's `storage-server.md`](../../close-stage/references/storage-server.md) §8 — the same listing, availability probe, path gate, candidate filter, `asset upload` call, one-JSON-object-per-line parse, exit-code→reason mapping, not-uploaded form, order ([`ui-attach.md`](../../build/references/ui-attach.md) §3's **Artifact order**, under `### Desktop`, `### Mobile` and `### Other` subheadings), entry form, unsafe-name demotion and empty-home line — applied before each covered ticket's body is composed. What repeats per ticket and what does not: an epic pass shares one evidence home (§7), so the listing goes out **once** for the whole pass, and `command -v personal-server` answers for the machine, so it is probed **once** and its result holds for the run — the rule [`ui-attach.md`](../../build/references/ui-attach.md) §8 already states for its own probe. The candidate set, the upload call and the parse are the per-covered-ticket part. The upload carries exactly one ticket's candidates per call, with that ticket's own `--ticket` value, so an epic pass makes one call per child over the captures whose names carry that child's `<ticket-id>-` prefix ([`ui-checks.md`](../../build/references/ui-checks.md) §3), its candidates in Artifact order, and never mixes two children's files into one call. All of it fits ship's existing Bash-only budget: `command -v personal-server`, the listing and `personal-server asset upload` are shell commands, and nothing needs a `Write`.

**Write mechanics.** Tester text travels only as tool arguments — the artifact body — never through a shell command. The upload is the one Bash command in this section, and it carries no tester text: its argv holds the project UUID, the ticket ID and capture paths whose basenames already passed the candidate filter of [the close stage's `storage-server.md`](../../close-stage/references/storage-server.md) §8, which includes [`ui-attach.md`](../../build/references/ui-attach.md) §3's safe-name regex. Each path is its own quoted entry, and a basename failing that filter is never an argv entry at all — it takes the plain-text not-uploaded form in the body instead.

**`06-summary.md` section.** List artifacts (`pipeline_list_artifacts`) for its presence and its row `verdict`, then read its body (`pipeline_get_artifact`), then compose the new whole body: the existing content with any prior `## UI verification` section removed, followed by

```
## UI verification
- verdict: <pass | partial> (ship end-of-run pass, branch <assembled-branch> @ <sha>)
- evidence: <URL of the PR the evidence was posted to>
- results: 05-tests.md
- screenshots: <n> captures, listed in 05-tests.md
```

Upsert it passing the row verdict it already carried back unchanged — omitted when it had none. The first line, the close stage's verdict, and every other section stay as written; a rerun replaces the section rather than adding a second one. A ticket whose listing has no `06-summary.md` gets no summary write, and the gap is reported.

**Order and scope.** The `05-tests.md` upsert completes before the `06-summary.md` upsert, never in parallel with it, so the rows' `updated_at` ordering matches the write order. No row status changes — `pipeline_transition_ticket` is never called here.

**Failure.** A call that fails is reported in the run report, naming the ticket and the artifact, and the run continues to its normal end-of-run PR outcome — the end-of-run UI pass's exception to the loud-failure rule of [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md), since the pass never blocks the run. Nothing falls back to local files.

## §9 Close record

Hop verification reads the ticket's close record from its row with `pipeline_get_artifact`: `06-summary.md`'s validation and test lines, and `04-review.md`'s `## Post-review validation` section. Step 2's provenance comment takes the review stage's result from the same `04-review.md` artifact.

## §10 Questions artifacts

The Deferred epic children decision reads a draft child's `07-questions.md` and its dependents' specs, and writes that artifact's `## Deferral` section ([`../../flow/references/owner-questions.md`](../../flow/references/owner-questions.md) §1). END OF RUN's epic questions comment (owner-questions.md §6) reads each child's `07-questions.md` the same way.

- **Locate.** The child and each dependent are rows of the epic's roster (§1), each dependent's ID taken from a `blocked_by` entry §1 already read and validated. A dependent whose row holds no `01-spec.md` artifact is `unchecked (not written)`.
- **Read.** `pipeline_get_artifact` for `07-questions.md` on the child's row and for `01-spec.md` on each dependent's row; a dependent's criteria are its spec's `## Acceptance Criteria` section.
- **Brief.** Step 3's brief names a listed option's `07-questions.md` by the child's ticket ID and the artifact name, for the implementer to read with `pipeline_get_artifact`; it carries no path, on a first run and on a re-run alike.
- **Write.** The `## Deferral` section is one `pipeline_write_artifact` of the whole `07-questions.md` body: the body just read, with any existing `## Deferral` section removed through its end, followed after one blank line by the new section. It is written **without** `verdict`, as the close stage writes this artifact. The section's text travels only as the tool's argument.
- **Failure.** A missing `07-questions.md`, or a child artifact or dependent spec that exists and cannot be read, holds the child with the reason `questions unreadable`. A failed write is one run-report line naming the ticket; the decision stands, and the comment renders the audit from this run's working state. This is an exception to the loud-failure rule of [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md): the decision fails closed without the write, so it never stops the run. Nothing falls back to local files.
