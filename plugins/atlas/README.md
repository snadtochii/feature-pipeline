# atlas

Notes on code the agent wrote. A viewer in the browser — file tree, line numbers,
light syntax colouring from a vendored highlight.js, nothing else; the code itself is never
edited there — where you pin remarks to a line range, a file, a folder or the
whole scope, to a deepening candidate in an overview of the area, or to a box or arrow of a
diagram of the area that you can edit, then press Send. Each
Send hands that round to the `annotate` skill, which plans, does the structural work or hands
the rest to the feature pipeline, and replies beside every note; you read the replies next to the code and send the next round. Finish ends the
review. Every note and reply lives in a JSON file in the repository.

It is for the kind of feedback that is awkward to type into a chat: *these twenty components
belong in a tree, not one folder* · *types and helpers out of this file* · *why is this here?*
— said while looking at the code, with the reference attached.

A second skill, `architecture`, maps a codebase's modules, their dependencies and main flows as
checked diagrams, every arrow tied to the code, and opens the map in the same viewer
([Architecture](#architecture)). Given a feature, it says instead whether that structure fits
it, and proposes the smallest change that makes it fit, shown against the current map
([Fit](#fit)). Given a description of an application that is not built yet, it proposes a
module structure for it, drawn as the same views with every arrow marked as a belief
([New](#new)).

Claude Code only (each skill runs the server as a background Bash command). The server uses
Node 22+ built-ins only; the viewer ships one vendored library, highlight.js (see
[Vendored highlight.js](#vendored-highlightjs)) — no install, no network, no build step.

## Install

```bash
/plugin install atlas@<github-user>-feature
/reload-plugins
```

## Use

```
/atlas:annotate src/features/orders            # one folder
/atlas:annotate src/a.ts src/b.ts              # named files
/atlas:annotate                                # whole repository (small repos)
/atlas:annotate --overview src/features/orders # with an overview: measurements, file roles, candidates
/atlas:annotate --diagram docs/diagrams/inbox.diagram.json                       # open a diagram
/atlas:annotate --diagram "how the inbox flows" apps/web/src/features/inbox      # the agent draws one
/atlas:annotate --resume claudedocs/atlas/2026-10-11T14-05-33.json   # same root and scope as before
/atlas:architecture                            # module map of the whole repository
/atlas:architecture src                        # module map of one folder
/atlas:architecture src --feature "export the report as a spreadsheet"   # does the structure fit this feature?
/atlas:architecture --feature docs/specs/export.md                       # the same, from a spec or ticket file
/atlas:architecture app --new "a small web shop for one bakery"          # propose a structure for an app not built yet
```

The viewer opens at the URL the server prints, `http://127.0.0.1:<port>/#<token>` — a free
port unless `--port` is given. The server answers on `127.0.0.1` only: open the URL as
printed, since `localhost:<port>` is refused with 421, and keep its `#fragment`, the per-run
token. Click a line number to annotate it, shift-click
to extend the range; the `+` on a tree row annotates that file or folder; *+ general note* is
for the scope as a whole; *Overall direction* is the framing the agent reads first. Each note
is a `change` or a `question`. Notes save as you go to `claudedocs/atlas/<timestamp>.json`,
or back into the file a `--resume` names. Send hands the round's notes to the agent: they
lock, the viewer shows that the agent is working, and its replies appear under each note
while the tree and the open file refresh. The reply action on a sent note starts a follow-up
on the same lines, for the next round. Finish in the viewer, or telling the agent in the
session that you are done, ends the review; Cancel ends it without sending the unsent notes.
`--resume` reopens a file with its rounds and replies and continues with the next round.

For each round, the skill ([skills/annotate/SKILL.md](skills/annotate/SKILL.md)) presents one
table — note, action, kind (`answer` / `structural` / `behavioural` / `candidate` / `redraw` /
`change`), risk — and asks once. A note whose code differs from the excerpt you saw is quoted both ways and held
until you name it. Structural actions run in the session behind the project's own checks, run
before and after, with test edits limited to moved imports and the test list unchanged.
Behavioural ones go to `/feature:discover` with the anchors attached. When the review ends, the
skill summarizes every round's actions, the tickets it created and the deepen runs it offered.

### Overview

With `--overview`, the skill analyzes the scope before the viewer opens. The server's `measure`
counts each file's lines, its commits over the last six months, its indentation and its
imports, read from script files and from the script parts of `.svelte` and `.astro` files; the read-only `atlas:file-roles` agent labels each file's kind, role, exports and the
other kinds of code it mixes in; and `deepen:explorer` proposes deepening candidates — clusters
of files that a deeper module would make cheaper to change next. The two agents run at the same
time. The server's `assemble` combines the three into
`claudedocs/atlas/<timestamp>.overview.json`, beside the notes file, and the viewer gains an
Overview tab: the files with their measurements and roles, and a card per candidate that takes
a note like a file does. Generation finishes before the viewer opens and takes minutes.
`--resume` reopens the overview beside the notes file, and a run that leaves no notes file
removes its overview too.

A candidate note is answered, never implemented in the session. One you accept leaves by the
route you pick at the round's question: a `/feature:discover` ticket carrying the candidate's
files and next change, or a `/deepen:run --pin <hint>` command printed for you to run from
deepen's loop clone.

### Diagram

With `--diagram`, the viewer gains a Diagram tab: groups, boxes with one of eight kinds and the
files they stand for, and arrows with a label and a reason, in the format
[CONTRACT.md](CONTRACT.md) §15 specifies. An arrow may also state its basis — `derived` by a
script, `asserted` by the agent, or only `inferred` — and cite the lines of code that show it;
an `inferred` arrow is drawn dashed, and the arrow's card lists its evidence. `--diagram <file>` opens an existing diagram file. `--diagram "<topic>" <path> ...`
has the agent read the code in scope and draw the diagram before the viewer opens — no
coordinates, the layout places every box — checking it with `cli.mjs diagram --check` until
it passes.

In the tab you edit the diagram — rename a box, change its kind, move it between groups,
relabel an arrow, add or delete boxes and arrows — and each edit saves to the diagram file as you make it. N leaves a note on
the selected box or arrow. A Send hands over the notes and the round's structural changes
together, and the diagram is read-only from the Send until the agent's reply. For each change
the agent keeps it, reverts it when it contradicts the code, or redraws the file; a `change`
note on a box or arrow is a correction it makes by redrawing. Its reply answers the notes and
names what it kept, reverted and redrew.

A drawn diagram is a throwaway, `claudedocs/atlas/<timestamp>.diagram.json`, beside the notes
file, and a run that leaves no notes file removes it. When the review ends the skill offers to
keep a copy under `docs/diagrams/<name>.diagram.json`, or at a path you name; it never commits
it. `--resume` reopens the diagram the notes file records.

A proposed diagram — a second diagram file sharing box and arrow ids with the current one —
opens in the Diagram tab against the current one with `cli.mjs diagram <proposed> --against
<current>` (see [Standalone](#standalone)): read-only, laid out once, in three modes — as-is,
changes and to-be — with the added, removed and changed boxes and arrows marked in the changes
mode.

### Architecture

`/atlas:architecture [path ...]` shows the current module structure of the scope, or of the
whole repository when no path is given. Only you start it. It reads the project's intent
documents first — decision records, design documents, the README's structure section,
`CLAUDE.md` and `AGENTS.md` — and reports where the code differs from them as findings.

On JavaScript and TypeScript the skill's program computes the import graph at the folder depth
that gives twenty modules or fewer. The agent names each module with one sentence of
responsibility and what it hides, and the program builds the module map from the graph: every
import arrow is `derived`, with its count and up to five import sites, and the agent never copies a
site by hand. What imports
cannot show — a call through a registry, an event, a spawned command — is added as an
`asserted` arrow citing the lines that show it, or as an `inferred` one, drawn dashed. On a
project with no JavaScript or TypeScript the agent reads the code itself, every arrow is
`asserted` or `inferred`, and the result says the agent read the structure.

The views, in order: context, drawn only when there is more than one user or external system;
the module map, twenty boxes at most — past that, modules are folded and the result says
which; a facts table of files, lines, churn, fan-in, fan-out and cycles, pointers rather than
verdicts, written by the program; two to four scenarios as walkthroughs over the map; crosscutting concepts; and the
decisions found, each with its source or marked "reason unknown". Every diagram passes the check of
`cli.mjs diagram --check`, evidence included, before it is shown, and the result ends with a
"could not establish" list. After the draft the skill asks at most three questions, each with
a recommended answer and what the answer changes; with no answer it goes on with marked
assumptions.

The terminal gets a text summary — the modules, the main arrows, the cycles — with no drawing
in characters. The viewer opens on the module map, and the skill prints
`/atlas:annotate --diagram <file>` for a round of notes on it. The write-up ends with the shown
views compiled to Mermaid as `cli.mjs diagram --mermaid` does — a flowchart of each diagram and a
sequence per scenario — which renders in a pull request or any Markdown reader; the agent never
writes Mermaid itself. The working files are under `claudedocs/atlas/<timestamp>/`: the run's root
and scope, the graph file, the fold file, the diagram documents, each view's compiled `<view>.mermaid.md` and an
`architecture.md` write-up. At the end the skill offers to keep copies — each diagram as
`docs/diagrams/<name>-<view>-<date>-<revision>.diagram.json`, the write-up as
`docs/design/<name>-<date>-<revision>.md` — writes none unless asked, and never commits them.

The skill is [skills/architecture/SKILL.md](skills/architecture/SKILL.md), its steps are in the
`references/` folder beside it, one file per job and per shared step, and its program is
[skills/architecture/scripts/maps.mjs](skills/architecture/scripts/maps.mjs). A run reads only the
files its job needs. The rules it applies are eight references under this plugin's `references/`,
written for any skill of this plugin that draws or assesses structure: [extraction](references/extraction.md),
[evidence](references/evidence.md), [views](references/views.md),
[sizing](references/sizing.md), [justification](references/justification.md),
[questions](references/questions.md), [wording](references/wording.md) and
[vocabulary](references/vocabulary.md).

#### Fit

`/atlas:architecture [path ...] --feature <text | file>` asks whether the current structure
hosts a feature, given as prose or as a file holding a spec or ticket. The skill restates the
feature as change scenarios — what is added or changed, what must stay true — and lists where
its edits would land in today's code: path, line, module and what would be edited.
`cli.mjs fit` counts those sites against the graph file: the modules touched, whether a new import closes a
cycle, and how many test files cover each touched module.

The verdict is one of four, and follows from that list: fits as is; fits with a local change
inside one module; needs an interface change; or needs a new module or a changed dependency
rule. It comes with the counts a reader can check. The answer starts at the lowest rung the
evidence allows and names the reason for each step up:

- **Rung 0** — fits as is: a few lines in the terminal, with no document and no diagram. Fits
  as is is an ordinary answer, not a failure to find something.
- **Rung 1** — a local or interface change: a short note in the terminal with the sites, the
  change at each and the reason.
- **Rung 2** — a new module or a changed dependency rule: two structurally different shapes,
  each opening with its caller's usage, and one chosen by a stated criterion. The chosen shape
  is a second diagram document sharing ids with the current module map, checked, compiled to
  Mermaid against the map, and opened in the viewer's read-only comparison. The write-up,
  `fit.md`, follows one skeleton — context, drivers and non-goals, decision, alternatives
  including doing nothing, consequences including the negative ones, how it will be confirmed,
  open questions — and the skill offers to keep it with the two diagrams.

At rung 2 the read-only `atlas:design-critic` agent reads the write-up, and nothing else, and
answers five questions: whether every boundary is a real seam, the simplest design that meets
the requirements the write-up states under drivers and non-goals, the requirements assumed but
unstated, one failure traced end to end, and the one thing to change. Its answer is shown beside the
proposal in its own words, never merged into it.

At every rung, each suggestion names what justifies it or is dropped, and what would be nice
but is not needed goes in a deferred table with the trigger that would call for it. Where a
touched module has no tests, the answer says that deferring a structural change there is
riskier and puts the tests first. Versions, limits and prices are looked up, never stated from
memory, and a library or service choice is handed to `/stack-first:stack-first` where that
plugin is installed. A structural change that should land before the feature is handed off as
a `/deepen:run --pin` line where `deepen` is installed, otherwise described in words. Fit
changes no code. At most three questions follow the draft, each with a recommended answer.

Fit's own steps are [skills/architecture/references/fit.md](skills/architecture/references/fit.md)
and, at rung 2, [skills/architecture/references/fit-proposal.md](skills/architecture/references/fit-proposal.md);
the proposal rules any rung-2 answer follows are [references/proposal.md](references/proposal.md),
and the critic is [agents/design-critic.md](agents/design-critic.md).

#### New

`/atlas:architecture [path ...] --new <text | file>` proposes a module structure for an
application that is not built yet, from a description given as prose or as a file. A path,
when given, names a folder the application will occupy and need not exist. `--new` and
`--feature` are not combined. In a repository that already has source, the skill says so before
anything else and asks whether you meant Fit.

It reads what the repository already fixes — the intent documents and the root manifests, never
source files — then asks its intake once: what the application does, for whom and what is out
of scope; what is fixed; which data it owns; what is most likely to change; and which decisions
would be hard to undo. A question the description already answers is skipped. Each question
carries a recommended answer and what the answer changes; with no answer the skill goes on with
marked assumptions and says which recommendations depend on them.

Module boundaries follow the domain nouns and what is likely to change, not the processing
steps. The default is one deployable with domain-oriented top-level modules, layered inside
only where a module needs it; a departure names the criterion that justifies it. The skill
offers two or three shapes, the simplest that meets the stated goals among them, each with what
it gives up, and marks each decision reversible or one-way, spending the write-up's length on
the one-way ones. What is deliberately deferred goes in the deferred table with its trigger.
Splitting into services, adding a queue or adding a store is named as a system-design question
and left open. Left out by design: extension points and abstraction layers for needs nobody
stated, ports and adapters around every module, provisions for growth nobody has evidence of,
and class lists, method signatures and full schemas.

The chosen shape is drawn as Show's views — context, module map, scenarios walked through the
modules, crosscutting concepts and decisions — with no facts table, since there is no code to
measure. Every box lists no files and every arrow is `inferred`, drawn dashed: no code exists,
so each arrow is the skill's belief, and a later Show of the built code can be read against it
arrow by arrow. Every diagram passes the check of `cli.mjs diagram --check` before it is shown.
That check, the compile to Mermaid and the append to the write-up are what the program does; the shapes, the
boundaries and the dependency rules are the model's judgement. The dependency rules between
modules are stated in words, each offered as a check in the project's own tooling where the
chosen stack has one built in; the skill writes no configuration for them.

The write-up, `new.md`, follows the proposal skeleton, and `atlas:design-critic` reads it and
answers its five questions; the answer is shown beside the proposal, not applied. Versions,
limits and prices are looked up, never stated from memory, and a library or service choice is
handed to `/stack-first:stack-first` where that plugin is installed. At the end the viewer opens
on the module map, and the skill asks once whether to keep copies and, for a decision that is
one-way, surprising and a real trade-off, whether to write a decision record. It writes neither
unless asked, and never commits. New writes no application code and no project scaffolding.

New's own steps are [skills/architecture/references/new.md](skills/architecture/references/new.md).

## Standalone

```bash
node plugins/atlas/server/cli.mjs annotate --root /path/to/repo --scope src/features/orders
```

Prints the viewer URL on stderr once the port is bound — a free port unless `--port` is
given. Open that exact URL: its `#fragment` is the per-run token
every API call must carry, so a page on another origin cannot plant notes or read source
(`--token` fixes it in advance). The server keeps serving across rounds and exits on Finish,
Cancel or a signal, printing one JSON document with the notes file path.
`node plugins/atlas/server/cli.mjs wait <url> --after <n>` blocks until a round after `<n>`
is sent or the run ends. `node plugins/atlas/server/cli.mjs diagram --check <file> [--root <dir>]`
checks a diagram file, reads the files its arrows cite as evidence under the root to check each
cited line is there, and says whether the file is in canonical form,
`node plugins/atlas/server/cli.mjs diagram --mermaid <file> --out <file> [--root <dir>]` runs
the same checks and writes the diagram compiled to Mermaid as a Markdown fragment, and
`node plugins/atlas/server/cli.mjs diagram <file> --root <dir>` opens it alone in the viewer
for editing, saving each edit back to the file, so a committed diagram's changes show in
`git diff` line by line. With `--against <current>`, `<file>` is a proposal read against the
current diagram: `node plugins/atlas/server/cli.mjs diagram <file> --against <current>` opens
the comparison read-only in the viewer, listing the files either diagram links, and
`node plugins/atlas/server/cli.mjs diagram --mermaid <file> --against <current> --out <file>`
writes it as one Mermaid flowchart with a class per state and prints the operations between
the two. [CONTRACT.md](CONTRACT.md) §18 specifies the comparison.

```bash
node plugins/atlas/server/cli.mjs graph --root /path/to/repo --scope src --out graph.json --depth 2
```

writes the import graph of the files under the scope: each file with its line count and churn,
one edge per import with its line and specifier, and the specifiers that resolve to no listed
file. Script files and the script parts of `.svelte` and `.astro` files are read. With
`--depth`, the file also holds the graph collapsed to one module per folder at that depth, with
a count and up to five evidence sites per module edge, the cycles between modules, and each
module's fan-in and fan-out; test files are left out of that part. CONTRACT.md §16 specifies
the file.

```bash
node plugins/atlas/server/cli.mjs fold --graph graph.json --fold fold.json --out module-map.diagram.json
node plugins/atlas/server/cli.mjs facts --root /path/to/repo --scope src --diagram module-map.diagram.json --out facts.md
node plugins/atlas/server/cli.mjs fit --graph graph.json --sites sites.json
```

are the architecture skill's computations over that file. `fold` builds the module map from it
and a fold file naming the boxes, the modules each stands for and the text of the arrows;
`facts` writes the map's facts table; and `fit` places a Fit run's sites, new files and new
imports in the graph's modules and searches each import for a cycle. A fold file or sites file
with problems is refused with one problem per line. CONTRACT.md §19 specifies the three.
[CONTRACT.md](CONTRACT.md) specifies the flags, the output documents, the routes —
replies and Finish included — and the exit codes.

## Notes file

[CONTRACT.md](CONTRACT.md) specifies the notes-file schema and the anchor rule. Anchors are
`range` (path, start, end, excerpt of the lines as seen), `file`, `folder`, `scope`,
`candidate` (the name of a candidate in the run's overview), or `box` and `arrow` (the id of a
box or arrow in the run's diagram, with its label as it was when the note was made). The excerpt lets the reader
detect drift when the code has changed since the note was written.

## Runtime dependencies

None of these is checked at install. The skill looks for each one when it needs it; each
bullet says what happens when it is missing.

- **`feature`** — the skill hands behavioural notes to `/feature:discover` (its §5). Not
  installed → the skill prints the `/feature:discover …` command it built, for you to run once
  the plugin is installed.
- **`deepen`** — optional, for `--overview`: the skill spawns its read-only `deepen:explorer`
  agent for the deepening candidates. Not installed → the overview has no candidates and its
  notice says candidates need the deepen plugin; measurements and file roles are unaffected.
  For `architecture --feature`, it is what the printed `/deepen:run --pin` line runs. Not
  installed → a structural change that should land first is described in words.
- **`stack-first`** — optional, for `architecture --feature` and `--new`: a library or service choice is
  printed as a `/stack-first:stack-first` line for you to run. Not installed → the answer says
  the choice is open.
- **`mattpocock-skills`** — optional, for `--overview`: its `codebase-design` skill gives the
  explorer its design vocabulary. Not installed → the explorer uses the inline vocabulary its
  own definition carries.
- **`curl`** — the skill posts each round's replies, and the Finish you ask for in the
  session, with it. Missing → the replies are printed in the chat instead, and the review ends
  from the viewer's Finish button.
- **`git`** — optional. It resolves the root, makes the listing git-aware and fills
  `revision`; for `architecture` it also gives the churn in the facts table and the revision a
  kept copy is named with. Missing → the root is the working directory, the listing walks the
  scope paths, `revision` is `null`, churn is `-`, and a kept copy's name carries `norev`.

## Vendored highlight.js

The viewer's syntax colouring is highlight.js **11.12.0** (BSD-3-Clause, licence text in
`ui/vendor/LICENSE`), committed under `ui/vendor/` and imported only by `ui/syntax.js`, which
splits its output into lines for the viewer. The files come unmodified, below a header comment,
from the `@highlightjs/cdn-assets` 11.12.0 npm package:

| File | Upstream path | Upstream SHA-256 |
|---|---|---|
| `ui/vendor/highlight.min.js` | `es/highlight.min.js` — the library with its common language set | `1ed8fc5256b738b8875b74e4d3f0754f60d6411fb034d618dfbc4e6e6c9999d7` |
| `ui/vendor/dockerfile.min.js` | `es/languages/dockerfile.min.js` — the Dockerfile grammar, registered by `ui/syntax.js` | `5a83ccd455a2910e9018f591fc1d2856ff5151ffa9889fc000542e16b329b039` |
| `ui/vendor/LICENSE` | `LICENSE` | `6c081431591d9df696c82dc598fe1423765b8a299b200ed00b281afd0f64c490` |

The package tarball's `dist.integrity` is
`sha512-KvOKXODaiFmId9xaq3xc5xCL66wVLUuOngDbO9B/kewbFTqdGbn2nJxNhN3H5R1cgDTVj6R8vH0zgiNDEGjpDw==`.

The library is two files on purpose. The release's prebuilt bundle carries the common language
set, which has no Dockerfile grammar, and a single file with a chosen language set exists only
as the output of highlight.js's own build tool. Nothing downloaded is run here, that tool
included, so the Dockerfile grammar comes as its own unmodified file from the same release.

Languages: bash, c, cpp, csharp, css, diff, go, graphql, ini, java, javascript, json, kotlin,
less, lua, makefile, markdown, objectivec, perl, php, php-template, plaintext, python,
python-repl, r, ruby, rust, scss, shell, sql, swift, typescript, vbnet, wasm, xml, yaml, and
dockerfile. A file is coloured by its extension (or its whole name when it has none) through
these languages' own names and aliases; anything else renders plain.

To update:

1. Read the new release's `dist.tarball` and `dist.integrity` from
   `https://registry.npmjs.org/@highlightjs/cdn-assets/<version>`, download the tarball and
   check its SHA-512 against `dist.integrity`.
2. Extract it into a new, empty scratch directory outside the repository and run nothing from
   it.
3. Copy `package/es/highlight.min.js` and `package/es/languages/dockerfile.min.js` (keeping the
   same language list) and `package/LICENSE` over the three files above.
4. Put back the header comment at the top of each `.js` file, with the new version and
   language list.
5. Update the version, the language list, the hashes and `dist.integrity` in this section.
6. Run `node plugins/atlas/server/cli.mjs --self-test`.

## Not yet

- Diff view against a base revision.
- Codex support.
- A Learn mode for diagrams.
- A static export of kept diagrams.
