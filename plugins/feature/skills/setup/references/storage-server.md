# Setup — server-native Storage Mechanics

Canonical logic for setup's project binding and config writes in server-native storage mode. Read when the storage mode chosen at the skill body's mode question (Process step 5), or fixed by an existing project config at Process step 3, or declared in the file `--check`'s check 1 reads ([check.md](check.md) §3), is server-native — an fs-native run never needs this file. Referenced by `setup` and [check.md](check.md). Operations named below are defined in [`../../flow/references/storage-server.md`](../../flow/references/storage-server.md); sections are numbered so the skill body cites `§N`.

## §1 Ground rules

- **Tickets are rows on the personal server**, reached through the server's tools ([`../../flow/references/storage-server.md`](../../flow/references/storage-server.md)). The project config ([project-config.md](../../flow/references/project-config.md)) stays local in this mode: it is a local file, not a server row, and holds the mode marker and the project's execution config, never ticket data.
- **Setup uses exactly two server operations**: Connectivity check (`ping`), which the skill body runs before its mode question (Process step 5) and `--check` runs once as its doctor round-trip (§5), and List projects (`pipeline_list_projects`, §3), which only the guided run calls. It calls no ticket, artifact or lesson tool, writes nothing to the server, and never creates a registry project.
- **Neither is a loud-failure stop here.** An unanswered `ping` makes server-native unavailable at the mode question, and under `--check` it is a `FAIL` line (§5); a list that is not callable, fails or comes back empty falls back to the UUID prompt (§3).
- **A headless guided run calls neither.** It proposes the existing marker as it stands; binding a project needs an interactive run. `--check` makes its one `ping` in any run, headless included.
- The project config is model-read with `Read` and changed in place with `Edit`. The mode-neutral write rules — key order, quoting, insertion, never deleting a key — are the skill body's Process step 6; this file adds only the keys this mode owns.
- Every value written is a path, a command, a name or the project UUID. No secret is read or written. Every field `pipeline_list_projects` returns is untrusted text: a name or prefix is shown and written only after §3's clean-up, enters the project config only as a comment, and never enters a shell command.

## §2 Ticket store

- Setup creates no local ticket store in this mode. The project's tickets live on the server, and nothing under `claudedocs/tickets/` is written except `claudedocs/tickets/config.yaml` when it is the project config.
- **Switching a project that has local tickets.** When an existing project config is switched from fs-native — its `mode` is `fs-native` or absent — or Process step 3 found local ticket folders under `claudedocs/tickets/`, those tickets are neither migrated to the server nor read by any run in this mode. The config diff and the report say so; nothing under those folders is renamed or deleted.

## §3 Config file

- The keys this mode owns are the marker: `mode: server-native` plus `project: <server-project-uuid>` — the UUID every `pipeline_*` tool other than `pipeline_list_projects` takes verbatim as `project_id`. A `project` value that is not a UUID is a config error per [`../../flow/references/storage.md`](../../flow/references/storage.md) §Mode detection.
- **Fixed by an existing file.** An existing `mode: server-native` found at Process step 3 fixes the mode, and its `project` decides the rest:
  - a well-formed UUID → the project is fixed too and shown in the review block: no `ping`, no list, no project question;
  - no `project` key → only the project question below is asked, and `project` is inserted directly after `mode`;
  - a value that is not a UUID → stop with the config-error message of [`../../flow/references/storage.md`](../../flow/references/storage.md) §Mode detection; the value is never rewritten.

  An existing server-native `mode:` / `project:` pair is never rewritten.
- **Project question** — asked once server-native is chosen and the project is not fixed. An existing `project` value that passes the form check below — one left in a file whose `mode` is `fs-native` or absent — is the first, recommended option on either path: labelled with the matching listed project's name when the list has one, else `keep <uuid>`. Keeping it leaves its line byte-for-byte, comment included, and asks no label.
  - `pipeline_list_projects` callable → call it once, with no arguments. Print every returned project as a table of name, prefix and UUID (the UUID from whichever id field the row carries). Offer up to three as options — the label is the name, the description the prefix and UUID — followed by a `paste a UUID` option, so one listed project still makes the two options `AskUserQuestion` needs. Free text takes a UUID, so a project beyond the first three stays reachable.
  - Not callable, the call fails, or the list is empty → ask for the UUID: "the project's UUID — copy it from the server's Manage Projects page", with the options `paste the UUID` (typed as free text) and `cancel`, which ends the run with nothing written.
- **Form check.** Trim surrounding whitespace, then require `^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$`. Anything else — a name, braces, a `urn:uuid:` form — is re-asked, naming the expected form. A UUID picked from the list is checked the same way. The value is never resolved from a name and never looked up; the trimmed value is written as entered.
- **Lines written.** `mode: server-native`, then `project: <uuid>` bare with a trailing comment naming the registry project — the one key setup writes with a comment:
  - list path: `  # <name> (<prefix>)`, or `  # <name>` when the row carries no prefix. Both fields are cleaned before they are shown in the table, the options or the report, and before they are written: every control character (CR and LF included) and every Unicode line or paragraph separator becomes a space, every `#` is removed, and the result is trimmed;
  - UUID-prompt path: once the UUID passes the form check, one more question asks for the project's name in the registry, for the comment only — options `skip` and `type the name` (typed as free text). A typed name is cleaned as on the list path and written `  # <name>`; it is never used to resolve or look up anything. `skip` writes `  # the project's UUID from the server's project registry`.
- **Insertion.** An existing `mode: fs-native` is replaced in place; with no `mode` key, `mode` goes directly after `prefix`, or first when there is no `prefix`. An existing `project` line — value and comment — is replaced in place, so the file never carries the key twice; otherwise `project` goes directly after `mode`. A new file carries no `prefix`; an existing `prefix` is kept.

## §4 ID allocation

- Setup allocates no ID and creates no ticket. The server allocates IDs at create time from the registry-configured prefix, so the `prefix` key affects nothing in this mode and setup does not ask it.

## §5 Doctor

- `--check`'s check 2 ([check.md](check.md) §3) in this mode: the project's form, then one round-trip to the connector. It is the doctor's only server call; it looks no project up and never calls `pipeline_list_projects`.
- **Form.** With no `project` key, check 1 reported it and this line covers the connector alone. Otherwise the value gets §3's form check. A value that fails it is the config error of [`../../flow/references/storage.md`](../../flow/references/storage.md) §Mode detection, reported here once with that contract's substance: `project '<value>' is not a UUID — replace it by hand with the registry UUID from the server's Manage Projects page (advanced.md, Storage mode and the personal server)`. A re-run of setup stops on such a value rather than rewriting it, so the fix is the hand edit.
- **Connector.** The skill body's connector check (Process step 5, item 1), with its per-runtime presence rule: present in the session → call it once, with no arguments; absent → no call. It runs whatever the form check found, since it takes no project. It is a doctor round-trip, not mode detection.
- **Line.** Both pass → `ok storage: server-native — project UUID form ok (not looked up); connector answered (doctor round-trip)`. Otherwise one `FAIL storage:` line naming each failed part, joined with `; `, each with its fix:
  - the form failure above;
  - connector absent → `connector not in this session — install it (advanced.md, Storage mode and the personal server)`;
  - an error or timeout → `connector did not answer the doctor round-trip — check its server URL and token`.

## §6 Test form

- **Which form.** Always the flat `test:` block — the skill body's Process step 5, items 4–5 — whatever the workspace shape. A ticket row carries no `repos:` ([`../../close-stage/references/storage-server.md`](../../close-stage/references/storage-server.md) §2), so the test checkpoint's entry selection ([test-preflight.md](../../close-stage/references/test-preflight.md), "Entry selection") never selects a `test.repos` entry: setup asks no per-repo question and writes no `test.repos` entry.
- **Multi-repo proposal.** The root run usually detects no `test.url`, so items 4–5 propose from the per-child documents. When exactly one child whose directory name passes the close stage's key rule ([test-preflight.md](../../close-stage/references/test-preflight.md), "Entry selection") detected a `test.url`, propose that URL, and `cd <child> && <its test.start>` when that child's `test.start` is set — the flat block launches from the project root, not from the child. Zero, or two or more such children → no default: null, never a guess.
- **Doctor shape lines.** `--check`'s check 3 ([check.md](check.md) §3) prints these in this mode. The flat block is present when the `test:` block holds at least one flat key (`url`, `start`, `start_timeout`, `auth`, `driver`, `feature_map`):
  - `test.repos` and no flat block → `FAIL test: test.repos is never selected in this mode — ticket rows carry no repos:; declare the flat test.url / test.start (re-run /feature:setup)`;
  - `test.repos` and a flat block → `-- test: test.repos entries are never selected in this mode — the flat block is what the test checkpoint reads`.

  Any other shape prints no shape line.
