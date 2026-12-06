# The dispatcher contract

Authoritative surface for `dispatch.mjs`, the deterministic half of the night dispatcher.
The contract fixes the verbs, their flags, the configuration keys, the selection and cap
rules, the child sessions and how their outcome is decided, the output documents, the
exit codes, the lock, and the state layout. The implementation behind it is private and
may change without changing this file.

The division of labour: the dispatcher owns **decisions that need no model** — which
tickets are eligible tonight, whether a cap or a lock says no, which sessions to start,
whether a session shipped, what gets recorded. The sessions it starts build the admitted
tickets and own everything else. The dispatcher never judges a ticket's content and never
interprets model text: it reads only the structured events of its child sessions and the
server's ticket state.

---

## §1 Invocation

```text
node <plugin-root>/scripts/dispatch/dispatch.mjs plan --project-root <abs-path>
node <plugin-root>/scripts/dispatch/dispatch.mjs run  --project-root <abs-path>
node <plugin-root>/scripts/dispatch/dispatch.mjs start --project-root <abs-path>
node <plugin-root>/scripts/dispatch/dispatch.mjs --self-test
```

| Part | Meaning |
|---|---|
| `<plugin-root>` | The installed `feature` plugin's root directory. |
| `plan` | §9. Answers what a run would do, acquiring nothing, writing nothing and starting no session. |
| `run` | §10. Takes the lock, runs `sync` and one `ship` session per admitted item, records the run, writes its report and sends it to the inbox. |
| `start` | §10, `start`. Starts `run` for the same project detached, in a session of its own, and answers with its pid at once. |
| `--project-root` | The project to dispatch for: an absolute path to an existing directory inside a git repository. |
| `--self-test` | §13. Takes no verb and no other flag. |

Only `dispatch.mjs` is a command. Everything under `lib/`, and the modules under `../lib/`
that the plugin's scripts share, is private to the implementation and may change shape
without changing this contract.

The dispatcher is invoked directly with `node`, with an argument vector. It is never
sourced, never wrapped in a shell string, and never given arguments assembled by string
concatenation.

**Runtime.** Node 22 or newer. The dispatcher has no dependency of any kind beyond Node's
standard library.

**Storage mode.** The dispatcher serves server-native projects only: it reads tickets from
the personal server, never from a ticket folder tree. A project whose configuration does
not select server-native storage exits 1 (§5) and makes no server call.

**One project, one run at a time.** A run works one project, and its admitted items are
taken in order, one session after another. Concurrent runs on the same repository are
excluded by the lock (§11).

## §2 Output rules

Every run prints **exactly one JSON document** on stdout, followed by a newline, and
nothing else. Output of the processes the dispatcher starts (`git`, `gh`, `claude`) is
captured, never passed through to stdout; a child session's output goes to its log files
(§12).

- **Object keys are sorted recursively**, ascending, by code unit.
- **Arrays are in a stated order** — every array-valued key below names its ordering.
- Two-space indentation, one trailing newline.

No document, report, record, log name or inbox item ever carries the server credential, the
content of the credential file, or a URL with userinfo in it (§6).

## §3 Exit codes

| Code | Meaning | Document |
|---|---|---|
| `0` | An answer was computed. This includes **nothing to dispatch** — no eligible ticket or a cap already met — and a run whose items ended `stuck` (§10). For `plan`, it includes a failed precondition (`ok: false`). For `start`, it means the run was started, whatever that run then does. | The verb's document from §9–§10. |
| `1` | The answer could not be computed: `start` could not spawn the run, the project is not server-native, the configuration is invalid, the server is unreachable or rejects the request, the project root is not in a git repository, the lock is held by a live run, the state directory cannot be written, a precondition failed during `run`, the first `sync` session failed, `gh` cannot list the open pull requests during `run`, or the process was interrupted by a signal. | `{"error": "<reason>"}` |
| `2` | The invocation was wrong: no verb or an unknown verb, an unknown or repeated flag, a missing or empty `--project-root`, a relative path, a path that is not an existing directory, or `--self-test` with anything beside it. | `{"error": "<reason>"}` |

A caller distinguishes "the night ran" from "the dispatcher could not run" by the exit code
alone; what happened to each ticket is in the document. Both non-zero paths print the same
`{"error"}` shape, so stdout always parses. `<reason>` is one line. Everything that is wrong
with an invocation is detected before anything runs: an exit 2 never follows a lock
acquisition, a request, a session or a write.

## §4 Flags and filesystem discipline

Long flags only. Both `--flag value` and `--flag=value` are accepted. A flag given twice, a
flag the verb does not take, or a positional argument exits 2.

**Every path flag is absolute.** `--project-root` must be an absolute path to an existing
directory; anything else exits 2. There is no working-directory resolution to reason about.

**What the dispatcher reads.** The project config under the project root —
`.feature-pipeline.yaml`, else `claudedocs/tickets/config.yaml` (§5); the environment and
the credential file (§6); the state directory (§12); the output of the processes it starts.

**What it requests.** The ticket list, one ticket and the inbox capture from the personal
server (§6, §10). `plan` requests the ticket list only; `start` requests nothing.

**What it writes, and where.** The lock directory inside the repository's git common
directory (§11) and the state directory under `$HOME/.feature-pipeline/dispatch/` (§12),
session logs included. `run` writes both; `plan` and `start` write neither. The dispatcher itself
never writes into the project's working tree; the sessions it starts work in the worktrees
`ship` creates.

**What it executes.** Each with an argument vector and the project root as its working
directory:

- `git rev-parse` (the git common directory), `git status --porcelain` and
  `git symbolic-ref` (the preconditions, §9);
- `gh pr list` (open pull requests, §8), `gh auth status` (the preconditions) and
  `gh pr view` and `gh pr checks` (a pull request's state, base branch, `ship-failed` label
  and failing checks, §10);
- `claude`, during `run` only, with exactly the two argument vectors in §10;
- the running Node binary with `dispatch.mjs run --project-root <abs-path>`, during `start`
  only, detached into a session of its own (§10, `start`).

Two exceptions to the working directory, both run in the dispatcher's own working
directory and only after a signal: `ps -o stat= -p <pid>`, while the signal stops a
session (§10), to tell an exited child from a live one; and the running Node binary with
the dispatcher's private inbox helper and no other argument, to send a signalled run's
inbox item (§10).

Nothing else.

## §5 Configuration

Read from the project config under `<project-root>`: `.feature-pipeline.yaml` when it exists,
else `claudedocs/tickets/config.yaml` — the rule
[project-config.md](../../skills/flow/references/project-config.md) states. The first that
exists as a regular file (symbolic links followed; a directory counts as absent) is the whole
configuration; the two are never merged, and an empty root file still wins. Every note and
error about the configuration names that file by its path under the project root.

| Key | Required | Meaning |
|---|---|---|
| `mode` | yes | Must be `server-native`. A missing key or any other value exits 1 with `<file>: fs-native projects are not dispatched`, naming the file read; no config at either location exits 1 with `fs-native projects are not dispatched`. |
| `project` | yes | The server project's UUID — the `project_id` the pipeline routes take. A missing or non-UUID value exits 1 naming the key. |
| `dispatch.tag` | no | The tag that marks a ticket for dispatch. Default `agent-ready`. Compared case-sensitively. An empty value exits 1. |
| `dispatch.max_age_days` | no | A ticket whose `updated_at` is older than this many days is skipped as `stale`. Default `14`. |
| `dispatch.max_tickets_per_run` | no | Tickets one run may build (§8). Default `2`. |
| `dispatch.max_open_prs` | no | Open pull requests from dispatched work allowed at once (§8). Default `3`. |
| `dispatch.max_session_minutes` | no | Wall-clock cap for one session, in minutes, per ticket the session builds (§10). Default `180`. |
| `dispatch.max_rate_limit_retries` | no | Rate-limit retries one session may make before it is stopped (§10). Default `10`. |

The five numeric keys must be positive integers; anything else exits 1 naming the key.

**Defaults.** A missing `dispatch:` block takes every default, with one line in `notes`
saying so. A partial block takes the default for each missing key, with one line in `notes`
per defaulted key. An unknown key under `dispatch:` is ignored with a line in `notes`.

**The reader.** The dispatcher reads only the keys above. It understands top-level
`key: value` scalars and one level of nested mapping, strips one matched pair of quotes,
and skips blank lines, full-line comments and ` #` inline comments outside quotes. Deeper
nesting, sequence items and every other block (`test:`, `git:`, `worktree:`) are skipped
without being interpreted. A byte-order mark and CRLF line endings are accepted.

The effective values are echoed under `config` in every document.

## §6 Server access

The dispatcher reaches the personal server the way the `personal-server` CLI does.

| Source | Name |
|---|---|
| Base URL | `PERSONAL_SERVER_URL` in the environment, else the credential file's value, else `http://localhost:7717`. Trailing slashes are dropped and `/api` is appended. |
| Token | `PERSONAL_SERVER_CLIENT_TOKEN` in the environment, else the credential file's value. An empty value counts as unset. |
| Credential file | The absolute path in `PERSONAL_SERVER_CLI_CONFIG` (a relative one exits 1), else `$HOME/.config/personal-server/cli.env`. A missing file is not an error. |

A base URL that is not an absolute `http:` or `https:` URL, or that carries userinfo, a
query or a fragment, exits 1 before any request, naming where it came from but not the
value.

The credential file is read only when the URL or the token is missing from the environment.
It is held to the CLI's rules: a regular file, no group or other permission bit (mode
0600), at most 64 KiB, every non-blank, non-comment line `NAME=value` with an optional
`export ` prefix, one matched pair of quotes stripped, and a value for one of the read
names free of whitespace and control characters. Only `PERSONAL_SERVER_URL` and
`PERSONAL_SERVER_CLIENT_TOKEN` are taken from it; the server project comes from `project`
in the configuration (§5), never from the environment or the file. A file that breaks a
rule exits 1 naming the path and, for a malformed line, its number — never its content.

**Token binding.** A token taken from the file is sent only to the origin of the file's own
`PERSONAL_SERVER_URL`, or `http://localhost:7717` when the file names none. A base URL from
the environment naming another origin exits 1 before any request. A token from the
environment is not bound.

**Requests.** Every request carries `Authorization: Bearer <token>` only when a token is
set, has a 10-second timeout, and follows no redirect.

| Request | Used for |
|---|---|
| `GET <base>/api/pipeline/tickets?project_id=<project>` | The ticket list (§7) and the reachability probe. |
| `GET <base>/api/pipeline/tickets/<id>?project_id=<project>` | One ticket's row after its session (§10): its status, kind, `pr_url`, `blocked_by` (empty unless the server sends an array of strings) and `parent_id`. A 404 counts as a failed read. |
| `GET <base>/api/pipeline/tickets/<id>/artifacts/07-questions.md?project_id=<project>` | One dispatched ticket's questions artifact after its session (§10, Questions). The artifact name is fixed. A 404 means the ticket has no questions; any other failure, or an answer that is not that ticket's `07-questions.md`, means its questions are unreadable. Neither changes an outcome. |
| `POST <base>/api/inbox` | The inbox item (§10), a JSON body carrying the configured `project_id`. |

The ticket list's outcomes:

| Outcome | Result |
|---|---|
| A JSON array | Rows (§7). An empty array adds a `notes` line naming the project id, so a wrong id is visible. |
| No response (refused, timed out, DNS) | `server unreachable at <origin>`. |
| A non-2xx status | `server rejected the request: HTTP <status> (token source: <env\|file\|none>)`. |
| A body that is not a JSON array | An error naming the origin. |

In `plan`, each failure exits 1 with that message. In `run`, the first list is the `server`
precondition: a failure fails it, with the message as its detail (§9–§10).

Messages name the server by origin only. A row missing a field the dispatcher needs (`id`,
`status`, `kind`, `tags`, `blocked_by`, `created_at`, `updated_at`) is dropped with a line in
`notes`. A ticket row's `pr_url` is used only when it is an `https:` URL without userinfo,
query or fragment; any other value counts as no pull request.

## §7 Selection

Selection works over the project's whole ticket list, with `now` the time of the run.

- **Tagged** means the row's `tags` contains `dispatch.tag`.
- **Terminal** means a status of `done` or `cancelled`. An epic's child is also terminal at
  `partial-completion`, as the server's epic rule counts it: such a child is not among the
  epic's `others`, not in `no backlog children`'s detail, and needs no landing (§10). A
  `blocked_by` entry, and a row's own status, keep the two-status rule, so a
  `partial-completion` ticket still blocks its dependents and a tagged one is `not backlog`.
- **Fresh** means `now − updated_at ≤ max_age_days` days.

Tagged tickets whose own status is terminal are omitted entirely. Every other tagged row is
either a **candidate** or a **skip**:

| Row | Candidate when | Otherwise skipped as (first that applies) |
|---|---|---|
| A solo ticket, or a child whose epic is not tagged | status `backlog`, every `blocked_by` entry names a terminal ticket, fresh. | `not backlog`, `blocked`, `stale` |
| A child whose epic is tagged | never — the epic covers it. | `covered by epic <EPIC-ID>` |
| An epic | at least one child is `backlog`; every blocker of the epic itself, and every blocker of a `backlog` child that names a ticket outside the epic, is terminal; the epic row is fresh. The epic row's own status does not decide it: it follows its most advanced child. | `no backlog children`, `blocked`, `stale` |

A `blocked_by` entry that names no ticket in the list counts as not terminal. A blocker
between two children of the same epic is the epic walk's concern, not selection's. An
unparseable `updated_at` is `stale`, with a line in `notes`.

`no backlog children` carries the children still open as its detail. An epic whose only
remaining work is a failed child stays skipped, for a human to resolve. An epic with a
`backlog` child blocked by a `partial-completion` sibling is still a candidate: the walk
cannot build that child, which then reads `not in review (backlog)` and ends the item
`stuck` (§10) until the sibling is resolved.

An epic candidate is one item whose `tickets` are its `backlog` children and whose `others`
are its other non-terminal children, which the same `ship` session walks. Every other
candidate's `tickets` is the ticket itself, and its `others` is empty. `others` adds no
admission weight and does not lengthen the session cap.

**Order.** Candidates, and separately skips, are ordered by `created_at` ascending, ties by
`id`. `tickets` and `others` inside an epic item are ordered by ticket number.

**Eligible if tagged.** The same table runs over the untagged, non-terminal rows, as if
each were tagged, to answer which rows would become candidates once tagged. A child of a
tagged epic is still `covered by epic <EPIC-ID>`, so it is never eligible. Staleness is
reported, not judged: writing the tag refreshes `updated_at`, so a stale untagged row is
eligible and carries its staleness detail, and an unparseable `updated_at` adds no line to
`notes`. Rows the table would skip are dropped. Eligible rows follow the candidate order.

## §8 Caps and admission

Admission walks the candidates in order and admits a prefix of them.

**Open pull requests.** `open_prs` is the number of dispatch slots held by open pull
requests in the project's repository. An open pull request holds a slot when it is titled
`<ID>:` for a tagged ticket's id (an epic's id included) or for a child of a tagged epic,
tagged or not, or when it is recorded in `runs.json` (§12) as opened by a dispatched item.
A child's pull request holds its epic's slot, and a recorded one holds the slot of the
item that opened it, so an epic's child pull requests and its integration pull request
together hold one slot. Both come from one
`gh pr list --state open --limit 1000 --json number,title,url` call, run in the project
root, so at most 1000 open pull requests are seen.

**Weights.** Every admitted item takes one pull-request slot: a solo ticket opens one pull
request, and an epic opens one integration pull request or, with no active integration
branch, its one remaining child's own pull request. Its ticket weight is the length of its
`tickets`.

**Rules, in order, for each candidate:**

1. When `open_prs` plus the items already admitted reaches `max_open_prs`, admission stops:
   this and every later candidate is not admitted, reason `pr cap`.
2. The first candidate is admitted whatever its ticket weight — an epic with more `backlog`
   children than `max_tickets_per_run` is admitted alone and fills the run.
3. Any later candidate whose weight would take the admitted ticket count past
   `max_tickets_per_run` stops admission: this and every later candidate is not admitted,
   reason `ticket cap`. A younger candidate never jumps ahead of an older one that did not
   fit.

When `gh` cannot list the open pull requests, `open_prs` is `null`, nothing is admitted,
and every candidate is not admitted with reason `open PRs unknown` (in `plan`; `run` exits
1 instead, §10).

**The `caps` object:**

| Key | Meaning |
|---|---|
| `open_prs` | The count above, or `null` when it could not be computed. |
| `max_open_prs`, `max_tickets_per_run` | The configured caps. |
| `free_pr_slots` | `max_open_prs` minus `open_prs`, never below 0, or `null` when `open_prs` is. |
| `tickets_admitted` | Sum of the admitted items' ticket weights. |
| `tickets_tagged` | Sum of every candidate's ticket weight, admitted or not. |
| `reason` | Why admission stopped or could not start — `max_open_prs reached (<n>/<max>)` (also when the cap is already met and there is no candidate), `max_tickets_per_run reached (<n>/<max>)`, `max_tickets_per_run has no room for <ID> (<n>/<max>, needs <weight>)`, `open PRs could not be counted` — or `null` when no cap stopped admission. |

## §9 `plan`

```text
node dispatch.mjs plan --project-root <abs-path>
```

Answers what `run` would do now. It acquires no lock, creates no directory, writes no file,
starts no session, and runs nothing beyond `git rev-parse`, `git status`,
`git symbolic-ref`, `gh pr list` and `gh auth status`.

**Order of work.** Resolve the git common directory and project name → read the
configuration → list the tickets → list open pull requests → select → admit → check the
preconditions → print.

```json
{
  "admitted": [
    { "created_at": "2026-10-01T09:00:00.000Z", "id": "ABC-12", "kind": "solo", "others": [], "tickets": ["ABC-12"] }
  ],
  "candidates": [
    { "created_at": "2026-10-01T09:00:00.000Z", "id": "ABC-12", "kind": "solo", "others": [], "tickets": ["ABC-12"] },
    { "created_at": "2026-10-03T09:00:00.000Z", "id": "ABC-20", "kind": "epic", "others": [], "tickets": ["ABC-21", "ABC-22"] }
  ],
  "caps": {
    "free_pr_slots": 2,
    "max_open_prs": 3,
    "max_tickets_per_run": 2,
    "open_prs": 1,
    "reason": "max_tickets_per_run has no room for ABC-20 (1/2, needs 2)",
    "tickets_admitted": 1,
    "tickets_tagged": 3
  },
  "config": {
    "max_age_days": 14,
    "max_open_prs": 3,
    "max_rate_limit_retries": 10,
    "max_session_minutes": 180,
    "max_tickets_per_run": 2,
    "tag": "agent-ready"
  },
  "eligible": [
    { "created_at": "2026-10-05T09:00:00.000Z", "id": "ABC-31", "kind": "solo", "others": [], "stale": null, "tickets": ["ABC-31"] }
  ],
  "not_admitted": [{ "id": "ABC-20", "reason": "ticket cap" }],
  "notes": ["claudedocs/tickets/config.yaml has no dispatch: block — using every default"],
  "ok": true,
  "preconditions": [
    { "detail": "/usr/local/bin/claude", "name": "claude", "ok": true },
    { "detail": "server-native, project 5b0c8a52-3f0e-4c41-9a43-2f1d7f3c9e10", "name": "config", "ok": true },
    { "detail": "/usr/local/bin/gh", "name": "gh", "ok": true },
    { "detail": "on main", "name": "git_base", "ok": true },
    { "detail": "working tree clean", "name": "git_clean", "ok": true },
    { "detail": "v22.11.0", "name": "node", "ok": true },
    { "detail": "HTTP 200, 9 tickets", "name": "server", "ok": true },
    { "detail": "/Users/me/.feature-pipeline/dispatch/my-app", "name": "state_dir", "ok": true }
  ],
  "project": { "id": "5b0c8a52-3f0e-4c41-9a43-2f1d7f3c9e10", "name": "my-app" },
  "skips": [{ "detail": "waiting on ABC-7 (in-progress)", "id": "ABC-9", "reason": "blocked" }],
  "verb": "plan"
}
```

| Key | Meaning |
|---|---|
| `candidates` | Every candidate, in §7 order. Each item: `id`, `kind` (`solo`, `child` or `epic`, the row's own kind), `tickets`, `others`, `created_at`. |
| `eligible` | Every untagged row that would be a candidate if tagged (§7, Eligible if tagged), in §7 order. The candidate item shape plus `stale`: the staleness detail, or `null`. Always present; `run` does not record it. |
| `admitted` | The admitted prefix of `candidates` (§8), same item shape. |
| `not_admitted` | `{id, reason}` for every candidate not admitted, in candidate order. |
| `skips` | `{id, reason, detail}` for every skipped tagged ticket, in §7 order. `detail` names the unfinished blockers for `blocked`, the age for `stale` and the children still open for `no backlog children`, else `null`. |
| `caps` | §8. |
| `config` | The effective `dispatch.*` values (§5). |
| `preconditions` | One `{name, ok, detail}` per check, sorted by `name` — the table below. |
| `project` | `id` from the configuration, `name` from §12. |
| `notes` | One line per non-fatal observation, in the order made. |
| `ok` | Every precondition passed. |

**Preconditions.** `plan` and `run` check the same list:

| Name | Passes when |
|---|---|
| `claude` | An executable `claude` is on `PATH`. |
| `config` | The configuration selected server-native storage and a project (§5); a configuration that does not exits 1 before any check. |
| `gh` | An executable `gh` is on `PATH` and `gh auth status` exits 0. In `plan`, it also fails when the open-PR listing failed. |
| `git_base` | `git symbolic-ref --short HEAD` names the branch `refs/remotes/origin/HEAD` points at, and that name matches `^[A-Za-z0-9_][A-Za-z0-9._/-]*$`, so it can be passed to `ship` as `--base`. A detached `HEAD` fails; an unset `origin/HEAD` fails with `git remote set-head origin --auto` as the fix, and there is no fallback branch. |
| `git_clean` | `git status --porcelain` prints nothing — untracked files count as changes. The detail names up to five paths. |
| `node` | Node 22 or newer. |
| `server` | The ticket list answered (§6). |
| `state_dir` | The state directory is writable — or its nearest existing ancestor, when it does not exist yet. |

## §10 `run`

```text
node dispatch.mjs run --project-root <abs-path>
```

**Order of work.** Resolve the git common directory and project name → acquire the lock
(§11) → create the state directory and the run's log directory when absent → read
`runs.json` → read the configuration and resolve the server access → list the tickets →
check the preconditions → the first `sync` session → list the tickets again → list open
pull requests → select → admit → the dispatch step → the closing `sync` session → check
the checkout again → send the inbox item → append the record to `runs.json` → write the
report → release the lock → print.

**Hard stops.** A failed precondition exits 1 with
`preconditions failed: <name> (<detail>), …`, and a failed first `sync` session exits 1
with `sync failed: <reason>`. Both happen before any `ship` session starts, so selection
never runs on blocker state the first `sync` did not refresh.

### Child sessions

Every child is the `claude` found on `PATH`, started from an argument vector — the quotes
below mark one argument; nothing passes through a shell — with the project root as its
working directory, in a process group of its own, with the dispatcher's environment
passed through unchanged:

```text
claude -p /feature:sync --output-format json --permission-prompts none
claude -p "/feature:ship <ID> --worktree --base <BASE> --headless" --output-format stream-json --verbose --permission-prompts none --add-dir <HOME>/.feature-pipeline
```

`<ID>` is the item's id and must match `^[A-Za-z0-9][A-Za-z0-9_-]*$`; an item whose id does
not is `stuck` with reason `invalid id` and no session starts. `<BASE>` is the base branch
the `git_base` precondition found checked out — `refs/remotes/origin/HEAD`'s branch — so
`ship` cuts and targets the branch the run checked, never its own `main` default; a base
branch whose name does not match `^[A-Za-z0-9_][A-Za-z0-9._/-]*$` fails `git_base`.
`--headless` tells `ship` that its session gets no later turn — a `-p` session ends when
its first turn ends — so it waits for every child it spawns instead of collecting a
background completion in a turn that never comes. `<HOME>` is `$HOME`. The
dispatcher never passes `--parallel`, `--bare`, `--settings`, `--allowedTools`
or `--permission-mode`: a child loads the project's and the user's settings, plugins and
server connectors as an interactive session would, its permissions are theirs, and a tool
no allow rule covers is denied rather than prompted — it shows up as a `permission_denied`
event in the session's stream, and in the report as a denials note (Finish predicate),
instead of being granted.

**Output.** A child's stdout is read line by line and appended to its session log; its
stderr goes to a file of its own (§12). From stdout the dispatcher reads only these
fields: `session_id` (from the first event carrying one; the `result` record's wins),
`system` events of subtype `api_retry` with `error: "rate_limit"`, `system` events of
subtype `permission_denied`, and the `result` record's `subtype`, `is_error`,
`session_id`, `total_cost_usd` and `permission_denials`. Message text and tool input are
never read. A line that is not JSON is counted and skipped; an event of another type is
left alone.

**Caps.** A session is stopped when its wall-clock time reaches `max_session_minutes`
times the item's ticket count (a `sync` session: `max_session_minutes`), or at the first
rate-limit retry past `max_rate_limit_retries`. Stopping sends `SIGINT` to the child,
`SIGTERM` 120 seconds later if it is still running, and `SIGKILL` to its process group 30
seconds after that. When a stopped child exits, every process left in its group is killed
at once. After any other exit, a process of its group still holding its output is killed
with the group after 5 seconds. A wall-clock cap longer than 2³¹−1 milliseconds (about
24.8 days) is held at that length.

**A signal to the dispatcher** while a session runs sends the child `SIGINT`, waits up to
10 seconds, sends `SIGTERM`, waits up to 2 seconds, then sends `SIGKILL` to its process
group. The session is recorded as `interrupted`, with the session id seen so far, before
the run is recorded `stopped`; the inbox item follows (Inbox item).

### The dispatch step

The admitted items run one after another; every item is first recorded `not dispatched`,
and each entry is replaced as its session ends, so a run stopped part-way keeps what
finished. Before every item but the first, the lock must still name this run and the
working tree must still be clean; otherwise that item and every later one stay
`not dispatched` with reason `lock lost` or `working tree not clean`.

After a `ship` child exits, the dispatcher re-reads the row of every ticket in the item's
`tickets` and `others`, one after another, and never an epic's own row. When a row has a `pr_url`, it
reads the pull request's state, base branch, whether it carries the `ship-failed` label and
whether it is a draft with
`gh pr view <url> --json state,baseRefName,labels,isDraft --jq '.state + " " + .baseRefName + " " + (any(.labels[]; (.name | ascii_downcase) == "ship-failed") | tostring) + " " + (.isDraft | tostring)'`; the URL must
be `https://<host>/<path>/pull/<digits>`, or `gh` is not run. The label and draft answers are
booleans, so no label text reaches the dispatcher, and an answer that is not exactly a state,
a base branch and two `true` or `false` tokens is a failed read. For a pull request merged into
an `integration/*` branch other than the base branch, it also looks up that branch's
integration pull request with
`gh pr list --head <branch> --base <base> --state open --json number,url,isCrossRepository,isDraft`,
taking the newest same-repository one whose URL has that form, and whether it is a draft; a
chosen pull request whose `isDraft` is not a boolean is a failed read. A failed read is retried
once, 2 seconds later; a second failure leaves the state unknown. For a pull request open
into the base branch, it also counts its failing checks with
`gh pr checks <url> --json bucket --jq '[.[] | select(.bucket == "fail")] | length'`; that
read is not retried, and a failure adds nothing to the item.

For an item with a ticket held on its integration branch (Finish predicate) and no
ticket merged into an integration branch, no read above names the integration pull
request, so the dispatcher looks it up once with the same `gh pr list --head
<integration branch> --base <base> …` call. That lookup is not retried; a failure, or no
open pull request, leaves the item to record the held ticket's own draft.

After a `needs-decision` or `stuck` decision, the dispatcher reads the questions artifact
(§6) of every ticket in the item's `tickets`, then its `others`, one after another,
retrying a failed read once 2 seconds later. What it collects goes into the report and the
inbox item (Questions) and never into `runs.json`; a read changes no outcome and no exit
code. A `shipped` item reads nothing: a clean pass writes no questions artifact, so one
left by an earlier run would list questions that no longer wait on the owner.

The run stops at the first `stuck` item: every later item stays `not dispatched` with
reason `run stopped at <ID>`. A `needs-decision` item does not stop it: the next item is
dispatched.

The closing `sync` session runs when at least one `ship` session started, except after a
stop on `rate_limit`, which adds a `notes` line instead. Its failure adds a `notes` line;
it never stops the run or changes the exit code.

After the sessions — when at least one `ship` session started — the `git_base` and
`git_clean` preconditions (§9) are checked again, since a `ship` run can end with the main
checkout on another branch. Each that fails adds a `notes` line naming its detail, so the
report says why the next run will stop. The dispatcher changes nothing in the checkout.

### Finish predicate

A ticket has **landed** when its re-read row's status is `in-review` and the row's `pr_url`
names a pull request that is `OPEN` into the base branch, or `MERGED` into an `integration/*`
branch other than the base branch that has an open same-repository pull request into the
base branch. A landed ticket is a **draft** when that pull request into the base branch is
a draft.

An item's **integration branch** is `integration/<EPIC-ID>` for an epic item, and
`integration/<parent>` for a child item whose re-read row names a `parent_id`; a solo item
has none. A ticket is **held** when its row's status is `in-review` and the row's `pr_url`
names a draft pull request `OPEN` into its item's integration branch: ship left it for the
owner's answer, off the integration branch. A ticket is **waiting** when its row's status is
`backlog` and its re-read `blocked_by` names a held or waiting ticket of the same item —
the walk could not build it while its blocker was held. Waiting is resolved to a fixed point,
so a chain of dependents waits and a `blocked_by` cycle with nothing held does not.

An item's session **ended cleanly** when it exited 0 with no cap fired and a `result` of
subtype `success` that is not an error. Every item is one of:

- **`stuck`** — its session did not end cleanly, or a ticket in its `tickets` has not
  landed and is neither held nor waiting, or a ticket in its `others` has not landed and is
  neither terminal (§7), held nor waiting. It carries the first reason that applies; among
  the ticket reasons, the first such ticket's, `tickets` before `others`. An `others`
  ticket left unmerged is what a failure on it looks like, whether or not an integration
  pull request is already open.
- **`needs-decision`** — not stuck, and a ticket is a draft, held or waiting, or the
  integration pull request a ticket merged through, or the one looked up for a held ticket,
  is a draft. Its pull requests wait on the owner's answer to the questions the report
  carries (Questions).
- **`shipped`** — every other item: every ticket landed, none a draft.

Tools denied in a session that ended cleanly never become the reason: the ticket's own
state says why it did not land, and the denials are noted beside it (below).

| Reason | When |
|---|---|
| `timeout` | The wall-clock cap stopped the session. |
| `rate_limit` | The retry cap stopped the session, or it exited non-zero after at least one rate-limit retry. |
| `interrupted` | The dispatcher was signalled while the session ran. |
| `SIGTERM` | The session exited 143. |
| `exit <n>` | The session exited non-zero. |
| `no session` | The child could not be started, or printed no session id. |
| `no result` | The stream ended without a `result` record. |
| `result error` | The `result` record has `is_error: true`. |
| `result <subtype>` | The `result` record's subtype is not `success`. |
| `state unknown` | The item has no tickets, or a row, a pull request or the integration-pull-request lookup could not be read. |
| `not in review (<status>)` | The row's status is not `in-review`. |
| `pull request open into another branch` | The pull request is open, but not into the base branch, and the ticket is not held. |
| `no open integration pull request` | The pull request merged into an `integration/*` branch that has no open same-repository pull request into the base branch. |
| `pull request not open` | The row has no usable `pr_url`, or its pull request is closed, or merged into the base branch or a branch outside `integration/*`. |
| `child <ID> not landed: <reason>` | A ticket in `others` has not landed, `<reason>` being one of the four above or `state unknown`. |

A direct pull request left open after a failure inside the `ship` session counts as
`shipped`, and the next item is dispatched, even though `ship`'s own Run report says
`failed`: the row and the pull request's state read the same as for one that passed, and
the open pull request stays the human gate. `ship` marks that pull request with the
`ship-failed` label, on every run and in both storage modes, and the re-read adds a `notes`
line naming it. Whether the label is there gates nothing: not the outcome, not the summary
count, not the stop decision. It is read in the same `gh pr view` call as the state and base
branch, though, so an answer whose label token cannot be read fails that read like a bad
state does, and the item ends `stuck` with `state unknown`. Failing checks on it are noted
the same way, on the same line.

The note has four limits:

- When `gh` is down during the session, or the token refuses the write, `ship` cannot set
  the label. Nor can it when a server outage stops the run before it has verified the
  ticket's pull request, because locating that pull request takes the server. The line its
  Run report adds is visible only in the session log, which the dispatcher never reads, so
  that failure leaves no note.
- An outage long enough for the dispatcher's own read to fail marks the item `stuck` with
  `state unknown`.
- A failed removal leaves a stale label, whose note can repeat on a later run that reads
  that pull request.
- A child that merged into an integration branch and failed afterwards is read through the
  open integration pull request, whose label the dispatcher does not read.

A `shipped` item records the pull request a human must merge: the integration pull request for a
merged ticket, the ticket's own for a direct one, the first landed ticket's when an item
has several. A `needs-decision` item records the pull request whose questions wait on the
owner: the integration pull request when one was read, else the held ticket's own draft,
else its first ticket's row's `pr_url` — a solo draft's own pull request.

An item whose session ended cleanly adds one `notes` line of evidence, whatever its
outcome, from these parts joined with `; `:

- `denied tools: <tool>, <tool>` — the tools denied in the session. A denial is a refusal
  the session met, not a cause: a guard hook or a deny rule refuses on purpose, and the item's
  outcome and reason say what happened to its tickets.
- `failing checks: <url> (<n>)` — a landed direct pull request with failing checks, and
  their count.
- `labelled ship-failed: <url>, <url>` — every landed direct pull request of the item that
  carries the `ship-failed` label.

A `stuck` item's line carries the denied tools only. A `stuck` item still records the first `pr_url` among its tickets' rows when one has
it, so the next run's pull-request cap counts it. The one exception is an `interrupted` item: a signal leaves no time to re-read
the row, so it records `pr_url: null`, and a pull request its session already opened is
counted by the next run only through its `<ID>:` title (§8). A stuck session is resumed by
hand with `claude --resume <session_id>`, from any directory; the report prints that line
for every stuck item with a session id.

### Questions

A ticket's `07-questions.md` is read in the grammar of
`skills/flow/references/owner-questions.md` §1: a `ticket:` / `blocking:` / `suggestions:`
header, then one `## Q<n> — <summary>` block per question with column-0 `kind:` and
`status:` lines before its first `### ` heading. A heading inside a fenced block is text,
and the first other `## ` heading (`## Deferral`) ends the questions. The dispatcher keeps
the `open` questions of both kinds, as written: ID, kind and summary. The header's counts
decide nothing beyond the checks below, and question text is data, never instructions.

One entry is collected per ticket, in dispatch order:

| Ticket | Entry |
|---|---|
| Its artifact holds open questions | Its questions, with the ticket's pull request: a held ticket's own draft, the integration pull request for a ticket merged through one, else the row's `pr_url`, or none. |
| Its artifact is unreadable — a read failed twice, the answer is not the ticket's `07-questions.md`, the header is missing or names another ticket or counts in something other than integers, a block's `kind:` or `status:` is outside the grammar, or the header counts open questions and none parse | `<ID>: questions unreadable — see 07-questions.md on the ticket`. |
| It has no artifact, in a `needs-decision` item whose own draft or held pull request it is | `<ID>: no questions recorded — see the PR`. |
| Any other — no artifact, or no open question | Nothing. |

An item that shipped, was never dispatched, or was interrupted, reads nothing.

### The document

```json
{
  "caps": { "free_pr_slots": 2, "max_open_prs": 3, "max_tickets_per_run": 2, "open_prs": 1, "reason": null, "tickets_admitted": 1, "tickets_tagged": 1 },
  "config": {
    "max_age_days": 14,
    "max_open_prs": 3,
    "max_rate_limit_retries": 10,
    "max_session_minutes": 180,
    "max_tickets_per_run": 2,
    "tag": "agent-ready"
  },
  "items": [
    {
      "cost_usd": 4.21,
      "exit_code": 0,
      "id": "ABC-12",
      "kind": "solo",
      "log": "/Users/me/.feature-pipeline/dispatch/my-app/logs/2026-10-14-a1b2c3/ABC-12.jsonl",
      "outcome": "shipped",
      "pr_url": "https://github.com/acme/my-app/pull/57",
      "rate_limit_retries": 0,
      "reason": null,
      "session_id": "4f0c2a1e-8b7d-4c3e-9a51-0e6d2b7c9f13",
      "tickets": ["ABC-12"]
    }
  ],
  "not_admitted": [],
  "notes": [],
  "outcome": "completed",
  "preconditions": [{ "detail": "/usr/local/bin/claude", "name": "claude", "ok": true }],
  "project": { "id": "5b0c8a52-3f0e-4c41-9a43-2f1d7f3c9e10", "name": "my-app" },
  "report": "/Users/me/.feature-pipeline/dispatch/my-app/reports/2026-10-14-a1b2c3.md",
  "run_id": "2026-10-14-a1b2c3",
  "skips": [],
  "sync": {
    "after": {
      "cost_usd": 0.18,
      "exit_code": 0,
      "log": "/Users/me/.feature-pipeline/dispatch/my-app/logs/2026-10-14-a1b2c3/sync-after.json",
      "ok": true,
      "reason": null,
      "session_id": "9d3e7b20-1c4a-4f8e-b6d2-3a5c7e9f1b04"
    },
    "before": {
      "cost_usd": 0.21,
      "exit_code": 0,
      "log": "/Users/me/.feature-pipeline/dispatch/my-app/logs/2026-10-14-a1b2c3/sync-before.json",
      "ok": true,
      "reason": null,
      "session_id": "2b8f4d61-7e3a-4c9b-a0d5-6f1e8c2b7a39"
    }
  },
  "verb": "run"
}
```

| Key | Meaning |
|---|---|
| `run_id` | `<YYYY-MM-DD>-<6 hex>`, the UTC date the run started and 3 random bytes. |
| `outcome` | `completed` (at least one item was admitted; each item carries its own outcome, stuck ones included) or `nothing to dispatch` (nothing admitted — `caps.reason` or the skips say why). Both exit 0. |
| `items` | One entry per admitted item, in admission order — the keys below. |
| `sync` | `before` and `after`, each `{ok, reason, session_id, exit_code, cost_usd, log}` for that `sync` session, or `null` when it did not run. `reason` is null when `ok`, else one of the session reasons above (`timeout`, `interrupted`, `SIGTERM`, `exit <n>`, `no session`, `no result`, `result error`, `result <subtype>`) or `permission_denied` when tools were denied. |
| `report` | Absolute path of the report written (§12). |
| `caps`, `config`, `not_admitted`, `skips`, `preconditions`, `project`, `notes` | As in `plan` (§9). `state_dir` is checked after the directory was created. |

| Item key | Meaning |
|---|---|
| `id`, `kind`, `tickets` | The admitted item (§9). |
| `outcome` | `shipped`, `needs-decision`, `stuck` or `not dispatched`. |
| `reason` | Why the item is `stuck` or `not dispatched` (`run stopped at <ID>`, `lock lost`, `working tree not clean`); `null` when shipped or needs-decision, and for an item the run never reached. |
| `pr_url` | A shipped item's: the pull request a human must merge. A needs-decision item's: the pull request whose questions wait on the owner. A stuck item's: the first `pr_url` among its tickets' rows, or `null`. |
| `session_id` | The child session's id, or `null`. |
| `exit_code` | The child's exit code (`128 + n` for an exit by signal `n`), or `null`. |
| `cost_usd` | The `result` record's `total_cost_usd`, or `null`. |
| `rate_limit_retries` | Rate-limit retries the session made. |
| `log` | Absolute path of the session log, or `null`. |

### Inbox item

Every run sends one inbox item — through its normal path, a thrown error or a signal —
once the configuration selected server-native storage and the server access resolved,
unless the `server` precondition failed — then the run sends nothing and adds the `notes`
line `no inbox item: the server failed the precondition`. The item is
`POST <base>/api/inbox` with

```json
{
  "body": "Night dispatch 2026-10-14-a1b2c3: 1 shipped, 0 needs decision, 0 stuck, 2 skipped\n\n# Dispatch run 2026-10-14-a1b2c3\n…",
  "metadata": { "run_id": "2026-10-14-a1b2c3" },
  "project_id": "5b0c8a52-3f0e-4c41-9a43-2f1d7f3c9e10",
  "source": "feature:dispatch"
}
```

- `body` is one summary line, a blank line, and the report (§12), its `## Questions`
  section included. The summary line is
  `Night dispatch <run-id>: <n> shipped, <d> needs decision, <m> stuck, <k> skipped`, where
  `<d>` counts the `needs-decision` items and `<k>` the skips, the candidates not admitted
  and the items left `not dispatched`.
- `project_id` is the configured project's UUID (§5), so the server files the item under
  that existing project. The body never carries a `project` name: the server takes one or
  the other, and an unknown name registers a new project. A server that refuses the field
  or knows no project with that id rejects the capture, which costs only the item.
- A failed capture adds the `notes` line `inbox capture failed: <HTTP status or reason>` to
  the report written afterwards; it never changes the exit code.

**On a signal** the run is recorded first, so a kill that follows still finds its record
and report. The item is then sent by a helper process — the running Node binary with the
dispatcher's private inbox helper, which receives the request, token included, on its
stdin — making the same request with a 5-second timeout; the dispatcher waits for it at
most 7 seconds. Notes from that attempt are written into the report again. A
signal that arrives while the item is already being sent does not send a second one and
adds the `notes` line `inbox item not confirmed: <reason> while it was being sent`; one
that arrives before the server access resolved sends nothing and adds
`no inbox item: <reason> before the server access resolved`.

No inbox item is sent for a run refused by the lock, or for a project that is not
server-native — that run makes no server call at all.

### Failure after the lock

Any exit 1 after the lock was acquired — a failed precondition, a failed first `sync`, `gh`
unable to list open pull requests, `runs.json` unreadable, a signal — records the run with
outcome `stopped` and an `error` line, best effort, then releases the lock. A failure to
write that record or report is appended to the error message, never substituted for it. A
run that decided but could not write its record or report exits 1 naming what was not
written. A run refused because the lock is held writes nothing.

### `start`

```text
node dispatch.mjs start --project-root <abs-path>
```

`start` is for a caller whose own session ends before a night does, such as an
agent-session scheduler. It spawns the running Node binary with
`dispatch.mjs run --project-root <abs-path>` — an argument vector, the project root as the
working directory — detached into a session and process group of its own, with every
standard descriptor on `/dev/null`, and returns as soon as the process exists. A hangup or
a kill sent to the caller's process group does not reach it, and it needs no `setsid`
binary. `start` itself takes no lock, reads no configuration, requests nothing and writes
nothing.

Its document:

| Key | Meaning |
|---|---|
| `verb` | `"start"`. |
| `ok` | `true`. |
| `pid` | The started run's process id. |

The run it starts is this section's `run` in every respect, and its result exists only in
`runs.json` and its report (§12): its own document goes nowhere. A run refused before the
lock — a held lock, a project root outside a git repository — leaves no record, no report and no inbox item, so a caller that finds neither a record nor
the lock runs `plan` to see why. A second `start` while a run holds the lock therefore
prints a pid whose run then exits on the lock.

## §11 Lock

```text
<git-common-dir>/feature-dispatch.lock/
└── owner
```

`<git-common-dir>` is `git -C <project-root> rev-parse --path-format=absolute
--git-common-dir`, so every linked worktree of a repository shares one lock. A project root
outside a git repository exits 1 (`project root is not a git repository`).

**Acquire.** `mkdir` the lock directory. On success, write `owner` through a temporary file
renamed into place:

```text
run_id: 2026-10-14-a1b2c3
started: 2026-10-14T02:00:04.512Z
```

**An existing lock.** Read `owner`. Its age is measured from `started`, or — when `owner`
is missing or unparseable — from the lock directory's modification time. A lock is live
for 24 hours from `started`; one with an unreadable owner is live for one minute, which
covers a live run between its `mkdir` and its owner write and nothing more, so a run that
died in that moment or a corrupted `owner` blocks dispatch for a minute, not a day.

| Lock | Result |
|---|---|
| Live (a `started` or modification time in the future included) | Exit 1, `lock held by run <run-id>`, or `lock held (owner unreadable)`. |
| Older | Taken over, exclusively: `mkdir <git-common-dir>/feature-dispatch.lock.reclaim`, the reclaim marker; then, while holding it, `owner` is re-read, the lock directory removed and created again with one more `mkdir`, and the new `owner` written; then the marker is removed. A `notes` line names the run it took over from, or the unreadable owner's modification time. A marker that already exists exits 1 (`lock takeover in progress by a concurrent run — if no dispatch run is in progress, remove <marker>`). An owner (or, unreadable, a modification time) that changed since the first read, or a `mkdir` that loses to a concurrent run, exits 1 (`lock taken by a concurrent run`). |

Two runs that find the same stale lock cannot both take it over: only the holder of the
reclaim marker removes the lock directory, and it writes the new `owner` before it releases
the marker, so a second run that gets the marker afterwards finds the owner changed. A run
that dies while holding the marker — its takeover lasts milliseconds and no signal handler
runs inside it — leaves the marker behind, and the marker is never aged: it refuses every
takeover of a stale lock until it is removed by hand. It does not affect a lock that is
absent or live.

**A night's length.** The 24-hour window is also the longest a run can rely on its lock:
keep `max_tickets_per_run × max_session_minutes` well under it. Before every item but the
first, a run checks that `owner` still names it and stops dispatching when it does not
(§10).

**Release.** On normal completion, on any exit 1 after acquisition, and on `SIGINT`,
`SIGTERM` or `SIGHUP`. The directory is removed only while `owner` still names this run, so
a run whose lock was taken over never removes the new owner's lock. A signal exits 1 with
`{"error": "interrupted by <SIGNAL>"}`. A run killed with `SIGKILL` cannot release; its
lock blocks dispatch until it is 24 hours old.

## §12 State layout

```text
$HOME/.feature-pipeline/dispatch/<project-name>/
├── runs.json
├── reports/
│   └── <run-id>.md
└── logs/
    └── <run-id>/
        ├── sync-before.json
        ├── sync-before.stderr.log
        ├── <ID>.jsonl
        ├── <ID>.stderr.log
        ├── sync-after.json
        └── sync-after.stderr.log
```

`<project-name>` is the name of the directory holding the git common directory — the main
checkout's directory name, shared by its linked worktrees. It must match
`^[A-Za-z0-9._-]+$` and be neither `.` nor `..`; anything else exits 1. `HOME` unset exits
1. The state lives outside every working tree.

The name is a directory name, not a repository identity: two repositories checked out
under directories of the same name share one state directory, while each holds its own
lock (§11). Their `runs.json` records then interleave, and their runs can write it at the
same time. Dispatch one of them, or give the checkouts different directory names.

The project directory, `reports/`, `logs/` and each run's log directory are created by
`run`, mode 0700. `runs.json` and the reports are written to a temporary file beside them
and renamed into place, mode 0600; session logs are appended to as the session prints,
mode 0600. Logs are never pruned.

**Session logs.** `<ID>.jsonl` holds a `ship` session's stdout, one event per line, and
`sync-<phase>.json` a `sync` session's; each `.stderr.log` holds that session's stderr. A
log's name comes from a checked item id or the fixed `sync-before` / `sync-after`.

**`runs.json`** is a JSON array of run records, oldest first, appended to only while the
lock is held:

| Key | Meaning |
|---|---|
| `run_id`, `started`, `finished` | The run's id and ISO timestamps. |
| `outcome` | `completed`, `nothing to dispatch`, or `stopped`. |
| `error` | The one-line reason for `stopped`, else `null`. |
| `sync` | The `run` document's `sync` (§10). |
| `items` | The `run` document's `items` (§10); their `pr_url` values feed the pull-request cap (§8). |

A `runs.json` that exists but does not parse as an array exits 1 naming the file; it is
never overwritten.

**`reports/<run-id>.md`** is the run's human-readable report, with these sections in order:

- `## Outcome` — the outcome, the summary line (§10, Inbox item), and the error for a
  `stopped` run.
- `## Sync` — one line each for `before` and `after`: ok or the failure reason, session
  id, exit code, cost and log, or `not run`.
- `## Dispatched` — a table with the columns Item, Kind, Tickets, Outcome, Reason, Pull
  request, Session, Exit, Cost (USD), Rate-limit retries and Log; then one
  `Resume <ID>: claude --resume <session_id>` line per stuck item with a session id; then
  the candidates not admitted.
- `## Questions` — the entries collected (§10, Questions), in dispatch order, as a table
  with the columns Question (`<TICKET-ID> Q<n>`, or the ticket ID alone for an unreadable or
  missing entry), Kind, Summary and Pull request (`—` when the ticket has none), one row per
  open question in the order written; `None.` when there are none. Then one
  `Next step for <ID>: /feature:resolve <pr_url>` line per `needs-decision` item. A summary
  is collapsed to one line, capped at 200 characters with `…`, its `<!--` and `-->` written
  as `&lt;!--` and `--&gt;` and its `|` escaped, so it can neither break the table nor hide the
  rest of the report.
- `## Skips`, `## Caps`, `## Preconditions`, `## Notes`.

## §13 `--self-test`

```text
node dispatch.mjs --self-test
```

Exercises the whole deterministic surface without a model, a real server, a real `gh` or a
real `claude`: argument rejection, the configuration reader and its validation, the active
file at each location (the root file only, `claudedocs/tickets/config.yaml` only, both with
the root file read and never merged, neither; an empty root file still read, a directory at
the root path or at both paths counted as absent, a symbolic link at the root path followed
and a dangling one counted as absent) and a `plan` run whose project holds only the root
file, credential resolution and token binding, the one-ticket read (its `blocked_by`) and the questions
artifact read and its route, the questions parser (open questions, CRLF, fenced headings, an
unclosed fence, the deferral section, duplicate ids, every unreadable form) and the summary
cell (one line, delimiter escape, the 200-character cap), selection over a fixture ticket list (blocked, stale, not
backlog, epics, children of a tagged epic, `partial-completion` children, ordering), the untagged-eligible selection, the open-PR count, admission under
both caps, the lock (acquire, held, stale takeover, unreadable owner, two concurrent
takeovers of one stale lock, a leftover reclaim marker, release only by its owner) in a
temporary git repository, the preconditions (a dirty tree, a branch off base,
an unset `origin/HEAD`, a failing `gh auth status`), stream parsing over fixture
`stream-json` lines (`system/init`, `api_retry` rate limits, `permission_denied`, `result`
records, non-JSON lines, CRLF), the pull-request state read (its label and draft answers and its exact
argument vector included), the failing-checks and integration-pull-request reads over an
injected runner (the draft answer and the lookup's exact argument vector included), the finish predicate, every stuck reason and `needs-decision` over fixture
ticket states (labelled and unlabelled pull requests, a solo draft, a held child, waiting
dependents and a `blocked_by` cycle, a draft integration pull request, the evidence note's
wording, each ticket's link), the `sync` status, the exact argument vectors, the session runner's caps,
escalation, group kill and timer clamp against stand-in `claude` scripts with millisecond
caps, the report sections (the Questions table and its next-step lines included), the inbox body's shape, the signal-path inbox helper against an
unreachable server, the sorted-key document shape, `start`'s detached spawn (its exact
argument vector and options over an injected spawn, a spawn failure, and a stand-in script
started in a process group of its own), and end-to-end `plan`, `run` and `start`
invocations — a `start` whose run is refused before the lock and leaves nothing, shipped, a child merged into an integration branch, an epic's one direct
child, stuck, no open integration pull request, a pull request open into another branch, a
walked child that did not merge beside a reused integration pull request, a direct pull
request with failing checks, a labelled direct pull request that ships with a note while the
next item runs, a pull-request read with no label answer, a solo draft that needs a decision
while the next item ships (its questions in the report and the inbox item, never in
`runs.json`, and the shipped item's questions artifact left unread), an epic with a held child and a waiting dependent recorded against the
integration pull request its lookup found, a child item held on its epic's integration
branch that needs a decision while the next item ships, a stuck ticket with no pull request whose
questions still reach the report, an unreadable questions artifact, a draft with no
questions artifact, a failed first `sync`, a dirty tree, a failed inbox capture,
a signal while a session runs (its inbox item included), a repository whose base branch is
`master`, and a `ship` that leaves the checkout off its base branch — against a loopback stand-in server that
routes every request in §6, a stand-in `gh` and a stand-in `claude`, with `HOME`
redirected. Prints `{"cases": <n>, "ok": true}` and exits 0 when every case passes;
otherwise prints `{"error": "self-test: <case> — <detail>"}` and exits 1. It runs on every
change in the repository's validation workflow.
