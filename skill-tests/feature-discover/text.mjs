const SKILL = 'SKILL.md';
const FILES = 'references/storage-fs.md';
const SERVER = 'references/storage-server.md';
const SIBLINGS = 'references/multi-sibling.md';
const REPOS = 'references/multi-repo.md';
const EXPLORATION = 'references/exploration-mode.md';
const TASK = 'templates/task.md';

export const text = {
  folder: 'plugins/feature/skills/discover',
  statements: {
    1: [
      [SKILL, /\*\*No implementation\*\* — this skill discovers and documents/],
    ],
    2: [
      [SKILL, /skip this phase entirely for now\*\*: no directories, no project-config write, no prefix prompt, no ticket-store writes/],
      [SKILL, /An exploration session that ends with no ticket must leave the project\'s ticket store untouched/],
      [EXPLORATION, /run the deferred Phase 0 infrastructure setup/],
    ],
    3: [
      [FILES, /never silently overwrite or proceed/],
      [FILES, /Never delete a folder that predates this run/],
    ],
    4: [
      [FILES, /keeping every other line byte for byte/],
      [FILES, /directly above its first top-level key line/],
      [FILES, /No second config file is created/],
    ],
    5: [
      [SERVER, /Discover never writes files under `claudedocs\/tickets\/` to compensate/],
      [SKILL, /config-error and unknown-value handling per that contract/],
    ],
    6: [
      [SKILL, /shown before any tickets are created/],
      [SIBLINGS, /\*\*before creating any tickets\*\*/],
      [SIBLINGS, /Iterate with the user until they approve, adjust, or collapse/],
    ],
    7: [
      [SKILL, /Do not show a checkpoint UI/],
    ],
    8: [
      [FILES, /warn the user and pause for explicit confirmation/],
    ],
    9: [
      [SKILL, /"that\'s enough" or "let\'s move on", proceed to scope assessment/],
    ],
    10: [
      [EXPLORATION, /end with a one-line acknowledgment and no artifact/],
      [EXPLORATION, /never proactively ask "should we save this or leave it\?"/],
      [SKILL, /exploration mode may end without a ticket/],
    ],
    11: [
      [SERVER, /A failed or unavailable pipeline tool stops the skill/],
    ],
    12: [
      [SERVER, /If `--id` was passed, reject it \*\*now\*\*/],
    ],
    13: [
      [FILES, /\*\*The project config holds `prefix`\*\* — use it/],
      [FILES, /infer it from the `<PREFIX>-<N>` ticket folder names/],
      [FILES, /ask the user for a \*\*ticket prefix\*\*/],
    ],
    14: [
      [FILES, /Scan the \*\*entire\*\* `claudedocs\/tickets\/` tree recursively/],
      [FILES, /allocate from `max \+ 1`/],
    ],
    15: [
      [SKILL, /Ask 3-5 questions at a time/],
      [SKILL, /\*\*Default\*\*: <your proposed answer>/],
      [SKILL, /\*\*Default\*\*: \(no default — this is your call\)/],
      [EXPLORATION, /\*\*one at a time\*\*/],
      [EXPLORATION, /Every question still leads with a recommended default/],
    ],
    16: [
      [SKILL, /> Error, empty and disabled states render at desktop and mobile width\./],
      [SKILL, /A ticket with no rendered surface gets no UI-states criterion/],
      [SIBLINGS, /in \*\*every\*\* UI-facing child and in no child without a rendered surface/],
    ],
    17: [
      [SKILL, /Spawn a `feature:code-explorer` subagent/],
      [EXPLORATION, /defer the Phase 2 explorer spawn/],
    ],
    18: [
      [SIBLINGS, /Every gathered acceptance criterion is assigned to at least one child/],
      [SIBLINGS, /No child is complexity L or XL/],
      [SIBLINGS, /First child has no `blocked_by`/],
      [SIBLINGS, /at least 2 acceptance criteria/],
      [SIBLINGS, /Total children: 2-7/],
    ],
    19: [
      [SKILL, /a ticket that would name 2\+ repos is N>1 whatever the signals/],
      [REPOS, /exact on-disk names/],
      [REPOS, /Child spec — exactly one repo/],
      [REPOS, /the union of the children\'s repos/],
      [REPOS, /Never write `repos: \[\]` or omit the field/],
      [SIBLINGS, /omit the Collapse option/],
      [SIBLINGS, /`Repos` column appears only in a multi-repo/],
    ],
    20: [
      [SKILL, /\*\*`title` is descriptive, never the bare `<ID>`\*\*/],
      [FILES, /\*\*`status` is written as `backlog`\*\*/],
      [FILES, /canonical epic schema — fill in \*every\* frontmatter field/],
      [FILES, /canonical task schema — fill in \*every\* frontmatter field/],
    ],
    21: [
      [FILES, /After case 2 or 3, print one line: `Run \/feature:setup/],
    ],
    22: [
      [FILES, /backlog\/<TICKET-ID>\/01-spec\.md` using/],
      [FILES, /backlog\/<TICKET-ID>\/exploration\.md`/],
      [FILES, /<EPIC-ID>\/prd\.md` using/],
      [FILES, /one file at the epic level/],
      [FILES, /tasks\/<CHILD-ID>\/01-spec\.md` using/],
    ],
    23: [
      [FILES, /# Exploration — <TICKET-ID>/],
      [FILES, /full Phase 2 explorer output verbatim/],
      [SKILL, /full explorer output\*\*/],
    ],
    24: [
      [FILES, /`parent: <EPIC-ID>`/],
      [FILES, /`epic: <epic-slug>` — same slug/],
      [FILES, /`siblings: \[<other-CHILD-IDs>\]`/],
      [FILES, /`blocked_by: \[<CHILD-ID>, \.\.\.\]`/],
      [FILES, /`kind: epic`/],
      [FILES, /`children: \[<CHILD-1-ID>/],
      [FILES, /never as commented placeholders/],
    ],
    25: [
      [TASK, /reference the parent epic for full context/],
      [TASK, /reference siblings by ID where relevant/],
      [TASK, /## Out of Scope/],
    ],
    26: [
      [FILES, /→ Run `\/feature:flow <TICKET-ID>`/],
      [FILES, /→ Run `\/feature:plan <TICKET-ID>`/],
      [FILES, /→ Start the first child: \/feature:flow <CHILD-1-ID>/],
      [FILES, /→ Or plan first: \/feature:plan <CHILD-1-ID>/],
    ],
  },
};
