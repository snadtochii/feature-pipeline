import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, writeJson } from './files.mjs';
import { finishedSessions } from './records.mjs';
import { Refusal } from './versions.mjs';

const LETTERS = 'ABCDEFGHIJKLMNOPQRST';
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
const unique = (values) => [...new Set(values)];
const whole = (value) => Math.round(value).toLocaleString('en-US');
const row = (cells) => `| ${cells.join(' | ')} |`;
const heading = (cells) => [row(cells), row(cells.map(() => '---'))];

export function chanceOfDifference(first, second) {
  const values = [...first, ...second];
  if (values.length > LETTERS.length) {
    throw new Refusal(`the exact test takes at most ${LETTERS.length} sessions`);
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  const difference = (sum) => Math.abs(sum / first.length - (total - sum) / second.length);
  const seen = difference(first.reduce((sum, value) => sum + value, 0));
  let splits = 0;
  let asLarge = 0;
  const choose = (from, left, sum) => {
    if (left === 0) {
      splits += 1;
      asLarge += difference(sum) >= seen - 1e-9 ? 1 : 0;
      return;
    }
    for (let index = from; index <= values.length - left; index += 1) {
      choose(index + 1, left - 1, sum + values[index]);
    }
  };
  choose(0, first.length, 0);
  return asLarge / splits;
}

function measured({ record }) {
  return { 'First request, tokens': record.usage.firstInput, 'All requests, tokens': record.usage.input, Requests: record.usage.requests, 'Tool calls': record.calls.length, 'Cost, $': record.usage.cost };
}

const shown = (name, value) => (name === 'Cost, $' ? value.toFixed(2) : whole(value));

export function table(test, runs, chosen) {
  const finished = finishedSessions(runs);
  const versions = chosen.length > 0 ? chosen : unique(finished.map(({ record }) => record.version));
  const sessions = finished.filter(({ record }) => versions.includes(record.version));
  const absent = versions.filter((version) => !sessions.some(({ record }) => record.version === version));
  if (sessions.length === 0 || absent.length > 0) {
    throw new Refusal(`no finished session${absent.length > 0 ? ` of ${absent.join(', ')}` : ''} in ${runs}`);
  }
  if (sessions.some(({ result }) => result === undefined)) {
    throw new Refusal('a session has no score: run rescore first');
  }
  const cases = Object.keys(test.cases).filter((caseId) => sessions.some(({ record }) => record.caseId === caseId));
  const of = (version, caseId) => sessions.filter(({ record }) => record.version === version && (caseId === undefined || record.caseId === caseId));
  const tally = (version, rule) => {
    const verdicts = of(version).map(({ result }) => result.rules[rule]).filter(Boolean);
    return verdicts.length === 0 ? '–' : `${verdicts.filter((verdict) => verdict === 'pass').length} of ${verdicts.length}`;
  };
  const names = Object.keys(measured(sessions[0]));
  const averages = (group) => Object.fromEntries(names.map((name) => [name, mean(group.map((session) => measured(session)[name]))]));
  const shared = cases.filter((caseId) => versions.every((version) => of(version, caseId).length > 0));
  const overall = Object.fromEntries(versions.map((version) => [version, shared.map((caseId) => averages(of(version, caseId)))]));
  return [
    `Models: ${unique(sessions.flatMap(({ record }) => record.usage.models)).join(', ')}. Sessions: ${sessions.length}. Cost: $${sessions.reduce((sum, { record }) => sum + record.usage.cost, 0).toFixed(2)}.`,
    '',
    ...heading(['Rule', ...versions]),
    ...Object.entries(test.rules).map(([rule, name]) => row([`${rule}. ${name}`, ...versions.map((version) => tally(version, rule))])),
    '',
    ...heading(['Case', 'Version', 'Sessions', ...names]),
    ...cases.flatMap((caseId) => versions.filter((version) => of(version, caseId).length > 0).map((version) => {
      const group = of(version, caseId);
      const average = averages(group);
      return row([caseId, version, group.length, ...names.map((name) => shown(name, average[name]))]);
    })),
    ...(shared.length === 0 ? [] : [
      '',
      `Mean of the case means, over the ${shared.length} cases every version has:`,
      '',
      ...heading(['Measure', ...versions]),
      ...names.map((name) => row([name, ...versions.map((version) => {
        const value = mean(overall[version].map((average) => average[name]));
        const base = mean(overall[versions[0]].map((average) => average[name]));
        return `${shown(name, value)}${version === versions[0] ? '' : ` (${value >= base ? '+' : ''}${((value / base - 1) * 100).toFixed(1)}%)`}`;
      })])),
    ]),
  ].join('\n');
}

const blindFolder = (runs, caseId) => join(runs, 'blind', caseId);

function shuffled(items) {
  const left = [...items];
  return items.map(() => left.splice(randomInt(left.length), 1)[0]);
}

function blindSheet(test, caseId) {
  const sheet = test.blind?.[caseId];
  if (sheet === undefined) {
    throw new Refusal(`the test has no blind sheet for ${caseId}`);
  }
  return sheet;
}

export function makeBlind(test, runs, caseId, versions) {
  const sheet = blindSheet(test, caseId);
  const folder = blindFolder(runs, caseId);
  if (existsSync(folder)) {
    throw new Refusal(`${folder} exists: marks belong to one set of letters`);
  }
  const sessions = finishedSessions(runs).filter(({ record }) => record.caseId === caseId && versions.includes(record.version));
  if (versions.some((version) => !sessions.some(({ record }) => record.version === version)) || sessions.length > LETTERS.length) {
    throw new Refusal(`need 1 to ${LETTERS.length} sessions of ${caseId}, with both ${versions.join(' and ')}`);
  }
  mkdirSync(folder, { recursive: true });
  const letters = shuffled(sessions).map((session, index) => [LETTERS[index], session]);
  letters.forEach(([letter, { record }]) => writeFileSync(join(folder, `${letter}.md`), `# ${letter}\n\n${sheet.content(record)}\n`));
  writeFileSync(join(folder, 'sheet.md'), `2 = stated where it counts, 1 = stated only elsewhere, 0 = not stated. A star marks what the owner asked for.\n\n${sheet.items.map(({ text, core }, index) => `${index + 1}. ${core ? '* ' : ''}${text}`).join('\n')}\n`);
  writeJson(join(folder, 'key.json'), { versions, letters: Object.fromEntries(letters.map(([letter, { id, record }]) => [letter, { id, version: record.version }])) });
  return `${letters.length} texts and sheet.md are in ${folder}. Save the marks as marks.json there, {"A": [2, 0, …], …}, before key.json is opened.`;
}

export function openBlind(test, runs, caseId) {
  const { items } = blindSheet(test, caseId);
  const folder = blindFolder(runs, caseId);
  const { versions, letters } = readJson(join(folder, 'key.json'));
  const marks = readJson(join(folder, 'marks.json'));
  const incomplete = Object.keys(letters).filter((letter) => marks[letter]?.length !== items.length || marks[letter].some((mark) => ![0, 1, 2].includes(mark)));
  if (incomplete.length > 0) {
    throw new Refusal(`marks.json needs ${items.length} marks of 0, 1 or 2 for ${incomplete.join(', ')}`);
  }
  const of = (version) => Object.keys(letters).filter((letter) => letters[letter].version === version).map((letter) => marks[letter]);
  const stated = (version, only) => of(version).map((list) => list.filter((mark, index) => mark === 2 && (!only || items[index].core)).length);
  const line = (name, only) => {
    const [first, second] = versions.map((version) => stated(version, only));
    return `${name}: ${versions[0]} ${mean(first).toFixed(1)}, ${versions[1]} ${mean(second).toFixed(1)}, chance of a difference this large ${chanceOfDifference(first, second).toFixed(2)}`;
  };
  return [
    line(`Stated, of ${items.length}`, false),
    line(`Stated and asked for, of ${items.filter((item) => item.core).length}`, true),
    '',
    ...heading(['Item', ...versions]),
    ...items.map(({ text, core }, index) => row([`${index + 1}. ${core ? '* ' : ''}${text}`, ...versions.map((version) => {
      const column = of(version).map((list) => list[index]);
      return `${column.filter((mark) => mark === 2).length} of ${column.length} (+${column.filter((mark) => mark === 1).length} elsewhere)`;
    })])),
  ].join('\n');
}
