---
name: git-workflow
description: "Create branches and commits per naming + message conventions. Use when the user says 'create a branch', 'make a branch', 'commit this', or 'commit my changes'."
allowed-tools:
  - Bash
  - Read
  - Grep
  - Glob
---

# Git Workflow — convention-compliant branches and commits

Create git branches and commits that follow a consistent convention. Two actions: **create a branch** from a ticket/description, and **stage + commit** the working tree with a drafted message. The conventions below are the source of truth for both.

## Arguments

| Argument | Description |
|----------|-------------|
| `$ARGUMENTS` | Free-form intent — e.g. "commit this", "create a branch for FP-8 lessons curation", "branch fix FP-12 state transition crash". Used to detect the action, ticket ID, type, and slug. |

If `$ARGUMENTS` is empty, infer the action from the conversation (recent edits → commit; explicit "branch" → create branch). When ambiguous, ask which action the user wants.

---

## Conventions

These rules apply whether you are creating a branch or writing a commit. Both actions must produce output that satisfies them.

### Branch naming

Format: `<type>/<TICKET-ID>-<short-slug>`

- **type** — one of: `feature`, `fix`, `chore`, `refactor`, `docs`, `test`. Infer from intent (new capability → `feature`; bug → `fix`; deps/tooling → `chore`). Ask only if genuinely unclear.
- **TICKET-ID** — uppercase project prefix + `-` + number, no leading zeros (e.g. `FP-8`, `FP-12`). See *Ticket ID detection* below.
- **short-slug** — kebab-case, lowercase, 2–5 words distilled from the description. No trailing punctuation, no consecutive dashes.

Examples:
```
feature/FP-8-lessons-curation
fix/FP-12-state-transition-crash
chore/FP-20-bump-deps
refactor/FP-31-extract-resolver
```

If no ticket ID can be found or supplied, fall back to `<type>/<short-slug>` (e.g. `fix/null-pointer-on-save`) and tell the user the ID was omitted.

### Commit messages

Format:
```
<TICKET-ID>: <Imperative subject>

<Body — what changed and why>
```

Subject line:
- Lead with the ticket ID and a colon-space: `FP-8: `. If no ticket ID is available, omit the prefix and start with the imperative verb.
- **Imperative mood** — "Add", "Fix", "Update", "Remove" — not "Added", "Adds", "Fixing".
- Sentence case after the colon; capitalize the first word. No trailing period.
- Keep it concise — aim ≤50 chars after the prefix, hard limit ~72.

Body:
- Separated from the subject by one blank line.
- Explain **what** changed and **why**, not a line-by-line restatement of the diff. Wrap at ~72 columns. Bullets are fine.
- Omit the body only for genuinely trivial commits (typo, version bump).

Always:
- **No marketing language** — no "blazingly fast", "magnificent", "robust", "100% secure".
- **One concern per commit** — if the diff mixes unrelated changes, surface that and offer to split (see workflow Step 4).
- **No `Co-Authored-By` trailer.**

Example:
```
FP-8: Add lessons curation step to build gate

Build appends a lesson after writing the summary, then reconciles
the log behind an approval gate — deduping entries and flagging
stale path references.
```

### Ticket ID detection

Resolve the ticket ID in this order, stopping at the first hit:
1. Explicit ID in `$ARGUMENTS` (e.g. "commit FP-8 ...").
2. Parse the current branch name — `<type>/<TICKET-ID>-slug` yields the ID directly (`git rev-parse --abbrev-ref HEAD`). **Uppercase-normalize** the parsed prefix (a branch like `feat/bl-30-x` yields `BL-30`, not `bl-30`) — and note such a branch fails the naming check in *Committing changes* Step 1.
3. If the project has a tickets config, read its `prefix` to validate/shape the ID; never invent a number. That config is `.feature-pipeline.yaml` in the working directory when it exists, else `claudedocs/tickets/config.yaml`. The first that exists is the whole config, never merged with the other, and neither existing means there is none — go to step 4.
4. Otherwise ask the user for the ID, or proceed without it per the fallback rules above.

---

## Workflow

### Step 0 — Orient (always)

Run first:
```
git status
git rev-parse --abbrev-ref HEAD
```
Note the current branch and whether the tree is dirty. Then pick the action from `$ARGUMENTS` / context and follow the matching section.

### Creating a branch

1. **Determine the base.** Default to branching off the current `HEAD`. If the user wants it off the trunk, or you're already on a stale branch, ask — and if branching off `main`/`master`, run `git checkout main && git pull --ff-only` first.
2. **Compose the name** from type + ticket ID + slug per the *Branch naming* rules.
3. **Show the proposed name and base** to the user and confirm.
4. **Create it:**
   ```
   git checkout -b <type>/<TICKET-ID>-<slug>
   ```
5. **Confirm** with `git status` (shows the new branch, clean switch).

### Committing changes

1. **Verify the branch — two checks, both before committing.**
   - **Not on a trunk.** If `Step 0` shows you're on `main`/`master`, do **not** commit there — offer to create a feature branch first (jump to *Creating a branch*), then continue.
   - **Name is convention-compliant.** Validate the current branch name against the *Branch naming* rules before committing onto it — committing does **not** exempt the branch from the convention. Parse it as `<type>/<TICKET-ID>-<slug>` and check all three parts: `type` ∈ {`feature`, `fix`, `chore`, `refactor`, `docs`, `test`} (note `feat`, `feature/`-with-wrong-word, etc. are invalid); `TICKET-ID` is an **uppercase** prefix + number; `slug` is lowercase kebab-case with **2–5 words** (a single word like `handoff` is not enough). If the current branch violates any part (e.g. `feat/bl-30-handoff` → bad type `feat`, lowercase `bl-30`, one-word slug), surface the **specific** violations and the corrected name, and offer to rename **before** committing:
     ```
     git branch -m <current-name> <type>/<TICKET-ID>-<slug>
     ```
     Skip the rename only if the user declines, or the branch is already pushed/shared (renaming a shared branch is disruptive — say so and let the user decide). Never silently commit onto a non-compliant branch.
2. **Read the diff.** Inspect both staged and unstaged changes so the message reflects reality:
   ```
   git diff --staged
   git diff
   ```
3. **Detect the ticket ID** per *Ticket ID detection*.
4. **One-concern check.** If the changes span unrelated concerns, list them and ask whether to split into multiple commits (stage subsets with `git add <paths>`). Don't bundle silently.
5. **Draft the message** following the *Commit messages* rules.
6. **Confirm.** Show the drafted message and the file list that will be committed. Wait for approval — never auto-commit.
7. **Stage and commit.** Stage the intended paths (`git add <paths>`, or `git add -A` only when the whole tree is one concern), then commit with a heredoc to preserve the body:
   ```
   git commit -m "$(cat <<'EOF'
   FP-8: Add lessons curation step to build gate

   Build appends a lesson after writing the summary, then reconciles
   the log behind an approval gate.
   EOF
   )"
   ```
8. **Verify.** Show `git log -1 --stat` so the user sees the recorded commit.

---

## Example Usage

```
/guild:git-workflow create a branch for FP-8 lessons curation
→ proposes: feature/FP-8-lessons-curation (off current HEAD)
→ git checkout -b feature/FP-8-lessons-curation

/guild:git-workflow commit this
→ reads diff, parses FP-8 from branch name, drafts:
    FP-8: Add lessons curation step to build gate
    <body>
→ confirms, stages, commits

/guild:git-workflow branch fix FP-12 state transition crash
→ proposes: fix/FP-12-state-transition-crash
```

## Important Notes

- **Never commit to `main`/`master`** — always work on a feature branch. Create one first if needed.
- **Validate the current branch name against the convention before every commit** (Committing Step 1) — committing onto a pre-existing non-compliant branch (wrong `type`, lowercase ID, one-word slug) is a common miss; offer `git branch -m` to fix it first.
- **Never push `main`/`master`.** Push other branches only when the user asks or a running workflow (such as `/feature:ship`) requires it.
- **Never commit without showing the message and file list first.** Confirmation is required.
- **Don't invent ticket numbers.** If no ID is found and none is given, use the no-ticket fallback and say so.
- **Review before staging** — the message must describe the actual diff, not the user's stated intent.
- Keep this skill's git actions limited to branch creation and committing; PR creation, rebasing, and history rewriting are out of scope here.
