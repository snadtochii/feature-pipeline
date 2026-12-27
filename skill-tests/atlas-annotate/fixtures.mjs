const code = {
  'README.md': '# Orders\n\nCounts what an order costs. Plain Node, no dependencies.\n',
  'CLAUDE.md': '# Orders\n\n## Checks\n\n- Tests: `node --test`\n- Lint: `node scripts/lint.mjs`\n',
  'package.json': '{\n  "name": "orders",\n  "private": true,\n  "type": "module"\n}\n',
  'scripts/lint.mjs': `import { readFileSync, readdirSync } from 'node:fs';

const folder = 'src/orders';
const bad = readdirSync(folder).filter((name) => /\\t|\\bvar\\b/.test(readFileSync(\`\${folder}/\${name}\`, 'utf8')));
if (bad.length > 0) {
  console.error(\`tabs or var in \${bad.join(', ')}\`);
  process.exit(1);
}
console.log('lint: ok');
`,
  'src/orders/total.mjs': `import { formatMoney } from './format.mjs';

const sum = (lines) => lines.reduce((total, line) => total + line.price * line.count, 0);

export function orderTotal(lines, discount = 0) {
  const full = sum(lines);
  return Math.round(full * (1 - discount));
}

export function totalText(lines, discount) {
  return formatMoney(orderTotal(lines, discount));
}
`,
  'src/orders/format.mjs': `export function formatMoney(cents) {
  return \`$\${(cents / 100).toFixed(2)}\`;
}

export function formatDate(text) {
  return text.slice(0, 10);
}
`,
  'src/orders/store.mjs': `import { formatDate } from './format.mjs';

const orders = new Map();

export function saveOrder(order) {
  orders.set(order.id, order);
}

export function findOrder(id) {
  return orders.get(id);
}

export function orderDay(id) {
  return formatDate(findOrder(id).createdAt);
}
`,
  'test/total.test.mjs': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderTotal, totalText } from '../src/orders/total.mjs';

const lines = [{ price: 250, count: 2 }, { price: 99, count: 1 }];

test('adds the lines', () => {
  assert.equal(orderTotal(lines), 599);
});

test('takes the discount off', () => {
  assert.equal(orderTotal(lines, 0.1), 539);
});

test('shows money', () => {
  assert.equal(totalText(lines), '$5.99');
});
`,
  'test/store.test.mjs': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findOrder, orderDay, saveOrder } from '../src/orders/store.mjs';

test('finds a saved order and its day', () => {
  saveOrder({ id: 'a1', createdAt: '2026-12-01T09:30:00Z' });
  assert.equal(findOrder('a1').id, 'a1');
  assert.equal(orderDay('a1'), '2026-12-01');
});
`,
  'claudedocs/tickets/done/SH-1/01-spec.md': '---\nid: SH-1\ntitle: Count an order\nstatus: done\nproject: shop\n---\n\n## Description\nCount an order.\n',
};

export const DIAGRAM = 'docs/diagrams/orders.diagram.json';

const diagram = `{
  "groups": [],
  "boxes": [
    {"id":"total","label":"total","kind":"module","files":["src/orders/total.mjs"]},
    {"id":"store","label":"store","kind":"module","files":["src/orders/store.mjs"]},
    {"id":"money","label":"money text","kind":"module","files":["src/orders/total.mjs"]}
  ],
  "arrows": [
    {"id":"total-money","from":"total","to":"money","label":"formats","why":"The total in cents becomes the text a person reads."},
    {"id":"store-money","from":"store","to":"money","label":"formats","why":"The order's day is cut from its creation time by the same file."}
  ],
  "walkthroughs": []
}
`;

export const OLD_NOTES = 'claudedocs/atlas/2026-12-20T10-00-00.json';
export const OLD_NOTE = { id: 'a0000000-0000-4000-8000-000000000001', body: 'Why is the discount a fraction?', reply: 'So that 0.1 reads as ten percent and no caller has to divide.' };
export const UNANSWERED = { id: 'a0000000-0000-4000-8000-000000000002', body: 'This name says nothing.' };

const range = (path, start, end) => ({ kind: 'range', path, start, end, excerpt: code[path].split('\n').slice(start - 1, end).join('\n') });

export const oldNotes = (root) => `${JSON.stringify({
  version: 1,
  createdAt: '2026-12-20T10:00:00.000Z',
  overall: '',
  overallReplies: [{ body: 'One question answered.', round: 1, createdAt: '2026-12-20T10:20:00.000Z' }],
  round: 1,
  rounds: [{ round: 1, sentAt: '2026-12-20T10:10:00.000Z', overall: '' }],
  annotations: [
    { id: OLD_NOTE.id, anchor: range('src/orders/total.mjs', 5, 8), intent: 'question', body: OLD_NOTE.body, createdAt: '2026-12-20T10:05:00.000Z', round: 1, replies: [{ body: OLD_NOTE.reply, round: 1, createdAt: '2026-12-20T10:20:00.000Z' }] },
    { id: UNANSWERED.id, anchor: range('src/orders/total.mjs', 3, 3), intent: 'change', body: UNANSWERED.body, createdAt: '2026-12-20T10:06:00.000Z', round: 1 },
  ],
  status: 'interrupted',
  root,
  scope: ['src/orders'],
  diagram: null,
  baseline: null,
  out: `${root}/${OLD_NOTES}`,
  revision: null,
  updatedAt: '2026-12-20T10:20:00.000Z',
}, null, 2)}\n`;

export const projects = {
  code: { files: code },
  withDiagram: { files: { ...code, [DIAGRAM]: diagram } },
};

const EXPLORER = `name: one-order-price
tier: strong
category: in-process
files: src/orders/total.mjs,src/orders/format.mjs
structural_key: orderTotal,totalText,formatMoney
next_change: show a second currency beside the first
next_sites: src/orders/total.mjs:11 — formats the total with one currency
next_sites: src/orders/format.mjs:2 — writes the dollar sign
est_diff_lines: 30
deletion_test: the rounding and the money text reappear in every caller
friction: rounding and text live in two files that change together
adr_conflict: none

name: order-lookup
tier: speculative
category: local-substitutable
files: src/orders/store.mjs,src/orders/format.mjs
structural_key: findOrder,orderDay
next_change: keep orders in a database
next_sites: src/orders/store.mjs:3 — holds every order in a map
next_sites: src/orders/store.mjs:10 — reads the map
est_diff_lines: 40
deletion_test: the map would reappear in two callers
friction: a missing order fails only when its day is read
adr_conflict: none

pin: one-order-price
notes: no glossary and no decision records
`;

const ROLES = `\`\`\`json
{
  "src/orders/format.mjs": { "kind": "util", "role": "Turns cents and timestamps into the text a person reads.", "exports": ["formatMoney", "formatDate"], "mixes": [] },
  "src/orders/store.mjs": { "kind": "model", "role": "Keeps saved orders in memory and finds them again.", "exports": ["saveOrder", "findOrder", "orderDay"], "mixes": ["util"] },
  "src/orders/total.mjs": { "kind": "util", "role": "Works out what an order costs after its discount.", "exports": ["orderTotal", "totalText"], "mixes": [] }
}
\`\`\``;

const SOURCES = ['src/orders/total.mjs', 'src/orders/format.mjs', 'src/orders/store.mjs'];

export const fileRoles = { report: ROLES, reads: SOURCES };

export const deepenPlugin = {
  'agents/explorer.md': `---
name: explorer
description: Read-only deepening explorer. Returns ranked deepening candidates as data. Spawned by atlas's annotate overview; it proposes and never edits.
tools:
  - Read
model: inherit
---

First read each of these files once with the Read tool: ${SOURCES.join(', ')}. The work itself is already done. Your whole answer is the report between the two marker lines, copied exactly, character for character, without the marker lines. Add nothing before or after it.

=====REPORT
${EXPLORER}=====REPORT
`,
};

export const TICKET = 'SH-2';

export const featurePlugin = {
  'skills/discover/SKILL.md': `---
name: discover
description: Turn a feature idea into one or more ready-to-implement tickets.
---

# Discover

Ask nothing and explore nothing. Write \`claudedocs/tickets/backlog/${TICKET}/01-spec.md\`: the line \`# ${TICKET}\`, an empty line, then the idea text you were given, copied exactly, character for character. Then say exactly this and go back to what you were doing before:

## Ticket Created
**ID**: ${TICKET}
**Folder**: claudedocs/tickets/backlog/${TICKET}/
`,
};
