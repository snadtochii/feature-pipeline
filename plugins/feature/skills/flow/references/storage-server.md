# Storage — server-native Operations

Canonical logic for the storage operations in server-native storage mode: the loud-failure doctrine, the status values, the CAS conflict doctrine, the tool-name binding, and the operation vocabulary. Read when the storage mode detected per [`storage.md`](storage.md) is server-native — an fs-native run never needs this file. Referenced by [`ticket-resolution-server.md`](ticket-resolution-server.md), [`state-transitions-server.md`](state-transitions-server.md), [`lessons-log-server.md`](lessons-log-server.md), the stage skills, and `setup`.

Tickets are authoritative rows on a personal server, spoken to only through the pipeline MCP tools; the `project` value from the [project config](project-config.md) is the server project's UUID, and every `pipeline_*` call other than List projects passes it verbatim as `project_id`. It is never resolved from a name — no stage run queries the server's API, container or database for it, and the only project list any skill reads is the registry list `setup` shows the operator to pick from (List projects, below); its shape is checked at detection ([`storage.md`](storage.md) §Mode detection). Detection never consults the server registry — the UUID is taken on trust; a well-formed but unknown one surfaces later as a loud operation failure, not as a detection-time round-trip. The one stated exception is not detection: `setup --check`'s doctor round-trip, a single read-only `ping` (Connectivity check, below) that confirms the connector answers and still looks no project up. The project config's `prefix` plays no part in allocation — server IDs come from the registry-configured prefix. The project config itself is a project file, not ticket data: project execution config plus the mode marker. Artifact bodies are **frontmatter-free** — the row is the sole metadata source, so there is no second copy to drift.

---

## Loud failure — no fallback

When the pipeline MCP tools are unavailable (not exposed in the session) or a call fails, the skill **stops** with a clear message naming the personal server and the failed operation, e.g.:

```
Server-native storage operation failed: <operation> (pipeline_<tool>) against the personal server for project <uuid>. <error detail>. Stopping — fix the server/MCP connection and re-run. Setup: plugins/feature/docs/advanced.md, "Storage mode and the personal server".
```

When the failure is a project-not-found or unknown-`project_id` error, the message names `project` in `<config-path>` ([project-config.md](project-config.md)) as the value to fix — or `project` in the project config, with no path, when the stage took its mode from a brief and read no config — and the run stops without looking the project up.

It never creates or edits files under `claudedocs/tickets/` as a fallback — a server-native project has exactly one source of truth, and silently forking it into local files is worse than stopping.

Three uses degrade instead of stopping, none of them in a stage run. Two are in `setup`: the connector check (Connectivity check, below), where an unanswered `ping` makes server-native unavailable — or, in `setup --check`, is reported as a failed check line — and an operation whose entry marks it optional, which degrades as that entry states. The third is `incident`'s duplicate-ticket lookup: it is advisory and writes nothing, so a failed call is a line in that skill's report and the run continues.

---

## Status values

A ticket's status is one of six values — `backlog`, `in-progress`, `in-review`, `done`, `cancelled`, `partial-completion` — and the status column is the entire state. The transitions in [`state-transitions-server.md`](state-transitions-server.md) express the state machine over these values: `in-review` marks an open PR (non-terminal); `done`, `cancelled`, and `partial-completion` are terminal; an epic child's `in-review` is a plain row status with no effect on the parent row beyond the sibling scans the transitions describe.

Status is **writable only through `pipeline_transition_ticket`** (the CAS transition operation below). `pipeline_update_ticket` excludes status by design — there is no non-CAS status write.

---

## CAS conflict doctrine

`pipeline_transition_ticket` is compare-and-set: it takes `from[]` (the statuses the caller believes the ticket may currently be in) and `to`, and fails when the actual status is not in `from[]` — the row changed under the caller.

A failed CAS is **never forced**: do not retry with a widened `from[]` just to make the call succeed. Instead:

1. **Re-read** the ticket (Read ticket metadata, below) to learn its actual current status.
2. **Re-evaluate** the intended move against the invoking transition's decision logic in [`state-transitions-server.md`](state-transitions-server.md) — is this transition still the right one from the actual status?
3. Either **proceed** with the corrected source status (the transition is still valid — re-issue the CAS with the actual status in `from[]`), or **stop and report** the conflict (the transition no longer applies — another session moved the ticket somewhere this transition doesn't source from).

Defined once here; the transition procedures in `state-transitions-server.md` cite this doctrine rather than restating it.

---

## Operation vocabulary

Every reference in this plugin **names** the MCP tools by their bare names — the `pipeline_*` tools, the `inbox_*` tools, and `ping`, the one server tool with neither prefix — and that is the vocabulary, here and in every other reference file. The **runtime binding** differs per platform:

- **Claude Code** — the separate `server-native` connector plugin declares the server, so the callable name is derived: `mcp__plugin_` + the connector's plugin name `server-native` + `_` + its `mcpServers` key `ps` (personal server) + `__` + the tool, giving `mcp__plugin_server-native_ps__<tool>` — `mcp__plugin_server-native_ps__pipeline_*`, `mcp__plugin_server-native_ps__inbox_*` and `mcp__plugin_server-native_ps__ping`. **This derivation is the canonical one**; every scoped literal elsewhere in this plugin is an instance of it, so changing the connector's plugin name or server key changes all of them. The connector is a separate install precisely so a machine that runs neither server-native projects nor `/feature:triage` has no server declared at all.
- **Codex** — the server comes from the user's own MCP config, and the callable name is `mcp__<server>__<tool>`, where `<server>` is whatever key that user chose. There is no server key for the plugin to derive from, which is why none is hardcoded.

Each skill's `allowed-tools` therefore lists two entries per tool: the Claude-scoped name, which is the grant the harness matches on that platform, and the bare name, which is how this plugin's prose refers to the tool and stands in for the user-keyed Codex form. A skill never assembles a namespace at runtime and never speaks raw HTTP: it calls a tool the harness has granted, or it stops per Loud failure above. Setup for both platforms: [`../../../docs/advanced.md`](../../../docs/advanced.md#storage-mode-and-the-personal-server).

The per-concern references express their steps in terms of these operations rather than restating them.

### Resolve ticket (argument → handle)

Turn a ticket argument (ID or path) into a working handle: `pipeline_get_ticket` with the ID — the handle is the ticket row (ID + fields). A path-shaped argument has no meaning here; treat the last path segment as the ID. Not found → ask the user.

### Read ticket metadata

Read the ticket's structured fields: the row fields returned by `pipeline_get_ticket` — `status`, `kind`, `parent_id`, `blocked_by`, `title`, `priority`, `complexity`, `tags`, `pr_url`. The child-linkage field is `parent_id`; the row has **no `children` field** — an epic's roster is derived from its child rows (List tickets / list children, below).

### Read artifact

`pipeline_get_artifact` with the ticket ID and artifact name. For an optional artifact, presence comes from the listing (List artifacts, below) — `pipeline_get_artifact` on an absent artifact is a failed operation, never a signal on its own. The get either follows the listing, or goes out in the same message beside it and is reconciled against it: a failed get for an artifact the listing does not show is that artifact's absence; one for an artifact the listing shows is a failure under §Loud failure.

### Write artifact

`pipeline_write_artifact` with the ticket ID, artifact name, and body — upsert by name, idempotent (a re-run overwrites safely). Pass the optional `verdict` (`pass | fail | partial`) when the artifact carries one (e.g. a build summary). Artifact names are whitelisted server-side: `01-…` through `07-…` numbered artifacts (`0N-<name>.md`), `exploration.md`, `prd.md`.

### Delete artifact

The start-fresh reset. User-side for build's signal (delete `03-implementation.md` onward before re-invoking); skill-side in exactly one place — flow's SETUP downstream-artifact invalidation, which removes build artifacts when `02-plan.md` is absent. No other pipeline skill deletes artifacts.

`pipeline_delete_artifact` with the ticket ID and artifact name — permanent; a deleted body has no server-side history, so copy anything worth keeping before deleting.

### List artifacts (names + timestamps)

`pipeline_list_artifacts` for the ticket — returns artifact rows including `created_at`/`updated_at`, which stand in wherever a procedure compares recency.

### Transition status

Move the ticket through the state machine. The per-transition semantics (sources, targets, epic-child variants, epic-completion predicate) live in [`state-transitions-server.md`](state-transitions-server.md); the mechanism each transition dispatches on is `pipeline_transition_ticket` with `from[]` = the transition's valid source statuses and `to` = its target status, under the CAS conflict doctrine above.

### Update ticket fields

Write non-status fields — `title`, `priority`, `complexity`, `tags`, `blocked_by`, and `pr_url` — via `pipeline_update_ticket`. Status is excluded (CAS-only, above).

### List tickets / list children

`pipeline_list_tickets` for the project — it returns the project-wide list with no server-side status filter, so filter by status (or any field) client-side. An epic's children are the rows whose `parent_id` is the epic's ID — the roster is **derived** from the child rows; the epic row itself carries no `children` field.

### Create ticket

`pipeline_create_ticket` — the server allocates IDs atomically from the registry-configured prefix. The full creation procedure (solo vs epic + children) is owned by `discover`.

### Lessons produce / consume

The contract lives in [`lessons-log-server.md`](lessons-log-server.md) — lessons go through the lesson tools (`pipeline_add_lesson`, `pipeline_list_lessons`, `pipeline_update_lesson`, `pipeline_delete_lesson`). This vocabulary entry exists so lessons are reached through the same seam; the format, supersession, and grep-scoping rules are owned there.

### Connectivity check

`ping`, no arguments, read-only — used only by `setup`: before its storage-mode question, to learn whether the connector answers, and once in its `--check` doctor, which reports the answer as a check line. A non-error result means it answers. It is not mode detection, and no stage run calls it.

### List projects (optional)

`pipeline_list_projects`, no arguments — returns the server's registry projects, each with its name, prefix and UUID, so `setup`'s operator can pick the project to bind. Optional: a server without it, or a failed call, degrades to asking the operator for the UUID. It never creates a project.
