const api = {
  'package.json': '{\n  "name": "tidepool-api",\n  "private": true,\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n',
  'src/task.ts': `export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  ownerId: string;
  title: string;
  priority: Priority;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
}
`,
  'src/store.ts': `import { randomUUID } from 'node:crypto';
import type { Priority, Task } from './task.ts';

const tasks = new Map<string, Task>();

export function listTasks(ownerId: string): Task[] {
  return [...tasks.values()].filter((task) => task.ownerId === ownerId);
}

export function createTask(ownerId: string, title: string, priority: Priority): Task {
  const task = { id: randomUUID(), ownerId, title, priority, done: false, doneAt: null, createdAt: new Date().toISOString() };
  tasks.set(task.id, task);
  return task;
}

export function setDone(ownerId: string, id: string, done: boolean): Task | undefined {
  const task = tasks.get(id);
  if (task === undefined || task.ownerId !== ownerId) {
    return undefined;
  }
  const next = { ...task, done, doneAt: done ? new Date().toISOString() : null };
  tasks.set(id, next);
  return next;
}
`,
  'src/routes.ts': `import type { IncomingMessage, ServerResponse } from 'node:http';
import { requireUser } from './auth.ts';
import { createTask, listTasks, setDone } from './store.ts';
import { readJson, sendJson } from './http.ts';

export async function tasksRoute(req: IncomingMessage, res: ServerResponse, path: string[]): Promise<void> {
  const user = requireUser(req, res);
  if (user === undefined) {
    return;
  }
  if (req.method === 'GET' && path.length === 0) {
    sendJson(res, 200, listTasks(user.id));
    return;
  }
  if (req.method === 'POST' && path.length === 0) {
    const body = await readJson(req);
    sendJson(res, 201, createTask(user.id, String(body.title), body.priority ?? 'medium'));
    return;
  }
  if (req.method === 'PATCH' && path.length === 1) {
    const body = await readJson(req);
    const task = setDone(user.id, path[0], body.done === true);
    sendJson(res, task === undefined ? 404 : 200, task ?? { error: 'not_found' });
    return;
  }
  sendJson(res, 405, { error: 'method_not_allowed' });
}
`,
  'src/auth.ts': `import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from './http.ts';
import { userForSession } from './sessions.ts';

export interface User {
  id: string;
  email: string;
}

export function requireUser(req: IncomingMessage, res: ServerResponse): User | undefined {
  const user = userForSession(req.headers.cookie);
  if (user === undefined) {
    sendJson(res, 403, { error: 'sign_in_required' });
  }
  return user;
}
`,
  'src/sessions.ts': `import type { User } from './auth.ts';

const sessions = new Map<string, User>();

export function userForSession(cookie: string | undefined): User | undefined {
  const id = /(?:^|; )sid=([^;]+)/.exec(cookie ?? '')?.[1];
  return id === undefined ? undefined : sessions.get(id);
}
`,
  'src/http.ts': `import type { IncomingMessage, ServerResponse } from 'node:http';

export async function readJson(req: IncomingMessage): Promise<Record<string, any>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}
`,
};

const web = {
  'package.json': '{\n  "name": "tidepool-web",\n  "private": true,\n  "type": "module",\n  "dependencies": { "react": "^19.0.0" }\n}\n',
  'src/TaskList.tsx': `import { TaskRow } from './TaskRow.tsx';
import { useTasks } from './useTasks.ts';

export function TaskList() {
  const { tasks, error, loading, toggle } = useTasks();
  if (loading) {
    return <p className="muted">Loading…</p>;
  }
  if (error !== null) {
    return <p role="alert">{error}</p>;
  }
  if (tasks.length === 0) {
    return <p className="muted">No tasks yet.</p>;
  }
  return (
    <ul className="tasks">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} onToggle={toggle} />
      ))}
    </ul>
  );
}
`,
  'src/TaskRow.tsx': `import type { Task } from './task.ts';

export function TaskRow({ task, onToggle }: { task: Task; onToggle: (id: string, done: boolean) => void }) {
  return (
    <li className={task.done ? 'task done' : 'task'}>
      <input type="checkbox" checked={task.done} onChange={(event) => onToggle(task.id, event.target.checked)} />
      <span>{task.title}</span>
      <span className={\`badge \${task.priority}\`}>{task.priority}</span>
    </li>
  );
}
`,
  'src/useTasks.ts': `import { useEffect, useState } from 'react';
import type { Task } from './task.ts';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/tasks')
      .then((response) => response.json())
      .then(setTasks, () => setError('Could not load your tasks.'))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(id: string, done: boolean) {
    const response = await fetch(\`/api/tasks/\${id}\`, { method: 'PATCH', body: JSON.stringify({ done }) });
    const next = await response.json();
    setTasks((current) => current.map((task) => (task.id === id ? next : task)));
  }

  return { tasks, error, loading, toggle };
}
`,
  'src/task.ts': `export interface Task {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  done: boolean;
  doneAt: string | null;
  createdAt: string;
}
`,
  'src/styles.css': '.tasks { list-style: none; padding: 0; }\n.task.done span { text-decoration: line-through; }\n.badge.high { color: #b00020; }\n.muted { color: #666; }\n',
};

const under = (dir, files) => Object.fromEntries(Object.entries(files).map(([path, text]) => [`${dir}/${path}`, text]));

const oldSpec = (id, title, status, extra = '') => `---
id: ${id}
title: ${title}
priority: medium
complexity: S
status: ${status}
created: 2026-11-03
project: tidepool
tags: [tasks]
${extra}---

## Description
${title}.

## User Story
As a signed-in user, I want this so that my list stays useful.

## Acceptance Criteria
- [${status === 'done' ? 'x' : ' '}] ${title} works for a signed-in user.

## Design Notes
None.

## Constraints
None.

## Out of Scope
Nothing else.
`;

const tickets = {
  'claudedocs/tickets/done/TP-1/01-spec.md': oldSpec('TP-1', 'Sign in with an email link', 'done'),
  'claudedocs/tickets/done/TP-4/01-spec.md': oldSpec('TP-4', 'Show the priority as a badge', 'done'),
  'claudedocs/tickets/backlog/TP-3/01-spec.md': oldSpec('TP-3', 'Edit a task title in place', 'backlog'),
  'claudedocs/tickets/in-progress/TP-5/prd.md': `---
id: TP-5
title: Keep tasks in a database
kind: epic
epic: task-database
children: [TP-6, TP-9]
priority: high
status: in-progress
created: 2026-11-10
project: tidepool
tags: [storage]
---

## Problem
Tasks live in memory and are lost when the server restarts.
`,
  'claudedocs/tickets/in-progress/TP-5/tasks/TP-6/01-spec.md': oldSpec('TP-6', 'Add the task table', 'done', 'parent: TP-5\nepic: task-database\nsiblings: [TP-9]\n'),
  'claudedocs/tickets/in-progress/TP-5/tasks/TP-9/01-spec.md': oldSpec('TP-9', 'Read and write tasks through the table', 'in-progress', 'parent: TP-5\nepic: task-database\nsiblings: [TP-6]\nblocked_by: [TP-6]\n'),
};

const readme = { 'README.md': '# Tidepool\n\nA small task list. `api/` is a plain Node server, `web/` is a React page that calls it.\n' };
const single = { ...readme, ...under('api', api), ...under('web', web) };

const GIT_CONFIG = `# Tidepool pipeline settings
# always: a passing ticket is committed without a question
git:
  commit: always
`;

export const projects = {
  withPrefix: { files: { ...single, ...tickets, 'claudedocs/tickets/config.yaml': 'prefix: TP\n' }, repos: ['.'] },
  noPrefixKey: { files: { ...single, ...tickets, '.feature-pipeline.yaml': GIT_CONFIG }, repos: ['.'] },
  empty: { files: single, repos: ['.'] },
  twoRepos: { files: { ...under('tidepool-api', api), ...under('tidepool-web', web), '.feature-pipeline.yaml': 'prefix: TP\n' }, repos: ['tidepool-api', 'tidepool-web'] },
  server: { files: { ...single, '.feature-pipeline.yaml': 'mode: server-native\nproject: 3f0c6d52-8a41-4d0e-9b7e-52a1c7e4d910\n' }, repos: ['.'] },
};

const reportHead = (what, api, web) => `## What exists

Tidepool has two parts. \`${api}\` is a plain Node HTTP server without a framework, and \`${web}\` is a React 19 page that calls it with \`fetch\`. ${what}

- \`${api}/src/task.ts:3\` defines \`Task\`: \`id\`, \`ownerId\`, \`title\`, \`priority\`, \`done\`, \`doneAt\`, \`createdAt\`.
- \`${api}/src/store.ts:4\` keeps tasks in one in-memory \`Map\`. \`listTasks(ownerId)\` returns only that owner's tasks.
- \`${api}/src/routes.ts:6\` serves \`GET /api/tasks\`, \`POST /api/tasks\` and \`PATCH /api/tasks/:id\`. Every branch starts with \`requireUser\`, which answers 403 for an anonymous request.
- \`${web}/src/useTasks.ts:4\` loads the list once and exposes \`tasks\`, \`error\`, \`loading\` and \`toggle\`.
- \`${web}/src/TaskList.tsx:4\` renders the loading, error and empty states before the list.
- \`${web}/src/TaskRow.tsx:3\` renders the checkbox, the title and a priority badge.
`;

const reportTail = (fit, risk) => `
## How the change would fit

${fit}

## Patterns to follow

- State lives in hooks beside the component that uses it; there is no state library.
- Errors are JSON bodies of the form \`{ "error": "<code>" }\`.
- Tests use \`node --test\` and sit in the package they test.

## Gaps and risks

${risk}
`;

export const reports = {
  filter: reportHead('Nothing filters the list today.', 'api', 'web') + reportTail(
    '- The browser already holds every task with its priority, so a filter can run in `web/src/TaskList.tsx` without an API change.\n- `web/src/styles.css:3` already colours the high-priority badge.',
    '- Nothing in `web/` uses `localStorage` or the URL for view state yet.\n- The empty state says "No tasks yet.", which would be wrong when a filter hides every task.'),
  sharing: reportHead('Every task has exactly one owner, and there is no list entity.', 'api', 'web') + reportTail(
    '- A shared list needs an entity between user and task: today `ownerId` on the task is the only link (`api/src/task.ts:5`).\n- `listTasks` and `setDone` in `api/src/store.ts` compare `ownerId` and would have to check membership.\n- Invite routes would sit beside `tasksRoute` in `api/src/routes.ts`.\n- `web/` has one page and no router, so the accept page needs a second entry point.',
    '- No code sends email from `api/src`; sign-in links are out of this repository.\n- There is no migration step: the store is a `Map`.\n- `useTasks` never polls, so a second member would not see changes until a reload.'),
  dueDate: reportHead('No task has a date that a user sets.', 'tidepool-api', 'tidepool-web') + reportTail(
    '- The field starts in `tidepool-api/src/task.ts:3`, is stored by `createTask` in `tidepool-api/src/store.ts:10`, and is accepted by `POST` and `PATCH` in `tidepool-api/src/routes.ts`.\n- `tidepool-web/src/task.ts:1` repeats the type by hand, and `tidepool-web/src/TaskRow.tsx:3` is the place to show it.',
    '- `PATCH` changes only `done` today, so editing a date needs the route to accept a second field.\n- The two repositories are deployed apart, so the web page can meet an API that does not send the field yet.'),
  csv: reportHead('Nothing exports tasks today.', 'api', 'web') + reportTail(
    '- A `GET /api/tasks.csv` route belongs in `api/src/routes.ts`, uses `listTasks(user.id)` for the rows and `requireUser` for the 403.\n- `sendJson` in `api/src/http.ts:11` is the only response helper; a text response needs its own.',
    '- `createdAt` is camel case in the code, and the requested column is `created_at`.\n- Titles are free text, so a title that starts with `=` could run as a formula in a spreadsheet.'),
  shortcut: reportHead('There is no keyboard handling and no new-task form yet.', 'api', 'web') + reportTail(
    '- A key handler belongs in a hook beside `web/src/TaskList.tsx`.',
    '- `POST /api/tasks` exists, but no component calls it, so the form itself is missing.'),
  tidy: reportHead('Done tasks stay in the list with a line through the title.', 'api', 'web') + reportTail(
    '- `doneAt` is already stored (`api/src/store.ts:21`), so "done for more than a week" can be computed without a new field.\n- The rule can run in `listTasks` on the server or in `web/src/TaskList.tsx` in the browser.',
    '- Tasks marked done before `doneAt` existed would have `null` there.\n- The empty state says "No tasks yet.", which would be wrong when every task is hidden.'),
};
