#!/usr/bin/env node
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const listOf = (value) => (Array.isArray(value) ? value : []);
const json = (value) => JSON.stringify(value);
const oneLine = (text) => String(text).replace(/\s*\r?\n\s*/g, ' / ');
const quote = (text) => `"${oneLine(String(text).replaceAll('\\', '\\\\').replaceAll('"', '\\"'))}"`;

const spanOf = ({ kind, path, start, end }) => (kind === 'range' ? `${path}:${start}-${end}` : path);

function place(anchor, withKind = true) {
  const { kind, name, label, id } = anchor;
  if (kind === 'scope') {
    return 'scope';
  }
  if (kind === 'candidate') {
    return `candidate ${name}`;
  }
  if (kind === 'box' || kind === 'arrow') {
    return `${kind} ${label || id}`;
  }
  return withKind ? `${kind} ${spanOf(anchor)}` : spanOf(anchor);
}

function resume(file, named = '') {
  const notes = readJson(file);
  const annotations = listOf(notes.annotations);
  const last = listOf(notes.rounds).length;
  const diagram = typeof notes.diagram === 'string' ? notes.diagram : null;
  const answers = [...annotations.flatMap((note) => listOf(note?.replies)), ...listOf(notes.overallReplies)];
  const isOut = (diagram !== null || named !== '') && last > 0 && !answers.some((reply) => reply?.round === last);
  const unanswered = annotations.filter((note) => note?.round !== undefined && listOf(note.replies).length === 0 && !(isOut && note.round === last));
  return [`round ${last}, ${unanswered.length} sent without a reply, diagram ${diagram === null ? 'none' : json(diagram)}${isOut ? ', last round out' : ''}`];
}

function changeLines(notes, changes) {
  const boxes = listOf(notes.baseline?.boxes);
  const box = (id) => {
    const found = boxes.find((entry) => entry.id === id);
    return found ? `${json(found.label)} (${id})` : id;
  };
  const group = (id) => (id === null ? 'no group' : id);
  const ends = (arrow) => `${box(arrow.from)} → ${box(arrow.to)} ${json(arrow.label)}`;
  const twin = ({ op, id }) => changes.find((other) => other.id === id && other.op === (op === 'remove-arrow' ? 'add-arrow' : 'remove-arrow'));
  const lineOf = {
    'remove-box': ({ id, label }) => `remove-box ${id} ${json(label)}`,
    'add-box': (change) => `add-box ${change.id} ${json(change.label)} ${change.kind} in ${group(change.group)}`,
    'move-box': ({ id, was, now }) => `move-box ${id}: ${group(was)} → ${group(now)}`,
    'remove-arrow': (change) => (twin(change) ? `rewire-arrow ${change.id}: ${ends(change)} ⇒ ${ends(twin(change))}` : `remove-arrow ${change.id} ${ends(change)}`),
    'add-arrow': (change) => (twin(change) ? null : `add-arrow ${change.id} ${ends(change)}`),
  };
  return changes.map((change) => (lineOf[change.op] ?? (({ op, id, was, now }) => `${op} ${id}: ${json(was)} → ${json(now)}`))(change)).filter((line) => line !== null);
}

const samePlace = (a, b) => ['kind', 'path', 'name', 'id', 'start', 'end'].every((key) => a[key] === b[key]);

function roundLines(notes, after, upto) {
  const lines = [];
  let changed = 0;
  for (let round = after + 1; round <= upto; round += 1) {
    const sent = notes.rounds[round - 1].overall;
    const before = round > 1 ? notes.rounds[round - 2].overall : '';
    if (sent !== before || round === upto) {
      lines.push(`overall (round ${round})${sent === before ? ' (unchanged)' : ''}: ${json(sent)}`);
    }
    const changes = changeLines(notes, listOf(notes.rounds[round - 1].changes));
    if (changes.length > 0) {
      changed += changes.length;
      lines.push(`changes (round ${round}): ${changes.length}`, ...changes.map((line, index) => `  change ${index + 1}: ${line}`));
    }
  }
  const all = notes.annotations.map((note, index) => ({ ...note, number: index + 1 }));
  const inRound = all.filter((note) => note.round > after && note.round <= upto);
  for (const note of inRound) {
    const shared = all.filter((other) => other.number !== note.number && other.id === note.id && other.round !== undefined).map((other) => other.number);
    lines.push(`note ${note.number}, round ${note.round}, id ${note.id}${shared.length > 0 ? ` (shared with notes ${shared.join(', ')})` : ''}, ${place(note.anchor)}, ${note.intent}: ${json(note.body)}`);
    for (const earlier of all.filter((other) => other.round <= after && samePlace(note.anchor, other.anchor))) {
      const reply = listOf(earlier.replies).at(-1);
      lines.push(`  earlier note ${earlier.number}, round ${earlier.round}: ${json(earlier.body)}`);
      lines.push(`  last reply${reply ? ` (round ${reply.round}): ${json(reply.body)}` : ': none'}`);
    }
  }
  const counted = `${inRound.length} notes${typeof notes.diagram === 'string' ? ` and ${changed} changes` : ''}`;
  return [...lines, `${counted} in ${after + 1 === upto ? `round ${upto}` : `rounds ${after + 1}-${upto}`}`];
}

const EXCERPT_CAP = 4000;
const linesOf = (text) => text.split('\n').map((line) => line.replace(/\r$/, ''));

function driftOf(root, { kind, path, start, end, excerpt }) {
  const stat = statSync(join(root, path), { throwIfNoEntry: false });
  if (!stat || (kind === 'range' && !stat.isFile())) {
    return 'missing';
  }
  if (kind !== 'range') {
    return null;
  }
  const saved = typeof excerpt === 'string' ? excerpt : '';
  const want = linesOf(saved);
  const now = linesOf(readFileSync(join(root, path), 'utf8')).slice(start - 1, end);
  const holds = saved.length === EXCERPT_CAP ? now.join('\n').startsWith(want.join('\n')) : now.join('\n') === want.join('\n');
  if (now.length === end - start + 1 && holds) {
    return null;
  }
  const first = want.findIndex((line, index) => line !== now[index]);
  const at = first === -1 ? want.length : first;
  const show = (line, none) => (line === undefined ? none : json(line));
  return `line ${start + at}: excerpt ${show(want[at], '(excerpt ends)')}, now ${show(now[at], '(past the end of the file)')}`;
}

function driftLines(notes, after, upto) {
  const drifted = notes.annotations.flatMap(({ anchor, round }, index) => {
    if (!(round > after && round <= upto) || !['range', 'file', 'folder'].includes(anchor.kind)) {
      return [];
    }
    const why = driftOf(notes.root, anchor);
    return why === null ? [] : [`note ${index + 1}, ${place(anchor)}: ${why}`];
  });
  return [...drifted, drifted.length > 0 ? `${drifted.length} drifted` : 'no drift'];
}

function round(file, last, sent) {
  const notes = readJson(file);
  return [...roundLines(notes, Number(last), Number(sent)), '', ...driftLines(notes, Number(last), Number(sent))];
}

function summary(file) {
  const notes = readJson(file);
  const first = (text) => json(text.split('\n')[0]);
  const bodies = notes.annotations.flatMap((note) => listOf(note.replies).map((reply) => reply.body));
  const found = (pattern) => [...new Set(bodies.flatMap((body) => [...body.matchAll(pattern)].map((match) => match[1])))];
  const offers = found(/offered: \/deepen:run --pin ([a-z0-9][a-z0-9-]*)/g);
  return [
    ...notes.rounds.flatMap(({ round: number, changes }) => {
      const sent = notes.annotations.filter((note) => note.round === number);
      return [
        `round ${number}: ${sent.length} notes`,
        ...(Array.isArray(changes) ? [`  changes: ${changes.length}`] : []),
        ...sent.map((note) => `  ${place(note.anchor, false)} ${note.intent}: ${listOf(note.replies).map((reply) => first(reply.body)).join(' | ') || '(no reply)'}`),
        ...listOf(notes.overallReplies).filter((reply) => reply.round === number).map((reply) => `  overall: ${first(reply.body)}`),
      ];
    }),
    `tickets: ${found(/handed off: ([A-Za-z][A-Za-z0-9]*-\d+(?: \([^)]*\))?)/g).join(', ') || 'none'}`,
    ...(offers.length > 0 ? [`deepen offers: ${offers.join(', ')}`] : []),
    `unsent: ${notes.annotations.filter((note) => note.round === undefined).length}`,
  ];
}

function links(file, root) {
  const missing = listOf(readJson(file).boxes).flatMap((box) => listOf(box.files)
    .filter((path) => typeof path !== 'string' || !statSync(join(root, path), { throwIfNoEntry: false })?.isFile())
    .map((path) => `box ${json(box.id)}: no file ${json(path)}`));
  return missing.length > 0 ? missing : ['every linked file exists'];
}

class Unusable extends Error {}

function snapshot(folder, notesFile, named) {
  const notes = notesFile ? readJson(notesFile) : null;
  const recorded = typeof notes?.diagram === 'string' ? resolve(notes.diagram) : null;
  const file = named ? resolve(named) : recorded;
  if (/[$`"\\\u0000-\u001f\u007f]/.test(file)) {
    throw new Unusable(`diagram path not usable in a command: ${json(file)}`);
  }
  const fromNotes = recorded !== null && file === recorded && notes.baseline !== null && typeof notes.baseline === 'object';
  writeFileSync(join(folder, 'start.diagram.json'), fromNotes ? `${JSON.stringify(notes.baseline, null, 2)}\n` : readFileSync(file, 'utf8'));
  return [`diagram: ${json(file)}, snapshot: ${fromNotes ? 'the recorded baseline' : 'the file as read'}`];
}

function candidates(file, ...names) {
  const overview = readJson(file);
  return names.flatMap((name) => {
    const found = overview.candidates.find((candidate) => candidate.name === name);
    if (!found) {
      return [`candidate ${name} — not in the overview`];
    }
    const sites = found.next_sites.map((site) => `${site.path}:${site.line} ${site.what}`).join(' | ') || 'none';
    return [
      `candidate ${name} — files: ${quote(found.files.join(', '))}; next change: ${quote(found.next_change)}; next sites: ${quote(sites)}`,
      `/deepen:run --pin ${name}: ${oneLine(found.files.join(','))} — ${oneLine(found.next_change)}`,
    ];
  });
}

function elements(file, ...refs) {
  const { boxes, arrows } = readJson(file);
  const end = (id) => {
    const box = boxes.find((entry) => entry.id === id);
    return box ? `${quote(box.label)} (${id})` : id;
  };
  return refs.map((ref) => {
    const [kind, id] = ref.split(':');
    const found = (kind === 'box' ? boxes : arrows).find((entry) => entry.id === id);
    if (!found) {
      return `${kind} ${id} — not in the diagram`;
    }
    return kind === 'box'
      ? `box ${quote(found.label)} (${id}) — ${found.kind}, files: ${quote(found.files.join(', '))}`
      : `arrow ${quote(found.label)} (${id}) — from ${end(found.from)} to ${end(found.to)}: ${quote(found.why)}`;
  });
}

const commands = { resume, round, summary, links, snapshot, candidates, elements };
const [name, ...args] = process.argv.slice(2);
if (commands[name] === undefined) {
  console.error(`usage: notes.mjs ${Object.keys(commands).join(' | ')}`);
  process.exit(2);
}
try {
  console.log(commands[name](...args).join('\n'));
} catch (error) {
  if (!(error instanceof Unusable)) {
    throw error;
  }
  console.log(error.message);
  process.exitCode = 2;
}
