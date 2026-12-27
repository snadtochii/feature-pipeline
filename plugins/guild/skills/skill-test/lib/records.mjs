import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, writeJson } from './files.mjs';

export const SANDBOX_CHECK = 'sandbox-check';
const SET_ASIDE = 'set-aside.txt';

export const brokenRules = ({ rules }) => Object.keys(rules).filter((rule) => rules[rule] !== 'pass').map(Number);

export function sessionIds(runs) {
  const folder = join(runs, 'sessions');
  return existsSync(folder) ? readdirSync(folder).sort() : [];
}

export function finishedSessions(runs) {
  return sessionIds(runs)
    .filter((id) => !id.startsWith(SANDBOX_CHECK) && existsSync(join(runs, 'sessions', id, 'record.json')) && !existsSync(join(runs, 'sessions', id, SET_ASIDE)))
    .map((id) => {
      const folder = join(runs, 'sessions', id);
      const result = join(folder, 'result.json');
      return { id, folder, record: readJson(join(folder, 'record.json')), result: existsSync(result) ? readJson(result) : undefined };
    })
    .filter(({ record }) => record.stop === '');
}

export function rescore(test, runs) {
  return finishedSessions(runs).map(({ id, folder, record }) => {
    const result = test.score(record, test.cases[record.caseId]);
    writeJson(join(folder, 'result.json'), result);
    const reached = Object.keys(result.rules).length;
    const broken = brokenRules(result).length;
    return `${id}: ${reached - broken} of ${reached} rules kept${broken === 0 ? '' : ` · BROKEN ${JSON.stringify(result.notes)}`}`;
  });
}

const shorten = (value, length) => (value.length > length ? `${value.slice(0, length)}…` : value);

export function conversationText(record, length = 1500) {
  return record.turns.flatMap((turn, index) => [
    `\n######## OWNER ${index + 1}: ${shorten(turn.owner, 300)}`,
    ...record.calls.filter((call) => call.turn === index).map((call) => {
      const what = call.input.command ?? call.input.file_path ?? call.input.pattern ?? call.input.description ?? JSON.stringify(call.input);
      return `  · ${call.name} ${shorten(what, 190)}${call.failed ? ` ✗ ${shorten(call.text ?? '', 200)}` : ''}`;
    }),
    ...turn.texts.map((text) => `---\n${shorten(text, length)}`),
  ]).join('\n');
}
