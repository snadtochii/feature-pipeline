# Worktree Lifecycle

The shared provision → work → remove procedure for every surface that isolates a ticket's code work in a git worktree. Four consumers today:

- **`build`** — via the `--worktree` flag (SKILL.md's State setup binds the inputs and runs §2; the implement phase consumes §3; §5 is the manual cleanup path).
- **`ship --parallel`** — via [`../../ship/references/parallel-walk.md`](../../ship/references/parallel-walk.md) §3, per dispatched ticket.
- **`review-stage`** — re-binds a worktree recorded in `03-implementation.md` at Entry (never provisions), re-derives §2 step 4's exclusion list, and consumes §3.
- **`close-stage`** — re-binds the same record at Entry (never provisions), consumes §3, and names the §4 teardown row in the instruction set its `feature:finalizer` child runs, which re-derives §2 step 4's exclusion list before staging.

Born in build and reused by ship, following the same precedent as [`pr-creation.md`](pr-creation.md) (born in build, reused by `sync`): the producing skill owns the rules, the consumers link them. Everything caller-specific — *when* a worktree is provisioned, *what* triggers removal, *what* a setup failure means — is a §0 input, so no consumer forks the mechanics.

The `worktree:` config block and the `.worktreeinclude` file this procedure consumes are defined in [`../../../docs/advanced.md`](../../../docs/advanced.md) §Worktree setup. Consume that contract as written there; never restate or redefine it here.

All git work runs inline via `Bash`. Every command below is **explicitly path-bound** — `git -C …` or `cd "<wt-path>" && …` — because shell state does not persist between `Bash` tool calls (the same constraint [`test-preflight.md`](../../close-stage/references/test-preflight.md) §3 documents for its fixed `/tmp` paths). There is no "cd once and stay there" mode.

---

## §0 Inputs (what the caller binds before anything here runs)

| Input | Meaning |
|---|---|
| `<TICKET-ID>` | The ticket's `id` — keys the worktree path and the `/tmp` setup script. |
| `<repo-root>` | **Absolute** path to the git repository the work happens in — the main checkout. In a single-repo workspace, the repo itself; in a multi-repo workspace, the workspace child directory the ticket's work belongs to (build: the ticket's single `repos:` entry, per §1; ship: the lane's repo, per its lane record, SETUP step 1 of ship's `SKILL.md`). This procedure assumes `<repo-root>` is a main checkout, never itself a worktree. |
| `<BASE_BRANCH>` | The **short** branch name the worktree forks from (e.g. `main`, or `integration/<epic-id>`) — never the `origin/`-prefixed remote-tracking form, which breaks `git checkout` and `gh --base`. Resolved by the caller: build uses [`pr-creation.md`](pr-creation.md) §1's short-name helper with `<repo-root>` as its `<root>`; ship passes the ticket's bound base under `--parallel` (on ship's serial path there is no channel for a non-default base — which is why that path drops the flag rather than forking from the wrong trunk). |
| `<branch>` | `<type>/<TICKET-ID>-<slug>` per [`pr-creation.md`](pr-creation.md) §2 — including its mandatory slug sanitization, since the value is interpolated into shell commands. |
| `<ticket-folder>` | **Absolute** path to the ticket's artifact location — what it denotes: build's [`storage-fs.md`](storage-fs.md) / [`storage-server.md`](storage-server.md) §3, for the detected storage mode. Never a relative path and never a path inside the worktree — see §3. |
| `<config-path>` | The active file of the project config ([`project-config.md`](../../flow/references/project-config.md)), relative to the project root, as the caller read it — the read that supplies §1's and step 5's `worktree:` block. Unbound when there is no project config. §2 steps 2 and 6 key on it. |
| **setup-failure policy** | What a failed `worktree.setup` means to this caller — §2 step 5 reports the failure and defers the decision. build: notice and continue in the worktree. ship: parallel-walk §1 degradation. |
| **removal trigger** | When §4 is allowed to run — §4 owns the safety predicate, the caller owns the trigger. close-stage: the verdict gate's endings, named in the instruction set its finalizer receives. ship: parallel-walk §5 (merged + revalidated) or §6 (branch pushed). |

`<wt-path>` is **derived**, not supplied: `<repo-root>/../<repo-dirname>-worktrees/<TICKET-ID>`, where `<repo-dirname>` is `<repo-root>`'s own directory name. A sibling of the repo, never inside it.

**Binding order.** `<repo-root>` and `<BASE_BRANCH>` are resolved **as part of §1** — §1 is what picks the repo from `repos:`, and its blocker check needs the base. Everything else in the table binds once §1 passes. A caller that already knows the repo (ship's lane record) supplies `<repo-root>` up front and §1 simply confirms it.

**Interpolation.** Every input above except `<ticket-folder>` reaches a shell command line. `<TICKET-ID>` and `<BASE_BRANCH>` are format-constrained by their sources; `<config-path>` is one of two fixed literals, `.feature-pipeline.yaml` or `claudedocs/tickets/config.yaml`, never project or ticket text; `<branch>` carries `pr-creation.md` §2's mandatory `[a-z0-9-]` slug sanitization; `<repo-root>` is ticket-derived (the `repos:` entry) and is gated by §1's format and must-resolve-to-a-`.git`-directory checks. Any value recovered from an **artifact body** is loaded by command substitution and character-class-checked before use — never pasted into a `"…"` literal, per [`pr-creation.md`](pr-creation.md) §4's injection discipline. §1's blocker branch is the one such value here.

---

## §1 Eligibility

Cheapest-first: the `repos:` rules below are pure metadata reads, and only the blocker check touches git. Each miss is a one-line notice and an in-place build — never an error, and never a silent skip.

- **Multi-repo ticket, 2+ `repos:` entries** → **not eligible**. A single worktree cannot span repositories. Notice: `--worktree: <TICKET-ID> spans repos (<repos>); building in place.` (The `repos:` field's semantics are [`../../discover/references/multi-repo.md`](../../discover/references/multi-repo.md); whether the ticket carries it: build's [`storage-fs.md`](storage-fs.md) / [`storage-server.md`](storage-server.md) §2, for the detected storage mode.)
- **Exactly one `repos:` entry** → **eligible**; `<repo-root>` is that workspace child directory. A value that fails the format check in [`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) / [`ticket-resolution-server.md`](../../flow/references/ticket-resolution-server.md) Step 3, or does not resolve to an existing child directory containing `.git`, is treated as the multi-repo miss above, naming the unresolved value.
- **No `repos:` field** → **eligible**; `<repo-root>` is the repository holding `claudedocs/tickets/`.
- **`<BASE_BRANCH>` resolves to nothing** → **not eligible**. Notice: `--worktree: no default branch found for <repo-root>; building in place.`
- **A `blocked_by` blocker's code is in neither the fork point nor the current checkout** → **not eligible**. A blocker that finished without `--pr` is `done` with its commits on a local branch that was never merged into `<BASE_BRANCH>`, so a worktree cut fresh from `origin/<BASE_BRANCH>` would not contain that code.

  Run once, before the tests below, so both compare against the real remote rather than a stale ref: `git -C "<repo-root>" fetch origin`. A blocker build accepted through the merged-sibling clause of ticket-resolution Step 6 is tested by the SHA in its recorded `<blocker-id> <MERGE_SHA>` pair, never by its branch — a squash merge's commit is not on the feature branch, and `--delete-branch` removed it. The SHA passed that clause's hex check, so it is substituted as a literal, one test per pair: `git -C "<repo-root>" merge-base --is-ancestor <MERGE_SHA> "origin/<BASE_BRANCH>"` — is the merge in the ref the worktree would be cut from? True → the **in the fork point** outcome below. False → the **not in the fork point but in the current checkout** outcome, never **in neither**: the clause already proved the SHA is an ancestor of the build checkout's `HEAD`. A blocker in another repository — this ticket and the blocker both carry `repos:`, and the two lists share no entry — runs no `merge-base` test and prints no notice, whether it is `done` or was accepted under the cross-repo clause of [`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) Step 6: it counts as satisfied, since neither the fork point nor the checkout can hold its code. For every other `blocked_by` entry, recover its branch from that blocker's `06-summary.md` (the `branch:` line [`pr-creation.md`](pr-creation.md) §5 defines) as **data**, never as command text:

  ```bash
  BLOCKER_BRANCH=$(sed -n 's/^branch: *//p' "<blocker 06-summary.md path>" | tail -1)
  case "$BLOCKER_BRANCH" in
    ''|*[!A-Za-z0-9._/-]*) : ;;   # absent or not a plain ref name → treat as "no recorded branch" (the miss)
    *)
      git -C "<repo-root>" merge-base --is-ancestor "$BLOCKER_BRANCH" "origin/<BASE_BRANCH>"   # in the fork point?
      git -C "<repo-root>" merge-base --is-ancestor "$BLOCKER_BRANCH" HEAD                     # in the current checkout?
      ;;
  esac
  ```

  A `06-summary.md` body is model-written and, in most consumer repos, committed and therefore PR-editable — so the value is loaded by command substitution and character-class-checked before it reaches `merge-base`, per §0's interpolation rule. No recorded branch, or a value that fails the check, is itself the miss.

  - **In the fork point** → this blocker is satisfied; a worktree will carry its code.
  - **Not in the fork point but in the current checkout** → notice `--worktree: blocker <BLOCKER-ID> is not on origin/<BASE_BRANCH>; building in place, where its code is present.` and build in place.
  - **In neither** → the blocker's code is nowhere this run can reach, in a worktree *or* in place. This is the `flow --worktree` epic case: a sibling built in its own worktree, committed there, and had that worktree torn down. Notice `--worktree: blocker <BLOCKER-ID> is on branch <branch>, which is neither on origin/<BASE_BRANCH> nor in the current checkout — building in place, but merge or check out that branch first or this build will not see its code.` and build in place. Do not claim the code is present.
- **No `worktree:` block in the project config** ([`project-config.md`](../../flow/references/project-config.md)) → **still eligible**. The worktree is created; only §2 step 4 is skipped, with a notice. This deliberately differs from `ship --parallel`'s degrade-to-serial (parallel-walk §1): `--parallel` *needs* the contract because it provisions many worktrees unattended, whereas an explicit `--worktree` is a direct isolation request and a worktree is creatable without the setup contract — the only cost is that dependency install is manual.

---

## §2 Provision

### Step 1 — Adopt an existing worktree, if there is one

The cheapest decisive check, so it runs first — nothing below is needed when a worktree already exists.

```bash
git -C "<repo-root>" worktree list
```

- **`<wt-path>` is already registered** → **adopt it**; print one line naming the path, then run **step 4's verification only** (not its copy — the files are already there) and skip to step 6. A prior run (or a crash) provisioned it, so re-provisioning would fail and re-copying could clobber work. Adopting also skips step 2's prompt — the user answered that question when the worktree was created, and re-asking on every resume is noise on the flag's most common repeat path.

  Re-running the verification is what keeps the exclusion list alive across a resume. That list is per-run state, so a crash after provisioning but before the commit would otherwise leave a worktree holding a copied secrets file this run has never checked, and `commit.md` §1 would stage it with an empty exclusion list. Re-deriving costs one local `git status` call and is authoritative even when the recorded list is stale or predates the field.
- **`<branch>` exists but has no worktree** (pushed pre-crash, its worktree pruned) → note it now; step 3 uses the re-attach form instead of `-b`.

### Step 2 — Preconditions on the main checkout

The worktree is cut from `origin/<BASE_BRANCH>`, so nothing sitting in `<repo-root>`'s working tree comes along. Fetch first, so "ahead of base" is judged against the real remote:

```bash
git -C "<repo-root>" fetch origin
git -C "<repo-root>" status --porcelain
git -C "<repo-root>" rev-list "origin/<BASE_BRANCH>..HEAD" --count
```

- **Uncommitted changes** (`status --porcelain` non-empty) → **pause and ask**: `provision anyway` (the changes stay in the main checkout, untouched and not carried) / `abort`. This is the one case where work can be silently left behind, and it mirrors [`pr-creation.md`](pr-creation.md) §1's "do NOT silently fork" stance for the same hazard.

  When `<config-path>` is `.feature-pipeline.yaml`, a `?? .feature-pipeline.yaml` line is not an uncommitted change for this rule: step 6 carries that untracked file into the worktree. Every other line still counts, ` M .feature-pipeline.yaml` included — the worktree reads the committed version of a tracked root file.
- **Commits ahead of base** (`rev-list --count` non-zero) → one-line notice only, no prompt: `--worktree: <repo-dirname> is <N> commits ahead of <BASE_BRANCH>; the worktree forks from origin/<BASE_BRANCH> and will not include them.` Nothing is lost — the commits remain on their branch.

### Step 3 — Add

```bash
git -C "<repo-root>" worktree add "<wt-path>" -b "<branch>" "origin/<BASE_BRANCH>"
```

**Pre-creating the branch here is load-bearing.** `<BASE_BRANCH>` stays checked out in `<repo-root>`, and git refuses to check out one branch in two worktrees — so the branch must exist and be checked out in the worktree *before* any work starts, and the work must **reuse** it rather than fork inside the worktree. §3 and [`pr-creation.md`](pr-creation.md) §1's provisioned-branch short-circuit are what enforce that downstream.

When step 1 found a surviving branch, `-b` refuses it — re-attach instead: `git -C "<repo-root>" worktree add "<wt-path>" "<branch>"`.

Any other `git worktree add` failure → stop and report the git error verbatim. Never fall back to an in-place build here: the isolation request was explicit, and edits would land in the main checkout the caller expected to stay untouched. (§1's eligibility misses are the only in-place fallbacks, and they are decided before this section runs.)

### Step 4 — Copy, then verify the copies are still ignored

Copy every file matching a `.worktreeinclude` pattern from `<repo-root>` into `<wt-path>`, preserving relative paths — the contract's copy-then-setup order. No `.worktreeinclude` file → skip.

Each copy is a `Bash` call of its own, with absolute paths written unquoted, never chained to another command with `&&`, `;`, `|` or a `[ -f … ]` test:

```bash
cp <repo-root>/<rel-path> <wt-path>/<rel-path>
```

- **Missing parent directory** in `<wt-path>` → a `mkdir -p <wt-path>/<rel-dir>` call of its own first.
- **A pattern matching a directory** → one `cp -R <repo-root>/<rel-path> <wt-path>/<rel-path>` call per directory, under the same rule.
- **A path holding whitespace or a shell metacharacter** → the single-quoted form, `cp '<repo-root>/<rel-path>' '<wt-path>/<rel-path>'`, each whole path one single-quoted argument, `<repo-root>` and `<wt-path>` included, with every `'` inside it written as `'\''`. Single quotes are what keep `$(…)`, backticks and `$` in a file name literal; double quotes still expand them. The `mkdir -p` and `cp -R` calls take the same form. An env-read guard that exempts only the bare form may refuse it.

The bare form is load-bearing: a guard hook that refuses commands naming a secrets file typically exempts a standalone `cp <src> <dst>` and nothing else, so a compound line holding the same copy is refused whole.

**Then verify, once, after every copy — do not assume.** The worktree was cut from `origin/<BASE_BRANCH>`, so it evaluates ignore rules against **the base branch's committed `.gitignore`**, while the patterns that selected these files were written for **the main checkout's working-tree `.gitignore`**. Whenever the two differ — a `.gitignore` written but never committed, an ignore line added on the current feature branch and not yet merged, a nested `.gitignore` inside an untracked directory — a file that is ignored in the main checkout arrives **unignored** in the worktree. `commit.md` §1's `git add -A` then sweeps it, and on `--pr` that path runs unattended through `git push` and `gh pr create`. `.worktreeinclude` exists to carry exactly the files that must not be committed, so this is the one check standing between a copied `.env` and a public PR.

```bash
git -C "<wt-path>" status --porcelain --untracked-files=all
```

The command names no file, so a guard keyed on command text lets it through. Each line is a two-character status, a space and a path (a rename prints `<old> -> <new>`; take the new path). It lists every untracked file the worktree does not ignore, each file under an untracked directory included, and every tracked path whose index or working-tree content differs from the worktree's `HEAD` — a copy over a file the base branch still tracks, its untracking not yet merged, and a copy an earlier `git add -A` already staged, which a resumed run must still find. A copied path in that output — a `.worktreeinclude` match, or a file under a copied directory — is **not ignored**; a copied path missing from it is ignored, or tracked and unchanged, and stays off the list. Output paths that are no copy, such as files a resumed build created, are not this check's concern. Git C-quotes a path holding a non-ASCII byte, `"`, `\` or a control character: its path is wrapped in double quotes, with backslash escapes such as `\303\251` for `é`. Unquote such a path before comparing it with the copied paths, never compare it as printed: a quoted path read literally matches no copy and reads that copy as ignored. Each copied path that comes back **not ignored** → print one line naming the file and the remedy (`commit its .gitignore entry to <BASE_BRANCH>`), and add it to the run's **exclusion list**, which [`commit.md`](commit.md) §1 applies as `git reset -q -- "<rel-path>"` at every commit this run makes. This generalizes `commit.md` §1's single-path `auth.storage_state` backstop to the actual set of files provisioning moves.

Write the list to the caller's worktree record too (build: the `## Worktree` block's `excluded:` field), so a resumed run can see what a prior pass found. Treat that record as a **hint, not the source of truth** — step 1's adopt path re-derives the list, because a record can be stale, absent, or predate the field, and an empty list silently disables the guard.

### Step 5 — Setup

Run `worktree.setup` inside the worktree under the declared-command trust discipline ([`test-preflight.md`](../../close-stage/references/test-preflight.md) §3): write the command **verbatim** into a fixed, ticket-keyed script file, then run it. Prefer the `Write` tool; on a Bash-only surface use a single-quoted heredoc whose delimiter is a verified-unique nonce ([`../../review/references/pr-comments.md`](../../review/references/pr-comments.md) §4).

```bash
cd "<wt-path>" && bash "/tmp/fp-worktree-setup-<TICKET-ID>.sh"
```

Never substitute the command into a shell command line; never let ticket-derived text (spec title, AC text, branch slug) near this file. `worktree.setup` is the user's own declared command — the same trust tier as `test.start`.

- **Missing `worktree:` block or missing `setup` key** → skip with one line: `--worktree: no worktree.setup declared; skipping dependency setup (install manually in <wt-path> if the build needs it).`
- **Failure** → report the exit code and the last lines of output, then apply the caller's **setup-failure policy** (§0). This is the one place the two provisioning consumers legitimately diverge, which is why it is an input rather than forked mechanics.

The `/tmp` path is fixed and ticket-keyed rather than `mktemp` for the same reason [`test-preflight.md`](../../close-stage/references/test-preflight.md) §3 gives: shell variables do not survive across `Bash` tool calls, so a random path could not be reconstructed. Residue from a prior same-ticket run is overwritten by this step's write — the crash-resume rule, not a new keying scheme.

### Step 6 — Config presence

Every stage working inside `<wt-path>` — a ship `--parallel` lane's stages, and the server-native assertion below — reads the project config there by the lookup rule ([`project-config.md`](../../flow/references/project-config.md)). A worktree that neither holds nor reaches the active file would read another file, or none, and could misdetect the storage mode.

Walk up from `<wt-path>` looking for `<config-path>`:

- **Found anywhere on the chain** → nothing to do. This is the normal case for a committed `.feature-pipeline.yaml`, which came with the worktree's checkout; for a multi-repo workspace, where the worktrees sit under the workspace root alongside the repos and the walk-up reaches the workspace-level file; and for a repo that tracks `claudedocs/`, whose copy came along with the branch.
- **Not found, and `<repo-root>/<config-path>` exists** → first test whether the worktree tracks the copy target, in a `Bash` call of its own: `git -C "<wt-path>" ls-files --error-unmatch -- claudedocs/tickets/config.yaml` (exit `0` → tracked).
  - **Untracked or absent** → copy `<repo-root>/<config-path>` to `<wt-path>/claudedocs/tickets/config.yaml`, with step 4's standalone `mkdir -p` and `cp` calls (`cp <repo-root>/<config-path> <wt-path>/claudedocs/tickets/config.yaml`). The target is the same for either active file: the worktree holds no root file, so its lookup selects that copy, and [`commit.md`](commit.md) §1 keeps `claudedocs/` out of every commit, so the copy never reaches the ticket's commit. An untracked file already at the target is an earlier copy — this step's own on a resume, which a walk-up for a `.feature-pipeline.yaml` `<config-path>` cannot see under the other filename, or a stale one step 4 carried by `.worktreeinclude` — and overwriting it refreshes it from the active file without changing any tracked content. When `<config-path>` is `.feature-pipeline.yaml`, print one line: `--worktree: <config-path> is not on origin/<BASE_BRANCH>; copied into <wt-path>/claudedocs/tickets/config.yaml.`
  - **Tracked** — on the base, which only a `.feature-pipeline.yaml` `<config-path>` reaches here, since the walk-up finds a tracked tickets-path file → first mark the target skip-worktree in the worktree's own index, in a `Bash` call of its own: `git -C "<wt-path>" update-index --skip-worktree -- claudedocs/tickets/config.yaml`. Then copy over it with step 4's standalone `cp` call (`cp <repo-root>/<config-path> <wt-path>/claudedocs/tickets/config.yaml`), so the worktree's lookup selects the active config rather than the base's committed one. The flag tells git to leave that file's working-tree content unread: `status --porcelain` stays empty, [`commit.md`](commit.md) §1's `git add -A` stages nothing from it, and §4's predicate and `git worktree remove` see a clean tree. It lives in the worktree's own index, so the main checkout and every other worktree are untouched, and setting it again on a resume changes nothing. Print one line: `--worktree: <config-path> is not on origin/<BASE_BRANCH>; copied over the committed claudedocs/tickets/config.yaml in <wt-path>, which git leaves out of status and commits.`
- **Not found, and there is no source to copy** — no `<config-path>` bound, because there is no project config → continue; §1 already keeps such a project eligible.

Storage-mode requirements on the resolved file — whether the no-source case is a valid no-op or a hard stop, and what the file must declare: build's [`storage-fs.md`](storage-fs.md) / [`storage-server.md`](storage-server.md) §11, for the mode detected at the caller's start.

---

## §3 Path binding — the site checklist

Once a worktree is bound, every command must be aimed explicitly. A missed site does not error; it silently diffs, commits, or serves the **wrong tree**. Enumerated rather than summarized so it can be audited site by site.

Every stage binds `<root>` by the chain in [`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) / [`ticket-resolution-server.md`](../../flow/references/ticket-resolution-server.md) Step 3; this checklist aims commands at it.

A run with no worktree and an in-place repository ([`ticket-resolution-fs.md`](../../flow/references/ticket-resolution-fs.md) / [`ticket-resolution-server.md`](../../flow/references/ticket-resolution-server.md) Step 3) aims the same "Runs in the worktree" sites at that repository, spawn prompts included, and the "Stays in the main checkout" table holds as written. Three rows do not apply there: `worktree.setup` never runs, `test.start` keeps the launch directory [`test-preflight.md`](../../close-stage/references/test-preflight.md) names, and the Merge predicate keeps its caller's working directory.

### Runs in the worktree — `git -C "<wt-path>"` or `cd "<wt-path>" && …`

| Site | Where |
|---|---|
| Lint / typecheck after each change | build SKILL.md, implement checkpoint; review-stage SKILL.md, fix step; close-stage SKILL.md, fix loop |
| Triviality short-circuit `git diff --shortstat` | review-stage SKILL.md, triviality short-circuit |
| Base resolution + merge-base `git diff` + untracked-file listing | review-stage SKILL.md, Entry base step and diff collection |
| `git check-ignore -q claudedocs`, `git add -A`, `git reset -q -- claudedocs/` | [`commit.md`](commit.md) §1 |
| `git check-ignore -q <auth.storage_state>` session-state backstop — the committed repository's declared path, resolved inside `<wt-path>` | [`commit.md`](commit.md) §1 |
| `git commit -F <message-file>` — the **git half only**; the message file itself is a `/tmp` or scratchpad path | [`commit.md`](commit.md) §2, [`pr-creation.md`](pr-creation.md) §3 |
| `git fetch origin`, base resolution | [`pr-creation.md`](pr-creation.md) §1 |
| `git push -u origin "<branch>"` | [`pr-creation.md`](pr-creation.md) §4 |
| `gh pr create` — `gh` infers the repository from the working directory | [`pr-creation.md`](pr-creation.md) §4 |
| `gh pr view` / `gh pr list` / `git fetch` / `git symbolic-ref` / `git merge-base --is-ancestor` | [`pr-creation.md`](pr-creation.md) Merge predicate |
| `test.start` boot — `<wt-path>` is its launch directory, in place of the repository or project root, so the server runs against the worktree's own dependencies | [`test-preflight.md`](../../close-stage/references/test-preflight.md) §3 |
| `worktree.setup` | §2 step 5 above |
| **Reviewer subagent prompts** — the shared base's "Project root path" | review-stage SKILL.md, shared base |
| **`ui-tester` spawn prompt** — its working directory, and the target directory for any codified spec file | close-stage SKILL.md, test checkpoint step b |

The two subagent rows are the ones a `Bash`-only audit misses. A reviewer handed the right diff and a main-checkout root reads files that do not contain the change and reports confident false findings; `ui-tester` is the one *mutating* agent, so an unbound working directory writes its codified spec outside the branch — into a tree the commit never stages, while teardown removes the tree that mattered. `parallel-walk.md` §4 solves the same problem with an explicit Workdir line per code-touching hop.

`git add -A` deserves particular care: it stages from the **repository root** regardless of the working directory, so `-C` is what selects the repository, not a cosmetic prefix. Without it the main checkout's tree is staged.

The [`commit.md`](commit.md) and [`pr-creation.md`](pr-creation.md) rows, and §4 itself, are executed by the close stage's `feature:finalizer` child, which receives its repository root, `<wt-path>`, `<branch>`, `<repo-root>` and every main-checkout path as absolute values in its spawn prompt. For those sites the binding is a prompt-composition obligation on the caller: a value left out is not something the child can raise, it is a command aimed at the wrong tree.

### Stays in the main checkout — absolute paths

| Site | Why |
|---|---|
| Every `<ticket-folder>/0N-*.md` read and write | The worktree's `claudedocs/` is absent (gitignored) or a stale fork-point copy; either way it is not the ticket store. |
| State transitions — folder moves under `claudedocs/tickets/` | Same. |
| The lessons log | Same. |
| `sed -n 's/^id: *//p' "<01-spec.md path>"` and the title read | [`pr-creation.md`](pr-creation.md) §4 — reads the real spec, not a fork-point copy. |
| `gh pr create --body-file "<06-summary.md path>"`, or the close stage's posted-body file | The body is the artifact just written to the main checkout, or its posted-body copy written beside it. |
| `gh pr create --attach` paths, the `gh pr comment --attach` paths of part comments ([`ui-attach.md`](ui-attach.md) §6), and the image references in the posted bodies ([`ui-attach.md`](ui-attach.md) §4) | Absolute evidence-home paths. gh matches a body reference to an attached file by resolving both from the process working directory, which is `<wt-path>`; a relative path would resolve inside the worktree, where the evidence home does not exist. |

`<ticket-folder>` must therefore be **absolute** for the whole run, and stay bound across every state transition that moves the folder. What this column denotes in the detected storage mode: build's [`storage-fs.md`](storage-fs.md) / [`storage-server.md`](storage-server.md) §5; §2 step 6's config-presence rule applies either way.

---

## §4 Teardown

The caller supplies the **trigger** (§0); this section owns the **safety predicate** and the mechanics. Under the close stage, the finalizer performs them against the paths its prompt carries. The rule is that commits are repository-level: once the work is committed on `<branch>`, the worktree holds nothing the repository does not, so it is disposable. Uncommitted work is never silently orphaned.

**Config copy first.** A file at `<wt-path>/claudedocs/tickets/config.yaml` that the worktree does not track is a copy §2 step 6 (or step 4) placed there from the main checkout, which still holds its source, so it is an accounted-for leftover. Test it in a `Bash` call of its own — `git -C "<wt-path>" ls-files --error-unmatch -- claudedocs/tickets/config.yaml` — and on a non-zero exit remove it before the predicate runs, with a standalone `rm -f <wt-path>/claudedocs/tickets/config.yaml` call. Where the base does not ignore `claudedocs/`, the copy is otherwise an untracked line that fails the predicate and leaves the worktree in place. A copy over a tracked file needs nothing here: step 6 marked it skip-worktree, so the predicate does not see it.

**Predicate — remove only when both hold:**

```bash
git -C "<wt-path>" status --porcelain          # must be empty — nothing uncommitted, nothing untracked
git -C "<repo-root>" rev-parse --verify "<branch>"   # must resolve — the branch carries the work
```

A branch confirmed **pushed** satisfies the predicate equally — the work is then on the remote as well.

**Mechanics:**

```bash
git -C "<repo-root>" worktree remove "<wt-path>"
git -C "<repo-root>" worktree prune
```

`--force` is permitted **only** to clear untracked leftovers the predicate already accounted for (dependency directories installed by `worktree.setup`), never to discard unpushed commits. Remove the provisioning script too — `rm -f "/tmp/fp-worktree-setup-<TICKET-ID>.sh"` — mirroring [`test-preflight.md`](../../close-stage/references/test-preflight.md) §4's cleanup of its own launcher.

**Predicate fails** → leave the worktree in place and print its path, so the work is reachable: `Work left in <wt-path> on branch <branch> — commit or push it, then remove the worktree with 'git -C <repo-root> worktree remove <wt-path>'.`

---

## §5 Recovery

Everything resumable lives on the branch and in the ticket folder; the worktree holds none of it.

1. `git -C "<repo-root>" worktree list` — the residue inventory. Every `<repo-dirname>-worktrees/<TICKET-ID>` path is a ticket whose run did not tear down.
2. Triage each: commits present but unpushed → push them (`git -C "<wt-path>" push -u origin "<branch>"`) or discard deliberately; branch pushed → only cleanup remains.
3. `git -C "<repo-root>" worktree remove "<wt-path>"` each stale path, then `git -C "<repo-root>" worktree prune`.

A worktree left deliberately by §4's failed predicate is not residue — it is where the uncommitted work lives.
