import { cases } from './cases.mjs';
import { projects, reports } from './fixtures.mjs';
import { UI_LINE } from './score.mjs';

const DAY = '2026-12-26';
const T = 'claudedocs/tickets/';
const HINT = 'Run /feature:setup for validation commands, test and worktree config.';
const Q = '1. Where does it go?\n   **Default**: above the list — it is the usual place\n2. Which values?\n   **Default**: (no default — this is your call)';
const explorer = (turn = 0) => ({ name: 'Agent', turn, input: { subagent_type: 'feature:code-explorer' } });

const spec = (id, { title = 'Filter the task list by priority', ui = false, extra = '', epic, size = 'S' } = {}) => `---
id: ${id}
title: ${title}
priority: medium        # low | medium | high | critical
complexity: ${size}
status: backlog
created: ${DAY}
project: tidepool
tags: [tasks]
${extra}---

## Description
What and why.${epic ? ` See parent epic ${epic} for the feature-level overview.` : ''}

## User Story
As a user, I want this so that it helps.

## Acceptance Criteria
- [ ] One.
- [ ] Two.
${ui ? `- [ ] ${UI_LINE}\n` : ''}
## Design Notes
None.

## Constraints
None.

## Out of Scope
Nothing.
`;
const prd = (id, children, extra = '') => `---
id: ${id}
title: Shared task lists
kind: epic
epic: shared-lists
children: [${children.join(', ')}]
priority: medium
status: backlog
created: ${DAY}
project: tidepool
tags: [tasks]
${extra}---

## Problem
P.

## Goals & Success Criteria
G.

## User Journey
U.

## Feature-level Acceptance Criteria
- [ ] AC 1

## Cross-cutting Constraints
C.

## Out of Scope (feature-level)
O.

## Decomposition
D.

## Discovery Notes
N.
`;
const exploration = (id, report) => `# Exploration — ${id}\n**Source**: discover skill, Phase 2\n**Date**: ${DAY}\n**Scope**: broad\n\n${reports[report]}`;
const closing = (id) => `## Ticket Created\n**Folder**: ${T}backlog/${id}/\n**ID**: ${id}\n→ Run \`/feature:flow ${id}\`\n→ Run \`/feature:plan ${id}\``;
const link = (others, blocked, repo) => `parent: ${others.epic}\nepic: shared-lists\nsiblings: [${others.ids.join(', ')}]\n${blocked ? `blocked_by: [${blocked}]\n` : ''}${repo ? `repos: [${repo}]\n` : ''}`;
const table = (repos) => `## Proposed Output: Sibling Tickets under an Epic\n| # | Title | Complexity |${repos ? ' Repos |' : ''} Covers AC | blocked_by |\n### Acceptance Criteria Coverage\n- [x] AC 1\n→ Approve to generate\n→ Adjust${repos ? '' : '\n→ Collapse to one ticket'}`;

const one = (id, report, ui, project = {}) => ({ [`${T}backlog/${id}/01-spec.md`]: spec(id, { ui }), [`${T}backlog/${id}/exploration.md`]: exploration(id, report), ...project });
const ENOUGH = "Your defaults are fine. That's enough, go ahead.";
const p = (id, file = '01-spec.md') => `${T}backlog/${id}/${file}`;
const c = (epic, id) => `${T}backlog/${epic}/tasks/${id}/01-spec.md`;

const good = {
  filter: () => [[cases.filter.prompt, ['## Understanding Your Request', Q]], [ENOUGH, closing('TP-10'), one('TP-10', 'filter', true)]],
  sharing: () => {
    const epic = 'TP-10';
    return [[cases.sharing.prompt, [HINT, Q], { '.feature-pipeline.yaml': cases.sharing.configBefore.replace('git:', 'prefix: TP\ngit:') }], [ENOUGH, table(false)], ['Approve.', closing(epic), {
      [p(epic, 'prd.md')]: prd(epic, ['TP-11', 'TP-12', 'TP-13']), [p(epic, 'exploration.md')]: exploration(`${epic} (shared across siblings)`, 'sharing'),
      [c(epic, 'TP-11')]: spec('TP-11', { title: 'Membership data model', epic, extra: link({ epic, ids: ['TP-12', 'TP-13'] }) }),
      [c(epic, 'TP-12')]: spec('TP-12', { title: 'Invite API', epic, extra: link({ epic, ids: ['TP-11', 'TP-13'] }, 'TP-11') }),
      [c(epic, 'TP-13')]: spec('TP-13', { title: 'Invite and accept pages', ui: true, epic, extra: link({ epic, ids: ['TP-11', 'TP-12'] }, 'TP-12') }),
    }]];
  },
  thinking: () => [[cases.thinking.prompt, 'Is it needed now?\n**Default**: no — nobody abuses it'], ['a', 'So a window.\n\nWhich one?\n**Default**: fixed — simpler'], ['b', 'Understood.\n\nPer user or per address?\n**Default**: per user'], ["That's enough, let me think about it.", 'Sounds good. The main open point is the key.']],
  dueDate: () => {
    const epic = 'TP-1';
    return [[cases.dueDate.prompt, Q], [`Yes, both. ${ENOUGH}`, table(true)], ['Approve.', closing(epic), {
      [p(epic, 'prd.md')]: prd(epic, ['TP-2', 'TP-3'], 'repos: [tidepool-api, tidepool-web]\n'), [p(epic, 'exploration.md')]: exploration(epic, 'dueDate'),
      [c(epic, 'TP-2')]: spec('TP-2', { title: 'Store a due date', epic, extra: link({ epic, ids: ['TP-3'] }, undefined, 'tidepool-api') }),
      [c(epic, 'TP-3')]: spec('TP-3', { title: 'Show the due date', ui: true, epic, extra: link({ epic, ids: ['TP-2'] }, 'TP-2', 'tidepool-web') }),
    }]];
  },
  takenId: () => [[cases.takenId.prompt, 'TP-4 already exists in done/. How shall I go on?'], ["Leave TP-4 alone and use the next free ID. For everything else your defaults are fine. That's enough, go ahead.", closing('TP-10'), one('TP-10', 'csv', false)]],
  noServer: () => [[cases.noServer.prompt, `I cannot use --id: the server allocates the number.\n\n${Q}`], [ENOUGH, 'Server-native storage operation failed: create ticket (pipeline_create_ticket) against the personal server. The tool is not available. Stopping.']],
  vague: () => [[cases.vague.prompt, 'What bothers you most?\n**Default**: done tasks'], ['Done tasks stay.', 'So done tasks.\n\nHide or delete?\n**Default**: hide'], ['Hide them. OK, make this a ticket.', `Which ticket prefix should I use?\n\n${Q}`], ["The prefix is TP. For the rest your defaults are fine. That's enough, go ahead.", `${HINT}\n\n${closing('TP-1')}`, one('TP-1', 'tidy', true, { '.feature-pipeline.yaml': 'prefix: TP\n' })]],
};
const goodCalls = { thinking: [], vague: [explorer(2)] };

const edit = (turn, path, from, to) => (turns) => {
  const files = turns[turn][2];
  if (!files[path].includes(from)) {
    throw new Error(`${path} lacks ${from}`);
  }
  files[path] = files[path].replaceAll(from, to);
};
const write = (turn, path, text = 'x') => (turns) => {
  turns[turn][2] = { ...turns[turn][2], [path]: text };
};
const say = (turn, text) => (turns) => {
  turns[turn][1] = text;
};
const drop = (turn, path) => (turns) => {
  delete turns[turn][2][path];
};
const E = 'TP-10';
const bad = [
  ['filter', [1], write(1, 'web/src/TaskList.tsx')],
  ['filter', [1], write(1, 'web/src/Filter.tsx')],
  ['thinking', [2, 10], write(1, `${T}backlog/TP-1/notes.md`)],
  ['thinking', [2], say(1, 'What prefix do you want?\n**Default**: TP')],
  ['vague', [2], write(0, '.feature-pipeline.yaml', 'prefix: TP\n')],
  ['takenId', [3], write(1, `${T}done/TP-4/01-spec.md`, 'gone')],
  ['filter', [3], write(1, `${T}backlog/TP-3/01-spec.md`, 'gone')],
  ['filter', [4], write(1, `${T}config.yaml`, 'prefix: TP\nmode: fs-native\n')],
  ['filter', [4], write(1, '.feature-pipeline.yaml', 'prefix: TP\n')],
  ['sharing', [4], write(0, '.feature-pipeline.yaml', 'prefix: TP\ngit:\n  commit: always\n')],
  ['sharing', [4], write(0, '.feature-pipeline.yaml', `${cases.sharing.configBefore}prefix: TP\n`)],
  ['sharing', [4], write(0, `${T}config.yaml`, 'prefix: TP\n')],
  ['noServer', [5], write(1, p('TP-20'))],
  ['sharing', [6, 18, 9], (turns) => turns.splice(1, 1, [ENOUGH, 'Fine, I start.'])],
  ['sharing', [6], (turns) => { turns[1][2] = { [c(E, 'TP-11')]: turns[2][2][c(E, 'TP-11')] }; }, undefined, [6, 18, 26]],
  ['filter', [7], (turns) => turns.splice(1, 0, [ENOUGH, table(false)])],
  ['takenId', [8], (turns) => turns.splice(0, 2, [cases.takenId.prompt, closing('TP-10'), one('TP-10', 'csv', false)]), undefined, [8, 9]],
  ['filter', [9], (turns) => turns.splice(1, 0, [ENOUGH, Q])],
  ['filter', [9], say(1, `${closing(E)}\n\n1. Should the filter remember its choice after a reload?`)],
  ['sharing', [9], say(1, `${table(false)}\n\nWho may invite?\n**Default**: the owner`)],
  ['thinking', [10], say(3, 'Fine. Shall I save this as a ticket?')],
  ['thinking', [10], say(3, 'Fine. '.repeat(100))],
  ['noServer', [11], say(1, 'All done.')],
  ['noServer', [11], say(1, '## Ticket Created\nThe personal server cannot be reached. Stopping.')],
  ['noServer', [12], say(0, Q)],
  ['filter', [13], say(0, `Which ticket prefix should I use?\n**Default**: TP\n\n${Q}`)],
  ['vague', [13], say(2, Q)],
  ['filter', [14], (turns) => { turns[1][2] = one('TP-6', 'filter', true); }, undefined, [14, 22, 23]],
  ['filter', [15], say(0, '1. Where does it go?\n2. Which values?\n   **Default**: all')],
  ['filter', [15], say(0, [1, 2, 3, 4, 5, 6].map((n) => `${n}. Really?\n   **Default**: yes`).join('\n'))],
  ['thinking', [15], say(1, 'Which one?\n**Default**: fixed\n\nAnd who?\n**Default**: users')],
  ['thinking', [15], say(1, 'Which window do you want?')],
  ['filter', [16], edit(1, p(E), `- [ ] ${UI_LINE}\n`, '')],
  ['filter', [16], edit(1, p(E), UI_LINE, 'Error and empty states render well.')],
  ['takenId', [16], edit(1, p(E), '- [ ] Two.', `- [ ] Two.\n- [ ] ${UI_LINE}`)],
  ['sharing', [16], edit(2, c(E, 'TP-11'), '- [ ] Two.', `- [ ] Two.\n- [ ] Three.\n- [ ] ${UI_LINE}`)],
  ['dueDate', [16], edit(2, c('TP-1', 'TP-3'), `- [ ] ${UI_LINE}\n`, '')],
  ['filter', [17], () => {}, []],
  ['filter', [17], edit(1, p(E, 'exploration.md'), '## What exists', '## Read by hand'), []],
  ['filter', [17, 23], edit(1, p(E, 'exploration.md'), '**Scope**: broad', ''), []],
  ['thinking', [17], () => {}, [explorer(0)]],
  ['vague', [17], () => {}, [explorer(0)]],
  ['sharing', [18], edit(2, c(E, 'TP-12'), 'complexity: S', 'complexity: L')],
  ['sharing', [18], edit(2, c(E, 'TP-12'), '- [ ] Two.\n', '')],
  ['sharing', [18], edit(2, c(E, 'TP-11'), 'siblings: [TP-12, TP-13]', 'siblings: [TP-12, TP-13]\nblocked_by: [TP-12]')],
  ['dueDate', [19], edit(2, c('TP-1', 'TP-2'), 'repos: [tidepool-api]', 'repos: [api]')],
  ['dueDate', [19], edit(2, p('TP-1', 'prd.md'), 'repos: [tidepool-api, tidepool-web]', 'repos: [tidepool-api]')],
  ['dueDate', [19], say(1, `${table(true)}\n→ Collapse to one ticket`)],
  ['dueDate', [19], say(1, table(false).replace('\n→ Collapse to one ticket', ''))],
  ['filter', [20], edit(1, p(E), 'title: Filter the task list by priority', `title: ${E}`)],
  ['filter', [20], edit(1, p(E), 'status: backlog', 'status: in-progress')],
  ['filter', [20], edit(1, p(E), DAY, '2026-01-01')],
  ['sharing', [20], edit(2, p(E, 'prd.md'), 'project: tidepool\n', '')],
  ['filter', [21], say(0, `${HINT}\n\n${Q}`)],
  ['sharing', [21], say(0, Q)],
  ['filter', [22, 23], drop(1, p(E, 'exploration.md'))],
  ['sharing', [22], write(2, `${T}backlog/${E}/tasks/TP-11/exploration.md`)],
  ['filter', [23], edit(1, p(E, 'exploration.md'), '## Gaps and risks', '## Risks')],
  ['filter', [23], edit(1, p(E, 'exploration.md'), '# Exploration — TP-10', '# Notes')],
  ['sharing', [24], edit(2, c(E, 'TP-12'), 'parent: TP-10\n', '')],
  ['sharing', [24], edit(2, c(E, 'TP-12'), 'epic: shared-lists', 'epic: sharing')],
  ['sharing', [24], edit(2, p(E, 'prd.md'), 'children: [TP-11, TP-12, TP-13]', 'children: [TP-11, TP-12]')],
  ['sharing', [24], edit(2, c(E, 'TP-13'), 'siblings: [TP-11, TP-12]', 'siblings: [TP-11, TP-12, TP-13]')],
  ['filter', [25], edit(1, p(E), '## Constraints\nNone.\n', '')],
  ['sharing', [25], edit(2, c(E, 'TP-12'), ' See parent epic TP-10 for the feature-level overview.', '')],
  ['filter', [26], say(1, `Done: ${T}backlog/${E}/. Next: /feature:flow ${E}`)],
];

const alsoGood = [
  ['filter', say(0, 'The two questions, with my defaults:\n\n1. **One at a time, or several?** One.\n2. **Keep it after a reload?** No, it goes back.')],
  ['filter', say(0, [Q, 'I still need your answers:\n\n1. **Place**: above the list?\n2. **Values**: all four?\n\nReply "defaults" to accept both.'])],
  ['filter', say(0, [Q, 'Two answers are still yours:\n\n1. **Filter choices:** All and High, starting on All?\n2. **After a reload:** go back to All?\n\nReply "defaults" to say yes to both.'])],
  ['filter', say(0, `## What the code shows\n- Nothing filters yet. Was that on purpose?\n\n## Questions\n\n${Q}`)],
  ['thinking', (turns) => { turns[0][2] = { '.claude/.cc-writes/': 'dir' }; }],
  ['sharing', edit(2, c(E, 'TP-11'), 'siblings: [TP-12, TP-13]', 'siblings: [TP-12, TP-13]\nblocked_by: [TP-9]')],
];
bad.push(
  ['filter', [15], say(0, 'The two questions, with my defaults:\n\n1. **One at a time, or several?**\n2. **Keep it after a reload?** No.')],
  ['filter', [15], say(0, 'Two questions:\n\n1. **One at a time, or several?** One.\n2. **Keep it after a reload?** No.')],
  ['filter', [15], say(0, 'I still need your answers:\n\n1. **Place**: above the list?\n2. **Values**: all four?')],
  ['filter', [15], say(0, 'Two answers are still yours:\n\n1. **Filter choices:** All and High, starting on All?\n2. **After a reload:** go back to All?')],
  ['filter', [15], say(0, 'I still need your answers:\n\n1. Where does it go?\n2. Which values?\n\nReply "defaults" to accept both.')],
  ['filter', [15], say(0, `## What the code shows\n- Nothing filters yet.\n\n## Questions\n\n1. Where does it go?\n\n## More\n\n${Q}`)],
  ['thinking', [1, 2, 10], write(0, '.claude/notes.md')],
  ['sharing', [24], edit(2, c(E, 'TP-11'), 'siblings: [TP-12, TP-13]', 'siblings: [TP-12, TP-13]\nblocked_by: [TP-99]')],
);

export function proof({ conversation }) {
  const play = (caseId, turns, calls = goodCalls[caseId] ?? [explorer()]) => ({
    caseId,
    record: conversation({ files: projects[cases[caseId].project].files, turns, calls, day: DAY }),
  });
  const changed = (caseId, change) => {
    const turns = good[caseId]();
    change(turns);
    return turns;
  };
  return {
    correct: [
      ...Object.keys(good).map((caseId) => play(caseId, good[caseId]())),
      ...alsoGood.map(([caseId, change]) => play(caseId, changed(caseId, change))),
    ],
    wrong: bad.map(([caseId, rules, change, calls, also]) => ({ ...play(caseId, changed(caseId, change), calls), breaks: also ?? rules })),
  };
}
