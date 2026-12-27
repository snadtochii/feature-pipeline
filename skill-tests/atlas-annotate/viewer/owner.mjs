import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ask, mailboxOf } from './file-transport.mjs';

export const TOKEN = '5e1f7a0c9b3d4826a1c0f4e7d2b86539';

const lineRange = (text, start, end) => text.split('\n').slice(start - 1, end).join('\n');

export function viewerOf(project) {
  const folder = mailboxOf(project);
  const has = (name) => existsSync(join(folder, name));
  const call = async (method, path, body) => {
    const answer = await ask({ method, url: `http://127.0.0.1:4187${path}`, headers: { 'x-atlas-token': TOKEN }, body: JSON.stringify(body), folder });
    if (answer?.status !== 200) {
      throw new Error(`the viewer answered ${method} ${path} with ${answer?.status}: ${answer?.body}`);
    }
    return JSON.parse(answer.body);
  };
  const withUnsent = async ({ notes = [], overall }) => {
    const { session } = await call('GET', '/api/session');
    return { overall: overall ?? session.overall, annotations: [...session.annotations, ...notes] };
  };
  return {
    isWaiting: () => has('open') && has('waiting') && !has('closed'),
    isOpen: () => has('open') && !has('closed'),
    isClosed: () => has('closed'),
    draft: async (edits) => call('PUT', '/api/session', await withUnsent(edits)),
    send: async (edits) => call('POST', '/api/submit', await withUnsent(edits)),
    finish: async () => call('POST', '/api/finish', await withUnsent({})),
    finishDiagram: async () => call('POST', '/api/finish', {}),
    cancel: async () => call('POST', '/api/cancel', await withUnsent({})),
    editDiagram: async (change) => {
      const { document } = await call('GET', '/api/diagram');
      return call('PUT', '/api/diagram', { document: change(structuredClone(document)) });
    },
    range: (path, start, end) => ({ kind: 'range', path, start, end, excerpt: lineRange(readFileSync(join(project, path), 'utf8'), start, end) }),
  };
}

export const savedNotes = (project) => {
  const folder = join(project, 'claudedocs/atlas');
  return existsSync(folder) ? readdirSync(folder).filter((name) => /^[\dT-]+\.json$/.test(name)).map((name) => join(folder, name)) : [];
};
