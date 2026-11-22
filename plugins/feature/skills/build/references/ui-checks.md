# Required UI Checks

This contract is injected into every `ui-tester` spawn prompt — by `close-stage/SKILL.md`'s test checkpoint and by ship's end-of-run pass ([`../../ship/references/ui-verification.md`](../../ship/references/ui-verification.md)) — under a `## Required UI checks (use this exactly)` header. The `ui-tester` agent body points at the injected block and must not duplicate it. The brief that carries this block also names the run's evidence home — the one directory every capture below is written into.

These checks are part of every browser pass, on top of the ticket's acceptance criteria. They are required, and their failures affect the verdict exactly like a failed acceptance criterion.

## 1. Required states

For every form and dialog the pass exercises, trigger and capture:

- **Validation error** — submit with invalid input, and submit empty.
- **Submitting / disabled** — any control disabled until its input is valid, and the state while a submit is in flight. A submit that completes too fast to capture is an observation, not a failed check.
- **Empty** — where the screen has one (a list, table or panel with no data).

Loading states are not required.

A screen with no form or dialog still gets the viewport checks in §2. A state the screen has but the pass cannot trigger (a dialog that will not open, a submit that cannot be forced to fail) is a failed check with the reason — never a silent skip.

## 2. Viewports

- **Desktop**: 1280×800. **Mobile**: 390×844.
- Set each with the resize tool of the browser the session drives: `mcp__playwright__browser_resize` for a Playwright session, `mcp__chrome-devtools__resize_page` for an attached DevTools tab.
- Exactly one capture per acceptance criterion per viewport, and one per §1 state per viewport — every one at both widths. No additional variant of a condition already captured (a second angle, a scrolled copy, a re-take under another name): the fixed §3 name is the capture, and a rerun overwrites it.
- A resize that is unavailable (the tool is not exposed in this session) or fails is a failed check under the UI-states criterion, with the reason. Never record a width as "not verified".

## 3. Capture

- Write every screenshot to an explicit path inside the evidence home named in the brief — the `filename` parameter for Playwright, `filePath` for DevTools. Never rely on the tool's default output directory.
- Take full-page screenshots. When a screenshot suggests clipping or truncation, confirm it with an accessibility snapshot, read inline and never saved to a file.
- Detect layout shift by comparing the same viewport before and after the error message appears.
- Names — fixed, so a rerun overwrites the earlier capture:
  - Acceptance criteria: `<AC-n>-desktop.png`, `<AC-n>-mobile.png`.
  - States: `<screen-slug>-<error|empty|disabled>-<desktop|mobile>.png`. `<screen-slug>` is lowercase `[a-z0-9-]` only — strip every other character and collapse consecutive dashes — so a name never carries `#`, a space or a shell metacharacter.
  - A pass that covers more than one ticket in one evidence home (an epic) prefixes every name with the ticket ID: `<ticket-id>-<AC-n>-desktop.png`, so each child's AC 1 keeps its own file.
- A screenshot that cannot be written is a failed check with the reason.

## 4. Severity rule

**Findings** — severity MAJOR or higher, verdict-affecting, never downgraded:

- overflow or horizontal scroll;
- overlapping or clipped controls;
- an unreadable or truncated label;
- layout shift when an error message appears.

**Observations** — reported, never verdict-affecting:

- a wrapped heading;
- a spacing preference;
- any other aesthetic judgment.

A defect on the findings list stays a finding. It is never reported as a polish note or an observation.

A functional gap — behaviour missing, wrong or not shown — is never an observation: inside the ticket's criteria it is a failed criterion (§6), outside them an out-of-scope observation (§5).

## 5. Reporting

- Each finding is a bug report with category `layout` or `error-state`, listed under `## Failed Criteria` against the spec's UI-states acceptance criterion. When the spec has no such criterion, list it against the implicit criterion **UI states (required check)**.
- Every failed check from §1–§3 (untriggerable state, unavailable resize, unwritable screenshot) is listed the same way, with its reason.
- Every failed criterion and every failed check — the implicit **UI states (required check)** included — names the viewport it failed at: `**Viewport**: desktop | mobile | both`. `both` is the value whenever the failure is not specific to one width.
- Each acceptance criterion gets one line under `## Acceptance Criteria`, labelled as the brief labels it: `- [x] AC <n> — PASS — <note>`, `- [ ] AC <n> — FAIL — <reason>` or `- [ ] AC <n> — n/a (no browser surface) — <reason>`. Each `FAIL` line also has its entry under `## Failed Criteria`.
- Observations go in a separate `## Observations` section. A functional gap outside the ticket's criteria goes in a separate `## Out-of-scope observations` section — one gap per entry, with where it shows. Neither section affects the verdict.
- Name the evidence home and the screenshot filenames in the report.

## 6. Acceptance-criterion results

Every acceptance criterion ends with exactly one result:

- `PASS` — the pass saw the behaviour the criterion promises.
- `FAIL` — with the reason, listed under `## Failed Criteria`.
- `n/a (no browser surface)` — with the reason, only for a criterion that promises nothing rendered, such as an API status code or a persisted value. A criterion naming rendered text, a state, a message or a control is never `n/a (no browser surface)`.

A criterion that promises something users should see, and that the pass cannot confirm, is `FAIL` with the reason. That covers behaviour the UI never shows, by design or not, and a criterion the pass could not reach: a login wall, a lost session, a page that will not load. Such a criterion is never recorded as not-tested, not verified, unit-covered or an observation.

A criterion the brief scopes out of this pass is reported as the brief says; it is not one of this pass's criteria.

## 7. Holding the report

Whoever saves a tester's report — the close stage's test checkpoint and ship's end-of-run write-back — holds it to §6 before the save, each moved entry carrying the tester's text as its reason:

- A criterion with no result, a result other than §6's three, or `n/a (no browser surface)` on a criterion naming rendered text, a state, a message or a control goes under `## Failed Criteria` — once per criterion, beside any entry the tester already listed for it.
- An `## Observations` entry that describes a criterion's promised user-visible behaviour as missing or not shown goes under `## Failed Criteria` against that criterion.
- An `## Observations` entry that describes any other functional gap moves to `## Out-of-scope observations`.

A criterion the brief scoped out of the pass (§6) is not held.
