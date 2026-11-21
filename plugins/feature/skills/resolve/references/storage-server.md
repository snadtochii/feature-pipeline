# Resolve — server-native Storage Mechanics

Canonical logic for resolve's storage-touching steps in server-native storage mode. Read when the storage mode detected at resolve's start per [`../../flow/references/storage.md`](../../flow/references/storage.md) is server-native — an fs-native run never needs this file. Referenced by `resolve`. Operations named below are defined in [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md); sections are numbered so the skill body cites `§N`. Every `pipeline_*` call passes `project_id` verbatim from the `project:` UUID bound at mode detection — never resolved from a name.

## §1 Locate

- **A ticket ID** resolves with `pipeline_get_ticket`: no such ticket stops the run with `<ID> not found on the server.`, and any other tool failure stops it loudly. The row's `kind: epic` marks an epic.
- **A `source=ship` marker's `ticket=`** is located the same way, except that no such ticket, or a row without `kind: epic`, means no epic carries that ID rather than a stop.
- **An epic's** children are the rows `pipeline_list_tickets` returns whose `parent_id` is the epic's ID, filtered client-side and taken in ID order. Every listed row exists, so none is skipped.
- **Before every read or write.** Artifacts are addressed by the ticket ID and the artifact name, so nothing is located again between steps. Code work may run in a worktree; artifacts never pass through it.

## §2 Linkage evidence

- **A ticket's PR** is its row's `pr_url`. It is never pasted into a command: write it with the Write tool to a file in a directory a prior `mktemp -d` call printed, then load it and check it as [`ticket-resolution-server.md`](../../flow/references/ticket-resolution-server.md) Step 6 checks it:

  ```bash
  PR_URL=$(cat "<d>/pr_url")
  case "$PR_URL" in
    *[!A-Za-z0-9:/._-]*) PR_URL= ;;
    https://github.com/*/*/pull/*[!0-9]*) PR_URL= ;;
    https://github.com/*/*/pull/[0-9]*) ;;
    *) PR_URL= ;;
  esac
  printf 'pr: %s\n' "${PR_URL:-unlinked}"
  ```

  A null `pr_url`, or `unlinked`, is no linkage. A printed URL has passed the checks and is carried as a literal. It binds a PR when its owner, repository and number equal the PR's.
- **An epic's integration PR** is the epic row's `pr_url`, loaded and checked the same way. A null `pr_url` falls back to the one open, same-repository PR whose head is `integration/<EPIC-ID>`:

  ```bash
  gh pr list --repo "<owner>/<repo>" --head "integration/<EPIC-ID>" --state open --json number,url,isCrossRepository \
    --jq '[.[] | select(.isCrossRepository | not)] | .[] | "\(.number) \(.url)"'
  ```

  `<EPIC-ID>` has passed `^[A-Za-z0-9_-]+$`. One line → that PR; none → no linkage; several → stop and list them. A PR bound from a `source=ship` marker meets the same evidence when the epic row's `pr_url` names it, or, with that `pr_url` null, when its own `headRefName` is `integration/<EPIC-ID>` and it is not cross-repository.

## §3 Questions artifact

- **Read.** `pipeline_list_artifacts` on the ticket's row for presence, and `pipeline_get_artifact` for `07-questions.md`, the two reconciled as the Read artifact operation states. Not listed → the ticket has no questions artifact.
- **Write.** Each outcome is one `pipeline_write_artifact` of the whole `07-questions.md` body, written **without** `verdict`: the body just read, with the answered block's `status:` line changed and its `resolution:` line inserted directly after `origin:` ([`../../flow/references/owner-questions.md`](../../flow/references/owner-questions.md) §1), and the header's `blocking:` and `suggestions:` lines set to the counts recomputed from every block as the new body reads. The resolution text travels only as the tool's argument.
- **Failure.** A failed write is one report line naming the ticket and the question. The outcome already carried out stands — an inbox item exists, a commit is pushed — and the report says the artifact does not record it. This is an exception to the loud-failure rule of [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md): the run continues with the next outcome. Nothing falls back to local files.

## §4 Worktree record and repository

- **Worktree record.** The `## Worktree` section of the ticket's `03-implementation.md` artifact — its `wt-path`, `branch` and `repo-root` lines — read with `pipeline_get_artifact` when `pipeline_list_artifacts` lists it. Not listed, or no section, is no record.
- **Repository.** The in-place checkout for implement now is the project root: a ticket row carries no repository field.
