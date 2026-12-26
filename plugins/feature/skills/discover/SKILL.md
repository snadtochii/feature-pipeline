---
name: discover
description: "Turn a feature idea into one or more ready-to-implement tickets (solo, or an epic with child tickets)."
allowed-tools:
  - Read
  - Write
  - Edit
  - Glob
  - Grep
  - Bash
  - Task
  - TodoWrite
  - pipeline_create_ticket
  - pipeline_update_ticket
  - pipeline_write_artifact
  - pipeline_get_ticket
  - pipeline_list_tickets
  - pipeline_list_artifacts
  - mcp__plugin_server-native_ps__pipeline_create_ticket
  - mcp__plugin_server-native_ps__pipeline_update_ticket
  - mcp__plugin_server-native_ps__pipeline_write_artifact
  - mcp__plugin_server-native_ps__pipeline_get_ticket
  - mcp__plugin_server-native_ps__pipeline_list_tickets
  - mcp__plugin_server-native_ps__pipeline_list_artifacts
argument-hint: "[description] [--project name] [--id XX-N] [--explore]"
---

# Feature Discovery

Interactive requirements discovery that transforms a rough idea into one or more detailed, ready-to-implement ticket specs. Discovery decides whether the idea is a single ticket or a multi-sibling effort under an epic.

## Arguments

```
/feature:discover $ARGUMENTS
```

- The text is the rough idea, feature request, or problem statement; it can include pasted text, images and file references
- `--project <name>` — which personal project this is for (used in ticket frontmatter)
- `--id <XX-N>` — explicit ID for the ticket, or for the **parent epic** when discovery produces several tickets
- `--explore` — force **exploration mode** regardless of how detailed the input reads (see "Very vague or outcome-uncommitted input" below)

## Discovery Process

The skill runs in **main context** (interactive) through these phases:

---

### PHASE 0: ENSURE TICKET INFRASTRUCTURE

**Exploration-mode gate (runs first):** if this session enters exploration mode — the `--explore` flag, or vague/outcome-uncommitted input per the input-type branches below — **skip this phase entirely for now**: no directories, no project-config write, no prefix prompt, no ticket-store writes. Run it only at the moment the developer commits to a ticket. An exploration session that ends with no ticket must leave the project's ticket store untouched.

**Storage mode.** Detect it once per run per [`../flow/references/storage.md`](../flow/references/storage.md) §Mode detection (model-read the project config per [`../flow/references/project-config.md`](../flow/references/project-config.md); fs-native default, config-error and unknown-value handling per that contract), then read discover's storage file for that mode — [`references/storage-fs.md`](references/storage-fs.md) / [`references/storage-server.md`](references/storage-server.md) — **once here, in full**; every later `§N` cite in this skill and in `multi-sibling.md` refers to that already-loaded file. Phase 0's ticket infrastructure is §2 (where and how `--id` is handled is stated by §2–§3); the template read below runs in every mode.

**Templates (every mode).** Read the ticket templates from this skill's `templates/` subfolder:
   - `templates/task.md` — task spec template (used for solo tickets and for children of an epic)
   - `templates/prd.md` — epic PRD template (used only when discovery emits multiple siblings)

---

### PHASE 1: UNDERSTAND THE INPUT

1. **Parse the input**: identify the project (from `--project` flag, or ask if not obvious); handle images and file references per "Handling Different Input Types" below

2. **Determine project root**:
   - If `--project` is provided, locate it (check common paths, ask if ambiguous)
   - If in a project directory already, use current working directory
   - The project root is needed for codebase exploration

3. **Detect workspace shape** (single-repo vs multi-repo) — per discover's storage file §2 (it says whether this step runs or the workspace is treated as single-repo):
   - The workspace is the folder holding `claudedocs/tickets/` (the same root Phase 0 establishes). **Multi-repo** iff the workspace root is not itself a git repo (no `.git` at the root) AND immediate child directories containing `.git` exist — check immediate children only, no recursion (avoids `node_modules/.git` and vendored-tree false positives)
   - **Multi-repo** → read and follow [`references/multi-repo.md`](references/multi-repo.md): the repos-append convention every later `repos` mention defers to
   - Any other shape is **single-repo**: the `repos` field is omitted everywhere downstream, and every repos-related step is skipped

4. **Quick acknowledgment** — confirm what you understood:
   ```
   ## Understanding Your Request

   **Idea**: [1-2 sentence summary of what you understood]
   **Project**: [project name]
   **Type**: [new feature | enhancement | bug fix | refactor]

   Let me explore the codebase first, then we'll flesh this out together.
   ```

---

### PHASE 2: EXPLORE THE CODEBASE

Spawn a `feature:code-explorer` subagent to understand the relevant codebase context:

**Prompt**: "Explore the codebase at `<project-root>` to understand the areas relevant to: `<idea summary>`. Focus on: existing related features, patterns used, file structure, tech stack, and any existing implementations that overlap with this idea. Return a concise summary of what exists and how this feature would fit in."

This runs as a **background subagent** — continue to Phase 3 while it explores.

**Keep the full explorer output**, not a summary: Phase 4 writes it word for word to `exploration.md`, which the `plan` stage reuses instead of exploring the same codebase again.

---

### PHASE 3: SOCRATIC DISCOVERY

Guide the developer through targeted questions to flesh out requirements. This is the core interactive phase.

**Approach**: Ask 3-5 questions at a time, grouped by theme.

**Recommend, don't just elicit**: Lead every question with your default answer, informed by the codebase exploration, the input, and sensible product judgment. Resolve trivial or codebase-driven decisions yourself with a stated default — ask the user only when judgment is genuinely theirs (product/UX trade-offs, business priorities, personal preference). Format each question as:

```
1. <question>
   **Default**: <your proposed answer> — <one-line rationale>
```

When no default is defensible, say so instead of inventing one: `**Default**: (no default — this is your call)`.

**Themes are guides, not gates**: The themes below are areas to cover, not a fixed sequence. Skip themes that don't apply (e.g., UX for a backend-only feature). Re-enter a theme as often as new information demands it.

#### Theme: Core Intent
Focus on the "what" and "why":
- What problem does this solve? Who experiences it?
- What does success look like? How would you know it's working?
- Is there a specific trigger or user action that starts this feature?
- Any existing workarounds or partial solutions?

#### Theme: Scope & Boundaries
Focus on defining edges:
- What's the simplest version that would be useful? (MVP)
- What should this explicitly NOT do? (Out of scope)
- Any constraints (performance, accessibility, platform support)?

#### Theme: User Experience (if UI-facing)
Focus on the user journey:
- Walk me through the ideal user flow, step by step
- What happens on error? Empty state? Loading?
- Any specific design preferences or references?
- Mobile/responsive requirements?

The questions stay a guide, but the UI-states criterion does not. When this theme applies — the change has a rendered surface — the ticket is **UI-facing**, and discover writes this acceptance criterion into its spec word for word:

> Error, empty and disabled states render at desktop and mobile width.

It is the criterion the `ui-tester`'s required UI checks fail against. The answers to "What happens on error? Empty state?" shape the ticket's other criteria. A ticket with no rendered surface gets no UI-states criterion. In an epic, the criterion replicates to every UI-facing child — see [`references/multi-sibling.md`](references/multi-sibling.md).

#### Theme: Technical Considerations (informed by codebase exploration)
Use the code explorer results to ask informed questions:
- "I see you're using [pattern X] for similar features — should this follow the same pattern?"
- "There's an existing [component/service] that does something related — should we extend it or build new?"
- "The current [architecture layer] handles [related thing] — does this fit there?"
- Any API/data requirements? New endpoints needed?
- In a multi-repo workspace, the one-line repo confirmation per [`references/multi-repo.md`](references/multi-repo.md)

**Iteration rules**:
- **Synthesize then check**: after each batch, restate what you've understood. If the user's answer is ambiguous, contradicts an earlier answer, leaves a hole the spec needs filled, or opens a sub-decision you didn't ask about, run another pass on that theme with clarifying questions before moving on.
- **Escalate to depth-first grilling on high-coupling branches**: if a single decision has answers that cascade into multiple dependent sub-decisions (e.g., "schema-first vs code-first" each implying different storage / migration / API choices), drop the batched cadence for that branch. Switch to one question at a time, walk the decision tree depth-first, and resolve each fork before backing out. Return to themed batching once the branch is resolved.
- **Stop when coverage is good enough** to write a clear spec — driven by coverage, not by a fixed count.
- **Respect "enough"**: if the developer says "that's enough" or "let's move on", proceed to scope assessment with the best understanding you have and create the best ticket(s) you can.

---

### PHASE 3.5: SCOPE ASSESSMENT & DECOMPOSITION CHECKPOINT

Once Phase 3 coverage is "enough", assess whether the discovered work is best expressed as **one ticket** or **multiple sibling tickets under an epic**.

**Signals that suggest multi-sibling output (N>1)**:
- Multiple distinct user stories surfaced during Phase 3 (each could deliver value on its own)
- Estimated complexity is XL
- The scope crosses architecture layers in a way that splits cleanly (e.g., schema → service → UI, each independently verifiable)
- Natural ordering exists ("we need X before we can build Y")

**Signals that suggest single-ticket output (N=1)**:
- One coherent change, one user-facing outcome
- Estimated complexity is S/M/L
- No clean independent slices — splitting would create artificial boundaries
- Acceptance criteria all relate to one feature, no clear ordering between them

**Repo gate**: in a multi-repo workspace, a ticket that would name 2+ repos is N>1 whatever the signals above say, split into per-repo children per [`references/multi-repo.md`](references/multi-repo.md). It takes the N>1 branch below, so the checkpoint runs.

#### When N=1: skip the checkpoint

Proceed directly to Phase 4. Do not show a checkpoint UI.

#### When N>1: present the checkpoint

Read and follow [`references/multi-sibling.md`](references/multi-sibling.md) — the checkpoint, shown before any tickets are created, and its validation rules.

---

### PHASE 4: GENERATE THE TICKET(S)

Two modes: **single-ticket** (N=1, the default-collapsed output) and **multi-sibling** (N>1, after checkpoint approval).

#### Generate ticket IDs

IDs are allocated per discover's storage file §3 for the detected mode — one ID in single-mode; in multi-mode the parent epic's first, then the children in checkpoint order — including how `--id` is honored or rejected.

#### Single-mode (N=1)

Single-mode generation follows discover's storage file §4 for the detected mode — the ticket's creation, its spec and exploration writes, and the result presentation.

#### Multi-mode (N>1)

Multi-mode generation follows discover's storage file §5 for the detected mode — the epic and children, their IDs (§3), and the result presentation; the Phase 3.5 checkpoint in [`references/multi-sibling.md`](references/multi-sibling.md) is read at the N>1 branch point and applies in every mode.

---

## Complexity Assessment Guide

Assess complexity based on discovery findings:

| Size | Signal |
|------|--------|
| **S** | Single file change, clear scope, no new patterns needed |
| **M** | 2-5 files, follows existing patterns, moderate scope |
| **L** | 5-10 files, new patterns or components, cross-cutting concerns |
| **XL** | 10+ files, new architecture, multiple subsystems affected — strong signal to split into siblings |

## Priority Assessment Guide

If the developer doesn't specify priority, assess from context:

| Priority | Signal |
|----------|--------|
| **critical** | Blocking other work, data loss risk, security issue |
| **high** | Key user-facing feature, significant improvement |
| **medium** | Nice to have, planned enhancement |
| **low** | Polish, minor improvement, tech debt |

## Handling Different Input Types

### Description + images
- Analyze images in Phase 1
- If they're UI designs: extract layout, components, interactions, states
- If they're error screenshots: identify the problem, affected area
- If they're architecture diagrams: understand system context
- Use image insights to ask more targeted questions in Phase 3

### Description + file references
- Read referenced files in Phase 1
- Use file content to understand existing context
- Skip redundant codebase exploration for areas already covered by referenced files

### Very vague or outcome-uncommitted input ("I want to improve things", "not sure this is a ticket yet")
- Entered automatically when the input reads vague or uncommitted, or **forced via `--explore`** — the flag beats the "Very detailed input" routing: a well-formed idea still gets challenged, and the session may end without a ticket
- Read and follow [`references/exploration-mode.md`](references/exploration-mode.md)

### Very detailed input (pre-thought-out feature)
- Skip redundant discovery questions; focus Phase 3 on gaps, edge cases, and things not mentioned (and on questions surfaced by Phase 2 codebase findings)

## Important Rules

1. **Be conversational, not interrogative** — this is a dialogue, not a survey
2. **Create the artifact(s), don't just discuss** — always end with concrete tickets in the ticket store, with one carve-out: exploration mode may end without a ticket when the developer chooses to leave (see [`references/exploration-mode.md`](references/exploration-mode.md))
3. **No implementation** — this skill discovers and documents, it does not code
4. **`title` is descriptive, never the bare `<ID>`** — boards, flow's epic-walker progress, and PR titles render it, and a bare ID reads as a missing one
