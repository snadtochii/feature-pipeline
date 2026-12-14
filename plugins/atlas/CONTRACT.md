# The atlas contract

Authoritative surface between `server/cli.mjs`, the `annotate` skill and the human who
reviews code in the viewer. The contract fixes the verbs, their flags, the stdout and stderr
output, the exit codes, resume, the notes-file schema, the anchor rule, the HTTP routes and
their guards, the file-listing and reading rules, the seam between the skill and the
server, the self-test, the overview document, the overview data verbs that produce it, the
diagram document with the `diagram` verb that checks it, shows it, compiles it to its Mermaid
projection and compares a proposed one with the current one, the graph file with
the `graph` verb that writes it, and the `fold`, `facts` and `fit` verbs that compute the
architecture skill's module map, facts table and Fit count from it. The implementation under `server/` and `ui/` is private and may change without
changing this file. Header comments in `server/` and `ui/` explain mechanics only; where one
restates a fact this file fixes and disagrees with it, this file governs.

The division of labour: the server owns **mechanics** (listing the files, serving the viewer,
guarding requests, saving the notes file); the skill owns **judgment** (what the notes mean
and what to do about them). The server never reads the skill's state, and the skill reads the
notes file only between rounds and after the run ends; every save is atomic (§6), so each read
sees a whole file.

---

## §1 Invocation

```text
node <plugin-root>/server/cli.mjs annotate [--root <dir>] [--scope <path>]... [--out <file>] [--overview <file>] [--diagram <file>] [--port <n>] [--token <token>] [--no-open]
node <plugin-root>/server/cli.mjs wait <url> [--after <n>]
node <plugin-root>/server/cli.mjs measure --root <dir> [--scope <path>]... --out <file> --hotspots <file>
node <plugin-root>/server/cli.mjs graph --root <dir> [--scope <path>]... --out <file> [--depth <n>]
node <plugin-root>/server/cli.mjs assemble --measurements <file> [--roles <file>] [--explorer <file> | --explorer-unavailable <reason>] --out <file>
node <plugin-root>/server/cli.mjs fold --graph <file> --fold <file> --out <file>
node <plugin-root>/server/cli.mjs facts --root <dir> [--scope <path>]... --diagram <file> --out <file>
node <plugin-root>/server/cli.mjs fit --graph <file> --sites <file>
node <plugin-root>/server/cli.mjs diagram --check <file> [--root <dir>]
node <plugin-root>/server/cli.mjs diagram --mermaid <file> --out <file> [--against <file>] [--root <dir>]
node <plugin-root>/server/cli.mjs diagram <file> [--root <dir>] [--port <n>] [--token <token>] [--no-open]
node <plugin-root>/server/cli.mjs diagram <file> --against <file> [--root <dir>] [--port <n>] [--token <token>] [--no-open]
node <plugin-root>/server/cli.mjs --self-test
```

| Part | Meaning |
|---|---|
| `<plugin-root>` | The installed `atlas` plugin directory. The skill runs it as `${CLAUDE_PLUGIN_ROOT}`. |
| `annotate`, `wait`, `measure`, `graph`, `assemble`, `fold`, `facts`, `fit`, `diagram` | The nine verbs. `wait`, `measure`, `graph`, `assemble`, `fold`, `facts`, `fit` and `diagram` are recognised only as the first argument, and their positional arguments must be exactly the verb — `wait <url>` for `wait`, `diagram <file>` for `diagram`. Otherwise the first positional argument must be `annotate`; further positional arguments are ignored. `diagram` has four forms: `diagram --check <file>` checks the file and the evidence its arrows cite, `diagram --mermaid <file> --out <file>` checks it the same way and writes its Mermaid projection (§17) — with `--against <file>`, the projection of a comparison (§18) —, `diagram <file>` with neither flag starts a diagram session, and `diagram <file> --against <file>` starts a comparison session (§18). |
| flags | §4. |
| `--self-test` | Runs the self-test (§12) instead of a review. It takes no verb and no other argument; given with anything else it is a bad invocation (§3). |

Only `cli.mjs` is a command. Everything under `server/lib/` is private to the implementation
and may change shape without changing this contract.

**Runtime.** Node 22 or newer; the server uses the standard library only. The viewer carries
one vendored library, highlight.js 11.12.0 (BSD-3-Clause), under `ui/vendor/`, loaded only
through `ui/syntax.js`; nothing is installed, downloaded or built at runtime. Update
procedure: `README.md`, "Vendored highlight.js". `git` is optional: it makes the listing
git-aware and fills `revision` (§6, §10).

**Lifecycle.** `annotate` validates its arguments, reads the notes file when resuming (§5),
resolves the root and scope, reads and checks the diagram file when `--diagram` names one or
the resumed file records one (§15), lists the files (§10), reads and checks the overview file when
`--overview` names one (§13), binds the port, writes the notes file as
`draft`, prints the stderr block (§2) and opens the viewer unless `--no-open` is given. A run
with a diagram shows it on the viewer's Diagram tab, where the human edits it as in a diagram
session, each edit saved to the diagram file as it is made, except while a round is out (§8);
its boxes and arrows take notes (§7). The run then spans rounds. Each Send in the viewer (`POST /api/submit`, §8) ends a round: every note
not yet sent is stamped with the new round number, the round is recorded in the notes file
with the diagram's structural changes since the round's starting file (§6), and the server
keeps serving on the same port with the same token, so the human can go on and send the next
round. The run ends once, on whichever comes first: Finish
(`POST /api/finish`, from the viewer or from the skill with the same token), Cancel
(`POST /api/cancel`), or `SIGINT` / `SIGTERM`. The notes file then takes its final status,
every held wait is answered, and the process prints the result document (§2) and exits 0
(§8, "The end of the run"). A run lasts as long as the review.

`wait` validates its arguments (§3), sends one request to the run's `GET /api/wait` (§8) and
holds it open until the next round is sent or the run ends. It then prints the wait document
(§2) and exits 0. It never polls and reads nothing from disk: the run URL carries the port and
the token.

`measure` validates its arguments (§3), lists the files under the scope (§10), measures each
(§14), and writes the measurement document to `--out` and the hotspot table to `--hotspots`.
It then prints the measure document (§2) and exits 0. It binds no port and reads only the
listed files, the `tsconfig.json` files at or below the root with the configs they extend, and
`git`'s output; the Svelte config files of §14 it tests for existence and does not read.

`graph` validates its arguments (§3), lists the files under the scope (§10), scans each listed
file of a scanned kind for its import sites (§14), builds the graph file of §16 — with the
collapsed graph when `--depth` is given — and writes it to `--out`. It then prints the graph
document (§2) and exits 0. It binds no port and reads only the listed files of a scanned kind
and the listed files they import, the `tsconfig.json` files at or below the root with the
configs they extend, and `git`'s output; the Svelte config files of §14 it tests for existence
and does not read.

`assemble` validates its arguments (§3), reads the measurement document `measure` wrote and
the roles file and the explorer output when given — or takes the reason `--explorer-unavailable`
gives in place of the explorer output — builds the overview document of §13 from them (§14),
checks it, and writes it to `--out`. It then prints the assemble document (§2) and
exits 0. The file it writes is the one `annotate --overview` reads.

`fold` validates its arguments (§3), reads the graph file, which must hold its collapsed graph
(§16), and the fold file, builds the module map from them (§19), and writes it to `--out` in
canonical form (§15). It then prints the fold document (§2) and exits 0. It binds no port, reads
nothing but its two input files, and writes nothing but `--out`.

`facts` validates its arguments (§3), reads and checks the diagram file (§15), lists and
measures the files under the scope as `measure` does (§10, §14), builds the diagram's facts table
(§19) and writes it to `--out`. It then prints the facts document (§2) and exits 0. It binds no
port, reads what `measure` reads and the diagram file, and writes nothing but `--out`.

`fit` validates its arguments (§3), reads the graph file, which must hold its collapsed graph
(§16), and the sites file, counts the sites against the graph (§19), prints the fit document (§2)
and exits 0. It binds no port and writes nothing; it reads its two input files and, under the
graph's root, each site's file under the reading rules (§10), and tests each new file and its
folder for existence.

`diagram --check` validates its arguments (§3), reads and checks the diagram file (§15),
resolves the root by the diagram session's rule below, reads each file an arrow cites as
evidence under the reading rules (§10) and checks that the cited line is in it (§15), prints
the diagram document (§2) and exits 0. It binds no port and writes nothing.

`diagram --mermaid` validates its arguments (§3), runs `diagram --check`'s read, shape check,
root and evidence check, compiles the document to its Mermaid projection (§17), writes it to
`--out`, prints the Mermaid document (§2) and exits 0. It binds no port, writes nothing but
`--out`, and never writes the diagram file.

`diagram --mermaid` with `--against <file>` compiles a comparison (§18): `<file>` is the
proposed document and `--against` the current one. It validates its arguments (§3), runs
`diagram --check`'s read, shape check, root and evidence check on `<file>`, then the read, shape
check and evidence check on the `--against` file under the root `<file>` resolved, compiles the
comparison's projection (§18), writes it to `--out`, prints the comparison's Mermaid document
(§2) and exits 0. It binds no port, writes nothing but `--out`, and never writes either diagram
file.

A diagram session (`diagram <file>`) is a run that shows the diagram in the viewer and saves
the human's edits to the diagram file as they are made (§8, §15). It validates its arguments (§3), reads and checks the diagram file (§15), resolves the root —
`--root` when given, else the top level of the git repository holding the diagram file's
directory, else that directory — lists the files the diagram links (§10), binds the port,
prints the stderr block (§2) and opens the viewer unless `--no-open` is given. It keeps no
notes file and sends no rounds. The session ends once, on Finish (`POST /api/finish`, §8) or
`SIGINT` / `SIGTERM`; the process then prints the diagram session document (§2) and exits 0.
It writes only the diagram file, and only on a save (`PUT /api/diagram`, §8): the path is
fixed when the session starts, and the server writes nowhere else.

A comparison session (`diagram <file> --against <file>`) is a run that shows `<file>`, the
proposed document, against the `--against` file, the current one, in the viewer, read-only
(§18). It validates its arguments (§3), reads and checks `<file>` and then the `--against`
file (§15), resolves the root from `<file>` by the diagram session's rule, lists the files
either document links (§10), binds the port, prints the comparison session's stderr block (§2)
and opens the viewer unless `--no-open` is given. It runs no evidence check, as a diagram
session runs none. It keeps no notes file, sends no rounds and saves nothing. The session ends
once, on Finish (`POST /api/finish`, §8) or `SIGINT` / `SIGTERM`; the process then prints the
comparison session document (§2) and exits 0. It writes nothing.

## §2 Output rules

**stdout** carries exactly one JSON document on every handled exit, with two-space
indentation and one trailing newline, and nothing else. It has one of fifteen shapes.

The result document, on exit 0 from `annotate`, printed once, when the run ends, with its keys
in this order:

| Key | Value |
|---|---|
| `status` | `finished`, `cancelled` or `interrupted` (§6). |
| `out` | The absolute path of the notes file. `null` only when a run cancelled before any round was sent had no notes and a blank `overall`, so no file remains (§6). |
| `annotations` | The number of notes in the file, sent and unsent — a count, not the notes. |
| `rounds` | The number of rounds sent — a count, not the rounds. |
| `root` | The absolute root. |
| `scope` | The scope as root-relative paths, `.` for the root itself; `[]` when no scope was given, so the whole root is listed — or, in a run with a diagram, the files it links (§10). |

The wait document, on exit 0 from `wait`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `sent` when a round was sent; otherwise the run's end status, `finished`, `cancelled` or `interrupted`. |
| `round` | The run's round count when the server answered: the round just sent for `sent`, the number of rounds sent for an end. |
| `out` | The absolute path of the notes file; `null` when the end of the run deleted it (§6). |

The wait document carries no notes and no changes: a round's notes and, in a run with a
diagram, its structural changes are read from the notes file at `out` — the notes by their
`round` (§7), the changes from the round's `rounds` entry (§6).

The error document, on exit 1 or 2: `{"status": "error", "error": "<reason>"}`. `<reason>` is
for humans and may span lines: an argument-parse failure appends the usage line after a
newline.

The self-test document, on exit 0 from `--self-test` (§12): `{"cases": <n>, "ok": true}`, where
`<n>` is the number of cases run. A failing self-test prints the error document.

The measure document, on exit 0 from `measure`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `out` | The absolute path of the measurement document written (§14). |
| `hotspots` | The absolute path of the hotspot table written (§14). |
| `files` | The number of files measured. |
| `churn` | `git` when the root is in a git repository, so churn was counted from it; `null` when it is not, so every `churn` is `null` (§14). |

The graph document, on exit 0 from `graph`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `out` | The absolute path of the graph file written (§16). |
| `files` | The number of nodes. |
| `edges` | The number of file-level edges. |
| `outside` | The number of outside sites. |
| `churn` | `git` or `null`, as in the measure document. |
| `depth` | The `--depth` given; `null` without it. |
| `modules`, `module_edges`, `cycles` | The number of modules, module edges and cycles of the collapsed graph (§16); `null` without `--depth`. |
| `test_files` | The number of test files the collapsed graph leaves out (§16); `null` without `--depth`. |

The assemble document, on exit 0 from `assemble`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `out` | The absolute path of the overview document written (§13). |
| `files` | The number of file entries. |
| `candidates` | The number of candidates kept. |
| `dropped` | The number of explorer blocks dropped (§14). |
| `notices` | The number of notices. |

The fold document, on exit 0 from `fold`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `out` | The absolute path of the module map written (§19). |
| `boxes`, `arrows` | The number of boxes and arrows in it. |
| `arrows_line` | The line of the map's text, counted from 1, on which `"arrows"` begins: the lines above it hold the groups and the boxes with their file lists. |
| `needs_text` | One `{"from", "to", "count"}` per arrow the fold file gives no text, in the map's arrow order: it has the label `imports` and an empty `why`. `[]` when every arrow has text. |
| `cycles` | One `{"boxes", "unnamed"}` per cycle among the boxes (§19): its members' labels, and the arrows between two of them whose `why` does not name every member, each `<from> -> <to>`. `[]` without a cycle. |

The facts document, on exit 0 from `facts`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `out` | The absolute path of the facts table written (§19). |
| `boxes` | The number of rows: the diagram's boxes. |
| `churn` | `git` or `null`, as in the measure document. |
| `not_measured` | The files the boxes list that the measurement does not, in box order; `[]` when there is none. |

The fit document, on exit 0 from `fit`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `sites` | One `{"at", "where", "what"}` per site and then per new file, in the sites file's order: `at` is `<path>:<line>` for a site and `<path> (new)` for a new file, `where` its placement (§19), and `what` as given. |
| `modules_touched` | The modules the placements touch (§19), each once, in the order first touched. |
| `outside` | The paths placed outside the scope, in order. |
| `candidates` | The new module candidates, each once, in the order first placed. |
| `dependencies` | One `{"from", "to", "result"}` per new dependency, in order, `result` its result (§19). |
| `tests` | One `{"module", "files"}` per touched graph module: the number of test files that import it (§19). |
| `scoped` | `true` when the graph's scope is other than `["."]`, so `tests` counts only the test files in the scope; `false` otherwise. |

The diagram document, on exit 0 from `diagram --check`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `file` | The absolute path of the diagram file checked. |
| `canonical` | `true` when the file's text is exactly the canonical form of its document (§15), `false` otherwise. |
| `groups`, `boxes`, `arrows`, `walkthroughs` | The number of entries in each. |

The Mermaid document, on exit 0 from `diagram --mermaid`, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `file` | The absolute path of the diagram file compiled. |
| `out` | The absolute path of the Mermaid file written (§17). |
| `groups`, `boxes`, `arrows`, `walkthroughs` | The number of entries in each. |

The comparison's Mermaid document, on exit 0 from `diagram --mermaid` with `--against`, with its
keys in this order:

| Key | Value |
|---|---|
| `status` | `ok`. |
| `file` | The absolute path of the proposed diagram file, `<file>`. |
| `against` | The absolute path of the current diagram file, `--against`. |
| `out` | The absolute path of the Mermaid file written (§18). |
| `groups`, `boxes`, `arrows` | The number of entries in each in the union of the two documents (§18). A rewired arrow counts twice. |
| `changes` | The operations between the two documents, as §6 lists a round's changes, in §6's order; `[]` when the documents compare as no changes. |

The diagram session document, on exit 0 from a diagram session (§1), printed once, when the
session ends, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `finished` when Finish ended the session, `interrupted` when `SIGINT` / `SIGTERM` did. |
| `file` | The absolute path of the diagram file shown. |

The comparison session document, on exit 0 from a comparison session (§1), printed once, when
the session ends, with its keys in this order:

| Key | Value |
|---|---|
| `status` | `finished` when Finish ended the session, `interrupted` when `SIGINT` / `SIGTERM` did. |
| `file` | The real path of the proposed diagram file, `<file>`. |
| `against` | The real path of the current diagram file, `--against`. |

The notes themselves never appear on stdout; the reader opens `out` (§11).

**stderr** carries one block, written once, after the port is bound and the first draft is
saved:

```text
atlas: http://127.0.0.1:<port>/#<token>
  root:  <root>
  scope: <scope paths joined by ", ", or "."> (<N> files)
  notes: <out>
  diagram: <file>
```

The `diagram:` line is written only in a run with a diagram (§4). In such a run with an empty
scope the `scope:` line reads `scope: diagram links (<N> files)`, since the listing is the
diagram's linked files (§10).

A diagram session writes its block once the port is bound, with the number of files it lists
(§10):

```text
atlas: http://127.0.0.1:<port>/#<token>
  root:    <root>
  diagram: <file> (<N> linked files)
```

A comparison session writes the same block with one more line naming the current file, `<N>`
the number of files it lists (§10):

```text
atlas: http://127.0.0.1:<port>/#<token>
  root:    <root>
  diagram: <file> (<N> linked files)
  against: <file>
```

The first line is written once the port is bound, so the URL it names is live, and it is the
one line a caller may parse (§11); for `annotate`, its URL is the one `wait` takes (§4). The
rest of the block is for the human; a caller may show it but does not parse it. `wait` and
`--self-test` print no stderr block.

`measure`, `graph` and `assemble` print no stderr block either. On exit 0, after their files
are written, they print one line per warning, `atlas: <verb>: <warning>` — a skipped or
unparseable `tsconfig.json` for `measure` and `graph`, a dropped explorer block or a roles field set to
`null` for `assemble` (§14). The lines are for the human; a caller may show them but does not
parse them. A refused run prints none. `facts` prints `measure`'s warnings the same way, as
`atlas: facts: <warning>`. `fold`, `fit`, `diagram --check` and `diagram --mermaid` print nothing
on stderr.

## §3 Exit codes

| Code | Meaning | Document |
|---|---|---|
| `0` | `annotate`: the run ended — Finish (`finished`), Cancel (`cancelled`), or `SIGINT` / `SIGTERM` after the port was bound (`interrupted`). `wait`: a round was sent or the run ended. `measure`, `graph` and `assemble`: their files were written. `fold` and `facts`: `--out` was written. `fit`: the count was printed. `diagram --check`: the file passed the check (§15). `diagram --mermaid`: the file passed the check and `--out` was written; with `--against`, both files passed it and `--out` was written. A diagram session or a comparison session: it ended — Finish (`finished`), or `SIGINT` / `SIGTERM` after the port was bound (`interrupted`). Or every self-test case passed (§12). | Result, wait, measure, graph, assemble, fold, facts, fit, diagram, Mermaid, comparison's Mermaid, diagram session, comparison session, or self-test |
| `1` | The run could not proceed: the `--out` file is refused on resume (§5), no files are listed under the scope (§10), the `--overview` file is refused (§13), the diagram file — named by `--diagram` or recorded in the resumed file — is refused (§15), the port cannot be bound (`could not listen on port <n>: <code>`), or the end of the run cannot save the notes file. `wait`: the server is unreachable — the connection is refused, or it drops before the reply ends (`server unreachable at <origin>: <code>`) — or it answers with an error (`wait: <status> <error>`). `measure` and `graph`: no files are listed under the scope (`no files under <scope>`), or an output cannot be written (`could not write <file>: <code>`). `assemble`: the measurement file is refused (§14), the assembled document fails the shape check of §13 (`assembled overview: <violation>`), it is above 2 MiB once serialised (`overview <out>: <x.y> MB is above the 2 MB overview limit`), or `--out` cannot be written. `fold` and `fit`: the graph file is refused (`graph <file>: <reason>` — not found, not a regular file, unreadable, not valid JSON, or not the shape of §16 with its collapsed graph, `no collapsed graph: run graph with --depth`), the fold or sites file is refused the same way (`fold <file>: <reason>`, `sites <file>: <reason>`), or the fold or the count finds problems, one per line of the reason (§19); `fold` also when `--out` cannot be written. `facts`: the diagram file is refused (§15), no files are listed under the scope (`no files under <scope>`), or `--out` cannot be written. `diagram`: the file is refused (§15) — with `--against`, either file, the reason naming the file refused as `diagram <file>: …` —, or its `--root` is not a directory (`root <dir> is not a directory`); `diagram --check` and `diagram --mermaid` also when an evidence entry is refused (§15, "Evidence on disk"); `diagram --mermaid` also when `--out` cannot be written (`could not write <file>: <code>`); a diagram session and a comparison session also when the port cannot be bound (`could not listen on port <n>: <code>`). Or a self-test case failed (§12). | Error |
| `2` | The invocation is wrong: an unknown flag, a flag missing its value or given a value it does not take, a missing or different verb, `--self-test` given with any other argument, a `--port` whose `Number()` value is not an integer from 0 to 65535 (§4), a `--token` outside its class (§4), an empty `--overview` or `--diagram` (§4), or a scope path — given by `--scope` or read from a resumed file — that resolves outside the root. For `wait`: no URL or another positional argument, a URL that is not a run URL (§4), or an `--after` that is not a whole number of decimal digits. For `measure`: another positional argument, a missing or empty `--root`, `--out` or `--hotspots` (`measure needs --<flag>`, `bad --<flag>: empty`), a `--hotspots` that names the same file as `--out`, or a `--scope` outside the root. For `graph`: another positional argument, a missing or empty `--root` or `--out` (`graph needs --<flag>`, `bad --<flag>: empty`), a `--depth` that is not a whole number of 1 or more written in decimal digits without a leading zero, or that is above 2^53 − 1 (`bad --depth: <value>`), or a `--scope` outside the root. For `assemble`: another positional argument, a missing or empty `--measurements` or `--out`, an empty `--roles` or `--explorer`, or an `--explorer-unavailable` given together with `--explorer` (`--explorer and --explorer-unavailable are exclusive`), holding a control character such as a line break (`bad --explorer-unavailable: not one line`), or blank once trimmed and stripped of one trailing `.` (`bad --explorer-unavailable: empty`). For `fold`: another positional argument, a missing or empty `--graph`, `--fold` or `--out` (`fold needs --<flag>`, `bad --<flag>: empty`), or an `--out` that names the same file as `--graph` or `--fold` — the same resolved path, or an existing path reaching the same file (`bad --out: same file as --<flag>`). For `facts`: another positional argument, a missing or empty `--root`, `--diagram` or `--out`, an `--out` that names the same file as `--diagram` by the same test, or a `--scope` outside the root. For `fit`: another positional argument, or a missing or empty `--graph` or `--sites`. For `diagram`: no `<file>` or another positional argument, `--check` and `--mermaid` given together (`--check and --mermaid are exclusive`), `--check` given a value or given together with `--port`, `--token`, `--no-open` or `--against` (`--check takes no flag but --root`), `--mermaid` given a value or given together with `--port`, `--token` or `--no-open` (`--mermaid takes no flag but --root, --out and --against`), `--out` given without `--mermaid` (`--out belongs to --mermaid`), an empty `<file>` (`bad <file>: empty`), an empty `--against` (`bad --against: empty`), an `--against` that names the same file as `<file>` — the same resolved path, or an existing path reaching the same file through a link or another spelling (`bad --against: same file as <file>`), with `--mermaid` a missing or empty `--out` (`diagram needs --out`, `bad --out: empty`), an empty `--root` (`bad --root: empty`), with `--mermaid` an `--out` that names the same file as `<file>` (`bad --out: same file as <file>`) or as `--against` (`bad --out: same file as --against`), by the same test, or, in a diagram session or a comparison session, a `--port` or `--token` refused as for `annotate`. | Error |

`annotate`'s checks run in this order, and the first failure is the one reported: arguments
and verb, then `--port`, then `--token`, then an empty `--overview`, then an empty
`--diagram`, then the resumed file's JSON and its `annotations` array (§5), then the scope
paths, then the diagram file — the one `--diagram` names, else the one the resumed file records
(§5) — read and checked (§15), then the listing, then the resumed
rounds, the agent's overall replies and notes (§5), then the overview file (§13), then the port
binding. Every one of them happens before the first save, so a refused run
writes nothing: an existing `--out` file is left exactly as it was.

`wait`'s checks run in this order: its arguments parse, its positional arguments are exactly
`wait <url>`, the URL is a run URL, then `--after`. Every one of them happens before its one
request.

`measure`'s checks run in this order: its arguments parse, its positional arguments are
exactly `measure`, `--root`, `--out` and `--hotspots` are each given and non-empty, `--hotspots`
is not `--out`, then the scope paths, then the listing. Every one of them happens before the
first write. It writes `--out` before `--hotspots`, so a failure writing `--out` leaves
`--hotspots` unwritten.

`graph`'s checks run in this order: its arguments parse, its positional arguments are exactly
`graph`, `--root` and `--out` are each given and non-empty, then `--depth`, then the scope
paths, then the listing. Every one of them happens before its one write, so a refused run
leaves an existing `--out` file exactly as it was. A file the reading rules of §10 refuse is a
node with `lines` `null` and no edges, not a refusal (§16).

`assemble`'s checks run in this order: its arguments parse, its positional arguments are
exactly `assemble`, `--measurements` and `--out` are each given and non-empty, `--roles` and
`--explorer` are non-empty when given, `--explorer-unavailable` is not given with `--explorer`,
is one line and is not blank, then the measurement file, the shape check and the size limit.
Every one of them happens before its one write, so a refused run leaves an existing `--out`
file exactly as it was. A roles file or explorer output that is missing or unreadable
is not a refusal (§14).

`fold`'s checks run in this order: its arguments parse, its positional arguments are exactly
`fold`, `--graph`, `--fold` and `--out` are each given and non-empty, `--out` names neither
input, then the graph file, the fold file and the fold's problems. Every one of them happens
before its one write, so a refused run leaves an existing `--out` file exactly as it was.

`facts`'s checks run in this order: its arguments parse, its positional arguments are exactly
`facts`, `--root`, `--diagram` and `--out` are each given and non-empty, `--out` is not
`--diagram`, then the scope paths, the diagram file and the listing. Every one of them happens
before its one write.

`fit`'s checks run in this order: its arguments parse, its positional arguments are exactly
`fit`, `--graph` and `--sites` are each given and non-empty, then the graph file, the sites file
and the count's problems.

`diagram`'s checks run in this order: its arguments parse, its positional arguments are
exactly `diagram` and one `<file>`, `--check` and `--mermaid` are not given together, neither
is given with `--port`, `--token` or `--no-open`, `--check` is not given with `--against`,
`--out` is not given without `--mermaid`, `<file>` is non-empty, `--against`, when given, is
non-empty and does not name the same file as `<file>`, then — in a diagram session or a
comparison session — `--port` and `--token`, or — with `--mermaid` — `--out` given and
non-empty, then an empty `--root`, then — with `--mermaid` — `--out` not naming the same file
as `<file>`, then — with `--mermaid` and `--against` — `--out` not naming the same file as
`--against`, then the read — not found, not a regular file, the size limit, the read itself,
the JSON — and the shape check (§15), then the root, then — with `--check` or `--mermaid` —
the evidence on disk (§15), or — in a diagram session — the port binding. With `--against`,
`<file>` is checked first and the `--against` file after it: in a comparison session the read
and shape check of `<file>`, then those of `--against`, then the root and the port binding;
with `--mermaid`, the read, shape check, root and evidence of `<file>`, then the read, shape
check and evidence of `--against` under that root. Both files are checked before anything is
served or written. A refused form writes nothing, so a refused file is left exactly as it was,
and a refused session binds no port. `diagram --mermaid` writes `--out` once, after every
check, so a refused run leaves an existing `--out` file exactly as it was.

## §4 Flags

Long flags only. Both `--flag value` and `--flag=value` are accepted for a flag that takes a
value. A flag other than `--scope` given twice keeps its last value.

| Flag | Default | Meaning |
|---|---|---|
| `--root <dir>` | see meaning | The directory the scope is resolved against and served from. The flag applies when given, else the resumed file's `root` when it is a string (§5), else the working directory. A relative value resolves against the working directory; the result is absolute. |
| `--scope <path>` | none | Repeatable. A file or folder, relative to the root (an absolute path inside the root is accepted). Each is normalised to a root-relative path, and the root itself becomes `.`. A path outside the root exits 2; the check compares path text and resolves no symbolic link (§10). With no `--scope`, a resumed file's `scope` applies when it is an array; otherwise the scope is empty and the whole root is listed. |
| `--out <file>` | `<root>/claudedocs/atlas/<stamp>.json` | The notes file. `<stamp>` is the start time in UTC as `YYYY-MM-DDTHH-MM-SS`. A relative value resolves against the working directory. When the file exists, the run is a resume (§5). Missing parent directories are created on the first save. |
| `--overview <file>` | none | An overview document (§13), served at `GET /api/overview` (§8). A relative value resolves against the working directory. The file is read and checked once, when the run starts and before the port is bound; a refused file exits 1 and writes nothing (§3), and an empty value exits 2. The file is never listed (§10). It applies on a fresh run and on a resume alike, and the notes file does not record it. |
| `--diagram <file>` | none | A diagram file (§15), shown on the viewer's Diagram tab and served at `GET /api/diagram` (§8); the human's edits are saved to it as they are made, except while a round is out (`PUT /api/diagram`, §8), each round records its structural changes (§6), and its boxes and arrows take notes (§7). A relative value resolves against the working directory, and its diagram paths are relative to the run's root (§15). The file is read and checked once, when the run starts and before the listing; a refused file exits 1 and writes nothing (§3), and an empty value exits 2. The files its boxes link join the listing, and the file itself is never listed (§10). The notes file records its path (§6), and a resume reapplies it unless `--diagram` is given (§5). |
| `--port <n>` | `0` | An integer from 0 to 65535 after the value is converted with JavaScript's `Number()`: an empty or all-whitespace value becomes `0`, and `1e3` and `0x10` are accepted as `1000` and `16` (§20). `0` lets the operating system assign a free port; the bound port is the one in the stderr URL. |
| `--token <token>` | minted | 16 to 128 characters from `[A-Za-z0-9_-]`. When absent, the server mints 32 lowercase hexadecimal characters (16 random bytes). Setting it lets a caller know the viewer URL's fragment before the server prints it. |
| `--no-open` | off | Do not open the viewer. Without it, the server opens the URL with the platform opener (`open` on macOS, `start` on Windows, `xdg-open` elsewhere). An opener that starts and fails is ignored, since the URL is on stderr; an opener command that is not installed ends the run with exit 1 and no stdout document, after the draft is saved and the stderr block is printed (§20). |

**`wait`** takes one positional argument and one flag:

| Argument | Default | Meaning |
|---|---|---|
| `<url>` | required | The run URL: the URL on the stderr block's first line (§2), `http://127.0.0.1:<port>/#<token>`, fragment included. A URL with another host or scheme, no explicit port, a path other than `/`, a query, credentials, or a fragment outside the `--token` class above is refused with exit 2 before any request is made; the refusal does not echo the URL, since it carries the token. The token is sent only in the `x-atlas-token` header, and only to that origin. |
| `--after <n>` | the round count the run started with | The last round the caller has seen, as a whole number of decimal digits. The wait returns at once when the run has sent more rounds than `<n>` or its end has begun, and holds otherwise. The default is `0` on a fresh run and the restored count on a resume (§5), so a first wait on a resumed file does not return for rounds an earlier run sent. |

**`measure`** takes four flags:

| Flag | Default | Meaning |
|---|---|---|
| `--root <dir>` | required | The directory measured. |
| `--scope <path>` | none | Repeatable, as for `annotate`: normalised the same way, a path outside the root exits 2, and with no `--scope` the whole root is measured. |
| `--out <file>` | required | Where the measurement document (§14) is written. |
| `--hotspots <file>` | required | Where the hotspot table (§14) is written; not the same file as `--out`. |

**`graph`** takes four flags:

| Flag | Default | Meaning |
|---|---|---|
| `--root <dir>` | required | The directory whose imports are graphed. |
| `--scope <path>` | none | Repeatable, as for `measure`. |
| `--out <file>` | required | Where the graph file (§16) is written. |
| `--depth <n>` | none | A whole number of 1 or more: add the collapsed graph, one module per folder at that depth (§16). |

**`assemble`** takes five flags:

| Flag | Default | Meaning |
|---|---|---|
| `--measurements <file>` | required | The measurement document `measure` wrote. |
| `--roles <file>` | none | The roles JSON (§14). When it is not given, missing or unreadable, every role field is `null` and a notice says why. |
| `--explorer <file>` | none | A deepen explorer's text output (§14). When it is not given, missing or unreadable, there are no candidates and a notice says why. |
| `--explorer-unavailable <reason>` | none | One line of text: why there is no explorer output, such as an explorer that is not installed or that failed. There are no candidates, and the notice gives this reason (§14). Exclusive with `--explorer`. |
| `--out <file>` | required | Where the overview document (§13) is written. It may name the `--measurements` file, which is read in full first. |

For these three verbs, and for `diagram --mermaid`'s `--out`, a relative path resolves against
the working directory, missing parent directories are created, and each output is written to a temporary file in its directory and
renamed over the target, as the notes file is (§6), so a reader never sees a partial file. A
`measure` run never lists its own two outputs (§14), but a later run lists them when they lie
under its root and scope, so they belong outside the root. A `graph` run never lists its own
`--out`, and a later `graph` run takes a graph file for a node only when a scanned file imports
it (§16), so a graph file may lie under the root.

**`diagram`** takes one positional argument and up to eight flags, in any order after the verb.
`--check` selects the check form and `--mermaid` the Mermaid form; with neither the invocation
is a diagram session, or with `--against` a comparison session (§1). `--root` belongs to every
form, `--out` to the Mermaid form only, `--against` to the Mermaid form and the session form,
and the other three flags to the session form only:

| Argument | Default | Meaning |
|---|---|---|
| `<file>` | required | The diagram file (§15). A relative path resolves against the working directory. |
| `--check` | off | Check the file and the evidence its arrows cite, and print the diagram document (§2). It takes no value and no other flag but `--root`. Exclusive with `--mermaid`. |
| `--mermaid` | off | Check the file as `--check` does, write its Mermaid projection (§17) to `--out`, and print the Mermaid document (§2). It takes no value and no other flag but `--root`, `--out` and `--against`. Exclusive with `--check`. |
| `--out <file>` | required with `--mermaid` | Mermaid form only. Where the Mermaid projection is written, as for `graph`'s `--out`; it may not name the same file as `<file>`, nor as `--against`, by path, link or another spelling. |
| `--against <file>` | none | Mermaid form and session form. The current diagram file, read against `<file>` as the proposed one (§18): with `--mermaid` the comparison's projection is written to `--out`, and in the session form the session is a read-only comparison session (§1). A relative path resolves against the working directory, and its diagram paths are relative to the root `<file>` resolves. It may not be empty or name the same file as `<file>`, by path, link or another spelling. Two different files with equal documents compare as no changes. |
| `--root <dir>` | see meaning | The directory the diagram's paths are relative to (§15), the one a diagram session or a comparison session reads its linked files from (§10) and the one `--check` and `--mermaid` read evidence files from; with `--against`, one root for both files. When absent, the top level of the git repository holding the diagram file's directory, else that directory. A relative value resolves against the working directory; a value that is not an existing directory exits 1, an empty one exits 2. |
| `--port <n>` | `0` | Session form only. As for `annotate`. |
| `--token <token>` | minted | Session form only. As for `annotate`. |
| `--no-open` | off | Session form only. As for `annotate`. |

## §5 Resume

A run is a resume when `--out` names a file that exists. A `--out` that does not exist is a
fresh run whose notes file is created at that path.

1. **Refusals.** Each exits 1 and writes nothing (§3):
   - the file is not valid JSON;
   - the parsed value has no `annotations` array (including a value that is not an object);
   - the file's `rounds` is present and is not an array (`<out>: rounds is not a list`), or an
     entry `i` of it is not an object whose `round` is `i + 1`, with a string `sentAt` and a
     string `overall`, and whose `changes`, when present, is an array of objects each with a
     string `op` and a string `id` (`<out>: rounds entry <i> is malformed`). This is checked
     before the notes;
   - the file's `overallReplies` is present and is not an array (`<out>: overallReplies is not
     a list`), or an entry `i` of it is not a reply of §7 answering a round from 1 to the
     number of stored rounds (`<out>: overallReplies entry <i> is malformed`). This is checked
     after `rounds` and before the notes;
   - any stored note is malformed by the annotation rules of §7 — a note whose `round` is
     present and is not an integer from 1 to the number of stored rounds included, and a note
     whose `replies` is present and is not an array, sits on a note without `round`, or holds
     an entry that is not a reply of §7 answering a round from the note's `round` to the
     number of stored rounds. The reason names the count and the indices:
     `<out>: <k> of <n> notes are malformed (indices <i>, ...)`;
   - the file's `baseline` applies (item 2), is not `null`, and fails §15
     (`<out>: baseline is malformed (<the violation>)`). This is checked after the notes.
2. **Root, scope and diagram.** The file's `root` (when a string) and `scope` (when an array)
   apply unless `--root` or `--scope` is given. The two are independent: `--root` given alone
   keeps the stored scope, resolved under the new root. The file's `diagram` (when a string)
   applies unless `--diagram` is given, a relative value resolving against the working
   directory as `--diagram`'s does; the diagram it names is read and checked as a named
   one is (§15), so one that is missing or refused exits 1 and writes nothing. The current
   round's starting file (§6) is the file's `baseline` when the diagram the run reopens is the
   one the file's `diagram` names and `baseline` is present and not `null`; otherwise — a
   `--diagram` naming another file, or a file without a `baseline` — it is the diagram as read
   when the resumed run starts. A structural edit the human saved before the run stopped
   without sending it is therefore listed in the next round's `changes`.
3. **Notes.** Every stored note is checked for shape by §7 with the anchor check against the
   listing skipped, so a resumed note keeps its anchor (§7). An accepted note is normalised:
   a missing or non-string `id` gets a fresh UUID, an `intent` outside the two values becomes
   `change`, a missing `createdAt` becomes the current time, a `range` excerpt is truncated to
   the cap or set to `""` when absent, a `box` or `arrow` label that is not a string becomes
   `""`, and unknown fields are dropped. A note's `round` and
   `replies` are kept (§7), with any other field on a reply dropped; an empty `replies` list is
   dropped.
4. **Kept and replaced.** The run keeps `createdAt` (when a string, else the current time),
   `overall` (when a string, else `""`), `overallReplies` (each entry's `body`, `round` and
   `createdAt`), `rounds` (each entry's `round`, `sentAt`, `overall` and, when present,
   `changes`; any other field on an entry is dropped), the notes and, as item 2 says, `baseline`.
   Every other stored field is dropped; `version`, `status`,
   `round`, `root`, `scope`, `diagram`, `out`, `revision` and `updatedAt` are written fresh for this run
   (§6), `round` as the number of kept rounds. A file without `rounds` resumes as round 0 with
   every note unsent, and a file without `overallReplies` or `replies` resumes with no
   replies.
5. **First write.** The file is rewritten with `status: "draft"` as soon as the port is bound.

## §6 Notes file

One JSON object, UTF-8, two-space indentation, one trailing newline. Readers must not depend
on the order of its keys.

| Field | Value |
|---|---|
| `version` | `1`. |
| `status` | One of four values. `draft`: written when the port is bound and on every save while the server runs, between rounds included — a file read while the server runs, or left by a process that died without a signal, says `draft`, and whether a note has been sent is its `round` (§7). `finished`: the run ended on Finish. `cancelled`: the run ended on Cancel. `interrupted`: the process received `SIGINT` or `SIGTERM`. |
| `root` | The absolute root of the run that wrote the file. |
| `scope` | The scope, as in §2. |
| `diagram` | The absolute path of the run's diagram file (§4), or `null` when the run has none. |
| `baseline` | The current round's starting file (Round changes, below) as a diagram document of §15, or `null` when the run has no diagram. Written by the server only; a resume restores it (§5). |
| `out` | The absolute path of this file. |
| `revision` | `{"head": "<commit sha>", "dirty": <boolean>}` read from git in the root when the run starts — `dirty` is `true` when `git status --porcelain` lists anything — or `null` when the root is not in a git repository or git is unavailable. |
| `createdAt` | ISO 8601 UTC timestamp of the run that created the file; kept across resumes. |
| `updatedAt` | ISO 8601 UTC timestamp of the last save. |
| `overall` | The human's framing text for the whole scope. A string; may be empty. One editable field for the whole run; each round records the text it sent (`rounds`), and the agent's answers to it are in `overallReplies`. |
| `overallReplies` | The agent's overall replies, oldest first, each in the reply shape of §7 — `{"body", "round", "createdAt"}`, `round` from 1 to the number of rounds. Written only through `POST /api/reply` (§8); `[]` before the first. |
| `round` | The number of rounds sent; `0` before the first Send. Always the length of `rounds`. |
| `rounds` | The sent rounds, oldest first: `{"round": <n>, "sentAt": "<ISO 8601 UTC timestamp>", "overall": "<the overall text the round sent>", "changes": [<op>, ...]}`, entry `i` holding round `i + 1`. `changes` is present on a round sent in a run with a diagram — `[]` when the diagram did not change structurally — and absent otherwise (below). |
| `annotations` | The notes (§7), in the order they were created, except that a Send moves the notes it withholds after the notes it stamps (§7). The viewer sorts them for display only. |

`status: "error"` never appears in a notes file; it exists only in the stdout document (§2).

**Round changes.** In a run with a diagram, each Send records the diagram's structural changes
in the new `rounds` entry's `changes`: the diagram document the server holds at the Send —
every edit the human saved (`PUT /api/diagram`, §8) — compared with the round's starting file,
box and arrow by `id`. The first round's starting file is the diagram as read when the run
starts, or on a resume the `baseline` the file records (§5). After a Send the sent document is
the next round's starting file, and after a reply that closes the round out (`POST /api/reply`,
§8) the diagram file as re-read for that reply is. The notes file records the current one as
`baseline`, saved with the Send or the reply that moves it. Each change is one object with a string `op` and the `id` of its box or arrow:

| `op` | Fields | When |
|---|---|---|
| `remove-box` | `id`, `label` | A box of the starting file is not in the diagram; `label` is its label in the starting file. |
| `add-box` | `id`, `label`, `kind`, `group` | A box is not in the starting file; its current label, kind and group id, `null` when it is in no group. |
| `rename-box` | `id`, `was`, `now` | A box's `label` differs; the two labels. |
| `change-kind` | `id`, `was`, `now` | A box's `kind` differs; the two kinds. |
| `move-box` | `id`, `was`, `now` | A box is in another group; the two group ids, `null` for no group. |
| `remove-arrow` | `id`, `from`, `to`, `label` | An arrow of the starting file is not in the diagram, as when the box at one of its ends was removed, or its `from` or `to` differs; its ends and label in the starting file. |
| `add-arrow` | `id`, `from`, `to`, `label` | An arrow is not in the starting file, or its `from` or `to` differs; its current ends and label. An arrow whose ends changed under the same `id` is one `remove-arrow` and one `add-arrow`. |
| `relabel-arrow` | `id`, `was`, `now` | An arrow's `label` differs, its ends unchanged; the two labels. |

Box changes come before arrow changes, and within each collection removals come first, in the
starting file's order, then additions, then edits, in the diagram's order; a box's edits run
`rename-box`, `change-kind`, `move-box`. Everything else is layout and is not listed: a box's
position — a move within its group included — its `files`, an arrow's `why`, `basis`,
`evidence` and `count`, the groups and the walkthroughs. An added box that was renamed before the Send is one `add-box` with its
final label.

**Writes.** The server rewrites the whole file on every change: when the port is bound, on
every save from the viewer (§8), on every Send — one refused for having nothing to send
included, since its edits are saved, and an accepted one with the round's `changes` — on every
accepted reply post (§8), and when the run ends. Every write goes to a temporary
file in the same directory, `.<name>.<pid>.<random>.tmp`, which is then renamed over the
notes file, so a reader never sees a partial file; a failed write removes its temporary file.
One exception: a run that ends `cancelled` before any round was sent, with no notes and an
`overall` that is empty or whitespace, deletes the file instead, and its result document
carries `out: null`. This holds on a resume too, where the rounds the resumed file records
count as sent.

## §7 Annotations and the anchor rule

Each note has exactly these fields; any other field on a note or on its anchor is stripped.

| Field | Value |
|---|---|
| `id` | A string. A note that arrives without one gets a fresh UUID when the server accepts it; the viewer mints UUIDs for the notes it creates. It is the identity a later write revises the note by. Ids are not checked for uniqueness: a write or a resumed file may hold two notes with one id, and both are kept; a later write then revises each note carrying that id from the last stored note with it (§20). |
| `anchor` | Where the note sits, by kind (below). |
| `intent` | `change` or `question`. Any other value becomes `change`. |
| `body` | The human's text. Required: a note without a string `body` is rejected. The server accepts an empty string; the viewer does not create empty notes. |
| `createdAt` | ISO 8601 UTC timestamp. When missing, the time the server accepted the note. |
| `round` | The round the note was sent in (§6). Set by the server at Send on every note not yet sent, and absent while the note is unsent. Never taken from a viewer write: a `round` a write carries is stripped. Kept on resume when it is an integer from 1 to the number of stored rounds (§5). |
| `replies` | The agent's replies to the note, oldest first, each `{"body": "<text>", "round": <n>, "createdAt": "<ISO 8601 UTC timestamp>"}` — the reply shape. `body` is plain text, line breaks kept; `round` is the round the agent answered, an integer from the note's `round` to the number of rounds; `createdAt` is the time the server accepted the reply. Present only on a sent note with at least one reply. Written only by `POST /api/reply` (§8), never taken from a viewer write: a `replies` a write carries is stripped. Kept on resume (§5). |

| Kind | Fields | Meaning |
|---|---|---|
| `scope` | `kind` | The scope as a whole. |
| `folder` | `kind`, `path` | A folder. |
| `file` | `kind`, `path` | A file. |
| `range` | `kind`, `path`, `start`, `end`, `excerpt` | Lines `start` to `end` of a file, inclusive and 1-based. `start` and `end` are integers with `start ≥ 1` and `end ≥ start`; a numeric string is accepted and stored as a number. `excerpt` is the text of those lines as the viewer showed them, joined with `\n`, capped at 4000 characters (UTF-16 code units) — a longer one is truncated — and `""` when absent. |
| `candidate` | `kind`, `name` | A deepening candidate of the run's overview (§13), named by its `name`, which follows §13's name rule. |
| `box` | `kind`, `id`, `label` | A box of the run's diagram (§15), named by its `id`, which follows §15's id rule. `label` is the box's label when the server first accepted the note, copied from the run's diagram; a `label` the write sends is ignored. |
| `arrow` | `kind`, `id`, `label` | An arrow of the run's diagram (§15), named by its `id`, which follows §15's id rule. `label` is the arrow's label when the server first accepted the note, copied from the run's diagram, so `""` for an unlabelled arrow; a `label` the write sends is ignored. |

`path` is root-relative with `/` separators, as the listing writes it (§10). An anchor of any
other kind, a `folder`, `file` or `range` anchor without a string `path`, a `candidate`
anchor whose `name` is not a string that follows §13's name rule, or a `box` or `arrow` anchor
whose `id` is not a string that follows §15's id rule, is rejected. `candidate`, `box` and
`arrow` anchors carry no `path`. A `label` is a snapshot, so the note stays readable when its
box or arrow is later renamed.

**The anchor rule.** An anchor is checked against the listed paths (§10), the names of the
run's overview candidates (§13) and the box and arrow ids of the run's diagram (§15) once, when
the server first accepts the note — one rule per kind:

- `scope` always passes.
- `folder` passes when at least one listed file lies beneath `<path>/`. A `path` of `.`, an
  empty `path` or one ending in `/` therefore never passes; a remark about the whole scope is
  a `scope` note.
- `file` and `range` pass when `path` is itself a listed file.
- `candidate` passes when `name` is the `name` of a candidate in the run's overview; a run
  without an overview has none, so no `candidate` anchor passes.
- `box` passes when `id` is the `id` of a box in the run's diagram, and `arrow` when it is the
  `id` of an arrow in it — the diagram as the server holds it at that moment: as read when the
  run started, as last saved, or as re-read at a reply (§8). A box and an arrow may share an id; each kind is checked against its
  own collection. A run without a diagram has neither, so no `box` or `arrow` anchor passes.

A note whose anchor fails is rejected. The anchor never changes afterwards:

- A write from the viewer that carries the `id` of a stored unsent note revises that note's
  `intent` (when it is one of the two values) and `body` (when it is a string) only. Its
  anchor and `createdAt` stay as stored, whatever the write sends.
- A note loaded from a resumed file is checked for shape only (§5) and keeps its anchor even
  when its file has moved, been deleted or fallen outside this run's scope, its candidate
  is not in this run's overview, or its box or arrow is not in this run's diagram.

A range's `excerpt` is fixed with its anchor, so a reader compares it with the file as it is
now to detect drift.

**Saves carry the whole list.** A write that includes `annotations` replaces the list of
unsent notes: a stored unsent note whose `id` is absent from the write is deleted, and a note
whose `id` matches no stored note is a new note and goes through the checks above. A new note
that fails them is left out of the list, and the write still answers `{"ok": true}` (§20) —
except a new `candidate`, `box` or `arrow` note whose anchor fails the anchor rule: a
`candidate` whose `name` is not the `name` of a candidate in the run's overview, a `box` whose
`id` is not the `id` of a box in the run's diagram, or an `arrow` whose `id` is not the `id` of
an arrow in it — a `name` or `id` that is missing, not a string or breaks its rule included.
Such a note refuses the whole write, which answers 400 `{"error": "<problems joined by '; '>"}`,
one problem per such entry in entry order:
`entry <i>: <name> is not a candidate of this run's overview`,
`entry <i>: <id> is not a box of this run's diagram` or
`entry <i>: <id> is not an arrow of this run's diagram` — `<i>` the entry's index in
`annotations`, `<name>` or `<id>` as JSON, `null` when it is missing — and the write applies and
saves nothing. A new `candidate`, `box` or `arrow` note whose anchor passes but that fails
another check, such as a `body` that is not a string, is left out like any other.

**Sent notes are locked.** No write revises or deletes a note that carries `round`: a write
entry carrying a sent note's `id` is ignored, and a sent note absent from the write is kept,
so a write never changes a note's `replies` either. Every note present at a Send is stamped,
except a withheld note — an unsent `candidate` note whose candidate the run's overview does not
name, as when a file is resumed under another overview or none, or an unsent `box` or `arrow`
note whose `id` is not a box or an arrow of the diagram the server holds at the Send, as when
the human deleted the box. A withheld note stays unsent and stored, does
not count as something to send (§8), and moves after the notes the Send stamps, so sent notes
all predate unsent ones; the list otherwise stays in creation order, sent notes first. A
withheld `box` or `arrow` note is sent at the first Send whose diagram holds its `id` again.
The viewer shows a withheld note read-only. It offers a withheld `box` or `arrow` note for
deletion — its element may never return, since new ids never reuse an id a note names — and a
write that leaves it out deletes it as it deletes any unsent note; a withheld `candidate` note
is neither edited nor deleted. Only a stored note is withheld: a `box` or `arrow` note the
server does not hold yet — its save still waiting, or every save since it was written refused
or failed — whose element is deleted would refuse the whole write that carries it (above), so
the viewer removes it, with its text, and names it in a notice.
A sent `box` or `arrow` note whose `id` the current diagram no longer holds — removed by the
human or by the agent's redraw — keeps its anchor, and the viewer shows it as
`on removed box ‹label›` or `on removed arrow ‹label›` from its `label` snapshot.

## §8 HTTP routes

The server listens on `127.0.0.1` only, at the bound port. Every response carries
`cache-control: no-store`; JSON responses are `application/json; charset=utf-8`. Every
request passes the guards of §9 first. Thirteen routes:

| Route | Token | Request | Response |
|---|---|---|---|
| `GET /` | no | — | The viewer page. Its static assets, `GET /app.js`, `/syntax.js`, `/rounds.js`, `/overview.js`, `/overview-view.js`, `/diagram.js`, `/diagram-edit.js`, `/diagram-gestures.js`, `/diagram-rename.js`, `/diagram-diff.js`, `/diagram-compare.js`, `/diagram-compare-view.js`, `/diagram-view.js`, `/vendor/highlight.min.js`, `/vendor/dockerfile.min.js` and `/style.css`, are served the same way and belong to this route. |
| `GET /api/overview` | yes | — | 200 with the overview document as checked (§13). 404 `{"error": "no overview"}` when the run has none. Served until the process exits. |
| `GET /api/diagram` | yes | — | 200 `{"file", "root", "document"}`: the diagram file's absolute path, the run's root, and the diagram document as checked (§15) when the run started, as last saved, or as re-read at a reply, not laid out. In an `annotate` run the body also carries `baseline`, the current round's starting file (§6). In a comparison session (§1) `file` and `document` are the proposed side, as checked when the session started, and the body also carries `against`, `{"file", "document"}`: the current diagram file's real path and its document as checked. `against` is the read-only signal: the viewer draws the comparison (§18) and offers no edit control. 404 `{"error": "no diagram"}` when the run has none — an `annotate` run without a diagram (§4). Served until the process exits. |
| `PUT /api/diagram` | yes | `{"document": <diagram>}` | Saves the diagram file, in a diagram session and in an `annotate` run with a diagram. In an `annotate` run, while a round is out — the round count is above 0 and neither a note nor `overallReplies` holds a reply for the last round — the reply is 409 `{"error": "a round is out"}` and nothing is written; this is checked after the body is read, before the checks below. The checks run in this order, each answering 400 `{"error"}` with the file untouched: `document` missing or not an object (`document is not an object`); the document fails §15 (the violation, worded as `diagram --check` words it after `diagram <file>:`); its canonical text exceeds 2 MiB (`diagram too large`). The file is then read again: when it is gone, unreadable, or not the text the session last read or wrote, the reply is 409 `{"error": "the diagram file changed on disk"}` and nothing is written. Otherwise the canonical text (§15) is written atomically — to a temporary file in the same directory, renamed over the file, keeping the file's permission bits — becomes the document `GET /api/diagram` serves, and the reply is 200 `{"ok": true, "savedAt": <ISO time>}`. A write that fails answers 500 `{"error"}` and the file keeps its previous text. In an `annotate` run the saved document also becomes the one the anchor rule checks new `box` and `arrow` notes against (§7) and the one the listing's next computation takes its linked files from (§10). In an `annotate` run without a diagram, and in a comparison session, the route answers 404 `{"error": "not found"}` and writes nothing. |
| `GET /api/session` | yes | — | 200 `{"session": <the notes file object, §6>, "files": [<the current listing, §10>], "changes": <the run's change count>}`. The change count is `0` when the process starts, is kept in memory only, and goes up by one on every accepted reply post. In a diagram session (§1) `session` is `null`. |
| `GET /api/file?path=<p>` | yes | — | `<p>` not in the current listing: 404 `{"error": "<p> is not in scope"}`. A listed path that no longer exists — removed, or a parent folder replaced by a file: 404 `{"error": "<p> no longer exists"}`. Otherwise 200 with `{"path", "text"}` or a refusal `{"path", "binary": true, "reason"}` (§10). |
| `GET /api/changes?after=<n>` | yes | — | `after` absent or not a whole number of decimal digits: 400 `{"error": "bad after: <value>"}`, `<value>` empty when absent. Once the end of the run has begun: 200 `{"status": <the end's status>, "changes": <count>}`, at once. When the change count exceeds `<n>`: 200 `{"status": "changed", "changes": <count>}`, at once. Otherwise the reply is held until an accepted reply post brings the count above `<n>`, which answers it `changed` with the new count, or the end of the run answers it. |
| `GET /api/wait?after=<n>` | yes | — | `after` present and not a whole number of decimal digits: 400 `{"error": "bad after: <value>"}`. Without `after`, `<n>` is the round count the run started with (§4). Once the end of the run has begun: 200 with that end's wait document (§2), at once. When the round count exceeds `<n>`: 200 `{"status": "sent", "round": <count>, "out"}`, at once. Otherwise the reply is held until a Send brings the round count above `<n>`, which answers it with `sent` and the new round, or the end of the run answers it. |
| `PUT /api/session` | yes | `{"overall"?, "annotations"?}` | Applies the edits (§7), saves the file, 200 `{"ok": true, "updatedAt"}`. A new `candidate` note that names no candidate of the run's overview, or a new `box` or `arrow` note that names no box or arrow of its diagram, answers 400 `{"error"}` with nothing applied or saved (§7). |
| `POST /api/submit` | yes | as `PUT` | Applies the edits, refused like `PUT`, and sends a round: every note without `round` except a withheld note (§7) is stamped with the next round number, the round is appended to `rounds` with the current `overall` and, in a run with a diagram, its structural changes (§6), the file is saved, the reply is 200 `{"ok": true, "round": <n>}`, and every held wait whose `<n>` is below the new round is answered `sent`. In a run with a diagram the sent document then becomes the next round's starting file, and the round is out until its reply (`PUT /api/diagram` above). The server keeps serving. With nothing to send — no unsent note other than withheld ones, an `overall` that, trimmed, equals the `overall` the last round sent, trimmed (`""` before any round), and no structural change — the edits are still saved, the round count does not move, no wait is answered, and the reply is 409 `{"error": "nothing to send"}`. |
| `POST /api/reply` | yes | `{"round": <n>, "replies"?: [{"id", "body"}], "overall"?: "<text>"}` | The agent's replies for sent round `<n>`; it carries no viewer edits. The whole request is checked before anything is applied: `round` is an integer from 1 to the round count (`bad round: <value>`, `none` when absent); `replies`, when present, is an array (`replies is not a list`); `overall`, when present, is a string that is not blank (`overall reply is blank or not a string`); there is at least one entry or an `overall` (`nothing to reply`); and each entry `i` has a string `id` (`entry <i>: id is not a string`), a string `body` that is not blank (`entry <i>: body is blank or not a string`), and at least one stored note carrying that `id` that was sent in round `<n>` or earlier (otherwise `entry <i>: no note <id>`, `entry <i>: note <id> is not sent`, or `entry <i>: note <id> was sent after round <n>`). The request-level checks — `round`, `replies`, `overall`, at least one entry or an `overall` — run in that order, and the first that fails is the whole error; once they pass, each entry reports its first problem, in the order listed. Any problem answers 400 `{"error": "<the request-level problem, or every entry's first problem, joined by '; '>"}` and applies nothing. In a run with a diagram, a reply whose `round` is the last round while that round is out (`PUT /api/diagram` above) closes it: once those checks pass, the diagram file is read again and checked as at the start (§15) — the agent may have rewritten it — and a file that is missing, too large or fails the check answers 400 `{"error": "diagram <file>: <reason>"}` and applies nothing, the file, the served document and the round left as they were. A reply to an earlier round reads nothing. A reply that closes a round with no note of its own, a round that carried only changes, still needs an `overall`. Otherwise each entry appends a reply `{"body", "round": <n>, "createdAt"}` (§7) to every stored note carrying its `id` that was sent in round `<n>` or earlier — an `id` given twice appends twice, and an unsent note sharing the `id` gets none — and `overall` appends one to `overallReplies` (§6), all with one `createdAt`. Then the file is saved; a diagram re-read for the reply becomes the document `GET /api/diagram` serves, the next round's starting file, and the text a later save compares the file with, so the human's next save is not refused as changed on disk. Only the reply that closes the round re-reads the file: a later reply post for that round reads nothing, so a file the agent rewrites after its round is closed is never adopted, and the human's next save answers 409 `the diagram file changed on disk` — the skill sends one reply per round (§11) and rewrites the file only before it. Then the listing is recomputed (§10), the change count goes up by one, the reply is 200 `{"ok": true, "replied": <the number of note replies appended>}`, and every held change wait is answered `changed`. A save that fails appends nothing and answers 500 `{"error"}`. |
| `POST /api/cancel` | yes | as `PUT` | Applies the edits, refused like `PUT`, without sending a round and ends the run as `cancelled`, with the deletion rule of §6; once the notes file has taken its final status, answers 200 `{"ok": true, "status": "cancelled"}`. |
| `POST /api/finish` | yes | as `PUT` | Applies the edits, refused like `PUT`, without sending a round and ends the run as `finished`; once the notes file has taken its final status, answers 200 `{"ok": true, "status": "finished"}`. Unsent notes stay in the file without `round`. |

**The end of the run.** Finish, Cancel and `SIGINT` / `SIGTERM` end the run once, whichever
comes first. The notes file takes its final status (§6), every held wait is answered with the
wait document for that end and every held change wait with its change document, the Cancel or
Finish request that ended the run is answered, and
the process prints the result document (§2) and exits 0 once those replies have been handed
to their sockets, or after 1000 ms, whichever is sooner. When the notes file cannot be saved,
that Cancel or Finish request is answered 500 `{"error"}` and the process exits 1 with the
error document (§3). Once
the end has begun, `PUT /api/session`, `PUT /api/diagram` and the four `POST` routes answer 409
`{"error": "the run has ended"}` and apply nothing, a request whose body was still arriving
included; a `GET /api/wait` answers the end's wait document at once, and a `GET /api/changes`
its change document. A caller other than the viewer ends the run with
`curl -s -X POST -H 'x-atlas-token: <token>' http://127.0.0.1:<port>/api/finish`, and posts
replies with
`curl -s -X POST -H 'x-atlas-token: <token>' -H 'content-type: application/json' --data-binary @- http://127.0.0.1:<port>/api/reply`,
the JSON body on standard input from a quoted heredoc, so no shell quoting touches it:
curl sends the `Host` the guard expects and no `Origin` (§9).

**A diagram session.** The run has no notes file (§1). `PUT /api/session`, `POST /api/submit`,
`POST /api/reply`, `POST /api/cancel` and `GET /api/wait` answer 404 `{"error": "not found"}`.
`PUT /api/diagram` saves the human's edits to the diagram file. `POST /api/finish` applies
nothing from its body, ends the session as `finished` and answers 200
`{"ok": true, "status": "finished"}`; `SIGINT` / `SIGTERM` end it as `interrupted`. Once the
end has begun, `PUT /api/diagram` and `POST /api/finish` answer 409
`{"error": "the run has ended"}` and write nothing, and a
`GET /api/changes` its change document; the change count never moves. The process prints the
diagram session document (§2) and exits 0 once the Finish reply has been handed to its socket,
or after 1000 ms, whichever is sooner.

**A comparison session.** The run is a diagram session with no writer: the routes answer as in
a diagram session, except that `PUT /api/diagram` answers 404 `{"error": "not found"}` and
writes nothing, and the process prints the comparison session document (§2). No route is
added, and no route writes a file.

**Syntax colouring.** The viewer colours a file in the language its extension names, or its
whole file name when it has no extension (`Dockerfile`, `Makefile`), resolved through
highlight.js's own language names and aliases — never by auto-detection. A file with no match
renders plain.

**Request bodies.** On `PUT /api/session` and the `POST` routes other than `/api/reply`,
`overall` is applied only when it is a string and `annotations` only when it is an array;
other keys are ignored. An empty body counts as `{}`, so a `PUT` without one
only refreshes `updatedAt`. A body larger than 5 MiB (5,242,880 bytes) is refused and its
connection closed: nothing is applied or saved, and no status code is promised. A body that
is not valid JSON answers 500 `{"error"}` and applies nothing.

Any other method or path answers 404 `{"error": "not found"}` — under `/api/`, only once the
token check has passed. An error thrown while handling a request answers 500
`{"error": "<message>"}`.

## §9 Request guards

Three guards apply to every request, in this order; the first that fails answers:

1. **Host.** `http://<Host header>` must equal the server origin `http://127.0.0.1:<port>`.
   Anything else — `localhost:<port>`, another hostname that resolves to loopback, a missing
   `Host` on an HTTP/1.0 request — is refused with 421 `{"error": "wrong host"}`. An HTTP/1.1
   request with no `Host` header never reaches this guard: Node's HTTP server refuses it with
   400 first. This defeats DNS rebinding: a
   foreign page whose hostname resolves to `127.0.0.1` still sends its own hostname.
2. **Origin.** A request carrying an `Origin` header other than `http://127.0.0.1:<port>` is
   refused with 403. A request without an `Origin` header passes.
3. **Token.** Every path beginning with `/api/` needs the header `x-atlas-token` equal to the
   run's token (§4); missing or different, it is refused with 403. The viewer page and its
   assets need no token.

The token is in the URL the server printed (§2) and, when `--token` sets it, with the caller
that set it and on the process command line, where other local processes can read it. It
guards against pages on other origins, not against local processes. The viewer reads it from the URL fragment (`#<token>`) and sends it on every API call.
Opened without the fragment, the viewer cannot load the session.

## §10 File listing and reading

**Listing.** The listing is computed when the run starts and again after every accepted reply
post (§8), each time with the run's root and scope and by the rules below. The current listing
is what `GET /api/session` returns, what `GET /api/file` reads from, and what the anchor rule
of §7 checks a new note against; a stored note is never re-checked. A file created after the
last computation is neither listed nor served until the next one. A recomputation that fails
keeps the previous listing, and one that finds no files is served as an empty listing.

- When `git ls-files` succeeds in the root, the listing is the tracked files plus the
  untracked files the repository's ignore rules do not exclude, under the scope
  (`git ls-files --cached --others --exclude-standard -- <scope>`). Ignored files never appear.
- Otherwise — the root is not in a git repository, or git is unavailable — it is a walk of
  each scope path that skips directories named `.git`, `node_modules`, `dist`, `build`,
  `coverage`, `.next`, `.turbo` and `target`.
- Either way, only regular files present on disk are listed. A symbolic link is never listed,
  and so never read, and the walk never descends into one. A scope path whose leading part is
  a linked directory is not resolved: git lists nothing beneath it, while the walk lists the
  files beneath it even when they lie outside the root (§20). Reading still refuses them.
- The run's own notes file (§6), the overview file `--overview` names (§13) and the run's
  diagram file (§4) are never listed, whatever their paths, so the notes file's first save
  under the root leaves the listing unchanged. The exclusion compares root-relative path text,
  so a file outside the root never matches.
- Paths are root-relative with `/` separators, without duplicates, sorted by code unit. An
  empty scope lists the whole root, except in a run with a diagram (below). An `annotate`
  listing with no files when the run starts exits 1 (§3), unless the run has a diagram.
- An `annotate` run with a diagram (§4) also lists the files its boxes link, by the rule of a
  diagram session (below): with an empty scope the listing is those linked files alone, not
  the whole root; with a scope it is the scope's files and the linked files together, without
  duplicates, sorted by code unit. Every recomputation applies the same rule, to the diagram the
  server holds then: as read when the run started, as last saved, or as re-read at a reply
  (§8). A listing with no files is then valid.
- A diagram session (§1) has no scope. Its listing is every path a box's `files` names (§15)
  that is a regular file under the root — present on disk, not a directory, not a symbolic
  link — without duplicates, sorted by code unit, and without the diagram file itself. The
  repository's ignore rules do not apply: a linked file is listed when it exists. It is
  computed once, when the session starts, and never again. A listing with no files is valid.
- A comparison session (§1) lists by the same rule the paths either document's boxes name —
  the union, so a box in either opens its code — under the one root resolved from `<file>`,
  without either diagram file. A path the current document links that is not a regular file
  under that root is not listed.

**Reading.** `GET /api/file` reads only a listed path, then:

- its real path, with every symbolic link resolved, must be a regular file inside the root's
  real path — otherwise the refusal `not a regular file inside the root`;
- a file larger than 2 MiB (2,097,152 bytes) is refused, with its size in the reason;
- a file with a NUL byte in its first 8000 bytes is refused as `binary file`;
- otherwise `text` is the file's content decoded as UTF-8.

A refusal answers 200 with `binary: true`; its `reason` is display text. A listed path that no
longer exists — removed, or a parent folder replaced by a file — answers 404
`{"error": "<p> no longer exists"}`; other read errors answer 500.

`diagram --check` and `diagram --mermaid` read each file an arrow cites as evidence (§15) under
these same rules,
though no listing holds those files. `measure` reads each listed file, and `graph` each node of
its graph (§16), under these same rules.

## §11 Skill–server seam

1. **Root.** On a fresh run the skill resolves the root (`git rev-parse --show-toplevel`, else
   the working directory). A resume takes the root recorded in the notes file.
2. **Start.** It starts `cli.mjs annotate` as a background command with the maximum timeout,
   since the command returns only when the run ends (§1), with stderr redirected to a file. A
   fresh run passes `--root <root>` and one `--scope` per path. A resume passes `--out
   <notes-file>` — the skill's `--resume <notes-file>` argument, as an absolute path — and no
   `--root`, so the recorded root applies (§4, §5); it passes `--scope` only for paths the
   user gave, which then resolve under the recorded root. A fresh overview run also passes
   `--out <root>/claudedocs/atlas/<stamp>.json`, a path that does not exist yet, so the run
   is fresh and its notes file is created there (§5), and `--overview` naming the overview
   file assembled beside it, `<stamp>.overview.json`. A resume passes `--overview` with the
   notes file's sibling — its path with the trailing `.json` replaced by `.overview.json` —
   when that file exists. A run with a diagram passes `--diagram` with the diagram file as an
   absolute path (§4, §15). A fresh run whose diagram the agent draws passes `--out
   <root>/claudedocs/atlas/<stamp>.json` too, with the drawn diagram beside it at
   `<stamp>.diagram.json` — one stamp names the notes file, the overview and the diagram. A
   resume passes `--diagram` only to reopen the notes against another file than the one they
   record (§5). It passes `--port` only when the
   user gave one, so the server otherwise binds a free port, and no `--token`, so the server
   mints the token.
3. **Read the URL.** It waits, bounded, for the stderr block's first line (§2), `atlas:
   http://127.0.0.1:<port>/#<token>`. A process that exits before writing it has its error
   document on stdout (§2, §3), which the skill reports; a port that cannot be bound is not
   retried. A process still running when the wait ends has not bound yet — it lists the files
   before it listens — so the skill waits once more before it stops the process.
4. **Announce.** Once that line has appeared, it tells the user the URL exactly as printed,
   and the notes file the block names. The last round it treats as handled is `0` on a fresh
   run; on a resume, it is the number of `rounds` in the notes file it passes as `--out`, read
   before step 2 starts the server, since the viewer can send a round as soon as it opens.
   The server keeps those rounds as stored and resumes from their count (§5). In a run with a
   diagram whose last stored round has no reply yet — the diagram stays locked until it has
   one (§8) — it is that count minus one, so the first wait returns that round at once and
   its reply lifts the lock.
5. **Wait for a round.** It runs `cli.mjs wait <url> --after <n>` (§1, §4) as a background
   command, with the URL from step 3 and `<n>` the last round handled, one wait at a time,
   and does not read the notes file while the wait is held. A `sent` wait document → step 6;
   an end status → step 9. A wait that exits without its document while the server still
   runs is started once more with the same `<n>`.
6. **Read the round.** It reads the notes file at the wait document's `out`. The round is
   every note whose `round` is above `<n>` and at most the wait document's `round`, which
   covers more than one Send when the human sent again before the wait was answered; notes of
   earlier rounds are context. In a run with a diagram, the round's structural changes are the
   `changes` of its `rounds` entries (§6), and the agent may rewrite the diagram file before
   step 7's reply, which the server re-reads and checks (§8).
7. **Reply.** After acting on the round, it sends one `POST /api/reply` (§8) with that
   `round`, one entry per distinct note `id` of the round, and an overall reply. In a run with
   a diagram, the agent rewrites the diagram file only before this reply — reverting or
   redrawing the round's changes — and runs `cli.mjs diagram --check --root <root>` (§1) on it
   first; a 400
   `diagram <file>: <reason>` is fixed and sent once more. A 400 or 500
   applied nothing and may be sent again; a request whose outcome is unknown is not sent
   again, since a repeat appends twice (§20, retried replies). A 409 means the run has ended
   → step 9. Otherwise step 5, with `<n>` that round.
8. **Finish.** When the human ends the review in the session rather than in the viewer, the
   skill calls `POST /api/finish` (§8) with the run's token, and starts no further wait.
9. **Read after exit.** It waits for the process to exit, without polling, and parses the one
   stdout document (§2). Unless `status` is `error` or `out` is `null`, it reads the notes
   file at `out` for the run's summary.

The server never reads the skill's state: its whole input is its argument vector, the files
under the root, the overview file `--overview` names (§13), the diagram file `--diagram` names (§15), and the requests of the viewer and of the skill (Finish, replies). The skill's
whole input from the server is the stdout result document, the wait documents, the answers to
its reply and Finish requests, the URL on the stderr block's first line, and the notes file —
between rounds and after exit; the rest of the stderr block is for the human.

The overview file `--overview` names is produced by `measure` and then `assemble` (§14), each
run as its own command before `annotate` starts; `annotate` never runs them. Between the two,
the skill has the files described and the candidates found from `measure`'s outputs, and
passes the returns to `assemble` as `--roles` and `--explorer`, or `--explorer-unavailable`
with the reason there is no explorer output.

## §12 `--self-test`

```text
node <plugin-root>/server/cli.mjs --self-test
```

Exercises the rules a browser session does not, without a browser: the vendored highlight.js
loading in Node and the viewer's colouring seam on a fixed TSX sample (a block comment and a
template literal coloured on every line they span, a file with no matching language rendered
plain, a `Dockerfile` coloured by its name), and the viewer's static routes of §8; the viewer's
round controller in Node against a fake server — the anchor rule of §7 against the listing,
the overview's candidate names and the diagram's box and arrow ids (an id a box and an arrow
share listed for each, a stored box note outside the diagram kept and withheld, a local
one outside it removed on a refresh), and the Send rule of §8 with withheld candidate notes left out
and Send held while the overview could not be loaded and a candidate note is unsent — the
diagram's structural changes against the round's starting file counted, so a change alone
makes Send available and none once the starting file is the document, a box note withheld while
its box is gone, deletable, and sendable once it returns, a sent one on a removed box reported as removed, a
round out by the same rule as the server's on the same session, and new ids never reusing an id
the starting file or a note names — writes
sent one at a time each carrying the session as it stands when it starts, the server's copy
merged by ownership after a change (sent notes and round fields from the server, unsent notes and the overall text from the viewer, an unsent note whose anchor left
the listing removed), Send, Finish and Cancel with each refusal and the end raised once, and the
change wait's backoff from 1 s doubling, its reconnection check and its end; the viewer's
outline model in Node — rows grouped by scope entry and folder from an overview document
(§13), imported-by, candidate membership, bars scaled per reading with unmeasured files left
empty, each row's anchor rule against the listing, and note counts per file, folder,
candidate, box and arrow; the diagram model of §15 in Node — a document accepted with its keys rebuilt in
canonical order, a `queue` and an `external` box, and an arrow's `basis`, `evidence` and
`count` rebuilt after `why` with each entry as `file` then `line`, one file cited at two
lines accepted, each refusal (an unknown key at every level, a duplicate id or walkthrough
name, a dangling `from`, `to`, `group` or step arrow, a bad kind, id, label or diagram path, a
non-integer position and a position given half, and each arrow rule — a bad or `null` basis,
evidence that is not an array of 1 to 5 entries, an entry that is not an object, has an
unknown or missing key, a path the diagram-path rule refuses, a line that is not an integer of
1 or more or repeats another entry, a bad count, and each rule between the three fields), the
canonical text of a fixed document and of one holding a derived, an asserted and an inferred
arrow, each with its byte-identical round trip, a layout that is deterministic and places every box when none
is positioned, never moves a positioned box and keeps placed boxes clear of it, ranks through
cycles and self-loops, keeps each group's members contiguous with frames that are their
members' bounds and never overlap, places a new member of a positioned group beside its
members — to the right when a group lies below, below when every side is taken — without its
frame meeting another group's, and leaves its input unchanged — the diagram file's
reading refusals and size limit, arrow geometry — a lone arrow straight between box borders,
parallel and opposite arrows spread to either side, self-loops nested off a box's top-right
corner, the same output for the same document and its input unchanged — the round changes of
§6 — each op alone, a box moved to and from no group, positions, `files`, an arrow's `why`,
`basis`, `evidence` and `count`, groups and walkthroughs never listed, a move within a group
included, a removed box listing one
`remove-arrow` per arrow it took, self-loops and parallels included, an arrow whose ends changed
listed as a removal and an addition, the order across mixed changes, an empty starting file
listing only additions, and inputs unchanged — the comparison of §18 — the union in order,
groups included with the proposed label winning, a state per box and arrow read from the
operations, a rename, a kind change, a move and a relabel each `changed`, a removed box taking
its arrow, a rewired and relabelled arrow as two entries keyed `<id>~was` and `<id>`, `files`,
`why`, `basis`, `evidence`, `count`, positions, a group label and walkthroughs never a change,
self-loops and parallel arrows `same`, identical documents comparing as no changes with the
three modes drawing one document, two empty documents, the document each of the three modes
draws with the proposed position winning, the current one filling in and neither giving none,
and inputs unchanged — the Diagram tab's comparison seam, each mode drawing every box at its
place in the union, marks in the changes mode only and arrows shaped over the union, and the
plain seam outside a comparison marking nothing and adding no control — the diagram's bounds
over boxes and frames with a fit that centres and clamps, a diagram session's listing of
§10, linked regular files only, deduplicated and sorted, without the diagram file, and the
evidence on disk of §15 — lines at a file's end accepted with and without a trailing newline
and with CRLF, an inferred arrow and an arrow with no basis reading nothing, and each refusal
(a missing file, a directory, a symbolic link out of the root, a binary file, a file over
2 MiB, an empty file, a line past the end) with the first failing entry reported; the Mermaid
projection of §17, each rule against a hand-written expected text — every kind's node shape, a
subgraph per group with members and none for a group without, labelled, unlabelled and dashed
`inferred` edges with a self-loop and parallel arrows, each walkthrough's sequence with its
participants by first appearance, messages, notes over each step's span, a step with no arrow
and a walkthrough with no arrow, every entry of the escape table in each text position with the
`end` rule in sequence text only, ids minted by document order, and the same text from one
document compiled twice and from non-canonical text, the document left unchanged; the
comparison's projection of §18 against hand-written text — ids minted by union order, a removed
box inside a group only the current document has, a rewired arrow as two edges, a class line
per box state and a link style per arrow state by edge index, no line for a state nothing has,
the closing line, and identical documents compiling with no class or link style and
`No changes.`; the viewer's
diagram edits — each edit giving a document §15 accepts as it is and leaving its input
unchanged, a relabel, a rename, a kind change and a move keeping an arrow's `basis`,
`evidence` and `count`, a new arrow with exactly the five required keys, an edit that does not apply returning its input, a removed box taking its arrows,
self-loops and parallels included, and a removed arrow leaving every walkthrough step in place
without it, new ids never repeating, a dropped box taking the last group frame holding its
centre and keeping its group outside every frame, the re-layout, an edit that places no box
changing only its own element's line and positioning no box, and a move, an added box or a
re-layout positioning every box — and the save ordering:
one save in flight, the newest document sent next, a 4xx dropping the waiting document and any
other failure keeping it for a retry; the diagram canvas's gestures over a fake canvas — a click
selecting what it landed on, a double-click only for a second close click on the same target and
never across a drag, a move previewing, dropping as one edit into the frame holding the box's
centre and going back on a cancel or a second finger, a connect only onto another box, a press
that may not edit panning, the wheel panning and zooming, and the click that ends a drag or a
pinch swallowed once; the anchor rule of §7 for every kind — a `candidate` anchor kept for a name of the
run's overview, dropped for any other name or a name that breaks §13's rule, and checked for
shape only when read back — a new candidate note outside the overview, a name that breaks
§13's rule or is missing included, refusing the write with each failing entry named, while a
revision, a sent id or a known candidate with a malformed body does not; a `box` or `arrow`
anchor kept for an id of its own collection in the run's diagram with the diagram's label in
place of the one sent, an unlabelled arrow's `""` included, dropped for an id of the other
collection, an unknown id, an id that breaks §15's rule or a run without a diagram, and read
back with its stored label, a non-string one becoming `""` — a new box or arrow note outside
the diagram refusing the write with each failing entry named in entry order beside a failing
candidate, while a revision or a sent id does not; range
validity and the excerpt cap; resume (§5) — a stored note
keeps its anchor through a write, a new note outside the listing is dropped, rounds and note
rounds restore, a file without `rounds` resumes as round 0, an absent `--out` starts fresh, and
each refusal; the atomic save of §6, which leaves no temporary file behind and keeps the
permission bits of the file it replaces, and a failed save;
the sent-note lock of §7, and a Send withholding the candidate notes the overview does not name
and the box and arrow notes the diagram no longer holds, sending them once their ids return,
recording a round's `changes` when given — a round with only changes sent, no change and no
note sending nothing, and no `changes` key without a diagram — a round out until a note or
overall reply for it, and `changes` restored on resume, each malformed value refused; the
`baseline` a Send and a reply over a redraw record, kept through a refused reply and a Send
without a diagram and restored when their save fails, and a resume's `baseline` — the recorded
one for the run's diagram file, a relative recorded path included, the diagram as read without
one, with a `null` one, for another diagram file or without a recorded diagram, and a
malformed one refused;
replies (§7) kept through a viewer write that echoes or forges them
and through a save and a resume, a file without them resuming with none, each resume refusal
for them (§5), and a reply post whose save fails leaving the session as it was; the scope
check (§4); a listing that never lists a symbolic link, on both the git and the walk path,
nor the run's notes file or overview file (§10); the reading refusals and limits (§10); the
overview document of §13 — a document accepted with its unknown fields dropped, each shape
refusal, each reading refusal and the size limit; the overview data of §14 — the import scan
over every form with the line of each site, past comments inside an import, with commented-out
imports ignored and comment markers inside strings kept, a multi-line block comment, a CRLF
text and a template spanning lines keeping the lines after them, an import whose specifier
follows on a later line taking its keyword's line, two sites on one line, nothing taken inside
a template string, `${…}` included, nor inside a template nested in a substitution, braces
included, an unclosed comment or template running to the end, a backtick inside a regular
expression opening no template, a regular expression after `return` and one with a `/` in a
class, and a division not read as one;
each entry of the table of file kinds by itself — a script file passed through unchanged, a
Svelte file keeping its module and instance blocks and blanking its markup, a commented-out and
an unclosed script tag and a `>` inside a quoted attribute, with CRLF kept byte for byte, and an
Astro file keeping its frontmatter and its script elements, with no frontmatter, with a fence
that is not the first non-blank line and with one never closed; the sites of a Svelte and an
Astro file on their own lines, a statement without a semicolon not taking the next one's
line, a repeated import kept as two sites and folded into one entry, a self-import dropped,
imports of `.svelte` and `.astro` files from a script file, and a file of no kind not scanned;
resolution against the listing with the extension, `index` and `.js`-to-`.ts`
probes, `tsconfig.json` `paths` with and without `baseUrl`, through `extends`, past comments
and trailing commas, with an `extends` cycle, an `extends` outside the root (a symbolic-link
folder included) and an unparseable config warned; `$lib` through `src/lib` of the nearest
Svelte project with no tsconfig and with the config file left out of the listing, in a nested
project, through a matching `paths` alias, staying outside when that alias finds nothing, past
a config without `paths`, and staying outside with a Svelte config only above the root; the line count, the
indent width, a half-length on a stray line or under doc-comment lines left unhalved, and the
indentation sum; churn counted from dated commits in a temporary
repository with a commit older than six months left out, a root below the repository's top
level, a root outside git and a repository without commits; the hotspot table; explorer
blocks parsed, a block with its fields out of order included, and dropped for a malformed site
line, a file outside the scope, a tier the shape check refuses, a repeated name, a
non-numeric `est_diff_lines`, a site outside the block's files, a missing field, and a name
field written capitalised, bulleted or in bold; roles merged, with wrong-typed fields set to `null` and
unknown paths ignored; each notice; the measurement-file refusals for a missing file, invalid
JSON, a non-object, and a bad `version`, `root` or `files` entry; the overview size limit; the
graph file of §16 — nodes, per-site edges and outside sites on a temporary repository, an
imported stylesheet a node, a file over 2 MiB a node with no line count and no edges, the
run's own file, an earlier graph file and a file of no kind not nodes, a listing with no file
of a scanned kind, churn `null` outside git, the document's keys with `--depth`, the layout
with and without the collapsed graph byte for byte with its round trip, the test-file rule, the
module of a file at each depth, and the fold — an edge inside a module dropped, a pair of
seven sites keeping five evidence entries, two sites on one line counted twice and cited once,
two cycles beside an acyclic tail, fan-in and fan-out, a test file's edges and outside sites
left out and counted, every file a test file, and a 20000-module ring found without
recursion; the fold of §19 — each box's files by the module and test-file rules followed by its
own, one derived arrow per joined pair in box order with merged evidence and summed count and an
edge inside one box left out, canonical text, the arrows line with and without arrows, the pairs
needing text, a cycle with the arrows whose why does not name it, the fold file untouched, each
problem one line in order, text given twice, an arrow id made twice, twenty-one boxes, a kind the
shape check refuses, and the size limit; the facts table of §19 — lines and churn summed per box,
`-` with no churn, fan-in and fan-out over arrows of every basis with a self-arrow ignored, a
cycle's labels, a `|` escaped, and the files not measured; the count of §19 on a temporary
directory — each placement, a unit anchored by a site and a new unit, a new file in an existing
module, each dependency result, two new imports closing a loop only jointly, a run with a scope
with a site outside it and its test count, each problem one line in order, a binary site, and
the closed-file rule; `fold`, `facts` and `fit` on a temporary repository — their documents, a
map that passes `diagram --check` in canonical form, a fold file and a sites file with problems,
a graph file without its collapsed graph, a sites file that is not JSON and a missing diagram
each exiting 1, the refusals of §3 for each, and nothing written when refused; and,
against a server on port 0 inside the
process, the three guards of §9 (the finish, wait, reply and change routes included), a Send
that keeps the server serving and sends the next round, a Send with nothing to send, Finish
with its result document and a write after the end refused, a Finish whose save fails answered
500 with the run failed, the deletion rule of §6 on an empty cancel and a cancel after a sent
round that keeps the file, `wait` returning on a Send and on Finish, held past a Send that does
not bring the round count above its `<n>`, and failing on a closed port, the reply route of §8
— replies on sent notes only, each refusal leaving the notes file byte for byte as it was with
nothing applied from a request that also holds a valid entry, an `id` given twice appending
twice, and a reply after the end refused 409 — re-listing after a reply post (§10), with a file
created mid-run listed and accepted as a `file` anchor only after it and a listed file that is
deleted, or whose parent folder becomes a file, answering 404 `no longer exists` and then
`not in scope` once a re-list drops it, and the change wait of §8 returning on a reply post and
on Finish, held past a refused reply post, and refusing a missing or malformed `after`, the
overview route of §8 behind the token, with its 404 without an overview, and candidate notes
against the run's overview — a known one accepted and sent, an unknown one beside valid notes
refused 400 on `PUT /api/session`, submit, cancel and finish with nothing applied or saved and
the run still serving, and every candidate note refused on a run without an overview; box and
arrow notes against a run's diagram — known ones stored with the diagram's labels, sent and
replied to, an unknown arrow beside valid notes refused 400 on `PUT /api/session`, submit,
cancel and finish with nothing applied or saved, every box note refused on a run without a
diagram, the diagram route serving the document and `PUT /api/diagram` answering 404 without a
writer; an `annotate` run with a diagram — the diagram route serving the document and its
`baseline`, an edit saved and a note accepted on the box it added, a Send recording the edit's
changes by id with the baseline moving to the sent document, a second Send with nothing new
refused 409, a save while the round is out refused 409 `a round is out` with the file byte for
byte as it was, a reply over an invalid redraw refused 400 with nothing applied, the file left
as the agent wrote it and the round still out, a reply with a bad entry reporting the entry
before the diagram is read, a reply over a valid redraw serving it as document and baseline and recording it in the
notes file, a later reply to the closed round over a rewritten file reading nothing and the
next save answering 409 changed on disk, taking a note on a box the redraw added and the next
save accepted, a reply to an earlier round reading nothing, and notes on a deleted box withheld
at the Send, one deleted by a write that leaves it out and the other sent once the box
returns; and a diagram session's server with no notes session — the diagram route of §8 behind the token,
`session` `null` on the session route, a listed link read and an unlisted one refused, the
notes routes and the wait answering 404, Finish ending it with the diagram session document
and a second Finish refused 409 — its save route — a save behind the token writing the
canonical text of the document over a file that was not canonical, served by the diagram route
after it, a second save over the text the session wrote, and a save whose arrow cites a file
that does not exist written, since a save reads nothing for evidence; each 400 refusal, an
unknown basis, a derived arrow with no evidence and an oversized document included, and a save over a file changed on disk or deleted answering 409, all
leaving the file byte for byte and mode as it was with no temporary file; a save after the end
refused 409; and the route answering 404 in a diagram session without a writer and in an
`annotate` run without one — a run without a diagram answering `no diagram`, and `/diagram.js`,
`/diagram-edit.js`, `/diagram-gestures.js`, `/diagram-rename.js`, `/diagram-diff.js`,
`/diagram-compare.js`, `/diagram-compare-view.js` and `/diagram-view.js` served; and a comparison session's server — both
documents served with `against` last, its save answering 404, and a file only the current
document links read. A few cases run
`cli.mjs` itself: each refusal of §5, the scope check and each `--overview` refusal of §13 exit
with the error document and leave an existing `--out` file byte for byte as it was, and an
empty `--overview` exits 2; `wait`'s invocation
refusals exit 2, and a `wait` child, let go once the server holds its request, returns on a
Send and on Finish; one run serves a Send, keeps serving, and ends on Finish with exactly one
result document; another run ends `interrupted` on `SIGTERM`; a run given `--overview`
serves the document, keeps the file out of the listing, after a reply post included, and
sends a candidate note; a run given `--diagram` with no scope lists the diagram's linked
regular files, prints the `diagram links` scope line and the `diagram:` line of §2, serves the
diagram, takes a box note, saves an edit, sends a round whose `rounds` entry records the
edit's change, refuses a save while that round is out, serves the agent's redraw after the
reply and records the diagram in the notes file, a resume with `--out` and a scope reopens the recorded diagram, serves the recorded
baseline beside an edit saved before the stop and lists that edit in its next Send's `changes`, keeps the box note's label
and lists the scope's files and the linked ones without the diagram file, and a diagram with
no links starts with an empty listing; a resume whose recorded diagram was deleted exits 1
leaving `--out` byte for byte as it was, an empty `--diagram` exits 2, and an invalid diagram
exits 1 before a port is bound, writing nothing;
`measure` refusals of §3 (a missing or empty flag, an extra positional, `--hotspots` equal to
`--out`, a scope outside the root or listing no file) and `assemble` refusals (a missing or
empty flag, and a measurement file that is missing, not JSON or holds a dangling import) exit
with the error document and write nothing, the last two leaving an existing `--out` file byte
for byte as it was; `graph` writes its graph file byte for byte without `--depth` and with the
collapsed graph with it, the last `--depth` given winning, its document's keys in order and
nothing on stderr, a graph file under the root left out of a later run's count, and an
unparseable `tsconfig.json` warned on one stderr line, and its refusals of §3 — a missing or
empty flag, a `--depth` of `0`, `1.5`, `x` or above 2^53 − 1, an unknown flag, an extra
positional, a scope outside the root or listing no file — exit with the error document and
write nothing, leaving an existing `--out` file byte for byte as it was; and `measure` then `assemble` on a
temporary repository write the measurement document, the hotspot table and an overview the
shape check of §13 accepts, with the dropped block's warning on stderr, and an `assemble`
given neither roles nor explorer output writes an overview with both notices; an `assemble`
given `--explorer-unavailable` writes its reason as the candidates notice, with roles merged
beside it, and its refusals — an empty or blank reason, a reason with a line break, and the
flag given with `--explorer` — exit 2 before the measurement file is read, leaving an existing
`--out` file byte for byte as it was; and `diagram --check` exits 0 with the diagram document
for a valid file, 1 with the error document for a missing or refused one, and 2 for each
invocation refusal of §3, leaving the file byte for byte as it was; with evidence, it exits 0
under the git top level, under the file's directory outside a repository and under `--root`,
relative or absolute, and 1 for a line past the end, a file not found under the root, the same
diagram checked under another `--root` and a `--root` that is not a directory, printing nothing
on stderr and writing nothing; a diagram session prints
its stderr block of §2 with the git top level as its root, the file's directory outside a
repository and `--root` when given, serves the diagram and its listing, saves an edit as the
canonical text of the edited document, and ends with exactly one diagram session document on
Finish and on `SIGTERM`, writing only the saved diagram file, and a session with no save leaves
the file byte for byte as it was; and its refusals of §3 — a refused file, a `--root` that is not a
directory, and each invocation refusal — exit before a port is bound; a comparison session
prints its stderr block of §2 naming both files, serves both documents, lists the files either
document links without either diagram file, answers a save 404, and ends with exactly one
comparison session document on Finish and on `SIGTERM`, under the git top level, the file's
directory outside a repository and `--root`, leaving both files byte for byte as they were;
and its refusals of §3 — `--check` with `--against`, an empty `--against`, an `--against`
naming `<file>` by path, in a relative spelling and through a symbolic link either way, and a
refused or missing file in either position, the error naming that file — exit before a port is
bound; and `diagram --mermaid`
exits 0 with the Mermaid document, its keys in order and nothing on stderr, writing the
compiled projection byte for byte into a directory it creates, the same bytes again over an
existing `--out` and from a non-canonical file under `--root`, no temporary file left and the
diagram file unchanged, and its refusals of §3 — each invocation refusal, an `--out` naming
`<file>` in an absolute and a relative spelling and through a symbolic link either way, a refused or missing file, an evidence entry
not found under `--root`, an `--out` under a regular file and an `--out` naming a directory —
exit with the error document and nothing on stderr, leaving `--out` absent or byte for byte as
it was; and `diagram --mermaid --against` exits 0 with the comparison's Mermaid document, its
keys in order, its `changes` the hand-written operations and nothing on stderr, writing the
comparison's projection byte for byte with either flag order, under `--root` and from a
non-canonical current file, both diagram files unchanged, and `changes` `[]` with
`No changes.` for two files holding one document; and its refusals of §3 — an `--out` naming
`--against` by path and through a symbolic link either way, an `--against` naming `<file>`, an
empty `--against`, `--against` with a session flag or without `--out`, a refused or missing
file in either position and an evidence entry of the `--against` file not found under
`--root` — exit with the error document and nothing on stderr, leaving `--out` absent and the
`--against` file and its link as they were.

It opens no browser, sends requests to `127.0.0.1` only, and binds no fixed port. It prints
`{"cases": <n>, "ok": true}` and exits 0 when every case passes; otherwise it prints
`{"status": "error", "error": "self-test: <case> — <detail>"}` for the first failing case and
exits 1. Unlike a review, it needs `git` on `PATH`: the listing and measurement cases build
repositories, and the measurement cases commit to them. It runs on every change in the
repository's validation workflow.

## §13 Overview document

A run given `--overview <file>` (§4) carries one overview document: a JSON object, UTF-8,
describing the run's files and the refactoring candidates found in them. The server reads it
once, when the run starts, and serves it unchanged for the whole run at `GET /api/overview`
(§8); it is a snapshot, and nothing refreshes it. The file is at most 2 MiB (2,097,152 bytes).

**Top level.** Every key below is required; a key that is present with a wrong value and a key
that is missing are both refused.

| Field | Value |
|---|---|
| `version` | `1`. |
| `root` | An absolute path: the root the overview was made for. It is not compared with the run's root. |
| `scope` | An array of `.` or overview paths (below); may be empty. |
| `generatedAt` | An ISO 8601 UTC timestamp, `YYYY-MM-DDTHH:MM:SSZ` with an optional fraction of a second before the `Z`, as JavaScript's `Date.prototype.toISOString` writes it; a string of that form that `Date.parse` cannot read, such as month `13`, is refused. |
| `files` | An array of file entries (below); may be empty. |
| `candidates` | An array of candidate entries (below); may be empty. |
| `notices` | An array of non-empty strings, shown in the viewer as they are — why there are no candidates, for example; may be empty. |

**A `files[]` entry.** Each measurement field and each of the four role fields is nullable on
its own: a field the producer could not measure or describe is present as `null`, whatever the
entry's other fields hold.

| Field | Value |
|---|---|
| `path` | An overview path, unique across `files`. |
| `lines`, `churn`, `indentation` | A non-negative integer, or `null`. |
| `kind`, `role` | A non-empty string, or `null`. |
| `exports`, `mixes` | An array of non-empty strings, or `null`. |
| `imports` | An array of the overview paths this file imports; each is the `path` of a `files` entry, and none appears twice. |
| `outside` | An array of non-empty strings: import specifiers that name nothing in `files`. |

**A `candidates[]` entry.**

| Field | Value |
|---|---|
| `name` | Lowercase letters, digits and hyphens, starting with a letter or digit; unique across `candidates`. A `candidate` note (§7) names one. |
| `tier` | `strong`, `worth-exploring` or `speculative`. |
| `category` | `in-process`, `local-substitutable`, `remote-owned` or `true-external`. |
| `files` | A non-empty array; each is the `path` of a `files` entry, and none appears twice. |
| `next_change` | A non-empty string: the change this candidate would make cheaper. |
| `next_sites` | An array, may be empty, of `{"path", "line", "what"}`: `path` one of this candidate's `files`, `line` an integer of at least 1, `what` a non-empty string. |
| `est_diff_lines` | A non-negative integer. |
| `deletion_test` | A non-empty string. |
| `friction` | A non-empty string. |

**Overview paths.** Root-relative with `/` separators, as the listing writes them (§10): a
non-empty string with no `\`, not starting with `/`, and with no empty, `.` or `..` segment.

**Unknown fields** are dropped at every level, and only the checked fields reach
`GET /api/overview`. Numbers are never read from strings.

**Refusals.** The first violation refuses the run with exit 1 and writes nothing (§3). The
reason begins `overview <file>:`, `<file>` the absolute path, and goes on with one of
`not found`, `not a regular file`, `<x.y> MB is above the 2 MB overview limit`,
`could not be read (<code>)`, `not valid JSON (<detail>)`, or the violation itself, named by
its location in the document — `missing key <location>`, `<location> is not <what it must be>`,
`<location> duplicates <location>`, `<location> is not an overview file`.

## §14 Overview data

`measure` and `assemble` (§1) produce the overview document of §13 in two steps with files
between them: `measure` writes the measurement document and the hotspot table, which a deepen
explorer reads, and `assemble` merges the measurements with a roles JSON and the explorer's
output. The measurements are mechanical; the roles and the candidates are model-written and
reach `assemble` as files.

**Listing.** `measure` lists the files under its root and scope by the rule of §10, with its
own `--out` and `--hotspots` files left out. Every listed file has one entry.

**Measurements.** Per file:

| Field | Value |
|---|---|
| `lines` | The viewer's line count: the text split on `\n`, an unterminated last line counted, an empty file `0`. |
| `churn` | The number of commits in the last six months that touch the file, from `git log --since="6 months ago" --no-renames --relative -- <scope>` run in the root: the window is on committer date, and a renamed file counts only the commits since the rename. `0` in a repository with no commits; `null` for every file when the root is not in a git repository. |
| `indentation` | The sum, over the file's non-blank lines, of its leading tabs plus its leading spaces divided by the indent width, rounded down. |
| `imports` | The listed files the file imports (below), root-relative, each once, in the order first imported; never the file itself. |
| `outside` | The import specifiers, exactly as written, each once in the order first seen, that resolve to no listed file: a package, a `node:` builtin, a relative path that names no listed file or leaves the root, or a file outside the scope. |

The **indent width** is detected once over every listed text file: the most frequent length of
a leading run of spaces on a non-blank line, the smaller length on a tie, halved while it is
even and its half starts at least half as many lines as that most frequent length does, so a
few stray lines never narrow it; `1` when no line starts with a space. A file the reading rule
of §10 refuses — binary, larger than 2 MiB, or no longer a regular file inside the root — has
`lines` and `indentation` `null` and empty `imports` and `outside`, and keeps its `churn`.

**Imports.** A file is scanned when its extension belongs to a scanned kind. The kinds are one
table in the scanner, each naming its extensions and where the script is in a file of that
kind:

- a script file — `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`, `.tsx`, `.mts` or `.cts` — is script
  throughout;
- in a `.svelte` file, the script is the content of every `<script …>…</script>` element, the
  module block and the instance block alike, in JavaScript or TypeScript;
- in an `.astro` file, the script is its frontmatter and the content of every
  `<script …>…</script>` element after it. The frontmatter exists only when the first non-blank
  line is exactly `---`, and runs to the next line that is exactly `---`; one never closed
  counts as absent.

A script element's tag name matches in any case and takes any attributes; its opening tag ends
at the first `>` outside a quoted attribute value, and its content ends at the next `</script`.
A tag inside `<!-- … -->` opens no element, and an element never closed holds no script.
Everything outside the script — markup and its expressions, style blocks — is blanked with its
line breaks kept, so a site keeps its line in the file. Every other file has empty `imports`
and `outside`.

The scan is a heuristic over the script text, not a parser. It first removes `//` and `/* */`
comments and the whole of every `` ` `` template string, `${…}` included and a template nested
in a `${…}` with it, keeping their line breaks and skipping over `'` and `"` strings, which end
at the end of their line, and over regular-expression literals. A `/` that opens no comment
starts a regular expression when the script before it, whitespace aside, is empty or ends in
one of `(` `,` `=` `:` `[` `!` `&` `|` `?` `{` `}` `;` `+` `-` `*` `%` `>` `~` `^` or in the
keyword `return`, `typeof`, `case`, `do`, `else`, `in`, `of`, `new`, `delete`, `void`, `throw`,
`instanceof`, `yield` or `await`; the literal runs to the next `/` outside a `[…]` class on the
same line, and a `/` with none on its line is division. Then it takes
the string literal of `import … from`, `export … from`, a bare `import '<x>'`, `import('<x>')`
and `require('<x>')` wherever they appear, so `import type` counts and an import inside a
comment or a template string does not. An `import … from` or `export … from` never runs past
the next `import` or `export` keyword, so a statement without a semicolon does not take the
next one's specifier. A dynamic import inside a template substitution is not seen. Each match is
one import site with the line of its keyword (§16); `imports` and `outside` fold the sites, each
value once in the order first seen. A specifier is resolved with any `?…` or `#…` suffix
removed:

- A relative specifier (`.`, `..`, `./…`, `../…`) is joined to the importing file's folder.
- Any other specifier goes through the `paths` of the nearest `tsconfig.json`, looked up from
  the importing file's folder up to the root and never above it; a config that cannot be
  parsed counts as absent, so the lookup goes on upward. A config is read with `//` and
  `/* */` comments and trailing commas removed outside strings. Its `extends`, a string or an
  array whose entries start with `.`, is followed with `.json` appended when missing, later
  entries winning; an entry that resolves outside the root, forms a cycle, lies more than 8
  levels deep or is not found is skipped. A package `extends` and `references` are not read.
  A `paths` pattern is an exact string or holds one `*`: an exact match wins, else the
  matching pattern with the longest prefix, and its targets are tried in order with no
  fallback to a shorter pattern. Targets resolve against the effective `baseUrl` when one is
  set, else against the folder of the config that declares `paths`; a config's own `paths`
  replaces an inherited one whole. A target outside the root never matches. A specifier no
  pattern matches is not resolved through `baseUrl`, and `jsconfig.json` is not read.
- A `$lib` or `$lib/…` specifier that no `paths` pattern matches, with no `tsconfig.json` at
  all included, names `src/lib` or `src/lib/…` in the nearest folder, from the importing
  file's folder up to the root and never above it, holding `svelte.config.js`,
  `svelte.config.mjs`, `svelte.config.cjs` or `svelte.config.ts`. That file's existence on disk
  is tested, listed or not, and nothing is read from it. With no such folder the specifier is
  outside. When a `paths` pattern matches and its targets find no listed file, the specifier is
  outside too.
- The resolved base is then probed against the listing, never the disk: for a `.js`, `.jsx`,
  `.mjs` or `.cjs` base, first its TypeScript sibling (`.ts` then `.tsx`, `.tsx` then `.ts`,
  `.mts`, `.cts`); then the base itself; then the base with `.ts`, `.tsx`, `.mts`, `.cts`,
  `.js`, `.jsx`, `.mjs` and `.cjs` added; then `<base>/index` with each of them. The first
  listed path wins.

**One scan for every kind.** The scan and the resolution above are the same for every scanned
file and are shared with the graph file (§16), so two of their rules hold for a script file as
much as for a `.svelte` or `.astro` file: an `import` or `require` written inside a template
string is in neither `imports` nor `outside`, and a `$lib` or `$lib/…` specifier in a `.ts` or
`.js` file of a Svelte project resolves through `src/lib` when no `paths` pattern matches it.

**The hotspot table** is tab-separated text: the header line
`path churn lines indentation churn_x_lines churn_x_indentation`, tab-separated, then one row
per listed file with text, sorted by `churn_x_indentation` descending and then by path in
code-unit order, every line ending in `\n`. A `null` churn is written `0`, so every column
after `path` is an integer. A path holding a tab or a newline is left out of the table. There
is no row cap.

**The measurement document** is one JSON object, two-space indentation, one trailing newline:

| Field | Value |
|---|---|
| `version` | `1`. |
| `root` | The absolute root. |
| `scope` | The scope as root-relative paths, `["."]` when none was given. |
| `prefix` | The root's path inside its repository (`git rev-parse --show-prefix`): `""` at the top level, `null` outside git. |
| `files` | One `{"path", "lines", "churn", "indentation", "imports", "outside"}` per listed file, in listing order. |

**Assembly.** `assemble` refuses a measurement file that is missing, not a regular file, larger
than 2 MiB, not valid JSON, or not an object with `version` `1`, an absolute `root`, a
`scope` array and a `files` array of objects with a string `path`; the reason begins
`measurements <file>:`. It builds each file entry from the measured fields and the four role
fields only, writes `generatedAt` as the current time in `toISOString` form, and checks the
document by §13 twice: first with no candidates, so a fault in the measured files refuses the
run as `assembled overview: <violation>`, then complete. It writes the checked document, which
must be at most 2 MiB.

**Paths in model-written input.** A path from the roles file or the explorer output is taken
with any leading `./` removed and, when it is not a listed path and begins with the
measurement's `prefix`, with that prefix removed, so a repository-relative path names the same
file as a root-relative one. It is accepted only when it then equals a listed path.

**Roles.** The roles file is one JSON object, optionally inside one fenced code block, mapping
a path to `{"kind", "role", "exports", "mixes"}`. `kind` and `role` must be non-empty strings,
`exports` and `mixes` arrays of non-empty strings, each kept once. A field of another type
becomes `null` with a warning; an absent field is `null`. An entry that is not an object, and
a path that is not listed, is ignored with a warning. A listed file with no entry has `null`
role fields.

**Explorer output.** The deepen explorer's return format: candidate blocks of
`<field>: <value>` lines separated by blank lines, then optional `pin:` and `notes:` lines.
Lines that open or close a code fence are dropped, and `\r\n` reads as `\n`. A chunk is a
block when one of its lines names a block field — `name`, `tier`, `category`, `files`,
`structural_key`, `next_change`, `next_sites`, `est_diff_lines`, `deletion_test`, `friction` or
`adr_conflict` — followed by `:`, in any case and behind an optional list marker or `*`/`_`
emphasis. Only a line that reads exactly `<field>: <value>`, the field in lowercase, gives the
block a field, so a block written in another case or decorated is dropped for the field it
lacks. Fields may come in any order. Its fields `name`, `tier`, `category`, `files`
(comma-separated, each path kept once), `next_change`, `est_diff_lines` (decimal digits),
`deletion_test` and `friction` each appear exactly once, and each `next_sites` line reads
`<path>:<line> — <what>`, where a hyphen or an en dash also separates. `structural_key`,
`adr_conflict`, `pin` and unknown fields are ignored, and fewer than two `next_sites` lines are
accepted. A block is dropped, with the warning
`dropped explorer block "<name>": <reason>` (`block <n>` when its name is empty), when a field
is missing or repeated, a `next_sites` line does not read as above, a file is not listed,
`est_diff_lines` is not decimal digits, the block on its own fails §13's candidate rules, or
an earlier block kept the same name.

**Notices**, in this order:

- `File roles are unavailable: <reason>.` — the roles file is not given, cannot be read, is
  not valid JSON, or is not a JSON object.
- `No deepening candidates: <reason>.` — the explorer output is not given or cannot be read,
  or holds neither a block nor a `notes:` line (`the explorer output holds no candidate block
  and no notes: line`), or `--explorer-unavailable` gives the reason, trimmed and with one
  trailing `.` removed.
- `Explorer: <notes>` — the output holds no block and its `notes:` is neither empty nor `none`.
- `<n> explorer candidate dropped as malformed.` (`candidates` when `<n>` is above 1) — the
  output holds blocks and every one was dropped.

**What refuses.** Only the measurement file, the shape check and the size limit exit 1.
Nothing in the roles file or the explorer output does: it degrades to `null` fields, dropped
blocks, warnings and notices.

## §15 Diagram document

A diagram file holds one diagram document: a JSON object, UTF-8, at most 2 MiB (2,097,152
bytes), describing part of a system as boxes joined by arrows. Agents write it, and the viewer
writes it back when a human edits it. `cli.mjs diagram --check` (§1) checks one. The
`.diagram.json` extension is the convention; it is not checked. The format below is fixed;
which module under `ui/` or `server/` implements it is private.

**Top level.** Exactly the four keys `groups`, `boxes`, `arrows` and `walkthroughs`, each a
required array that may be empty.

**A `groups[]` entry.** Groups store no geometry: a group's frame is computed from its members
(Layout, below).

| Field | Value |
|---|---|
| `id` | An id (below), unique across `groups`. |
| `label` | A non-empty string. |

**A `boxes[]` entry.**

| Field | Value |
|---|---|
| `id` | An id, unique across `boxes`. |
| `label` | A non-empty string. |
| `kind` | `module`, `process`, `agent`, `actor`, `store`, `concept`, `queue` or `external`. |
| `files` | An array of diagram paths (below), none appearing twice; may be empty. |
| `group` | Optional. The `id` of a `groups` entry. |
| `x`, `y` | Optional, and given together or not at all. Safe integers; negative values are allowed. A box without them is placed by the layout. |

**An `arrows[]` entry.**

| Field | Value |
|---|---|
| `id` | An id, unique across `arrows`. |
| `from`, `to` | The `id` of a `boxes` entry each. They may name the same box, and two arrows may join the same pair. |
| `label` | A string; may be empty. |
| `why` | A string; may be empty. |
| `basis` | Optional. `derived`, `asserted` or `inferred`: how the arrow is known (below). |
| `evidence` | Optional. An array of 1 to 5 entries `{"file", "line"}`: `file` a diagram path, `line` an integer of 1 or more; no two entries have the same `file` and `line`. |
| `count` | Optional. An integer of 1 or more: how many places in the code show the arrow. |

**Basis and evidence.** A `derived` arrow was found in the code by a script; its `evidence`
cites places the script found, and its `count` may say how many there are. An `asserted` arrow
is stated by the agent, and its `evidence` cites the lines that show it. An `inferred` arrow is
believed by the agent and cites nothing. So `derived` and `asserted` require `evidence`,
`inferred` forbids it, `evidence` or `count` without `basis` is refused, and `count` is allowed
on a `derived` arrow only. An arrow without `basis` says nothing about how it is known.

**A `walkthroughs[]` entry.**

| Field | Value |
|---|---|
| `name` | A non-empty string, unique across `walkthroughs`. |
| `steps` | A non-empty array of `{"arrows", "text"}`: `arrows` an array, may be empty, of the `id`s of `arrows` entries; `text` a non-empty string. |

**Ids.** A string matching `^[A-Za-z0-9][A-Za-z0-9_.-]*$`. Group, box and arrow ids are each
unique within their own collection.

**Diagram paths.** Relative to the root of the run that shows the diagram — for a diagram
session, its root (§1) — with `/` separators:
a non-empty string with no `\`, not starting with `/` or with a drive letter and `:`, and with
no empty, `.` or `..` segment, so none ends in `/`. The form is checked as text, for a box's
`files` and for an evidence entry's `file`. Whether a box's file exists is not checked; whether
an evidence file exists is checked by `diagram --check` and `diagram --mermaid` alone (Evidence
on disk, below).

**Unknown keys** are refused at every level — the document, every entry and every step —
unlike the overview document's (§13). Numbers are never read from strings.

**Canonical form.** Every save writes the document in one text layout, so two versions of a
diagram differ line for line by the elements that changed. The top-level object is indented
two spaces, with its keys in the order `groups`, `boxes`, `arrows`, `walkthroughs`. Each group,
box and arrow is one line: the compact JSON of the entry, with its keys in the order of its
table above and an absent optional key left out, never written as `null`. Each walkthrough is
a block with `name` on its own line and one compact line per step. An arrow's optional keys
follow `why` in the order `basis`, `evidence`, `count`, and each evidence entry is written with
`file` before `line`, so an arrow stays one line. An empty array is written `[]` on its key's
line. Arrays keep their order and are never sorted, and the text ends with one newline:

```json
{
  "groups": [
    {"id":"server","label":"Server"}
  ],
  "boxes": [
    {"id":"cli","label":"cli.mjs","kind":"process","files":["server/cli.mjs"],"group":"server","x":60,"y":84},
    {"id":"skill","label":"annotate skill","kind":"agent","files":[]}
  ],
  "arrows": [
    {"id":"starts","from":"skill","to":"cli","label":"starts","why":"The skill runs the server as a background command."}
  ],
  "walkthroughs": [
    {
      "name": "Starting a review",
      "steps": [
        {"arrows":["starts"],"text":"The skill starts the server."}
      ]
    }
  ]
}
```

A document that is valid but not in canonical form is accepted; `diagram --check` reports
whether a file is canonical (§2) and never rewrites it. A save from the viewer (§8) always
writes canonical text, so such a file becomes canonical at its first save.

**Layout.** Boxes without a position are placed; when no box has one, every box is placed. A
positioned box never moves. Ranks run left to right and follow the arrows: an arrow that closes
a cycle is reversed for ranking, and an arrow from a box to itself is ignored. When no box is
positioned, the boxes of one group occupy one contiguous band in every rank, and the bands of
two groups never overlap. In a partly positioned diagram the boxes are placed in `boxes`
order, and a placed box keeps at least 24 clear of every box already standing — positioned,
or placed before it. A placed box whose group already has a standing member joins that group:
it goes beside the members' bounds — below them, else to their right, else above, else to
their left, stepping outward a row or a rank at a time until it is clear — on the first side
where the group's frame then meets no other group's frame it did not meet already, and below
when no side does. Any other placed box takes its computed position, stepping down a row at a
time until it is clear; it is the only placed box that takes its rank from the arrows. A box's
size is never stored: its height is 46 and its width `min(230, max(120, round(n × 7.4 + 34)))`, `n` the number of code points in
its label. A group's frame is the bounds of its members' boxes plus 20 on each side and 24 more
above, for the label; a group with no members has no frame. Positions are integers, and the
same document always gives the same layout. The spacing between ranks and rows is not part of
this contract.

The viewer draws the saved document laid out, and saves only the positions a human set. An
edit that places no box — a rename, a kind or group change, a new arrow, a relabel, a
deletion — leaves a box the file holds without `x` and `y` without them, so the save differs
from the file by the lines of the elements it changed, and the viewer then draws that box
where the layout of the saved document puts it. An edit that places a box — a move, an added
box, a re-layout — writes `x` and `y` into every box: the positions on screen become the
file's. The re-layout writes the layout that ignores stored positions — the one computed when
no box is positioned.

The viewer draws an `inferred` arrow dashed, in a pattern no box kind and no connect line
uses; an arrow with another basis or none is solid. An arrow's card shows its basis, its count
and each evidence entry as `<file>:<line>`, which opens the file at that line when the run
lists it. The viewer never sets or changes `basis`, `evidence` or `count`, and every edit keeps
them; a save checks their shape and reads no file for them (§8). Each kind has its own colours
in the light and the dark theme; `queue` and `external` boxes differ from the others by their
colours alone.

**Refusals.** The first violation refuses the file with exit 1 (§3). The reason begins
`diagram <file>:`, `<file>` the absolute path, and goes on with one of `not found`,
`not a regular file`, `<x.y> MB is above the 2 MB diagram limit`, `could not be read (<code>)`,
`not valid JSON (<detail>)`, or the violation itself, named by its location in the document —
`missing key <location>`, `<location> is not <what it must be>`,
`<location> has unknown key <key>`, `<location> duplicates <location>`,
`<location> names no <box|group|arrow> <id>`, or `<location>.x and <location>.y must be given
together`. The document is checked in this order, which fixes which violation is first: the
top level, then every group, every box, every arrow and every walkthrough in turn, each entry's
keys before its fields, then duplicates in each collection, then the references — every box's
`group`, every arrow's `from` and `to`, every step's `arrows`. An arrow's fields are checked in
the order `id`, `from`, `to`, `label`, `why`, `basis`, `evidence` — the array, then each entry's
keys, `file` and `line`, and whether it repeats an earlier entry — and `count`, then the rules
between the last three in this order: `evidence` or `count` with no `basis`
(`missing key <location>.basis`), `derived` or `asserted` with no `evidence`
(`missing key <location>.evidence`), `<location>.evidence is not allowed on an inferred arrow`,
and `<location>.count is not allowed unless basis is derived`.

**Evidence on disk.** Only `diagram --check` and `diagram --mermaid` read the files that
evidence cites: a session's start, a save and a reply's re-read check the shape alone, so a
document a save accepts can fail `--check` once the code moves. After the whole document
passes, either form resolves the root (§1) and, arrow by arrow and entry by entry, reads each cited file under the reading rules
of §10, each distinct path once, and stops at the first entry that fails, with exit 1 and,
after `diagram <file>: `, one of `<location>.file <path> is not found under <root>`,
`<location>.file <path> is refused (<reason>)` with the reading rule's reason,
`<location>.file <path> could not be read (<code>)`, or
`<location>.line <n> is past the end of <path> (<lines> lines)`, `<location>` the entry's, as
`arrows[0].evidence[1]`. A file's lines are its `\n` characters, plus one when it does not end
in one; an empty file has none, so every line is past its end.

## §16 Graph file

A graph file holds the import graph of the files under a root and scope, one edge per import
site, for an agent to read: it is the data a module map is drawn from. `cli.mjs graph` (§1)
writes it; `fold` and `fit` read it back (§19). It has no size limit. Its paths
are root-relative with `/` separators, as in the listing (§10).

**Nodes.** The nodes are every listed file of a scanned kind (§14, Imports) and every listed
file one of them imports, so a stylesheet a script imports is a node and a file of no kind that
nothing imports is not. `graph` lists by the rule of §10 with its own `--out` left out, so a
graph file is never a node of the run that writes it, and a later run takes one for a node only
when a scanned file imports it.

**The document**, keys in this order:

| Key | Value |
|---|---|
| `version` | `1`. |
| `root` | The absolute root. |
| `scope` | The scope as root-relative paths, `["."]` when none was given. |
| `prefix` | The root's path inside its repository, as in the measurement document (§14): `""` at the top level, `null` outside git. |
| `collapsed` | Present only when `--depth` is given: the collapsed graph (below). |
| `files` | One `{"path", "lines", "churn"}` per node, sorted by path in code-unit order. `lines` is the line count of §14, `null` for a file the reading rules of §10 refuse, which then has no edges; `churn` is the churn of §14, `null` for every file outside git. |
| `edges` | One `{"from", "to", "line", "specifier"}` per import site that resolves to a node: the importing file, the imported file, the line of the site, and the specifier exactly as written. Sorted by `from` in code-unit order, then by `line`, then by position in the file. A file imported twice gives two edges; a file importing itself gives none. |
| `outside` | One `{"from", "line", "specifier"}` per import site that resolves to no listed file (§14), in the same order. |

**The line of a site** is the line, counted from 1, of the `import`, `export` or `require`
keyword that begins it, so an import spanning lines takes the line of its keyword. The scan
keeps the line breaks of what it removes (§14), so the line is the file's own; in a `.svelte`
or `.astro` file it is the line in the whole file, not in its script part.

**Modules.** With `--depth <n>`, each node that is not a test file belongs to one module: the
first `n` segments of its folder path, joined by `/`. A file whose folder has fewer than `n`
segments belongs to the module named after its whole folder, and a file directly in the root
to the module `.`. At depth 2, `src/lib/x/y.ts` is in `src/lib`, `src/a.ts` in `src` and
`a.ts` in `.`.

**Test files.** A node is a test file when a folder on its path is named `__tests__`,
`__mocks__`, `test`, `tests` or `e2e`, or its file name contains `.test.` or `.spec.`. Test files
stay in `files` and `edges`. The collapsed graph leaves them out, with every edge that has one
at either end and every outside site in one, and counts them in `left_out`.

**The collapsed graph**, keys in this order:

| Key | Value |
|---|---|
| `depth` | The `--depth` given. |
| `modules` | One `{"id", "files", "lines", "churn", "fan_in", "fan_out"}` per module, sorted by `id` in code-unit order: the number of its files, the sum of their non-`null` line counts, the sum of their churn (`null` outside git), and the number of distinct modules with an edge into it and out of it. |
| `edges` | One `{"from", "to", "count", "evidence"}` per ordered pair of distinct modules joined by at least one file-level edge, sorted by `from` and then `to` in code-unit order. An edge between two files of one module is not a module edge. `count` is the number of file-level edges between the pair; `evidence` holds the distinct sites among them as `{"file", "line"}`, `file` the importing file, sorted by `file` in code-unit order and then by `line`, the first five kept. |
| `cycles` | The strongly connected components of the module edges that hold two or more modules, each a list of module ids sorted in code-unit order, the list sorted by its first id. |
| `left_out` | `{"test_files", "outside"}`: the number of test files among the nodes, and the number of outside sites in files that are not test files. |

`count` may exceed the length of `evidence`. A module edge's `evidence` has the shape of an
arrow's `evidence` in a diagram document (§15) — 1 to 5 `{"file", "line"}` entries, no two
equal — and its paths are relative to the graph's `root`, so a diagram that copies it is checked
with `diagram --check` under that root (`--root`, §4).

**Layout.** One JSON object, UTF-8, ending in one newline. Each scalar key is on its own line,
indented two spaces, with `scope` compact on its key's line. Each list is written
`"<key>": [`, then one compact JSON entry per line, then `]`; an empty list is `[]` on its
key's line. `collapsed` spans its own lines, its keys one level further in and `left_out`
compact on its key's line. Every entry keeps the key order of the tables above:

```json
{
  "version": 1,
  "root": "/work/app",
  "scope": ["."],
  "prefix": "",
  "collapsed": {
    "depth": 1,
    "modules": [
      {"id":".","files":1,"lines":3,"churn":2,"fan_in":0,"fan_out":1},
      {"id":"src","files":1,"lines":12,"churn":5,"fan_in":1,"fan_out":0}
    ],
    "edges": [
      {"from":".","to":"src","count":1,"evidence":[{"file":"main.ts","line":1}]}
    ],
    "cycles": [],
    "left_out": {"test_files":0,"outside":1}
  },
  "files": [
    {"path":"main.ts","lines":3,"churn":2},
    {"path":"src/app.ts","lines":12,"churn":5}
  ],
  "edges": [
    {"from":"main.ts","to":"src/app.ts","line":1,"specifier":"./src/app"}
  ],
  "outside": [
    {"from":"src/app.ts","line":2,"specifier":"react"}
  ]
}
```

## §17 Mermaid projection

The Mermaid projection of a diagram document is Mermaid text compiled from it, for a pull
request, a ticket or any Markdown reader that renders Mermaid. It is a projection: the diagram
document (§15) stays the source, nothing reads the projection back, and the text is never
edited by hand — a changed diagram is compiled again. `diagram --mermaid` (§1) compiles a
document that passed `diagram --check`'s checks and writes the projection to `--out`. It uses
two Mermaid diagram types, `flowchart` and `sequenceDiagram`, and adds no Mermaid library: the
reader's tool renders the text. The same document always compiles to the same text, whatever
the layout of the file it was read from. A comparison of two documents compiles by these rules
plus the ones in §18.

**The file** is a Markdown fragment, UTF-8, with `\n` line ends and one trailing newline. It
holds, joined by one blank line: a fenced block opened by a line of three backticks and
`mermaid` and closed by a line of three backticks, holding the flowchart; then, for each
walkthrough in document order, the line `Scenario: <name>` and a fenced `mermaid` block holding
its sequence.

**Ids.** Mermaid ids are minted by document order and never taken from the document, since a
document id may be a Mermaid keyword or hold characters Mermaid reads as syntax: the n-th box
is `b<n>` and the n-th group `g<n>`, counting from 1. Every group counts, with members or
without, so an empty group shifts no id.

**The flowchart.** The first line is `flowchart TB`. Statements are indented two spaces, four
inside a subgraph. The boxes with no group come first, in document order; then each group
holding at least one box, in document order, as `subgraph g<n>["<label>"]`, its member boxes in
document order, and `end`. A group with no member emits nothing. Each box is one node, its
shape set by its kind, `<label>` its escaped label:

| Kind | Node |
|---|---|
| `module` | `b<n>["<label>"]` |
| `process` | `b<n>("<label>")` |
| `agent` | `b<n>{{"<label>"}}` |
| `actor` | `b<n>(("<label>"))` |
| `store` | `b<n>[("<label>")]` |
| `concept` | `b<n>(["<label>"])` |
| `queue` | `b<n>[["<label>"]]` |
| `external` | `b<n>>"<label>"]` |

The arrows follow every node, in document order, one edge each: `b<i> --> b<j>`, or
`b<i> -->|"<label>"| b<j>` when the arrow's label is not empty. An `inferred` arrow is drawn
dashed, `b<i> -.-> b<j>` or `b<i> -.->|"<label>"| b<j>`; an arrow with another basis or none is
solid. A self-loop and parallel arrows are edges like any other.

**The sequence.** The first line is `sequenceDiagram`, and statements are indented two spaces.
The participants are the boxes a walkthrough's arrows touch, in order of first appearance —
step by step, arrow by arrow, an arrow's `from` before its `to` — each declared
`participant b<n> as <label>`, or `actor b<n> as <label>` for an `actor` box. Then each step in
order: one message per arrow in the step's order, `b<i>->>b<j>: <label>`, or
`b<i>-->>b<j>: <label>` for an `inferred` arrow; then the step's text as a note,
`Note over b<i>,b<j>: <text>`, with `b<i>` and `b<j>` the first and the last declared
participant the step's arrows touch, or `Note over b<i>: <text>` when they touch one box. A step
with no arrow puts its note over the walkthrough's first and last participant, or over its one
participant. A walkthrough none of whose steps names an arrow touches no box: its one
participant is `participant w as <name>`, the walkthrough's name escaped as a sequence text, and
each step's note is `Note over w: <text>`.

**Escaping.** Every label, message and note goes through one table, character by character,
so a character an entity produces is never escaped again:

| Character | Written as |
|---|---|
| `#` | `#35;` |
| `"` | `#quot;` |
| `;` | `#59;` |
| `%` | `#37;` |
| `&` | `#amp;` |
| `<` | `#lt;` |
| `>` | `#gt;` |
| `` ` `` | `#96;` |
| `\|` | `#124;` |
| `[` `]` | `#91;` `#93;` |
| `{` `}` | `#123;` `#125;` |
| `(` `)` | `#40;` `#41;` |
| `:` | `#58;` |
| a line break — `\r\n`, `\n` or `\r` | `<br/>` |
| any other character from U+0000 to U+001F, and U+007F | one space |

Every other character, astral ones included, is written as it is. In a sequence, after the
table, each whole word `end` in any letter case has its first letter written as its entity —
`#101;nd`, `#69;nd`, `#69;ND` — so the word renders unchanged and is never read as the keyword;
a word that only contains it, such as `ending`, is left as it is. A sequence text that is empty
or only spaces after escaping, such as an arrow with an empty label, is written `#160;`. A
flowchart edge with an empty label carries no label. Because no backtick survives the table, a
compiled text cannot close its own fence, and because `<` and `>` become entities, a label
cannot inject markup into a rendered label.

**The `Scenario:` line** is Markdown, not Mermaid. In the walkthrough's name a line break or
any other character from U+0000 to U+001F, and U+007F, becomes one space; `&`, `<` and `>`
become `&amp;`, `&lt;` and `&gt;`; and each of `` \ ` * _ [ ] # | ~ `` gets a backslash before
it.

**Not compiled.** A box's `files`, `x` and `y`, and an arrow's `why`, `evidence` and `count`,
are not part of the projection; an arrow's `basis` shows only as a dashed `inferred` edge or
message.

A schematic file for a document with one group of two boxes, one ungrouped box, two arrows and
one walkthrough:

````markdown
```mermaid
flowchart TB
  b3("<label>")
  subgraph g1["<label>"]
    b1["<label>"]
    b2[("<label>")]
  end
  b3 -->|"<label>"| b1
  b1 -.-> b2
```

Scenario: <name>

```mermaid
sequenceDiagram
  participant b3 as <label>
  participant b1 as <label>
  participant b2 as <label>
  b3->>b1: <label>
  b1-->>b2: #160;
  Note over b3,b2: <text>
```
````

## §18 Comparison

A comparison reads a proposed diagram document against the current one. Both are ordinary
diagram documents (§15) that share box and arrow ids; nothing in the format marks either as
proposed or current — the invocation does: `<file>` is the proposed document and `--against`
the current one (§1). A comparison is read-only, exists only in memory, and is never saved,
checked or served as a diagram document. It is shown by a comparison session and compiled by
`diagram --mermaid --against`.

**The operations** between the two documents are §6's, computed with the current document as
the starting file and the proposed one as the end: `remove-box`, `add-box`, `rename-box`,
`change-kind`, `move-box`, `remove-arrow`, `add-arrow` and `relabel-arrow`, in §6's order. No
operation is added for a comparison, so `annotate`'s rounds are unchanged.

**States.** Each box and arrow of the union below has one state, read from the operations
alone: `added` when an add operation names its id, `removed` when a remove operation does,
`changed` when an edit operation does — a renamed box, a changed kind, a box moved to another
group or out of one, a relabelled arrow — and `same` otherwise. A difference in `files`, `why`,
`basis`, `evidence`, `count`, position, a group's label or the walkthroughs lists no operation,
so it never changes a state. Two documents with no operation between them compare as no
changes.

**The union.** Boxes, arrows and groups are each one list: the current document's entries
first, in its order — each in its proposed version where the proposed document holds the id —
then the entries only the proposed document holds, in its order. A removed box and its arrows
exist only in the current document, an added one only in the proposed. An arrow whose ends
changed is two entries, as §6 lists it as a removal and an addition: its current copy,
`removed`, keyed `<id>~was` at the current document's place, and its proposed copy, `added`,
keyed `<id>` among the proposed-only entries; no document id holds `~` (§15). Every other entry
is keyed by its id. A group carries no state; where both documents hold it, its proposed label
is used.

**Positions.** A box takes the proposed document's `x` and `y` when it gives them, else the
current document's, else none. A `removed` box whose rectangle then overlaps a positioned box of
the proposed document gives its position up, so a box the proposal puts where a removed one stood
never hides it. The union is laid out once by §15's layout, which places every box left without a
position clear of the positioned ones, so a box keeps its place in every mode.

**Modes.** A comparison is drawn in one of three modes, each on the union's positions:

| Mode | Draws |
|---|---|
| `as-is` | The current document's boxes, arrows and groups, unmarked, with their current labels, kinds and groups: every entry but the `added` ones, each in its current version. |
| `changes` | The whole union with the marks below; each entry in its proposed version, a `removed` one in its current version; every group of either document. |
| `to-be` | The proposed document's boxes, arrows and groups, unmarked: every entry but the `removed` ones, each in its proposed version. |

An entry outside a mode is not drawn, and a group frame is computed in each mode from the boxes
it draws, so a frame may change size between modes while no box moves. A box moved to another
group stands at its place in the union in every mode, so in the `as-is` mode its current group's
frame stretches to hold it and can overlap the frame of the group it moves to. A box is sized from
the label the mode draws, so a renamed box keeps its top-left corner and changes width between
the `as-is` mode and the others. The viewer opens on `changes`; switching mode moves no box and
keeps the pan and zoom. A box's card lists the `files` of the version the mode draws, so a box
in either document opens its code (§10).

**Marks**, in the `changes` mode only: an added box or arrow takes the addition colour and a `+`
glyph, a removed one the deletion colour, a `−` glyph and reduced opacity, and a changed one an
amber colour and a `~` glyph — on a box a second outline drawn outside its own and a badge, on an
arrow its line, its head and a glyph before its label. Fills, kind colours and a box's own
outline, the dashed `inferred` arrow, the walkthrough highlight and dim and the selection outline
are unchanged, and the selection outline wins over a mark. A legend shows the three glyph and
colour pairs. A changed element's card lists each of its operations as `was → now`; an added or
removed one's card says so.

**Read-only.** A comparison offers no edit control, no save, no notes and no walkthrough: the
viewer draws no caption, and the keys that step a walkthrough or edit do nothing. Comparing more
than two documents, or walkthroughs, is not part of it.

**States of the view.** Two documents that compare as no changes show `No changes` in place of
the legend, with the three mode buttons disabled. A union with no box shows the diagram tab's
empty notice with the disabled mode buttons above it. A load failure shows the load notice.

**The projection.** `diagram --mermaid --against` compiles the `changes` mode's document — the
union, with ids minted in union order — by §17's flowchart rules, as one fenced `mermaid`
block, then appends after the edges, inside the block:

- for each of `added`, `removed` and `changed`, in that order, that at least one box has, the
  line `classDef <state> <style>` and then `class <ids> <state>`, `<ids>` those boxes' Mermaid
  ids comma-separated in union order;
- then for each state in that order that at least one arrow has, the line
  `linkStyle <indexes> <style>`, `<indexes>` those arrows' zero-based positions in the union
  comma-separated in ascending order — the flowchart writes its edges in union order, so an
  arrow's position is its edge's index.

The styles:

| State | `<style>` |
|---|---|
| `added` | `stroke:#2e7d32,stroke-width:3px` |
| `removed` | `stroke:#c62828,stroke-width:3px,stroke-opacity:0.5` |
| `changed` | `stroke:#b26a00,stroke-width:3px` |

No style sets a dash pattern, so an `inferred` arrow keeps §17's dashed link whatever its state.
These statements are indented two spaces. After the block come one blank line and one closing
line: `Added: green. Removed: red, faded. Changed: amber.` when the documents have at least one
operation between them, else `No changes.` The file holds no `sequenceDiagram`, uses `\n` line
ends and ends with one trailing newline. The same two documents always compile to the same
text.

A schematic file for a comparison with an added box, a removed box and an arrow of each of
those two states:

````markdown
```mermaid
flowchart TB
  b1["<label>"]
  b2["<label>"]
  b3["<label>"]
  b1 --> b2
  b1 --> b3
  classDef added stroke:#2e7d32,stroke-width:3px
  class b3 added
  classDef removed stroke:#c62828,stroke-width:3px,stroke-opacity:0.5
  class b2 removed
  linkStyle 1 stroke:#2e7d32,stroke-width:3px
  linkStyle 0 stroke:#c62828,stroke-width:3px,stroke-opacity:0.5
```

Added: green. Removed: red, faded. Changed: amber.
````

## §19 Fold, facts and Fit count

`fold`, `facts` and `fit` are the architecture skill's computations. Each takes the model's
choices as a JSON file or a diagram and does the counting and drawing the model is never left to
do by hand. A problem in what the model wrote is one line of the error (exit 1, §3), so every
problem is reported in one run.

### The fold

**Fold file.** `fold`'s `--fold` file is one JSON object; a missing list is empty and other keys
are ignored:

| Key | Value |
|---|---|
| `groups` | The map's groups, each `{"id", "label"}` as in §15. |
| `boxes` | One object per box, in the order the map lists them: `id`, `label`, `kind` and an optional `group` as in §15; `modules`, the graph module ids (§16) it stands for; and `files`, root-relative files the graph does not hold, for code of a kind the graph does not scan. |
| `arrows` | The text of an arrow: `{"from", "to", "label", "why"}`, `from` and `to` box ids. |

**Problems**, in this order: a list that is not an array, or an entry of one that is not an
object; a box id given twice; a module a box names that the graph does not hold; a module in two
boxes; a graph module in no box; more than twenty boxes; in a box's `files`, an entry that is
not a string, a file the graph holds — its module stands for it — or a file listed twice; an
arrow text naming a box that does not exist, two boxes the graph does not join, or a pair given
twice; and two pairs whose arrows would take one id.

**The map.** With no problem, `fold` builds the map:

- one box per fold box, in order, its `files` the graph's files that are not test files (§16,
  Test files) and belong to a module the box names (§16, Modules), in the graph's order, followed
  by the box's own `files`;
- one `derived` arrow per ordered pair of distinct boxes that a module edge joins: id
  `<from>-to-<to>`, the fold file's `label` and `why` for the pair, or the label `imports` and
  an empty `why` when it gives none; `evidence` the distinct sites of the pair's module edges,
  sorted by `file` in code-unit order and then by `line`, the first five kept; `count` the sum of
  their counts. The arrows follow the box order of `from`, then of `to`;
- `walkthroughs` empty.

The map must pass the shape check of §15, or the one problem is `the module map it builds:
<violation>`. Its canonical text (§15) above 2 MiB is the problem `too large: the map would be
<x.y> MB, above the 2 MB diagram limit; its boxes list <n> files`: folding moves files between
boxes but never lowers their total. Otherwise the canonical text is written to `--out`.

**Cycles.** The fold document's `cycles` are the strongly connected components of the map's
arrows that hold two or more boxes, by the rule of §16's `cycles` over box ids, each given as its
members' labels in id order. A cycle's `unnamed` lists each arrow between two of its members
whose `why` does not contain every member's label, compared without case.

### The facts table

`facts` lists and measures the files under `--root` and the scope as `measure` does (§10, §14),
with `--out` and `--diagram` left out of the listing, and writes the diagram's facts table to
`--out`: the line `Numbers are pointers, not verdicts.`, an empty line, and one Markdown table
with one row per box, in order, ending in a newline:

| Column | Value |
|---|---|
| Module | The box's label. |
| Files | The number of files the box lists. |
| Lines | The sum of the line counts of its files the measurement lists, a `null` count adding nothing. |
| Churn | The sum of their churn; `-` when none of them has a number. |
| Fan-in, Fan-out | The number of distinct other boxes with an arrow into the box, and out of it, of any basis. |
| Cycle | The labels of the cycle the box is in, by the rule of the fold's cycles over every arrow, joined by `, `; `-` outside a cycle. |

A `|` in a cell is written `\|`.

### The Fit count

**Sites file.** `fit`'s `--sites` file is one JSON object; a missing list is empty and other
keys are ignored:

| Key | Value |
|---|---|
| `sites` | `{"path", "line", "what", "unit"}`: an existing file, a line from 1 that it holds, what the edit there does, and, for a file the graph does not hold, the unit the model read it into. |
| `new_files` | `{"path", "what", "unit"}`: a file that does not exist yet, what it holds, and its unit when it is of a kind the graph does not scan. |
| `new_dependencies` | `{"from", "to"}`: the two modules an import the feature adds would join. |

A path is relative to the graph's `root`, with `/` separators and no leading `/` and no empty,
`.` or `..` segment. A `unit` is trimmed; a blank one is none. A path is outside the scope when
the graph's `scope` is other than `["."]` and the path is in none of its entries.

**Units and candidates.** A unit is a unit the model read, named by a site or new file that is
not a test file and not outside the scope. A new module candidate is the module (§16, at the
graph's depth) of a new file with no unit, not a test file and not outside the scope, that the
graph does not hold. A unit is anchored when a site names it, or a new file in a folder that
exists, or at the root, names it.

**Problems**, in this order: a list that is not an array; a site without a usable path, a
whole `line` of 1 or more and a non-empty `what`; a site in a closed file, by the closed-file
rule of `references/extraction.md` §3 judged on the last segment; a site whose file does not
exist (`no file <path>`), that the reading rules of §10 refuse (`cannot read <path>: <reason>`)
or that has fewer lines than `line`; a site in a file the graph does not hold, not a test file
and not outside the scope, with no `unit`; a new file without a usable path and a non-empty
`what`, or one that exists; a `unit` equal to a graph module id or a new module candidate; and a
new dependency without a string `from` and `to`, with an end that is none of a graph module, a
new module candidate, a unit or a usable path outside the scope, or with both ends one module.

**Placement.** Each site and then each new file is placed by the first row that applies:

| `where` | When | Module touched |
|---|---|---|
| `test file` | The path is a test file (§16). | none |
| `module <id> (outside the scope)` | The path is outside the scope; `<id>` its module. | `<id> (outside the scope)` |
| `new module candidate <unit> (read by the model)` | A new file whose unit is not anchored. | `<unit> (new)` |
| `unit <unit> (read by the model)` | Any other entry with a unit. | `<unit> (read by the model)` |
| `new module candidate <id>` | A new file whose module `<id>` the graph does not hold. | `<id> (new)` |
| `module <id>` | Otherwise; `<id>` its module. | `<id>`, a graph module |

**Dependencies.** Each new dependency gets the first result that applies:

- `not checked (<end> is read by the model, and the graph holds none of its imports)`, or
  `… is outside the scope, …`, when an end is a unit or outside the scope — the end named is the
  first such;
- `exists already` when the collapsed graph has the edge;
- `inside the existing cycle <ids>` when both ends are in one of the collapsed graph's `cycles`,
  its ids joined by `, `;
- `closes the cycle <from> -> <path>` when a breadth-first search from `to` reaches `from` over
  the collapsed graph's edges and every new dependency not `not checked`, `<path>` the shortest
  path found from `to` to `from`, ids joined by ` -> `; otherwise `no cycle`.

**Tests.** For each graph module a placement touches, the number of distinct test files with a
file-level edge (§16) into a file of that module that is not a test file.

## §20 Open questions

What this contract leaves undecided, each as a question.

- **Folder anchors and the scope.** Should a `folder` anchor also be bounded by the scope
  roots, so that an ancestor of the scope — `src` for the scope `src/features/orders` — is
  refused rather than passing because a listed file lies beneath it?
- **A resume under another root.** When `--out` names an existing file whose `root` differs
  from `--root`, should the run refuse, warn, or re-resolve the stored scope under the new
  root?
- **Silently dropped notes.** A new `folder`, `file`, `range` or `scope` note that fails §7's
  checks, and a `candidate` note that names an overview candidate but fails another check, is
  left out of the list while the viewer receives `{"ok": true}` and keeps showing the note.
  Should the server refuse the write or report the drop?
- **Duplicate note ids.** Two notes may share an id, and a later write then revises both
  from one stored note (§7). Should the server refuse a write or a resumed file that repeats
  an id, or give the repeat a fresh one?
- **Loose `--port` parsing.** `Number()` turns an empty `--port` into `0`, so the run binds a
  random port instead of exiting 2, and accepts exponent and hexadecimal forms (§4). Should
  `--port` accept decimal digits only?
- **Exits without a document.** An unhandled exception — a non-string entry in a resumed
  file's `scope`, or a platform opener command that is not installed (§4) — exits 1 with a
  stack trace on stderr and nothing on stdout, and a signal before the port is bound exits
  without the `interrupted` document. Should every exit print a document?
- **Symbolic links in a scope path.** The scope check compares path text and resolves no
  symbolic link, so outside git a walk of a scope path whose leading part is a linked
  directory lists files that lie outside the root (§10). Should the scope check and the
  listing be bounded by the root's real path, as reading is?
- **Deleting a resumed file.** A resumed run whose file records no sent round, cancelled with
  no notes and a blank `overall`, deletes the file it resumed. Is that intended for a file that
  existed before the run?
- **The revision on resume.** A resume replaces the stored `revision` with the current one, so
  the file no longer says which revision its notes were written against, and drift detection
  rests on `excerpt` alone — which only `range` notes carry. Should the file keep that
  revision?
- **Usage text and code headers.** `cli.mjs`'s usage line and header comment show `--root` as
  required, the token as `<hex>` and the paths as absolute. Should they match §4, and should
  the header comments point at this file instead of restating it?
- **Retried replies.** A reply post whose 200 was lost and is sent again appends its replies a
  second time (§8). Should a reply carry a client key the server de-duplicates on?
- **Re-listing between reply posts.** The listing is recomputed only after a reply post (§10),
  so a file the human creates between rounds is listed only once the agent next replies, and a
  run whose agent never replies keeps its start-time listing. Should a Send recompute it too?
- **No renderer checks the projection.** The self-test proves §17's rules against hand-written
  text, not that a Mermaid renderer accepts it. Three constructs Mermaid's syntax pages do not
  show are accepted by its normative grammars on the `develop` branch of `mermaid-js/mermaid`: a
  subgraph id with a quoted label (`subgraph g1["…"]`), by the `Subgraph` rule's
  `[ SQS text SQE ]` with `text` a `STR`, in `packages/diagram-flowchart/grammar/flowchart.ebnf`;
  and an entity standing for one letter of a word (`#101;nd`) and `#160;` as a blank message, by
  `TXT` and `restOfLine` taking `#\w+;` as opaque text, in
  `packages/diagram-sequence/grammar/sequence.ebnf`. Should a render pass check the compiled text
  against a renderer, and should the compiler change if one fails?
- **No renderer checks a comparison's projection.** The `classDef`, `class` and `linkStyle`
  statements of §18 are written to Mermaid's flowchart syntax and checked by the self-test
  against hand-written text only, and an arrow's style is addressed by its edge index, since a
  flowchart class applies to nodes. Should a render pass check them too?
