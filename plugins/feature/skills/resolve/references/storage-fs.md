# Resolve — fs-native Storage Mechanics

Canonical logic for resolve's storage-touching steps in fs-native storage mode. Read when the storage mode detected at resolve's start per [`../../flow/references/storage.md`](../../flow/references/storage.md) is fs-native — a run in the other storage mode never needs this file. Referenced by `resolve`. Operations named below are defined in [`../../flow/references/storage-fs.md`](../../flow/references/storage-fs.md); sections are numbered so the skill body cites `§N`.

## §1 Locate

- **A ticket ID** resolves by the search order of [`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) Step 1 — `backlog/`, `in-progress/`, `review/`, `done/`, then the nested children under `**/tasks/<id>/` — with no question to the user: no match stops the run with `<ID> not found in claudedocs/tickets/.` The folder holds `01-spec.md` for a solo ticket or a child, and `prd.md` for an epic, whose frontmatter carries `kind: epic`.
- **An epic** is located by `Glob` `claudedocs/tickets/*/<EPIC-ID>/prd.md`, and must carry `kind: epic`. For a `source=ship` marker's `ticket=`, no such file, or one without `kind: epic`, means no epic carries that ID rather than a stop. Its children are the IDs of its `children:` frontmatter, in that order, each matching `^[A-Za-z0-9_-]+$` and resolving to `claudedocs/tickets/*/<EPIC-ID>/tasks/<ID>/01-spec.md`; a declared child with no spec has no artifact to walk.
- **Before every read or write.** Locate again immediately before each artifact read or write. A ticket's folder moves between state folders while a PR is open, so a path from an earlier step is never reused. The result is an absolute path into the project root's checkout, even when the code work runs in a worktree.

## §2 Linkage evidence

- **A ticket's PR** is the last `pr:` line of its `06-summary.md`, the line the close stage's finalizer appends. It is loaded by command substitution and checked as [`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) Step 6 checks it, never pasted into a command:

  ```bash
  RAW=$(sed -n 's/^pr: *//p' "<ticket-folder>/06-summary.md" | tail -1)
  case "$RAW" in
    none*) echo "pr: none"; exit 0 ;;
  esac
  PR_URL=$RAW
  case "$PR_URL" in
    *[!A-Za-z0-9:/._-]*) PR_URL= ;;
    https://github.com/*/*/pull/*[!0-9]*) PR_URL= ;;
    https://github.com/*/*/pull/[0-9]*) ;;
    *) PR_URL= ;;
  esac
  printf 'pr: %s\n' "${PR_URL:-unlinked}"
  ```

  `pr: none` means the ticket recorded that it has no PR; its reason is the rest of that line, read with `Read` and reported as text. `unlinked`, or no `06-summary.md`, is no linkage. A printed URL has passed the checks and is carried as a literal. It binds a PR when its owner, repository and number equal the PR's.
- **An epic's integration PR** has no record in the ticket store. Its evidence is the one open, same-repository PR whose head is `integration/<EPIC-ID>`, with the epic located per §1:

  ```bash
  gh pr list --repo "<owner>/<repo>" --head "integration/<EPIC-ID>" --state open --json number,url,isCrossRepository \
    --jq '[.[] | select(.isCrossRepository | not)] | .[] | "\(.number) \(.url)"'
  ```

  `<EPIC-ID>` has passed `^[A-Za-z0-9_-]+$`. One line → that PR; none → no linkage; several → stop and list them. A PR bound from a `source=ship` marker meets the same evidence when its own `headRefName` is `integration/<EPIC-ID>` and it is not cross-repository.

## §3 Questions artifact

- **Read.** `Read` `<ticket-folder>/07-questions.md`, the folder located per §1. No file → the ticket has no questions artifact.
- **Write.** Each outcome is one `Write` of the whole `07-questions.md` body, composed from the file as just read: the answered block's `status:` line changed and its `resolution:` line inserted directly after `origin:` ([`../../flow/references/owner-questions.md`](../../flow/references/owner-questions.md) §1), and the header's `blocking:` and `suggestions:` lines set to the counts recomputed from every block as the new body reads. The block, the counts and the header land together, so no read ever finds a resolved block under a header that still counts it open. The resolution text travels only as the tool's argument. The file is never staged or committed — [`commit.md`](../../build/references/commit.md) §1 excludes `claudedocs/`.
- **Failure.** A failed edit is one report line naming the ticket and the question. The outcome already carried out stands — an inbox item exists, a commit is pushed — and the report says the artifact does not record it.

## §4 Worktree record and repository

- **Worktree record.** The `## Worktree` section of `<ticket-folder>/03-implementation.md` — its `wt-path`, `branch` and `repo-root` lines — read with `Read` when `Glob` shows the file. No file, or no section, is no record.
- **Repository.** The in-place checkout for implement now is chosen from the ticket's `repos:` frontmatter — the epic's own `repos:` on the epic path, and the question's ticket's own `repos:` on an integration branch with no epic:
  - no `repos:` → the project root;
  - exactly one entry → the in-place repository of [`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) Step 3, with its entry check and its `.git` check;
  - two or more entries → the entry, among those passing that check, whose `origin` remote names the PR's `<owner>/<repo>`.

  No repository bound stops implement now with `<ID>: no repository for PR #<N> — check the ticket's repos: field.`
