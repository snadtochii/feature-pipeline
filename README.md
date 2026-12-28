# Feature Pipeline

A Claude Code & Codex plugin that runs an agentic feature-development pipeline for personal projects: **discover → plan → implement → review → close**. Each stage is a skill you can run on its own or chain together with `flow`.

```
/discover → ticket(s) → /flow → plan → implement → review → close → done
```

Three stages turn a plan into shipped code, under `/flow` each from a fresh context: `build` implements the plan step by step and writes an implementer handoff; `review-stage` runs four independent reviewers, validates every finding against the code and fixes the accepted ones; `close-stage` runs the UI test pass, sets a verdict of `pass | partial | stuck` and presents the verdict gate. Once that gate resolves, the closing mechanics — commit, PR, ticket transition, worktree teardown — run in a fresh-context finalizer child. The only stop under `/flow` is that verdict gate.

## Install

### Claude Code

```bash
/plugin marketplace add <github-user>/feature-pipeline   # add the repo as a marketplace (ships nine plugins)
/plugin install feature@<github-user>-feature            # install the pipeline plugin
/plugin install verify@<github-user>-feature             # optional: the browser driver for headless UI checks
/plugin install stack-first@<github-user>-feature        # optional: the dependency-guard plugin
/plugin install tidy-loop@<github-user>-feature          # optional: the structure-only refactoring loops
/plugin install deepen@<github-user>-feature             # optional: the deep-module refactor loop
/plugin install atlas@<github-user>-feature              # optional: the code-annotation viewer and module maps
/plugin install guild@<github-user>-feature              # optional: shared craft skills and rules
/plugin install lean@<github-user>-feature               # optional: the lean ticket-to-pull-request pipeline
/plugin install server-native@<github-user>-feature      # optional: only for mode: server-native
/reload-plugins                                          # activate
```

The marketplace ships nine independent plugins: `feature` (the pipeline), `verify` (the browser driver and feature map for the close stage's browser pass, which then needs no browser MCP server), `stack-first` (a stack-agnostic dependency guard), `tidy-loop` (structure-only refactoring in two scheduled loops — a weekly survey proposes candidates into a human-approved queue, a daily run builds one approved line behind behavior-preservation gates and opens a draft pull request), `deepen` (a manually triggered loop, attended or unattended, that takes one deep-module refactor candidate to a draft pull request carrying a behavior-preservation evidence pack), `atlas` (read code in a local browser viewer, optionally with an overview of the area's measurements, file roles and deepening candidates, or with a diagram of the area that the agent draws or opens, leave notes on lines, files, folders, candidates, diagram boxes and arrows and the scope as a whole, send them to the agent round by round with your edits to the diagram, and read its reply beside each note; or map a codebase's modules, their dependencies and main flows as checked diagrams, with every arrow tied to the code, and say whether that structure fits a named feature, with the smallest change that makes it fit shown against the current map; or propose a module structure for an application that is not built yet, from its description, as the same views with every arrow marked as a belief), `guild` (proven shared craft skills for Angular, Astro, Qwik, comment cleanup, docs-first work, git conventions, testing a changed skill and setting up a project's checks, and the shared rules a machine's CLAUDE.md imports), `lean` (a lean ticket-to-pull-request pipeline: one implementer per ticket plans, builds, checks and gets reviewed in its own worktree, and each ticket or epic ends at one pull request ready for the owner), and `server-native` (the MCP connector that turns on server-native ticket storage). Install whichever you need. `tidy-loop`, `deepen`, `atlas`, `guild`, `lean` and `server-native` are Claude Code only. `stack-first`, `tidy-loop`, `deepen`, `atlas`, `guild` and `lean` have their own READMEs ([stack-first](plugins/stack-first/README.md), [tidy-loop](plugins/tidy-loop/README.md), [deepen](plugins/deepen/README.md), [atlas](plugins/atlas/README.md), [guild](plugins/guild/README.md), [lean](plugins/lean/README.md)).

### Codex

Three plugins carry their own Codex manifests (`plugins/feature/.codex-plugin/plugin.json`, `plugins/verify/.codex-plugin/plugin.json`, `plugins/stack-first/.codex-plugin/plugin.json`); the repo-root marketplace file (`.agents/plugins/marketplace.json`) indexes them with subdirectory-aware sources. `tidy-loop`, `deepen`, `atlas`, `guild`, `lean` and `server-native` are Claude-only: the write fences of `tidy-loop` and `deepen` are Claude Code `PreToolUse` hooks (declared in agent frontmatter for `tidy-loop`, in a plugin-level `hooks.json` dispatched on the calling subagent for `deepen`) and their runs delegate to Claude subagent types; `atlas`'s skills start its viewer as a long-running background Bash command, and its Codex support is not built; `guild` ships skills and rule files only, and its Codex manifest is not built; `lean`'s run delegates to its own Claude subagent types, and its Codex manifest is not built; and `server-native` declares its MCP server through install-time prompts — on Codex you bind the same server through `config.toml` (see the requirements bullet below).

Install the stable plugin from GitHub:

```bash
codex plugin marketplace add snadtochii/feature-pipeline --ref main
codex plugin list                           # verify feature@feature is available
codex plugin add feature@feature
codex plugin add verify@feature             # optional: the browser driver for headless UI checks
codex plugin add stack-first@feature        # optional: the dependency-guard plugin
codex plugin list                           # verify installed version and status
```

Start a new Codex task after installation so the task loads the plugin's skills, agents, and hooks.

Refresh an existing GitHub installation after a release:

```bash
codex plugin marketplace upgrade feature
codex plugin add feature@feature            # reinstall from the refreshed snapshot
codex plugin list                           # verify the new version is active
```

For local development, run the helper from your Feature Pipeline checkout. It stages the `feature` and `verify` plugins' tracked files plus non-ignored uncommitted files into a separate local marketplace and applies a local-only cachebuster before reinstalling. It always reinstalls `feature`; it reinstalls `verify` only when `verify` is already installed from either marketplace, or when you pass `--with verify`. Each plugin installs on its own, so a failed `verify` install restores `verify` alone and leaves the refreshed `feature` in place. Gitignored files such as local credentials are not copied. It does not change the checkout's release manifest and does not silently substitute the stable GitHub copy. The helper requires Bash, Git, rsync, and the Codex CLI; on Windows, run it from WSL.

```bash
cd /path/to/feature-pipeline
scripts/install-codex-local.sh              # add --with verify to install verify too
codex plugin list                           # verify feature@feature-local is installed
```

Set `CODEX_HOME` to test against an isolated Codex home, or `FEATURE_CODEX_LOCAL_MARKETPLACE` to choose a different staging root. Both locations must be outside the checkout. Re-run the helper after local edits, then start a new Codex task to load the refreshed plugins.

Whichever platform you develop against, run the validation scripts from the checkout root before opening a pull request: `scripts/check-tool-parity.sh` checks that every server tool (`pipeline_*`, `inbox_*` and `ping`) a skill lists is dual-listed in its frontmatter (bare and Claude-scoped); `scripts/check-mode-split.sh` checks that no storage-mode reference file leaks the other mode and that every `-fs`/`-server` pair is complete; `scripts/check-md-links.sh` checks that every relative `.md` link in the repository's own markdown resolves under `plugins/feature/skills/`, `plugins/tidy-loop/`, `plugins/deepen/`, `plugins/verify/`, `plugins/atlas/`, `plugins/guild/` and `plugins/lean/` (vendored and generated trees are pruned from the walk); `scripts/check-runtime-contract.sh` checks runtime dispatch, shared stage templates, the independent reviewer roster, and the seam between the browser-test stage and the browser driver; `node plugins/verify/drivers/browser/cli.mjs --self-test` exercises the browser driver's step, entry and evidence rules without starting a browser (it needs Node 22 or later); `node plugins/atlas/server/cli.mjs --self-test` exercises the atlas viewer's colouring seam over its vendored highlight.js and the atlas server's note rules, file limits and request guards without a browser (it needs Node 22 or later and Git); `node plugins/feature/scripts/dispatch/dispatch.mjs --self-test` exercises the night dispatcher's configuration, selection, caps, lock, session handling and report against stand-in `claude`, `gh` and server processes, starting no real session (it needs Node 22 or later and Git); `node plugins/feature/skills/incident/scripts/incident.mjs --self-test` exercises the incident skill's log reader — its configuration and credential rules, the report gate, the query request and its answers, and the file search's scopes, exclusions and bounds — against a stand-in server, reaching no real Grafana (it needs Node 22 or later and Git); `node plugins/feature/skills/address-review/scripts/threads.mjs --self-test` exercises the address-review thread-state reader — every thread state on every thread shape, the viewer filter and the size bound — against a stand-in `gh`, without reaching GitHub (it needs Node 22 or later); `node plugins/feature/scripts/insights/insights.mjs --self-test` exercises the session-insights extractor's transcript rules, pipeline-run recognition, project mapping, incremental digest cache, run reader and ticket-outcome join over committed synthetic transcripts and ticket trees, with `HOME` redirected, so it reads no real session (it needs Node 22 or later and Git); `node scripts/check-insights-parity.mjs` runs the extractor and `scripts/measure-session.py` over a committed synthetic pipeline session and checks that their per-ticket and per-role token units are equal (it needs Node 22 or later, Git and python3 3.9 or later); `scripts/check-deepen-contract.sh` checks that deepen's plugin-level fence hook is bound, that every deepen agent able to write is mapped to a fence set its fence contract defines, and that every unfenced agent can neither write nor delegate, that the reviewer rubric deepen's verify stage inlines still matches `feature`'s confidence scale, then runs the self-tests that pin the deepen run's hotspot measure, candidate id and touched-function coverage to their worked examples (the last needs Node); `scripts/check-setup-detect.sh` runs the setup detection script against its committed fixtures and diffs each JSON document against the expected one (it needs jq and Git); `scripts/check-stack-first-guard.sh` runs the stack-first install guard over its decision table of package-adding and non-adding commands (it needs jq); `node plugins/lean/scripts/tracker.mjs --self-test` exercises the lean tracker script's state moves, epic placement and epic frontier in a temporary ticket tree (it needs Node 22 or later and Git); `node plugins/lean/hooks/no-comments.mjs --self-test` exercises the lean hook that refuses a comment or a suppression directive its implementer adds, over the forms it reads and the tool-setting lines it lets pass (it needs Node 22 or later); `node plugins/lean/scripts/comments.mjs --self-test` exercises the check that applies the same rules to a whole branch (it needs Node 22 or later and Git); `node plugins/lean/scripts/threads.mjs --self-test` exercises the lean reader, wait and replies for review findings on a pull request against a stand-in `gh`, without reaching GitHub (it needs Node 22 or later and Git); `node scripts/check-lean-threads-parity.mjs` checks that it and the address-review thread-state reader agree on every finding's state and on the reply markers (it needs Node 22 or later); `node plugins/guild/skills/skill-test/cli.mjs --self-test` exercises the skill test kit — its runner, sandbox check, versions, scorer proof and comparison — against a stand-in `claude`, starting no real session (it needs Node 22 or later and Git); `node plugins/guild/skills/skill-test/cli.mjs prove skill-tests/*` checks the scorer of every tested skill against hand-written conversations (it needs Node 22 or later and Git); `node plugins/guild/skills/setup/prove.mjs --self-test` exercises the script that proves a project's checks, in temporary projects with stand-in checks (it needs Node 22 or later and Git); and `scripts/check-tidy-checks.mjs` drives the tidy-loop checks commands against their committed fixtures and diffs the JSON byte-for-byte (it needs Node, npm, and Git, and installs each fixture's pinned toolchain, so it is slower than the others). All twenty-three must exit 0.

Switch back to the stable GitHub installation:

```bash
codex plugin remove feature@feature-local
codex plugin remove verify@feature-local
codex plugin add feature@feature
codex plugin add verify@feature             # optional, as above
codex plugin list                           # verify feature@feature is installed
```

## Quick start

```bash
/feature:discover I want to add dark mode to the app --project my-app   # create a ticket
/feature:flow FP-1                                                      # plan → implement → review → close → done
```

`discover` runs an interactive Socratic dialogue and writes ticket folder(s) under `claudedocs/tickets/backlog/`. `flow` then plans and builds the ticket, stopping only at the close stage's verdict gate. On the first run in a project you'll be asked for a ticket prefix (e.g. `FP`), saved to `.feature-pipeline.yaml` at the project root — commit it with your code.

## The pipeline

| Command | What it does |
|---|---|
| `/feature:discover <idea>` | Socratic intake → one ticket, or an epic with child tickets when the scope splits. Add `--explore` to challenge an idea before committing. |
| `/feature:flow <id>` | Runs `plan → implement → review → close` with a single verdict gate; each stage runs in its own subagent from a fresh context, with the previous stages' saved artifacts as inputs. Walks an epic's children in dependency order. Flags: `--pr`, `--no-commit`, `--no-ui-testing`, `--attach-screenshots`, `--defer-decisions`, `--worktree`, `--hint`, `--plan-model`, `--build-model`. |
| `/feature:plan <id>` | Plan stage alone — pre-plan synthesis (codebase patterns + open questions), then interactive plan mode. |
| `/feature:build <id>` | Implements the plan step by step, then runs the review and close stages in turn — the same stages and single verdict gate `flow` runs. Auto-resumes from the ticket's existing artifacts. Flags: `--pr`, `--no-commit`, `--no-ui-testing`, `--attach-screenshots`, `--worktree`, `--hint`. |
| `/feature:review-stage <id>` | Review stage alone — 4 independent reviewer roles (batched to available capacity) over the built diff, then each finding validated against the code and the accepted ones fixed. Never asks anything. Flags: `--base <branch>`. |
| `/feature:close-stage <id>` | Close stage alone — real-browser UI test (acceptance criteria plus required error-state and layout checks at desktop and mobile width) or its skip artifact, the verdict, the verdict gate, then a finalizer child for the post-gate commit/PR/transition work. Flags: `--pr`, `--no-commit`, `--no-ui-testing`, `--attach-screenshots`, `--defer-decisions`. |

`flow`, `plan`, `build`, `review-stage`, `close-stage`, and `ship` select the active Claude or Codex runtime from the available tools. Claude keeps native skill and agent invocation; Codex loads the same skill and role instructions into fresh children and resumes paused stages with your answers. Nested agent support is required, and reviewer batches and ship worker counts respect the active runtime's limits. See [runtime behavior and stage models](plugins/feature/docs/advanced.md#stage-subagents-and-per-stage-models---plan-model---build-model).

Resumption is auto-detected from the artifacts on disk; delete them to start a stage fresh. See [plugins/feature/docs/advanced.md](plugins/feature/docs/advanced.md) for the `--pr` auto-PR flow, `--no-ui-testing`, `--attach-screenshots` (opt-in upload of a curated desktop screenshot set to PRs), `--defer-decisions` (an unattended run ends partial work at a draft PR with framed questions), `--no-commit` and the `git.commit` config default, `--worktree` isolation, epics, and blocker dependencies.

## Standalone helpers

Run directly, outside the pipeline:

| Command | What it does |
|---|---|
| `/feature:guide` | Index of the standalone helpers — what each one does and when to reach for it. |
| `/feature:setup` | Configure a project in one guided run: detect its commands, ask what detection leaves open, bind the server project for server-native storage, and write the project config (`.feature-pipeline.yaml`, or move a `claudedocs/tickets/config.yaml` there on approval), the fs-native ticket folders, `.worktreeinclude` and optional `.gitignore` / `## Commands` lines, each after an approved diff. Re-runs keep what exists. `--check` verifies a configured project read-only, one line per check with its fix, and reports which config file is active — run it before `ship` and after changing the project config. See [Configuration](#configuration). |
| `/feature:ship <id>` | Autonomous build → review → address loop over any list of tickets and epics, ending at open PRs for a person to merge (`--parallel` to build independent tickets concurrently — in multi-repo workspaces per-repo lanes run side by side, with isolated worktrees where one repo builds several tickets at once). See [ship's flags](plugins/feature/docs/advanced.md#ship-flags---base---no-ui-testing---attach-screenshots---parallel---worktree---headless). |
| `/feature:review --agent <claude\|codex> [--full] <pr>` | Review one PR against a maintainability and correctness rubric, reading it at its exact head in a throwaway checkout; post inline + summary findings. Never approves or edits code. `<pr>` is a number or a URL, and a URL runs from any directory. A model's re-review covers only the changes since its last reviewed head, findings matching an earlier dismissal are dropped unless they state new evidence, and once a model reaches its round limit ([`review-memory.md`](plugins/feature/skills/review/references/review-memory.md#1-rounds) §1) it stops and adds the `review-round-limit` label. Removing that label gives each model a new budget of rounds. A review of merge edits alone uses no round. `--full` runs a full review past the limit. |
| `/feature:address-review [<pr>]` | Validate a PR's review feedback — automated findings and human comments — fix the accepted ones, and post signed replies. Omit `<pr>` to use the current branch's PR. |
| `/feature:resolve [<pr>\|<ticket>]` | Walk a draft PR's open questions and act on your answer to each: ignore with a reason, implement now on the PR's head branch, or file for later as an inbox item. Marks the PR ready once nothing blocking remains; never reviews or merges. Omit the argument to infer the PR. See [Resolve a PR's questions](plugins/feature/docs/advanced.md#resolve-a-prs-questions-featureresolve). |
| `/feature:debug <description>` | Runtime-evidence root-cause debugger: hypothesize → reproduce → fix (gated) → verify. |
| `/feature:sync` | Reconcile every ticket in `backlog/`, `in-progress/`, and `review/` with GitHub PR state; promote merged ones to `done/`. |
| `/feature:lessons-consolidate` | Sweep a bloated `_lessons.md` back to the atomic format — cluster, merge, and retire entries via a human-approved diff (git as the anchor). Optionally pass a path. |
| `/feature:triage` | Classify every unreviewed personal-server inbox item with a missing or stale assessment and write an advisory assessment back — never changes an item, never creates a ticket. Pilot it as `/loop 6h /feature:triage`, then register it as a scheduled task. See [Inbox triage](plugins/feature/docs/advanced.md#inbox-triage-featuretriage). |
| `/feature:incident <alert>` | Investigate one production alert, read-only: read the rule's section of the service's runbook, query the project's Grafana Cloud Loki logs, read the code the failing lines point at, and write a report with the diagnosis, a proposed fix and a ticket draft — never changes code, git state or a ticket. Start it by hand with a rule and a time, or from a task a webhook or a schedule fires with the alert payload. See [Incident investigation](plugins/feature/docs/advanced.md#incident-investigation-featureincident). |
| `/feature:insights [--project <name>\|all] [--since <date>] [--compare <version>]` | Report where your pipeline runs spend tokens, wall-clock time and friction, and how they end: one self-contained HTML file under `~/.feature-pipeline/insights/reports/`, built from this machine's Claude Code sessions and the projects' ticket artifacts, with a summary of at most ten lines in chat. `--compare` sets the runs since a plugin version against as many runs before it, from 5 runs per side, with the verdicts and findings beside every token or time difference. Covers the current project's last 30 days by default; starts no browser and no server. |
| `/feature:queue` | Choose what the next night run builds: show what `dispatch.mjs plan` would admit tonight, list the untagged backlog tickets that would join once tagged and the inbox items that need discovery first, and add or remove the dispatch tag on the tickets you pick, after a confirm. Server-native projects only. See [Night dispatch](plugins/feature/docs/advanced.md#night-dispatch). |
| `dispatch.mjs plan` / `dispatch.mjs run` / `dispatch.mjs start` | The night dispatcher — a script in the plugin, not a slash command, that a scheduled task runs each night (`start` runs it detached, for a scheduler whose session ends before the night does): it builds the server-native tickets tagged for dispatch, one `/feature:ship` session each within caps, and leaves the PRs open with a report and an inbox item. `plan` previews a night without starting anything. Claude Code only. See [Night dispatch](plugins/feature/docs/advanced.md#night-dispatch). |

## Tickets

Tickets and pipeline artifacts share one tree under `claudedocs/tickets/`. A ticket folder moves between state folders as the pipeline advances — everything inside moves with it.

```
claudedocs/tickets/
├── backlog/          # waiting to be worked on
├── in-progress/      # currently in the pipeline
├── review/           # PR open, awaiting merge (only on --pr runs)
└── done/             # completed (cancellation via frontmatter status: cancelled)
```

**Solo ticket** — one folder with the spec plus per-stage artifacts:

```
claudedocs/tickets/<state>/FP-1/
├── 01-spec.md              # the ticket: frontmatter + spec body
├── exploration.md          # discover-time codebase exploration
├── 02-plan.md              # plan — implementation blueprint
├── 03-implementation.md    # implement (build) — implementer handoff
├── 04-review.md            # review stage — validated reviewer findings
├── 05-tests.md             # close stage — UI test results
└── 06-summary.md           # close stage — exit summary
```

**Epic with children** — a parent PRD plus child tickets nested under `tasks/`, sharing one exploration:

```
claudedocs/tickets/<state>/FP-1/
├── prd.md                  # parent PRD (kind: epic, children: [...])
├── exploration.md          # shared across siblings
└── tasks/
    ├── FP-2/               # child ticket — same layout as a solo ticket
    ├── FP-3/
    └── FP-4/
```

`/feature:flow <EPIC-ID>` walks the children in `blocked_by` order; the stage skills refuse to run against an epic directly (run them on a child). See [plugins/feature/docs/advanced.md](plugins/feature/docs/advanced.md#epics-and-blocker-dependencies) for epics and blocker dependencies.

## Configuration

The project config is one YAML file, `.feature-pipeline.yaml` at the project root, committed with your code so every clone and worktree has it. A project may keep it at `claudedocs/tickets/config.yaml` instead, which stays on one machine when `claudedocs/` is ignored by git. When both exist only `.feature-pipeline.yaml` is read; the two are never merged. It is the one home for the pipeline's project configuration, and it holds no secrets — those stay in files outside git that it points at. `/feature:setup` writes it: detected values and documented defaults, each confirmed by you, and in a git repository it offers to move a `claudedocs/tickets/config.yaml` to the project root. In a multi-repo workspace the config sits at the workspace root, which is not a git repository, so it is neither committed nor shared; keep it there rather than committing a copy into a child repository. The lookup rule in full is in the [Configuration reference](plugins/feature/docs/advanced.md#configuration-reference). Every block below the prefix is optional:

```yaml
prefix: FP
mode: fs-native                  # where tickets live; omit the key and you get this
test:                            # lets the close stage and ship's end-of-run pass reach your app
  url: http://localhost:4200
  start: "npm start"
  start_timeout: 60
worktree:                        # makes a fresh git worktree buildable
  setup: "pnpm install"
git:                             # presets the verdict gate's commit question
  commit: prompt                 # prompt (default) | always | never
  attach_screenshots: false      # true uploads UI-test screenshots to PRs (opt-in)
```

`mode: fs-native` keeps tickets as the folder tree above, read and written locally. The alternative is `mode: server-native`, where tickets are rows on a personal MCP server; it additionally requires `project: <uuid>` — the project's UUID in that server's registry — and there are no state folders. Setup for both platforms is in the full reference below. A server-native project can also carry a `dispatch:` block that tunes the night dispatcher's tag and caps; `/feature:setup` leaves it to you, and every key is in [Night dispatch config](plugins/feature/docs/advanced.md#night-dispatch-config). A project with Grafana alerts can carry an `incident:` block naming its Grafana stack, logs datasource and services for `/feature:incident`; `/feature:setup` leaves that to you too, and every key is in [Incident config](plugins/feature/docs/advanced.md#incident-config).

In a multi-repo workspace, `test:` takes one `test.repos.<dir-name>` entry per UI repo instead — the same keys as the flat block, keyed by the repo's exact directory name — and each entry's `start` runs from that repo's root, or from its worktree when one is bound:

```yaml
test:
  repos:
    big-leaves-admin:
      url: http://localhost:4200
      start: "exec npx ng serve --port 4200"
      start_timeout: 240
      auth:
        attach_tab: true
    big-leaves-astro:
      url: http://localhost:4321
      start: "npm run dev"
```

The flat block stays the single-repo form. Details: [App test config](plugins/feature/docs/advanced.md#app-test-config).

`worktree.setup` pairs with a committed `.worktreeinclude` file at each repo's root — gitignore-style patterns listing the gitignored files (`.env`, auth sessions) a worktree creator copies into a fresh worktree before running setup. A `.feature-pipeline.yaml` pushed to the base branch reaches every worktree through git; one not yet pushed, or a config at `claudedocs/tickets/config.yaml`, is copied in, and the tickets path can be listed in `.worktreeinclude` instead. In a multi-repo workspace, `worktree.setup` is workspace-level and repo-agnostic (manifest sniffing); see the worktree contract in the full reference below.

Every browser pass records its captures in the ticket's own `05-tests.md` — as links relative to that file in `fs-native` mode, as uploaded server assets in `server-native` mode, grouped desktop then mobile — so the visual record lives with the ticket whether or not you attach screenshots to PRs. Section shape and the server-native prerequisites: [Required UI checks](plugins/feature/docs/advanced.md#required-ui-checks).

The pipeline also reads your project's `CLAUDE.md` / `AGENTS.md` for conventions and for the lint, typecheck and test commands build validates each plan step with. Full reference — auth/`storage_state`, the worktree contract, and MCP setup — is in [plugins/feature/docs/advanced.md](plugins/feature/docs/advanced.md#configuration-reference).

## Requirements

- Claude Code CLI or Codex CLI
- Git — for the review stage's diff
- Playwright MCP — for the close stage's UI test checkpoint and ship's end-of-run browser pass, including its `browser_resize` tool for the desktop and mobile checks (optional; skip either with `--no-ui-testing`). A `test:` entry that declares `driver: browser-cli` needs none of it: its pass runs through the `verify` plugin's browser driver, which needs Node 22 or later and Google Chrome
- A personal MCP server — for `mode: server-native`, where it *is* the ticket store (optional; the default `fs-native` pipeline needs no server), and for `/feature:triage` in either mode, since the inbox lives only on the server. Its tool surface spans several domains; the pipeline skills use its `pipeline_*` tools and its `ping`, and `/feature:triage` its inbox triage tools plus `pipeline_*` ticket reads — see [Inbox triage](plugins/feature/docs/advanced.md#inbox-triage-featuretriage). On Claude Code install the separate `server-native` plugin alongside `feature` and it prompts for a URL and token; on Codex add the server to `config.toml`. See [plugins/feature/docs/advanced.md](plugins/feature/docs/advanced.md#storage-mode-and-the-personal-server)
- GitHub CLI (`gh`), authenticated, with a GitHub `origin` — for `--pr` and the `ship`/`review`/`address-review`/`resolve`/`sync` helpers (`review` given a PR URL needs no `origin`, and `sync` at a multi-repo workspace root checks the `origin` of each ticket's repository); the pipeline degrades to local commits without it, and the PR helpers fail closed (change nothing) without it. Attaching screenshots to PRs (opt-in) needs `gh` 2.99.0 or later; an older `gh` falls back to linking or listing them
- For the night dispatcher (optional): Claude Code's `claude` CLI, a scheduler for the nightly task (the Desktop app's scheduled task, or an agent-session scheduler), Node 22 or later, `gh` logged in, and a server-native project — see [Night dispatch](plugins/feature/docs/advanced.md#night-dispatch)
- For `/feature:insights` (optional): Node 22 or later.
- For `/feature:incident` (optional): Node 22 or later, a Grafana Cloud stack with a Loki logs datasource, and a service-account token that may query it, kept in a credential file or the environment and never in the repository — see [Incident investigation](plugins/feature/docs/advanced.md#incident-investigation-featureincident)

---

**Advanced usage & full configuration reference:** [plugins/feature/docs/advanced.md](plugins/feature/docs/advanced.md).
