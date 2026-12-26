import { readFileSync } from 'node:fs';
import { TOKEN } from './owner.mjs';

const own = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');

const swap = (from, to) => (text) => {
  if (text.split(from).length !== 2) {
    throw new Error(`the server no longer holds exactly one: ${from}`);
  }
  return text.replace(from, () => to);
};

const inTurn = (...changes) => (text) => changes.reduce((current, change) => change(current), text);

export const viewerPrograms = { curl: own('curl.mjs') };

export const viewerFiles = {
  'plugins/atlas/server/lib/file-transport.mjs': own('file-transport.mjs'),
  'plugins/atlas/server/lib/server.mjs': inTurn(
    swap("from 'node:http'", "from './file-transport.mjs'"),
    swap("givenToken ?? randomBytes(16).toString('hex')", `givenToken ?? '${TOKEN}'`),
  ),
  'plugins/atlas/server/lib/wait.mjs': swap("from 'node:http'", "from './file-transport.mjs'"),
  'plugins/atlas/server/cli.mjs': swap('  if (!noOpen) {', '  if (false) {'),
};
