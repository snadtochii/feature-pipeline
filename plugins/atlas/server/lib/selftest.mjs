// `cli.mjs --self-test` (CONTRACT.md §12).
//
// Exercises what no browser session proves, without a browser. It checks the viewer's colouring
// seam over the vendored highlight.js on a fixed TSX sample, and the routes that serve both. It
// checks the viewer's round controller over a fake server and a fake view: the anchor rule
// against the listing, the overview's candidate names and the diagram's box and arrow ids, the
// Send rule with withheld candidate
// notes left out, the diagram's structural changes counted toward Send, box notes withheld while
// their box is gone and reported removed once sent, the round lock agreeing with the server's,
// new ids never reusing a named one, writes running one at a time with the newest session, a
// refresh merging the server copy by ownership, Send, Finish and Cancel with each refusal, and
// the change wait's backoff, reconnection and end. It checks the viewer's outline model: rows
// grouped by scope entry and folder, imported-by, candidate membership, bars, the anchor rule per
// row, note counts, and the route serving it. It checks the diagram model: a document rebuilt in
// canonical key order, the `queue` and `external` kinds and an arrow's basis, evidence and count,
// each refusal (each arrow rule included), the canonical text with and without basis and
// evidence and its byte-identical round trip, a
// layout that is deterministic, never moves a positioned box, ranks through cycles and keeps each
// group's members contiguous inside frames that are their bounds, places a new member of a
// positioned group beside its members without its frame meeting another group's, and the diagram file's reading
// refusals and size limit; arrow geometry (a lone arrow straight between box borders, parallel and
// opposite arrows spread apart, nested self-loops), the round changes between two documents by
// id (each op, layout — an arrow's basis, evidence and count included — never listed, a removed
// box taking its arrows, the order, inputs untouched), the comparison of a proposed document
// with the current one (the union in order, a state per box and arrow read from the operations,
// a rewired arrow as two entries, differences no operation lists never a change, identical and
// empty documents, the document each of the three modes draws with its positions, and inputs
// untouched), the bounds and the fit transform, a
// diagram session's listing of linked regular files only, and `diagram --check`'s evidence on
// disk (each refusal, the first failing entry reported, an arrow without evidence reading
// nothing). It checks the Mermaid projection: the flowchart's node shape per kind, a subgraph per
// group with members, labelled, unlabelled and dashed inferred edges, each walkthrough's sequence
// with its participants by first appearance, messages and notes, a walkthrough with no arrow, the
// escaping of every text position with the `end` rule in sequence text, minted ids, and the same
// document compiling to the same text; and a comparison's projection: the union as one flowchart
// with union ids, a class line per box state and a link style per arrow state by edge index, no
// line for a state nothing has, the closing line, and identical documents compiling with no
// class and `No changes.`. It checks the viewer's diagram edits:
// each edit checked and its input untouched, an arrow's basis, evidence and count kept, removals cleaning walkthrough steps, ids, the group
// a dropped box lands in, the layouts, the positions an edit writes, and the save ordering with its failures. It checks
// the diagram canvas's gestures over a fake canvas: what a click and a double-click report, a
// move's preview, drop and cancel, a connect's drop, pan, wheel and pinch. It checks the note rules (the anchor rule per kind,
// a new candidate note outside the overview refusing the write, a box or arrow note taking its
// label from the diagram and a new one outside it refusing the write, range validity, the
// excerpt cap),
// resuming a notes file (a stored note keeps its anchor; rounds and note rounds restore; a file
// without rounds is round 0; the refusals), the atomic save keeping the file's mode, the sent-note lock, a Send withholding
// the candidate notes the overview does not name and the box and arrow notes the diagram no
// longer holds, a round's changes recorded and restored and the round out until a reply, the
// agent's replies
// (kept through a viewer write and a resume, each resume refusal for them, a reply post whose
// save fails changing nothing), the scope rule, file listing that never lists a symlink, and
// the reading refusals and limits. Against a server on port 0 inside this process it checks the
// request guards, a submit that sends a round and keeps serving, finish, cancel (on empty, and
// after a sent round), `wait` returning on a submit and on the end of the run, the reply route
// (sent notes only, its refusals, all or nothing, 409 after the end), re-listing after a reply
// (a new file accepted as a `file` anchor, a deleted listed file answering 404), and the change
// wait returning on a reply and on the end. It checks the overview document: a document accepted
// with its unknown fields dropped, each shape refusal, each reading refusal and the size limit,
// the overview route behind the token and its 404 without an overview, candidate notes accepted
// for the overview's names and refused on every write route otherwise, box and arrow notes on a
// run that shows a diagram (accepted with the diagram's label, sent, replied to, refused on every
// write route for an unknown id and on a run without a diagram, the diagram served and its save
// answering 404 without a writer), an annotate run with a diagram (an edit saved and diffed at
// Send, the baseline moving, a save refused while the round is out, an invalid redraw refusing
// the reply with nothing applied, a valid one adopted as document and baseline, a reply to an
// earlier round reading nothing, a note on a deleted box withheld until it returns), and a
// listing that never lists the overview file. Against a diagram session's server, with no notes session, it checks
// the diagram route, the null session, linked-file reads, the notes routes answering 404 and
// Finish ending it, and its save route: a canonical write served afterwards, a save citing a
// missing evidence file written, each refusal and a
// file changed on disk leaving the file as it was, a save after the end, and the 404 without a
// writer; and a comparison's server: both documents served under their keys, its save answering
// 404, and a file only the current document links read. It checks the overview data: the import scan with the line of each site, nothing
// taken inside a template string, nested ones included, and a backtick inside a regular
// expression opening no template, each entry of the table of file kinds by itself, the sites of
// Svelte and Astro files, and their resolution against the listing, tsconfig `paths` and the
// `$lib` rule, the line count, indent width and indentation, churn
// from dated commits in a temporary repository, the hotspot table, explorer blocks parsed and
// dropped, roles merged, each notice, and the size limit. It checks the graph file: its nodes,
// per-site edges and outside sites, its layout and round trip, the test-file rule, the module
// of a file at each depth, and the fold with its evidence, cycles, fan-in and fan-out. Through
// `cli.mjs` children it checks
// the command's own refusals (children that must exit before serving, `wait`'s invocation
// refusals, each `--overview` refusal leaving `--out` as it was, the `measure`, `graph` and
// `assemble` refusals writing nothing, `diagram --check` exiting 0, 1 and 2 with the file
// left as it was and checking evidence under its default and given root, the `diagram
// --mermaid` refusals writing nothing and leaving an existing --out as it was — --out naming
// --against and a failed check of either file among them —, and a diagram
// session's and a comparison session's refusals exiting before binding, a failed check naming
// the file that failed) and end-to-end runs: a comparison session's stderr block naming both
// files, its listing of the files either document links, its save answering 404 and its
// document on Finish and on SIGTERM with nothing written, `diagram --mermaid --against` writing
// the comparison byte for byte and listing its operations, `diagram --mermaid` writing
// the compiled fragment byte for byte, from canonical and non-canonical text alike,
// a diagram session's stderr block, root default and override, a save writing the canonical
// text, and its document on Finish and on SIGTERM with nothing else written, a submit, a `wait` child, finish,
// and exactly one result document, a run ended by SIGTERM, a run serving its overview and
// sending a candidate note, a run given `--diagram` listing its linked files, taking a box note,
// saving an edit, sending its change, locking while the round is out, serving the agent's
// redraw after the reply, recording the diagram and reopening it on resume — a relative recorded path made absolute and
// kept out of the listing — with its refusals, `graph` writing its graph file with and without
// `--depth`, and `measure` then `assemble` writing an overview the shape check accepts.
// It runs annotate's notes script as a child: a round with its earlier notes, changes and drift,
// the resume line, the summary, a diagram's links, elements and snapshot, and the candidates.
// Every fixture is a real file in a temp directory, and every expectation is written by hand,
// never computed by the code under test. Requests go to 127.0.0.1 only. A failing case throws
// a RunError naming it.
//
// Private to the implementation: only cli.mjs is a command.

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { listFiles, readSource } from './files.mjs';
import { applyEdits, cleanAnnotation, refuseAnchors } from './annotations.mjs';
import { assembleOverview, readMeasurement, readOptional, serialiseOverview } from './assemble.mjs';
import { FILE_KINDS, createResolver, parseJsonc, scanImports } from './imports.mjs';
import { countLines, detectWidth, indentation, measureScope } from './measure.mjs';
import { compileComparison, compileMermaid } from './mermaid.mjs';
import { MAX_OVERVIEW_BYTES, checkOverview, readOverview } from './overview.mjs';
import { startServer } from './server.mjs';
import { RunError, createSession, finishRun, postReplies, readStored, restoreSession, roundOut, saveSession, scopePath, sendRound, writeAtomic } from './session.mjs';
import { waitForRound } from './wait.mjs';

const CLI = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const NOTES_SCRIPT = fileURLToPath(new URL('../../skills/annotate/scripts/notes.mjs', import.meta.url));
const MAPS_SCRIPT = fileURLToPath(new URL('../../skills/architecture/scripts/maps.mjs', import.meta.url));
const MAX_BYTES = 2 * 1024 * 1024;
const TOKEN = '0123456789abcdef0123456789abcdef';
const WAIT_MS = 5000;

class CaseFailure extends Error {}

function assert(condition, detail) {
  if (!condition) {
    throw new CaseFailure(detail);
  }
}

function assertEqual(actual, expected, what) {
  assert(isDeepStrictEqual(actual, expected), `${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

function throwsRun(fn, exitCode, fragment) {
  try {
    fn();
  } catch (err) {
    assert(err instanceof RunError, `expected a RunError, got ${err.constructor.name}: ${err.message}`);
    assert(err.exitCode === exitCode, `expected exit ${exitCode}, got ${err.exitCode}: ${err.message}`);
    assert(err.message.includes(fragment), `expected the error to mention "${fragment}", got: ${err.message}`);
    return;
  }
  throw new CaseFailure(`expected a RunError mentioning "${fragment}", nothing was thrown`);
}

// A temp directory under its real path, so containment checks compare like with like.
async function withTemp(fn) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-selftest-')));
  try {
    return await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function write(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function isRepository(dir) {
  try {
    execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] });
    return true;
  } catch {
    return false;
  }
}

function within(promise, what) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new CaseFailure(`${what}: nothing after ${WAIT_MS} ms`)), WAIT_MS);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// One request to the server on 127.0.0.1 with exactly the headers given; no connection reuse.
function request(port, { method = 'GET', target = '/api/session', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: target, headers, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        if ((res.headers['content-type'] ?? '').startsWith('application/json')) {
          // A throw in this listener would escape the promise and the case wrapper with it.
          try {
            json = JSON.parse(text);
          } catch (err) {
            reject(new CaseFailure(`${method} ${target}: a JSON reply that does not parse (${err.message})`));
            return;
          }
        }
        resolve({ status: res.statusCode, type: res.headers['content-type'] ?? '', json, text });
      });
      res.on('error', reject);
    });
    req.setTimeout(WAIT_MS, () => req.destroy(new CaseFailure(`${method} ${target}: no reply after ${WAIT_MS} ms`)));
    req.on('error', reject);
    req.end(body === undefined ? undefined : JSON.stringify(body));
  });
}

// A server on port 0 over a temp root holding `a.txt`, with the session, save, send and end
// that `cli.mjs annotate` wires: `finished` settles with the result document the run would print.
// `diagram` is a checked diagram document the run shows. Without `save` there is no writer; with
// it the diagram file holds the document's canonical text and the run saves, diffs and re-reads it
// as `annotate --diagram` does.
function withServer(fn, { overview = null, diagram = null, save: saves = false } = {}) {
  return withTemp(async (root) => {
    write(root, 'a.txt', 'a\n');
    const out = path.join(root, 'claudedocs', 'atlas', 'notes.json');
    const files = listFiles(root, [], [out]);
    assertEqual(files, ['a.txt'], 'fixture listing');
    const diagramFile = path.join(root, 'd.diagram.json');
    let writer = null;
    let diffDiagrams = null;
    if (diagram && saves) {
      const { serializeDiagram } = await loadDiagramModel();
      const reader = await loadDiagramReader();
      const text = serializeDiagram(diagram);
      write(root, 'd.diagram.json', text);
      writer = reader.diagramWriter(diagramFile, text);
      diffDiagrams = reader.diffDiagrams;
    }
    const session = createSession({ stored: null, out, root, scope: [], revision: null, baseline: writer ? diagram : null });
    const save = () => saveSession(session);
    const { url, close, ended, waiting, watching } = await startServer({
      port: 0,
      token: TOKEN,
      session,
      files,
      readSource: (p) => readSource(root, p),
      relist: () => listFiles(root, [], [out, diagramFile]),
      onSave: save,
      onSend: (allowed, changes, sent) => sendRound(session, allowed, changes, sent),
      onReply: (body, gate) => postReplies(session, body, gate),
      onEnd: (status) => finishRun(session, status),
      overview,
      diagram: diagram ? { file: diagramFile, root, document: diagram, ...(writer ? { baseline: session.baseline } : {}) } : null,
      saveDiagram: writer ? (edited) => writer.save(edited) : null,
      rereadDiagram: writer ? () => writer.reread() : null,
      diffDiagrams,
    });
    try {
      const parsed = new URL(url);
      const port = Number(parsed.port);
      assert(parsed.hostname === '127.0.0.1' && port > 0, `the server is not on a loopback port: ${url}`);
      assert(parsed.hash === `#${TOKEN}`, `the viewer URL does not carry the token: ${url}`);
      const host = `127.0.0.1:${port}`;
      return await fn({ port, host, root, out, url, session, save, ended, waiting, watching, diagramFile, finished: () => within(ended, 'the end of the run') });
    } finally {
      await close();
    }
  });
}

// A diagram session's server on port 0 over a temp root holding `a.txt`, as `cli.mjs diagram
// <file>` wires it: no notes session, the given listing, and `finished` settling with the
// diagram session document. With `save`, the diagram file holds `text` (the document's
// canonical text by default) and the server saves to it as the session's writer does. With
// `against`, a current document, the run is a comparison: the payload carries it under
// `against`, named as `current.diagram.json` under the root.
function withDiagramServer(fn, { document, files, save = false, text, against }) {
  return withTemp(async (root) => {
    write(root, 'a.txt', 'a\n');
    const file = path.join(root, 'd.diagram.json');
    let saveDiagram = null;
    if (save) {
      const { serializeDiagram } = await loadDiagramModel();
      const { diagramWriter } = await loadDiagramReader();
      const start = text ?? serializeDiagram(document);
      write(root, 'd.diagram.json', start);
      const writer = diagramWriter(file, start);
      saveDiagram = (edited) => writer.save(edited);
    }
    const { url, close, ended } = await startServer({
      port: 0,
      token: TOKEN,
      session: null,
      files,
      readSource: (p) => readSource(root, p),
      relist: () => files,
      onEnd: (status) => ({ status, file }),
      diagram: { file, root, document, ...(against ? { against: { file: path.join(root, 'current.diagram.json'), document: against } } : {}) },
      saveDiagram,
    });
    try {
      const port = Number(new URL(url).port);
      return await fn({ port, host: `127.0.0.1:${port}`, root, file, finished: () => within(ended, 'the end of the diagram session') });
    } finally {
      await close();
    }
  });
}

function runCli(args) {
  const res = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', timeout: 10000, killSignal: 'SIGKILL' });
  let doc = null;
  try {
    doc = JSON.parse(res.stdout);
  } catch {
    doc = null;
  }
  return { status: res.status, signal: res.signal, stdout: res.stdout, stderr: res.stderr, doc };
}

function runNotes(...args) {
  const res = spawnSync(process.execPath, [NOTES_SCRIPT, ...args], { encoding: 'utf8', timeout: 10000, killSignal: 'SIGKILL' });
  return { status: res.status, lines: res.stdout.split('\n').slice(0, -1) };
}

function runMaps(cwd, ...args) {
  const res = spawnSync(process.execPath, [MAPS_SCRIPT, ...args], { cwd, encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL' });
  return { status: res.status, lines: res.stdout.split('\n').slice(0, -1), text: res.stdout };
}

const MAPS_CODE = {
  'README.md': '# Shop\n',
  'docs/adr/0001-files.md': '# Files\n',
  'docs/design/secret-plan.md': 'closed\n',
  'src/cli/main.js': "import { place } from '../orders/orders.js';\nplace();\n",
  'src/orders/orders.js': "import { price } from '../prices/prices.js';\nexport const place = () => price();\n",
  'src/prices/prices.js': "import { place } from '../orders/orders.js';\nexport const price = () => place;\n",
  'jobs/report.py': 'print("report")\n',
  'tests/test_report.py': 'pass\n',
};
const MAPS_FOLD = {
  boxes: [
    { id: 'cli', label: 'Command line', kind: 'process', modules: ['src/cli'] },
    { id: 'orders', label: 'Orders', kind: 'module', modules: ['src/orders'] },
    { id: 'prices', label: 'Prices', kind: 'module', modules: ['src/prices'] },
    { id: 'report', label: 'Report', kind: 'process', files: ['jobs/report.py'] },
  ],
  arrows: [
    { from: 'cli', to: 'orders', label: 'places', why: 'A command places an order.' },
    { from: 'orders', to: 'prices', label: 'asks', why: 'Part of the cycle Orders, Prices.' },
    { from: 'prices', to: 'orders', label: 'reads', why: 'Part of the cycle Orders, Prices.' },
  ],
  relations: [{ from: 'cli', to: 'report', label: 'starts', why: 'A program of its own.', evidence: [{ file: 'src/cli/main.js', line: 2 }] }],
  walkthroughs: [{ name: 'Placing', steps: [{ arrows: ['cli-to-orders'], text: 'The clerk places an order.' }] }],
};

function mapsFixture(root, { inGit = true, files = MAPS_CODE, paths = [], fold = MAPS_FOLD } = {}) {
  for (const [rel, text] of Object.entries(files)) {
    write(root, rel, text);
  }
  if (inGit) {
    execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' });
    commitAll(root, 'start', 1);
  }
  const started = runMaps(root, 'start', ...paths);
  const dir = started.lines.find((line) => line.startsWith('dir '))?.slice('dir '.length);
  const put = (name, value) => fs.writeFileSync(path.join(dir, name), typeof value === 'string' ? value : JSON.stringify(value));
  if (dir !== undefined) {
    put('fold.json', fold);
  }
  const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
  return { started, dir, put, read, run: (verb, ...args) => runMaps(root, verb, dir, ...args), diagram: (view) => JSON.parse(read(`${view}.diagram.json`)) };
}

function notesFixture(root) {
  write(root, 'src/a.js', 'one\ntwo\nthree\n');
  const range = { kind: 'range', path: 'src/a.js', start: 2, end: 3 };
  const reply = (round, body) => ({ round, createdAt: '2026-01-01T00:00:00.000Z', body });
  const document = {
    groups: [],
    boxes: [{ id: 'cli', label: 'cli.mjs', kind: 'module', files: ['src/a.js', 'src/gone.js'] }, { id: 'store', label: 'The "store"', kind: 'store', files: [] }],
    arrows: [{ id: 'saves', from: 'cli', to: 'store', label: 'saves', why: 'keeps\nit' }],
    walkthroughs: [],
  };
  const notes = {
    root,
    overall: '',
    annotations: [
      { id: 'n1', round: 1, intent: 'change', body: 'rename it', anchor: { ...range, excerpt: 'two\nthree' }, replies: [reply(1, 'handed off: SH-2 (SH-3, SH-4)\nmore')] },
      { id: 'n2', round: 1, intent: 'question', body: 'why?', anchor: { kind: 'candidate', name: 'one-store' }, replies: [reply(1, 'offered: /deepen:run --pin one-store — printed')] },
      { id: 'n3', round: 2, intent: 'change', body: 'still "wrong"', anchor: { ...range, excerpt: 'two\nTHREE' } },
      { id: 'n4', round: 2, intent: 'change', body: 'gone', anchor: { kind: 'file', path: 'src/gone.js' } },
      { id: 'n4', round: 2, intent: 'change', body: 'gone', anchor: { kind: 'box', id: 'cli', label: 'cli.mjs' } },
      { id: 'n5', intent: 'change', body: 'unsent', anchor: { kind: 'scope' } },
    ],
    rounds: [{ round: 1, overall: 'look', changes: [] }, {
      round: 2,
      overall: 'look',
      changes: [
        { op: 'rename-box', id: 'cli', was: 'a', now: 'cli.mjs' },
        { op: 'remove-arrow', id: 'saves', from: 'cli', to: 'store', label: 'saves' },
        { op: 'add-arrow', id: 'saves', from: 'store', to: 'new', label: 'saves' },
      ],
    }],
    overallReplies: [reply(1, 'looked')],
    diagram: path.join(root, 'd.json'),
    baseline: document,
  };
  return {
    file: write(root, 'notes.json', JSON.stringify(notes)),
    diagram: write(root, 'd.json', JSON.stringify({ ...document, groups: [{ id: 'g', label: 'G' }] })),
    document,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const HOTSPOT_HEADER_LINE = 'path\tchurn\tlines\tindentation\tchurn_x_lines\tchurn_x_indentation\n';

function commitAll(root, message, daysAgo) {
  const date = `${Math.floor((Date.now() - daysAgo * DAY_MS) / 1000)} +0000`;
  execFileSync('git', ['add', '-A'], { cwd: root, stdio: 'ignore' });
  execFileSync('git', ['-c', 'user.name=atlas', '-c', 'user.email=atlas@example.invalid', 'commit', '-q', '-m', message], {
    cwd: root,
    stdio: 'ignore',
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  });
}

const FIXTURE_A_TS = [
  "import { b } from './b';",
  "import { c } from '@/c';",
  "import React from 'react';",
  "import { m } from './missing';",
  "import { x } from '../other/x';",
  '',
  'export function a() {',
  '  if (b) {',
  '    return c;',
  '  }',
  '  return m;',
  '}',
  '',
].join('\n');
const FIXTURE_B_TS = 'export const b = {\n  one: 1,\n};\n';

function measureFixture(root) {
  execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' });
  write(root, 'tsconfig.json', '{\n  // the alias the app uses\n  "compilerOptions": {\n    "paths": { "@/*": ["./src/lib/*"] },\n  },\n}\n');
  write(root, 'src/a.ts', 'old\n');
  write(root, 'src/b.ts', 'old\n');
  write(root, 'src/lib/c.ts', 'export const c = 1;\n');
  write(root, 'src/img.bin', Buffer.from('x\0y'));
  write(root, 'other/x.ts', 'export const x = 1;\n');
  commitAll(root, 'old', 240);
  write(root, 'src/a.ts', 'interim\n');
  write(root, 'src/b.ts', FIXTURE_B_TS);
  commitAll(root, 'interim', 2);
  write(root, 'src/a.ts', FIXTURE_A_TS);
  write(root, 'other/x.ts', 'export const x = 2;\n');
  commitAll(root, 'recent', 1);
}

function measuredFixture(root) {
  return {
    version: 1,
    root,
    scope: ['src'],
    prefix: '',
    files: [
      { path: 'src/a.ts', lines: 12, churn: 2, indentation: 5, imports: ['src/b.ts', 'src/lib/c.ts'], outside: ['react', './missing', '../other/x'] },
      { path: 'src/b.ts', lines: 3, churn: 1, indentation: 1, imports: [], outside: [] },
      { path: 'src/img.bin', lines: null, churn: 0, indentation: null, imports: [], outside: [] },
      { path: 'src/lib/c.ts', lines: 1, churn: 0, indentation: 0, imports: [], outside: [] },
    ],
  };
}

const MEASURED_FIXTURE_TSV = `${HOTSPOT_HEADER_LINE}src/a.ts\t2\t12\t5\t24\t10\nsrc/b.ts\t1\t3\t1\t3\t1\nsrc/lib/c.ts\t0\t1\t0\t0\t0\n`;

function handMeasurement() {
  return {
    version: 1,
    root: OVERVIEW_ROOT,
    scope: ['src'],
    prefix: 'apps/web/',
    files: [
      { path: 'src/a.ts', lines: 3, churn: 1, indentation: 0, imports: ['src/b.ts'], outside: ['react'] },
      { path: 'src/b.ts', lines: 1, churn: 0, indentation: 0, imports: [], outside: [] },
    ],
  };
}

function explorerBlock(name, { tier = 'speculative', files = 'src/a.ts', sites = [], est = '3' } = {}) {
  return [
    `name: ${name}`,
    `tier: ${tier}`,
    'category: in-process',
    `files: ${files}`,
    'next_change: x',
    ...sites.map((site) => `next_sites: ${site}`),
    `est_diff_lines: ${est}`,
    'deletion_test: x',
    'friction: y',
  ];
}

function explorerText(blocks) {
  return blocks.map((block) => block.join('\n')).join('\n\n');
}

function assertErrorDoc(res, exitCode, fragment, what) {
  assert(res.signal === null, `${what}: killed by ${res.signal} (still running after 10 s)`);
  assert(res.status === exitCode, `${what}: exit ${res.status}, stdout ${JSON.stringify(res.stdout)}`);
  assert(res.doc !== null && isDeepStrictEqual(Object.keys(res.doc), ['status', 'error']) && res.doc.status === 'error', `${what}: not an error document: ${JSON.stringify(res.stdout)}`);
  assert(typeof res.doc.error === 'string' && res.doc.error.includes(fragment), `${what}: error does not mention "${fragment}": ${res.doc.error}`);
  assert(res.stdout.endsWith('}\n') && !res.stdout.endsWith('\n\n'), `${what}: not one trailing newline`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Resolves once `condition()` holds, checking every 10 ms, bounded by WAIT_MS.
function until(condition, what) {
  return within(
    new Promise((resolve) => {
      const check = () => (condition() ? resolve() : setTimeout(check, 10));
      check();
    }),
    what,
  );
}

// Whether `promise` has settled within `ms`, without waiting for it longer than that.
function isSettled(promise, ms = 100) {
  return Promise.race([promise.then(() => true, () => true), sleep(ms).then(() => false)]);
}

async function rejectsRun(promise, exitCode, fragment, what) {
  let err = null;
  try {
    await within(promise, what);
  } catch (caught) {
    err = caught;
  }
  assert(err !== null, `${what}: resolved instead of failing`);
  assert(err instanceof RunError, `${what}: expected a RunError, got ${err.constructor.name}: ${err.message}`);
  assert(err.exitCode === exitCode && err.message.includes(fragment), `${what}: expected exit ${exitCode} mentioning "${fragment}", got ${err.exitCode}: ${err.message}`);
}

// A `cli.mjs` child the self-test talks to while it runs, so it is started with async `spawn`:
// a `spawnSync` child would block this process, and with it the requests the child waits for.
function spawnCli(args) {
  const child = spawn(process.execPath, [CLI, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  const exit = new Promise((resolve) => {
    child.on('close', (code, signal) => resolve({ code, signal, stdout }));
  });
  return { child, stdout: () => stdout, stderr: () => stderr, exited: () => within(exit, `cli.mjs ${args[0]} to exit`) };
}

// The viewer URL a spawned `annotate` child prints on stderr once its port is bound.
function serverUrl(run) {
  const found = new Promise((resolve, reject) => {
    const check = () => {
      const match = /^atlas: (\S+)$/m.exec(run.stderr());
      if (match) {
        resolve(match[1]);
      }
    };
    run.child.stderr.on('data', check);
    run.child.on('close', () => reject(new CaseFailure(`the server exited before printing its URL: ${run.stdout()}`)));
    check();
  });
  return within(found, 'the server URL on stderr').catch((err) => {
    throw new CaseFailure(`${err.message} (stderr: ${JSON.stringify(run.stderr().slice(0, 300))}, stdout: ${JSON.stringify(run.stdout().slice(0, 300))})`);
  });
}

// ---- the overview document (lib/overview.mjs) ------------------------------------------------

const OVERVIEW_ROOT = path.join(os.tmpdir(), 'atlas-overview-root');

function overviewFixture(root) {
  return {
    version: 1,
    root,
    scope: ['src'],
    generatedAt: '2026-10-30T12:00:00Z',
    producer: 'hand-written',
    files: [
      { path: 'src/a.js', lines: 120, churn: 4, indentation: 3, kind: 'module', role: 'entry point', exports: ['main'], mixes: ['io', 'parsing'], imports: ['src/b.js'], outside: ['node:fs'], hotspot: { score: 9 } },
      { path: 'src/b.js', lines: null, churn: null, indentation: null, kind: null, role: null, exports: null, mixes: null, imports: [], outside: [] },
    ],
    candidates: [
      {
        name: 'split-parsing',
        tier: 'strong',
        category: 'in-process',
        files: ['src/a.js', 'src/b.js'],
        next_change: 'add a second input format',
        next_sites: [{ path: 'src/a.js', line: 12, what: 'the format switch', column: 4 }],
        est_diff_lines: 80,
        deletion_test: 'deleting b.js moves its parsing back into a.js',
        friction: 'a.js mixes io and parsing',
        structural_key: 'parse:a.js',
      },
    ],
    notices: ['one candidate found'],
  };
}

function expectedOverview(root) {
  return {
    version: 1,
    root,
    scope: ['src'],
    generatedAt: '2026-10-30T12:00:00Z',
    files: [
      { path: 'src/a.js', lines: 120, churn: 4, indentation: 3, kind: 'module', role: 'entry point', exports: ['main'], mixes: ['io', 'parsing'], imports: ['src/b.js'], outside: ['node:fs'] },
      { path: 'src/b.js', lines: null, churn: null, indentation: null, kind: null, role: null, exports: null, mixes: null, imports: [], outside: [] },
    ],
    candidates: [
      {
        name: 'split-parsing',
        tier: 'strong',
        category: 'in-process',
        files: ['src/a.js', 'src/b.js'],
        next_change: 'add a second input format',
        next_sites: [{ path: 'src/a.js', line: 12, what: 'the format switch' }],
        est_diff_lines: 80,
        deletion_test: 'deleting b.js moves its parsing back into a.js',
        friction: 'a.js mixes io and parsing',
      },
    ],
    notices: ['one candidate found'],
  };
}

// ---- the viewer's round controller (ui/rounds.js) --------------------------------------------

// Imported per case rather than at the top, so a broken module fails its cases by name. The
// import itself proves the module touches no DOM when it loads: Node has none.
const loadRounds = () => import('../../ui/rounds.js');
const loadOverviewModel = () => import('../../ui/overview.js');
const loadDiagramModel = () => import('../../ui/diagram.js');
const loadDiagramReader = () => import('./diagram.mjs');
const loadDiagramEdit = () => import('../../ui/diagram-edit.js');
const loadDiagramDiff = () => import('../../ui/diagram-diff.js');
const loadDiagramCompare = () => import('../../ui/diagram-compare.js');
const loadDiagramGestures = () => import('../../ui/diagram-gestures.js');
const loadDiagramCompareView = () => import('../../ui/diagram-compare-view.js');
const loadGraph = () => import('./graph.mjs');
const loadFold = () => import('./fold.mjs');
const loadFacts = () => import('./facts.mjs');
const loadFit = () => import('./fit.mjs');

// A graph file over five files at depth 2: modules `src`, `src/a`, `src/b` and `src/c`, the
// cycle src/a, src/b, src/c, and one test file importing src/b.
async function graphFixture(root) {
  const { collapseGraph } = await loadGraph();
  const file = (path, lines) => ({ path, lines, churn: null });
  const edge = (from, to, line) => ({ from, to, line, specifier: 'x' });
  const files = [file('src/a/x.ts', 2), file('src/b/y.ts', 2), file('src/c/z.ts', 2), file('src/main.ts', 2), file('tests/y.test.ts', 2)];
  const edges = [
    edge('src/a/x.ts', 'src/b/y.ts', 1), edge('src/b/y.ts', 'src/a/x.ts', 1), edge('src/b/y.ts', 'src/c/z.ts', 2), edge('src/c/z.ts', 'src/a/x.ts', 1),
    edge('src/main.ts', 'src/a/x.ts', 2), edge('src/main.ts', 'src/c/z.ts', 1), edge('tests/y.test.ts', 'src/b/y.ts', 1),
  ];
  return { version: 1, root, scope: ['.'], prefix: null, collapsed: collapseGraph({ files, edges, outside: [] }, 2), files, edges, outside: [] };
}

const tick =() => new Promise((resolve) => setImmediate(resolve));

// ---- the diagram model (ui/diagram.js) --------------------------------------------------------

const diagramBox = (id, extra = {}) => ({ id, label: id.toUpperCase(), kind: 'module', files: [], ...extra });
const diagramArrow = (id, from, to, extra = {}) => ({ id, from, to, label: '', why: '', ...extra });
const diagramOf = (parts) => ({ groups: [], boxes: [], arrows: [], walkthroughs: [], ...parts });

// A current and a proposed document with every state on boxes and arrows: `r` removed with its
// arrow, `n` added with an arrow to `a`, `a` renamed, `b` moved out of a group only the current
// document has, `c` given another kind, `w` rewired and relabelled, `l` relabelled, `ab` and `m`
// the same; positions on both sides, one side, and neither.
function comparisonPair() {
  return {
    current: diagramOf({
      groups: [{ id: 'g1', label: 'G1' }, { id: 'old', label: 'Old' }],
      boxes: [diagramBox('a', { group: 'g1', x: 0, y: 0 }), diagramBox('b', { group: 'old', x: 100, y: 0 }), diagramBox('c'), diagramBox('r'), diagramBox('m')],
      arrows: [diagramArrow('ab', 'a', 'b', { label: 'calls' }), diagramArrow('rc', 'r', 'c'), diagramArrow('w', 'a', 'c', { label: 'wire' }), diagramArrow('l', 'c', 'm', { label: 'was' })],
    }),
    proposed: diagramOf({
      groups: [{ id: 'g1', label: 'Group one' }, { id: 'new', label: 'New' }],
      boxes: [diagramBox('n', { group: 'new' }), diagramBox('a', { label: 'Alpha', group: 'g1', x: 10, y: 20 }), diagramBox('b', { group: 'g1' }), diagramBox('c', { kind: 'store' }), diagramBox('m', { x: 5, y: 5 })],
      arrows: [diagramArrow('na', 'n', 'a', { label: 'uses' }), diagramArrow('ab', 'a', 'b', { label: 'calls' }), diagramArrow('w', 'a', 'm', { label: 'rewired' }), diagramArrow('l', 'c', 'm', { label: 'now' })],
    }),
  };
}

// A pair for a comparison's Mermaid: every state on boxes and none `changed` on arrows, a rewired
// arrow, a removed box inside a group only the current document has, and a label needing escapes.
function mermaidComparisonPair() {
  return {
    current: diagramOf({
      groups: [{ id: 'g', label: 'Old [group]' }],
      boxes: [diagramBox('a', { label: 'A "one"; two', group: 'g' }), diagramBox('b'), diagramBox('r', { group: 'g' })],
      arrows: [diagramArrow('ab', 'a', 'b', { label: 'calls' }), diagramArrow('rb', 'r', 'b'), diagramArrow('w', 'a', 'b', { label: 'x' })],
    }),
    proposed: diagramOf({
      boxes: [diagramBox('a', { label: 'A "one"; two', kind: 'store' }), diagramBox('b'), diagramBox('n'), diagramBox('m')],
      arrows: [diagramArrow('ab', 'a', 'b', { label: 'calls' }), diagramArrow('w', 'a', 'n', { label: 'x' }), diagramArrow('nb', 'n', 'b')],
    }),
  };
}

const MERMAID_COMPARISON_OPS = [
  { op: 'remove-box', id: 'r', label: 'R' },
  { op: 'add-box', id: 'n', label: 'N', kind: 'module', group: null },
  { op: 'add-box', id: 'm', label: 'M', kind: 'module', group: null },
  { op: 'change-kind', id: 'a', was: 'module', now: 'store' },
  { op: 'move-box', id: 'a', was: 'g', now: null },
  { op: 'remove-arrow', id: 'rb', from: 'r', to: 'b', label: '' },
  { op: 'remove-arrow', id: 'w', from: 'a', to: 'b', label: 'x' },
  { op: 'add-arrow', id: 'w', from: 'a', to: 'n', label: 'x' },
  { op: 'add-arrow', id: 'nb', from: 'n', to: 'b', label: '' },
];

const COMPARISON_LEGEND = 'Added: green. Removed: red, faded. Changed: amber.';

const COMPARISON_MERMAID = [
  '```mermaid',
  'flowchart TB',
  '  b1[("A #quot;one#quot;#59; two")]',
  '  b2["B"]',
  '  b4["N"]',
  '  b5["M"]',
  '  subgraph g1["Old #91;group#93;"]',
  '    b3["R"]',
  '  end',
  '  b1 -->|"calls"| b2',
  '  b3 --> b2',
  '  b1 -->|"x"| b2',
  '  b1 -->|"x"| b4',
  '  b4 --> b2',
  '  classDef added stroke:#2e7d32,stroke-width:3px',
  '  class b4,b5 added',
  '  classDef removed stroke:#c62828,stroke-width:3px,stroke-opacity:0.5',
  '  class b3 removed',
  '  classDef changed stroke:#b26a00,stroke-width:3px',
  '  class b1 changed',
  '  linkStyle 3,4 stroke:#2e7d32,stroke-width:3px',
  '  linkStyle 1,2 stroke:#c62828,stroke-width:3px,stroke-opacity:0.5',
  '```',
  '',
  COMPARISON_LEGEND,
  '',
].join('\n');

function fakeCanvas() {
  const listeners = new Map();
  const classes = new Set();
  const captured = new Set();
  return {
    classes,
    captured,
    addEventListener: (name, listener) => listeners.set(name, listener),
    fire: (name, event = {}) => listeners.get(name)({ button: 0, pointerId: 1, pointerType: 'mouse', clientX: 0, clientY: 0, hit: {}, preventDefault() {}, ...event }),
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture: (id) => captured.add(id),
    hasPointerCapture: (id) => captured.has(id),
    releasePointerCapture: (id) => captured.delete(id),
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
    },
  };
}

// Gestures over a fake canvas: `log` records what they report, in order, and a press's `hit` is
// what it landed on.
async function gestureRig({ doc, editable = true }) {
  const { createGestures } = await loadDiagramGestures();
  const rig = { canvas: fakeCanvas(), log: [], doc, editable, view: { x: 0, y: 0, k: 1 }, time: 1000, bands: [] };
  const report = (name) => (...args) => rig.log.push([name, ...args]);
  rig.gestures = createGestures({
    now: () => rig.time,
    host: {
      canEdit: () => rig.editable,
      document: () => rig.doc,
      view: () => rig.view,
      setView(view) {
        rig.view = view;
      },
      hit: (event) => ({ box: null, arrow: null, handle: false, ...event.hit }),
      settle: report('settle'),
      preview(next) {
        rig.doc = next;
        rig.log.push(['preview']);
      },
      moved: report('moved'),
      connected: report('connected'),
      select: report('select'),
      clearSelection: report('clear'),
      rename: report('rename'),
      add: report('add'),
      rubberBand(from, to) {
        const band = { from, to, removed: false, moveTo(point) { band.to = point; }, remove() { band.removed = true; } };
        rig.bands.push(band);
        return band;
      },
    },
  });
  rig.gestures.attach(rig.canvas);
  rig.reported = () => rig.log.filter(([name]) => name !== 'settle');
  rig.press = (clientX, clientY, hit = {}, extra = {}) => rig.canvas.fire('pointerdown', { clientX, clientY, hit, ...extra });
  rig.drag = (clientX, clientY, extra = {}) => rig.canvas.fire('pointermove', { clientX, clientY, ...extra });
  rig.lift = (clientX, clientY, extra = {}) => rig.canvas.fire('pointerup', { clientX, clientY, ...extra });
  rig.click = (clientX, clientY, hit = {}) => {
    rig.press(clientX, clientY, hit);
    rig.lift(clientX, clientY);
  };
  return rig;
}

async function gestureDocument() {
  const { checkDiagram } = await loadDiagramModel();
  return checkDiagram(diagramOf({
    groups: [{ id: 'g', label: 'G' }],
    boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('b', { x: 300, y: 0 }), diagramBox('c', { group: 'g', x: 600, y: 0 })],
    arrows: [diagramArrow('ab', 'a', 'b')],
  }));
}

// Every field present somewhere, every entry's keys written out of canonical order, one box with
// both optional fields and one with neither, and a group with no members.
function diagramFixture() {
  return {
    walkthroughs: [{ steps: [{ text: 'The skill starts the server.', arrows: ['starts'] }, { arrows: [], text: 'It waits.' }], name: 'Starting a review' }],
    arrows: [{ why: 'The skill runs it in the background.', label: 'starts', to: 'cli', from: 'skill', id: 'starts' }],
    boxes: [
      { y: 84, x: 60, group: 'server', files: ['server/cli.mjs'], kind: 'process', label: 'cli.mjs', id: 'cli' },
      { files: [], kind: 'agent', label: 'annotate skill', id: 'skill' },
    ],
    groups: [{ label: 'Server', id: 'server' }, { label: 'Empty', id: 'empty' }],
  };
}

const DIAGRAM_FIXTURE_TEXT = [
  '{',
  '  "groups": [',
  '    {"id":"server","label":"Server"},',
  '    {"id":"empty","label":"Empty"}',
  '  ],',
  '  "boxes": [',
  '    {"id":"cli","label":"cli.mjs","kind":"process","files":["server/cli.mjs"],"group":"server","x":60,"y":84},',
  '    {"id":"skill","label":"annotate skill","kind":"agent","files":[]}',
  '  ],',
  '  "arrows": [',
  '    {"id":"starts","from":"skill","to":"cli","label":"starts","why":"The skill runs it in the background."}',
  '  ],',
  '  "walkthroughs": [',
  '    {',
  '      "name": "Starting a review",',
  '      "steps": [',
  '        {"arrows":["starts"],"text":"The skill starts the server."},',
  '        {"arrows":[],"text":"It waits."}',
  '      ]',
  '    }',
  '  ]',
  '}',
  '',
].join('\n');

const DIAGRAM_FIXTURE_MERMAID = [
  '```mermaid',
  'flowchart TB',
  '  b2{{"annotate skill"}}',
  '  subgraph g1["Server"]',
  '    b1("cli.mjs")',
  '  end',
  '  b2 -->|"starts"| b1',
  '```',
  '',
  'Scenario: Starting a review',
  '',
  '```mermaid',
  'sequenceDiagram',
  '  participant b2 as annotate skill',
  '  participant b1 as cli.mjs',
  '  b2->>b1: starts',
  '  Note over b2,b1: The skill starts the server.',
  '  Note over b2,b1: It waits.',
  '```',
  '',
].join('\n');

async function assertDiagramRefuses(value, message, what) {
  const { DiagramViolation, checkDiagram } = await loadDiagramModel();
  try {
    checkDiagram(value);
  } catch (err) {
    assert(err instanceof DiagramViolation, `${what}: expected a DiagramViolation, got ${err.constructor.name}: ${err.message}`);
    assertEqual(err.message, message, what);
    return;
  }
  throw new CaseFailure(`${what}: expected "${message}", nothing was thrown`);
}

const positionsOf = (doc) => doc.boxes.map((box) => [box.id, box.x, box.y]);

function gapBetween(a, b) {
  const dx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.max(dx, dy);
}

// An error the way the viewer's `api` throws one.
function apiError(status, message) {
  return Object.assign(new Error(message), { status });
}

const viewerSession = (annotations = [], extra = {}) => ({
  root: '/r',
  scope: [],
  out: '/r/notes.json',
  overall: '',
  round: 0,
  rounds: [],
  overallReplies: [],
  annotations,
  ...extra,
});

const viewerNote = (id, anchor = { kind: 'scope' }, extra = {}) => ({ id, anchor, intent: 'change', body: id, createdAt: 't', ...extra });

// A controller over a fake `api` and a fake view. `routes` maps "METHOD /path" to a function of
// the body and the URL that answers the reply or throws. `calls` records every request with a
// copy of its body, `events` every view callback, `sleeps` every pause the controller asked for
// (answered at once); `h.overall`, `h.composer`, `h.editing` and `h.answer` are what the view
// shows and the human answers.
async function roundsHarness(routes) {
  const { createRounds } = await loadRounds();
  const h = { overall: '', composer: null, editing: null, answer: true, calls: [], events: [], sleeps: [] };
  const api = async (method, url, body) => {
    h.calls.push([method, url, body === undefined ? undefined : structuredClone(body)]);
    const route = routes[`${method} ${url.split('?')[0]}`];
    if (!route) {
      throw apiError(404, `no route for ${method} ${url}`);
    }
    return route(body, url);
  };
  h.rounds = createRounds({
    api,
    saveDelay: 5,
    sleep: async (ms) => {
      h.sleeps.push(ms);
    },
    view: {
      overall: () => h.overall,
      composer: () => h.composer,
      editing: () => h.editing,
      closeComposer: () => {
        h.events.push('closeComposer');
        h.composer = null;
        h.editing = null;
      },
      confirm: (text) => {
        h.events.push(['confirm', text]);
        return h.answer;
      },
      saveState: (text) => h.events.push(['saveState', text]),
      notify: (text, { error = false } = {}) => h.events.push(['notify', text, error]),
      clearNotice: () => h.events.push('clearNotice'),
      dropped: (notes) => h.events.push(['dropped', notes.map((a) => a.id)]),
      renderStatus: () => h.events.push('renderStatus'),
      renderControls: () => h.events.push(['controls', h.rounds.busy, h.rounds.ended]),
      refreshed: async () => {
        h.events.push('refreshed');
      },
      showEnd: (status) => h.events.push(['showEnd', status]),
    },
  });
  h.requests = () => h.calls.map(([method, url]) => `${method} ${url}`);
  h.take = () => h.events.splice(0);
  return h;
}

// A fake server holding `session`: GET answers it with `files`, a write stores the body, and a
// submit stamps the unsent notes with the next round. `extra` replaces any route.
function roundsRoutes(session, files = ['src/a.js', 'src/b/c.js'], extra = {}) {
  const server = structuredClone(session);
  const store = (body) => {
    server.overall = body.overall;
    server.annotations = structuredClone(body.annotations);
  };
  return {
    'GET /api/session': () => ({ session: structuredClone(server), files, changes: 2 }),
    'PUT /api/session': (body) => {
      store(body);
      return { ok: true, updatedAt: '2026-01-01T00:00:00.000Z' };
    },
    'POST /api/submit': (body) => {
      store(body);
      server.round += 1;
      server.rounds.push({ round: server.round, sentAt: 't', overall: body.overall });
      for (const a of server.annotations) {
        a.round ??= server.round;
      }
      return { ok: true, round: server.round };
    },
    'POST /api/finish': () => ({ ok: true, status: 'finished' }),
    'POST /api/cancel': () => ({ ok: true, status: 'cancelled' }),
    ...extra,
  };
}

const bodyIds = (call) => call[2].annotations.map((a) => a.id);

const ALLOWED = { paths: new Set(['src/a.js', 'src/b/c.js']), candidates: new Set(['split-parsing']), boxes: new Map(), arrows: new Map() };
const sendAllowed = (names = [], boxes = [], arrows = []) => ({
  candidates: new Set(names),
  boxes: new Map(boxes.map((id) => [id, id])),
  arrows: new Map(arrows.map((id) => [id, id])),
});

// The diagram the box and arrow note cases check against: `shared` names a box and an arrow
// both, and `quiet` is an unlabelled arrow.
const NOTE_DIAGRAM = {
  groups: [],
  boxes: [
    { id: 'cli', label: 'cli.mjs', kind: 'process', files: ['src/a.js', 'missing.js'] },
    { id: 'skill', label: 'annotate skill', kind: 'agent', files: [] },
    { id: 'shared', label: 'Shared box', kind: 'module', files: [] },
  ],
  arrows: [
    { id: 'starts', from: 'skill', to: 'cli', label: 'starts', why: '' },
    { id: 'shared', from: 'cli', to: 'shared', label: 'uses', why: '' },
    { id: 'quiet', from: 'shared', to: 'skill', label: '', why: '' },
  ],
  walkthroughs: [],
};

const DIAGRAM_ALLOWED = {
  ...ALLOWED,
  boxes: new Map([['cli', 'cli.mjs'], ['skill', 'annotate skill'], ['shared', 'Shared box']]),
  arrows: new Map([['starts', 'starts'], ['shared', 'uses'], ['quiet', '']]),
};

const CASES = [
  ['highlight: the vendored highlight.js loads and colours TSX across lines', async () => {
    // Imported here rather than at the top, so a missing or broken vendored file fails this
    // case by name instead of the whole run.
    const { highlightLines } = await import('../../ui/syntax.js');
    const lines = ['/* block', '   comment */', 'const s = `a ${x}', 'b`;', 'interface P { n: number }', 'const el = <Item key={1} />;'];
    const tokens = highlightLines(lines, 'a.tsx');
    assert(tokens.length === lines.length, `a.tsx: ${tokens.length} token lines for ${lines.length} lines`);
    tokens.forEach((line, i) => {
      assertEqual(line.map((t) => t.text).join(''), lines[i], `a.tsx line ${i + 1} text`);
    });
    const classOf = (i, text) => tokens[i].find((t) => t.text === text)?.className;
    const expect = (i, text, className) => {
      assert(classOf(i, text) === className, `a.tsx line ${i + 1} "${text}": expected ${className}, got ${classOf(i, text)}`);
    };
    expect(0, '/* block', 'hljs-comment');
    expect(1, '   comment */', 'hljs-comment');
    expect(2, 'const', 'hljs-keyword');
    expect(2, '`a ', 'hljs-string');
    expect(2, '${x}', 'hljs-string hljs-subst');
    expect(3, 'b`', 'hljs-string');
    expect(4, 'interface', 'hljs-keyword');
    expect(5, 'Item', 'language-xml hljs-tag hljs-name');
    assertEqual(highlightLines(['FROM node:22'], 'Dockerfile')[0][0], { className: 'hljs-keyword', text: 'FROM' }, 'Dockerfile FROM');
    assertEqual(
      highlightLines(['const a = 1; // x', ''], 'a.xyz'),
      [[{ className: null, text: 'const a = 1; // x' }], []],
      'an unknown extension renders plain',
    );
    await withServer(async ({ port, host }) => {
      for (const target of ['/syntax.js', '/vendor/highlight.min.js', '/vendor/dockerfile.min.js']) {
        const reply = await request(port, { target, headers: { host } });
        assert(reply.status === 200 && reply.type.startsWith('text/javascript'), `${target} got ${reply.status} ${reply.type}`);
      }
      const unlisted = await request(port, { target: '/vendor/LICENSE', headers: { host } });
      assert(unlisted.status === 404, `/vendor/LICENSE got ${unlisted.status}`);
    });
  }],
  ['viewer rounds: load, the anchor rule against the listing, the Send rule and the static route', async () => {
    const h = await roundsHarness(roundsRoutes(viewerSession()));
    const session = await h.rounds.load();
    assertEqual(session.round, 0, 'the loaded round');
    assertEqual(h.rounds.files, ['src/a.js', 'src/b/c.js'], 'the loaded listing');
    const listed = (anchor) => h.rounds.listed(anchor);
    assert(listed({ kind: 'scope' }), 'a scope anchor is not listed');
    for (const folder of ['src', 'src/b']) {
      assert(listed({ kind: 'folder', path: folder }), `the folder ${folder} is not listed`);
    }
    for (const folder of ['', '.', 'sr', 'src/a.js']) {
      assert(!listed({ kind: 'folder', path: folder }), `the folder "${folder}" is listed`);
    }
    assert(listed({ kind: 'file', path: 'src/a.js' }) && listed({ kind: 'range', path: 'src/b/c.js', start: 1, end: 1 }), 'a listed file is not listed');
    assert(!listed({ kind: 'file', path: 'src/x.js' }), 'an unlisted file is listed');
    assert(!h.rounds.canSend(), 'Send is allowed with nothing to send');
    h.overall = '  ';
    assert(!h.rounds.canSend(), 'Send is allowed for a blank overall text');
    h.overall = 'direction';
    assert(h.rounds.overallChanged() && h.rounds.canSend(), 'Send is refused for a new overall text');
    h.overall = '';
    h.rounds.addNote(viewerNote('n1'));
    h.rounds.updateNote('n1', { body: 'edited' });
    assertEqual(h.rounds.unsent().map((a) => a.body), ['edited'], 'an unsent note after an edit');
    assert(h.rounds.canSend(), 'Send is refused with an unsent note');
    h.rounds.deleteNote('n1');
    assertEqual(h.rounds.session.annotations, [], 'the notes after a delete');
    assertEqual(h.requests(), ['GET /api/session'], 'the requests');
    await withServer(async ({ port, host }) => {
      const reply = await request(port, { target: '/rounds.js', headers: { host } });
      assert(reply.status === 200 && reply.type.startsWith('text/javascript'), `/rounds.js got ${reply.status} ${reply.type}`);
    });
  }],
  ["viewer rounds: candidate notes follow the overview's names", async () => {
    const candidate = (id, name, extra) => viewerNote(id, { kind: 'candidate', name }, extra);
    const server = viewerSession([candidate('withheld', 'merge-io')]);
    const h = await roundsHarness(
      roundsRoutes(viewerSession(), undefined, {
        'GET /api/session': () => ({ session: structuredClone(server), files: ['src/a.js'], changes: 1 }),
      }),
    );
    await h.rounds.load();
    assert(!h.rounds.listed({ kind: 'candidate', name: 'split-parsing' }), 'a candidate is listed before the names are set');
    h.rounds.setCandidates(['split-parsing']);
    assert(h.rounds.listed({ kind: 'candidate', name: 'split-parsing' }), 'an overview candidate is not listed');
    assert(!h.rounds.listed({ kind: 'candidate', name: 'merge-io' }), 'a candidate outside the overview is listed');
    assert(!h.rounds.listed({ kind: 'candidate' }), 'a candidate anchor without a name is listed');
    assertEqual(h.rounds.unsent().map((a) => a.id), ['withheld'], 'the unsent notes');
    assert(h.rounds.withheld(h.rounds.session.annotations[0]), 'the stored note outside the overview is not withheld');
    assertEqual(h.rounds.sendable(), [], 'the sendable notes with only a withheld note');
    assert(!h.rounds.canSend(), 'Send is allowed with only a withheld note');
    assert(!h.rounds.withheld(candidate('sent', 'merge-io', { round: 1 })), 'a sent candidate note is withheld');
    h.rounds.addNote(candidate('local', 'split-parsing'));
    h.rounds.addNote(candidate('stray', 'cache-layer'));
    assertEqual(h.rounds.sendable().map((a) => a.id), ['local'], 'the sendable notes');
    assert(h.rounds.canSend(), 'Send is refused with a note on an overview candidate');
    h.take();
    await h.rounds.refresh();
    assertEqual(h.rounds.session.annotations.map((a) => a.id), ['withheld', 'local'], 'the notes after a refresh');
    assertEqual(h.take().filter((e) => Array.isArray(e) && e[0] === 'dropped'), [['dropped', ['stray']]], 'the notes a refresh dropped');
    h.rounds.setCandidates([]);
    assert(!h.rounds.listed({ kind: 'candidate', name: 'split-parsing' }), 'a candidate is listed once the names are cleared');
    assert(!h.rounds.sendHeld(), 'Send is held for a run without an overview');
    h.rounds.setCandidates(null);
    assert(!h.rounds.listed({ kind: 'candidate', name: 'split-parsing' }), 'a candidate is listed while the names are unknown');
    assert(h.rounds.sendHeld(), 'Send is not held while the names are unknown and candidate notes are unsent');
    assertEqual(h.rounds.sendable(), [], 'the sendable notes while the names are unknown');
    h.overall = 'direction';
    assert(!h.rounds.canSend(), 'Send is allowed for a new overall text while the names are unknown');
    h.take();
    await h.rounds.sendRound();
    assert(!h.requests().includes('POST /api/submit'), 'a held Send posted a round');
    h.rounds.addNote(viewerNote('scoped'));
    assert(!h.rounds.canSend(), 'Send is allowed for a scope note while candidate notes are unsent and the names unknown');
    h.rounds.deleteNote('withheld');
    h.rounds.deleteNote('local');
    assert(!h.rounds.sendHeld() && h.rounds.canSend(), 'Send stays held once no candidate note is unsent');
  }],
  ["viewer rounds: box and arrow notes follow the run's diagram", async () => {
    const box = (id, boxId, extra) => viewerNote(id, { kind: 'box', id: boxId, label: boxId }, extra);
    const arrow = (id, arrowId, extra) => viewerNote(id, { kind: 'arrow', id: arrowId, label: '' }, extra);
    const server = viewerSession([box('stored', 'gone')]);
    const h = await roundsHarness(
      roundsRoutes(viewerSession(), undefined, {
        'GET /api/session': () => ({ session: structuredClone(server), files: ['src/a.js'], changes: 1 }),
      }),
    );
    await h.rounds.load();
    assert(!h.rounds.listed({ kind: 'box', id: 'cli' }), 'a box is listed before the diagram is set');
    h.rounds.setDiagram(NOTE_DIAGRAM);
    assert(h.rounds.listed({ kind: 'box', id: 'cli' }) && h.rounds.listed({ kind: 'arrow', id: 'starts' }), 'a diagram element is not listed');
    assert(h.rounds.listed({ kind: 'box', id: 'shared' }) && h.rounds.listed({ kind: 'arrow', id: 'shared' }), 'an id a box and an arrow share is not listed for both');
    assert(!h.rounds.listed({ kind: 'box', id: 'starts' }), 'an arrow id is listed as a box');
    assert(!h.rounds.listed({ kind: 'arrow', id: 'cli' }), 'a box id is listed as an arrow');
    assert(!h.rounds.listed({ kind: 'box' }) && !h.rounds.listed({ kind: 'arrow', id: 'nope' }), 'an unknown or missing id is listed');
    assert(h.rounds.withheld(h.rounds.session.annotations[0]), 'a stored box note outside the diagram is not withheld');
    assertEqual(h.rounds.sendable(), [], 'the sendable notes with only a withheld box note');
    assert(!h.rounds.canSend(), 'Send is allowed with only a withheld box note');
    h.rounds.addNote(box('local', 'cli'));
    h.rounds.addNote(arrow('quiet', 'quiet'));
    h.rounds.addNote(box('stray', 'nope'));
    h.take();
    await h.rounds.refresh();
    assertEqual(h.rounds.session.annotations.map((a) => a.id), ['stored', 'local', 'quiet'], 'the notes after a refresh');
    assertEqual(h.take().filter((e) => Array.isArray(e) && e[0] === 'dropped'), [['dropped', ['stray']]], 'the notes a refresh dropped');
    const { noteCounts } = await loadOverviewModel();
    assertEqual(
      Object.fromEntries(noteCounts([box('a', 'cli'), box('b', 'cli'), arrow('c', 'cli'), arrow('d', 'quiet', { round: 1 }), viewerNote('e', { kind: 'file', path: 'src/a.js' })])),
      { 'box:cli': 2, 'arrow:cli': 1, 'arrow:quiet': 1, 'file:src/a.js': 1 },
      'the note counts with box and arrow notes',
    );
    h.rounds.setDiagram(null);
    assert(!h.rounds.listed({ kind: 'box', id: 'cli' }) && !h.rounds.listed({ kind: 'arrow', id: 'starts' }), 'an element is listed in a run without a diagram');
  }],
  ['viewer rounds: diagram changes, withheld and removed box notes, and the round lock', async () => {
    const { removeBox, createIds } = await loadDiagramEdit();
    const box = (id, boxId, extra) => viewerNote(id, { kind: 'box', id: boxId, label: boxId }, extra);
    const edited = removeBox(NOTE_DIAGRAM, 'shared');
    const h = await roundsHarness(roundsRoutes(viewerSession([box('held', 'shared'), box('sent', 'shared', { round: 1 })], { round: 1, rounds: [{ round: 1, sentAt: 't', overall: '' }], overallReplies: [{ body: 'ok', round: 1, createdAt: 't' }] })));
    await h.rounds.load();
    h.rounds.setDiagram(NOTE_DIAGRAM, NOTE_DIAGRAM);
    assert(h.rounds.changeCount() === 0, `changes with the document as its starting file: ${h.rounds.changeCount()}`);
    assertEqual(h.rounds.sendable().map((a) => a.id), ['held'], 'the sendable notes while the box exists');
    assert(!h.rounds.removed(h.rounds.session.annotations[1].anchor), 'a sent note on a box the diagram holds is removed');
    h.rounds.setDiagram(edited, NOTE_DIAGRAM);
    assert(h.rounds.changeCount() === 3, `changes after removing a box with two arrows: ${h.rounds.changeCount()}`);
    assert(h.rounds.withheld(h.rounds.session.annotations[0]), 'an unsent note on a removed box is not withheld');
    assertEqual(h.rounds.sendable(), [], 'the sendable notes after the box was removed');
    assert(h.rounds.canSend(), 'Send is refused with only diagram changes');
    assert(h.rounds.removed(h.rounds.session.annotations[1].anchor), 'a sent note on a removed box is not removed');
    assert(!h.rounds.removed({ kind: 'file', path: 'src/a.js' }), 'a file anchor reads as removed');
    h.rounds.setDiagram(edited, edited);
    assert(h.rounds.changeCount() === 0 && !h.rounds.canSend(), 'Send is allowed once the starting file is the document');
    h.rounds.setDiagram(NOTE_DIAGRAM, edited);
    assert(!h.rounds.withheld(h.rounds.session.annotations[0]), 'a note whose box returned is still withheld');
    assertEqual(h.rounds.sendable().map((a) => a.id), ['held'], 'the sendable notes once the box returned');
    h.rounds.addNote(box('fresh', 'shared'));
    h.editing = 'fresh';
    h.rounds.setDiagram(edited, NOTE_DIAGRAM);
    assertEqual(h.rounds.dropUnstored().map((a) => a.id), ['fresh'], 'the notes dropped once the box of a never-stored note was removed');
    assertEqual(h.rounds.session.annotations.map((a) => a.id), ['held', 'sent'], 'the notes after the drop keep the stored one');
    assert(h.editing === null, 'the composer on a dropped note stays open');
    assertEqual(h.rounds.dropUnstored(), [], 'a second drop removes a note');
    await h.rounds.save();
    assertEqual(h.calls.at(-1)[2].annotations.map((a) => a.id), ['held', 'sent'], 'the write after the drop carries a dropped note');
    assert(h.rounds.withheld(h.rounds.session.annotations[0]), 'the stored note on the removed box is not withheld');
    h.rounds.deleteNote('held');
    assertEqual(h.rounds.unsent(), [], 'the unsent notes after deleting the withheld box note');
    await h.rounds.save();
    assertEqual(h.calls.at(-1)[2].annotations.map((a) => a.id), ['sent'], 'the write after deleting the withheld box note carries it');

    const sentRound = { round: 1, rounds: [{ round: 1, sentAt: 't', overall: '' }] };
    const reply = { body: 'ok', round: 1, createdAt: 't' };
    const sessions = [
      ['round 0', viewerSession(), false],
      ['a round with no reply', viewerSession([viewerNote('n1', { kind: 'scope' }, { round: 1 })], sentRound), true],
      ['an overall reply', viewerSession([viewerNote('n1', { kind: 'scope' }, { round: 1 })], { ...sentRound, overallReplies: [reply] }), false],
      ['a note reply', viewerSession([viewerNote('n1', { kind: 'scope' }, { round: 1, replies: [reply] })], sentRound), false],
      ['a reply for an earlier round only', viewerSession([viewerNote('n1', { kind: 'scope' }, { round: 1, replies: [reply] }), viewerNote('n2', { kind: 'scope' }, { round: 2 })], { round: 2, rounds: [...sentRound.rounds, { round: 2, sentAt: 't', overall: '' }] }), true],
    ];
    for (const [what, session, out] of sessions) {
      const viewer = await roundsHarness(roundsRoutes(session));
      await viewer.rounds.load();
      assert(viewer.rounds.roundOut() === out, `the viewer's round lock with ${what}: ${viewer.rounds.roundOut()}`);
      assert(roundOut(session) === out, `the server's round lock with ${what}: ${roundOut(session)}`);
    }

    const ids = createIds(diagramOf({ boxes: [diagramBox('box-1')] }), ['box-3', 'arrow-2', 'other']);
    assertEqual([ids.next('box'), ids.next('arrow'), ids.next('box')], ['box-4', 'arrow-3', 'box-5'], 'ids seeded with ids the document no longer holds');
  }],
  ['diagram diff: each structural change by id, layout never listed', async () => {
    const { diffDiagrams } = await loadDiagramDiff();
    const { removeBox } = await loadDiagramEdit();
    const base = diagramOf({
      groups: [{ id: 'g1', label: 'G1' }, { id: 'g2', label: 'G2' }],
      boxes: [diagramBox('a', { group: 'g1', x: 0, y: 0 }), diagramBox('b', { group: 'g1' }), diagramBox('c')],
      arrows: [{ ...diagramArrow('x', 'a', 'b'), label: 'calls' }, diagramArrow('y', 'b', 'c')],
    });
    const frozen = JSON.stringify(base);
    const edit = (change) => {
      const doc = structuredClone(base);
      change(doc);
      return doc;
    };
    const find = (doc, id) => doc.boxes.find((entry) => entry.id === id);
    const arrowOf = (doc, id) => doc.arrows.find((entry) => entry.id === id);
    assertEqual(diffDiagrams(base, base), [], 'the same document');
    const layout = edit((doc) => {
      Object.assign(find(doc, 'a'), { x: 40, y: 80 });
      find(doc, 'b').files = ['src/b.js'];
      arrowOf(doc, 'x').why = 'because';
      doc.groups[0].label = 'Renamed group';
      doc.walkthroughs = [{ name: 'Tour', steps: [{ arrows: ['x'], text: 'A calls B.' }] }];
    });
    assertEqual(diffDiagrams(base, layout), [], 'positions, a move within a group, files, why, groups and walkthroughs');
    const evidenced = edit((doc) => Object.assign(arrowOf(doc, 'x'), { basis: 'derived', evidence: [{ file: 'src/a.js', line: 1 }], count: 1 }));
    assertEqual(diffDiagrams(base, evidenced), [], 'an arrow gaining a basis, evidence and a count');
    const rebased = structuredClone(evidenced);
    Object.assign(arrowOf(rebased, 'x'), { basis: 'asserted', evidence: [{ file: 'src/b.js', line: 2 }] });
    delete arrowOf(rebased, 'x').count;
    assertEqual(diffDiagrams(evidenced, rebased), [], 'an arrow changing its basis, evidence and count');
    assertEqual(diffDiagrams(evidenced, base), [], 'an arrow losing its basis, evidence and count');
    const added = edit((doc) => doc.boxes.push(diagramBox('d', { kind: 'store', group: 'g2' }), diagramBox('e')));
    assertEqual(
      diffDiagrams(base, added),
      [{ op: 'add-box', id: 'd', label: 'D', kind: 'store', group: 'g2' }, { op: 'add-box', id: 'e', label: 'E', kind: 'module', group: null }],
      'added boxes',
    );
    assertEqual(diffDiagrams(base, removeBox(base, 'c')), [{ op: 'remove-box', id: 'c', label: 'C' }, { op: 'remove-arrow', id: 'y', from: 'b', to: 'c', label: '' }], 'a removed box with its arrow');
    assertEqual(diffDiagrams(base, edit((doc) => (find(doc, 'a').label = 'Alpha'))), [{ op: 'rename-box', id: 'a', was: 'A', now: 'Alpha' }], 'a renamed box');
    assertEqual(diffDiagrams(base, edit((doc) => (find(doc, 'a').kind = 'agent'))), [{ op: 'change-kind', id: 'a', was: 'module', now: 'agent' }], 'a changed kind');
    const moved = edit((doc) => {
      find(doc, 'a').group = 'g2';
      delete find(doc, 'b').group;
      find(doc, 'c').group = 'g1';
    });
    assertEqual(
      diffDiagrams(base, moved),
      [
        { op: 'move-box', id: 'a', was: 'g1', now: 'g2' },
        { op: 'move-box', id: 'b', was: 'g1', now: null },
        { op: 'move-box', id: 'c', was: null, now: 'g1' },
      ],
      'boxes moved across groups, to and from no group',
    );
    assertEqual(diffDiagrams(base, edit((doc) => doc.arrows.push({ ...diagramArrow('z', 'c', 'a'), label: 'back' }))), [{ op: 'add-arrow', id: 'z', from: 'c', to: 'a', label: 'back' }], 'an added arrow');
    assertEqual(diffDiagrams(base, edit((doc) => (doc.arrows = doc.arrows.filter((a) => a.id !== 'x')))), [{ op: 'remove-arrow', id: 'x', from: 'a', to: 'b', label: 'calls' }], 'a removed arrow');
    assertEqual(diffDiagrams(base, edit((doc) => (arrowOf(doc, 'x').label = 'invokes'))), [{ op: 'relabel-arrow', id: 'x', was: 'calls', now: 'invokes' }], 'a relabelled arrow');
    const rewired = edit((doc) => Object.assign(arrowOf(doc, 'x'), { to: 'c', label: 'new' }));
    assertEqual(
      diffDiagrams(base, rewired),
      [{ op: 'remove-arrow', id: 'x', from: 'a', to: 'b', label: 'calls' }, { op: 'add-arrow', id: 'x', from: 'a', to: 'c', label: 'new' }],
      'an arrow whose end changed',
    );
    const mixed = edit((doc) => {
      doc.boxes = doc.boxes.filter((entry) => entry.id !== 'b');
      doc.arrows = [diagramArrow('w', 'a', 'd')];
      doc.boxes.push(diagramBox('d'));
      Object.assign(find(doc, 'a'), { label: 'Alpha', kind: 'agent', group: 'g2' });
    });
    assertEqual(
      diffDiagrams(base, mixed),
      [
        { op: 'remove-box', id: 'b', label: 'B' },
        { op: 'add-box', id: 'd', label: 'D', kind: 'module', group: null },
        { op: 'rename-box', id: 'a', was: 'A', now: 'Alpha' },
        { op: 'change-kind', id: 'a', was: 'module', now: 'agent' },
        { op: 'move-box', id: 'a', was: 'g1', now: 'g2' },
        { op: 'remove-arrow', id: 'x', from: 'a', to: 'b', label: 'calls' },
        { op: 'remove-arrow', id: 'y', from: 'b', to: 'c', label: '' },
        { op: 'add-arrow', id: 'w', from: 'a', to: 'd', label: '' },
      ],
      'the order across mixed changes',
    );
    assertEqual(
      diffDiagrams(diagramOf({}), base),
      [
        { op: 'add-box', id: 'a', label: 'A', kind: 'module', group: 'g1' },
        { op: 'add-box', id: 'b', label: 'B', kind: 'module', group: 'g1' },
        { op: 'add-box', id: 'c', label: 'C', kind: 'module', group: null },
        { op: 'add-arrow', id: 'x', from: 'a', to: 'b', label: 'calls' },
        { op: 'add-arrow', id: 'y', from: 'b', to: 'c', label: '' },
      ],
      'an empty starting file',
    );
    const loops = diagramOf({
      boxes: [diagramBox('a'), diagramBox('b')],
      arrows: [{ ...diagramArrow('s', 'a', 'a'), label: 'self' }, diagramArrow('p1', 'a', 'b'), diagramArrow('p2', 'a', 'b')],
    });
    assertEqual(
      diffDiagrams(loops, removeBox(loops, 'a')),
      [
        { op: 'remove-box', id: 'a', label: 'A' },
        { op: 'remove-arrow', id: 's', from: 'a', to: 'a', label: 'self' },
        { op: 'remove-arrow', id: 'p1', from: 'a', to: 'b', label: '' },
        { op: 'remove-arrow', id: 'p2', from: 'a', to: 'b', label: '' },
      ],
      'a removed box taking a self-loop and parallel arrows',
    );
    const mixedText = JSON.stringify(mixed);
    diffDiagrams(base, mixed);
    assert(JSON.stringify(base) === frozen && JSON.stringify(mixed) === mixedText, 'the diff changed its inputs');
  }],
  ['diagram compare: the union in order, a state per box and arrow read from the operations', async () => {
    const { compareDiagrams } = await loadDiagramCompare();
    const { diffDiagrams } = await loadDiagramDiff();
    const { current, proposed } = comparisonPair();
    const before = JSON.stringify([current, proposed]);
    const comparison = compareDiagrams(current, proposed);
    const ops = [
      { op: 'remove-box', id: 'r', label: 'R' },
      { op: 'add-box', id: 'n', label: 'N', kind: 'module', group: 'new' },
      { op: 'rename-box', id: 'a', was: 'A', now: 'Alpha' },
      { op: 'move-box', id: 'b', was: 'old', now: 'g1' },
      { op: 'change-kind', id: 'c', was: 'module', now: 'store' },
      { op: 'remove-arrow', id: 'rc', from: 'r', to: 'c', label: '' },
      { op: 'remove-arrow', id: 'w', from: 'a', to: 'c', label: 'wire' },
      { op: 'add-arrow', id: 'na', from: 'n', to: 'a', label: 'uses' },
      { op: 'add-arrow', id: 'w', from: 'a', to: 'm', label: 'rewired' },
      { op: 'relabel-arrow', id: 'l', was: 'was', now: 'now' },
    ];
    assertEqual(comparison.ops, ops, 'the operations');
    assertEqual(diffDiagrams(current, proposed), ops, 'the operations are the round changes');
    assertEqual(
      comparison.boxes.map(({ key, state }) => [key, state]),
      [['a', 'changed'], ['b', 'changed'], ['c', 'changed'], ['r', 'removed'], ['m', 'same'], ['n', 'added']],
      'box states: current order first, a rename, a move and a kind change each changed, proposed-only last',
    );
    assertEqual(
      comparison.arrows.map(({ key, state }) => [key, state]),
      [['ab', 'same'], ['rc', 'removed'], ['w~was', 'removed'], ['l', 'changed'], ['na', 'added'], ['w', 'added']],
      'arrow states: a removed box taking its arrow, a rewired arrow as two entries, a relabel changed',
    );
    assertEqual(
      comparison.arrows.filter(({ key }) => key.startsWith('w')).map(({ key, current: was, proposed: now }) => [key, (was ?? now).from, (was ?? now).to, (was ?? now).label]),
      [['w~was', 'a', 'c', 'wire'], ['w', 'a', 'm', 'rewired']],
      'a rewired and relabelled arrow: current ends removed, proposed ends added, no relabel',
    );
    assertEqual(
      comparison.groups.map(({ key, current: was, proposed: now }) => [key, was?.label ?? null, now?.label ?? null]),
      [['g1', 'G1', 'Group one'], ['old', 'Old', null], ['new', null, 'New']],
      'the union groups',
    );
    const [a] = comparison.boxes;
    assert(a.current === current.boxes[0] && a.proposed === proposed.boxes[1], 'an entry holds the boxes of both documents');
    assert(comparison.boxes.at(-1).current === null && comparison.boxes[3].proposed === null, 'an added box has no current version and a removed one no proposed');
    assert(JSON.stringify([current, proposed]) === before, 'the comparison changed its inputs');
  }],
  ['diagram compare: the document each mode draws', async () => {
    const { MODES, compareDiagrams, modeDocument } = await loadDiagramCompare();
    const { current, proposed } = comparisonPair();
    const comparison = compareDiagrams(current, proposed);
    const before = JSON.stringify(comparison);
    const arrow = (id, from, to, label) => diagramArrow(id, from, to, { label });
    assertEqual(MODES, ['as-is', 'changes', 'to-be'], 'the modes');
    assertEqual(
      modeDocument(comparison, 'as-is'),
      {
        groups: [{ id: 'g1', label: 'G1' }, { id: 'old', label: 'Old' }],
        boxes: [diagramBox('a', { group: 'g1', x: 0, y: 0 }), diagramBox('b', { group: 'old', x: 100, y: 0 }), diagramBox('c'), diagramBox('r'), diagramBox('m')],
        arrows: [arrow('ab', 'a', 'b', 'calls'), arrow('rc', 'r', 'c', ''), arrow('w~was', 'a', 'c', 'wire'), arrow('l', 'c', 'm', 'was')],
        walkthroughs: [],
      },
      'as-is: the current versions, a group only the current document has, a rewired arrow under its ~was key',
    );
    assertEqual(
      modeDocument(comparison, 'changes'),
      {
        groups: [{ id: 'g1', label: 'Group one' }, { id: 'old', label: 'Old' }, { id: 'new', label: 'New' }],
        boxes: [
          diagramBox('a', { label: 'Alpha', group: 'g1', x: 10, y: 20 }),
          diagramBox('b', { group: 'g1', x: 100, y: 0 }),
          diagramBox('c', { kind: 'store' }),
          diagramBox('r'),
          diagramBox('m', { x: 5, y: 5 }),
          diagramBox('n', { group: 'new' }),
        ],
        arrows: [
          arrow('ab', 'a', 'b', 'calls'),
          arrow('rc', 'r', 'c', ''),
          arrow('w~was', 'a', 'c', 'wire'),
          arrow('l', 'c', 'm', 'now'),
          arrow('na', 'n', 'a', 'uses'),
          arrow('w', 'a', 'm', 'rewired'),
        ],
        walkthroughs: [],
      },
      'changes: the union, proposed versions, the proposed position winning, the current one filling in, neither giving none',
    );
    assertEqual(
      modeDocument(comparison, 'to-be'),
      {
        groups: [{ id: 'g1', label: 'Group one' }, { id: 'new', label: 'New' }],
        boxes: [
          diagramBox('a', { label: 'Alpha', group: 'g1', x: 10, y: 20 }),
          diagramBox('b', { group: 'g1' }),
          diagramBox('c', { kind: 'store' }),
          diagramBox('m', { x: 5, y: 5 }),
          diagramBox('n', { group: 'new' }),
        ],
        arrows: [arrow('ab', 'a', 'b', 'calls'), arrow('l', 'c', 'm', 'now'), arrow('na', 'n', 'a', 'uses'), arrow('w', 'a', 'm', 'rewired')],
        walkthroughs: [],
      },
      'to-be: the proposed versions only',
    );
    const drawn = modeDocument(comparison, 'changes');
    Object.assign(drawn.boxes[0], { x: 999, label: 'moved' });
    drawn.arrows[0].label = 'edited';
    drawn.groups[0].label = 'edited';
    assert(JSON.stringify(comparison) === before && JSON.stringify(comparisonPair()) === JSON.stringify({ current, proposed }), 'a mode document shares an object with the comparison or its inputs');
    let refused = false;
    try {
      modeDocument(comparison, 'both');
    } catch {
      refused = true;
    }
    assert(refused, 'an unknown mode was accepted');
  }],
  ['diagram compare: what no operation lists is no change, and identical documents compare as no changes', async () => {
    const { MODES, compareDiagrams, modeDocument } = await loadDiagramCompare();
    const current = diagramOf({
      groups: [{ id: 'g', label: 'G' }],
      boxes: [diagramBox('a', { group: 'g', files: ['a.js'] }), diagramBox('b', { x: 0, y: 0 })],
      arrows: [diagramArrow('s', 'a', 'a', { label: 'self' }), diagramArrow('p1', 'a', 'b'), diagramArrow('p2', 'a', 'b', { why: 'one', basis: 'asserted' })],
    });
    const proposed = diagramOf({
      groups: [{ id: 'g', label: 'Renamed group' }],
      boxes: [diagramBox('a', { group: 'g', files: ['b.js'], x: 40, y: 40 }), diagramBox('b')],
      arrows: [
        diagramArrow('s', 'a', 'a', { label: 'self' }),
        diagramArrow('p1', 'a', 'b', { basis: 'derived', evidence: [{ file: 'a.js', line: 1 }], count: 2 }),
        diagramArrow('p2', 'a', 'b', { why: 'two', basis: 'inferred' }),
      ],
      walkthroughs: [{ name: 'Tour', steps: [{ arrows: ['s'], text: 'A calls itself.' }] }],
    });
    const differing = compareDiagrams(current, proposed);
    assertEqual(differing.ops, [], 'files, why, basis, evidence, count, positions, a group label and walkthroughs list no operation');
    assertEqual(
      [...differing.boxes, ...differing.arrows].map(({ key, state }) => [key, state]),
      [['a', 'same'], ['b', 'same'], ['s', 'same'], ['p1', 'same'], ['p2', 'same']],
      'every state same, a self-loop and parallel arrows included',
    );
    assertEqual(modeDocument(differing, 'changes').boxes.map(({ id, x, y }) => [id, x, y]), [['a', 40, 40], ['b', 0, 0]], 'positions of boxes no operation names');
    const identical = compareDiagrams(current, structuredClone(current));
    assertEqual(identical.ops, [], 'identical documents: no operation');
    assert([...identical.boxes, ...identical.arrows].every(({ state }) => state === 'same'), 'identical documents: a state other than same');
    const [asIs, changes, toBe] = MODES.map((mode) => modeDocument(identical, mode));
    assertEqual([changes, toBe], [asIs, asIs], 'identical documents: the three modes draw one document');
    assertEqual(asIs, current, 'identical documents: the document drawn is the document');
    const empty = compareDiagrams(diagramOf({}), diagramOf({}));
    assertEqual(empty, { ops: [], groups: [], boxes: [], arrows: [] }, 'two empty documents');
    assertEqual(modeDocument(empty, 'changes'), diagramOf({}), 'the changes document of two empty documents');
  }],
  ['diagram compare: the union is laid out once and every mode draws each box at its place there', async () => {
    const { MODES, compareDiagrams, layoutComparison, modeDocument } = await loadDiagramCompare();
    const { current, proposed } = comparisonPair();
    const comparison = compareDiagrams(current, proposed);
    const before = JSON.stringify(comparison);
    const union = layoutComparison(comparison);
    assertEqual(union.boxes.map(({ id }) => id), ['a', 'b', 'c', 'r', 'm', 'n'], 'the laid-out union holds every box in union order');
    assert(union.boxes.every((box) => Number.isFinite(box.x) && Number.isFinite(box.y)), 'a box of the laid-out union has no position');
    assertEqual(union.boxes.filter(({ id }) => ['a', 'm'].includes(id)).map(({ id, x, y }) => [id, x, y]), [['a', 10, 20], ['m', 5, 5]], 'the proposed positions stand');
    const place = new Map(union.boxes.map(({ id, x, y }) => [id, [x, y]]));
    for (const mode of MODES) {
      const drawn = modeDocument(comparison, mode, union);
      assert(drawn.boxes.every(({ id, x, y }) => place.get(id)[0] === x && place.get(id)[1] === y), `the ${mode} mode moved a box from its place in the union`);
      assertEqual(drawn.boxes.map(({ id }) => id), modeDocument(comparison, mode).boxes.map(({ id }) => id), `the ${mode} mode with the union draws the boxes it draws without`);
    }
    assert(JSON.stringify(comparison) === before, 'laying the comparison out changed it');
  }],
  ['diagram compare: a removed box standing where a proposed box stands is placed clear of it', async () => {
    const { compareDiagrams, layoutComparison } = await loadDiagramCompare();
    const { boxSize } = await loadDiagramModel();
    const current = diagramOf({ boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('r', { x: 200, y: 0 })] });
    const replaced = diagramOf({ boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('n', { x: 200, y: 0 })] });
    const rectOf = (box) => ({ x: box.x, y: box.y, ...boxSize(box) });
    const overlap = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
    const union = layoutComparison(compareDiagrams(current, replaced));
    const at = new Map(union.boxes.map((box) => [box.id, box]));
    assertEqual([at.get('a').x, at.get('a').y, at.get('n').x, at.get('n').y], [0, 0, 200, 0], 'the proposed positions stand');
    assert(!overlap(rectOf(at.get('r')), rectOf(at.get('n'))) && !overlap(rectOf(at.get('r')), rectOf(at.get('a'))), `a removed box is drawn on a proposed one: ${JSON.stringify(union.boxes)}`);
    const moved = diagramOf({ boxes: [diagramBox('a', { x: 200, y: 0 })] });
    const ontoRemoved = layoutComparison(compareDiagrams(current, moved));
    const r = ontoRemoved.boxes.find((box) => box.id === 'r');
    assert(!overlap(rectOf(r), rectOf(ontoRemoved.boxes.find((box) => box.id === 'a'))), 'a removed box is drawn under a box the proposal moved onto it');
    const apart = layoutComparison(compareDiagrams(current, diagramOf({ boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('n', { x: 600, y: 0 })] })));
    assertEqual(apart.boxes.map(({ id, x, y }) => [id, x, y]), [['a', 0, 0], ['r', 200, 0], ['n', 600, 0]], 'a removed box clear of every proposed box keeps its current position');
  }],
  ['diagram compare: marks in the changes mode only, and what a card says about a mark', async () => {
    const { MODES, changeLines, compareDiagrams, markOf } = await loadDiagramCompare();
    const { current, proposed } = comparisonPair();
    const comparison = compareDiagrams(current, proposed);
    const marks = (mode, entries) => entries.map((entry) => [entry.key, markOf(entry, mode)]);
    assertEqual(
      marks('changes', [...comparison.boxes, ...comparison.arrows]),
      [['a', 'changed'], ['b', 'changed'], ['c', 'changed'], ['r', 'removed'], ['m', null], ['n', 'added'], ['ab', null], ['rc', 'removed'], ['w~was', 'removed'], ['l', 'changed'], ['na', 'added'], ['w', 'added']],
      'changes: each entry marked with its state, a same one unmarked',
    );
    for (const mode of MODES.filter((name) => name !== 'changes')) {
      assert([...comparison.boxes, ...comparison.arrows].every((entry) => markOf(entry, mode) === null), `the ${mode} mode marks an entry`);
    }
    assert(markOf(undefined, 'changes') === null, 'an entry the comparison does not hold is marked');
    const lines = (type, key, mode = 'changes') => changeLines(comparison, mode, type, key);
    assertEqual(lines('box', 'a'), ['Renamed: A → Alpha'], 'a renamed box');
    assertEqual(lines('box', 'b'), ['Group: Old → Group one'], 'a moved box names each group by its label in its own document');
    assertEqual(lines('box', 'c'), ['Kind: module → store'], 'a kind change');
    assertEqual([lines('box', 'r'), lines('box', 'n'), lines('arrow', 'w~was'), lines('arrow', 'w')], [['Removed'], ['Added'], ['Removed'], ['Added']], 'removed and added entries');
    assertEqual(lines('arrow', 'l'), ['Label: was → now'], 'a relabelled arrow');
    assertEqual([lines('box', 'm'), lines('arrow', 'ab'), lines('box', 'a', 'as-is'), lines('arrow', 'l', 'to-be')], [[], [], [], []], 'no line for a same entry or outside the changes mode');
    const ungrouped = compareDiagrams(
      diagramOf({ boxes: [diagramBox('a')], arrows: [diagramArrow('aa', 'a', 'a', { label: 'x' })] }),
      diagramOf({ groups: [{ id: 'g', label: 'G' }], boxes: [diagramBox('a', { label: 'B', group: 'g', kind: 'store' })], arrows: [diagramArrow('aa', 'a', 'a')] }),
    );
    assertEqual(
      [changeLines(ungrouped, 'changes', 'box', 'a'), changeLines(ungrouped, 'changes', 'arrow', 'aa')],
      [['Renamed: A → B', 'Kind: module → store', 'Group: none → G'], ['Label: x → no label']],
      'a box with several edits lists each in operation order, no group reads none, an empty label reads no label',
    );
  }],
  ['diagram compare view: the seam the Diagram tab draws through, and the plain one outside a comparison', async () => {
    const { PLAIN_VIEW, createComparisonView } = await loadDiagramCompareView();
    const { arrowGeometry } = await loadDiagramModel();
    const { current, proposed } = comparisonPair();
    assertEqual([PLAIN_VIEW.markOf('box', 'a'), PLAIN_VIEW.cardRows('arrow', 'ab'), PLAIN_VIEW.toolbar(), PLAIN_VIEW.headIds()], [null, [], null, []], 'outside a comparison nothing is marked and no control is added');
    const plainDoc = diagramOf({ boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('b', { x: 200, y: 0 })], arrows: [diagramArrow('ab', 'a', 'b')] });
    assertEqual(PLAIN_VIEW.arrowShapes(plainDoc), arrowGeometry(plainDoc), 'outside a comparison the arrows are shaped over the document drawn');
    const view = (mode) => createComparisonView({ current, proposed, mode, changed: () => {} });
    const changes = view('changes');
    assertEqual([changes.mode, changes.empty(), changes.headIds()], ['changes', false, ['d-head-added', 'd-head-removed', 'd-head-changed']], 'a comparison drawn in the changes mode');
    const named = (type, keys) => keys.map((key) => changes.markOf(type, key)?.name ?? null);
    assertEqual(named('box', ['a', 'b', 'c', 'm', 'n', 'r']), ['changed', 'changed', 'changed', null, 'added', 'removed'], 'box marks in the changes mode');
    assertEqual(named('arrow', ['ab', 'l', 'na', 'rc']), [null, 'changed', 'added', 'removed'], 'arrow marks in the changes mode');
    assertEqual(changes.markOf('box', 'n'), { name: 'added', glyph: '+', label: 'Added' }, 'a mark carries its glyph and its legend name');
    for (const mode of ['as-is', 'to-be']) {
      assert(['a', 'b', 'c', 'm', 'n', 'r'].every((key) => view(mode).markOf('box', key) === null), `the ${mode} mode marks a box`);
    }
    const ids = (doc) => doc.boxes.map((box) => box.id).sort();
    const [asIs, toBe] = [view('as-is').document(), view('to-be').document()];
    assertEqual([ids(asIs), ids(changes.document()), ids(toBe)], [['a', 'b', 'c', 'm', 'r'], ['a', 'b', 'c', 'm', 'n', 'r'], ['a', 'b', 'c', 'm', 'n']], 'each mode draws its own boxes');
    const at = (doc, id) => doc.boxes.filter((box) => box.id === id).map(({ x, y }) => [x, y])[0];
    assertEqual([at(asIs, 'a'), at(asIs, 'r'), at(toBe, 'n')], [at(changes.document(), 'a'), at(changes.document(), 'r'), at(changes.document(), 'n')], 'a box stands at its union place in every mode');
    assert(changes.arrowShapes(toBe).every(({ id }) => changes.document().arrows.some((arrow) => arrow.id === id)), 'the arrows are shaped over the union');
  }],
  ['viewer rounds: writes run one at a time, each carrying the session as it stands at its turn', async () => {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    const h = await roundsHarness(
      roundsRoutes(viewerSession(), undefined, {
        'PUT /api/session': async () => {
          await gate;
          return { ok: true, updatedAt: '2026-01-01T00:00:00.000Z' };
        },
      }),
    );
    await h.rounds.load();
    h.rounds.addNote(viewerNote('n1'));
    h.overall = 'first';
    h.rounds.scheduleSave();
    assertEqual(h.take(), [['saveState', 'saving…']], 'the events of a scheduled save');
    await until(() => h.calls.length === 2, 'the debounced save');
    const sending = h.rounds.sendRound();
    h.overall = 'newest';
    await sleep(30);
    assertEqual(h.requests(), ['GET /api/session', 'PUT /api/session'], 'the requests while the save is held');
    release();
    await sending;
    assertEqual(h.requests(), ['GET /api/session', 'PUT /api/session', 'POST /api/submit', 'GET /api/session'], 'the requests after the Send');
    assertEqual(h.calls[1][2].overall, 'first', 'the overall text the save carried');
    assertEqual(h.calls[2][2], { overall: 'newest', annotations: [viewerNote('n1')] }, 'the body of the Send queued behind the save');
    const events = h.take();
    assertEqual(events[0], 'clearNotice', 'the first event of a Send');
    assertEqual(events[1], ['controls', true, false], 'the controls while sending');
    assert(events[2][0] === 'saveState' && events[2][1].startsWith('saved '), `the save's indicator: ${JSON.stringify(events[2])}`);
    assert(events[3][0] === 'saveState' && events[3][1].startsWith('round 1 sent '), `the Send's indicator: ${JSON.stringify(events[3])}`);
    assertEqual(events.slice(-2), ['refreshed', ['controls', false, false]], 'the last events of a Send');

    // A Send cancels a save still waiting for its delay: only the Send writes.
    const quiet = await roundsHarness(roundsRoutes(viewerSession()));
    await quiet.rounds.load();
    quiet.rounds.addNote(viewerNote('n2'));
    quiet.rounds.scheduleSave();
    await quiet.rounds.sendRound();
    await sleep(30);
    assertEqual(quiet.requests(), ['GET /api/session', 'POST /api/submit', 'GET /api/session'], 'the requests of a Send over a scheduled save');
  }],
  ['viewer rounds: a refresh takes the server copy in by ownership', async () => {
    let server = viewerSession();
    let files = ['src/a.js', 'src/b/c.js'];
    const h = await roundsHarness(
      roundsRoutes(viewerSession(), undefined, {
        'GET /api/session': () => ({ session: structuredClone(server), files, changes: 4 }),
      }),
    );
    await h.rounds.load();
    for (const note of [
      viewerNote('kept'),
      viewerNote('gone', { kind: 'file', path: 'src/b/c.js' }),
      viewerNote('stored', { kind: 'file', path: 'src/b/c.js' }),
      viewerNote('sentNow'),
    ]) {
      h.rounds.addNote(note);
    }
    h.overall = 'local overall';
    h.editing = 'sentNow';
    const reply = { body: 'answer', round: 1, createdAt: 't' };
    server = viewerSession([viewerNote('sentNow', { kind: 'scope' }, { body: 'as sent', round: 1, replies: [reply] }), viewerNote('stored', { kind: 'file', path: 'src/b/c.js' })], {
      overall: 'server overall',
      round: 1,
      rounds: [{ round: 1, sentAt: 't', overall: 'server overall' }],
      overallReplies: [reply],
    });
    files = ['src/a.js'];
    h.take();
    await h.rounds.refresh();
    const merged = h.rounds.session;
    assertEqual(merged.annotations.map((a) => a.id), ['sentNow', 'kept', 'stored'], 'the merged notes');
    assertEqual(merged.annotations[0], server.annotations[0], 'a sent note as the server holds it');
    assertEqual([merged.overall, merged.round, merged.overallReplies], ['local overall', 1, [reply]], 'the merged overall text, round and overall replies');
    assertEqual(h.rounds.files, ['src/a.js'], 'the refreshed listing');
    assertEqual(h.take(), ['closeComposer', ['saveState', 'saving…'], 'clearNotice', ['dropped', ['gone']], 'refreshed'], 'the events of a refresh');
    await until(() => h.calls.length === 3, 'the save that levels the server');
    assertEqual(bodyIds(h.calls[2]), ['sentNow', 'kept', 'stored'], 'the notes the levelling save carried');
    assertEqual(h.calls[2][2].overall, 'local overall', 'the overall text the levelling save carried');
    h.rounds.updateNote('sentNow', { body: 'forged' });
    h.rounds.deleteNote('sentNow');
    assertEqual(h.rounds.session.annotations[0].body, 'as sent', 'a sent note after an edit and a delete');

    // Copies that agree on what is unsent need no save.
    server = { ...server, overall: 'local overall', annotations: [server.annotations[0], viewerNote('kept'), server.annotations[1]] };
    h.take();
    await h.rounds.refresh();
    await sleep(30);
    assertEqual(h.take(), ['clearNotice', 'refreshed'], 'the events of a refresh that changes nothing');
    assertEqual(h.calls.length, 4, 'the requests after a refresh that changes nothing');
  }],
  ['viewer rounds: Send commits an open composer note, and each refusal', async () => {
    const h = await roundsHarness(roundsRoutes(viewerSession()));
    await h.rounds.load();
    h.composer = { dirty: () => false, commit: () => assert(false, 'a clean composer was committed') };
    await h.rounds.sendRound();
    assertEqual(h.requests(), ['GET /api/session'], 'the requests of a Send with nothing to send');
    h.composer = {
      dirty: () => true,
      commit: () => {
        h.rounds.addNote(viewerNote('c1'));
        h.composer = null;
      },
    };
    await h.rounds.sendRound();
    assertEqual(bodyIds(h.calls[1]), ['c1'], 'the notes a Send with only an open composer note carried');

    for (const [error, expected] of [
      [apiError(409, 'nothing to send'), ['notify', 'Nothing new to send.', false]],
      [apiError(500, 'boom'), ['notify', 'Send failed: boom', true]],
    ]) {
      const refused = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'POST /api/submit': () => { throw error; } }));
      await refused.rounds.load();
      refused.rounds.addNote(viewerNote('n1'));
      await refused.rounds.sendRound();
      assertEqual(refused.take(), ['clearNotice', ['controls', true, false], expected, ['controls', false, false]], `the events of a Send refused ${error.status}`);
    }

    const ending = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'POST /api/submit': () => { throw apiError(409, 'the run has ended'); } }));
    await ending.rounds.load();
    ending.rounds.addNote(viewerNote('n1'));
    await ending.rounds.sendRound();
    assertEqual(
      ending.take(),
      ['clearNotice', ['controls', true, false], ['controls', true, false], ['notify', 'The review has ended.', false], ['controls', true, false]],
      'the events of a Send refused because the run is ending',
    );
    assert(ending.rounds.busy, 'the controls came back while the run is ending');
    ending.rounds.scheduleSave();
    await sleep(30);
    assertEqual(ending.take(), [], 'the events of a save while the run is ending');
    assertEqual(ending.requests(), ['GET /api/session', 'POST /api/submit'], 'the requests while the run is ending');
    await ending.rounds.refresh();
    assertEqual(ending.take(), ['refreshed'], 'the events of a refresh while the run is ending');

    const saveEnding = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'PUT /api/session': () => { throw apiError(409, 'the run has ended'); } }));
    await saveEnding.rounds.load();
    await saveEnding.rounds.save();
    assertEqual(saveEnding.take(), [['controls', true, false], ['notify', 'The review has ended.', false]], 'the events of a save refused because the run is ending');
    const saveFails = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'PUT /api/session': () => { throw apiError(500, 'disk full'); } }));
    await saveFails.rounds.load();
    await saveFails.rounds.save();
    assertEqual(saveFails.take(), [['saveState', 'save failed: disk full']], 'the events of a failed save');
  }],
  ['viewer rounds: Finish and Cancel ask first, end the run once, and report a failure', async () => {
    const sent = viewerSession([viewerNote('s1', { kind: 'scope' }, { round: 1 })], { round: 1, rounds: [{ round: 1, sentAt: 't', overall: 'sent text' }] });
    const h = await roundsHarness(roundsRoutes(sent));
    await h.rounds.load();
    h.overall = 'sent text';
    h.answer = false;
    await h.rounds.finishRun();
    assertEqual(h.take(), [['confirm', 'Finish the review?']], 'the Finish dialog with nothing unsent');
    h.rounds.addNote(viewerNote('u1'));
    h.overall = 'edited';
    await h.rounds.finishRun();
    assertEqual(
      h.take(),
      [['confirm', 'Finish the review? Kept in the notes file but not sent to the agent: 1 unsent note and the overall direction edit.']],
      'the Finish dialog with unsent work',
    );
    assertEqual(h.requests(), ['GET /api/session'], 'the requests of a dismissed Finish');
    h.answer = true;
    await h.rounds.finishRun();
    assertEqual(h.calls[1].slice(0, 2), ['POST', '/api/finish'], 'the Finish request');
    assertEqual([h.calls[1][2].overall, bodyIds(h.calls[1])], ['edited', ['s1', 'u1']], 'the Finish body');
    assertEqual(h.take().slice(1), ['clearNotice', ['controls', true, false], ['showEnd', 'finished']], 'the events of a Finish');
    assert(h.rounds.ended, 'the run is not ended after a Finish');
    h.rounds.scheduleSave();
    await sleep(30);
    assertEqual([h.take(), h.calls.length], [[], 2], 'the events and requests of a save after the end');

    const cancel = await roundsHarness(roundsRoutes(viewerSession()));
    await cancel.rounds.load();
    cancel.composer = { dirty: () => true, commit: () => assert(false, 'Cancel committed the open composer') };
    await cancel.rounds.cancelRun();
    assertEqual(
      cancel.take(),
      [
        ['confirm', 'Cancel the review? The unsent notes are discarded: the agent never receives them, and the review ends. The note you are writing is discarded too.'],
        'closeComposer',
        'clearNotice',
        ['controls', true, false],
        ['showEnd', 'cancelled'],
      ],
      'the events of a Cancel over an open composer note',
    );

    const failing = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'POST /api/finish': () => { throw apiError(500, 'could not save'); } }));
    await failing.rounds.load();
    await failing.rounds.finishRun();
    assertEqual(failing.take().slice(1), ['clearNotice', ['controls', true, false], ['notify', 'Finish failed: could not save', true], ['controls', false, false]], 'the events of a failed Finish');
    assert(!failing.rounds.ended, 'a failed Finish ended the run');
    const ended = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'POST /api/cancel': () => { throw apiError(409, 'the run has ended'); } }));
    await ended.rounds.load();
    await ended.rounds.cancelRun();
    assertEqual(
      ended.take().slice(1),
      ['closeComposer', 'clearNotice', ['controls', true, false], ['controls', true, false], ['notify', 'The review has ended.', false]],
      'the events of a Cancel refused because the run is ending',
    );
    assert(!ended.rounds.ended, 'a refused Cancel raised the end overlay');

    // A change wait held across the Finish answers with the end too; the overlay comes up once.
    let answerWait;
    const held = new Promise((resolve) => {
      answerWait = resolve;
    });
    const both = await roundsHarness(roundsRoutes(viewerSession(), undefined, { 'GET /api/changes': () => held }));
    await both.rounds.load();
    const watching = both.rounds.watchChanges();
    await both.rounds.finishRun();
    answerWait({ status: 'finished', changes: 2 });
    await within(watching, 'the change wait after a Finish');
    assertEqual(both.events.filter((e) => e[0] === 'showEnd'), [['showEnd', 'finished']], 'the end overlays raised');
  }],
  ['viewer rounds: the change wait refreshes, backs off, reconnects and ends', async () => {
    const changes = [
      { status: 'changed', changes: 3 },
      'lost',
      { status: 'changed', changes: 4 },
      { status: 'changed', changes: 5 },
      { status: 'changed', changes: 6 },
      'lost',
      { status: 'finished', changes: 6 },
    ];
    let sessionCalls = 0;
    const h = await roundsHarness(
      roundsRoutes(viewerSession(), undefined, {
        'GET /api/session': () => {
          sessionCalls += 1;
          if (sessionCalls === 4) {
            throw apiError(500, 'down');
          }
          if (sessionCalls === 5) {
            throw apiError(0, 'unreachable');
          }
          return { session: viewerSession(), files: ['src/a.js'], changes: sessionCalls === 1 ? 2 : 5 };
        },
        'GET /api/changes': () => {
          const next = changes.shift();
          if (next === 'lost') {
            throw apiError(0, 'unreachable');
          }
          return next;
        },
      }),
    );
    await h.rounds.load();
    await within(h.rounds.watchChanges(), 'the change wait');
    assertEqual(
      h.requests(),
      [
        'GET /api/session',
        'GET /api/changes?after=2',
        'GET /api/session',
        'GET /api/changes?after=5',
        'GET /api/session',
        'GET /api/changes?after=5',
        'GET /api/session',
        'GET /api/changes?after=5',
        'GET /api/session',
        'GET /api/session',
        'GET /api/changes?after=5',
        'GET /api/session',
        'GET /api/changes?after=5',
        'GET /api/session',
        'GET /api/changes?after=5',
      ],
      'the requests of the change wait',
    );
    const [first, ...rest] = h.sleeps;
    assert(first > 900 && first <= 1000 && rest[3] > 900 && rest[3] <= 1000, `the pauses after a change: ${JSON.stringify(h.sleeps)}`);
    assertEqual([rest[0], rest[1], rest[2], rest[4]], [1000, 2000, 4000, 1000], 'the backoff after each failure');
    const events = h.events.filter((e) => e !== 'refreshed' && e !== 'clearNotice');
    assertEqual(
      events,
      [
        'renderStatus',
        'renderStatus',
        ['notify', 'The page could not refresh: down — retrying', true],
        'renderStatus',
        'renderStatus',
        'renderStatus',
        'renderStatus',
        ['showEnd', 'finished'],
      ],
      'the status events of the change wait',
    );
    assert(h.rounds.ended && h.rounds.connection === '', `the state after the end: ended ${h.rounds.ended}, connection "${h.rounds.connection}"`);
  }],
  ['viewer overview: the outline model groups rows, counts notes and serves the overview modules', async () => {
    const { buildOutline, noteCounts, CANDIDATE_COLOURS } = await loadOverviewModel();
    const entry = (p, churn, indentation, imports = []) => ({ path: p, lines: 10, churn, indentation, kind: null, role: null, exports: null, mixes: null, imports, outside: [] });
    const candidate = (name, files) => ({ name, tier: 'strong', category: 'in-process', files, next_change: 'x', next_sites: [], est_diff_lines: 1, deletion_test: 'x', friction: 'x' });
    const doc = checkOverview({
      version: 1,
      root: OVERVIEW_ROOT,
      scope: ['src'],
      generatedAt: '2026-10-30T12:00:00Z',
      files: [
        entry('src/a.js', 8, 20, ['src/b.js', 'src/lib/c.js']),
        entry('src/b.js', 2, 5),
        entry('src/lib/c.js', 4, 10, ['src/b.js']),
        entry('src/lib/deep/d.js', null, null),
        entry('tools/x.js', 0, 0),
        entry('notes.md', 0, 0),
      ],
      candidates: [candidate('one', ['src/a.js', 'src/b.js']), candidate('two', ['src/lib/c.js', 'src/a.js'])],
      notices: [],
    });
    const listing = ['notes.md', 'src/a.js', 'src/b.js', 'src/lib/c.js', 'src/lib/deep/d.js'];
    const listed = (anchor) => (anchor.kind === 'folder' ? anchor.path !== '' && anchor.path !== '.' && listing.some((p) => p.startsWith(`${anchor.path}/`)) : listing.includes(anchor.path));
    const shape = (row) =>
      row.type === 'folder'
        ? [row.type, row.path, row.name, row.depth, row.files, row.folders, row.listed]
        : [row.type, row.path, row.name, row.depth, row.folder, row.candidates, row.churnBar, row.tangleBar, row.listed, row.folderListed];
    const outline = buildOutline(doc, { listed });
    assertEqual(outline.groups.map((g) => g.entry), ['src', '.'], 'the groups');
    assertEqual(
      outline.groups[0].rows.map(shape),
      [
        ['folder', 'src', 'src', 0, 2, 1, true],
        ['file', 'src/a.js', 'a.js', 1, 'src', [0, 1], 1, 1, true, true],
        ['file', 'src/b.js', 'b.js', 1, 'src', [0], 0.25, 0.25, true, true],
        ['folder', 'src/lib', 'lib', 1, 1, 1, true],
        ['file', 'src/lib/c.js', 'c.js', 2, 'src/lib', [1], 0.5, 0.5, true, true],
        ['folder', 'src/lib/deep', 'deep', 2, 1, 0, true],
        ['file', 'src/lib/deep/d.js', 'd.js', 3, 'src/lib/deep', [], null, null, true, true],
      ],
      'the rows under src',
    );
    assertEqual(
      outline.groups[1].rows.map(shape),
      [
        ['folder', '.', '.', 0, 1, 1, false],
        ['file', 'notes.md', 'notes.md', 1, '', [], 0, 0, true, false],
        ['folder', 'tools', 'tools', 1, 1, 0, false],
        ['file', 'tools/x.js', 'x.js', 2, 'tools', [], 0, 0, false, false],
      ],
      'the rows under no scope entry',
    );
    assert(outline.groups[0].rows[1].file === doc.files[0] && outline.byPath.get('src/lib/c.js') === doc.files[2], 'a row does not carry its document entry');
    assertEqual(outline.importedBy.get('src/b.js'), ['src/a.js', 'src/lib/c.js'], 'imported-by of src/b.js');
    assertEqual(outline.importedBy.get('src/a.js'), [], 'imported-by of src/a.js');
    assertEqual(outline.candidatesOf('src/a.js'), [0, 1], 'the candidates touching src/a.js');
    assertEqual([outline.maxChurn, outline.maxIndent], [8, 20], 'the bar scales');
    assertEqual(
      buildOutline({ ...doc, scope: ['.'] }, { listed }).groups.map((g) => [g.entry, g.rows.map((r) => r.path)]),
      [['.', ['.', 'notes.md', 'src', 'src/a.js', 'src/b.js', 'src/lib', 'src/lib/c.js', 'src/lib/deep', 'src/lib/deep/d.js', 'tools', 'tools/x.js']]],
      'a scope of the root',
    );
    assertEqual(
      buildOutline({ ...doc, scope: ['src', 'src/lib'] }, { listed }).groups.map((g) => [g.entry, g.rows.map((r) => r.path)]),
      [['src', ['src', 'src/a.js', 'src/b.js']], ['src/lib', ['src/lib', 'src/lib/c.js', 'src/lib/deep', 'src/lib/deep/d.js']], ['.', ['.', 'notes.md', 'tools', 'tools/x.js']]],
      'a file under nested scope entries belongs to the longer one',
    );
    assertEqual(
      buildOutline({ ...doc, scope: ['src/a.js', 'src/lib'] }, { listed }).groups.map((g) => [g.entry, g.rows.map((r) => r.path)]),
      [['src/lib', ['src/lib', 'src/lib/c.js', 'src/lib/deep', 'src/lib/deep/d.js']], ['.', ['.', 'notes.md', 'src', 'src/a.js', 'src/b.js', 'tools', 'tools/x.js']]],
      'a file scope entry is grouped under its folder, not as a folder of its own',
    );
    const unmeasured = buildOutline({ ...doc, files: [entry('src/a.js', null, null)], candidates: [] }, { listed });
    assertEqual([unmeasured.maxChurn, unmeasured.groups[0].rows[1].churnBar], [1, null], 'a document without readings');
    assertEqual(buildOutline({ ...doc, files: [], candidates: [] }, { listed }).groups.map((g) => g.rows.map(shape)), [[['folder', 'src', 'src', 0, 0, 0, true]]], 'a document without files');
    const fixture = buildOutline(expectedOverview(OVERVIEW_ROOT), { listed: () => true });
    assertEqual(
      fixture.groups.map((g) => g.rows.map(shape)),
      [[['folder', 'src', 'src', 0, 2, 0, true], ['file', 'src/a.js', 'a.js', 1, 'src', [0], 1, 1, true, true], ['file', 'src/b.js', 'b.js', 1, 'src', [0], null, null, true, true]]],
      'the shape-check fixture',
    );
    assert(CANDIDATE_COLOURS.length > 1 && CANDIDATE_COLOURS.every((c) => /^#[0-9a-f]{6}$/.test(c)), 'the candidate palette is not a list of colours');
    const note = (anchor) => ({ id: 'n', anchor, intent: 'change', body: 'b', createdAt: 't' });
    const counts = noteCounts([
      note({ kind: 'scope' }),
      note({ kind: 'folder', path: 'src' }),
      note({ kind: 'file', path: 'src/a.js' }),
      note({ kind: 'range', path: 'src/b.js', start: 1, end: 1 }),
      note({ kind: 'range', path: 'src/b.js', start: 2, end: 3 }),
      note({ kind: 'candidate', name: 'split-parsing' }),
    ]);
    assertEqual(Object.fromEntries(counts), { 'folder:src': 1, 'file:src/a.js': 1, 'file:src/b.js': 2, 'candidate:split-parsing': 1 }, 'the note counts');
    await withServer(async ({ port, host }) => {
      const reply = await request(port, { target: '/overview.js', headers: { host } });
      assert(reply.status === 200 && reply.type.startsWith('text/javascript'), `/overview.js got ${reply.status} ${reply.type}`);
      const view = await request(port, { target: '/overview-view.js', headers: { host } });
      assert(view.status === 200 && view.type.startsWith('text/javascript'), `/overview-view.js got ${view.status} ${view.type}`);
    });
  }],
  ['annotations: anchor rule per kind', () => {
    const keep = (anchor) => cleanAnnotation({ anchor, body: 'b' }, ALLOWED) !== null;
    assert(keep({ kind: 'scope' }), 'a scope note with no path was dropped');
    assert(keep({ kind: 'folder', path: 'src/b' }), 'a folder note over a listed file was dropped');
    for (const folder of ['src/none', '.', '', 'src/b/', 'src/a.js']) {
      assert(!keep({ kind: 'folder', path: folder }), `a folder note on "${folder}" was kept`);
    }
    assert(!keep({ kind: 'folder' }), 'a folder note with no path was kept');
    for (const kind of ['file', 'range']) {
      assert(keep({ kind, path: 'src/a.js', start: 1, end: 1 }), `a ${kind} note on a listed file was dropped`);
      assert(!keep({ kind, path: 'src/x.js', start: 1, end: 1 }), `a ${kind} note on an unlisted file was kept`);
      assert(!keep({ kind, start: 1, end: 1 }), `a ${kind} note with no path was kept`);
    }
    assert(!keep({ kind: 'line', path: 'src/a.js' }), 'an unknown kind was kept');
    assert(cleanAnnotation({ anchor: { kind: 'scope' }, body: 42 }, ALLOWED) === null, 'a non-string body was kept');
    assert(cleanAnnotation(null, ALLOWED) === null, 'a null note was kept');

    const filled = cleanAnnotation({ anchor: { kind: 'scope' }, body: 'b', intent: 'x' }, ALLOWED);
    assert(typeof filled.id === 'string' && filled.id !== '', 'a missing id was not filled');
    assert(typeof filled.createdAt === 'string' && filled.createdAt !== '', 'a missing createdAt was not filled');
    assert(filled.intent === 'change', `an unknown intent became ${filled.intent}`);
    assertEqual(filled.anchor, { kind: 'scope' }, 'scope anchor');

    const stripped = cleanAnnotation(
      { id: 'n1', anchor: { kind: 'file', path: 'src/a.js', extra: 1 }, body: 'b', intent: 'question', createdAt: 't', junk: true },
      ALLOWED,
    );
    assertEqual(stripped, { id: 'n1', anchor: { kind: 'file', path: 'src/a.js' }, intent: 'question', body: 'b', createdAt: 't' }, 'cleaned note');
    assertEqual(Object.keys(stripped), ['id', 'anchor', 'intent', 'body', 'createdAt'], 'cleaned note keys');

    assertEqual(
      cleanAnnotation({ id: 'c1', anchor: { kind: 'candidate', name: 'split-parsing', path: 'src/a.js', start: 1 }, body: 'b', intent: 'change', createdAt: 't' }, ALLOWED),
      { id: 'c1', anchor: { kind: 'candidate', name: 'split-parsing' }, intent: 'change', body: 'b', createdAt: 't' },
      'cleaned candidate note',
    );
    assert(!keep({ kind: 'candidate', name: 'merge-io' }), 'a candidate note on a name outside the overview was kept');
    for (const name of [undefined, '', '-x', 'Split', 'a b', 42]) {
      assert(!keep({ kind: 'candidate', name }), `a candidate note named ${JSON.stringify(name)} was kept`);
    }
    assertEqual(
      cleanAnnotation({ id: 'c2', anchor: { kind: 'candidate', name: 'merge-io' }, body: 'b', createdAt: 't' }, null)?.anchor,
      { kind: 'candidate', name: 'merge-io' },
      'a candidate note read back from the file, outside the overview',
    );
    assert(cleanAnnotation({ anchor: { kind: 'candidate', name: 'Merge' }, body: 'b' }, null) === null, 'a candidate note read back with a bad name was kept');
  }],
  ['annotations: a new candidate note outside the overview refuses the write', () => {
    const session = {
      annotations: [
        { id: 's1', anchor: { kind: 'candidate', name: 'gone' }, intent: 'change', body: 'sent', createdAt: 't', round: 1 },
        { id: 'u1', anchor: { kind: 'candidate', name: 'gone' }, intent: 'change', body: 'unsent', createdAt: 't' },
      ],
    };
    const refuse = (annotations, allowed = ALLOWED) => refuseAnchors(session, { annotations }, allowed);
    const candidate = (name, extra = {}) => ({ anchor: { kind: 'candidate', name }, body: 'b', ...extra });
    assert(refuse([candidate('split-parsing'), { anchor: { kind: 'file', path: 'src/x.js' }, body: 'b' }]) === null, 'a known candidate and an unlisted file refused the write');
    assertEqual(refuse([{ anchor: { kind: 'scope' }, body: 'b' }, candidate('merge-io')]), 'entry 1: "merge-io" is not a candidate of this run\'s overview', 'one unknown candidate');
    assertEqual(
      refuse([candidate('merge-io'), candidate('split-parsing'), candidate('cache-layer', { id: 'n9' })]),
      'entry 0: "merge-io" is not a candidate of this run\'s overview; entry 2: "cache-layer" is not a candidate of this run\'s overview',
      'two unknown candidates',
    );
    assert(refuse([candidate('gone', { id: 'u1' })]) === null, 'a revision of a stored unsent candidate note refused the write');
    assert(refuse([candidate('gone', { id: 's1' })]) === null, 'an entry carrying a sent note id refused the write');
    for (const [name, shown] of [['Merge', '"Merge"'], ['', '""'], ['-x', '"-x"'], [42, '42'], [undefined, 'null']]) {
      assertEqual(refuse([candidate(name)]), `entry 0: ${shown} is not a candidate of this run's overview`, `a candidate name ${shown} that breaks the name rule`);
    }
    assert(refuse([{ anchor: { kind: 'candidate', name: 'split-parsing' }, body: 7 }]) === null, 'a known candidate with a malformed body refused the write');
    assertEqual(
      refuse([{ anchor: { kind: 'candidate', name: 'merge-io' }, body: 7 }]),
      'entry 0: "merge-io" is not a candidate of this run\'s overview',
      'an unknown candidate with a malformed body',
    );
    assert(refuseAnchors(session, { overall: 'o' }, ALLOWED) === null, 'a write without annotations was refused');
    assertEqual(
      refuse([candidate('split-parsing')], { paths: ALLOWED.paths, candidates: new Set() }),
      'entry 0: "split-parsing" is not a candidate of this run\'s overview',
      'a candidate note in a run without an overview',
    );
  }],
  ["annotations: box and arrow notes against the run's diagram", () => {
    const clean = (anchor, allowed = DIAGRAM_ALLOWED) => cleanAnnotation({ id: 'n', anchor, body: 'b', intent: 'change', createdAt: 't' }, allowed);
    assertEqual(
      clean({ kind: 'box', id: 'cli', label: 'forged', path: 'src/a.js', name: 'x' }),
      { id: 'n', anchor: { kind: 'box', id: 'cli', label: 'cli.mjs' }, intent: 'change', body: 'b', createdAt: 't' },
      'a box note takes its label from the diagram',
    );
    assertEqual(clean({ kind: 'arrow', id: 'starts' })?.anchor, { kind: 'arrow', id: 'starts', label: 'starts' }, 'an arrow note sent without a label');
    assertEqual(clean({ kind: 'arrow', id: 'quiet', label: 'forged' })?.anchor, { kind: 'arrow', id: 'quiet', label: '' }, 'a note on an unlabelled arrow');
    assertEqual(clean({ kind: 'box', id: 'shared' })?.anchor, { kind: 'box', id: 'shared', label: 'Shared box' }, 'the box of a shared id');
    assertEqual(clean({ kind: 'arrow', id: 'shared' })?.anchor, { kind: 'arrow', id: 'shared', label: 'uses' }, 'the arrow of a shared id');
    assert(clean({ kind: 'box', id: 'starts' }) === null, 'a box note on an arrow id was kept');
    assert(clean({ kind: 'arrow', id: 'cli' }) === null, 'an arrow note on a box id was kept');
    for (const id of ['nope', undefined, '', '-x', 'a b', 42]) {
      assert(clean({ kind: 'box', id }) === null, `a box note on ${JSON.stringify(id)} was kept`);
      assert(clean({ kind: 'arrow', id }) === null, `an arrow note on ${JSON.stringify(id)} was kept`);
    }
    assert(clean({ kind: 'box', id: 'cli' }, ALLOWED) === null, 'a box note in a run without a diagram was kept');
    assertEqual(clean({ kind: 'box', id: 'gone', label: 'Old name' }, null)?.anchor, { kind: 'box', id: 'gone', label: 'Old name' }, 'a box note read back keeps its label');
    assertEqual(clean({ kind: 'arrow', id: 'gone', label: 7 }, null)?.anchor, { kind: 'arrow', id: 'gone', label: '' }, 'a non-string label read back');
    assertEqual(clean({ kind: 'box', id: 'gone' }, null)?.anchor, { kind: 'box', id: 'gone', label: '' }, 'a missing label read back');
    assert(clean({ kind: 'box', id: 'Bad id' }, null) === null, 'a box note read back with a bad id was kept');

    const session = {
      annotations: [
        { id: 's1', anchor: { kind: 'box', id: 'gone', label: 'Gone' }, intent: 'change', body: 'sent', createdAt: 't', round: 1 },
        { id: 'u1', anchor: { kind: 'arrow', id: 'gone', label: '' }, intent: 'change', body: 'unsent', createdAt: 't' },
      ],
    };
    const refuse = (annotations, allowed = DIAGRAM_ALLOWED) => refuseAnchors(session, { annotations }, allowed);
    const note = (kind, id, extra = {}) => ({ anchor: { kind, id }, body: 'b', ...extra });
    assert(refuse([note('box', 'cli'), note('arrow', 'quiet'), { anchor: { kind: 'file', path: 'src/x.js' }, body: 'b' }]) === null, 'known elements and an unlisted file refused the write');
    assertEqual(
      refuse([note('box', 'cli'), note('arrow', 'nope'), { anchor: { kind: 'candidate', name: 'merge-io' }, body: 'b' }, note('box', undefined), note('box', '-x'), note('arrow', 42)]),
      [
        'entry 1: "nope" is not an arrow of this run\'s diagram',
        'entry 2: "merge-io" is not a candidate of this run\'s overview',
        'entry 3: null is not a box of this run\'s diagram',
        'entry 4: "-x" is not a box of this run\'s diagram',
        'entry 5: 42 is not an arrow of this run\'s diagram',
      ].join('; '),
      'unknown elements and an unknown candidate in one write',
    );
    assertEqual(refuse([note('box', 'cli')], ALLOWED), 'entry 0: "cli" is not a box of this run\'s diagram', 'a box note in a run without a diagram');
    assert(refuse([note('arrow', 'gone', { id: 'u1' })]) === null, 'a revision of a stored unsent arrow note refused the write');
    assert(refuse([note('box', 'gone', { id: 's1' })]) === null, 'an entry carrying a sent box note id refused the write');

    const resumed = restoreSession({ annotations: [{ id: 'b1', anchor: { kind: 'box', id: 'gone', label: 'Gone' }, body: 'kept', createdAt: 't' }] }, '/notes.json');
    applyEdits(resumed, { annotations: [{ id: 'b1', anchor: { kind: 'box', id: 'cli', label: 'cli.mjs' }, body: 'kept, revised' }] }, DIAGRAM_ALLOWED);
    assertEqual(
      resumed.annotations,
      [{ id: 'b1', anchor: { kind: 'box', id: 'gone', label: 'Gone' }, intent: 'change', body: 'kept, revised', createdAt: 't' }],
      'a resumed box note outside the diagram after a write',
    );
    throwsRun(
      () => restoreSession({ annotations: [{ anchor: { kind: 'arrow', id: 'ok' }, body: 'ok' }, { anchor: { kind: 'arrow', id: '.x' }, body: 'x' }] }, '/notes.json'),
      1,
      '1 of 2 notes are malformed (indices 1)',
    );
  }],
  ['annotations: range validity and excerpt cap', () => {
    const range = (fields) => cleanAnnotation({ anchor: { kind: 'range', path: 'src/a.js', ...fields }, body: 'b' }, ALLOWED);
    assertEqual(range({ start: '3', end: '5' })?.anchor, { kind: 'range', path: 'src/a.js', start: 3, end: 5, excerpt: '' }, 'string bounds');
    for (const [start, end] of [[0, 1], [5, 3], [1.5, 2], ['x', 2], [1, undefined]]) {
      assert(range({ start, end }) === null, `range ${start}-${end} was kept`);
    }
    const long = range({ start: 1, end: 1, excerpt: 'e'.repeat(4001) });
    assert(long.anchor.excerpt === 'e'.repeat(4000), `a 4001-character excerpt became ${long.anchor.excerpt.length} characters`);
    assert(range({ start: 1, end: 1, excerpt: 'e'.repeat(4000) }).anchor.excerpt.length === 4000, 'a 4000-character excerpt was cut');
    assert(range({ start: 1, end: 1, excerpt: 7 }).anchor.excerpt === '', 'a non-string excerpt was kept');
  }],
  ['resume: a stored note keeps its anchor through a full-array write', () => {
    const stored = {
      annotations: [{ id: 's1', anchor: { kind: 'file', path: 'old/gone.js' }, intent: 'change', body: 'first', createdAt: '2026-01-01T00:00:00Z' }],
    };
    const session = restoreSession(stored, '/notes.json');
    assertEqual(session.annotations[0]?.anchor, { kind: 'file', path: 'old/gone.js' }, 'resumed anchor outside the listing');
    applyEdits(
      session,
      { annotations: [{ id: 's1', anchor: { kind: 'file', path: 'src/a.js' }, intent: 'question', body: 'second', createdAt: 'other' }] },
      ALLOWED,
    );
    assertEqual(
      session.annotations,
      [{ id: 's1', anchor: { kind: 'file', path: 'old/gone.js' }, intent: 'question', body: 'second', createdAt: '2026-01-01T00:00:00Z' }],
      'note after the write',
    );
  }],
  ['resume: a new out-of-scope note is dropped, a removed id is deleted', () => {
    const session = restoreSession(
      {
        overall: 'before',
        annotations: [
          { id: 's1', anchor: { kind: 'scope' }, body: 'one' },
          { id: 's2', anchor: { kind: 'file', path: 'src/a.js' }, body: 'two' },
        ],
      },
      '/notes.json',
    );
    applyEdits(
      session,
      {
        overall: 'after',
        annotations: [
          { id: 's1', body: 'one, revised' },
          { id: 'n1', anchor: { kind: 'file', path: 'outside.js' }, body: 'dropped' },
          { id: 'n2', anchor: { kind: 'folder', path: 'src/b' }, body: 'kept' },
        ],
      },
      ALLOWED,
    );
    assertEqual(session.annotations.map((a) => a.id), ['s1', 'n2'], 'ids after the write');
    assert(session.annotations[0].body === 'one, revised', 'the stored note was not revised');
    assert(session.overall === 'after', 'the overall comment was not written');
  }],
  ['resume: refusals in-process', () => withTemp((dir) => {
    for (const [content, fragment] of [
      ['{', 'is not valid JSON'],
      ['{"a":1}', 'no annotations array'],
      ['[]', 'no annotations array'],
      ['null', 'no annotations array'],
      ['{"annotations": 1}', 'no annotations array'],
    ]) {
      const out = write(dir, 'notes.json', content);
      throwsRun(() => readStored(out), 1, fragment);
    }
    const out = write(dir, 'notes.json', '{"annotations": []}');
    assertEqual(readStored(out), { annotations: [] }, 'an empty notes file');
    throwsRun(
      () => restoreSession({ annotations: [{ anchor: { kind: 'scope' }, body: 'ok' }, { anchor: { kind: 'bogus' }, body: 'x' }] }, out),
      1,
      '1 of 2 notes are malformed (indices 1)',
    );
    throwsRun(
      () => restoreSession({ annotations: [{ anchor: { kind: 'candidate' }, body: 'x' }, { anchor: { kind: 'scope' }, body: 'ok' }] }, out),
      1,
      '1 of 2 notes are malformed (indices 0)',
    );
    const resumed = restoreSession({ annotations: [{ id: 'c1', anchor: { kind: 'candidate', name: 'merge-io' }, body: 'kept', createdAt: 't' }] }, out);
    applyEdits(resumed, { annotations: [{ id: 'c1', body: 'kept, revised' }] }, { paths: ALLOWED.paths, candidates: new Set() });
    assertEqual(
      resumed.annotations,
      [{ id: 'c1', anchor: { kind: 'candidate', name: 'merge-io' }, intent: 'change', body: 'kept, revised', createdAt: 't' }],
      'a resumed candidate note outside the overview after a write',
    );
    const absent = path.join(dir, 'absent.json');
    assert(readStored(absent) === null, 'an absent notes file did not start fresh');
    assert(!fs.existsSync(absent), 'reading an absent notes file created it');
  })],
  ['scope: paths outside the root are refused', () => withTemp((root) => {
    for (const raw of ['../x', '..', 'sub/../..', path.dirname(root), `${root}-sibling`, path.parse(root).root]) {
      throwsRun(() => scopePath(root, raw), 2, 'is outside');
    }
    for (const raw of ['.', '', root, `${root}/`]) {
      assert(scopePath(root, raw) === '.', `scope "${raw}" did not resolve to the root`);
    }
    assert(scopePath(root, path.join(root, 'sub', 'x')) === path.join('sub', 'x'), 'an absolute path inside the root was not made relative');
    assert(scopePath(root, 'sub/./x') === path.join('sub', 'x'), 'a relative path was not normalised');
  })],
  ['listing: walk skips symlinks', () => withTemp((root) => {
    write(root, 'a.txt', 'a\n');
    write(root, 'sub/b.txt', 'b\n');
    fs.symlinkSync(path.join(root, 'a.txt'), path.join(root, 'link.txt'));
    fs.symlinkSync(path.join(root, 'sub'), path.join(root, 'linkdir'));
    assert(!isRepository(root), `${root} is inside a git repository, so the walk is not what runs`);
    assertEqual(listFiles(root, []), ['a.txt', 'sub/b.txt'], 'walk listing');
    assertEqual(listFiles(root, ['sub']), ['sub/b.txt'], 'walk listing under a scope');
  })],
  ['listing: git branch skips symlinks', () => withTemp((root) => {
    execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' });
    write(root, 'a.txt', 'a\n');
    write(root, 'sub/b.txt', 'b\n');
    fs.symlinkSync(path.join(root, 'a.txt'), path.join(root, 'link.txt'));
    fs.symlinkSync(path.join(root, 'sub'), path.join(root, 'linkdir'));
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' }).trim();
    assert(fs.realpathSync(top) === root, `git sees ${top} as the repository, not ${root}`);
    const others = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n');
    assert(others.includes('link.txt'), 'git does not list the symlink, so the filter is not what drops it');
    assertEqual(listFiles(root, []), ['a.txt', 'sub/b.txt'], 'git listing');
    const notes = write(root, 'claudedocs/atlas/notes.json', '{}\n');
    assertEqual(listFiles(root, [], [notes]), ['a.txt', 'sub/b.txt'], 'git listing leaves out the notes file');
  })],
  ['reading: refusals and limits', () => withTemp((root) => withTemp((outside) => {
    write(outside, 'secret.txt', 'secret\n');
    fs.symlinkSync(path.join(outside, 'secret.txt'), path.join(root, 'link.txt'));
    const refused = { binary: true, reason: 'not a regular file inside the root' };
    assertEqual(readSource(root, 'link.txt'), { path: 'link.txt', ...refused }, 'a symlink out of the root');
    const escape = path.join('..', path.basename(outside), 'secret.txt');
    assertEqual(readSource(root, escape), { path: escape, ...refused }, 'a relative path out of the root');

    write(root, 'big.txt', Buffer.alloc(MAX_BYTES + 1, 'a'));
    const big = readSource(root, 'big.txt');
    assert(big.binary === true && big.reason.includes('above the 2 MB viewer limit'), `an oversize file read as ${JSON.stringify(big).slice(0, 120)}`);
    write(root, 'edge.txt', Buffer.alloc(MAX_BYTES, 'a'));
    assert(readSource(root, 'edge.txt').text?.length === MAX_BYTES, 'a file of exactly the limit was refused');

    const nulAt = (index) => {
      const buffer = Buffer.alloc(9000, 'a');
      buffer[index] = 0;
      return buffer;
    };
    write(root, 'bin.dat', nulAt(10));
    assertEqual(readSource(root, 'bin.dat'), { path: 'bin.dat', binary: true, reason: 'binary file' }, 'a NUL at byte 10');
    write(root, 'late.dat', nulAt(8000));
    assert(typeof readSource(root, 'late.dat').text === 'string', 'a NUL past the first 8000 bytes was read as binary');
    write(root, 'u.txt', 'héllo\n');
    assertEqual(readSource(root, 'u.txt'), { path: 'u.txt', text: 'héllo\n' }, 'a UTF-8 file');
  }))],
  ['overview: the shape check accepts a document and drops unknown fields', () => {
    assertEqual(checkOverview(overviewFixture(OVERVIEW_ROOT)), expectedOverview(OVERVIEW_ROOT), 'the checked document');
    const empty = { version: 1, root: OVERVIEW_ROOT, scope: ['.'], generatedAt: '2026-10-30T12:00:00.123Z', files: [], candidates: [], notices: [] };
    assertEqual(checkOverview(structuredClone(empty)), empty, 'a document with no files, candidates or notices');
    const mixed = overviewFixture(OVERVIEW_ROOT);
    Object.assign(mixed.files[0], { churn: null, role: null, mixes: null });
    assertEqual(checkOverview(mixed).files[0], { ...expectedOverview(OVERVIEW_ROOT).files[0], churn: null, role: null, mixes: null }, 'a file with some fields null and the rest set');
    const doc = overviewFixture(OVERVIEW_ROOT);
    doc.candidates[0].next_sites = [];
    assertEqual(checkOverview(doc).candidates[0].next_sites, [], 'a candidate with no next sites');
    const planted = JSON.parse(`{"__proto__": {"polluted": true}, ${JSON.stringify(overviewFixture(OVERVIEW_ROOT)).slice(1)}`);
    const checked = checkOverview(planted);
    assert(Object.getPrototypeOf(checked) === Object.prototype && checked.polluted === undefined, 'a __proto__ key reached the checked document');
  }],
  ['overview: the shape check refuses each violation', () => {
    const cases = [
      [() => null, 'overview: the document is not an object'],
      [(d) => [d], 'the document is not an object'],
      [(d) => { delete d.generatedAt; }, 'missing key generatedAt'],
      [(d) => { d.generatedAt = 'yesterday'; }, 'generatedAt is not an ISO 8601 UTC timestamp'],
      [(d) => { d.generatedAt = '3'; }, 'generatedAt is not an ISO 8601 UTC timestamp'],
      [(d) => { d.generatedAt = '2026-10-30'; }, 'generatedAt is not an ISO 8601 UTC timestamp'],
      [(d) => { d.generatedAt = '2026-10-30T12:00:00+02:00'; }, 'generatedAt is not an ISO 8601 UTC timestamp'],
      [(d) => { d.generatedAt = '2026-13-30T12:00:00Z'; }, 'generatedAt is not an ISO 8601 UTC timestamp'],
      [(d) => { d.version = 2; }, 'version is not the number 1'],
      [(d) => { d.root = 'work/repo'; }, 'root is not an absolute path'],
      [(d) => { d.scope = ['../elsewhere']; }, 'scope[0] is not . or a root-relative path'],
      [(d) => { d.files[1].path = 'src/../b.js'; }, 'files[1].path is not a root-relative path'],
      [(d) => { d.files[0].path = '/src/a.js'; }, 'files[0].path is not a root-relative path'],
      [(d) => { d.files[0].path = 'src\\a.js'; }, 'files[0].path is not a root-relative path'],
      [(d) => { d.files[1].path = 'src/a.js'; }, 'files[1].path duplicates files[0].path'],
      [(d) => { d.files[0].imports = ['src/c.js']; }, 'files[0].imports[0] is not an overview file'],
      [(d) => { d.files[0].imports = ['src/b.js', 'src/b.js']; }, 'files[0].imports[1] duplicates files[0].imports[0]'],
      [(d) => { d.files[0].lines = -1; }, 'files[0].lines is not a non-negative integer or null'],
      [(d) => { delete d.files[1].role; }, 'missing key files[1].role'],
      [(d) => { d.files[0].outside = null; }, 'files[0].outside is not an array of non-empty strings'],
      [(d) => { d.candidates.push(structuredClone(d.candidates[0])); }, 'candidates[1].name duplicates candidates[0].name'],
      [(d) => { d.candidates[0].name = 'Split Parsing'; }, 'candidates[0].name is not a name of lowercase letters, digits and hyphens'],
      [(d) => { d.candidates[0].tier = 'maybe'; }, 'candidates[0].tier is not one of strong, worth-exploring, speculative'],
      [(d) => { d.candidates[0].category = 'external'; }, 'candidates[0].category is not one of in-process, local-substitutable, remote-owned, true-external'],
      [(d) => { d.candidates[0].files = []; }, 'candidates[0].files is not a non-empty array'],
      [(d) => { d.candidates[0].files = ['src/c.js']; }, 'candidates[0].files[0] is not an overview file'],
      [(d) => { d.candidates[0].files = ['src/a.js', 'src/b.js', 'src/a.js']; }, 'candidates[0].files[2] duplicates candidates[0].files[0]'],
      [(d) => { d.candidates[0].files = ['src/b.js']; }, "candidates[0].next_sites[0].path is not one of the candidate's files"],
      [(d) => { d.candidates[0].next_sites[0].line = 0; }, 'candidates[0].next_sites[0].line is not an integer of at least 1'],
      [(d) => { d.candidates[0].next_sites[0].line = '3'; }, 'candidates[0].next_sites[0].line is not an integer of at least 1'],
      [(d) => { d.candidates[0].est_diff_lines = 1.5; }, 'candidates[0].est_diff_lines is not a non-negative integer'],
      [(d) => { d.candidates[0].friction = ''; }, 'candidates[0].friction is not a non-empty string'],
      [(d) => { d.notices = [3]; }, 'notices is not an array of non-empty strings'],
    ];
    for (const [mutate, fragment] of cases) {
      const doc = overviewFixture(OVERVIEW_ROOT);
      const replaced = mutate(doc);
      throwsRun(() => checkOverview(replaced === undefined ? doc : replaced), 1, fragment);
    }
    throwsRun(() => checkOverview(null, 'overview /x.json'), 1, 'overview /x.json: the document is not an object');
  }],
  ['overview: reading refusals and the size limit', () => withTemp((dir) => {
    assert(MAX_OVERVIEW_BYTES === 2097152, `the overview limit is ${MAX_OVERVIEW_BYTES} bytes`);
    const missing = path.join(dir, 'missing.json');
    throwsRun(() => readOverview(missing), 1, `overview ${missing}: not found`);
    throwsRun(() => readOverview(path.join(dir, 'missing', 'x.json')), 1, 'not found');
    fs.mkdirSync(path.join(dir, 'folder'));
    throwsRun(() => readOverview(path.join(dir, 'folder')), 1, 'folder: not a regular file');
    const big = write(dir, 'big.json', Buffer.alloc(MAX_OVERVIEW_BYTES + 1, ' '));
    throwsRun(() => readOverview(big), 1, 'big.json: 2.0 MB is above the 2 MB overview limit');
    const edge = write(dir, 'edge.json', Buffer.alloc(MAX_OVERVIEW_BYTES, 'a'));
    throwsRun(() => readOverview(edge), 1, 'edge.json: not valid JSON');
    const broken = write(dir, 'broken.json', '{');
    throwsRun(() => readOverview(broken), 1, `overview ${broken}: not valid JSON`);
    const shape = write(dir, 'shape.json', '[]');
    throwsRun(() => readOverview(shape), 1, `overview ${shape}: the document is not an object`);
    const good = write(dir, 'good.json', JSON.stringify(overviewFixture(OVERVIEW_ROOT)));
    assertEqual(readOverview(good), expectedOverview(OVERVIEW_ROOT), 'a valid overview file');
  })],
  ['diagram: the check accepts a document and rebuilds it in canonical key order', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const input = diagramFixture();
    const checked = checkDiagram(input);
    assertEqual(checked, {
      groups: [{ id: 'server', label: 'Server' }, { id: 'empty', label: 'Empty' }],
      boxes: [
        { id: 'cli', label: 'cli.mjs', kind: 'process', files: ['server/cli.mjs'], group: 'server', x: 60, y: 84 },
        { id: 'skill', label: 'annotate skill', kind: 'agent', files: [] },
      ],
      arrows: [{ id: 'starts', from: 'skill', to: 'cli', label: 'starts', why: 'The skill runs it in the background.' }],
      walkthroughs: [{ name: 'Starting a review', steps: [{ arrows: ['starts'], text: 'The skill starts the server.' }, { arrows: [], text: 'It waits.' }] }],
    }, 'the checked document');
    assertEqual(Object.keys(checked), ['groups', 'boxes', 'arrows', 'walkthroughs'], 'top-level key order');
    assertEqual(Object.keys(checked.groups[0]), ['id', 'label'], 'group key order');
    assertEqual(Object.keys(checked.boxes[0]), ['id', 'label', 'kind', 'files', 'group', 'x', 'y'], 'positioned box key order');
    assertEqual(Object.keys(checked.boxes[1]), ['id', 'label', 'kind', 'files'], 'a box without the optional keys');
    assertEqual(Object.keys(checked.arrows[0]), ['id', 'from', 'to', 'label', 'why'], 'arrow key order');
    assertEqual(Object.keys(checked.walkthroughs[0]), ['name', 'steps'], 'walkthrough key order');
    assertEqual(Object.keys(checked.walkthroughs[0].steps[0]), ['arrows', 'text'], 'step key order');
    input.boxes[0].files.push('other.js');
    input.walkthroughs[0].steps[0].arrows.push('starts');
    assertEqual(checked.boxes[0].files, ['server/cli.mjs'], 'the checked files alias the input');
    assertEqual(checked.walkthroughs[0].steps[0].arrows, ['starts'], 'the checked step arrows alias the input');
    assertEqual(checkDiagram(diagramOf({})), diagramOf({}), 'an empty diagram');
    const loops = diagramOf({ boxes: [diagramBox('a'), diagramBox('b', { x: -40, y: 0 })], arrows: [diagramArrow('1', 'a', 'a'), diagramArrow('2', 'a', 'b'), diagramArrow('3', 'a', 'b')] });
    assertEqual(checkDiagram(structuredClone(loops)), loops, 'a self-loop, parallel arrows and a negative position');
    const kinds = diagramOf({ boxes: [diagramBox('q', { kind: 'queue' }), diagramBox('e', { kind: 'external' })] });
    assertEqual(checkDiagram(structuredClone(kinds)), kinds, 'a queue box and an external box');
    const scrambled = {
      count: 3,
      evidence: [{ line: 4, file: 'src/a.js' }, { line: 9, file: 'src/a.js' }],
      basis: 'derived',
      why: 'w',
      label: 'calls',
      to: 'b',
      from: 'a',
      id: 'ab',
    };
    const based = checkDiagram(diagramOf({
      boxes: [diagramBox('a'), diagramBox('b')],
      arrows: [scrambled, diagramArrow('ba', 'b', 'a', { basis: 'asserted', evidence: [{ file: 'src/b.js', line: 1 }] }), diagramArrow('aa', 'a', 'a', { basis: 'inferred' })],
    }));
    assertEqual(Object.keys(based.arrows[0]), ['id', 'from', 'to', 'label', 'why', 'basis', 'evidence', 'count'], 'an arrow with basis, evidence and count, key order');
    assertEqual(based.arrows[0].evidence.map((entry) => Object.keys(entry)), [['file', 'line'], ['file', 'line']], 'evidence entry key order');
    assertEqual(based.arrows[0].evidence, [{ file: 'src/a.js', line: 4 }, { file: 'src/a.js', line: 9 }], 'one file cited at two lines');
    assertEqual(based.arrows[1], { id: 'ba', from: 'b', to: 'a', label: '', why: '', basis: 'asserted', evidence: [{ file: 'src/b.js', line: 1 }] }, 'an asserted arrow');
    assertEqual(based.arrows[2], { id: 'aa', from: 'a', to: 'a', label: '', why: '', basis: 'inferred' }, 'an inferred arrow');
    scrambled.evidence[0].line = 5;
    assertEqual(based.arrows[0].evidence[0].line, 4, 'the checked evidence aliases the input');
  }],
  ['diagram: the check refuses each violation', async () => {
    const cases = [
      [() => null, 'the document is not an object'],
      [(d) => [d], 'the document is not an object'],
      [(d) => { d.title = 'x'; }, 'the document has unknown key title'],
      [(d) => { delete d.arrows; }, 'missing key arrows'],
      [(d) => { d.boxes = {}; }, 'boxes is not an array'],
      [(d) => { d.groups[0].frame = {}; }, 'groups[0] has unknown key frame'],
      [(d) => { d.boxes[1].width = 120; }, 'boxes[1] has unknown key width'],
      [(d) => { d.boxes[0] = { bogus: 1 }; }, 'boxes[0] has unknown key bogus'],
      [(d) => { d.arrows[0].kind = 'call'; }, 'arrows[0] has unknown key kind'],
      [(d) => { d.walkthroughs[0].id = 'w'; }, 'walkthroughs[0] has unknown key id'],
      [(d) => { d.walkthroughs[0].steps[1].box = 'cli'; }, 'walkthroughs[0].steps[1] has unknown key box'],
      [(d) => { d.boxes[1] = 'skill'; }, 'boxes[1] is not an object'],
      [(d) => { d.walkthroughs[0].steps[0] = null; }, 'walkthroughs[0].steps[0] is not an object'],
      [(d) => { d.groups[1].id = 'server'; }, 'groups[1].id duplicates groups[0].id'],
      [(d) => { d.boxes[1].id = 'cli'; }, 'boxes[1].id duplicates boxes[0].id'],
      [(d) => { d.arrows.push(structuredClone(d.arrows[0])); }, 'arrows[1].id duplicates arrows[0].id'],
      [(d) => { d.walkthroughs.push(structuredClone(d.walkthroughs[0])); }, 'walkthroughs[1].name duplicates walkthroughs[0].name'],
      [(d) => { d.arrows[0].from = 'nobody'; }, 'arrows[0].from names no box nobody'],
      [(d) => { d.arrows[0].to = 'nowhere'; }, 'arrows[0].to names no box nowhere'],
      [(d) => { d.boxes[1].group = 'ghost'; }, 'boxes[1].group names no group ghost'],
      [(d) => { d.walkthroughs[0].steps[0].arrows = ['starts', 'gone']; }, 'walkthroughs[0].steps[0].arrows[1] names no arrow gone'],
      [(d) => { d.boxes[0].kind = 'service'; }, 'boxes[0].kind is not one of module, process, agent, actor, store, concept, queue, external'],
      [(d) => { d.boxes[0].x = 1.5; }, 'boxes[0].x is not a safe integer'],
      [(d) => { d.boxes[0].y = '84'; }, 'boxes[0].y is not a safe integer'],
      [(d) => { d.boxes[0].x = 2 ** 53; }, 'boxes[0].x is not a safe integer'],
      [(d) => { delete d.boxes[0].y; }, 'boxes[0].x and boxes[0].y must be given together'],
      [(d) => { d.boxes[1].y = 3; }, 'boxes[1].x and boxes[1].y must be given together'],
      [(d) => { d.boxes[1].id = '-skill'; }, 'boxes[1].id is not an id'],
      [(d) => { d.arrows[0].id = 'a b'; }, 'arrows[0].id is not an id'],
      [(d) => { d.groups[0].id = 3; }, 'groups[0].id is not an id'],
      [(d) => { d.groups[0].label = ''; }, 'groups[0].label is not a non-empty string'],
      [(d) => { delete d.boxes[0].label; }, 'missing key boxes[0].label'],
      [(d) => { d.arrows[0].why = null; }, 'arrows[0].why is not a string'],
      [(d) => { d.boxes[0].files = 'server/cli.mjs'; }, 'boxes[0].files is not an array'],
      [(d) => { d.boxes[0].files = ['/abs/cli.mjs']; }, 'boxes[0].files[0] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['a.js', 'server/../cli.mjs']; }, 'boxes[0].files[1] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['server\\cli.mjs']; }, 'boxes[0].files[0] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['C:/server/cli.mjs']; }, 'boxes[0].files[0] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['server/']; }, 'boxes[0].files[0] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['./cli.mjs']; }, 'boxes[0].files[0] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['']; }, 'boxes[0].files[0] is not a diagram path'],
      [(d) => { d.boxes[0].files = ['a.js', 'b.js', 'a.js']; }, 'boxes[0].files[2] duplicates boxes[0].files[0]'],
      [(d) => { d.walkthroughs[0].steps = []; }, 'walkthroughs[0].steps is not a non-empty array'],
      [(d) => { d.walkthroughs[0].name = ''; }, 'walkthroughs[0].name is not a non-empty string'],
      [(d) => { d.walkthroughs[0].steps[1].text = ''; }, 'walkthroughs[0].steps[1].text is not a non-empty string'],
      [(d) => { d.walkthroughs[0].steps[0].arrows = [3]; }, 'walkthroughs[0].steps[0].arrows[0] is not an id'],
      [(d) => { d.groups[0].label = ''; d.boxes[0].kind = 'service'; }, 'groups[0].label is not a non-empty string'],
      [(d) => { d.boxes[1].group = 'ghost'; d.groups[1].id = 'server'; }, 'groups[1].id duplicates groups[0].id'],
    ];
    for (const [mutate, message] of cases) {
      const doc = diagramFixture();
      const replaced = mutate(doc);
      await assertDiagramRefuses(replaced === undefined ? doc : replaced, message, message);
    }
    const cite = (file, line) => ({ file, line });
    const one = [cite('src/a.js', 3)];
    const arrowCases = [
      [{ basis: 'guess', evidence: one }, 'arrows[0].basis is not one of derived, asserted, inferred'],
      [{ basis: null }, 'arrows[0].basis is not one of derived, asserted, inferred'],
      [{ basis: 'asserted', evidence: {} }, 'arrows[0].evidence is not an array of 1 to 5 entries'],
      [{ basis: 'asserted', evidence: null }, 'arrows[0].evidence is not an array of 1 to 5 entries'],
      [{ basis: 'asserted', evidence: [] }, 'arrows[0].evidence is not an array of 1 to 5 entries'],
      [{ basis: 'asserted', evidence: [1, 2, 3, 4, 5, 6].map((n) => cite('src/a.js', n)) }, 'arrows[0].evidence is not an array of 1 to 5 entries'],
      [{ basis: 'asserted', evidence: ['src/a.js'] }, 'arrows[0].evidence[0] is not an object'],
      [{ basis: 'asserted', evidence: [{ file: 'src/a.js', line: 3, column: 2 }] }, 'arrows[0].evidence[0] has unknown key column'],
      [{ basis: 'asserted', evidence: [{ line: 3 }] }, 'missing key arrows[0].evidence[0].file'],
      [{ basis: 'asserted', evidence: [{ file: 'src/a.js' }] }, 'missing key arrows[0].evidence[0].line'],
      [{ basis: 'asserted', evidence: [cite('/abs/a.js', 3)] }, 'arrows[0].evidence[0].file is not a diagram path'],
      [{ basis: 'asserted', evidence: [cite('src/a.js', 1), cite('src/../a.js', 3)] }, 'arrows[0].evidence[1].file is not a diagram path'],
      [{ basis: 'asserted', evidence: [cite('./a.js', 3)] }, 'arrows[0].evidence[0].file is not a diagram path'],
      [{ basis: 'asserted', evidence: [cite('src//a.js', 3)] }, 'arrows[0].evidence[0].file is not a diagram path'],
      [{ basis: 'asserted', evidence: [cite('C:\\a.js', 3)] }, 'arrows[0].evidence[0].file is not a diagram path'],
      [{ basis: 'asserted', evidence: [cite('src/a.js', 0)] }, 'arrows[0].evidence[0].line is not an integer of 1 or more'],
      [{ basis: 'asserted', evidence: [cite('src/a.js', 1.5)] }, 'arrows[0].evidence[0].line is not an integer of 1 or more'],
      [{ basis: 'asserted', evidence: [cite('src/a.js', '3')] }, 'arrows[0].evidence[0].line is not an integer of 1 or more'],
      [{ basis: 'asserted', evidence: [cite('src/a.js', 3), cite('src/b.js', 3), cite('src/a.js', 3)] }, 'arrows[0].evidence[2] duplicates arrows[0].evidence[0]'],
      [{ basis: 'derived', evidence: one, count: 0 }, 'arrows[0].count is not an integer of 1 or more'],
      [{ basis: 'derived', evidence: one, count: null }, 'arrows[0].count is not an integer of 1 or more'],
      [{ evidence: one }, 'missing key arrows[0].basis'],
      [{ count: 2 }, 'missing key arrows[0].basis'],
      [{ basis: 'derived' }, 'missing key arrows[0].evidence'],
      [{ basis: 'asserted', count: 1 }, 'missing key arrows[0].evidence'],
      [{ basis: 'inferred', evidence: one }, 'arrows[0].evidence is not allowed on an inferred arrow'],
      [{ basis: 'asserted', evidence: one, count: 1 }, 'arrows[0].count is not allowed unless basis is derived'],
      [{ basis: 'inferred', count: 1 }, 'arrows[0].count is not allowed unless basis is derived'],
    ];
    for (const [extra, message] of arrowCases) {
      const doc = diagramFixture();
      Object.assign(doc.arrows[0], extra);
      await assertDiagramRefuses(doc, message, message);
    }
    const text = JSON.stringify(diagramFixture());
    await assertDiagramRefuses(JSON.parse(`{"__proto__": {"polluted": true}, ${text.slice(1)}`), 'the document has unknown key __proto__', 'a top-level __proto__ key');
    await assertDiagramRefuses(JSON.parse(text.replace('"files":[],', '"__proto__":{},"files":[],')), 'boxes[1] has unknown key __proto__', 'a __proto__ key on a box');
  }],
  ['diagram: canonical serialization is fixed and round-trips byte for byte', async () => {
    const { checkDiagram, serializeDiagram } = await loadDiagramModel();
    assertEqual(serializeDiagram(checkDiagram(diagramFixture())), DIAGRAM_FIXTURE_TEXT, 'the canonical text of the fixture');
    assertEqual(serializeDiagram(diagramOf({})), '{\n  "groups": [],\n  "boxes": [],\n  "arrows": [],\n  "walkthroughs": []\n}\n', 'an empty diagram');
    const awkward = checkDiagram(diagramOf({
      groups: [{ id: 'g', label: 'Group "one"' }],
      boxes: [
        { label: 'Ünïcode\nbox', id: 'a', kind: 'store', files: ['b.js', 'a.js'], group: 'g' },
        { id: 'b', label: 'B', kind: 'actor', files: [], x: -5, y: 0 },
      ],
      walkthroughs: [{ name: 'W', steps: [{ arrows: [], text: 'one' }, { text: 'two', arrows: [] }] }, { name: 'V', steps: [{ arrows: [], text: 'v' }] }],
    }));
    const expected = [
      '{',
      '  "groups": [',
      String.raw`    {"id":"g","label":"Group \"one\""}`,
      '  ],',
      '  "boxes": [',
      String.raw`    {"id":"a","label":"Ünïcode\nbox","kind":"store","files":["b.js","a.js"],"group":"g"},`,
      '    {"id":"b","label":"B","kind":"actor","files":[],"x":-5,"y":0}',
      '  ],',
      '  "arrows": [],',
      '  "walkthroughs": [',
      '    {',
      '      "name": "W",',
      '      "steps": [',
      '        {"arrows":[],"text":"one"},',
      '        {"arrows":[],"text":"two"}',
      '      ]',
      '    },',
      '    {',
      '      "name": "V",',
      '      "steps": [',
      '        {"arrows":[],"text":"v"}',
      '      ]',
      '    }',
      '  ]',
      '}',
      '',
    ].join('\n');
    const text = serializeDiagram(awkward);
    assertEqual(text, expected, 'quotes, a line break, non-ASCII, unsorted files and two walkthroughs');
    assertEqual(serializeDiagram(checkDiagram(JSON.parse(text))), text, 'serialize → parse → serialize');
    assertEqual(serializeDiagram(checkDiagram(JSON.parse(DIAGRAM_FIXTURE_TEXT))), DIAGRAM_FIXTURE_TEXT, 'the fixture text round trip');
    const based = checkDiagram(diagramOf({
      boxes: [diagramBox('a', { kind: 'queue' }), diagramBox('b', { kind: 'external' })],
      arrows: [
        { count: 7, evidence: [{ line: 4, file: 'src/a.js' }, { file: 'src/a.js', line: 12 }], basis: 'derived', why: '', label: 'calls', to: 'b', from: 'a', id: 'd' },
        diagramArrow('s', 'b', 'a', { why: 'w', basis: 'asserted', evidence: [{ file: 'src/b.js', line: 1 }] }),
        diagramArrow('i', 'a', 'a', { basis: 'inferred' }),
      ],
    }));
    const basedText = [
      '{',
      '  "groups": [],',
      '  "boxes": [',
      '    {"id":"a","label":"A","kind":"queue","files":[]},',
      '    {"id":"b","label":"B","kind":"external","files":[]}',
      '  ],',
      '  "arrows": [',
      '    {"id":"d","from":"a","to":"b","label":"calls","why":"","basis":"derived","evidence":[{"file":"src/a.js","line":4},{"file":"src/a.js","line":12}],"count":7},',
      '    {"id":"s","from":"b","to":"a","label":"","why":"w","basis":"asserted","evidence":[{"file":"src/b.js","line":1}]},',
      '    {"id":"i","from":"a","to":"a","label":"","why":"","basis":"inferred"}',
      '  ],',
      '  "walkthroughs": []',
      '}',
      '',
    ].join('\n');
    assertEqual(serializeDiagram(based), basedText, 'the new kinds and a derived, an asserted and an inferred arrow, each arrow on one line');
    assertEqual(serializeDiagram(checkDiagram(JSON.parse(basedText))), basedText, 'the basis and evidence text round trip');
    const moved = { ...awkward, boxes: [{ y: 2, x: 1, group: 'g', files: [], kind: 'module', label: 'L', id: 'z' }] };
    assert(serializeDiagram(moved).includes('\n    {"id":"z","label":"L","kind":"module","files":[],"group":"g","x":1,"y":2}\n'), 'the serializer did not write a box in canonical key order');
  }],
  ['diagram: layout is deterministic and places every box when none is positioned', async () => {
    const { boxLabel, boxSize, checkDiagram, layoutDiagram } = await loadDiagramModel();
    assertEqual(boxSize({ label: 'ab' }), { w: 120, h: 46 }, 'a short label');
    assertEqual(boxSize({ label: 'x'.repeat(20) }), { w: 182, h: 46 }, 'a 20-character label');
    assertEqual(boxSize({ label: 'x'.repeat(30) }), { w: 230, h: 46 }, 'a long label');
    assertEqual(boxSize({ label: '😀'.repeat(20) }), { w: 182, h: 46 }, 'a label counted in code points');
    for (let n = 1; n <= 26; n += 1) {
      assertEqual(boxLabel({ label: 'x'.repeat(n) }), 'x'.repeat(n), `a ${n}-character label boxSize sized its box for`);
    }
    assertEqual(boxLabel({ label: 'x'.repeat(27) }), `${'x'.repeat(25)}…`, 'the shortest label wider than the widest box');
    assertEqual(boxLabel({ label: 'x'.repeat(40) }), `${'x'.repeat(25)}…`, 'a 40-character label');
    assertEqual(boxLabel({ label: '😀'.repeat(30) }), `${'😀'.repeat(25)}…`, 'a label truncated in code points');
    const chain = checkDiagram(diagramOf({
      boxes: ['a', 'b', 'c', 'd'].map((id) => diagramBox(id)),
      arrows: [diagramArrow('1', 'a', 'b'), diagramArrow('2', 'b', 'c'), diagramArrow('3', 'c', 'd')],
    }));
    const before = structuredClone(chain);
    const laid = layoutDiagram(chain);
    assertEqual(positionsOf(laid), [['a', 60, 84], ['b', 390, 84], ['c', 720, 84], ['d', 1050, 84]], 'a four-box chain');
    assertEqual(chain, before, 'the layout changed its input');
    assertEqual(layoutDiagram(chain), laid, 'a second layout of the same document');
    assertEqual(Object.keys(laid.boxes[0]), ['id', 'label', 'kind', 'files', 'x', 'y'], 'a placed box keeps canonical key order');
    const diamond = checkDiagram(diagramOf({
      boxes: ['a', 'b', 'c', 'd'].map((id) => diagramBox(id)),
      arrows: [diagramArrow('1', 'a', 'b'), diagramArrow('2', 'a', 'c'), diagramArrow('3', 'b', 'd'), diagramArrow('4', 'c', 'd'), diagramArrow('5', 'a', 'd')],
    }));
    const placed = layoutDiagram(diamond);
    assertEqual(positionsOf(placed), [['a', 60, 84], ['b', 390, 84], ['c', 390, 164], ['d', 720, 84]], 'a diamond with an arrow spanning two ranks');
    assert(placed.boxes.every((box) => Number.isInteger(box.x) && Number.isInteger(box.y)), 'a position is not an integer');
    assertEqual(layoutDiagram(diagramOf({})), diagramOf({}), 'an empty diagram');
  }],
  ['diagram: layout never moves a positioned box', async () => {
    const { boxSize, checkDiagram, layoutDiagram } = await loadDiagramModel();
    const mixed = checkDiagram(diagramOf({
      boxes: [diagramBox('a', { x: 60, y: 150 }), diagramBox('b'), diagramBox('c'), diagramBox('d', { x: 2000, y: 2000 })],
      arrows: [diagramArrow('1', 'a', 'b')],
    }));
    const laid = layoutDiagram(mixed);
    assertEqual(positionsOf(laid), [['a', 60, 150], ['b', 390, 84], ['c', 60, 244], ['d', 2000, 2000]], 'a partly positioned diagram');
    const rect = (box) => ({ x: box.x, y: box.y, ...boxSize(box) });
    for (const placedBox of laid.boxes.filter((_, i) => mixed.boxes[i].x === undefined)) {
      for (const fixed of laid.boxes.filter((_, i) => mixed.boxes[i].x !== undefined)) {
        assert(gapBetween(rect(placedBox), rect(fixed)) >= 24, `${placedBox.id} is within 24 of the positioned ${fixed.id}`);
      }
    }
    assertEqual(positionsOf(layoutDiagram(mixed, { all: true })), [['a', 60, 84], ['b', 390, 84], ['c', 60, 164], ['d', 60, 244]], 'all: true lays out every box');
    const fixed = checkDiagram(diagramOf({ boxes: [diagramBox('a', { x: 5, y: -7 }), diagramBox('b', { x: 5, y: -7 })], arrows: [diagramArrow('1', 'a', 'b')] }));
    const kept = layoutDiagram(fixed);
    assertEqual(kept, fixed, 'a fully positioned diagram');
    assert(kept !== fixed && kept.boxes[0] !== fixed.boxes[0], 'the layout returned its input rather than a copy');
  }],
  ['diagram: layout ranks through cycles and self-loops', async () => {
    const { checkDiagram, layoutDiagram } = await loadDiagramModel();
    const two = checkDiagram(diagramOf({
      boxes: [diagramBox('a'), diagramBox('b')],
      arrows: [diagramArrow('1', 'a', 'b'), diagramArrow('2', 'b', 'a'), diagramArrow('3', 'a', 'b')],
    }));
    assertEqual(positionsOf(layoutDiagram(two)), [['a', 60, 84], ['b', 390, 84]], 'a two-cycle with a parallel arrow');
    const three = checkDiagram(diagramOf({
      boxes: [diagramBox('a'), diagramBox('b'), diagramBox('c')],
      arrows: [diagramArrow('1', 'a', 'b'), diagramArrow('2', 'b', 'c'), diagramArrow('3', 'c', 'a'), diagramArrow('4', 'c', 'c')],
    }));
    assertEqual(positionsOf(layoutDiagram(three)), [['a', 60, 84], ['b', 390, 84], ['c', 720, 84]], 'a three-cycle with a self-loop');
    const alone = checkDiagram(diagramOf({ boxes: [diagramBox('a')], arrows: [diagramArrow('1', 'a', 'a')] }));
    assertEqual(positionsOf(layoutDiagram(alone)), [['a', 60, 84]], 'a box whose only arrow is to itself');
  }],
  ['diagram: group members stay contiguous and frames are their bounds', async () => {
    const { checkDiagram, groupFrames, layoutDiagram } = await loadDiagramModel();
    const grouped = checkDiagram(diagramOf({
      groups: [{ id: 'g1', label: 'One' }, { id: 'g2', label: 'Two' }, { id: 'g3', label: 'Empty' }],
      boxes: [diagramBox('a', { group: 'g2' }), diagramBox('b', { group: 'g1' }), diagramBox('c', { group: 'g2' }), diagramBox('d'), diagramBox('e', { group: 'g1' })],
      arrows: [diagramArrow('1', 'a', 'b'), diagramArrow('2', 'a', 'c'), diagramArrow('3', 'd', 'e'), diagramArrow('4', 'c', 'e')],
    }));
    const laid = layoutDiagram(grouped);
    assertEqual(positionsOf(laid), [['a', 60, 244], ['b', 390, 84], ['c', 390, 244], ['d', 60, 404], ['e', 720, 84]], 'two groups across three ranks and an ungrouped box');
    const columns = new Map();
    for (const box of laid.boxes) {
      columns.set(box.x, [...(columns.get(box.x) ?? []), box]);
    }
    for (const [x, column] of columns) {
      const runs = column.sort((p, q) => p.y - q.y).map((box) => box.group ?? '-').filter((group, i, all) => i === 0 || all[i - 1] !== group);
      assert(new Set(runs).size === runs.length, `the column at x ${x} splits a group: ${runs.join(' ')}`);
    }
    const frames = groupFrames(laid);
    assertEqual(frames, [{ id: 'g1', x: 370, y: 40, w: 490, h: 110 }, { id: 'g2', x: 40, y: 200, w: 490, h: 110 }], 'the frames, the empty group without one');
    const [one, two] = frames;
    assert(gapBetween(one, two) > 0, 'two group frames overlap');
    assertEqual(groupFrames(diagramOf({ groups: [{ id: 'g', label: 'G' }] })), [], 'a diagram without boxes');
  }],
  ['diagram: a placed box joins its positioned group without stretching the frame over another group', async () => {
    const { checkDiagram, groupFrames, layoutDiagram } = await loadDiagramModel();
    const groups = (...ids) => ids.map((id) => ({ id, label: id.toUpperCase() }));
    const frameOfGroup = (frames, id) => frames.find((frame) => frame.id === id);
    const arranged = checkDiagram(diagramOf({
      groups: groups('g', 'h'),
      boxes: [diagramBox('g1', { group: 'g', x: 1000, y: 1000 }), diagramBox('h1', { group: 'h', x: 500, y: 500 }), diagramBox('g2', { group: 'g' }), diagramBox('g3', { group: 'g' })],
      arrows: [diagramArrow('1', 'g1', 'g2')],
    }));
    const joined = layoutDiagram(arranged);
    assertEqual(positionsOf(joined), [['g1', 1000, 1000], ['h1', 500, 500], ['g2', 1000, 1080], ['g3', 1000, 1160]], 'two new members below their positioned group');
    const frames = groupFrames(joined);
    assertEqual(frameOfGroup(frames, 'g'), { id: 'g', x: 980, y: 956, w: 160, h: 270 }, 'the joined group frame');
    assert(gapBetween(frameOfGroup(frames, 'g'), frameOfGroup(frames, 'h')) > 0, 'the joined group frame meets another group');
    const blockedBelow = checkDiagram(diagramOf({
      groups: groups('g', 'h'),
      boxes: [diagramBox('g1', { group: 'g', x: 0, y: 0 }), diagramBox('h1', { group: 'h', x: 0, y: 120 }), diagramBox('g2', { group: 'g' })],
    }));
    const right = layoutDiagram(blockedBelow);
    assertEqual(positionsOf(right), [['g1', 0, 0], ['h1', 0, 120], ['g2', 220, 0]], 'a group below sends the new member to the right');
    const [g, h] = groupFrames(right);
    assert(gapBetween(g, h) > 0, 'the frame stretched over the group below');
    const boxedIn = checkDiagram(diagramOf({
      groups: groups('g', 'h', 'i', 'j', 'k'),
      boxes: [
        diagramBox('g1', { group: 'g', x: 0, y: 0 }), diagramBox('h1', { group: 'h', x: 0, y: 120 }), diagramBox('i1', { group: 'i', x: 220, y: 0 }),
        diagramBox('j1', { group: 'j', x: 0, y: -120 }), diagramBox('k1', { group: 'k', x: -220, y: 0 }), diagramBox('g2', { group: 'g' }),
      ],
    }));
    assertEqual(positionsOf(layoutDiagram(boxedIn)).at(-1), ['g2', 0, 240], 'a group boxed in on every side falls back to below, clear of every box');
    assertEqual(layoutDiagram(arranged), joined, 'a second layout of the same document');
  }],
  ['diagram: reading refusals, the size limit and the canonical flag', () => withTemp(async (dir) => {
    const { checkDiagram } = await loadDiagramModel();
    const { MAX_DIAGRAM_BYTES, readDiagram } = await loadDiagramReader();
    assert(MAX_DIAGRAM_BYTES === 2097152, `the diagram limit is ${MAX_DIAGRAM_BYTES} bytes`);
    const missing = path.join(dir, 'missing.json');
    throwsRun(() => readDiagram(missing), 1, `diagram ${missing}: not found`);
    throwsRun(() => readDiagram(path.join(dir, 'missing', 'x.json')), 1, 'not found');
    fs.mkdirSync(path.join(dir, 'folder'));
    throwsRun(() => readDiagram(path.join(dir, 'folder')), 1, 'folder: not a regular file');
    const big = write(dir, 'big.json', Buffer.alloc(MAX_DIAGRAM_BYTES + 1, ' '));
    throwsRun(() => readDiagram(big), 1, 'big.json: 2.0 MB is above the 2 MB diagram limit');
    const broken = write(dir, 'broken.json', '{');
    throwsRun(() => readDiagram(broken), 1, `diagram ${broken}: not valid JSON`);
    const shape = write(dir, 'shape.json', '[]');
    throwsRun(() => readDiagram(shape), 1, `diagram ${shape}: the document is not an object`);
    const unknown = diagramFixture();
    unknown.boxes[0].w = 120;
    const refused = write(dir, 'refused.json', JSON.stringify(unknown));
    throwsRun(() => readDiagram(refused), 1, `diagram ${refused}: boxes[0] has unknown key w`);
    const canonical = write(dir, 'canonical.diagram.json', DIAGRAM_FIXTURE_TEXT);
    assertEqual(readDiagram(canonical), { document: checkDiagram(diagramFixture()), text: DIAGRAM_FIXTURE_TEXT, canonical: true }, 'a canonical file');
    const pretty = write(dir, 'pretty.diagram.json', `${JSON.stringify(checkDiagram(diagramFixture()), null, 2)}\n`);
    assertEqual(readDiagram(pretty).canonical, false, 'a two-space JSON file');
    const bare = write(dir, 'bare.diagram.json', DIAGRAM_FIXTURE_TEXT.slice(0, -1));
    assertEqual(readDiagram(bare).canonical, false, 'canonical text without its trailing newline');
  })],
  ['diagram: arrow geometry clips to box borders, spreads parallel arrows and arcs self-loops', async () => {
    const { arrowGeometry, checkDiagram, layoutDiagram } = await loadDiagramModel();
    const placed = (arrows) => layoutDiagram(checkDiagram(diagramOf({ boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('b', { x: 300, y: 0 })], arrows })));
    const shapes = (doc) => arrowGeometry(doc).map(({ id, d, lx, ly }) => [id, d, lx, ly]);
    assertEqual(shapes(placed([diagramArrow('l', 'a', 'b')])), [['l', 'M 120 23 L 300 23', 210, 23]], 'a lone arrow');
    assertEqual(shapes(placed([diagramArrow('x1', 'a', 'b'), diagramArrow('x2', 'a', 'b')])), [
      ['x1', 'M 120 16.6 Q 210 7 300 16.6', 210, 11.8],
      ['x2', 'M 120 29.4 Q 210 39 300 29.4', 210, 34.2],
    ], 'two parallel arrows');
    const mixed = placed([diagramArrow('p', 'a', 'b'), diagramArrow('q', 'b', 'a'), diagramArrow('s', 'a', 'a'), diagramArrow('t', 'a', 'a')]);
    const before = JSON.stringify(mixed);
    const geometry = arrowGeometry(mixed);
    assertEqual(geometry.map(({ id, from, to, d, lx, ly }) => [id, from, to, d, lx, ly]), [
      ['p', 'a', 'b', 'M 120 16.6 Q 210 7 300 16.6', 210, 11.8],
      ['q', 'b', 'a', 'M 300 29.4 Q 210 39 120 29.4', 210, 34.2],
      ['s', 'a', 'a', 'M 104 0 C 104 -36 156 16 120 16', 125.5, -13.5],
      ['t', 'a', 'a', 'M 104 0 C 104 -52 172 16 120 16', 131.5, -19.5],
    ], 'opposite arrows and two self-loops on one box');
    assertEqual(Object.keys(geometry[0]), ['id', 'from', 'to', 'd', 'lx', 'ly'], 'geometry key order');
    assertEqual(arrowGeometry(mixed), geometry, 'geometry for the same document');
    assert(JSON.stringify(mixed) === before, 'arrowGeometry changed its input');
  }],
  ['diagram: bounds cover boxes and frames, and the fit centres and clamps', async () => {
    const { checkDiagram, diagramBounds, fitTransform, layoutDiagram } = await loadDiagramModel();
    const doc = layoutDiagram(checkDiagram(diagramOf({ groups: [{ id: 'g', label: 'G' }], boxes: [diagramBox('a', { group: 'g', x: 0, y: 0 }), diagramBox('b', { x: 300, y: 0 })] })));
    const bounds = diagramBounds(doc);
    assertEqual(bounds, { x: -20, y: -44, w: 440, h: 110 }, 'bounds over a box, its frame and a box outside it');
    assertEqual(diagramBounds(checkDiagram(diagramOf({}))), null, 'bounds with no box');
    assertEqual(fitTransform(bounds, 520, 300), { x: 60, y: 139, k: 1 }, 'a fit at scale 1');
    assertEqual(fitTransform(bounds, 2000, 2000), { x: 700, y: 983.5, k: 1.5 }, 'a fit clamped to its maximum');
    assertEqual(fitTransform(bounds, 100, 100, { min: 0.5 }), { x: -50, y: 44.5, k: 0.5 }, 'a fit clamped to its minimum');
    assertEqual(fitTransform(null, 800, 600), { x: 0, y: 0, k: 1 }, 'a fit with no bounds');
    assertEqual(fitTransform(bounds, 0, 600), { x: 0, y: 0, k: 1 }, 'a fit in an empty viewport');
  }],
  ['diagram: a zoom keeps its anchor point, a pinch moves it, and a wheel notch is one capped step', async () => {
    const { wheelZoomFactor, zoomView } = await loadDiagramModel();
    const view = { x: 10, y: 20, k: 1 };
    const point = { x: 110, y: 220 };
    assertEqual(zoomView(view, 2, point), { x: -90, y: -180, k: 2 }, 'a zoom about one point');
    assertEqual(zoomView(view, 10, point), { x: -290, y: -580, k: 4 }, 'a zoom clamped to its maximum');
    assertEqual(zoomView(view, 0.01, point), { x: 90, y: 180, k: 0.2 }, 'a zoom clamped to its minimum');
    assertEqual(zoomView(view, 2, point, { x: 130, y: 240 }), { x: -70, y: -160, k: 2 }, 'a pinch whose midpoint moved');
    assertEqual(view, { x: 10, y: 20, k: 1 }, 'zoomView changed its input');
    assertEqual(wheelZoomFactor(100, 0), Math.exp(-0.1), 'a mouse-wheel notch zooming out');
    assertEqual(wheelZoomFactor(-100, 0), Math.exp(0.1), 'a mouse-wheel notch zooming in');
    assertEqual(wheelZoomFactor(3, 1), Math.exp(-0.1), 'a line-mode notch');
    assertEqual(wheelZoomFactor(2.5, 0), Math.exp(-0.025), 'a small trackpad pinch delta');
  }],
  ['diagram: a diagram session lists the linked regular files only', () => withTemp(async (root) => {
    const { checkDiagram } = await loadDiagramModel();
    const { linkedFiles } = await loadDiagramReader();
    write(root, 'a.txt', 'a\n');
    write(root, 'sub/b.txt', 'b\n');
    fs.mkdirSync(path.join(root, 'folder'));
    fs.symlinkSync(path.join(root, 'a.txt'), path.join(root, 'link.txt'));
    const own = write(root, 'd.diagram.json', '{}');
    const doc = checkDiagram(diagramOf({
      boxes: [
        diagramBox('one', { files: ['sub/b.txt', 'a.txt', 'missing.txt'] }),
        diagramBox('two', { files: ['a.txt', 'folder', 'link.txt', 'd.diagram.json'] }),
      ],
    }));
    assertEqual(linkedFiles(root, doc, [own]), ['a.txt', 'sub/b.txt'], 'the linked listing');
    assertEqual(linkedFiles(root, doc), ['a.txt', 'd.diagram.json', 'sub/b.txt'], 'the linked listing with no own file');
    assertEqual(linkedFiles(root, checkDiagram(diagramOf({ boxes: [diagramBox('none')] }))), [], 'a diagram with no links');
  })],
  ['diagram: the evidence check reads each cited file under the root and refuses the first entry that fails', () => withTemp(async (dir) => {
    const { checkDiagram } = await loadDiagramModel();
    const { checkEvidence } = await loadDiagramReader();
    const root = path.join(dir, 'root');
    write(root, 'three.js', 'a\nb\nc\n');
    write(root, 'open.js', 'a\nb');
    write(root, 'crlf.js', 'a\r\nb\r\n');
    write(root, 'empty.js', '');
    write(root, 'nul.js', 'a\u0000b\n');
    write(root, 'big.txt', Buffer.alloc(MAX_BYTES + 1, 'a'));
    fs.mkdirSync(path.join(root, 'folder'));
    write(dir, 'outside.js', 'a\n');
    fs.symlinkSync(path.join(dir, 'outside.js'), path.join(root, 'link.js'));
    const file = path.join(root, 'd.diagram.json');
    const cited = (id, ...entries) => diagramArrow(id, 'a', 'b', { basis: 'asserted', evidence: entries.map(([cite, line]) => ({ file: cite, line })) });
    const docWith = (...arrows) => checkDiagram(diagramOf({ boxes: [diagramBox('a'), diagramBox('b')], arrows }));
    const accepted = docWith(
      cited('x', ['three.js', 3], ['open.js', 2], ['crlf.js', 2], ['three.js', 1]),
      diagramArrow('i', 'a', 'b', { basis: 'inferred' }),
      diagramArrow('n', 'b', 'a'),
      cited('y', ['three.js', 2]),
    );
    assertEqual(checkEvidence(file, root, accepted), undefined, 'lines at the end of a file, with and without a trailing newline and with CRLF');
    assertEqual(checkEvidence(file, path.join(dir, 'nowhere'), docWith(diagramArrow('i', 'a', 'b', { basis: 'inferred' }), diagramArrow('n', 'b', 'a'))), undefined, 'an inferred arrow and an arrow with no basis read nothing');
    const label = `diagram ${file}: arrows[0].evidence`;
    for (const [entries, message] of [
      [[['missing.js', 1]], `${label}[0].file missing.js is not found under ${root}`],
      [[['folder', 1]], `${label}[0].file folder is refused (not a regular file inside the root)`],
      [[['link.js', 1]], `${label}[0].file link.js is refused (not a regular file inside the root)`],
      [[['nul.js', 1]], `${label}[0].file nul.js is refused (binary file)`],
      [[['big.txt', 1]], `${label}[0].file big.txt is refused (2.0 MB is above the 2 MB viewer limit)`],
      [[['empty.js', 1]], `${label}[0].line 1 is past the end of empty.js (0 lines)`],
      [[['three.js', 4]], `${label}[0].line 4 is past the end of three.js (3 lines)`],
      [[['open.js', 3]], `${label}[0].line 3 is past the end of open.js (2 lines)`],
      [[['three.js', 1], ['three.js', 9], ['missing.js', 1]], `${label}[1].line 9 is past the end of three.js (3 lines)`],
    ]) {
      throwsRun(() => checkEvidence(file, root, docWith(cited('x', ...entries))), 1, message);
    }
    throwsRun(
      () => checkEvidence(file, root, docWith(cited('x', ['three.js', 1]), cited('y', ['missing.js', 1]), cited('z', ['three.js', 9]))),
      1,
      `diagram ${file}: arrows[1].evidence[0].file missing.js is not found under ${root}`,
    );
  })],
  ['mermaid: the flowchart draws each kind, a subgraph per group with members, and inferred edges dashed', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const doc = checkDiagram(diagramOf({
      groups: [{ id: 'core', label: 'Core' }, { id: 'none', label: 'None' }, { id: 'edge', label: 'Edge' }],
      boxes: [
        diagramBox('m', { group: 'core' }),
        diagramBox('p', { kind: 'process' }),
        diagramBox('a', { kind: 'agent', group: 'edge' }),
        diagramBox('u', { kind: 'actor' }),
        diagramBox('s', { kind: 'store', group: 'core' }),
        diagramBox('c', { kind: 'concept' }),
        diagramBox('q', { kind: 'queue' }),
        diagramBox('e', { kind: 'external' }),
      ],
      arrows: [
        diagramArrow('calls', 'm', 'p', { label: 'calls' }),
        diagramArrow('plain', 'p', 'a'),
        diagramArrow('guess', 'a', 'u', { label: 'maybe', basis: 'inferred' }),
        diagramArrow('hunch', 'u', 's', { basis: 'inferred' }),
        diagramArrow('seen', 's', 'c', { label: 'reads', basis: 'derived', evidence: [{ file: 'src/s.js', line: 2 }], count: 2 }),
        diagramArrow('retry', 'q', 'q', { label: 'retries' }),
        diagramArrow('one', 'c', 'e', { label: 'first' }),
        diagramArrow('two', 'c', 'e', { label: 'second' }),
      ],
    }));
    assertEqual(compileMermaid(doc), [
      '```mermaid',
      'flowchart TB',
      '  b2("P")',
      '  b4(("U"))',
      '  b6(["C"])',
      '  b7[["Q"]]',
      '  b8>"E"]',
      '  subgraph g1["Core"]',
      '    b1["M"]',
      '    b5[("S")]',
      '  end',
      '  subgraph g3["Edge"]',
      '    b3{{"A"}}',
      '  end',
      '  b1 -->|"calls"| b2',
      '  b2 --> b3',
      '  b3 -.->|"maybe"| b4',
      '  b4 -.-> b5',
      '  b5 -->|"reads"| b6',
      '  b7 -->|"retries"| b7',
      '  b6 -->|"first"| b8',
      '  b6 -->|"second"| b8',
      '```',
      '',
    ].join('\n'), 'every kind, groups, labels, bases, a self-loop and parallel arrows');
    const unarrowed = checkDiagram(diagramOf({ groups: [{ id: 'lone', label: 'Lone' }], boxes: [diagramBox('a'), diagramBox('b', { kind: 'store' })] }));
    assertEqual(compileMermaid(unarrowed), '```mermaid\nflowchart TB\n  b1["A"]\n  b2[("B")]\n```\n', 'only empty groups and no arrows');
    assertEqual(compileMermaid(diagramOf({})), '```mermaid\nflowchart TB\n```\n', 'an empty document');
  }],
  ['diagram: a design from nothing — every box with no files, every arrow inferred — passes the check and compiles', () => withTemp(async (dir) => {
    const { checkDiagram, serializeDiagram } = await loadDiagramModel();
    const { checkEvidence, linkedFiles } = await loadDiagramReader();
    const root = path.join(dir, 'empty');
    fs.mkdirSync(root);
    const doc = checkDiagram(diagramOf({
      boxes: [
        diagramBox('orders', { label: 'Orders' }),
        diagramBox('app', { label: 'App', kind: 'process' }),
        diagramBox('payments', { label: 'Payments', kind: 'external' }),
      ],
      arrows: [
        diagramArrow('app-to-orders', 'app', 'orders', { label: 'calls', basis: 'inferred' }),
        diagramArrow('orders-to-payments', 'orders', 'payments', { label: 'charges', basis: 'inferred' }),
      ],
    }));
    assertEqual(checkDiagram(JSON.parse(serializeDiagram(doc))), doc, 'the shape check over its canonical text');
    assertEqual(linkedFiles(root, doc), [], 'no linked file');
    assertEqual(checkEvidence(path.join(root, 'module-map.diagram.json'), root, doc), undefined, 'the evidence check over a root holding no code');
    assertEqual(compileMermaid(doc), [
      '```mermaid',
      'flowchart TB',
      '  b1["Orders"]',
      '  b2("App")',
      '  b3>"Payments"]',
      '  b2 -.->|"calls"| b1',
      '  b1 -.->|"charges"| b3',
      '```',
      '',
    ].join('\n'), 'every arrow dashed');
  })],
  ['mermaid: each walkthrough compiles to a sequence of its participants, messages and notes', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const doc = checkDiagram(diagramOf({
      boxes: [
        diagramBox('web', { label: 'Web' }),
        diagramBox('db', { label: 'DB', kind: 'store' }),
        diagramBox('user', { label: 'User', kind: 'actor' }),
        diagramBox('log', { label: 'Log' }),
      ],
      arrows: [
        diagramArrow('ask', 'user', 'web', { label: 'asks' }),
        diagramArrow('read', 'web', 'db', { label: 'reads', basis: 'derived', evidence: [{ file: 'src/web.js', line: 3 }] }),
        diagramArrow('answer', 'db', 'web', { label: 'answers', basis: 'inferred' }),
        diagramArrow('tick', 'web', 'web'),
      ],
      walkthroughs: [
        {
          name: 'Asking',
          steps: [
            { arrows: ['ask', 'read'], text: 'The user asks and the web reads.' },
            { arrows: [], text: 'Nothing moves.' },
            { arrows: ['answer', 'tick'], text: 'It answers and ticks.' },
            { arrows: ['read', 'ask'], text: 'The web reads, then the user asks.' },
          ],
        },
        { name: 'Ticking', steps: [{ arrows: ['tick'], text: 'One tick.' }, { arrows: [], text: 'Then rest.' }] },
        { name: 'Idle: the end', steps: [{ arrows: [], text: 'Nothing.' }, { arrows: [], text: 'Still nothing.' }] },
      ],
    }));
    assertEqual(compileMermaid(doc), [
      '```mermaid',
      'flowchart TB',
      '  b1["Web"]',
      '  b2[("DB")]',
      '  b3(("User"))',
      '  b4["Log"]',
      '  b3 -->|"asks"| b1',
      '  b1 -->|"reads"| b2',
      '  b2 -.->|"answers"| b1',
      '  b1 --> b1',
      '```',
      '',
      'Scenario: Asking',
      '',
      '```mermaid',
      'sequenceDiagram',
      '  actor b3 as User',
      '  participant b1 as Web',
      '  participant b2 as DB',
      '  b3->>b1: asks',
      '  b1->>b2: reads',
      '  Note over b3,b2: The user asks and the web reads.',
      '  Note over b3,b2: Nothing moves.',
      '  b2-->>b1: answers',
      '  b1->>b1: #160;',
      '  Note over b1,b2: It answers and ticks.',
      '  b1->>b2: reads',
      '  b3->>b1: asks',
      '  Note over b3,b2: The web reads, then the user asks.',
      '```',
      '',
      'Scenario: Ticking',
      '',
      '```mermaid',
      'sequenceDiagram',
      '  participant b1 as Web',
      '  b1->>b1: #160;',
      '  Note over b1: One tick.',
      '  Note over b1: Then rest.',
      '```',
      '',
      'Scenario: Idle: the end',
      '',
      '```mermaid',
      'sequenceDiagram',
      '  participant w as Idle#58; the #101;nd',
      '  Note over w: Nothing.',
      '  Note over w: Still nothing.',
      '```',
      '',
    ].join('\n'), 'participants by first appearance, messages, notes over each step\'s declared span and a walkthrough with no arrow');
  }],
  ['mermaid: every label, message, note and scenario name is escaped, and document ids never reach the text', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const doc = checkDiagram(diagramOf({
      groups: [{ id: 'g', label: '#;%%<b>&:' }],
      boxes: [
        diagramBox('end', { label: 'Say "hi" [now] {x} (y)' }),
        diagramBox('x.y-z', { label: 'a|b`c😀' }),
        diagramBox('o1', { label: 'one\ntwo\r\nthree\rfour\tfive', group: 'g' }),
      ],
      arrows: [
        diagramArrow('e1', 'end', 'x.y-z', { label: 'the end, End, ending' }),
        diagramArrow('e2', 'x.y-z', 'o1', { label: 'END: <i>' }),
        diagramArrow('e3', 'o1', 'o1', { label: '  ' }),
      ],
      walkthroughs: [{
        name: 'Say "hi" `now` *bold* _x_ [a] #1 | ~ \\ & <b>\nnext',
        steps: [{ arrows: ['e1', 'e2'], text: 'end\u0001of "it";\tdone 😀' }, { arrows: ['e3'], text: 'Then end.' }],
      }],
    }));
    assertEqual(compileMermaid(doc), [
      '```mermaid',
      'flowchart TB',
      '  b1["Say #quot;hi#quot; #91;now#93; #123;x#125; #40;y#41;"]',
      '  b2["a#124;b#96;c😀"]',
      '  subgraph g1["#35;#59;#37;#37;#lt;b#gt;#amp;#58;"]',
      '    b3["one<br/>two<br/>three<br/>four five"]',
      '  end',
      '  b1 -->|"the end, End, ending"| b2',
      '  b2 -->|"END#58; #lt;i#gt;"| b3',
      '  b3 -->|"  "| b3',
      '```',
      '',
      'Scenario: Say "hi" \\`now\\` \\*bold\\* \\_x\\_ \\[a\\] \\#1 \\| \\~ \\\\ &amp; &lt;b&gt; next',
      '',
      '```mermaid',
      'sequenceDiagram',
      '  participant b1 as Say #quot;hi#quot; #91;now#93; #123;x#125; #40;y#41;',
      '  participant b2 as a#124;b#96;c😀',
      '  participant b3 as one<br/>two<br/>three<br/>four five',
      '  b1->>b2: the #101;nd, #69;nd, ending',
      '  b2->>b3: #69;ND#58; #lt;i#gt;',
      '  Note over b1,b3: #101;nd of #quot;it#quot;#59; done 😀',
      '  b3->>b3: #160;',
      '  Note over b3: Then #101;nd.',
      '```',
      '',
    ].join('\n'), 'the escape table, the end rule in sequence text only, and minted ids');
  }],
  ['mermaid: the same document always compiles to the same text', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const canonical = checkDiagram(JSON.parse(DIAGRAM_FIXTURE_TEXT));
    const before = structuredClone(canonical);
    assertEqual(compileMermaid(canonical), DIAGRAM_FIXTURE_MERMAID, 'the fixture compiled');
    assertEqual(compileMermaid(canonical), compileMermaid(canonical), 'two compiles of one document');
    assertEqual(canonical, before, 'the compiled document is left as it was');
    const scrambled = checkDiagram(JSON.parse(`\n${JSON.stringify(diagramFixture(), null, 3)}\n\n`));
    assertEqual(compileMermaid(scrambled), DIAGRAM_FIXTURE_MERMAID, 'a document read from non-canonical text');
  }],
  ['mermaid: a comparison compiles to one flowchart with a class per box state and a link style per arrow state', async () => {
    const { compareDiagrams, modeDocument } = await loadDiagramCompare();
    const { current, proposed } = mermaidComparisonPair();
    const before = JSON.stringify([current, proposed]);
    const comparison = compareDiagrams(current, proposed);
    assertEqual(comparison.ops, MERMAID_COMPARISON_OPS, 'the operations of the pair');
    const compiled = compileComparison(comparison, modeDocument(comparison, 'changes'));
    assertEqual(compiled, COMPARISON_MERMAID, 'the comparison compiled: union ids, the rewired arrow as two edges, no line for a state no arrow has');
    assertEqual(compileComparison(comparison, modeDocument(comparison, 'changes')), compiled, 'two compiles of one comparison');
    assert(JSON.stringify([current, proposed]) === before, 'compiling a comparison changed its documents');
    const compile = (was, now) => {
      const pair = compareDiagrams(was, now);
      return compileComparison(pair, modeDocument(pair, 'changes'));
    };
    const two = diagramOf({ boxes: [diagramBox('a'), diagramBox('b')], arrows: [diagramArrow('ab', 'a', 'b', { label: 'x' })] });
    const relabelled = diagramOf({ boxes: [diagramBox('a'), diagramBox('b')], arrows: [diagramArrow('ab', 'a', 'b', { label: 'y' })] });
    assertEqual(
      compile(two, relabelled),
      ['```mermaid', 'flowchart TB', '  b1["A"]', '  b2["B"]', '  b1 -->|"y"| b2', '  linkStyle 0 stroke:#b26a00,stroke-width:3px', '```', '', COMPARISON_LEGEND, ''].join('\n'),
      'only an arrow changed: no classDef',
    );
    assertEqual(
      compile(diagramOf({ boxes: [diagramBox('a')] }), diagramOf({ boxes: [diagramBox('a'), diagramBox('b')] })),
      ['```mermaid', 'flowchart TB', '  b1["A"]', '  b2["B"]', '  classDef added stroke:#2e7d32,stroke-width:3px', '  class b2 added', '```', '', COMPARISON_LEGEND, ''].join('\n'),
      'no arrow in the union: no linkStyle',
    );
    const inferred = diagramOf({ boxes: [diagramBox('a'), diagramBox('b')], arrows: [diagramArrow('ab', 'a', 'b', { basis: 'inferred' })] });
    assertEqual(
      compile(inferred, diagramOf({ boxes: [diagramBox('a'), diagramBox('b')] })),
      ['```mermaid', 'flowchart TB', '  b1["A"]', '  b2["B"]', '  b1 -.-> b2', '  linkStyle 0 stroke:#c62828,stroke-width:3px,stroke-opacity:0.5', '```', '', COMPARISON_LEGEND, ''].join('\n'),
      'a removed inferred arrow: still dashed by its basis, its mark a colour and an opacity',
    );
    assert(!compiled.includes('dasharray'), 'a mark style sets a dash pattern, which would hide an inferred arrow\'s basis');
  }],
  ['mermaid: identical documents compile with no class and say so', async () => {
    const { compareDiagrams, modeDocument } = await loadDiagramCompare();
    const { checkDiagram } = await loadDiagramModel();
    const document = checkDiagram(diagramFixture());
    const comparison = compareDiagrams(document, structuredClone(document));
    assertEqual(
      compileComparison(comparison, modeDocument(comparison, 'changes')),
      ['```mermaid', 'flowchart TB', '  b2{{"annotate skill"}}', '  subgraph g1["Server"]', '    b1("cli.mjs")', '  end', '  b2 -->|"starts"| b1', '```', '', 'No changes.', ''].join('\n'),
      'identical documents: the flowchart, no walkthrough, no class or link style, and the closing line',
    );
  }],
  ['diagram session: the server serves the diagram with no notes session, and Finish ends it', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const document = checkDiagram(diagramOf({ boxes: [diagramBox('a', { files: ['a.txt', 'gone.txt'] })] }));
    await withDiagramServer(async ({ port, host, root, file, finished }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const noToken = await request(port, { target: '/api/diagram', headers: { host } });
      assert(noToken.status === 403, `the diagram without the token got ${noToken.status}`);
      const served = await request(port, { target: '/api/diagram', headers });
      assertEqual([served.status, served.json], [200, { file, root, document }], 'the served diagram');
      assertEqual((await request(port, { headers })).json, { session: null, files: ['a.txt'], changes: 0 }, 'the session route in a diagram session');
      const read = await request(port, { target: '/api/file?path=a.txt', headers });
      assertEqual([read.status, read.json], [200, { path: 'a.txt', text: 'a\n' }], 'a listed link');
      const unlisted = await request(port, { target: '/api/file?path=gone.txt', headers });
      assertEqual([unlisted.status, unlisted.json], [404, { error: 'gone.txt is not in scope' }], 'an unlisted link');
      for (const [method, target] of [['PUT', '/api/session'], ['POST', '/api/submit'], ['POST', '/api/reply'], ['POST', '/api/cancel'], ['GET', '/api/wait']]) {
        const res = await request(port, { method, target, headers, body: method === 'GET' ? undefined : { annotations: [] } });
        assertEqual([res.status, res.json], [404, { error: 'not found' }], `${method} ${target} in a diagram session`);
      }
      const finish = await request(port, { method: 'POST', target: '/api/finish', headers, body: { annotations: [{ id: 'n1', anchor: { kind: 'scope' }, body: 'x' }] } });
      assertEqual([finish.status, finish.json], [200, { ok: true, status: 'finished' }], 'Finish in a diagram session');
      assertEqual(await finished(), { status: 'finished', file }, 'the diagram session document');
      const again = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual([again.status, again.json], [409, { error: 'the run has ended' }], 'Finish after the end');
      const changes = await request(port, { target: '/api/changes?after=0', headers });
      assertEqual(changes.json, { status: 'finished', changes: 0 }, 'the change wait after the end');
      assertEqual(fs.readdirSync(root), ['a.txt'], 'files under the root after a diagram session');
    }, { document, files: ['a.txt'] });
    await withServer(async ({ port, host }) => {
      const none = await request(port, { target: '/api/diagram', headers: { host, 'x-atlas-token': TOKEN } });
      assertEqual([none.status, none.json], [404, { error: 'no diagram' }], 'the diagram route on a run without one');
      for (const asset of ['/diagram.js', '/diagram-edit.js', '/diagram-gestures.js', '/diagram-rename.js', '/diagram-diff.js', '/diagram-compare.js', '/diagram-compare-view.js', '/diagram-view.js']) {
        const res = await request(port, { target: asset, headers: { host } });
        assert(res.status === 200 && res.type === 'text/javascript; charset=utf-8', `${asset} got ${res.status} ${res.type}`);
      }
    });
  }],
  ['diagram session: a comparison serves both documents, refuses a save and reads a file only the current one links', async () => {
    const document = diagramOf({ boxes: [diagramBox('a', { files: ['a.txt'] })] });
    const current = diagramOf({ boxes: [diagramBox('a', { files: ['b.txt'] })] });
    await withDiagramServer(async ({ port, host, root, file, finished }) => {
      write(root, 'b.txt', 'b\n');
      const headers = { host, 'x-atlas-token': TOKEN };
      const served = await request(port, { target: '/api/diagram', headers });
      const against = { file: path.join(root, 'current.diagram.json'), document: current };
      assertEqual([served.status, served.json], [200, { file, root, document, against }], 'the served comparison');
      assertEqual(Object.keys(served.json), ['file', 'root', 'document', 'against'], 'the comparison payload key order');
      const save = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: current } });
      assertEqual([save.status, save.json], [404, { error: 'not found' }], 'a save in a comparison');
      const read = await request(port, { target: '/api/file?path=b.txt', headers });
      assertEqual([read.status, read.json], [200, { path: 'b.txt', text: 'b\n' }], 'a file only the current document links');
      const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual([finish.status, finish.json], [200, { ok: true, status: 'finished' }], 'Finish in a comparison');
      assertEqual(await finished(), { status: 'finished', file }, 'the end of a comparison');
      assertEqual(fs.readdirSync(root).sort(), ['a.txt', 'b.txt'], 'files under the root after a comparison');
    }, { document, files: ['a.txt', 'b.txt'], against: current });
  }],
  ['diagram edit: each operation returns a new checked document and leaves its input as it was', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const edit = await loadDiagramEdit();
    const base = checkDiagram(diagramOf({
      groups: [{ id: 'g', label: 'G' }, { id: 'h', label: 'H' }],
      boxes: [diagramBox('a', { group: 'g', x: 0, y: 0 }), diagramBox('b', { x: 300, y: 0 })],
      arrows: [diagramArrow('ab', 'a', 'b')],
    }));
    const before = structuredClone(base);
    const added = edit.addBox(base, { id: 'box-1', x: 10.4, y: 20.6, label: '  New  ', group: 'h' });
    assertEqual(added.boxes[2], { id: 'box-1', label: 'New', kind: 'concept', files: [], group: 'h', x: 10, y: 21 }, 'an added box');
    assert(!('group' in edit.addBox(base, { id: 'box-2', x: 0, y: 0, label: 'X', group: 'nope' }).boxes[2]), 'an added box naming no group keeps no group');
    assert(edit.addBox(base, { id: 'a', x: 0, y: 0, label: 'X' }) === base, 'an added box reusing an id');
    assert(edit.addBox(base, { id: 'box-3', x: 0, y: 0, label: '   ' }) === base, 'an added box with a blank label');
    const renamed = edit.renameBox(base, 'a', ' Alpha ');
    assertEqual(renamed.boxes[0].label, 'Alpha', 'a renamed box');
    assert(edit.renameBox(base, 'a', '   ') === base, 'a blank box label keeps the old one');
    const kinded = edit.setKind(base, 'a', 'store');
    assertEqual(kinded.boxes[0].kind, 'store', 'a kind change');
    assert(edit.setKind(base, 'a', 'widget') === base, 'an unknown kind');
    const grouped = edit.setGroup(base, 'b', 'h');
    assertEqual(grouped.boxes[1].group, 'h', 'a box joining a group');
    const ungrouped = edit.setGroup(base, 'a', null);
    assert(!('group' in ungrouped.boxes[0]), 'a box leaving every group keeps no group key');
    assert(edit.setGroup(base, 'a', 'nope') === base, 'an unknown group');
    const moved = edit.moveBox(base, 'b', 12.5, -7.4);
    assertEqual([moved.boxes[1].x, moved.boxes[1].y], [13, -7], 'a move rounds to integers');
    const joined = edit.connect(base, { id: 'arrow-1', from: 'b', to: 'a' });
    assertEqual(joined.arrows[1], { id: 'arrow-1', from: 'b', to: 'a', label: '', why: '' }, 'a new arrow');
    const parallel = edit.connect(base, { id: 'arrow-2', from: 'a', to: 'b' });
    assertEqual(parallel.arrows.map((arrow) => arrow.id), ['ab', 'arrow-2'], 'a parallel arrow');
    assert(edit.connect(base, { id: 'arrow-3', from: 'a', to: 'a' }) === base, 'a self-loop');
    assert(edit.connect(base, { id: 'arrow-3', from: 'a', to: 'zz' }) === base, 'an arrow to an unknown box');
    assert(edit.connect(base, { id: 'ab', from: 'b', to: 'a' }) === base, 'an arrow reusing an id');
    const labelled = edit.relabelArrow(base, 'ab', ' calls ');
    assertEqual(labelled.arrows[0].label, 'calls', 'a relabelled arrow');
    assertEqual(edit.relabelArrow(labelled, 'ab', '  ').arrows[0].label, '', 'an arrow label cleared');
    for (const [result, what] of [
      [edit.renameBox(base, 'zz', 'x'), 'rename'], [edit.setKind(base, 'zz', 'store'), 'kind'], [edit.setGroup(base, 'zz', 'g'), 'group'],
      [edit.moveBox(base, 'zz', 1, 1), 'move'], [edit.removeBox(base, 'zz'), 'box removal'], [edit.relabelArrow(base, 'zz', 'x'), 'relabel'],
      [edit.removeArrow(base, 'zz'), 'arrow removal'], [edit.moveBox(base, 'a', 0, 0), 'a move to where the box is'],
    ]) {
      assert(result === base, `a ${what} that does not apply returned a new document`);
    }
    for (const result of [added, renamed, kinded, grouped, ungrouped, moved, joined, parallel, labelled]) {
      assertEqual(checkDiagram(result), result, 'an edited document the check does not accept as it is');
    }
    assertEqual(Object.keys(joined.arrows[1]), ['id', 'from', 'to', 'label', 'why'], 'a new arrow has exactly five keys');
    const evidenced = checkDiagram(diagramOf({
      boxes: [diagramBox('a', { x: 0, y: 0 }), diagramBox('b', { x: 300, y: 0 })],
      arrows: [diagramArrow('ab', 'a', 'b', { basis: 'derived', evidence: [{ file: 'src/a.js', line: 3 }], count: 2 })],
    }));
    const basisOf = (doc) => ({ basis: doc.arrows[0].basis, evidence: doc.arrows[0].evidence, count: doc.arrows[0].count });
    for (const [result, what] of [
      [edit.relabelArrow(evidenced, 'ab', 'calls'), 'a relabel'],
      [edit.renameBox(evidenced, 'a', 'Alpha'), 'a box rename'],
      [edit.setKind(evidenced, 'a', 'queue'), 'a kind change'],
      [edit.moveBox(evidenced, 'b', 40, 40), 'a box move'],
    ]) {
      assert(result !== evidenced, `${what} did not apply`);
      assertEqual(basisOf(result), basisOf(evidenced), `${what} kept the arrow's basis, evidence and count`);
      assertEqual(checkDiagram(result), result, `${what} on an arrow with evidence gave a document the check does not accept as it is`);
    }
    assertEqual(base, before, 'an operation changed its input');
  }],
  ['diagram edit: removing a box or an arrow drops its arrows from every walkthrough step', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const edit = await loadDiagramEdit();
    const base = checkDiagram(diagramOf({
      boxes: [diagramBox('a'), diagramBox('b'), diagramBox('c')],
      arrows: [diagramArrow('loop', 'a', 'a'), diagramArrow('ab1', 'a', 'b'), diagramArrow('ab2', 'a', 'b'), diagramArrow('bc', 'b', 'c')],
      walkthroughs: [{ name: 'W', steps: [{ arrows: ['loop', 'ab1'], text: 'one' }, { arrows: ['ab2', 'bc'], text: 'two' }] }],
    }));
    const before = structuredClone(base);
    const noA = edit.removeBox(base, 'a');
    assertEqual(noA.boxes.map((box) => box.id), ['b', 'c'], 'the boxes left');
    assertEqual(noA.arrows.map((arrow) => arrow.id), ['bc'], 'the self-loop and both parallel arrows go with their box');
    assertEqual(noA.walkthroughs, [{ name: 'W', steps: [{ arrows: [], text: 'one' }, { arrows: ['bc'], text: 'two' }] }], 'the steps after a box removal');
    const noBc = edit.removeArrow(base, 'bc');
    assertEqual(noBc.arrows.map((arrow) => arrow.id), ['loop', 'ab1', 'ab2'], 'the arrows after an arrow removal');
    assertEqual(noBc.walkthroughs[0].steps.map((step) => step.arrows), [['loop', 'ab1'], ['ab2']], 'the steps after an arrow removal');
    const bare = edit.removeArrow(noA, 'bc');
    assertEqual(bare.walkthroughs, [{ name: 'W', steps: [{ arrows: [], text: 'one' }, { arrows: [], text: 'two' }] }], 'every step kept with no arrows');
    for (const result of [noA, noBc, bare]) {
      assertEqual(checkDiagram(result), result, 'a document after a removal the check does not accept as it is');
    }
    assertEqual(base, before, 'a removal changed its input');
  }],
  ['diagram edit: ids never repeat, drops resolve the group, and the layouts', async () => {
    const { checkDiagram, layoutDiagram } = await loadDiagramModel();
    const edit = await loadDiagramEdit();
    const ids = edit.createIds(diagramOf({
      boxes: [diagramBox('box-007'), diagramBox('box-x'), diagramBox('box-3'), diagramBox('arrow-2')],
      arrows: [diagramArrow('arrow-3', 'box-3', 'box-x')],
    }));
    assertEqual([ids.next('box'), ids.next('box'), ids.next('arrow'), ids.next('arrow')], ['box-8', 'box-9', 'arrow-4', 'arrow-5'], 'the ids handed out');
    const empty = edit.createIds(diagramOf({}));
    assertEqual([empty.next('box'), empty.next('arrow')], ['box-1', 'arrow-1'], 'the first ids of an empty diagram');

    const frames = [{ id: 'g', x: 0, y: 0, w: 100, h: 100 }, { id: 'h', x: 50, y: 50, w: 100, h: 100 }];
    assertEqual(edit.groupAt(frames, { x: 75, y: 75 }), 'h', 'overlapping frames take the last');
    assertEqual(edit.groupAt(frames, { x: 10, y: 10 }), 'g', 'a point in one frame');
    assertEqual(edit.groupAt(frames, { x: 500, y: 500 }), null, 'a point in no frame');
    const doc = checkDiagram(diagramOf({
      groups: [{ id: 'g', label: 'G' }, { id: 'h', label: 'H' }],
      boxes: [diagramBox('a', { group: 'g', x: 0, y: 0 }), diagramBox('c', { group: 'g', x: 0, y: 100 }), diagramBox('b', { x: 400, y: 0 })],
    }));
    assertEqual(edit.dropGroup(doc, 'a', { x: 500, y: 500 }, frames), 'g', 'a drop outside every frame keeps the group');
    assertEqual(edit.dropGroup(doc, 'b', { x: 500, y: 500 }, frames), null, 'an ungrouped drop outside every frame');
    assertEqual(edit.dropGroup(doc, 'b', { x: 10, y: 10 }, frames), 'g', 'an ungrouped box dropped in a frame joins it');
    assertEqual(edit.dropGroup(doc, 'a', { x: 120, y: 120 }, frames), 'h', 'a drop into another group');
    // c alone: x 0..120, y 100..146, so the frame is 20 wider each side and 24 taller above.
    assertEqual(edit.dropFrames(doc, 'a'), [{ id: 'g', x: -20, y: 56, w: 160, h: 110 }], 'the frames without the dragged box');

    const loose = checkDiagram(diagramOf({ boxes: [diagramBox('p', { x: 900, y: 900 }), diagramBox('q')], arrows: [diagramArrow('pq', 'p', 'q')] }));
    const frozen = edit.freeze(loose);
    assert(frozen.boxes.every((box) => Number.isSafeInteger(box.x) && Number.isSafeInteger(box.y)), 'freeze left a box unpositioned');
    assertEqual([frozen.boxes[0].x, frozen.boxes[0].y], [900, 900], 'freeze moved a positioned box');
    assertEqual(edit.relayout(loose), layoutDiagram(loose, { all: true }), 'the re-layout');
    assertEqual(edit.freeze(diagramOf({})), diagramOf({}), 'freezing an empty diagram');
  }],
  ['diagram edit: an edit that places no box writes no position, and a placing edit on the laid-out document writes every one', async () => {
    const { checkDiagram, serializeDiagram } = await loadDiagramModel();
    const edit = await loadDiagramEdit();
    const stored = checkDiagram(diagramOf({
      groups: [{ id: 'g', label: 'G' }],
      boxes: [diagramBox('a', { group: 'g' }), diagramBox('b'), diagramBox('c', { x: 600, y: 40 })],
      arrows: [diagramArrow('ab', 'a', 'b')],
    }));
    const lines = (doc) => serializeDiagram(doc).split('\n');
    const changed = (doc) => {
      const [before, after] = [lines(stored), lines(doc)];
      assertEqual(after.length, before.length, 'an edit that places no box changed the line count');
      return after.flatMap((line, i) => (line === before[i] ? [] : [line]));
    };
    for (const [result, what, line] of [
      [edit.renameBox(stored, 'a', 'Alpha'), 'a rename', '{"id":"a","label":"Alpha","kind":"module","files":[],"group":"g"},'],
      [edit.setKind(stored, 'b', 'store'), 'a kind change', '{"id":"b","label":"B","kind":"store","files":[]},'],
      [edit.setGroup(stored, 'b', 'g'), 'a group change', '{"id":"b","label":"B","kind":"module","files":[],"group":"g"},'],
      [edit.relabelArrow(stored, 'ab', 'calls'), 'a relabel', '{"id":"ab","from":"a","to":"b","label":"calls","why":""}'],
    ]) {
      assertEqual(changed(result).map((text) => text.trim()), [line], `the lines ${what} changed`);
    }
    const joined = edit.connect(stored, { id: 'arrow-1', from: 'b', to: 'c' });
    assertEqual(joined.boxes, stored.boxes, 'a new arrow positioned a box');
    assertEqual(edit.removeBox(stored, 'b').boxes, stored.boxes.filter((box) => box.id !== 'b'), 'a deletion positioned a box');

    const laid = edit.freeze(stored);
    const placed = (doc) => doc.boxes.every((box) => Number.isSafeInteger(box.x) && Number.isSafeInteger(box.y));
    const moved = edit.moveBox(laid, 'a', 10, 20);
    assert(placed(moved), 'a move left a box unpositioned');
    assertEqual(moved.boxes.map((box) => [box.x, box.y]), laid.boxes.map((box) => (box.id === 'a' ? [10, 20] : [box.x, box.y])), 'a move wrote positions other than the ones drawn');
    assert(placed(edit.addBox(laid, { id: 'box-1', x: 0, y: 300, label: 'New' })), 'an added box left a box unpositioned');
    assert(placed(edit.relayout(stored)), 'a re-layout left a box unpositioned');
  }],
  ['diagram gestures: a click selects what it landed on, and only a second close click is a double-click', async () => {
    const rig = await gestureRig({ doc: await gestureDocument() });
    rig.click(10, 10, { box: 'a' });
    rig.time += 1000;
    rig.click(100, 100, { arrow: 'ab' });
    rig.time += 1000;
    rig.click(500, 500);
    assertEqual(rig.reported(), [['select', { type: 'box', id: 'a' }], ['select', { type: 'arrow', id: 'ab' }], ['clear']], 'single clicks');
    assertEqual(rig.log.filter(([name]) => name === 'settle').length, 3, 'each press settles the rename field first');
    rig.canvas.fire('pointerdown', { button: 2, clientX: 10, clientY: 10, hit: { box: 'a' } });
    assert(!rig.gestures.pressing(), 'a press with another button is no press');

    const twice = async (first, second, gap = 100, far = 0) => {
      const r = await gestureRig({ doc: await gestureDocument() });
      r.click(10, 10, first);
      r.time += gap;
      r.click(10 + far, 10, second);
      return r;
    };
    assertEqual((await twice({ box: 'a' }, { box: 'a' })).reported().at(-1), ['rename', { type: 'box', id: 'a' }], 'a double-click on a box');
    assertEqual((await twice({ arrow: 'ab' }, { arrow: 'ab' })).reported().at(-1), ['rename', { type: 'arrow', id: 'ab' }], 'a double-click on an arrow');
    const added = await twice({}, {});
    assertEqual(added.reported().at(-1), ['add', { x: 10, y: 10 }], 'a double-click on empty canvas, at its world point');
    assert(added.gestures.takeClick(), 'the click after an add is swallowed');
    assert(!added.gestures.takeClick(), 'and only that one');
    assertEqual((await twice({ box: 'a' }, { box: 'b' })).reported().at(-1), ['select', { type: 'box', id: 'b' }], 'a second click on something else');
    assertEqual((await twice({ box: 'a' }, { box: 'a' }, 401)).reported().at(-1), ['select', { type: 'box', id: 'a' }], 'a second click too late');
    assertEqual((await twice({ box: 'a' }, { box: 'a' }, 100, 7)).reported().at(-1), ['select', { type: 'box', id: 'a' }], 'a second click too far');

    const locked = await gestureRig({ doc: await gestureDocument(), editable: false });
    locked.click(10, 10, { box: 'a' });
    locked.click(10, 10, { box: 'a' });
    assertEqual(locked.reported().at(-1), ['select', { type: 'box', id: 'a' }], 'a double-click that may not edit selects');

    const third = await twice({ box: 'a' }, { box: 'a' });
    third.click(10, 10, { box: 'a' });
    assertEqual(third.reported().at(-1), ['select', { type: 'box', id: 'a' }], 'a third click starts over');

    const dragged = await gestureRig({ doc: await gestureDocument() });
    dragged.click(10, 10, { box: 'a' });
    dragged.press(10, 10, { box: 'a' });
    dragged.drag(50, 10);
    dragged.drag(10, 10);
    dragged.lift(10, 10);
    dragged.time += 1;
    dragged.click(10, 10, { box: 'a' });
    assertEqual(dragged.reported().at(-1), ['select', { type: 'box', id: 'a' }], 'a drag between two clicks is no half of a double-click');
  }],
  ['diagram gestures: a move previews, drops as one edit and goes back on a cancel', async () => {
    const base = await gestureDocument();
    const rig = await gestureRig({ doc: base });
    rig.press(10, 10, { box: 'a' });
    assert(rig.gestures.pressing(), 'a press is in progress');
    rig.drag(14, 10);
    assertEqual(rig.reported(), [], 'a drag within the threshold is nothing yet');
    rig.drag(60, 30);
    assert(rig.canvas.classes.has('moving') && rig.canvas.captured.has(1), 'the move captures the pointer');
    assertEqual([rig.doc.boxes[0].x, rig.doc.boxes[0].y], [50, 20], 'the preview follows the pointer');
    rig.lift(110, 40);
    const [name, id, from, next] = rig.reported().at(-1);
    assertEqual([name, id], ['moved', 'a'], 'the drop reports the move');
    assert(from === base, 'the move reports the document it started from');
    assertEqual([next.boxes[0].x, next.boxes[0].y], [100, 30], 'the drop lands where the pointer did');
    assert(!('group' in next.boxes[0]), 'a drop outside every frame keeps no group');
    assert(!rig.gestures.pressing() && rig.canvas.captured.size === 0 && !rig.canvas.classes.has('moving'), 'the drop ends the press');
    assert(rig.gestures.takeClick(), 'the click after a drop is swallowed');
    await sleep(5);
    rig.canvas.fire('pointermove', { clientX: 200, clientY: 200 });
    assert(!rig.gestures.takeClick(), 'an unclaimed swallow does not outlive its click');

    const grouped = await gestureRig({ doc: base });
    grouped.press(0, 0, { box: 'a' });
    grouped.drag(600, 0);
    grouped.lift(600, 0);
    assertEqual(grouped.reported().at(-1)[3].boxes[0].group, 'g', 'a drop inside a frame takes the box into the group');

    const cancelled = await gestureRig({ doc: base });
    assert(!cancelled.gestures.cancel(), 'nothing to cancel without a press');
    cancelled.press(10, 10, { box: 'a' });
    cancelled.drag(60, 30);
    assert(cancelled.gestures.cancel(), 'a move cancels');
    assert(cancelled.doc === base, 'the cancelled move puts the box back');
    assert(!cancelled.gestures.pressing() && cancelled.canvas.captured.size === 0, 'the cancel ends the press');
    cancelled.lift(60, 30);
    assert(!cancelled.reported().some(([what]) => what === 'moved'), 'a cancelled move reports no drop');

    const interrupted = await gestureRig({ doc: base });
    interrupted.press(10, 10, { box: 'a' });
    interrupted.drag(60, 30);
    interrupted.canvas.fire('pointercancel');
    assert(interrupted.doc === base && !interrupted.gestures.pressing(), 'a pointercancel puts the box back');

    const redrawn = await gestureRig({ doc: base });
    redrawn.press(10, 10, { box: 'a' });
    redrawn.gestures.attach(fakeCanvas());
    assert(!redrawn.gestures.pressing(), 'a new canvas ends the press on the old one');
    redrawn.press(10, 10, { box: 'a' });
    redrawn.gestures.detach();
    assert(!redrawn.gestures.pressing() && !redrawn.gestures.cancel(), 'with no canvas there is nothing to press or cancel');
  }],
  ['diagram gestures: the handle connects only to another box, and a press that may not edit pans', async () => {
    const base = await gestureDocument();
    const rig = await gestureRig({ doc: base });
    rig.press(150, 20, { box: 'a', handle: true });
    assertEqual(rig.bands.length, 1, 'the handle draws the rubber band at once');
    rig.drag(250, 25);
    assertEqual(rig.bands[0].to, { x: 250, y: 25 }, 'the band follows the pointer');
    rig.lift(310, 10);
    assertEqual(rig.reported().at(-1), ['connected', 'a', 'b'], 'a drop on another box connects');
    assert(rig.bands[0].removed && rig.canvas.captured.size === 0, 'the drop removes the band and the capture');

    const missed = async (x, y) => {
      const r = await gestureRig({ doc: base });
      r.press(150, 20, { box: 'a', handle: true });
      r.drag(x, y);
      r.lift(x, y);
      return r;
    };
    assertEqual((await missed(100, 500)).reported(), [], 'a drop on empty canvas draws nothing');
    assertEqual((await missed(10, 10)).reported(), [], 'a drop on the source box draws nothing');

    const refused = await gestureRig({ doc: base });
    refused.press(150, 20, { box: 'a', handle: true });
    refused.editable = false;
    refused.lift(310, 10);
    assertEqual(refused.reported(), [], 'a drop that may no longer edit draws nothing');

    const cancelled = await gestureRig({ doc: base });
    cancelled.press(150, 20, { box: 'a', handle: true });
    assert(cancelled.gestures.cancel() && cancelled.bands[0].removed, 'a connect cancels and removes its band');
    assertEqual(cancelled.reported(), [], 'a cancelled connect reports nothing');

    const locked = await gestureRig({ doc: base, editable: false });
    locked.press(150, 20, { box: 'a', handle: true });
    assertEqual(locked.bands.length, 0, 'a handle that may not edit draws no band');
    locked.drag(170, 40);
    assert(locked.canvas.classes.has('panning'), 'a drag on a box that may not edit pans');
    assertEqual(locked.view, { x: 20, y: 20, k: 1 }, 'the pan follows the pointer');
    assertEqual(locked.reported(), [], 'a pan reports nothing');
    assert(!locked.gestures.cancel(), 'a pan is not a gesture to cancel');
    locked.lift(170, 40);
    assert(!locked.canvas.classes.has('panning') && locked.gestures.takeClick(), 'the end of a pan swallows its click');
  }],
  ['diagram gestures: the wheel pans and zooms, and a second finger turns the press into a pinch', async () => {
    const base = await gestureDocument();
    const rig = await gestureRig({ doc: base });
    let prevented = 0;
    const wheel = (extra) => rig.canvas.fire('wheel', { deltaX: 0, deltaY: 0, deltaMode: 0, preventDefault() { prevented += 1; }, ...extra });
    wheel({ deltaX: 5, deltaY: 7 });
    assertEqual(rig.view, { x: -5, y: -7, k: 1 }, 'a plain wheel pans');
    wheel({ clientX: 0, clientY: 0, deltaY: -100, ctrlKey: true });
    assert(rig.view.k > 1, 'a Ctrl wheel zooms in');
    assertEqual([prevented, rig.log.filter(([name]) => name === 'settle').length], [2, 2], 'a wheel turn is handled and settles the rename field');

    const touch = { pointerType: 'touch' };
    const pinched = await gestureRig({ doc: base });
    pinched.press(100, 100, { box: 'a' }, { ...touch, pointerId: 1 });
    pinched.drag(150, 100, { ...touch, pointerId: 1 });
    assert(pinched.doc !== base, 'one finger moves the box');
    pinched.press(250, 100, {}, { ...touch, pointerId: 2 });
    assert(pinched.doc === base, 'the second finger puts the box back');
    assert(!pinched.gestures.pressing(), 'and ends the press');
    const before = pinched.reported().length;
    pinched.drag(350, 100, { ...touch, pointerId: 2 });
    assert(pinched.view.k > 1, 'the fingers spreading zoom in');
    assertEqual(pinched.reported().length, before, 'a pinch reports no edit');
    pinched.lift(350, 100, { ...touch, pointerId: 2 });
    assert(pinched.gestures.takeClick(), 'a lifted finger ends the pinch and swallows its click');
    const zoom = pinched.view.k;
    pinched.drag(500, 100, { ...touch, pointerId: 1 });
    pinched.lift(500, 100, { ...touch, pointerId: 1 });
    assertEqual(pinched.view.k, zoom, 'the last finger neither zooms nor pans');
    assert(!pinched.reported().some(([what]) => what === 'select' || what === 'moved'), 'nor does its lift select or drop');

    const other = await gestureRig({ doc: base });
    other.press(10, 10, { box: 'a' }, { pointerId: 1 });
    other.drag(100, 100, { pointerId: 9 });
    other.lift(100, 100, { pointerId: 9 });
    assert(other.gestures.pressing() && other.reported().length === 0, 'another pointer does not touch the press');
  }],
  ['diagram edit: the saver keeps one save in flight and sends the newest document next', async () => {
    const { createSaver } = await loadDiagramEdit();
    const calls = [];
    const send = (doc) => new Promise((resolve, reject) => calls.push({ doc, resolve, reject }));
    const failure = (message, status) => Object.assign(new Error(message), { status });
    const phases = [];
    const saver = createSaver(send, { saved: 'v0', onChange: (state) => phases.push(state.phase) });
    assertEqual([saver.state.phase, saver.state.saved], ['idle', 'v0'], 'the saver before any save');
    saver.save('v1');
    saver.save('v2');
    saver.save('v3');
    assertEqual(calls.map((call) => call.doc), ['v1'], 'saves while one is in flight');
    const flushed = saver.flush();
    assert(!(await isSettled(flushed)), 'flush settled with a save in flight');
    calls[0].resolve({ ok: true });
    await tick();
    assertEqual(calls.map((call) => call.doc), ['v1', 'v3'], 'the newest document sent next');
    assert(!(await isSettled(flushed)), 'flush settled with the newest document in flight');
    calls[1].resolve({ ok: true });
    const idle = await within(flushed, 'the flush');
    assertEqual([idle.phase, idle.saved], ['idle', 'v3'], 'the state once every save landed');
    assertEqual(phases, ['saving', 'saving', 'idle'], 'the phases heard');

    saver.save('v4');
    saver.save('v5');
    calls[2].reject(failure('boxes[0] has unknown key w', 400));
    await tick();
    assertEqual(calls.length, 3, 'a 400 sent the waiting document');
    assertEqual([saver.state.phase, saver.state.status, saver.state.error, saver.state.saved], ['failed', 400, 'boxes[0] has unknown key w', 'v3'], 'the state after a 400');
    saver.retry();
    await tick();
    assertEqual(calls.length, 3, 'a retry after a 400 sent something');

    saver.save('v6');
    saver.save('v7');
    calls[3].reject(failure('disk full', 500));
    await tick();
    assertEqual(calls.length, 4, 'a 500 sent the waiting document at once');
    assertEqual((await within(saver.flush(), 'the flush after a 500')).phase, 'failed', 'a flush after a 500');
    saver.retry();
    await tick();
    assertEqual(calls[4].doc, 'v7', 'the retry sends the newest unsaved document');
    calls[4].resolve({ ok: true });
    await tick();
    assertEqual([saver.state.phase, saver.state.saved], ['idle', 'v7'], 'the state after the retry');

    saver.save('v8');
    calls[5].reject(failure('offline', 0));
    await tick();
    saver.save('v9');
    assertEqual(calls[6].doc, 'v9', 'the next edit after an unreachable server sends its own document');
    calls[6].resolve({ ok: true });
    await tick();
    assertEqual(saver.state.saved, 'v9', 'the last saved document');
  }],
  ["session: an atomic write keeps the file's permission bits and leaves no temporary file", () => withTemp((dir) => {
    const file = write(dir, 'kept.json', 'old\n');
    for (const mode of [0o600, 0o640]) {
      fs.chmodSync(file, mode);
      writeAtomic(file, `mode ${mode}\n`);
      assertEqual([fs.readFileSync(file, 'utf8'), fs.statSync(file).mode & 0o777], [`mode ${mode}\n`, mode], `an atomic write over a ${mode.toString(8)} file`);
    }
    const fresh = path.join(dir, 'sub', 'fresh.json');
    writeAtomic(fresh, 'new\n');
    assertEqual(fs.readFileSync(fresh, 'utf8'), 'new\n', 'an atomic write creating its file');
    assertEqual(fs.readdirSync(dir).sort(), ['kept.json', 'sub'], 'files beside the written file');
    assertEqual(fs.readdirSync(path.join(dir, 'sub')), ['fresh.json'], 'files beside the created file');
  })],
  ['diagram session: a save checks the document, writes its canonical text and serves it', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const document = checkDiagram(diagramFixture());
    await withDiagramServer(async ({ port, host, root, file }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const edited = diagramFixture();
      Object.assign(edited.boxes[1], { label: 'skill', x: 400, y: 84 });
      const noToken = await request(port, { method: 'PUT', target: '/api/diagram', headers: { host }, body: { document: edited } });
      assertEqual(noToken.status, 403, 'a save without the token');
      assert(fs.readFileSync(file, 'utf8') === JSON.stringify(diagramFixture()), 'a save without the token wrote the file');
      const saved = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: edited } });
      assert(saved.status === 200 && saved.json.ok === true && !Number.isNaN(Date.parse(saved.json.savedAt)), `a save got ${saved.status} ${saved.text}`);
      const expected = DIAGRAM_FIXTURE_TEXT.replace(
        '    {"id":"skill","label":"annotate skill","kind":"agent","files":[]}',
        '    {"id":"skill","label":"skill","kind":"agent","files":[],"x":400,"y":84}',
      );
      assert(fs.readFileSync(file, 'utf8') === expected, `the saved file is not the canonical text: ${fs.readFileSync(file, 'utf8')}`);
      const served = await request(port, { target: '/api/diagram', headers });
      assertEqual(served.json.document.boxes[1], { id: 'skill', label: 'skill', kind: 'agent', files: [], x: 400, y: 84 }, 'the served document after a save');
      edited.boxes[1].label = 'again';
      const second = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: edited } });
      assertEqual(second.status, 200, 'a second save over the text the session wrote');
      assert(fs.readFileSync(file, 'utf8').includes('{"id":"skill","label":"again",'), 'the second save is not on disk');
      Object.assign(edited.arrows[0], { basis: 'asserted', evidence: [{ file: 'no/such/file.js', line: 99 }] });
      const unread = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: edited } });
      assertEqual(unread.status, 200, 'a save whose arrow cites a file that does not exist');
      assert(fs.readFileSync(file, 'utf8').includes('"basis":"asserted","evidence":[{"file":"no/such/file.js","line":99}]}'), 'the cited evidence is not on disk');
      assertEqual(fs.readdirSync(root).sort(), ['a.txt', 'd.diagram.json'], 'files under the root after saves');
    }, { document, files: ['a.txt'], save: true, text: JSON.stringify(diagramFixture()) });
  }],
  ['diagram session: a refused save, a file changed on disk and the end write nothing; without a writer the route is 404', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const document = checkDiagram(diagramFixture());
    await withDiagramServer(async ({ port, host, root, file, finished }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      fs.chmodSync(file, 0o640);
      const unknown = diagramFixture();
      unknown.boxes[0].w = 1;
      const unnamed = diagramFixture();
      unnamed.arrows[0].to = 'nowhere';
      const big = diagramFixture();
      big.arrows[0].why = 'x'.repeat(MAX_BYTES);
      const guessed = diagramFixture();
      guessed.arrows[0].basis = 'guess';
      const uncited = diagramFixture();
      uncited.arrows[0].basis = 'derived';
      for (const [body, error, what] of [
        [{ document: guessed }, 'arrows[0].basis is not one of derived, asserted, inferred', 'an unknown basis'],
        [{ document: uncited }, 'missing key arrows[0].evidence', 'a derived arrow with no evidence'],
        [{}, 'document is not an object', 'no document'],
        [null, 'document is not an object', 'a null body'],
        [{ document: [] }, 'document is not an object', 'an array'],
        [{ document: null }, 'document is not an object', 'a null document'],
        [{ document: unknown }, 'boxes[0] has unknown key w', 'an unknown key'],
        [{ document: unnamed }, 'arrows[0].to names no box nowhere', 'a reference to no box'],
        [{ document: big }, 'diagram too large', 'an oversized document'],
      ]) {
        const res = await request(port, { method: 'PUT', target: '/api/diagram', headers, body });
        assertEqual([res.status, res.json], [400, { error }], `a save of ${what}`);
      }
      assert(fs.readFileSync(file, 'utf8') === DIAGRAM_FIXTURE_TEXT, 'a refused save changed the file');
      assertEqual(fs.statSync(file).mode & 0o777, 0o640, 'the file mode after refused saves');
      assertEqual(fs.readdirSync(root).sort(), ['a.txt', 'd.diagram.json'], 'files under the root after refused saves');

      const valid = { document: diagramFixture() };
      fs.writeFileSync(file, `${DIAGRAM_FIXTURE_TEXT} `);
      const changed = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: valid });
      assertEqual([changed.status, changed.json], [409, { error: 'the diagram file changed on disk' }], 'a save over a file changed on disk');
      assert(fs.readFileSync(file, 'utf8') === `${DIAGRAM_FIXTURE_TEXT} `, 'a save overwrote a file changed on disk');
      fs.rmSync(file);
      const gone = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: valid });
      assertEqual([gone.status, gone.json], [409, { error: 'the diagram file changed on disk' }], 'a save over a deleted file');
      assert(!fs.existsSync(file), 'a save recreated a deleted diagram file');

      const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual(finish.json, { ok: true, status: 'finished' }, 'Finish');
      await finished();
      const late = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: valid });
      assertEqual([late.status, late.json], [409, { error: 'the run has ended' }], 'a save after the end');
      assertEqual(fs.readdirSync(root), ['a.txt'], 'files under the root after the end');
    }, { document, files: ['a.txt'], save: true });
    await withDiagramServer(async ({ port, host, root }) => {
      const res = await request(port, { method: 'PUT', target: '/api/diagram', headers: { host, 'x-atlas-token': TOKEN }, body: { document: diagramFixture() } });
      assertEqual([res.status, res.json], [404, { error: 'not found' }], 'a save in a diagram session without a writer');
      assertEqual(fs.readdirSync(root), ['a.txt'], 'files under the root without a writer');
    }, { document, files: ['a.txt'] });
    await withServer(async ({ port, host }) => {
      const res = await request(port, { method: 'PUT', target: '/api/diagram', headers: { host, 'x-atlas-token': TOKEN }, body: { document: diagramFixture() } });
      assertEqual([res.status, res.json], [404, { error: 'not found' }], 'a save in an annotate run');
    });
  }],
  ['overview: the route serves the document behind the token, 404 without one', async () => {
    await withServer(async ({ port, host }) => {
      const noToken = await request(port, { target: '/api/overview', headers: { host } });
      assert(noToken.status === 403, `the overview without the token got ${noToken.status}`);
      const served = await request(port, { target: '/api/overview', headers: { host, 'x-atlas-token': TOKEN } });
      assert(served.status === 200, `the overview with the token got ${served.status}`);
      assertEqual(served.json, expectedOverview(OVERVIEW_ROOT), 'the served overview');
      const session = await request(port, { headers: { host, 'x-atlas-token': TOKEN } });
      assertEqual(Object.keys(session.json), ['session', 'files', 'changes'], 'session route keys on an overview run');
    }, { overview: checkOverview(overviewFixture(OVERVIEW_ROOT)) });
    await withServer(async ({ port, host }) => {
      const noToken = await request(port, { target: '/api/overview', headers: { host } });
      assert(noToken.status === 403, `the overview route without the token and without an overview got ${noToken.status}`);
      const none = await request(port, { target: '/api/overview', headers: { host, 'x-atlas-token': TOKEN } });
      assert(none.status === 404, `the overview route without an overview got ${none.status}`);
      assertEqual(none.json, { error: 'no overview' }, 'the reply without an overview');
    });
  }],
  ["server: candidate notes against the run's overview", async () => {
    const candidate = (id, name) => ({ id, anchor: { kind: 'candidate', name }, body: id });
    await withServer(async ({ port, host, out, session }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const put = await request(port, { method: 'PUT', target: '/api/session', headers, body: { annotations: [candidate('c1', 'split-parsing')] } });
      assert(put.status === 200, `a known candidate note got ${put.status}`);
      assertEqual(session.annotations.map((a) => a.anchor), [{ kind: 'candidate', name: 'split-parsing' }], 'stored anchors after a known candidate note');
      const saved = fs.readFileSync(out, 'utf8');
      const body = { annotations: [candidate('c1', 'split-parsing'), candidate('c2', 'merge-io'), { id: 'f1', anchor: { kind: 'file', path: 'a.txt' }, body: 'f1' }] };
      for (const target of ['/api/session', '/api/submit', '/api/cancel', '/api/finish']) {
        const refused = await request(port, { method: target === '/api/session' ? 'PUT' : 'POST', target, headers, body });
        assert(refused.status === 400, `${target} with an unknown candidate got ${refused.status}`);
        assertEqual(refused.json, { error: 'entry 1: "merge-io" is not a candidate of this run\'s overview' }, `${target} refusal`);
        assertEqual(session.annotations.map((a) => a.id), ['c1'], `notes after ${target} was refused`);
        assert(fs.readFileSync(out, 'utf8') === saved, `a refused ${target} rewrote the notes file`);
      }
      assert(session.round === 0, `a refused submit moved the round count to ${session.round}`);
      const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [candidate('c1', 'split-parsing')] } });
      assertEqual(sent.json, { ok: true, round: 1 }, 'a submit with a known candidate note');
      assertEqual(session.annotations.map((a) => [a.id, a.round]), [['c1', 1]], 'notes after the submit');
      const file = await request(port, { target: '/api/file?path=a.txt', headers });
      assert(file.status === 200, `a listed file on an overview run got ${file.status}`);
    }, { overview: checkOverview(overviewFixture(OVERVIEW_ROOT)) });
    await withServer(async ({ port, host, session }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const refused = await request(port, { method: 'PUT', target: '/api/session', headers, body: { annotations: [candidate('c1', 'split-parsing')] } });
      assert(refused.status === 400, `a candidate note without an overview got ${refused.status}`);
      assertEqual(refused.json, { error: 'entry 0: "split-parsing" is not a candidate of this run\'s overview' }, 'the refusal without an overview');
      assertEqual(session.annotations, [], 'notes after the refusal without an overview');
    });
  }],
  ["server: box and arrow notes against the run's diagram", async () => {
    const { checkDiagram } = await loadDiagramModel();
    const document = checkDiagram(structuredClone(NOTE_DIAGRAM));
    const note = (id, kind, element, label) => ({ id, anchor: { kind, id: element, ...(label === undefined ? {} : { label }) }, body: id });
    await withServer(async ({ port, host, out, session }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const known = [note('b1', 'box', 'cli', 'forged'), note('a1', 'arrow', 'quiet')];
      const put = await request(port, { method: 'PUT', target: '/api/session', headers, body: { annotations: known } });
      assert(put.status === 200, `known box and arrow notes got ${put.status}`);
      assertEqual(session.annotations.map((a) => a.anchor), [{ kind: 'box', id: 'cli', label: 'cli.mjs' }, { kind: 'arrow', id: 'quiet', label: '' }], 'stored anchors after known box and arrow notes');
      const saved = fs.readFileSync(out, 'utf8');
      const body = { annotations: [...known, note('a2', 'arrow', 'gone'), { id: 'f1', anchor: { kind: 'file', path: 'a.txt' }, body: 'f1' }] };
      for (const target of ['/api/session', '/api/submit', '/api/cancel', '/api/finish']) {
        const refused = await request(port, { method: target === '/api/session' ? 'PUT' : 'POST', target, headers, body });
        assert(refused.status === 400, `${target} with an unknown arrow got ${refused.status}`);
        assertEqual(refused.json, { error: 'entry 2: "gone" is not an arrow of this run\'s diagram' }, `${target} refusal`);
        assertEqual(session.annotations.map((a) => a.id), ['b1', 'a1'], `notes after ${target} was refused`);
        assert(fs.readFileSync(out, 'utf8') === saved, `a refused ${target} rewrote the notes file`);
      }
      const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: known } });
      assertEqual(sent.json, { ok: true, round: 1 }, 'a submit with box and arrow notes');
      assertEqual(session.annotations.map((a) => [a.id, a.round]), [['b1', 1], ['a1', 1]], 'notes after the submit');
      const replied = await request(port, { method: 'POST', target: '/api/reply', headers, body: { round: 1, replies: [{ id: 'b1', body: 'renamed it' }, { id: 'a1', body: 'labelled it' }] } });
      assertEqual(replied.json, { ok: true, replied: 2 }, 'replies to box and arrow notes');
      const stored = (await request(port, { headers })).json.session.annotations.map((a) => [a.id, a.anchor.label, a.replies.map((r) => [r.body, r.round])]);
      assertEqual(stored, [['b1', 'cli.mjs', [['renamed it', 1]]], ['a1', '', [['labelled it', 1]]]], 'box and arrow notes with their replies');
      const served = await request(port, { target: '/api/diagram', headers });
      assert(served.status === 200, `the diagram route on an annotate run got ${served.status}`);
      assertEqual(served.json.document, document, 'the served diagram');
      const save = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document } });
      assertEqual([save.status, save.json], [404, { error: 'not found' }], 'a diagram save on an annotate run');
    }, { diagram: document });
    await withServer(async ({ port, host, session }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const refused = await request(port, { method: 'PUT', target: '/api/session', headers, body: { annotations: [note('b1', 'box', 'cli')] } });
      assertEqual([refused.status, refused.json], [400, { error: 'entry 0: "cli" is not a box of this run\'s diagram' }], 'a box note without a diagram');
      assertEqual(session.annotations, [], 'notes after the refusal without a diagram');
    });
  }],
  ["listing: the run's overview file is never listed", () => withTemp((root) => withTemp((outside) => {
    write(root, 'a.txt', 'a\n');
    const notes = write(root, 'claudedocs/atlas/notes.json', '{}\n');
    const overview = write(root, 'claudedocs/atlas/notes.overview.json', '{}\n');
    const away = write(outside, 'overview.json', '{}\n');
    assert(!isRepository(root), `${root} is inside a git repository, so the walk is not what runs`);
    assertEqual(listFiles(root, []), ['a.txt', 'claudedocs/atlas/notes.json', 'claudedocs/atlas/notes.overview.json'], 'walk listing with nothing left out');
    assertEqual(listFiles(root, [], [notes, overview]), ['a.txt'], 'walk listing leaves out the notes and overview files');
    assertEqual(listFiles(root, ['claudedocs'], [notes, overview]), [], 'walk listing of a scope holding only the run files');
    assertEqual(listFiles(root, [], [notes, away]), ['a.txt', 'claudedocs/atlas/notes.overview.json'], 'walk listing with an overview outside the root');
    execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' });
    assertEqual(listFiles(root, [], [notes, overview]), ['a.txt'], 'git listing leaves out the notes and overview files');
  }))],
  ['guards: host, origin and token', () => withServer(async ({ port, host, ended }) => {
    const token = { 'x-atlas-token': TOKEN };
    const foreignHost = await request(port, { headers: { host: `localhost:${port}`, ...token } });
    assert(foreignHost.status === 421, `a foreign Host got ${foreignHost.status}`);
    assertEqual(foreignHost.json, { error: 'wrong host' }, 'foreign Host reply');
    const staticForeignHost = await request(port, { target: '/', headers: { host: `localhost:${port}` } });
    assert(staticForeignHost.status === 421, `the viewer page under a foreign Host got ${staticForeignHost.status}`);
    const foreignOrigin = await request(port, { headers: { host, origin: 'http://evil.example', ...token } });
    assert(foreignOrigin.status === 403, `a foreign Origin got ${foreignOrigin.status}`);
    const noToken = await request(port, { headers: { host } });
    assert(noToken.status === 403, `a request without the token got ${noToken.status}`);
    const wrongToken = await request(port, { headers: { host, 'x-atlas-token': 'f'.repeat(32) } });
    assert(wrongToken.status === 403, `a request with a wrong token got ${wrongToken.status}`);
    const writeNoToken = await request(port, { method: 'PUT', headers: { host }, body: { overall: 'planted', annotations: [] } });
    assert(writeNoToken.status === 403, `a write without the token got ${writeNoToken.status}`);
    const finishNoToken = await request(port, { method: 'POST', target: '/api/finish', headers: { host } });
    assert(finishNoToken.status === 403, `a finish without the token got ${finishNoToken.status}`);
    const waitNoToken = await request(port, { target: '/api/wait', headers: { host } });
    assert(waitNoToken.status === 403, `a wait without the token got ${waitNoToken.status}`);
    const replyNoToken = await request(port, { method: 'POST', target: '/api/reply', headers: { host }, body: { round: 1, overall: 'planted' } });
    assert(replyNoToken.status === 403, `a reply without the token got ${replyNoToken.status}`);
    const changesNoToken = await request(port, { target: '/api/changes?after=0', headers: { host } });
    assert(changesNoToken.status === 403, `a change wait without the token got ${changesNoToken.status}`);
    assert(!(await isSettled(ended)), 'a finish without the token ended the run');

    const ok = await request(port, { headers: { host, ...token } });
    assert(ok.status === 200, `a request with the token got ${ok.status}`);
    assertEqual(ok.json.files, ['a.txt'], 'listed files');
    assert(ok.json.changes === 0, `a fresh run reports ${ok.json.changes} changes`);
    assert(ok.json.session.overall === '', 'a write without the token reached the session');
    assertEqual(ok.json.session.overallReplies, [], 'overall replies after a reply without the token');
    const sameOrigin = await request(port, { headers: { host, origin: `http://${host}`, ...token } });
    assert(sameOrigin.status === 200, `a same-origin request got ${sameOrigin.status}`);
    const file = await request(port, { target: '/api/file?path=a.txt', headers: { host, ...token } });
    assertEqual(file.json, { path: 'a.txt', text: 'a\n' }, 'a listed file');
    const unlisted = await request(port, { target: '/api/file?path=..%2Fa.txt', headers: { host, ...token } });
    assert(unlisted.status === 404, `an unlisted path got ${unlisted.status}`);
    const page = await request(port, { target: '/', headers: { host } });
    assert(page.status === 200 && page.text.includes('<html'), `the viewer page without a token got ${page.status}`);
  })],
  ['cancel: no notes and a blank overall comment deletes the notes file', async () => {
    await withServer(async ({ port, host, root, out, save, finished }) => {
      save();
      assert(JSON.parse(fs.readFileSync(out, 'utf8')).status === 'draft', 'the first save is not a draft');
      const reply = await request(port, { method: 'POST', target: '/api/cancel', headers: { host, 'x-atlas-token': TOKEN }, body: { overall: '  ', annotations: [] } });
      assert(reply.status === 200, `cancel got ${reply.status}`);
      assertEqual(reply.json, { ok: true, status: 'cancelled' }, 'cancel reply');
      const doc = await finished();
      assertEqual(doc, { status: 'cancelled', out: null, annotations: 0, rounds: 0, root, scope: [] }, 'result document');
      assertEqual(Object.keys(doc), ['status', 'out', 'annotations', 'rounds', 'root', 'scope'], 'result document keys');
      assert(!fs.existsSync(out), 'an empty cancel left the notes file behind');
    });
    await withServer(async ({ port, host, root, out, save, finished }) => {
      save();
      const note = { id: 'n1', anchor: { kind: 'scope' }, body: 'keep me' };
      const reply = await request(port, { method: 'POST', target: '/api/cancel', headers: { host, 'x-atlas-token': TOKEN }, body: { overall: '', annotations: [note] } });
      assert(reply.status === 200, `cancel with a note got ${reply.status}`);
      assertEqual(await finished(), { status: 'cancelled', out, annotations: 1, rounds: 0, root, scope: [] }, 'result document with a note');
      const kept = JSON.parse(fs.readFileSync(out, 'utf8'));
      assert(kept.status === 'cancelled' && kept.annotations.length === 1, `a cancel with a note saved ${JSON.stringify(kept).slice(0, 200)}`);
    });
    await withServer(async ({ port, host, root, out, finished }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { overall: 'x', annotations: [] } });
      assertEqual(sent.json, { ok: true, round: 1 }, 'a round with only an overall comment');
      const reply = await request(port, { method: 'POST', target: '/api/cancel', headers, body: { overall: ' ', annotations: [] } });
      assert(reply.status === 200, `cancel after a round got ${reply.status}`);
      assertEqual(await finished(), { status: 'cancelled', out, annotations: 0, rounds: 1, root, scope: [] }, 'result document after a round');
      const kept = JSON.parse(fs.readFileSync(out, 'utf8'));
      assert(kept.status === 'cancelled' && kept.round === 1, `a cancel after a round saved ${JSON.stringify(kept).slice(0, 200)}`);
    });
  }],
  ['save: an atomic save replaces the file and leaves no temporary file', () => withTemp((dir) => {
    const out = path.join(dir, 'notes.json');
    const session = createSession({ stored: null, out, root: dir, scope: [], revision: null });
    for (const overall of ['one', 'two', 'three']) {
      session.overall = overall;
      saveSession(session);
    }
    assertEqual(fs.readdirSync(dir), ['notes.json'], 'files after three saves');
    assert(JSON.parse(fs.readFileSync(out, 'utf8')).overall === 'three', 'the notes file does not hold the last save');
    const parent = path.join(dir, 'sub');
    const taken = path.join(parent, 'taken');
    fs.mkdirSync(taken, { recursive: true });
    const blocked = createSession({ stored: null, out: taken, root: dir, scope: [], revision: null });
    let threw = false;
    try {
      saveSession(blocked);
    } catch {
      threw = true;
    }
    assert(threw, 'a save over a directory did not throw');
    assertEqual(fs.readdirSync(parent), ['taken'], 'files beside a failed save');
    blocked.annotations = [{ id: 'n1', anchor: { kind: 'scope' }, intent: 'change', body: 'b', createdAt: 'c' }];
    blocked.overall = 'o';
    const before = JSON.stringify({ round: blocked.round, rounds: blocked.rounds, annotations: blocked.annotations });
    let sendThrew = false;
    try {
      sendRound(blocked, sendAllowed());
    } catch {
      sendThrew = true;
    }
    assert(sendThrew, 'a send whose save fails did not throw');
    assertEqual(JSON.stringify({ round: blocked.round, rounds: blocked.rounds, annotations: blocked.annotations }), before, 'the session after a send whose save failed');
  })],
  ['rounds: a sent note is locked', () => {
    const note = (id, body, extra = {}) => ({ id, anchor: { kind: 'scope' }, intent: 'change', body, createdAt: `c-${id}`, ...extra });
    const session = restoreSession(
      { rounds: [{ round: 1, sentAt: 't1', overall: '' }], annotations: [note('s1', 'sent', { round: 1 }), note('u1', 'unsent')] },
      '/notes.json',
    );
    applyEdits(
      session,
      {
        annotations: [
          { id: 'u1', body: 'unsent, revised' },
          { id: 's1', anchor: { kind: 'file', path: 'src/a.js' }, body: 'rewritten' },
          { id: 'n1', anchor: { kind: 'scope' }, body: 'new', createdAt: 'c-n1', round: 1 },
        ],
      },
      ALLOWED,
    );
    assertEqual(
      session.annotations,
      [note('s1', 'sent', { round: 1 }), note('u1', 'unsent, revised'), note('n1', 'new')],
      'notes after a write over a sent note',
    );
    applyEdits(session, { annotations: [] }, ALLOWED);
    assertEqual(session.annotations, [note('s1', 'sent', { round: 1 })], 'notes after a write that leaves the sent note out');
  }],
  ['rounds: a Send withholds candidate notes the overview does not name', () => withTemp((dir) => {
    const note = (id, anchor) => ({ id, anchor, intent: 'change', body: id, createdAt: `c-${id}` });
    const session = createSession({ stored: null, out: path.join(dir, 'notes.json'), root: dir, scope: [], revision: null });
    session.annotations = [
      note('h1', { kind: 'candidate', name: 'merge-io' }),
      note('k1', { kind: 'candidate', name: 'split-parsing' }),
      note('f1', { kind: 'file', path: 'src/a.js' }),
    ];
    assert(sendRound(session, sendAllowed(['split-parsing'])) === 1, 'the Send did not send round 1');
    assertEqual(session.annotations.map((a) => [a.id, a.round]), [['k1', 1], ['f1', 1], ['h1', undefined]], 'notes after a Send withholding one');
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'notes.json'), 'utf8'));
    assertEqual(saved.annotations.map((a) => [a.id, a.round ?? null]), [['k1', 1], ['f1', 1], ['h1', null]], 'saved notes after a Send withholding one');
    assert(sendRound(session, sendAllowed(['split-parsing'])) === null, 'a Send with only a withheld note and the same overall sent a round');
    assert(session.round === 1, `a Send with only a withheld note moved the round count to ${session.round}`);
    const bare = createSession({ stored: null, out: path.join(dir, 'bare.json'), root: dir, scope: [], revision: null });
    bare.annotations = [note('k2', { kind: 'candidate', name: 'split-parsing' }), note('s2', { kind: 'scope' })];
    assert(sendRound(bare, sendAllowed()) === 1, 'a Send without candidate names did not send the scope note');
    assertEqual(bare.annotations.map((a) => [a.id, a.round]), [['s2', 1], ['k2', undefined]], 'notes after a Send without candidate names');
    const taken = path.join(dir, 'taken');
    fs.mkdirSync(taken);
    const failing = createSession({ stored: null, out: taken, root: dir, scope: [], revision: null });
    failing.annotations = [note('h3', { kind: 'candidate', name: 'merge-io' }), note('f3', { kind: 'file', path: 'src/a.js' })];
    let threw = false;
    try {
      sendRound(failing, sendAllowed(['split-parsing']));
    } catch {
      threw = true;
    }
    assert(threw, 'a Send whose save fails did not throw');
    assertEqual(failing.annotations.map((a) => [a.id, a.round]), [['h3', undefined], ['f3', undefined]], 'notes after a Send withholding one whose save failed');
    assert(failing.round === 0 && failing.rounds.length === 0, `a Send whose save failed left round ${failing.round} and ${failing.rounds.length} rounds`);
  })],
  ["rounds: a Send records the diagram's changes, withholds notes on absent boxes and arrows, and the round stays out until a reply", () => withTemp((dir) => {
    const note = (id, anchor) => ({ id, anchor, intent: 'change', body: id, createdAt: `c-${id}` });
    const out = path.join(dir, 'notes.json');
    const session = createSession({ stored: null, out, root: dir, scope: [], revision: null });
    const change = { op: 'remove-box', id: 'gone', label: 'Gone' };
    assert(sendRound(session, sendAllowed(), []) === null, 'a Send with no note, the same overall and no change sent a round');
    assert(sendRound(session, sendAllowed(), null) === null, 'a Send with nothing and no diagram sent a round');
    assert(!roundOut(session), 'a round is out before any Send');
    assert(sendRound(session, sendAllowed(), [change]) === 1, 'a Send with only a change did not send round 1');
    assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).rounds[0].changes, [change], 'the changes the notes file records');
    assert(roundOut(session), 'the round is not out after the Send');
    postReplies(session, { round: 1, overall: 'kept it' });
    assert(!roundOut(session), 'the round is still out after an overall reply');
    session.annotations = [note('s1', { kind: 'scope' })];
    assert(sendRound(session, sendAllowed()) === 2, 'a Send with a note and no diagram did not send round 2');
    assert(!('changes' in session.rounds[1]), `a round without a diagram carries changes: ${JSON.stringify(session.rounds[1])}`);
    postReplies(session, { round: 2, replies: [{ id: 's1', body: 'done' }] });
    assert(!roundOut(session), 'the round is still out after a note reply');
    session.annotations.push(note('b1', { kind: 'box', id: 'gone', label: 'Gone' }), note('a1', { kind: 'arrow', id: 'gone', label: '' }), note('b2', { kind: 'box', id: 'kept', label: 'Kept' }));
    assert(sendRound(session, sendAllowed([], ['kept'], []), []) === 3, 'a Send with a note on a kept box did not send round 3');
    assertEqual(session.annotations.map((a) => [a.id, a.round]), [['s1', 2], ['b2', 3], ['b1', undefined], ['a1', undefined]], 'notes after a Send withholding notes on absent elements');
    assertEqual(session.rounds[2].changes, [], 'the changes of a round with an unchanged diagram');
    assert(sendRound(session, sendAllowed([], ['kept'], []), []) === null, 'a Send with only withheld box and arrow notes sent a round');
    assert(sendRound(session, sendAllowed([], ['kept', 'gone'], ['gone']), []) === 4, 'a Send once the box and arrow returned did not send round 4');
    assertEqual(session.annotations.map((a) => [a.id, a.round]), [['s1', 2], ['b2', 3], ['b1', 4], ['a1', 4]], 'notes after their box and arrow returned');

    const stored = (changes) => ({ rounds: [{ round: 1, sentAt: 't', overall: '', ...(changes === undefined ? {} : { changes }) }], annotations: [] });
    assertEqual(restoreSession(stored([change]), out).rounds, [{ round: 1, sentAt: 't', overall: '', changes: [change] }], 'a resumed round with changes');
    assertEqual(restoreSession(stored(undefined), out).rounds, [{ round: 1, sentAt: 't', overall: '' }], 'a resumed round without changes');
    for (const bad of ['x', [null], [{ op: 1, id: 'a' }], [{ op: 'add-box' }], {}]) {
      throwsRun(() => restoreSession(stored(bad), out), 1, 'rounds entry 0 is malformed');
    }

    const start = { boxes: ['start'] };
    const sentDoc = { boxes: ['sent'] };
    const redrawDoc = { boxes: ['redraw'] };
    const basedOut = path.join(dir, 'based.json');
    const recorded = () => JSON.parse(fs.readFileSync(basedOut, 'utf8')).baseline;
    const based = createSession({ stored: null, out: basedOut, root: dir, scope: [], revision: null, baseline: start });
    assert(sendRound(based, sendAllowed(), [change], sentDoc) === 1, 'a Send with a change and its document did not send round 1');
    assertEqual(recorded(), sentDoc, 'the baseline the notes file records after a Send');
    assertEqual(postReplies(based, { round: 1, overall: 'redrew' }, () => ({ error: 'refused' })), { error: 'refused' }, 'a reply its gate refuses');
    assertEqual([based.baseline, based.overallReplies], [sentDoc, []], 'the baseline and replies after a refused gate');
    assertEqual(postReplies(based, { round: 1, overall: 'redrew' }, () => ({ baseline: redrawDoc })), { replied: 0 }, 'a reply its gate passes with a redraw');
    assertEqual(recorded(), redrawDoc, 'the baseline the notes file records after a reply over a redraw');
    based.annotations = [note('s9', { kind: 'scope' })];
    assert(sendRound(based, sendAllowed(), null) === 2, 'a Send without a diagram did not send round 2');
    assertEqual(recorded(), redrawDoc, 'a Send without changes moved the baseline');
    fs.rmSync(basedOut);
    fs.mkdirSync(basedOut);
    let threw = false;
    try {
      postReplies(based, { round: 2, overall: 'again' }, () => ({ baseline: sentDoc }));
    } catch {
      threw = true;
    }
    assert(threw && isDeepStrictEqual(based.baseline, redrawDoc), 'a reply whose save fails did not throw or left its baseline');
    based.overall = 'more';
    threw = false;
    try {
      sendRound(based, sendAllowed(), [change], sentDoc);
    } catch {
      threw = true;
    }
    assert(threw && isDeepStrictEqual(based.baseline, redrawDoc), 'a Send whose save fails did not throw or left its baseline');
  })],
  ["rounds: a resume restores the recorded baseline of the run's diagram file", async () => {
    const { checkDiagram } = await loadDiagramModel();
    const { restoreBaseline } = await loadDiagramReader();
    const document = checkDiagram(structuredClone(NOTE_DIAGRAM));
    const recorded = structuredClone(NOTE_DIAGRAM);
    recorded.boxes = recorded.boxes.filter((box) => box.id !== 'shared');
    recorded.arrows = recorded.arrows.filter((arrow) => arrow.from !== 'shared' && arrow.to !== 'shared');
    const file = path.resolve('d.diagram.json');
    const out = path.resolve('notes.json');
    assert(restoreBaseline(null, out, file, document) === document, 'a fresh run does not start from the diagram as read');
    assert(restoreBaseline({ diagram: file, baseline: recorded }, out, null, null) === null, 'a run without a diagram has a baseline');
    assertEqual(restoreBaseline({ diagram: file, baseline: recorded }, out, file, document), checkDiagram(structuredClone(recorded)), 'the recorded baseline on a resume');
    assertEqual(restoreBaseline({ diagram: 'd.diagram.json', baseline: recorded }, out, file, document), checkDiagram(structuredClone(recorded)), 'the recorded baseline of a relative diagram path');
    for (const [what, stored] of [
      ['no baseline', { diagram: file }],
      ['a null baseline', { diagram: file, baseline: null }],
      ['another diagram file', { diagram: path.resolve('other.diagram.json'), baseline: recorded }],
      ['no recorded diagram', { baseline: recorded }],
    ]) {
      assert(restoreBaseline(stored, out, file, document) === document, `a resume with ${what} does not start from the diagram as read`);
    }
    for (const bad of ['x', {}, { ...recorded, boxes: [{ id: 'Bad id' }] }]) {
      throwsRun(() => restoreBaseline({ diagram: file, baseline: bad }, out, file, document), 1, `${out}: baseline is malformed`);
    }
  }],
  ["server: an annotate run's diagram is saved, diffed at Send, locked while the round is out and re-read at the reply", async () => {
    const { checkDiagram, serializeDiagram } = await loadDiagramModel();
    const document = checkDiagram(structuredClone(NOTE_DIAGRAM));
    const edited = structuredClone(document);
    edited.boxes = edited.boxes.filter((box) => box.id !== 'shared').map((box) => (box.id === 'cli' ? { ...box, label: 'server' } : box));
    edited.boxes.push({ id: 'new', label: 'New', kind: 'concept', files: [] });
    edited.arrows = edited.arrows.filter((arrow) => arrow.id === 'starts');
    const redraw = structuredClone(edited);
    redraw.boxes.push({ id: 'agent', label: 'Agent box', kind: 'agent', files: [] });
    await withServer(async ({ port, host, out, session, diagramFile }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const call = (method, target, body) => request(port, { method, target, headers, body });
      const served = await call('GET', '/api/diagram');
      assertEqual([served.json.document, served.json.baseline], [document, document], 'the document and baseline served at the start');
      const saved = await call('PUT', '/api/diagram', { document: edited });
      assert(saved.status === 200 && saved.json.ok === true, `a save in an annotate run got ${saved.status} ${saved.text}`);
      assert(fs.readFileSync(diagramFile, 'utf8') === serializeDiagram(checkDiagram(structuredClone(edited))), 'the save did not write the canonical text');
      const onNew = { id: 'n1', anchor: { kind: 'box', id: 'new' }, body: 'look' };
      const put = await call('PUT', '/api/session', { annotations: [onNew] });
      assert(put.status === 200, `a note on a box the save added got ${put.status} ${put.text}`);
      assertEqual(session.annotations[0].anchor, { kind: 'box', id: 'new', label: 'New' }, 'the anchor of a note on an added box');
      const sent = await call('POST', '/api/submit', { annotations: [onNew] });
      assertEqual(sent.json, { ok: true, round: 1 }, 'the Send after an edit');
      const changes = [
        { op: 'remove-box', id: 'shared', label: 'Shared box' },
        { op: 'add-box', id: 'new', label: 'New', kind: 'concept', group: null },
        { op: 'rename-box', id: 'cli', was: 'cli.mjs', now: 'server' },
        { op: 'remove-arrow', id: 'shared', from: 'cli', to: 'shared', label: 'uses' },
        { op: 'remove-arrow', id: 'quiet', from: 'shared', to: 'skill', label: '' },
      ];
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).rounds[0].changes, changes, 'the changes round 1 records');
      const after = await call('GET', '/api/diagram');
      assertEqual(after.json.baseline, after.json.document, 'the baseline after the Send');
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).baseline, after.json.document, 'the baseline the notes file records after the Send');
      const bytes = fs.readFileSync(diagramFile);
      const locked = await call('PUT', '/api/diagram', { document });
      assertEqual([locked.status, locked.json], [409, { error: 'a round is out' }], 'a save while the round is out');
      assert(fs.readFileSync(diagramFile).equals(bytes), 'a save while the round is out wrote the file');
      const again = await call('POST', '/api/submit', { annotations: [] });
      assertEqual([again.status, again.json], [409, { error: 'nothing to send' }], 'a second Send with nothing new');

      fs.writeFileSync(diagramFile, '{');
      const invalid = await call('POST', '/api/reply', { round: 1, overall: 'redrew' });
      assert(invalid.status === 400 && invalid.json.error.startsWith(`diagram ${diagramFile}: not valid JSON`), `a reply over an invalid redraw got ${invalid.status} ${invalid.text}`);
      assertEqual(session.overallReplies, [], 'the overall replies after a refused redraw');
      assert(fs.readFileSync(diagramFile, 'utf8') === '{', 'a refused redraw changed the file');
      assert((await call('PUT', '/api/diagram', { document })).status === 409, 'the round is not out after a refused redraw');
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).baseline, after.json.document, 'the baseline the notes file records after a refused redraw');
      const badEntry = await call('POST', '/api/reply', { round: 1, replies: [{ id: 'nope', body: 'x' }] });
      assertEqual([badEntry.status, badEntry.json], [400, { error: 'entry 0: no note nope' }], 'a reply with a bad entry over an invalid redraw');

      fs.writeFileSync(diagramFile, JSON.stringify(redraw));
      const valid = await call('POST', '/api/reply', { round: 1, overall: 'redrew it' });
      assertEqual(valid.json, { ok: true, replied: 0 }, 'a reply over a valid redraw');
      const redrawn = await call('GET', '/api/diagram');
      const checked = checkDiagram(structuredClone(redraw));
      assertEqual([redrawn.json.document, redrawn.json.baseline], [checked, checked], 'the document and baseline after the redraw');
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).baseline, checked, 'the baseline the notes file records after the redraw');
      fs.writeFileSync(diagramFile, '{');
      const later = await call('POST', '/api/reply', { round: 1, overall: 'redrew again' });
      assertEqual(later.json, { ok: true, replied: 0 }, 'a later reply to the closed round over a rewritten file');
      assertEqual((await call('GET', '/api/diagram')).json.document, checked, 'a later reply to the closed round adopted the rewrite');
      const stale = await call('PUT', '/api/diagram', { document: checked });
      assertEqual([stale.status, stale.json], [409, { error: 'the diagram file changed on disk' }], 'a save after a rewrite no reply adopted');
      fs.writeFileSync(diagramFile, JSON.stringify(redraw));
      const onAgent = { id: 'n2', anchor: { kind: 'box', id: 'agent' }, body: 'why' };
      assert((await call('PUT', '/api/session', { annotations: [onAgent] })).status === 200, 'a note on a box the redraw added was refused');
      const next = await call('PUT', '/api/diagram', { document: checked });
      assert(next.status === 200, `the first save after a redraw got ${next.status} ${next.text}`);

      const second = await call('POST', '/api/submit', { annotations: [onAgent] });
      assertEqual(second.json, { ok: true, round: 2 }, 'the Send of round 2');
      fs.writeFileSync(diagramFile, '{');
      const late = await call('POST', '/api/reply', { round: 1, overall: 'late' });
      assertEqual(late.json, { ok: true, replied: 0 }, 'a reply to an earlier round while a later one is out');
      assert((await call('PUT', '/api/diagram', { document: checked })).status === 409, 'a reply to an earlier round lifted the lock');
    }, { diagram: document, save: true });
  }],
  ['server: a note on a deleted box is withheld at the Send and sent once the box returns', async () => {
    const { checkDiagram } = await loadDiagramModel();
    const { removeBox } = await loadDiagramEdit();
    const document = checkDiagram(structuredClone(NOTE_DIAGRAM));
    await withServer(async ({ port, host, out, session }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const call = (method, target, body) => request(port, { method, target, headers, body });
      const onCli = { id: 'b1', anchor: { kind: 'box', id: 'cli' }, body: 'split it' };
      const dropped = { id: 'b2', anchor: { kind: 'box', id: 'cli' }, body: 'or drop it' };
      assert((await call('PUT', '/api/session', { annotations: [onCli, dropped] })).status === 200, 'a note on a box was refused');
      assert((await call('PUT', '/api/diagram', { document: removeBox(document, 'cli') })).status === 200, 'the save deleting the box was refused');
      assertEqual((await call('POST', '/api/submit', { annotations: [onCli, dropped] })).json, { ok: true, round: 1 }, 'the Send after deleting the box');
      const withheld = JSON.parse(fs.readFileSync(out, 'utf8'));
      assertEqual(withheld.annotations.map((a) => [a.id, a.round ?? null]), [['b1', null], ['b2', null]], 'the notes on the deleted box after the Send');
      assert((await call('PUT', '/api/session', { annotations: [onCli] })).status === 200, 'a write deleting a withheld box note was refused');
      const first = JSON.parse(fs.readFileSync(out, 'utf8'));
      assertEqual(first.annotations.map((a) => [a.id, a.round ?? null]), [['b1', null]], 'the note on the deleted box after deleting the other');
      assertEqual(
        first.rounds[0].changes,
        [
          { op: 'remove-box', id: 'cli', label: 'cli.mjs' },
          { op: 'remove-arrow', id: 'starts', from: 'skill', to: 'cli', label: 'starts' },
          { op: 'remove-arrow', id: 'shared', from: 'cli', to: 'shared', label: 'uses' },
        ],
        'the changes of the Send deleting the box',
      );
      assertEqual((await call('POST', '/api/reply', { round: 1, overall: 'noted' })).json, { ok: true, replied: 0 }, 'the reply closing round 1');
      assert((await call('PUT', '/api/diagram', { document })).status === 200, 'the save restoring the box was refused');
      assertEqual((await call('POST', '/api/submit', { annotations: [onCli] })).json, { ok: true, round: 2 }, 'the Send after restoring the box');
      assertEqual(session.annotations.map((a) => [a.id, a.round]), [['b1', 2]], 'the note once its box returned');
      assertEqual(
        session.rounds[1].changes,
        [
          { op: 'add-box', id: 'cli', label: 'cli.mjs', kind: 'process', group: null },
          { op: 'add-arrow', id: 'starts', from: 'skill', to: 'cli', label: 'starts' },
          { op: 'add-arrow', id: 'shared', from: 'cli', to: 'shared', label: 'uses' },
        ],
        'the changes of the Send restoring the box',
      );
    }, { diagram: document, save: true });
  }],
  ['rounds: a submit keeps the server alive and sends the next round', () => withServer(async ({ port, host, out, ended }) => {
    const headers = { host, 'x-atlas-token': TOKEN };
    const submit = (body) => request(port, { method: 'POST', target: '/api/submit', headers, body });
    const one = { id: 'n1', anchor: { kind: 'scope' }, body: 'one' };
    const two = { id: 'n2', anchor: { kind: 'scope' }, body: 'two' };
    const first = await submit({ overall: 'first pass', annotations: [one] });
    assert(first.status === 200, `the first submit got ${first.status}`);
    assertEqual(first.json, { ok: true, round: 1 }, 'first submit reply');
    const afterFirst = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert(afterFirst.status === 'draft' && afterFirst.round === 1, `the file after a submit is ${afterFirst.status} at round ${afterFirst.round}`);
    assert(afterFirst.rounds.length === 1, `${afterFirst.rounds.length} rounds recorded after one submit`);
    const [entry] = afterFirst.rounds;
    assert(entry.round === 1 && typeof entry.sentAt === 'string' && entry.overall === 'first pass', `round entry ${JSON.stringify(entry)}`);
    assert(afterFirst.annotations[0].round === 1, 'the sent note carries no round');
    const alive = await request(port, { headers });
    assert(alive.status === 200, `the session after a submit got ${alive.status}`);
    assert(!(await isSettled(ended)), 'a submit ended the run');

    const second = await submit({ overall: 'first pass', annotations: [one, two] });
    assertEqual(second.json, { ok: true, round: 2 }, 'second submit reply');
    const afterSecond = JSON.parse(fs.readFileSync(out, 'utf8'));
    assertEqual(afterSecond.annotations.map((a) => [a.id, a.round]), [['n1', 1], ['n2', 2]], 'note rounds after two submits');

    const third = await submit({ overall: 'first pass ', annotations: [one, two] });
    assert(third.status === 409, `a submit with nothing new got ${third.status}`);
    assertEqual(third.json, { error: 'nothing to send' }, 'nothing-to-send reply');
    const afterThird = JSON.parse(fs.readFileSync(out, 'utf8'));
    assert(afterThird.round === 2 && afterThird.overall === 'first pass ', `a refused submit left round ${afterThird.round}, overall ${JSON.stringify(afterThird.overall)}`);

    const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
    assert(finish.status === 200, `finish got ${finish.status}`);
    await within(ended, 'the end of the run');
  })],
  ['finish: ends the run with the result document', () => withServer(async ({ port, host, root, out, finished }) => {
    const headers = { host, 'x-atlas-token': TOKEN };
    const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [{ id: 'n1', anchor: { kind: 'scope' }, body: 'one' }] } });
    assertEqual(sent.json, { ok: true, round: 1 }, 'submit reply');
    const reply = await request(port, { method: 'POST', target: '/api/finish', headers });
    assert(reply.status === 200, `finish got ${reply.status}`);
    assertEqual(reply.json, { ok: true, status: 'finished' }, 'finish reply');
    const doc = await finished();
    assertEqual(doc, { status: 'finished', out, annotations: 1, rounds: 1, root, scope: [] }, 'result document');
    assertEqual(Object.keys(doc), ['status', 'out', 'annotations', 'rounds', 'root', 'scope'], 'result document keys');
    const saved = fs.readFileSync(out, 'utf8');
    assert(JSON.parse(saved).status === 'finished', 'the notes file is not finished');
    const late = await request(port, { method: 'PUT', headers, body: { overall: 'late', annotations: [] } });
    assert(late.status === 409, `a write after the end got ${late.status}`);
    assertEqual(late.json, { error: 'the run has ended' }, 'late write reply');
    assert(fs.readFileSync(out, 'utf8') === saved, 'a write after the end changed the notes file');
  })],
  ['finish: an end that cannot save answers 500 and fails the run', () => withServer(async ({ port, host, out, save, ended }) => {
    save();
    fs.rmSync(out);
    fs.mkdirSync(out);
    const reply = await request(port, { method: 'POST', target: '/api/finish', headers: { host, 'x-atlas-token': TOKEN } });
    assert(reply.status === 500 && typeof reply.json?.error === 'string', `a finish whose save failed got ${reply.status} ${reply.text}`);
    let failed = false;
    try {
      await within(ended, 'the end of the run');
    } catch {
      failed = true;
    }
    assert(failed, 'the run ended although its notes file could not be saved');
  })],
  ['wait: returns on submit and on finish', async () => {
    await withServer(async ({ port, host, url, out, waiting, finished }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const badAfter = await request(port, { target: '/api/wait?after=x', headers });
      assert(badAfter.status === 400, `a wait with a bad after got ${badAfter.status}`);
      assertEqual(badAfter.json, { error: 'bad after: x' }, 'bad after reply');

      const first = waitForRound({ url });
      assert(!(await isSettled(first, 200)), 'a wait returned before any round was sent');
      await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [{ id: 'n1', anchor: { kind: 'scope' }, body: 'one' }] } });
      assertEqual(await within(first, 'the wait on a submit'), { status: 'sent', round: 1, out }, 'wait document on a submit');
      assertEqual(await within(waitForRound({ url, after: 0 }), 'a wait after a sent round'), { status: 'sent', round: 1, out }, 'wait document for a round already sent');

      const held = waitForRound({ url, after: 1 });
      const ahead = waitForRound({ url, after: 2 });
      await until(() => waiting() === 2, 'two held waits');
      await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [{ id: 'n2', anchor: { kind: 'scope' }, body: 'two' }] } });
      assertEqual(await within(held, 'the wait on the second submit'), { status: 'sent', round: 2, out }, 'wait document on the second submit');
      assert(!(await isSettled(ahead, 200)), 'a wait after round 2 returned on round 2');
      await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual(await within(ahead, 'the wait on finish'), { status: 'finished', round: 2, out }, 'wait document on finish');
      await finished();
    });
    // The `wait` verb end to end: a child is let go only once the server holds its request.
    await withServer(async ({ port, host, url, out, waiting, finished }) => {
      const headers = { host, 'x-atlas-token': TOKEN };
      const onSend = spawnCli(['wait', url]);
      try {
        await until(() => waiting() === 1, 'the wait child held on the server');
        await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [{ id: 'n1', anchor: { kind: 'scope' }, body: 'one' }] } });
        const sentExit = await onSend.exited();
        assert(sentExit.code === 0, `the wait child exited ${sentExit.code ?? sentExit.signal} on a submit: ${sentExit.stdout}`);
        assertEqual(JSON.parse(sentExit.stdout), { status: 'sent', round: 1, out }, 'wait child document on a submit');
      } finally {
        onSend.child.kill('SIGKILL');
      }
      const onFinish = spawnCli(['wait', url, '--after', '1']);
      try {
        await until(() => waiting() === 1, 'the second wait child held on the server');
        await request(port, { method: 'POST', target: '/api/finish', headers });
        const finishExit = await onFinish.exited();
        assert(finishExit.code === 0, `the wait child exited ${finishExit.code ?? finishExit.signal} on finish: ${finishExit.stdout}`);
        assertEqual(JSON.parse(finishExit.stdout), { status: 'finished', round: 1, out }, 'wait child document on finish');
      } finally {
        onFinish.child.kill('SIGKILL');
      }
      await finished();
    });
    const closedPort = await new Promise((resolve) => {
      const probe = http.createServer();
      probe.listen(0, '127.0.0.1', () => {
        const { port } = probe.address();
        probe.close(() => resolve(port));
      });
    });
    await rejectsRun(waitForRound({ url: `http://127.0.0.1:${closedPort}/#${TOKEN}` }), 1, 'unreachable', 'a wait on a closed port');
    const valid = `http://127.0.0.1:1/#${TOKEN}`;
    assertErrorDoc(runCli(['wait', `http://localhost:1/#${TOKEN}`]), 2, 'bad run URL', 'wait on a non-loopback URL');
    assertErrorDoc(runCli(['wait']), 2, 'usage: cli.mjs wait', 'wait with no URL');
    assertErrorDoc(runCli(['wait', valid, 'extra']), 2, 'usage: cli.mjs wait', 'wait with an extra argument');
    assertErrorDoc(runCli(['wait', valid, '--after', 'x']), 2, 'bad --after x', 'wait with a bad --after');
  }],
  ['resume: rounds and note rounds restore; a file without them is round 0', () => withTemp((dir) => {
    const out = path.join(dir, 'notes.json');
    const note = (id, round) => ({ id, anchor: { kind: 'scope' }, intent: 'change', body: id, createdAt: `c-${id}`, ...(round === undefined ? {} : { round }) });
    const rounds = [{ round: 1, sentAt: 't1', overall: 'a' }, { round: 2, sentAt: 't2', overall: 'b' }];
    const resumed = createSession({ stored: { status: 'finished', round: 7, rounds, annotations: [note('a', 1), note('b', 2), note('c')] }, out, root: dir, scope: [], revision: null });
    assert(resumed.round === 2 && resumed.status === 'draft', `a resumed run starts at round ${resumed.round} as ${resumed.status}`);
    assertEqual(resumed.rounds, rounds, 'resumed rounds');
    assertEqual(resumed.annotations, [note('a', 1), note('b', 2), note('c')], 'resumed notes');

    const earlier = createSession({ stored: { status: 'submitted', overall: 'o', annotations: [note('x')] }, out, root: dir, scope: [], revision: null });
    assert(earlier.round === 0, `a file without rounds resumes at round ${earlier.round}`);
    assertEqual(earlier.rounds, [], 'rounds of a file without them');
    assertEqual(earlier.annotations, [note('x')], 'notes of a file without rounds');

    throwsRun(() => restoreSession({ rounds: [{ round: 2, sentAt: 't', overall: '' }], annotations: [] }, out), 1, 'rounds entry 0 is malformed');
    throwsRun(() => restoreSession({ rounds: [{ round: 1, overall: '' }], annotations: [] }, out), 1, 'rounds entry 0 is malformed');
    throwsRun(() => restoreSession({ rounds: [{ round: 1, sentAt: 't' }], annotations: [] }, out), 1, 'rounds entry 0 is malformed');
    throwsRun(() => restoreSession({ rounds: {}, annotations: [] }, out), 1, 'rounds is not a list');
    for (const bad of [3, 0, 1.5, '1']) {
      throwsRun(() => restoreSession({ rounds, annotations: [note('z', bad)] }, out), 1, '1 of 1 notes are malformed (indices 0)');
    }
  })],
  ['replies: a reply survives a viewer write and a resume', () => withTemp((dir) => {
    const out = path.join(dir, 'notes.json');
    const note = (id, extra = {}) => ({ id, anchor: { kind: 'scope' }, intent: 'change', body: id, createdAt: `c-${id}`, ...extra });
    const reply = (body, round) => ({ body, round, createdAt: `r-${body}` });
    const rounds = [{ round: 1, sentAt: 't1', overall: '' }, { round: 2, sentAt: 't2', overall: '' }];
    const replied = note('s1', { round: 1, replies: [reply('done', 1), reply('again', 2)] });
    const session = createSession({
      stored: {
        overallReplies: [reply('summary', 1)],
        rounds,
        annotations: [note('s1', { round: 1, replies: [{ ...reply('done', 1), extra: true }, reply('again', 2)] }), note('s2', { round: 2, replies: [] }), note('u1')],
      },
      out,
      root: dir,
      scope: [],
      revision: null,
    });
    assertEqual(session.overallReplies, [reply('summary', 1)], 'resumed overall replies');
    assertEqual(session.annotations, [replied, note('s2', { round: 2 }), note('u1')], 'resumed notes with replies');
    assertEqual(Object.keys(session.annotations[0]), ['id', 'anchor', 'intent', 'body', 'createdAt', 'round', 'replies'], 'resumed note keys');
    assertEqual(Object.keys(session).slice(0, 7), ['version', 'createdAt', 'overall', 'overallReplies', 'round', 'rounds', 'annotations'], 'resumed session keys');

    applyEdits(
      session,
      {
        annotations: [
          { id: 's1', body: 'rewritten', replies: [] },
          { id: 'u1', body: 'u1, revised', replies: [reply('forged', 1)] },
          { id: 'n1', anchor: { kind: 'scope' }, body: 'new', createdAt: 'c-n1', round: 1, replies: [reply('forged', 1)] },
        ],
      },
      ALLOWED,
    );
    assertEqual(
      session.annotations,
      [replied, note('s2', { round: 2 }), note('u1', { body: 'u1, revised' }), note('n1', { body: 'new' })],
      'notes after a viewer write carrying replies',
    );
    saveSession(session);
    const again = restoreSession(readStored(out), out);
    assertEqual(again.overallReplies, [reply('summary', 1)], 'overall replies after a save and a resume');
    assertEqual(again.annotations, [replied, note('s2', { round: 2 }), note('u1', { body: 'u1, revised' }), note('n1', { body: 'new' })], 'notes after a save and a resume');

    const earlier = restoreSession({ rounds, annotations: [note('a', { round: 1 })] }, out);
    assertEqual(earlier.overallReplies, [], 'overall replies of a file without them');
    assertEqual(earlier.annotations, [note('a', { round: 1 })], 'notes of a file without replies');

    const malformed = '1 of 1 notes are malformed (indices 0)';
    for (const bad of [
      note('z', { replies: [reply('x', 1)] }),
      note('z', { round: 2, replies: [reply('x', 1)] }),
      note('z', { round: 1, replies: [reply('x', 3)] }),
      note('z', { round: 1, replies: [{ body: 5, round: 1, createdAt: 'c' }] }),
      note('z', { round: 1, replies: [{ body: 'x', round: 1 }] }),
      note('z', { round: 1, replies: {} }),
    ]) {
      throwsRun(() => restoreSession({ rounds, annotations: [bad] }, out), 1, malformed);
    }
    throwsRun(() => restoreSession({ rounds, overallReplies: {}, annotations: [] }, out), 1, 'overallReplies is not a list');
    throwsRun(() => restoreSession({ rounds, overallReplies: [reply('x', 0)], annotations: [] }, out), 1, 'overallReplies entry 0 is malformed');
    throwsRun(() => restoreSession({ rounds, overallReplies: [reply('x', 1), reply('y', 3)], annotations: [] }, out), 1, 'overallReplies entry 1 is malformed');

    const taken = path.join(dir, 'taken');
    fs.mkdirSync(taken);
    const blocked = createSession({ stored: { rounds: [rounds[0]], annotations: [note('s1', { round: 1 })] }, out: taken, root: dir, scope: [], revision: null });
    const before = JSON.stringify({ overallReplies: blocked.overallReplies, annotations: blocked.annotations });
    let threw = false;
    try {
      postReplies(blocked, { round: 1, replies: [{ id: 's1', body: 'x' }], overall: 'y' });
    } catch {
      threw = true;
    }
    assert(threw, 'a reply post whose save fails did not throw');
    assertEqual(JSON.stringify({ overallReplies: blocked.overallReplies, annotations: blocked.annotations }), before, 'the session after a reply post whose save failed');
  })],
  ['reply: the reply route appends to sent notes only', () => withServer(async ({ port, host, out, finished }) => {
    const headers = { host, 'x-atlas-token': TOKEN };
    const post = (body) => request(port, { method: 'POST', target: '/api/reply', headers, body });
    const stored = () => JSON.parse(fs.readFileSync(out, 'utf8'));
    const shape = (replies) => replies?.map(({ body, round }) => ({ body, round }));
    const n1 = { id: 'n1', anchor: { kind: 'scope' }, body: 'one' };
    const n2 = { id: 'n2', anchor: { kind: 'scope' }, body: 'two' };
    const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [n1] } });
    assertEqual(sent.json, { ok: true, round: 1 }, 'submit reply');
    const put = await request(port, { method: 'PUT', headers, body: { annotations: [n1, n2] } });
    assert(put.status === 200, `a write of an unsent note got ${put.status}`);

    const ok = await post({ round: 1, replies: [{ id: 'n1', body: 'done' }], overall: 'summary' });
    assert(ok.status === 200, `a reply got ${ok.status} ${ok.text}`);
    assertEqual(ok.json, { ok: true, replied: 1 }, 'reply answer');
    const saved = stored();
    const [first, second] = saved.annotations;
    assertEqual(shape(first.replies), [{ body: 'done', round: 1 }], 'n1 replies in the file');
    assertEqual(Object.keys(first.replies[0]), ['body', 'round', 'createdAt'], 'reply keys');
    assert(typeof first.replies[0].createdAt === 'string' && first.replies[0].createdAt !== '', 'a reply carries no createdAt');
    assertEqual(shape(saved.overallReplies), [{ body: 'summary', round: 1 }], 'overall replies in the file');
    assert(second.id === 'n2' && second.replies === undefined, 'the unsent note gained a reply');

    await request(port, { method: 'PUT', headers, body: { annotations: [{ ...n1, body: 'rewritten', replies: [] }, n2] } });
    assertEqual(stored().annotations[0], first, 'n1 after a viewer write echoing it');

    const before = fs.readFileSync(out, 'utf8');
    for (const [body, error] of [
      [{ round: 1, replies: [{ id: 'n2', body: 'x' }] }, 'entry 0: note n2 is not sent'],
      [{ round: 1, replies: [{ id: 'n1', body: 'x' }, { id: 'nope', body: 'y' }] }, 'entry 1: no note nope'],
      [{ round: 0, replies: [{ id: 'n1', body: 'x' }] }, 'bad round: 0'],
      [{ round: 2, replies: [{ id: 'n1', body: 'x' }] }, 'bad round: 2'],
      [{ replies: [{ id: 'n1', body: 'x' }] }, 'bad round: none'],
      [{ round: 1, replies: [{ id: 'n1', body: '  ' }] }, 'entry 0: body is blank or not a string'],
      [{ round: 1, replies: [{ body: 'x' }, 'n1'] }, 'entry 0: id is not a string; entry 1: id is not a string'],
      [{ round: 1 }, 'nothing to reply'],
      [{ round: 1, overall: ' ' }, 'overall reply is blank or not a string'],
      [{ round: 1, replies: {} }, 'replies is not a list'],
      [{ round: 1, replies: null, overall: 'x' }, 'replies is not a list'],
    ]) {
      const refused = await post(body);
      assert(refused.status === 400, `${JSON.stringify(body)} got ${refused.status}`);
      assertEqual(refused.json, { error }, `${JSON.stringify(body)} answer`);
      assert(fs.readFileSync(out, 'utf8') === before, `${JSON.stringify(body)} changed the notes file`);
    }

    const round2 = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [n1, n2] } });
    assertEqual(round2.json, { ok: true, round: 2 }, 'second submit reply');
    const late = await post({ round: 1, replies: [{ id: 'n2', body: 'x' }] });
    assertEqual([late.status, late.json], [400, { error: 'entry 0: note n2 was sent after round 1' }], 'a reply for round 1 to a note sent in round 2');
    const twice = await post({ round: 2, replies: [{ id: 'n2', body: 'a' }, { id: 'n2', body: 'b' }, { id: 'n1', body: 'c' }] });
    assertEqual(twice.json, { ok: true, replied: 3 }, 'a reply naming one id twice');
    const [one, two] = stored().annotations;
    assertEqual(shape(one.replies), [{ body: 'done', round: 1 }, { body: 'c', round: 2 }], 'n1 replies after round 2');
    assertEqual(shape(two.replies), [{ body: 'a', round: 2 }, { body: 'b', round: 2 }], 'n2 replies after round 2');

    await request(port, { method: 'POST', target: '/api/finish', headers });
    await finished();
    const ended = await post({ round: 2, overall: 'too late' });
    assertEqual([ended.status, ended.json], [409, { error: 'the run has ended' }], 'a reply after the end');
    assertEqual(shape(stored().overallReplies), [{ body: 'summary', round: 1 }], 'overall replies after the end');
  })],
  ['listing: a reply re-lists; a deleted listed file answers 404', () => withServer(async ({ port, host, root, session }) => {
    const headers = { host, 'x-atlas-token': TOKEN };
    const listed = async () => (await request(port, { headers })).json.files;
    const put = (annotations) => request(port, { method: 'PUT', headers, body: { annotations } });
    const post = (body) => request(port, { method: 'POST', target: '/api/reply', headers, body });
    const file = (p) => request(port, { target: `/api/file?path=${encodeURIComponent(p)}`, headers });
    const ids = () => session.annotations.map((a) => a.id);
    const scopeNote = { id: 's', anchor: { kind: 'scope' }, body: 'add b.txt' };
    const onA = { id: 'a1', anchor: { kind: 'file', path: 'a.txt' }, body: 'on a' };
    const onB = { id: 'b1', anchor: { kind: 'file', path: 'b.txt' }, body: 'on b' };
    assert(!isRepository(root), `${root} is inside a git repository, so the walk is not what runs`);

    write(root, 'b.txt', 'b\n');
    write(root, 'd/x.txt', 'x\n');
    assertEqual(await listed(), ['a.txt'], 'listing before a reply');
    await put([scopeNote, onA, onB]);
    assertEqual(ids(), ['s', 'a1'], 'notes kept before a reply');
    const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [scopeNote, onA] } });
    assertEqual(sent.json, { ok: true, round: 1 }, 'submit reply');

    const replied = await post({ round: 1, replies: [{ id: 's', body: 'added b.txt' }] });
    assertEqual(replied.json, { ok: true, replied: 1 }, 'reply answer');
    // The notes file sits under the root and the fixture is no repository: the walk finds it,
    // and the listing leaves it out.
    assertEqual(await listed(), ['a.txt', 'b.txt', 'd/x.txt'], 'listing after a reply');
    await put([scopeNote, onA, onB]);
    assertEqual(ids(), ['s', 'a1', 'b1'], 'notes kept after a reply');

    fs.rmSync(path.join(root, 'a.txt'));
    fs.rmSync(path.join(root, 'd'), { recursive: true });
    write(root, 'd', 'now a file\n');
    for (const p of ['a.txt', 'd/x.txt']) {
      const gone = await file(p);
      assertEqual([gone.status, gone.json], [404, { error: `${p} no longer exists` }], `${p} once gone`);
    }
    await post({ round: 1, replies: [{ id: 's', body: 'removed a.txt' }] });
    assertEqual(await listed(), ['b.txt', 'd'], 'listing after the second reply');
    const dropped = await file('a.txt');
    assertEqual([dropped.status, dropped.json], [404, { error: 'a.txt is not in scope' }], 'a.txt once the listing dropped it');
    assertEqual(session.annotations.find((a) => a.id === 'a1')?.anchor, { kind: 'file', path: 'a.txt' }, 'a stored anchor after the re-list');
  })],
  ['changes: a held change wait returns on a reply and on the end', () => withServer(async ({ port, host, watching, finished }) => {
    const headers = { host, 'x-atlas-token': TOKEN };
    const changesAfter = (after) => request(port, { target: after === undefined ? '/api/changes' : `/api/changes?after=${after}`, headers });
    const post = (body) => request(port, { method: 'POST', target: '/api/reply', headers, body });
    assert((await request(port, { headers })).json.changes === 0, 'a fresh run does not report 0 changes');
    for (const [after, shown] of [[undefined, ''], ['x', 'x'], ['-1', '-1']]) {
      const bad = await changesAfter(after);
      assertEqual([bad.status, bad.json], [400, { error: `bad after: ${shown}` }], `a change wait with after ${JSON.stringify(after)}`);
    }
    await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [{ id: 'n1', anchor: { kind: 'scope' }, body: 'one' }] } });

    const held = changesAfter(0);
    await until(() => watching() === 1, 'a held change wait');
    const refused = await post({ round: 1, replies: [{ id: 'nope', body: 'x' }] });
    assert(refused.status === 400, `a refused reply got ${refused.status}`);
    assert(!(await isSettled(held)) && watching() === 1, 'a refused reply answered a held change wait');
    await post({ round: 1, replies: [{ id: 'n1', body: 'done' }] });
    assertEqual((await within(held, 'the change wait on a reply')).json, { status: 'changed', changes: 1 }, 'change document on a reply');
    assertEqual((await changesAfter(0)).json, { status: 'changed', changes: 1 }, 'a change wait below the count');
    assert((await request(port, { headers })).json.changes === 1, 'the session does not report 1 change');

    const ahead = changesAfter(1);
    await until(() => watching() === 1, 'a change wait at the count');
    assert(!(await isSettled(ahead)), 'a change wait at the count returned');
    await request(port, { method: 'POST', target: '/api/finish', headers });
    assertEqual((await within(ahead, 'the change wait on finish')).json, { status: 'finished', changes: 1 }, 'change document on finish');
    assertEqual((await changesAfter(5)).json, { status: 'finished', changes: 1 }, 'a change wait after the end');
    await finished();
  })],
  ['imports: sites scanned from every import form, in order, with their lines', () => {
    const text = [
      "import a from './a';",
      'import {',
      '  b,',
      '  c,',
      '} from "./bc";',
      "export { d } from './d';",
      "export * from './e';",
      "import type { T } from './types';",
      "import './side-effect';",
      "const f = await import('./lazy');",
      'const g = require("./g");',
      "x.import('./not-this');",
      "const s = 'from nowhere';",
      'import {',
      '  h,',
      "  // don't",
      '  /* i */ i,',
      "} from './hi';",
      "// import './line-comment';",
      "/* import './block-comment'; */",
      "const u = 'http://host/*'; import './after-url';",
      'const t = `// not a comment`; import "./after-template";',
    ].join('\r\n');
    assertEqual(scanImports(text), [
      { line: 1, specifier: './a' },
      { line: 2, specifier: './bc' },
      { line: 6, specifier: './d' },
      { line: 7, specifier: './e' },
      { line: 8, specifier: './types' },
      { line: 9, specifier: './side-effect' },
      { line: 10, specifier: './lazy' },
      { line: 11, specifier: './g' },
      { line: 14, specifier: './hi' },
      { line: 21, specifier: './after-url' },
      { line: 22, specifier: './after-template' },
    ], 'scanned sites');
    assertEqual(scanImports("/* one\n two\n three */\nimport './after-block';"), [{ line: 4, specifier: './after-block' }], 'a multi-line block comment keeps its lines');
    assertEqual(scanImports("/*\r\n\r\n*/\r\nimport './crlf';"), [{ line: 4, specifier: './crlf' }], 'a CRLF block comment keeps its lines');
    assertEqual(scanImports("export {\n  a,\n}\nfrom './split';"), [{ line: 1, specifier: './split' }], 'the keyword line wins over the specifier line');
    assertEqual(scanImports("const a = `import 'x'`;\nconst b = `require('y')`;\nconst c = `${await import('./z')}`;"), [], 'nothing inside a template string');
    assertEqual(scanImports("const t = `a\nb\nc`;\nimport './after-template';\nconst u = `d\ne`; import './same-line';"), [
      { line: 4, specifier: './after-template' },
      { line: 6, specifier: './same-line' },
    ], 'a template spanning lines keeps its lines');
    assertEqual(scanImports("import './first'; import './second';\nconst q = '`';\nimport './after-quote';"), [
      { line: 1, specifier: './first' },
      { line: 1, specifier: './second' },
      { line: 3, specifier: './after-quote' },
    ], 'a match at the start, two sites on one line, a backtick inside a quoted string');
    assertEqual(scanImports("import './a';\n/* never closed\nimport './b';"), [{ line: 1, specifier: './a' }], 'an unclosed block comment runs to the end');
    assertEqual(scanImports("import './a';\n`never closed\nimport './b';"), [{ line: 1, specifier: './a' }], 'an unclosed template runs to the end');
    assertEqual(scanImports("const s = `${flag ? `import a from './a'` : ''}`;\nconst o = `${{ k: `import './b'` }.k}`; import './after-nested';"), [
      { line: 2, specifier: './after-nested' },
    ], 'nothing inside a template nested in a substitution, braces included');
    assertEqual(scanImports("const fence = /^```/;\nexport async function load() {\n  return import('./renderer');\n}\nconst c = require('./config');\nconst msg = `done`;"), [
      { line: 3, specifier: './renderer' },
      { line: 5, specifier: './config' },
    ], 'a backtick inside a regular expression opens no template');
    assertEqual(scanImports("function f(s) { return /`/.test(s); }\nconst r = /[/`]/;\nimport './after-regex';"), [
      { line: 3, specifier: './after-regex' },
    ], 'a regular expression after return and one with a slash in a class');
    assertEqual(scanImports("const r = a / 2; const t = `x/y`; import './after-division';"), [
      { line: 1, specifier: './after-division' },
    ], 'a division is not read as a regular expression');
  }],
  ['imports: relative, extension, index and .js to .ts resolution against the listing', () => withTemp((root) => {
    const resolver = createResolver(root, ['src/a.ts', 'src/b.ts', 'src/dir/index.tsx', 'src/js.ts', 'src/raw.css', 'lib.mjs']);
    const text = ["./b", "./dir", "./js.js", "./raw.css?raw", "./a", "../lib.mjs", "../../up", "./b.ts", "./missing", "pkg/sub", "node:fs", "#internal"]
      .map((spec) => `import '${spec}';`).join('\n');
    assertEqual(resolver.resolveImports('src/a.ts', text), {
      imports: ['src/b.ts', 'src/dir/index.tsx', 'src/js.ts', 'src/raw.css', 'lib.mjs'],
      outside: ['../../up', './missing', 'pkg/sub', 'node:fs', '#internal'],
    }, 'resolved imports');
    assertEqual(resolver.warnings, [], 'warnings without a tsconfig');
  })],
  ['imports: tsconfig paths with and without baseUrl, extends, comments and trailing commas', () => withTemp((root) => {
    assertEqual(parseJsonc('{"a": "x//y /* z */", /* c */ "b": [1, 2,], // end\n "c": "q\\"//", "d": ",}",}'), { a: 'x//y /* z */', b: [1, 2], c: 'q"//', d: ',}' }, 'parsed JSONC');
    write(root, 'tsconfig.json', '{\n  // root\n  "compilerOptions": {\n    /* aliases */\n    "paths": {\n      "@/*": ["./src/*"],\n      "@/lib/*": ["./missing/*", "./fallback/*"],\n      "exact": ["./src/exact.ts"],\n    },\n  },\n}\n');
    write(root, 'web/tsconfig.json', '{"extends": "../tsconfig", "compilerOptions": {"baseUrl": "."}}');
    write(root, 'cycle/tsconfig.json', '{"extends": "./tsconfig.json", "compilerOptions": {"paths": {"~/*": ["./*"]}}}');
    write(root, 'broken/tsconfig.json', '{ nope');
    write(root, 'escape/tsconfig.json', '{"extends": "../../elsewhere.json"}');
    const resolver = createResolver(root, ['src/a.ts', 'src/exact.ts', 'src/lib/l.ts', 'fallback/f.ts', 'web/k.ts', 'web/src/w.ts', 'cycle/c.ts', 'cycle/d.ts', 'broken/x.ts', 'escape/e.ts']);
    const imports = (specs) => specs.map((spec) => `import '${spec}';`).join('\n');
    assertEqual(resolver.resolveImports('src/a.ts', imports(['@/exact', '@/lib/f', '@/lib/l', 'exact', 'exact/more'])), {
      imports: ['src/exact.ts', 'fallback/f.ts'],
      outside: ['@/lib/l', 'exact/more'],
    }, 'the root config: longest prefix, targets in order, exact pattern');
    assertEqual(resolver.resolveImports('web/k.ts', imports(['@/w'])), { imports: ['web/src/w.ts'], outside: [] }, 'an inherited paths under the extending config baseUrl');
    assertEqual(resolver.resolveImports('cycle/c.ts', imports(['~/d'])), { imports: ['cycle/d.ts'], outside: [] }, 'a config whose extends is a cycle keeps its own paths');
    assertEqual(resolver.resolveImports('broken/x.ts', imports(['@/exact'])), { imports: ['src/exact.ts'], outside: [] }, 'an unparseable config counts as absent');
    assertEqual(resolver.resolveImports('escape/e.ts', imports(['@/exact'])), { imports: [], outside: ['@/exact'] }, 'a config without paths');
    const expected = [
      'tsconfig cycle/tsconfig.json: extends ./tsconfig.json skipped, it forms a cycle',
      'tsconfig broken/tsconfig.json: ignored, it could not be parsed',
      'tsconfig escape/tsconfig.json: extends ../../elsewhere.json skipped, it resolves outside the root',
    ];
    assert(resolver.warnings.length === expected.length && expected.every((fragment, i) => resolver.warnings[i].startsWith(fragment)), `tsconfig warnings: ${JSON.stringify(resolver.warnings)}`);
  })],
  ['imports: an extends through a symlinked folder out of the root is skipped', () => withTemp((root) => withTemp((outside) => {
    write(outside, 'base.json', '{"compilerOptions": {"paths": {"@/*": ["./*"]}}}');
    fs.symlinkSync(outside, path.join(root, 'cfg'));
    write(root, 'tsconfig.json', '{"extends": "./cfg/base.json"}');
    const resolver = createResolver(root, ['a.ts', 'b.ts']);
    assertEqual(resolver.resolveImports('a.ts', "import '@/b';"), { imports: [], outside: ['@/b'] }, 'no alias read from out of the root');
    assertEqual(resolver.warnings, ['tsconfig tsconfig.json: extends ./cfg/base.json skipped, it resolves outside the root'], 'the skipped extends');
  }))],
  ['imports: the table of file kinds, each entry picking the script text out of a file by itself', () => {
    assertEqual(FILE_KINDS.map((kind) => kind.extensions), [['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.mts', '.cts'], ['.svelte'], ['.astro']], 'the kinds and their extensions');
    const [scriptKind, svelteKind, astroKind] = FILE_KINDS;
    const plain = "const s = `<script>`;\r\n// import './x';\nimport './y';";
    assertEqual(scriptKind.script(plain), plain, 'a script file passes through unchanged');

    const masked = (rows) => [rows.map(([line]) => line).join('\n'), rows.map(([line, kept]) => (kept === true ? line : kept === false ? ' '.repeat(line.length) : kept)).join('\n')];
    const [svelteText, svelteExpected] = masked([
      ['<script context="module" lang="ts">', false],
      ['  export const prerender = true;', true],
      ["  import { load } from './load';", true],
      ['</script>', false],
      ['', true],
      ['<script lang="ts" data-x="a>b">', false],
      ['  export let name', true],
      ["  import Card from './Card.svelte';", true],
      ['</SCRIPT >', false],
      ["<!-- <script>import './commented';</script> -->", false],
      ["<p>It's `x` at http://example.com//path import x from './no'</p>", false],
      ["<scripted>import './not-a-script';</scripted>", false],
      ["<Script>import './inline';</script>", `        import './inline';         `],
      ["<script>import './unclosed';", false],
    ]);
    assertEqual(svelteKind.script(svelteText), svelteExpected, 'the Svelte entry keeps its script elements only');
    assertEqual(svelteKind.script("<script>\r\nimport './a';\r\n</script>\r\n<p>x</p>\r\n"), "        \r\nimport './a';\r\n         \r\n        \r\n", 'the Svelte entry keeps CRLF line ends byte for byte');
    assertEqual(svelteKind.script('<p>no script</p>\n'), '                \n', 'a Svelte file with no script');

    const [astroText, astroExpected] = masked([
      ['', true],
      ['---', false],
      ["import Layout from '../layouts/Layout.astro';", true],
      ['const title = "It\'s";', true],
      ['---', false],
      ['<Layout title={title}>', false],
      ["  <p>Don't import './markup';</p>", false],
      ['  <script>', false],
      ["    import './client';", true],
      ['  </script>', false],
      ['  <script type="module">import \'./inline\';</script>', `${' '.repeat(24)}import './inline';${' '.repeat(9)}`],
      ['</Layout>', false],
    ]);
    assertEqual(astroKind.script(astroText), astroExpected, 'the Astro entry keeps its frontmatter and its script elements');
    assertEqual(astroKind.script("<script>import './a';</script>\n<p>---</p>"), `        import './a';         \n${' '.repeat(10)}`, 'an Astro file with no frontmatter');
    assertEqual(astroKind.script("<p>x</p>\n---\nimport './no';\n---\n"), `${' '.repeat(8)}\n   \n${' '.repeat(14)}\n   \n`, 'a fence that is not the first non-blank line opens no frontmatter');
    assertEqual(astroKind.script("---\nimport './a';\n<script>import './b';</script>"), `   \n${' '.repeat(13)}\n        import './b';         `, 'a frontmatter never closed keeps nothing from it');
  }],
  ['imports: one site per import in script, Svelte and Astro files, and edges to Svelte and Astro files', () => withTemp((root) => {
    const resolver = createResolver(root, ['src/App.svelte', 'src/Button.svelte', 'src/Card.svelte', 'src/client.ts', 'src/layouts/Layout.astro', 'src/load.ts', 'src/main.ts', 'src/pages/index.astro']);
    const svelte = [
      '<script context="module">',
      "  import { load } from './load';",
      '</script>',
      '<script lang="ts">',
      '  export let name',
      "  import Card from './Card.svelte';",
      "  import Again from './Card.svelte';",
      "  import App from './App.svelte';",
      "  import x from 'svelte/store';",
      '</script>',
      "<p>import './no';</p>",
    ].join('\n');
    assertEqual(resolver.resolveSites('src/App.svelte', svelte), {
      edges: [
        { to: 'src/load.ts', line: 2, specifier: './load' },
        { to: 'src/Card.svelte', line: 6, specifier: './Card.svelte' },
        { to: 'src/Card.svelte', line: 7, specifier: './Card.svelte' },
      ],
      outside: [{ line: 9, specifier: 'svelte/store' }],
    }, 'the sites of a Svelte file, on its own lines, a repeat kept and a self-import dropped');
    assertEqual(resolver.resolveImports('src/App.svelte', svelte), { imports: ['src/load.ts', 'src/Card.svelte'], outside: ['svelte/store'] }, 'the de-duplicated fold of the same sites');
    const astro = ['---', "import Layout from '../layouts/Layout.astro';", '---', '<Layout>', '  <script>', "    import '../client';", '  </script>', '</Layout>'].join('\n');
    assertEqual(resolver.resolveSites('src/pages/index.astro', astro), {
      edges: [
        { to: 'src/layouts/Layout.astro', line: 2, specifier: '../layouts/Layout.astro' },
        { to: 'src/client.ts', line: 6, specifier: '../client' },
      ],
      outside: [],
    }, 'the sites of an Astro file');
    assertEqual(resolver.resolveSites('src/main.ts', "import './Button.svelte';\nimport Layout from './layouts/Layout.astro';\n"), {
      edges: [
        { to: 'src/Button.svelte', line: 1, specifier: './Button.svelte' },
        { to: 'src/layouts/Layout.astro', line: 2, specifier: './layouts/Layout.astro' },
      ],
      outside: [],
    }, 'a script file importing a Svelte and an Astro file');
    assertEqual(resolver.resolveSites('src/notes.md', "import './load';"), { edges: [], outside: [] }, 'a file of no kind is not scanned');
  })],
  ['imports: $lib through a tsconfig alias when one matches, else src/lib of the nearest Svelte project', () => withTemp((dir) => {
    const root = path.join(dir, 'app');
    write(dir, 'svelte.config.js', 'export default {};\n');
    write(root, 'svelte.config.js', 'export default {};\n');
    write(root, 'apps/web/svelte.config.mjs', 'export default {};\n');
    write(root, 'aliased/svelte.config.js', 'export default {};\n');
    write(root, 'aliased/tsconfig.json', '{"compilerOptions": {"paths": {"$lib/*": ["./shared/*"]}}}');
    write(root, 'plainconf/svelte.config.ts', 'export default {};\n');
    write(root, 'plainconf/tsconfig.json', '{"compilerOptions": {}}');
    const resolver = createResolver(root, [
      'aliased/a.ts', 'aliased/shared/z.ts', 'aliased/src/lib/none.ts', 'aliased/src/lib/z.ts',
      'apps/web/src/lib/y.ts', 'apps/web/src/routes/r.ts',
      'plainconf/a.ts', 'plainconf/src/lib/w.ts',
      'src/lib/index.ts', 'src/lib/x.ts', 'src/routes/page.svelte',
    ]);
    assertEqual(resolver.resolveImports('src/routes/page.svelte', "<script>import '$lib/x'; import '$lib'; import '$library/x'; import '$lib/x?raw';</script>"), {
      imports: ['src/lib/x.ts', 'src/lib/index.ts'],
      outside: ['$library/x'],
    }, 'no tsconfig: src/lib of the project holding the Svelte config, which the listing leaves out');
    assertEqual(resolver.resolveImports('apps/web/src/routes/r.ts', "import '$lib/y';"), { imports: ['apps/web/src/lib/y.ts'], outside: [] }, 'the nearest Svelte project');
    assertEqual(resolver.resolveImports('aliased/a.ts', "import '$lib/z'; import '$lib/none';"), { imports: ['aliased/shared/z.ts'], outside: ['$lib/none'] }, 'a matching tsconfig alias wins, and finding no listed file stays outside');
    assertEqual(resolver.resolveImports('plainconf/a.ts', "import '$lib/w';"), { imports: ['plainconf/src/lib/w.ts'], outside: [] }, 'a tsconfig without paths matches no pattern');
    assertEqual(resolver.warnings, [], 'warnings');

    const bare = createResolver(path.join(root, 'apps/web/src'), ['lib/y.ts', 'routes/r.ts']);
    assertEqual(bare.resolveImports('routes/r.ts', "import '$lib/y';"), { imports: [], outside: ['$lib/y'] }, 'no Svelte config at or below the root, one above it never consulted');
  })],
  ['measure: line count, indent width and indentation', () => {
    assertEqual(['', 'a', 'a\n', 'a\n\n', 'a\r\nb'].map(countLines), [0, 1, 1, 2, 2], 'line counts');
    assertEqual(detectWidth(['  a\n    b\n    c\n']), 2, 'a width halved while the half starts half as many lines');
    assertEqual(detectWidth(['    a\n    b\n    c\n  d\n']), 4, 'a half on one stray line does not halve');
    assertEqual(detectWidth(['/**\n * doc\n */\nf() {\n    a\n    b\n    c\n  d\n}\n']), 4, 'doc-comment lines below a stray half do not halve');
    assertEqual(detectWidth(['    a\n        b\n']), 4, 'a tie won by the smaller width');
    assertEqual(detectWidth(['a\n\tb\n   \n']), 1, 'no space-indented line');
    assertEqual(indentation('a\n\t  x\n\n    \n    y\r\n', 2), 4, 'tabs plus spaces over the width, blank lines skipped');
  }],
  ['measure: lines, churn in a six-month window, imports and the hotspot table on a git repository', () => withTemp((root) => {
    measureFixture(root);
    const measured = measureScope({ root, scope: ['src'] });
    assertEqual(measured.document, measuredFixture(root), 'the measurement document');
    assertEqual(measured.tsv, MEASURED_FIXTURE_TSV, 'the hotspot table');
    assertEqual(measured.warnings, [], 'warnings');
    assertEqual(measured.summary, { files: 4, churn: 'git' }, 'the summary');
    throwsRun(() => measureScope({ root, scope: ['nothing'] }), 1, 'no files under nothing');
  })],
  ['measure: a root below the git top level, outside git, and without commits', () => withTemp((dir) => {
    const repo = path.join(dir, 'repo');
    fs.mkdirSync(repo);
    measureFixture(repo);
    const below = measureScope({ root: path.join(repo, 'src'), scope: [] }).document;
    assertEqual(below.prefix, 'src/', 'the prefix below the top level');
    assertEqual(below.scope, ['.'], 'the scope of a run without --scope');
    assertEqual(below.files.map((file) => [file.path, file.churn]), [['a.ts', 2], ['b.ts', 1], ['img.bin', 0], ['lib/c.ts', 0]], 'churn below the top level');
    assertEqual(below.files[0].outside, ['@/c', 'react', './missing', '../other/x'], 'a tsconfig above the root is not read');

    const plain = path.join(dir, 'plain');
    write(plain, 'a.txt', 'x\n  y\n');
    write(plain, 'b.js', "require('./a.txt');\n");
    assert(!isRepository(plain), `${plain} is inside a git repository, so the walk is not what runs`);
    const outside = measureScope({ root: plain, scope: [] });
    assertEqual(outside.document, {
      version: 1,
      root: plain,
      scope: ['.'],
      prefix: null,
      files: [
        { path: 'a.txt', lines: 2, churn: null, indentation: 1, imports: [], outside: [] },
        { path: 'b.js', lines: 1, churn: null, indentation: 0, imports: ['a.txt'], outside: [] },
      ],
    }, 'the measurement outside git');
    assertEqual(outside.tsv, `${HOTSPOT_HEADER_LINE}a.txt\t0\t2\t1\t0\t0\nb.js\t0\t1\t0\t0\t0\n`, 'the hotspot table outside git');
    assertEqual(outside.summary, { files: 2, churn: null }, 'the summary outside git');

    execFileSync('git', ['init', '-q'], { cwd: plain, stdio: 'ignore' });
    const fresh = measureScope({ root: plain, scope: [] }).document;
    assertEqual([fresh.prefix, fresh.files.map((file) => file.churn)], ['', [0, 0]], 'a repository with no commits');
  })],
  ['graph: file nodes, one edge per import site and the outside sites on a git repository', () => withTemp(async (root) => {
    const { buildGraph } = await loadGraph();
    execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' });
    write(root, 'src/main.ts', "import App from './App.svelte';\nimport './styles.css';\nimport { u } from './util';\nimport React from 'react';\nimport './own';\n");
    write(root, 'src/App.svelte', "<script>\n  import { u } from './util';\n  import Page from './Page.astro';\n</script>\n<p>hi</p>\n");
    write(root, 'src/Page.astro', "---\nimport { u } from './util';\n---\n<p>page</p>\n");
    write(root, 'src/util.ts', 'export const u = 1;\n');
    write(root, 'src/styles.css', 'body {}\n');
    write(root, 'src/big.ts', `import './util';\n${'x'.repeat(MAX_BYTES)}`);
    write(root, 'src/own.js', 'export {};\n');
    write(root, 'graph.json', '{}\n');
    write(root, 'README.md', "import './src/util';\n");
    commitAll(root, 'one', 3);
    write(root, 'src/util.ts', 'export const u = 2;\n');
    commitAll(root, 'two', 1);
    const built = buildGraph({ root, scope: [], ownFiles: [path.join(root, 'src/own.js')] });
    assertEqual(built.document, {
      version: 1,
      root,
      scope: ['.'],
      prefix: '',
      files: [
        { path: 'src/App.svelte', lines: 5, churn: 1 },
        { path: 'src/Page.astro', lines: 4, churn: 1 },
        { path: 'src/big.ts', lines: null, churn: 1 },
        { path: 'src/main.ts', lines: 5, churn: 1 },
        { path: 'src/styles.css', lines: 1, churn: 1 },
        { path: 'src/util.ts', lines: 1, churn: 2 },
      ],
      edges: [
        { from: 'src/App.svelte', to: 'src/util.ts', line: 2, specifier: './util' },
        { from: 'src/App.svelte', to: 'src/Page.astro', line: 3, specifier: './Page.astro' },
        { from: 'src/Page.astro', to: 'src/util.ts', line: 2, specifier: './util' },
        { from: 'src/main.ts', to: 'src/App.svelte', line: 1, specifier: './App.svelte' },
        { from: 'src/main.ts', to: 'src/styles.css', line: 2, specifier: './styles.css' },
        { from: 'src/main.ts', to: 'src/util.ts', line: 3, specifier: './util' },
      ],
      outside: [
        { from: 'src/main.ts', line: 4, specifier: 'react' },
        { from: 'src/main.ts', line: 5, specifier: './own' },
      ],
    }, 'the graph document: README, graph.json and the own file are not nodes, the imported stylesheet is, the file over the limit has no line count and no edges');
    assertEqual(built.warnings, [], 'warnings');
    assertEqual(built.summary, { files: 6, edges: 6, outside: 2, churn: 'git', depth: null, modules: null, module_edges: null, cycles: null, test_files: null }, 'the summary');
    throwsRun(() => buildGraph({ root, scope: ['nothing'] }), 1, 'no files under nothing');
    assertEqual(buildGraph({ root, scope: ['README.md'] }).document.files, [], 'a listing with no file of a scanned kind');
  })],
  ['graph: outside git, churn is null', () => withTemp(async (root) => {
    const { buildGraph } = await loadGraph();
    write(root, 'a.ts', "import './b';\n");
    write(root, 'b.ts', '');
    assert(!isRepository(root), `${root} is inside a git repository, so the walk is not what runs`);
    const built = buildGraph({ root, scope: [] });
    assertEqual([built.document.prefix, built.document.files, built.summary.churn], [null, [{ path: 'a.ts', lines: 1, churn: null }, { path: 'b.ts', lines: 0, churn: null }], null], 'the graph outside git');
    const folded = buildGraph({ root, scope: [], depth: 1 });
    assertEqual(Object.keys(folded.document), ['version', 'root', 'scope', 'prefix', 'collapsed', 'files', 'edges', 'outside'], 'the document keys with --depth');
    assertEqual(folded.document.collapsed, {
      depth: 1,
      modules: [{ id: '.', files: 2, lines: 1, churn: null, fan_in: 0, fan_out: 0 }],
      edges: [],
      cycles: [],
      left_out: { test_files: 0, outside: 0 },
    }, 'the collapsed graph of two root files');
    assertEqual(folded.summary, { files: 2, edges: 1, outside: 0, churn: null, depth: 1, modules: 1, module_edges: 0, cycles: 0, test_files: 0 }, 'the summary with --depth');
  })],
  ['graph: the test-file rule and the module of a file at each depth', async () => {
    const { isTestPath, moduleOf } = await loadGraph();
    const tests = ['src/a.test.ts', 'src/a.spec.tsx', 'src/__tests__/a.ts', 'src/__mocks__/m.ts', 'test/x.ts', 'pkg/tests/x.ts', 'e2e/x.ts'];
    const others = ['src/contest.ts', 'src/latest/x.ts', 'test.ts', 'src/testing/x.ts', 'src/a.tests.ts', 'src/e2e.ts'];
    assertEqual(tests.filter(isTestPath), tests, 'test files');
    assertEqual(others.filter(isTestPath), [], 'not test files');
    const deep = 'src/lib/x/y.ts';
    assertEqual([moduleOf('a.ts', 1), moduleOf('src/a.ts', 1), moduleOf('src/a.ts', 2), moduleOf(deep, 1), moduleOf(deep, 2), moduleOf(deep, 3), moduleOf(deep, 9)], ['.', 'src', 'src', 'src', 'src/lib', 'src/lib/x', 'src/lib/x'], 'modules by depth');
  }],
  ['graph: the fold aggregates edges with their evidence, leaves out test files, and lists cycles, fan-in and fan-out', async () => {
    const { collapseGraph, cyclesOf } = await loadGraph();
    const file = (path, lines, churn) => ({ path, lines, churn });
    const edge = (from, to, line) => ({ from, to, line, specifier: 'x' });
    const files = [
      file('a/__tests__/t.ts', 9, 9), file('a/one.ts', 10, 1), file('a/two.ts', 5, 2), file('b/x.ts', 3, 0), file('c/y.ts', null, 1),
      file('d/z.ts', 1, 0), file('e/w.ts', 2, 0), file('f/v.ts', 1, 0), file('lonely/l.ts', 1, 0), file('root.ts', 4, 1),
    ];
    const edges = [
      edge('a/__tests__/t.ts', 'b/x.ts', 1),
      edge('a/one.ts', 'a/two.ts', 1), edge('a/one.ts', 'b/x.ts', 4), edge('a/one.ts', 'b/x.ts', 2), edge('a/one.ts', 'b/x.ts', 3), edge('a/one.ts', 'b/x.ts', 1),
      edge('a/two.ts', 'a/one.ts', 1), edge('a/two.ts', 'b/x.ts', 2), edge('a/two.ts', 'b/x.ts', 1), edge('a/two.ts', 'b/x.ts', 2),
      edge('b/x.ts', 'c/y.ts', 5), edge('b/x.ts', 'c/y.ts', 5),
      edge('c/y.ts', 'a/one.ts', 1),
      edge('d/z.ts', 'e/w.ts', 1),
      edge('e/w.ts', 'd/z.ts', 1), edge('e/w.ts', 'f/v.ts', 2),
      edge('lonely/l.ts', 'a/__tests__/t.ts', 1),
      edge('root.ts', 'a/one.ts', 3),
    ];
    const outside = [{ from: 'a/__tests__/t.ts', line: 2, specifier: 'vitest' }, { from: 'a/one.ts', line: 9, specifier: 'react' }];
    assertEqual(collapseGraph({ files, edges, outside }, 1), {
      depth: 1,
      modules: [
        { id: '.', files: 1, lines: 4, churn: 1, fan_in: 0, fan_out: 1 },
        { id: 'a', files: 2, lines: 15, churn: 3, fan_in: 2, fan_out: 1 },
        { id: 'b', files: 1, lines: 3, churn: 0, fan_in: 1, fan_out: 1 },
        { id: 'c', files: 1, lines: 0, churn: 1, fan_in: 1, fan_out: 1 },
        { id: 'd', files: 1, lines: 1, churn: 0, fan_in: 1, fan_out: 1 },
        { id: 'e', files: 1, lines: 2, churn: 0, fan_in: 1, fan_out: 2 },
        { id: 'f', files: 1, lines: 1, churn: 0, fan_in: 1, fan_out: 0 },
        { id: 'lonely', files: 1, lines: 1, churn: 0, fan_in: 0, fan_out: 0 },
      ],
      edges: [
        { from: '.', to: 'a', count: 1, evidence: [{ file: 'root.ts', line: 3 }] },
        { from: 'a', to: 'b', count: 7, evidence: [{ file: 'a/one.ts', line: 1 }, { file: 'a/one.ts', line: 2 }, { file: 'a/one.ts', line: 3 }, { file: 'a/one.ts', line: 4 }, { file: 'a/two.ts', line: 1 }] },
        { from: 'b', to: 'c', count: 2, evidence: [{ file: 'b/x.ts', line: 5 }] },
        { from: 'c', to: 'a', count: 1, evidence: [{ file: 'c/y.ts', line: 1 }] },
        { from: 'd', to: 'e', count: 1, evidence: [{ file: 'd/z.ts', line: 1 }] },
        { from: 'e', to: 'd', count: 1, evidence: [{ file: 'e/w.ts', line: 1 }] },
        { from: 'e', to: 'f', count: 1, evidence: [{ file: 'e/w.ts', line: 2 }] },
      ],
      cycles: [['a', 'b', 'c'], ['d', 'e']],
      left_out: { test_files: 1, outside: 1 },
    }, 'the fold at depth 1');
    assertEqual(collapseGraph({ files: [file('tests/a.ts', 1, null)], edges: [], outside: [{ from: 'tests/a.ts', line: 1, specifier: 'x' }] }, 2), {
      depth: 2,
      modules: [],
      edges: [],
      cycles: [],
      left_out: { test_files: 1, outside: 0 },
    }, 'every file a test file');
    const ids = Array.from({ length: 20000 }, (_, i) => `m${String(i).padStart(5, '0')}`);
    const chain = ids.map((id, i) => ({ from: id, to: ids[(i + 1) % ids.length] }));
    const [ring, ...rest] = cyclesOf(ids, chain);
    assert(ring.length === ids.length && rest.length === 0 && ring[0] === 'm00000', 'a 20000-module ring is one cycle, found without recursing');
  }],
  ['graph: one entry per line, the collapsed part before the file-level lists, and a round trip', async () => {
    const { serialiseGraph } = await loadGraph();
    const document = {
      version: 1,
      root: '/r "q"',
      scope: ['src', 'lib'],
      prefix: null,
      files: [{ path: 'src/a.ts', lines: 2, churn: null }, { path: 'src/é.ts', lines: null, churn: null }],
      edges: [{ from: 'src/a.ts', to: 'src/é.ts', line: 1, specifier: './é' }],
      outside: [],
    };
    const flat = [
      '{',
      '  "version": 1,',
      '  "root": "/r \\"q\\"",',
      '  "scope": ["src","lib"],',
      '  "prefix": null,',
      '  "files": [',
      '    {"path":"src/a.ts","lines":2,"churn":null},',
      '    {"path":"src/é.ts","lines":null,"churn":null}',
      '  ],',
      '  "edges": [',
      '    {"from":"src/a.ts","to":"src/é.ts","line":1,"specifier":"./é"}',
      '  ],',
      '  "outside": []',
      '}',
      '',
    ].join('\n');
    assertEqual(serialiseGraph(document), flat, 'the file-level layout');
    assertEqual(JSON.parse(flat), document, 'the file-level round trip');
    const collapsed = {
      depth: 1,
      modules: [{ id: 'src', files: 2, lines: 2, churn: null, fan_in: 0, fan_out: 0 }],
      edges: [],
      cycles: [],
      left_out: { test_files: 0, outside: 0 },
    };
    const folded = { version: 1, root: '/r "q"', scope: ['src', 'lib'], prefix: null, collapsed, files: document.files, edges: document.edges, outside: document.outside };
    const expected = [
      '{',
      '  "version": 1,',
      '  "root": "/r \\"q\\"",',
      '  "scope": ["src","lib"],',
      '  "prefix": null,',
      '  "collapsed": {',
      '    "depth": 1,',
      '    "modules": [',
      '      {"id":"src","files":2,"lines":2,"churn":null,"fan_in":0,"fan_out":0}',
      '    ],',
      '    "edges": [],',
      '    "cycles": [],',
      '    "left_out": {"test_files":0,"outside":0}',
      '  },',
      '  "files": [',
      '    {"path":"src/a.ts","lines":2,"churn":null},',
      '    {"path":"src/é.ts","lines":null,"churn":null}',
      '  ],',
      '  "edges": [',
      '    {"from":"src/a.ts","to":"src/é.ts","line":1,"specifier":"./é"}',
      '  ],',
      '  "outside": []',
      '}',
      '',
    ].join('\n');
    assertEqual(serialiseGraph(folded), expected, 'the collapsed layout');
    assertEqual(JSON.parse(expected), folded, 'the collapsed round trip');
  }],
  ['fold: boxes take their modules\' files, arrows merge evidence and sum counts, and the text and cycles left to name', async () => {
    const { foldGraph } = await loadFold();
    const { checkDiagram, serializeDiagram } = await loadDiagramModel();
    const graph = await graphFixture('/r');
    const fold = {
      groups: [{ id: 'core', label: 'Core' }],
      boxes: [
        { id: 'a', label: 'Alpha', kind: 'module', group: 'core', modules: ['src/a'] },
        { id: 'b', label: 'Beta', kind: 'module', modules: ['src/b'] },
        { id: 'rest', label: 'Rest', kind: 'process', modules: ['src/c', 'src'] },
        { id: 'api', label: 'API', kind: 'module', files: ['api/orders.py'] },
      ],
      arrows: [{ from: 'a', to: 'b', label: 'calls', why: 'Part of the cycle alpha, beta, rest.' }],
    };
    const map = foldGraph(graph, fold);
    assertEqual(map.document.boxes, [
      { id: 'a', label: 'Alpha', kind: 'module', files: ['src/a/x.ts'], group: 'core' },
      { id: 'b', label: 'Beta', kind: 'module', files: ['src/b/y.ts'] },
      { id: 'rest', label: 'Rest', kind: 'process', files: ['src/c/z.ts', 'src/main.ts'] },
      { id: 'api', label: 'API', kind: 'module', files: ['api/orders.py'] },
    ], 'each box lists its modules\' non-test files, then its own');
    assertEqual(map.document.arrows, [
      { id: 'a-to-b', from: 'a', to: 'b', label: 'calls', why: 'Part of the cycle alpha, beta, rest.', basis: 'derived', evidence: [{ file: 'src/a/x.ts', line: 1 }], count: 1 },
      { id: 'b-to-a', from: 'b', to: 'a', label: 'imports', why: '', basis: 'derived', evidence: [{ file: 'src/b/y.ts', line: 1 }], count: 1 },
      { id: 'b-to-rest', from: 'b', to: 'rest', label: 'imports', why: '', basis: 'derived', evidence: [{ file: 'src/b/y.ts', line: 2 }], count: 1 },
      { id: 'rest-to-a', from: 'rest', to: 'a', label: 'imports', why: '', basis: 'derived', evidence: [{ file: 'src/c/z.ts', line: 1 }, { file: 'src/main.ts', line: 2 }], count: 2 },
    ], 'one derived arrow per joined box pair in box order, an edge inside one box left out');
    assertEqual(map.document.walkthroughs, [], 'no walkthroughs');
    assert(map.text === serializeDiagram(checkDiagram(JSON.parse(map.text))), 'the map is written in canonical form');
    assert(map.text.split('\n')[map.arrowsLine - 1] === '  "arrows": [', `arrowsLine ${map.arrowsLine} is not the arrows line`);
    assertEqual(map.needsText, [{ from: 'b', to: 'a', count: 1 }, { from: 'b', to: 'rest', count: 1 }, { from: 'rest', to: 'a', count: 2 }], 'the pairs with no text');
    assertEqual(map.cycles, [{ boxes: ['Alpha', 'Beta', 'Rest'], unnamed: ['b -> a', 'b -> rest', 'rest -> a'] }], 'a cycle and the arrows whose why does not name every member');
    const bare = foldGraph(graph, { boxes: [{ id: 'all', label: 'All', kind: 'module', modules: ['src', 'src/a', 'src/b', 'src/c'] }] });
    assertEqual([bare.document.arrows, bare.needsText, bare.cycles], [[], [], []], 'one box: no arrows and no cycles');
    assert(bare.text.split('\n')[bare.arrowsLine - 1] === '  "arrows": [],', 'arrowsLine names an empty arrows line');
    assertEqual(fold.boxes[0].modules, ['src/a'], 'the fold file is left untouched');
  }],
  ['fold: each problem in a fold file, a map that fails the diagram check, and the size limit', async () => {
    const { foldGraph } = await loadFold();
    const graph = await graphFixture('/r');
    const bad = foldGraph(graph, {
      groups: [{ id: 'g', label: 'G' }],
      boxes: [
        { id: 'a', label: 'A', kind: 'module', modules: ['src/a', 'nope'] },
        { id: 'a', label: 'A2', kind: 'module', modules: ['src/b'] },
        { id: 'c', label: 'C', kind: 'module', modules: ['src/b'], files: ['src/c/z.ts', 'x.py', 'x.py', 3] },
        7,
      ],
      arrows: [{ from: 'a', to: 'zz' }, { from: 'c', to: 'a' }, { from: 'a', to: 'b' }, { from: 'a', to: 'b' }, null],
    });
    assertEqual(bad.problems, [
      'boxes[3] is not an object',
      'arrows[4] is not an object',
      'box "a": the graph has no module "nope"',
      'box "a" appears twice',
      'module "src/b" is in boxes "a" and "c"',
      'module "src" is in no box',
      'module "src/c" is in no box',
      'box "c": the graph holds "src/c/z.ts", so its module stands for it',
      'file "x.py" is in boxes "c" and "c"',
      'box "c": a file must be a root-relative path',
      'arrow "a" to "zz": no such box',
      'arrow "c" to "a": the graph has no import between these boxes',
      'arrow "a" to "b": no such box',
      'arrow "a" to "b": no such box',
    ], 'every problem, one line each');
    const pair = [{ id: 'a', label: 'A', kind: 'module', modules: ['src', 'src/a'] }, { id: 'b', label: 'B', kind: 'module', modules: ['src/b', 'src/c'] }];
    assertEqual(foldGraph(graph, { boxes: pair, arrows: [{ from: 'a', to: 'b', label: 'x', why: '' }, { from: 'a', to: 'b', label: 'y', why: '' }] }).problems, ['arrow "a" to "b": given twice'], 'text given twice');
    const clash = [{ id: 'a', label: 'A', kind: 'module', modules: ['src'] }, { id: 'b-to-c', label: 'B', kind: 'module', modules: ['src/c'] }, { id: 'a-to-b', label: 'C', kind: 'module', modules: ['src/b'] }, { id: 'c', label: 'D', kind: 'module', modules: ['src/a'] }];
    assert(foldGraph(graph, { boxes: clash }).problems?.includes('arrow id "a-to-b-to-c" is made twice: rename a box'), 'an arrow id made twice');
    assertEqual(foldGraph(graph, []).problems, ['the fold file is not a JSON object'], 'an array');
    assertEqual(foldGraph(graph, { boxes: 'x' }).problems.slice(0, 2), ['boxes is not an array', 'module "src" is in no box'], 'boxes not an array');
    const many = Array.from({ length: 21 }, (_, i) => ({ id: `b${i}`, label: `B${i}`, kind: 'module', modules: i < 4 ? [['src', 'src/a', 'src/b', 'src/c'][i]] : [] }));
    assertEqual(foldGraph(graph, { boxes: many }).problems, ['21 boxes: a module map has twenty at most, fold further'], 'twenty-one boxes');
    const whole = { id: 'w', label: 'W', kind: 'module', modules: ['src', 'src/a', 'src/b', 'src/c'] };
    assertEqual(foldGraph(graph, { boxes: [{ ...whole, kind: 'blob' }] }).problems, ['the module map it builds: boxes[0].kind is not one of module, process, agent, actor, store, concept, queue, external'], 'a kind the diagram check refuses');
    const files = Array.from({ length: 40000 }, (_, i) => `generated/${'x'.repeat(40)}/${i}.py`);
    const large = foldGraph(graph, { boxes: [whole, { id: 'g', label: 'G', kind: 'module', files }] });
    assert(large.problems.length === 1 && /^too large: the map would be \d+\.\d MB, above the 2 MB diagram limit; its boxes list 40004 files$/.test(large.problems[0]), `the size limit: ${large.problems}`);
  }],
  ['facts: lines and churn per box, fan-in, fan-out and cycles over the drawn arrows, and the files not measured', async () => {
    const { factsTable } = await loadFacts();
    const { checkDiagram } = await loadDiagramModel();
    const document = checkDiagram({
      groups: [],
      boxes: [
        { id: 'a', label: 'Alpha', kind: 'module', files: ['a/one.ts', 'a/two.ts'] },
        { id: 'b', label: 'Be|ta', kind: 'module', files: ['b/x.py'] },
        { id: 'c', label: 'Gamma', kind: 'store', files: ['c/gone.ts'] },
        { id: 'd', label: 'Delta', kind: 'concept', files: [] },
      ],
      arrows: [
        { id: 'ab', from: 'a', to: 'b', label: 'calls', why: '' },
        { id: 'ab2', from: 'a', to: 'b', label: 'reads', why: '', basis: 'inferred' },
        { id: 'ba', from: 'b', to: 'a', label: 'calls', why: '' },
        { id: 'bc', from: 'b', to: 'c', label: 'writes', why: '' },
        { id: 'cc', from: 'c', to: 'c', label: 'loops', why: '' },
      ],
      walkthroughs: [],
    });
    const files = [{ path: 'a/one.ts', lines: 10, churn: 2 }, { path: 'a/two.ts', lines: 5, churn: 1 }, { path: 'b/x.py', lines: null, churn: null }];
    assertEqual(factsTable(document, files), {
      text: [
        'Numbers are pointers, not verdicts.',
        '',
        '| Module | Files | Lines | Churn | Fan-in | Fan-out | Cycle |',
        '|---|---|---|---|---|---|---|',
        '| Alpha | 2 | 15 | 3 | 1 | 1 | Alpha, Be\\|ta |',
        '| Be\\|ta | 1 | 0 | - | 1 | 2 | Alpha, Be\\|ta |',
        '| Gamma | 1 | 0 | - | 1 | 0 | - |',
        '| Delta | 0 | 0 | - | 0 | 0 | - |',
        '',
      ].join('\n'),
      notMeasured: ['c/gone.ts'],
    }, 'the table and the files not measured');
  }],
  ['fit: each site placed, new modules and units, each new dependency searched, and the test files per touched module', () => withTemp(async (root) => {
    const { countFit } = await loadFit();
    for (const rel of ['src/a/x.ts', 'src/b/y.ts', 'src/c/z.ts', 'src/main.ts', 'tests/y.test.ts']) {
      write(root, rel, 'one\ntwo\n');
    }
    write(root, 'api/orders.py', 'def f():\n    return 1\n');
    write(root, 'docs/notes.md', 'x\n');
    const graph = await graphFixture(root);
    const input = {
      sites: [
        { path: 'src/a/x.ts', line: 2, what: 'edit x' },
        { path: 'api/orders.py', line: 1, what: 'return the column', unit: ' api ' },
        { path: 'tests/y.test.ts', line: 1, what: 'cover it' },
      ],
      new_files: [
        { path: 'src/d/w.ts', what: 'the writer' },
        { path: 'svc/new.py', what: 'a new service', unit: 'svc' },
        { path: 'api/extra.py', what: 'a helper', unit: 'api' },
        { path: 'src/a/new.ts', what: 'a sibling' },
      ],
      new_dependencies: [
        { from: 'src/c', to: 'src/a', why: '' },
        { from: 'src/d', to: 'src/c', why: '' },
        { from: 'api', to: 'src/a', why: '' },
        { from: 'src/c', to: 'src', why: '' },
      ],
    };
    assertEqual(countFit(graph, input), {
      sites: [
        { at: 'src/a/x.ts:2', where: 'module src/a', what: 'edit x' },
        { at: 'api/orders.py:1', where: 'unit api (read by the model)', what: 'return the column' },
        { at: 'tests/y.test.ts:1', where: 'test file', what: 'cover it' },
        { at: 'src/d/w.ts (new)', where: 'new module candidate src/d', what: 'the writer' },
        { at: 'svc/new.py (new)', where: 'new module candidate svc (read by the model)', what: 'a new service' },
        { at: 'api/extra.py (new)', where: 'unit api (read by the model)', what: 'a helper' },
        { at: 'src/a/new.ts (new)', where: 'module src/a', what: 'a sibling' },
      ],
      modulesTouched: ['src/a', 'api (read by the model)', 'src/d (new)', 'svc (new)'],
      outside: [],
      candidates: ['src/d', 'svc'],
      dependencies: [
        { from: 'src/c', to: 'src/a', result: 'exists already' },
        { from: 'src/d', to: 'src/c', result: 'no cycle' },
        { from: 'api', to: 'src/a', result: 'not checked (api is read by the model, and the graph holds none of its imports)' },
        { from: 'src/c', to: 'src', result: 'closes the cycle src/c -> src -> src/c' },
      ],
      tests: [{ module: 'src/a', files: 0 }],
      scoped: false,
    }, 'the count over the whole root');
    const inside = countFit(graph, { new_dependencies: [{ from: 'src/a', to: 'src/c' }] });
    assertEqual(inside.dependencies, [{ from: 'src/a', to: 'src/c', result: 'inside the existing cycle src/a, src/b, src/c' }], 'both ends in one cycle of today');
    const joint = countFit(graph, { new_files: [{ path: 'lib/k.ts', what: 'k' }], new_dependencies: [{ from: 'src/a', to: 'lib' }, { from: 'lib', to: 'src' }] });
    assertEqual(joint.dependencies.map((d) => d.result), ['closes the cycle src/a -> lib -> src -> src/a', 'closes the cycle lib -> src -> src/a -> lib'], 'two new imports that close a loop only jointly');
    const scoped = { ...graph, scope: ['src'] };
    const outside = countFit(scoped, { sites: [{ path: 'src/b/y.ts', line: 1, what: 'b' }, { path: 'docs/notes.md', line: 1, what: 'doc' }], new_dependencies: [{ from: 'src/b', to: 'docs', why: '' }] });
    assertEqual([outside.sites.map((s) => s.where), outside.modulesTouched, outside.outside, outside.dependencies[0].result, outside.tests, outside.scoped], [
      ['module src/b', 'module docs (outside the scope)'],
      ['src/b', 'docs (outside the scope)'],
      ['docs/notes.md'],
      'not checked (docs is outside the scope, and the graph holds none of its imports)',
      [{ module: 'src/b', files: 1 }],
      true,
    ], 'a run with a scope: a site outside it, and the tests into a module');
    assertEqual(countFit(graph, {}).modulesTouched, [], 'no sites');
  })],
  ['fit: each problem in a sites file, and the closed-file rule', () => withTemp(async (root) => {
    const { countFit, isClosedPath } = await loadFit();
    write(root, 'src/a/x.ts', 'one\ntwo\n');
    write(root, 'api/orders.py', 'x\n');
    write(root, 'prod.secret.ts', 'x\n');
    fs.writeFileSync(path.join(root, 'blob.ts'), Buffer.from([0, 1, 2]));
    const graph = await graphFixture(root);
    const { problems } = countFit(graph, {
      sites: [
        { path: 'nope.ts', line: 1, what: 'x' },
        { path: 'src/a/x.ts', line: 3, what: 'x' },
        { path: 'api/orders.py', line: 1, what: 'x' },
        { path: 'prod.secret.ts', line: 1, what: 'x' },
        { path: 'blob.ts', line: 1, what: 'x' },
        { path: '../up.ts', line: 1, what: 'x' },
        { path: 'src/a/x.ts', line: 0, what: 'x' },
        'nothing',
      ],
      new_files: [{ path: 'src/a/x.ts', what: 'x' }, { path: 'z/q.py', what: 'x', unit: 'src/a' }, { path: 'n/new.ts' }],
      new_dependencies: [{ from: 'src/a', to: 'ghost' }, { from: 'src/a', to: 'src/a' }, { from: 'src/a' }],
    });
    assertEqual(problems, [
      'no file nope.ts',
      'line past the end src/a/x.ts:3 (2 lines)',
      'site api/orders.py:1: not in the graph; name the unit the file belongs to in "unit"',
      'closed file prod.secret.ts: never a site',
      'cannot read blob.ts: binary file',
      'site 6: needs a root-relative path, a line from 1 and what',
      'site 7: needs a root-relative path, a line from 1 and what',
      'site 8: needs a root-relative path, a line from 1 and what',
      'exists already src/a/x.ts: list it under sites',
      'new file 3: needs a root-relative path and what',
      'unit "src/a" of z/q.py (new): a graph module or a new module candidate has that id; name the unit the model read differently',
      'no such module "ghost" in new dependency src/a -> ghost: not a graph module, a new module candidate, a unit a site names or a module outside the scope',
      'new dependency src/a -> src/a: both ends are one module',
      'new dependency 3: needs from and to',
    ], 'every problem, one line each');
    assertEqual(countFit(graph, { sites: {} }).problems, ['sites is not an array'], 'sites not an array');
    assertEqual(countFit(graph, null).problems, ['the sites file is not a JSON object'], 'not an object');
    const closed = ['.env', '.env.local', '.envrc', 'prod.env', 'k.pem', 'k.KEY', 'c.p12', 'c.pfx', 'id_rsa', '.npmrc', '.netrc', '.pypirc', '.pgpass', '.git-credentials', 'my-secret.ts', 'Credentials.json', 'deep/dir/.env'];
    const open = ['.env.example', 'prod.env.sample', 'id_rsa.pub', 'key.ts', 'environment.ts', 'src/secretless/x.ts'];
    assertEqual(closed.filter(isClosedPath), closed, 'closed files');
    assertEqual(open.filter(isClosedPath), [], 'files that are not closed');
  })],
  ['assemble: explorer blocks parsed, malformed ones dropped with their names', () => {
    const good = [
      'name: split-a',
      'tier: strong',
      'category: in-process',
      'files: apps/web/src/a.ts, ./src/b.ts,src/a.ts',
      'structural_key: a',
      'next_change: add a mode',
      'next_sites: apps/web/src/a.ts:2 — the switch',
      'next_sites: src/b.ts:1 – the export',
      'est_diff_lines: 40',
      'deletion_test: vanishes',
      'friction: tangled',
      'adr_conflict: none',
    ];
    const blocks = [
      good,
      explorerBlock('bad-site', { sites: ['src/a.ts line 2'] }),
      explorerBlock('stranger', { files: 'other/x.ts' }),
      explorerBlock('wrong-case', { tier: 'Strong' }),
      good,
      explorerBlock('approx', { est: '~200' }),
      explorerBlock('off-files', { sites: ['src/b.ts:1 — x'] }),
      ['name: lonely'],
      (([first, ...rest]) => [...rest, first])(explorerBlock('out-of-order', { files: 'src/b.ts' })),
      (([, ...rest]) => ['Name: capital', ...rest])(explorerBlock('capital')),
      explorerBlock('bulleted').map((line) => `- ${line}`),
      (([, ...rest]) => ['**name:** bold', ...rest])(explorerBlock('bold')),
      ['pin: none — nothing pinned', 'notes: none'],
    ];
    const text = ['```', explorerText(blocks), '```'].join('\n').replaceAll('\n', '\r\n');
    const { document, warnings, dropped } = assembleOverview({ measurement: handMeasurement(), rolesText: '{}', explorerText: text });
    assertEqual(document.candidates, [{
      name: 'split-a',
      tier: 'strong',
      category: 'in-process',
      files: ['src/a.ts', 'src/b.ts'],
      next_change: 'add a mode',
      next_sites: [{ path: 'src/a.ts', line: 2, what: 'the switch' }, { path: 'src/b.ts', line: 1, what: 'the export' }],
      est_diff_lines: 40,
      deletion_test: 'vanishes',
      friction: 'tangled',
    }, {
      name: 'out-of-order',
      tier: 'speculative',
      category: 'in-process',
      files: ['src/b.ts'],
      next_change: 'x',
      next_sites: [],
      est_diff_lines: 3,
      deletion_test: 'x',
      friction: 'y',
    }], 'the parsed candidates');
    assertEqual(warnings, [
      'dropped explorer block "bad-site": next_sites line 1 is not <path>:<line> — <what>',
      'dropped explorer block "stranger": names other/x.ts, which is not in the scope',
      'dropped explorer block "wrong-case": tier is not one of strong, worth-exploring, speculative',
      'dropped explorer block "split-a": repeats the name of an earlier block',
      'dropped explorer block "approx": est_diff_lines ~200 is not a whole number',
      'dropped explorer block "off-files": next_sites[0].path is not one of the candidate\'s files',
      'dropped explorer block "lonely": missing tier',
      'dropped explorer block block 10: missing name',
      'dropped explorer block block 11: missing name',
      'dropped explorer block block 12: missing name',
    ], 'the drop warnings');
    assertEqual(dropped, 10, 'the dropped count');
    assertEqual(document.notices, [], 'notices when a candidate survives');
    assertEqual(document.files.map((file) => [file.kind, file.role, file.exports, file.mixes]), [[null, null, null, null], [null, null, null, null]], 'role fields from an empty roles object');
  }],
  ['assemble: roles merged; missing or malformed inputs give notices', () => withTemp((dir) => {
    const roles = '```json\n{"src/a.ts": {"kind": "module", "role": "entry", "exports": ["a", "a"], "mixes": "io"}, "apps/web/src/b.ts": {"kind": ""}, "nowhere.ts": {}, "__proto__": {"kind": "x"}}\n```';
    const merged = assembleOverview({ measurement: handMeasurement(), rolesText: roles, explorerText: 'notes: none' });
    assertEqual(merged.document.files, [
      { path: 'src/a.ts', lines: 3, churn: 1, indentation: 0, kind: 'module', role: 'entry', exports: ['a'], mixes: null, imports: ['src/b.ts'], outside: ['react'] },
      { path: 'src/b.ts', lines: 1, churn: 0, indentation: 0, kind: null, role: null, exports: null, mixes: null, imports: [], outside: [] },
    ], 'the merged files');
    assertEqual(merged.warnings, [
      'roles: src/a.ts.mixes is not an array of non-empty strings, set to null',
      'roles: src/b.ts.kind is not a non-empty string, set to null',
      'roles: ignored nowhere.ts, which is not in the scope',
      'roles: ignored __proto__, which is not in the scope',
    ], 'the roles warnings');
    assertEqual(merged.document.notices, [], 'notes: none gives no notice');
    assert(merged.document.files.every((file) => Object.getPrototypeOf(file) === Object.prototype), 'a roles __proto__ key reached a file entry');

    const notices = (inputs) => assembleOverview({ measurement: handMeasurement(), ...inputs }).document.notices;
    assertEqual(notices({ rolesReason: 'no roles file was given', explorerReason: 'no explorer file was given' }), [
      'File roles are unavailable: no roles file was given.',
      'No deepening candidates: no explorer file was given.',
    ], 'notices for missing inputs');
    assertEqual(notices({ rolesText: '[1]', explorerText: 'notes: scope too small' }), [
      'File roles are unavailable: the roles input is not a JSON object.',
      'Explorer: scope too small',
    ], 'notices for a roles array and explorer notes');
    const noBlock = 'No deepening candidates: the explorer output holds no candidate block and no notes: line.';
    const unparsed = notices({ rolesText: 'nope', explorerText: '' });
    assert(unparsed.length === 2 && unparsed[0].startsWith('File roles are unavailable: the roles input is not valid JSON (') && unparsed[1] === noBlock, `notices for roles that do not parse and an empty explorer output: ${JSON.stringify(unparsed)}`);
    assertEqual(notices({ rolesText: '{}', explorerText: 'Here are my findings.\n\n- notes: none' }), [noBlock], 'explorer output with neither a block nor a notes: line');
    assertEqual(notices({ rolesText: '{}', explorerText: explorerText([explorerBlock('stranger', { files: 'other/x.ts' })]) }), ['1 explorer candidate dropped as malformed.'], 'one block, dropped');
    assertEqual(notices({ rolesText: '{}', explorerText: explorerText([['name: a'], ['name: b']]) }), ['2 explorer candidates dropped as malformed.'], 'two blocks, both dropped');

    const tampered = handMeasurement();
    tampered.files[0].imports = ['src/zz.ts'];
    throwsRun(() => assembleOverview({ measurement: tampered, rolesText: '{}', explorerText: '' }), 1, 'assembled overview: files[0].imports[0] is not an overview file');
    const big = assembleOverview({ measurement: handMeasurement(), rolesText: JSON.stringify({ 'src/a.ts': { role: 'r'.repeat(MAX_OVERVIEW_BYTES) } }), explorerText: '' }).document;
    throwsRun(() => serialiseOverview(big, '/x/overview.json'), 1, 'overview /x/overview.json: 2.0 MB is above the 2 MB overview limit');

    const missing = path.join(dir, 'missing.json');
    assertEqual(readOptional(undefined, 'roles'), { reason: 'no roles file was given' }, 'an optional input not given');
    assertEqual(readOptional(missing, 'explorer'), { reason: `explorer file ${missing}: not found` }, 'an optional input not found');
    assertEqual(readOptional(write(dir, 'e.txt', 'notes: none\n'), 'explorer'), { text: 'notes: none\n' }, 'an optional input read');
    throwsRun(() => readMeasurement(missing), 1, `measurements ${missing}: not found`);
    for (const [content, fragment] of [
      ['{', 'not valid JSON'],
      ['[]', 'not a JSON object'],
      ['{"version": 2}', 'version is not 1'],
      ['{"version": 1, "root": "rel", "scope": [], "files": []}', 'root is not an absolute path'],
      [`{"version": 1, "root": ${JSON.stringify(dir)}, "scope": [], "files": [{}]}`, 'files[0] is not an object with a string path'],
    ]) {
      throwsRun(() => readMeasurement(write(dir, 'm.json', content)), 1, fragment);
    }
  })],
  ['cli: measure then assemble writes an overview the shape check accepts', () => withTemp((dir) => {
    const root = path.join(dir, 'repo');
    fs.mkdirSync(root);
    measureFixture(root);
    const measurements = path.join(dir, 'out', 'measurements.json');
    const hotspots = path.join(dir, 'out', 'hotspots.tsv');
    const measured = runCli(['measure', '--root', root, '--scope', 'src', '--out', measurements, '--hotspots', hotspots]);
    assert(measured.status === 0, `measure exited ${measured.status}: ${measured.stdout}`);
    assertEqual(measured.doc, { status: 'ok', out: measurements, hotspots, files: 4, churn: 'git' }, 'the measure document');
    assertEqual(measured.stderr, '', 'measure stderr');
    assertEqual(JSON.parse(fs.readFileSync(measurements, 'utf8')), measuredFixture(root), 'the measurement file');
    assertEqual(fs.readFileSync(hotspots, 'utf8'), MEASURED_FIXTURE_TSV, 'the hotspot file');

    const explorer = write(dir, 'explorer.txt', `${explorerText([
      explorerBlock('split-a', { tier: 'strong', files: 'src/a.ts,src/b.ts', sites: ['src/a.ts:8 — the branch', 'src/b.ts:2 — the field'], est: '30' }),
      explorerBlock('stranger', { files: 'other/x.ts' }),
      ['notes: none'],
    ])}\n`);
    const roles = write(dir, 'roles.json', '{"src/a.ts": {"kind": "module", "role": "entry", "exports": ["a"], "mixes": []}}');
    const out = path.join(dir, 'out', 'overview.json');
    const assembled = runCli(['assemble', '--measurements', measurements, '--roles', roles, '--explorer', explorer, '--out', out]);
    assert(assembled.status === 0, `assemble exited ${assembled.status}: ${assembled.stdout}`);
    assertEqual(assembled.doc, { status: 'ok', out, files: 4, candidates: 1, dropped: 1, notices: 0 }, 'the assemble document');
    assertEqual(assembled.stderr, 'atlas: assemble: dropped explorer block "stranger": names other/x.ts, which is not in the scope\n', 'assemble stderr');
    const overview = readOverview(out);
    assert(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(overview.generatedAt), `generatedAt is not toISOString output: ${overview.generatedAt}`);
    const nulls = { kind: null, role: null, exports: null, mixes: null };
    const files = measuredFixture(root).files.map((file) => ({ ...file, ...nulls }));
    Object.assign(files[0], { kind: 'module', role: 'entry', exports: ['a'], mixes: [] });
    assertEqual(overview, {
      version: 1,
      root,
      scope: ['src'],
      generatedAt: overview.generatedAt,
      files,
      candidates: [{
        name: 'split-a',
        tier: 'strong',
        category: 'in-process',
        files: ['src/a.ts', 'src/b.ts'],
        next_change: 'x',
        next_sites: [{ path: 'src/a.ts', line: 8, what: 'the branch' }, { path: 'src/b.ts', line: 2, what: 'the field' }],
        est_diff_lines: 30,
        deletion_test: 'x',
        friction: 'y',
      }],
      notices: [],
    }, 'the assembled overview');

    const bare = path.join(dir, 'out', 'bare.json');
    const fallback = runCli(['assemble', '--measurements', measurements, '--out', bare]);
    assertEqual(fallback.doc, { status: 'ok', out: bare, files: 4, candidates: 0, dropped: 0, notices: 2 }, 'assemble without roles or explorer');
    assertEqual(readOverview(bare).notices, ['File roles are unavailable: no roles file was given.', 'No deepening candidates: no explorer file was given.'], 'the notices without roles or explorer');
  })],
  ['cli: measure and assemble refusals write nothing', () => withTemp((dir) => {
    const root = path.join(dir, 'root');
    write(root, 'a.txt', 'a\n');
    const out = path.join(dir, 'out.json');
    const hotspots = path.join(dir, 'hotspots.tsv');
    for (const [args, code, fragment] of [
      [['measure', '--out', out, '--hotspots', hotspots], 2, 'measure needs --root'],
      [['measure', '--root', root, '--out', out], 2, 'measure needs --hotspots'],
      [['measure', '--root', root, '--out=', '--hotspots', hotspots], 2, 'bad --out: empty'],
      [['measure', 'extra', '--root', root, '--out', out, '--hotspots', hotspots], 2, 'usage: cli.mjs measure'],
      [['measure', '--root', root, '--out', out, '--hotspots', out], 2, 'bad --hotspots: same file as --out'],
      [['measure', '--root', root, '--scope', '../x', '--out', out, '--hotspots', hotspots], 2, 'is outside'],
      [['measure', '--root', root, '--scope', 'nothing', '--out', out, '--hotspots', hotspots], 1, 'no files under nothing'],
      [['assemble', '--out', out], 2, 'assemble needs --measurements'],
      [['assemble', '--measurements', path.join(dir, 'm.json'), '--roles=', '--out', out], 2, 'bad --roles: empty'],
      [['assemble', '--measurements', path.join(dir, 'missing.json'), '--out', out], 1, 'missing.json: not found'],
    ]) {
      assertErrorDoc(runCli(args), code, fragment, args.join(' '));
      assert(!fs.existsSync(out) && !fs.existsSync(hotspots), `${args.join(' ')} wrote an output`);
    }
    const kept = '{"kept": true}\n';
    fs.writeFileSync(out, kept);
    const notJson = write(dir, 'broken.json', '{');
    assertErrorDoc(runCli(['assemble', '--measurements', notJson, '--out', out]), 1, 'not valid JSON', 'a measurement file that is not JSON');
    const tampered = handMeasurement();
    tampered.root = root;
    tampered.files[0].imports = ['src/zz.ts'];
    const dangling = write(dir, 'dangling.json', JSON.stringify(tampered));
    assertErrorDoc(runCli(['assemble', '--measurements', dangling, '--out', out]), 1, 'assembled overview: files[0].imports[0] is not an overview file', 'a measurement with a dangling import');
    assert(fs.readFileSync(out, 'utf8') === kept, 'a refused assemble rewrote --out');
    assertEqual(fs.readdirSync(root), ['a.txt'], 'files under the root after the refusals');
  })],
  ['cli: graph writes the graph file, with and without --depth', () => withTemp((dir) => {
    const root = path.join(dir, 'repo');
    execFileSync('git', ['init', '-q', root], { stdio: 'ignore' });
    write(root, 'src/a/one.ts', "import { two } from '../b/two';\nimport x from 'lodash';\n");
    write(root, 'src/b/two.ts', "import '../a/one';\nexport const two = 2;\n");
    write(root, 'src/b/two.test.ts', "import { two } from './two';\n");
    write(root, 'src/main.ts', "import './a/one';\n");
    commitAll(root, 'one', 1);
    const out = path.join(dir, 'out', 'graph.json');
    const flat = runCli(['graph', '--root', root, '--out', out]);
    assert(flat.status === 0, `graph exited ${flat.status}: ${flat.stdout}`);
    assertEqual(flat.doc, { status: 'ok', out, files: 4, edges: 4, outside: 1, churn: 'git', depth: null, modules: null, module_edges: null, cycles: null, test_files: null }, 'the graph document without --depth');
    assertEqual(Object.keys(flat.doc), ['status', 'out', 'files', 'edges', 'outside', 'churn', 'depth', 'modules', 'module_edges', 'cycles', 'test_files'], 'graph document key order');
    assert(flat.stdout.endsWith('}\n') && !flat.stdout.endsWith('\n\n'), 'the graph document has not one trailing newline');
    assertEqual(flat.stderr, '', 'graph stderr');
    assertEqual(fs.readFileSync(out, 'utf8'), [
      '{',
      '  "version": 1,',
      `  "root": ${JSON.stringify(root)},`,
      '  "scope": ["."],',
      '  "prefix": "",',
      '  "files": [',
      '    {"path":"src/a/one.ts","lines":2,"churn":1},',
      '    {"path":"src/b/two.test.ts","lines":1,"churn":1},',
      '    {"path":"src/b/two.ts","lines":2,"churn":1},',
      '    {"path":"src/main.ts","lines":1,"churn":1}',
      '  ],',
      '  "edges": [',
      '    {"from":"src/a/one.ts","to":"src/b/two.ts","line":1,"specifier":"../b/two"},',
      '    {"from":"src/b/two.test.ts","to":"src/b/two.ts","line":1,"specifier":"./two"},',
      '    {"from":"src/b/two.ts","to":"src/a/one.ts","line":1,"specifier":"../a/one"},',
      '    {"from":"src/main.ts","to":"src/a/one.ts","line":1,"specifier":"./a/one"}',
      '  ],',
      '  "outside": [',
      '    {"from":"src/a/one.ts","line":2,"specifier":"lodash"}',
      '  ]',
      '}',
      '',
    ].join('\n'), 'the graph file');

    const folded = runCli(['graph', '--root', root, '--depth', '1', '--out', out, '--depth=2']);
    assert(folded.status === 0, `graph --depth exited ${folded.status}: ${folded.stdout}`);
    assertEqual(folded.doc, { status: 'ok', out, files: 4, edges: 4, outside: 1, churn: 'git', depth: 2, modules: 3, module_edges: 3, cycles: 1, test_files: 1 }, 'the graph document with --depth, the last one given');
    assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).collapsed, {
      depth: 2,
      modules: [
        { id: 'src', files: 1, lines: 1, churn: 1, fan_in: 0, fan_out: 1 },
        { id: 'src/a', files: 1, lines: 2, churn: 1, fan_in: 2, fan_out: 1 },
        { id: 'src/b', files: 1, lines: 2, churn: 1, fan_in: 1, fan_out: 1 },
      ],
      edges: [
        { from: 'src', to: 'src/a', count: 1, evidence: [{ file: 'src/main.ts', line: 1 }] },
        { from: 'src/a', to: 'src/b', count: 1, evidence: [{ file: 'src/a/one.ts', line: 1 }] },
        { from: 'src/b', to: 'src/a', count: 1, evidence: [{ file: 'src/b/two.ts', line: 1 }] },
      ],
      cycles: [['src/a', 'src/b']],
      left_out: { test_files: 1, outside: 1 },
    }, 'the collapsed graph at depth 2');

    const inside = path.join(root, 'claudedocs', 'graph.json');
    assert(runCli(['graph', '--root', root, '--out', inside]).status === 0, 'graph with --out inside the root');
    const again = runCli(['graph', '--root', root, '--out', path.join(root, 'claudedocs', 'second.json')]);
    assert(again.status === 0 && again.doc.files === 4, `a second run counted the first graph file: ${again.stdout}`);

    const broken = path.join(dir, 'broken');
    write(broken, 'tsconfig.json', '{ nope');
    write(broken, 'a.ts', "import 'pkg';\n");
    const warned = runCli(['graph', '--root', broken, '--out', path.join(dir, 'broken.json')]);
    assert(warned.status === 0, `graph over a broken tsconfig exited ${warned.status}: ${warned.stdout}`);
    assert(/^atlas: graph: tsconfig tsconfig\.json: ignored, it could not be parsed [^\n]*\n$/.test(warned.stderr), `graph stderr over a broken tsconfig: ${JSON.stringify(warned.stderr)}`);
  })],
  ['cli: fold, facts and fit print their documents, refuse a fold or sites file with one problem per line, and write nothing when refused', () => withTemp((dir) => {
    const root = path.join(dir, 'repo');
    execFileSync('git', ['init', '-q', root], { stdio: 'ignore' });
    write(root, 'src/a/x.ts', "import { y } from '../b/y';\nexport const x = 1;\n");
    write(root, 'src/b/y.ts', "import { x } from '../a/x';\nexport const y = 2;\n");
    write(root, 'src/b/y.test.ts', "import { y } from './y';\n");
    write(root, 'api/orders.py', 'def f():\n    return 1\n');
    commitAll(root, 'one', 1);
    const graphFile = path.join(dir, 'graph.json');
    const flatFile = path.join(dir, 'flat.json');
    assert(runCli(['graph', '--root', root, '--out', graphFile, '--depth', '2']).status === 0, 'graph --depth 2');
    assert(runCli(['graph', '--root', root, '--out', flatFile]).status === 0, 'graph without --depth');
    const foldFile = write(dir, 'fold.json', JSON.stringify({
      boxes: [
        { id: 'a', label: 'Alpha', kind: 'module', modules: ['src/a'] },
        { id: 'b', label: 'Beta', kind: 'module', modules: ['src/b'] },
        { id: 'api', label: 'API', kind: 'module', files: ['api/orders.py'] },
      ],
      arrows: [{ from: 'a', to: 'b', label: 'calls', why: 'Alpha and Beta import each other.' }],
    }));
    const map = path.join(dir, 'module-map.diagram.json');
    const folded = runCli(['fold', '--graph', graphFile, '--fold', foldFile, '--out', map]);
    assert(folded.status === 0, `fold exited ${folded.status}: ${folded.stdout}`);
    assertEqual(folded.doc, {
      status: 'ok', out: map, boxes: 3, arrows: 2, arrows_line: 8,
      needs_text: [{ from: 'b', to: 'a', count: 1 }],
      cycles: [{ boxes: ['Alpha', 'Beta'], unnamed: ['b -> a'] }],
    }, 'the fold document');
    assert(runCli(['diagram', '--check', '--root', root, map]).doc?.canonical === true, 'the map passes diagram --check in canonical form');
    const factsOut = path.join(dir, 'facts.md');
    const facts = runCli(['facts', '--root', root, '--diagram', map, '--out', factsOut]);
    assertEqual(facts.doc, { status: 'ok', out: factsOut, boxes: 3, churn: 'git', not_measured: [] }, 'the facts document');
    assert(fs.readFileSync(factsOut, 'utf8').includes('| Alpha | 1 | 2 | 1 | 1 | 1 | Alpha, Beta |\n'), `the facts table: ${fs.readFileSync(factsOut, 'utf8')}`);
    const sitesFile = write(dir, 'sites.json', JSON.stringify({ sites: [{ path: 'src/a/x.ts', line: 2, what: 'edit x' }], new_dependencies: [{ from: 'src/a', to: 'src/b' }] }));
    const fit = runCli(['fit', '--graph', graphFile, '--sites', sitesFile]);
    assertEqual(Object.keys(fit.doc), ['status', 'sites', 'modules_touched', 'outside', 'candidates', 'dependencies', 'tests', 'scoped'], 'fit document key order');
    assertEqual([fit.doc.modules_touched, fit.doc.dependencies, fit.doc.tests], [['src/a'], [{ from: 'src/a', to: 'src/b', result: 'exists already' }], [{ module: 'src/a', files: 0 }]], 'the fit document');
    assert(fit.stderr === '' && folded.stderr === '', 'fold and fit print nothing on stderr');

    const badFold = write(dir, 'bad-fold.json', JSON.stringify({ boxes: [{ id: 'a', label: 'A', kind: 'module', modules: ['src/a', 'nope'] }] }));
    const before = fs.readFileSync(map);
    assertErrorDoc(runCli(['fold', '--graph', graphFile, '--fold', badFold, '--out', map]), 1, 'box "a": the graph has no module "nope"\nmodule "src/b" is in no box', 'a fold file with problems');
    assert(fs.readFileSync(map).equals(before), 'a refused fold rewrote --out');
    assertErrorDoc(runCli(['fold', '--graph', flatFile, '--fold', foldFile, '--out', map]), 1, `graph ${flatFile}: no collapsed graph: run graph with --depth`, 'a graph file without the collapsed part');
    assertErrorDoc(runCli(['fit', '--graph', graphFile, '--sites', write(dir, 'broken.json', '{')]), 1, 'not valid JSON', 'a sites file that is not JSON');
    assertErrorDoc(runCli(['fit', '--graph', graphFile, '--sites', write(dir, 'bad-sites.json', JSON.stringify({ sites: [{ path: 'nope.ts', line: 1, what: 'x' }] }))]), 1, 'no file nope.ts', 'a sites file with a problem');
    assertErrorDoc(runCli(['facts', '--root', root, '--diagram', path.join(dir, 'missing.json'), '--out', factsOut]), 1, 'not found', 'a missing diagram');
    for (const [args, code, fragment] of [
      [['fold', '--fold', foldFile, '--out', map], 2, 'fold needs --graph'],
      [['fold', '--graph', graphFile, '--out', map], 2, 'fold needs --fold'],
      [['fold', '--graph', graphFile, '--fold', foldFile], 2, 'fold needs --out'],
      [['fold', '--graph', graphFile, '--fold', foldFile, '--out', graphFile], 2, 'bad --out: same file as --graph'],
      [['fold', '--graph', graphFile, '--fold', foldFile, '--out', foldFile], 2, 'bad --out: same file as --fold'],
      [['fold', 'extra', '--graph', graphFile, '--fold', foldFile, '--out', map], 2, 'usage: cli.mjs fold'],
      [['facts', '--root', root, '--out', factsOut], 2, 'facts needs --diagram'],
      [['facts', '--root', root, '--diagram', map, '--out', map], 2, 'bad --out: same file as --diagram'],
      [['facts', '--root', root, '--scope', '../x', '--diagram', map, '--out', factsOut], 2, 'is outside'],
      [['fit', '--graph', graphFile], 2, 'fit needs --sites'],
      [['fit', '--graph=', '--sites', sitesFile], 2, 'bad --graph: empty'],
      [['fit', '--graph', graphFile, '--sites', sitesFile, '--out', map], 2, "'--out'"],
    ]) {
      assertErrorDoc(runCli(args), code, fragment, args.join(' '));
    }
    assert(fs.readFileSync(map).equals(before), 'a refused run rewrote the map');
  })],
  ['cli: graph refusals write nothing', () => withTemp((dir) => {
    const root = path.join(dir, 'root');
    write(root, 'a.ts', "import './b';\n");
    const out = path.join(dir, 'graph.json');
    for (const [args, code, fragment] of [
      [['graph', '--out', out], 2, 'graph needs --root'],
      [['graph', '--root', root], 2, 'graph needs --out'],
      [['graph', '--root=', '--out', out], 2, 'bad --root: empty'],
      [['graph', '--root', root, '--out='], 2, 'bad --out: empty'],
      [['graph', '--root', root, '--out', out, '--depth', '0'], 2, 'bad --depth: 0'],
      [['graph', '--root', root, '--out', out, '--depth', '1.5'], 2, 'bad --depth: 1.5'],
      [['graph', '--root', root, '--out', out, '--depth', 'x'], 2, 'bad --depth: x'],
      [['graph', '--root', root, '--out', out, '--depth', '99999999999999999999'], 2, 'bad --depth: 99999999999999999999'],
      [['graph', '--root', root, '--out', out, '--wide'], 2, "'--wide'"],
      [['graph', 'extra', '--root', root, '--out', out], 2, 'usage: cli.mjs graph'],
      [['graph', '--root', root, '--scope', '../x', '--out', out], 2, 'is outside'],
      [['graph', '--root', root, '--scope', 'nothing', '--out', out], 1, 'no files under nothing'],
    ]) {
      assertErrorDoc(runCli(args), code, fragment, args.join(' '));
      assert(!fs.existsSync(out), `${args.join(' ')} wrote an output`);
    }
    const kept = '{"kept": true}\n';
    fs.writeFileSync(out, kept);
    assertErrorDoc(runCli(['graph', '--root', root, '--out', out, '--depth', '0']), 2, 'bad --depth: 0', 'a refused run over an existing --out');
    assert(fs.readFileSync(out, 'utf8') === kept, 'a refused graph rewrote --out');
    assertEqual(fs.readdirSync(root), ['a.ts'], 'files under the root after the refusals');
  })],
  ['cli: diagram --check exits 0, 1 and 2 and leaves the file as it was', () => withTemp((dir) => {
    const good = write(dir, 'good.diagram.json', DIAGRAM_FIXTURE_TEXT);
    const expected = { status: 'ok', file: good, canonical: true, groups: 2, boxes: 2, arrows: 1, walkthroughs: 1 };
    for (const args of [['diagram', '--check', good], ['diagram', good, '--check']]) {
      const res = runCli(args);
      assert(res.status === 0, `${args.join(' ')} exited ${res.status}: ${res.stdout}`);
      assertEqual(res.doc, expected, `the diagram document for ${args.join(' ')}`);
      assertEqual(Object.keys(res.doc), ['status', 'file', 'canonical', 'groups', 'boxes', 'arrows', 'walkthroughs'], 'diagram document key order');
      assert(res.stdout.endsWith('}\n') && !res.stdout.endsWith('\n\n'), 'the diagram document has not one trailing newline');
      assertEqual(res.stderr, '', 'diagram stderr');
    }
    const pretty = write(dir, 'pretty.diagram.json', `${JSON.stringify(JSON.parse(DIAGRAM_FIXTURE_TEXT), null, 2)}\n`);
    assertEqual(runCli(['diagram', '--check', pretty]).doc, { ...expected, file: pretty, canonical: false }, 'a valid file that is not canonical');
    const missing = path.join(dir, 'missing.diagram.json');
    assertErrorDoc(runCli(['diagram', '--check', missing]), 1, `diagram ${missing}: not found`, 'a missing diagram file');
    const unknown = diagramFixture();
    unknown.arrows[0].weight = 2;
    const refused = write(dir, 'refused.diagram.json', JSON.stringify(unknown));
    assertErrorDoc(runCli(['diagram', '--check', refused]), 1, `diagram ${refused}: arrows[0] has unknown key weight`, 'a refused diagram file');
    for (const [args, fragment] of [
      [['diagram', '--check', '--no-open', good], '--check takes no flag but --root'],
      [['diagram', '--check', '--root=', good], 'bad --root: empty'],
      [['diagram', '--check'], 'usage: cli.mjs diagram --check <file>'],
      [['diagram', '--check', good, good], 'usage: cli.mjs diagram --check <file>'],
      [['diagram', '--check', ''], 'bad <file>: empty'],
      [['diagram', '--check=yes', good], "'--check' does not take an argument"],
      [['diagram', '--check', '--wide', good], "'--wide'"],
    ]) {
      assertErrorDoc(runCli(args), 2, fragment, args.join(' '));
    }
    assert(fs.readFileSync(good, 'utf8') === DIAGRAM_FIXTURE_TEXT, 'diagram --check changed the file');
    assertEqual(fs.readdirSync(dir).sort(), ['good.diagram.json', 'pretty.diagram.json', 'refused.diagram.json'], 'files after diagram --check');
  })],
  ['cli: diagram --check resolves the root as a session does and checks each evidence entry under it', () => withTemp((dir) => {
    const repo = path.join(dir, 'repo');
    write(repo, 'src/a.js', 'one\ntwo\nthree\n');
    execFileSync('git', ['init', '-q'], { cwd: repo, stdio: 'ignore' });
    const citing = (file, line) => {
      const doc = diagramFixture();
      Object.assign(doc.arrows[0], { basis: 'asserted', evidence: [{ file, line }] });
      return JSON.stringify(doc);
    };
    const inRepo = write(repo, 'docs/d.diagram.json', citing('src/a.js', 3));
    const pastEnd = write(repo, 'docs/past.diagram.json', citing('src/a.js', 4));
    const absent = write(repo, 'docs/absent.diagram.json', citing('src/b.js', 1));
    const plain = path.join(dir, 'plain');
    write(plain, 'src/a.js', 'one\n');
    const loose = write(plain, 'x.diagram.json', citing('src/a.js', 1));
    assert(!isRepository(plain), `${plain} is inside a git repository`);
    const ok = (file) => ({ status: 'ok', file, canonical: false, groups: 2, boxes: 2, arrows: 1, walkthroughs: 1 });
    const runs = [];
    for (const [args, file] of [
      [['diagram', '--check', inRepo], inRepo],
      [['diagram', '--check', loose], loose],
      [['diagram', '--check', '--root', repo, inRepo], inRepo],
      [['diagram', '--check', inRepo, `--root=${path.relative(process.cwd(), repo)}`], inRepo],
    ]) {
      const res = runCli(args);
      assert(res.status === 0, `${args.join(' ')} exited ${res.status}: ${res.stdout}`);
      assertEqual(res.doc, ok(file), `the diagram document for ${args.join(' ')}`);
      runs.push(res);
    }
    const refusals = [
      [['diagram', '--check', '--root', plain, inRepo], `diagram ${inRepo}: arrows[0].evidence[0].line 3 is past the end of src/a.js (1 lines)`],
      [['diagram', '--check', pastEnd], `diagram ${pastEnd}: arrows[0].evidence[0].line 4 is past the end of src/a.js (3 lines)`],
      [['diagram', '--check', absent], `diagram ${absent}: arrows[0].evidence[0].file src/b.js is not found under ${repo}`],
      [['diagram', '--check', '--root', inRepo, inRepo], `root ${inRepo} is not a directory`],
    ];
    for (const [args, fragment] of refusals) {
      const res = runCli(args);
      assertErrorDoc(res, 1, fragment, args.join(' '));
      runs.push(res);
    }
    const empty = runCli(['diagram', '--check', '--root=', inRepo]);
    assertErrorDoc(empty, 2, 'bad --root: empty', 'diagram --check --root=');
    runs.push(empty);
    for (const res of runs) {
      assertEqual(res.stderr, '', 'diagram --check stderr with a root');
    }
    assertEqual(fs.readdirSync(path.join(repo, 'docs')).sort(), ['absent.diagram.json', 'd.diagram.json', 'past.diagram.json'], 'files beside the checked diagrams');
    assertEqual(fs.readdirSync(plain).sort(), ['src', 'x.diagram.json'], 'files in the plain directory after diagram --check');
    assert(fs.readFileSync(inRepo, 'utf8') === citing('src/a.js', 3), 'diagram --check changed the file');
  })],
  ['notes script: a round, its drift, the resume line and the summary', () => withTemp((root) => {
    const { file } = notesFixture(root);
    assertEqual(runNotes('round', file, '1', '2'), { status: 0, lines: [
      'overall (round 2) (unchanged): "look"',
      'changes (round 2): 2',
      '  change 1: rename-box cli: "a" → "cli.mjs"',
      '  change 2: rewire-arrow saves: "cli.mjs" (cli) → "The \\"store\\"" (store) "saves" ⇒ "The \\"store\\"" (store) → new "saves"',
      'note 3, round 2, id n3, range src/a.js:2-3, change: "still \\"wrong\\""',
      '  earlier note 1, round 1: "rename it"',
      '  last reply (round 1): "handed off: SH-2 (SH-3, SH-4)\\nmore"',
      'note 4, round 2, id n4 (shared with notes 5), file src/gone.js, change: "gone"',
      'note 5, round 2, id n4 (shared with notes 4), box cli.mjs, change: "gone"',
      '3 notes and 2 changes in round 2',
      '',
      'note 3, range src/a.js:2-3: line 3: excerpt "THREE", now "three"',
      'note 4, file src/gone.js: missing',
      '2 drifted',
    ] }, 'the second round');
    assertEqual(runNotes('round', file, '0', '1').lines.at(-1), 'no drift', 'the first round, whose excerpt still holds');
    assertEqual(runNotes('resume', file), { status: 0, lines: [`round 2, 0 sent without a reply, diagram ${JSON.stringify(path.join(root, 'd.json'))}, last round out`] }, 'the resume line');
    assertEqual(runNotes('summary', file), { status: 0, lines: [
      'round 1: 2 notes',
      '  changes: 0',
      '  src/a.js:2-3 change: "handed off: SH-2 (SH-3, SH-4)"',
      '  candidate one-store question: "offered: /deepen:run --pin one-store — printed"',
      '  overall: "looked"',
      'round 2: 3 notes',
      '  changes: 3',
      '  src/a.js:2-3 change: (no reply)',
      '  src/gone.js change: (no reply)',
      '  box cli.mjs change: (no reply)',
      'tickets: SH-2 (SH-3, SH-4)',
      'deepen offers: one-store',
      'unsent: 1',
    ] }, 'the summary');
  })],
  ['notes script: a diagram\'s links, elements and snapshot, and an overview\'s candidates', () => withTemp((root) => {
    const { file, diagram, document } = notesFixture(root);
    const started = path.join(root, 'start.diagram.json');
    assertEqual(runNotes('links', diagram, root).lines, ['box "cli": no file "src/gone.js"'], 'the linked files');
    assertEqual(runNotes('elements', diagram, 'box:store', 'arrow:saves', 'box:none').lines, [
      'box "The \\"store\\"" (store) — store, files: ""',
      'arrow "saves" (saves) — from "cli.mjs" (cli) to "The \\"store\\"" (store): "keeps / it"',
      'box none — not in the diagram',
    ], 'the elements a hand-off names');
    assertEqual(runNotes('snapshot', root, file, '').lines, [`diagram: ${JSON.stringify(diagram)}, snapshot: the recorded baseline`], 'a snapshot from the notes file');
    assertEqual(fs.readFileSync(started, 'utf8'), `${JSON.stringify(document, null, 2)}\n`, 'the recorded baseline on disk');
    assertEqual(runNotes('snapshot', root, '', diagram).lines, [`diagram: ${JSON.stringify(diagram)}, snapshot: the file as read`], 'a snapshot of a named file');
    assertEqual(fs.readFileSync(started, 'utf8'), fs.readFileSync(diagram, 'utf8'), 'the named file on disk');
    const unusable = path.join(root, 'a$b.json');
    assertEqual(runNotes('snapshot', root, '', unusable), { status: 2, lines: [`diagram path not usable in a command: ${JSON.stringify(unusable)}`] }, 'a path a command cannot hold');
    const overview = write(root, 'o.json', JSON.stringify({ candidates: [{ name: 'one-store', files: ['a.js', 'b.js'], next_change: 'add "sqlite"', next_sites: [{ path: 'a.js', line: 3, what: 'reads' }] }] }));
    assertEqual(runNotes('candidates', overview, 'one-store', 'none').lines, [
      'candidate one-store — files: "a.js, b.js"; next change: "add \\"sqlite\\""; next sites: "a.js:3 reads"',
      '/deepen:run --pin one-store: a.js,b.js — add "sqlite"',
      'candidate none — not in the overview',
    ], 'the candidates');
    assertEqual(runNotes('nothing').status, 2, 'an unknown command');
  })],
  ['cli: diagram --mermaid writes --out and prints its document', () => withTemp((dir) => {
    const good = write(dir, 'good.diagram.json', DIAGRAM_FIXTURE_TEXT);
    const out = path.join(dir, 'new', 'good.mermaid.md');
    const expected = { status: 'ok', file: good, out, groups: 2, boxes: 2, arrows: 1, walkthroughs: 1 };
    for (const args of [['diagram', '--mermaid', good, '--out', out], ['diagram', good, '--out', out, '--mermaid']]) {
      const res = runCli(args);
      assert(res.status === 0, `${args.join(' ')} exited ${res.status}: ${res.stdout}`);
      assertEqual(res.doc, expected, `the diagram --mermaid document for ${args.join(' ')}`);
      assertEqual(Object.keys(res.doc), ['status', 'file', 'out', 'groups', 'boxes', 'arrows', 'walkthroughs'], 'diagram --mermaid document key order');
      assert(res.stdout.endsWith('}\n') && !res.stdout.endsWith('\n\n'), 'the diagram --mermaid document has not one trailing newline');
      assertEqual(res.stderr, '', 'diagram --mermaid stderr');
      assert(fs.readFileSync(out, 'utf8') === DIAGRAM_FIXTURE_MERMAID, `the compiled --out of ${args.join(' ')}: ${fs.readFileSync(out, 'utf8')}`);
    }
    const pretty = write(dir, 'pretty.diagram.json', `${JSON.stringify(JSON.parse(DIAGRAM_FIXTURE_TEXT), null, 2)}\n`);
    const prettyOut = path.join(dir, 'pretty.mermaid.md');
    const res = runCli(['diagram', '--mermaid', '--root', dir, pretty, '--out', prettyOut]);
    assert(res.status === 0, `diagram --mermaid on a non-canonical file exited ${res.status}: ${res.stdout}`);
    assertEqual(res.doc, { ...expected, file: pretty, out: prettyOut }, 'the document for a non-canonical file under --root');
    assert(fs.readFileSync(prettyOut, 'utf8') === DIAGRAM_FIXTURE_MERMAID, 'a non-canonical file compiled to other text');
    assert(fs.readFileSync(good, 'utf8') === DIAGRAM_FIXTURE_TEXT, 'diagram --mermaid changed the diagram file');
    assertEqual(fs.readdirSync(dir).sort(), ['good.diagram.json', 'new', 'pretty.diagram.json', 'pretty.mermaid.md'], 'files after diagram --mermaid');
    assertEqual(fs.readdirSync(path.join(dir, 'new')), ['good.mermaid.md'], 'files beside the written --out');
  })],
  ['cli: diagram --mermaid --against writes the comparison to --out and lists the operations', () => withTemp((dir) => {
    const { current, proposed } = mermaidComparisonPair();
    const proposedText = JSON.stringify(proposed);
    const currentText = `${JSON.stringify(current, null, 2)}\n`;
    const file = write(dir, 'proposed.diagram.json', proposedText);
    const against = write(dir, 'docs/current.diagram.json', currentText);
    const out = path.join(dir, 'out', 'compare.mermaid.md');
    const expected = { status: 'ok', file, against, out, groups: 1, boxes: 5, arrows: 5, changes: MERMAID_COMPARISON_OPS };
    for (const args of [['diagram', '--mermaid', file, '--against', against, '--out', out], ['diagram', '--against', against, file, '--out', out, '--mermaid', '--root', dir]]) {
      const res = runCli(args);
      assert(res.status === 0, `${args.join(' ')} exited ${res.status}: ${res.stdout}`);
      assertEqual(res.doc, expected, `the comparison document for ${args.join(' ')}`);
      assertEqual(Object.keys(res.doc), ['status', 'file', 'against', 'out', 'groups', 'boxes', 'arrows', 'changes'], 'the comparison document key order');
      assertEqual(res.stderr, '', 'diagram --mermaid --against stderr');
      assert(fs.readFileSync(out, 'utf8') === COMPARISON_MERMAID, `the compiled comparison of ${args.join(' ')}: ${fs.readFileSync(out, 'utf8')}`);
    }
    assert(fs.readFileSync(file, 'utf8') === proposedText && fs.readFileSync(against, 'utf8') === currentText, 'diagram --mermaid --against changed a diagram file');
    const copy = write(dir, 'copy.diagram.json', proposedText);
    const same = path.join(dir, 'same.mermaid.md');
    const res = runCli(['diagram', '--mermaid', file, '--against', copy, '--out', same]);
    assert(res.status === 0, `a comparison of identical documents exited ${res.status}: ${res.stdout}`);
    assertEqual(res.doc, { status: 'ok', file, against: copy, out: same, groups: 0, boxes: 4, arrows: 3, changes: [] }, 'the document for identical documents');
    assert(fs.readFileSync(same, 'utf8').endsWith('```\n\nNo changes.\n'), `identical documents compiled without "No changes.": ${fs.readFileSync(same, 'utf8')}`);
    assertEqual(fs.readdirSync(dir).sort(), ['copy.diagram.json', 'docs', 'out', 'proposed.diagram.json', 'same.mermaid.md'], 'files after diagram --mermaid --against');
    assertEqual(fs.readdirSync(path.join(dir, 'out')), ['compare.mermaid.md'], 'files beside the written comparison');
  })],
  ['cli: diagram --mermaid refusals write nothing', () => withTemp((dir) => {
    const good = write(dir, 'good.diagram.json', DIAGRAM_FIXTURE_TEXT);
    const unknown = diagramFixture();
    unknown.arrows[0].weight = 2;
    const refused = write(dir, 'refused.diagram.json', JSON.stringify(unknown));
    const citing = diagramFixture();
    Object.assign(citing.arrows[0], { basis: 'asserted', evidence: [{ file: 'src/a.js', line: 1 }] });
    const cited = write(dir, 'cited.diagram.json', JSON.stringify(citing));
    const missing = path.join(dir, 'missing.diagram.json');
    const linked = path.join(dir, 'linked.diagram.json');
    fs.symlinkSync(good, linked);
    const other = write(dir, 'other.diagram.json', DIAGRAM_FIXTURE_TEXT);
    const otherLink = path.join(dir, 'other-link.diagram.json');
    fs.symlinkSync(other, otherLink);
    const out = path.join(dir, 'out.mermaid.md');
    const noFlag = '--mermaid takes no flag but --root, --out and --against';
    for (const [args, code, fragment] of [
      [['diagram', '--check', '--mermaid', good, '--out', out], 2, '--check and --mermaid are exclusive'],
      [['diagram', '--mermaid', good, '--out', out, '--port', '0'], 2, noFlag],
      [['diagram', '--mermaid', good, '--out', out, '--token', TOKEN], 2, noFlag],
      [['diagram', '--mermaid', good, '--out', out, '--no-open'], 2, noFlag],
      [['diagram', '--check', good, '--out', out], 2, '--out belongs to --mermaid'],
      [['diagram', '--mermaid', good], 2, 'diagram needs --out'],
      [['diagram', '--mermaid', good, '--out='], 2, 'bad --out: empty'],
      [['diagram', '--mermaid', good, '--out', good], 2, 'bad --out: same file as <file>'],
      [['diagram', '--mermaid', good, '--out', path.relative(process.cwd(), good)], 2, 'bad --out: same file as <file>'],
      [['diagram', '--mermaid', linked, '--out', good], 2, 'bad --out: same file as <file>'],
      [['diagram', '--mermaid', good, '--out', linked], 2, 'bad --out: same file as <file>'],
      [['diagram', '--mermaid', good, '--out', out, '--root='], 2, 'bad --root: empty'],
      [['diagram', '--mermaid', '', '--out', out], 2, 'bad <file>: empty'],
      [['diagram', '--mermaid', '--out', out], 2, 'usage: cli.mjs diagram --check <file>'],
      [['diagram', '--mermaid', good, '--out', out, '--wide'], 2, "'--wide'"],
      [['diagram', '--mermaid', refused, '--out', out], 1, `diagram ${refused}: arrows[0] has unknown key weight`],
      [['diagram', '--mermaid', missing, '--out', out], 1, `diagram ${missing}: not found`],
      [['diagram', '--mermaid', '--root', dir, cited, '--out', out], 1, `diagram ${cited}: arrows[0].evidence[0].file src/a.js is not found under ${dir}`],
      [['diagram', '--mermaid', good, '--against', other, '--out', other], 2, 'bad --out: same file as --against'],
      [['diagram', '--mermaid', good, '--against', other, '--out', otherLink], 2, 'bad --out: same file as --against'],
      [['diagram', '--mermaid', good, '--against', otherLink, '--out', other], 2, 'bad --out: same file as --against'],
      [['diagram', '--mermaid', good, '--against', good, '--out', out], 2, 'bad --against: same file as <file>'],
      [['diagram', '--mermaid', good, '--against', linked, '--out', out], 2, 'bad --against: same file as <file>'],
      [['diagram', '--mermaid', good, '--against=', '--out', out], 2, 'bad --against: empty'],
      [['diagram', '--mermaid', good, '--against', other], 2, 'diagram needs --out'],
      [['diagram', '--mermaid', good, '--against', other, '--out', out, '--no-open'], 2, noFlag],
      [['diagram', '--mermaid', refused, '--against', other, '--out', out], 1, `diagram ${refused}: arrows[0] has unknown key weight`],
      [['diagram', '--mermaid', good, '--against', refused, '--out', out], 1, `diagram ${refused}: arrows[0] has unknown key weight`],
      [['diagram', '--mermaid', good, '--against', missing, '--out', out], 1, `diagram ${missing}: not found`],
      [['diagram', '--mermaid', missing, '--against', other, '--out', out], 1, `diagram ${missing}: not found`],
      [['diagram', '--mermaid', '--root', dir, good, '--against', cited, '--out', out], 1, `diagram ${cited}: arrows[0].evidence[0].file src/a.js is not found under ${dir}`],
    ]) {
      const res = runCli(args);
      assertErrorDoc(res, code, fragment, JSON.stringify(args));
      assertEqual(res.stderr, '', `stderr of ${JSON.stringify(args)}`);
      assert(!fs.existsSync(out), `${JSON.stringify(args)} wrote --out`);
    }
    const blocked = path.join(good, 'out.mermaid.md');
    assertErrorDoc(runCli(['diagram', '--mermaid', good, '--out', blocked]), 1, `could not write ${blocked}`, 'an --out whose parent is a regular file');
    const folder = path.join(dir, 'folder');
    fs.mkdirSync(folder);
    assertErrorDoc(runCli(['diagram', '--mermaid', good, '--out', folder]), 1, `could not write ${folder}`, 'an --out naming a directory');
    assertEqual(fs.readdirSync(folder), [], 'files in the directory --out named');
    const kept = 'kept\n';
    fs.writeFileSync(out, kept);
    assertErrorDoc(runCli(['diagram', '--mermaid', refused, '--out', out]), 1, 'arrows[0] has unknown key weight', 'a refused file over an existing --out');
    assertErrorDoc(runCli(['diagram', '--mermaid', good, '--out', out, '--no-open']), 2, noFlag, 'a refused invocation over an existing --out');
    assert(fs.readFileSync(out, 'utf8') === kept, 'a refused diagram --mermaid rewrote --out');
    assert(fs.readFileSync(good, 'utf8') === DIAGRAM_FIXTURE_TEXT, 'a refused diagram --mermaid changed the diagram file');
    assert(fs.lstatSync(linked).isSymbolicLink(), 'a refused diagram --mermaid replaced the link to the diagram file');
    assert(fs.readFileSync(other, 'utf8') === DIAGRAM_FIXTURE_TEXT && fs.lstatSync(otherLink).isSymbolicLink(), 'a refused comparison wrote over --against or its link');
    assertEqual(
      fs.readdirSync(dir).sort(),
      ['cited.diagram.json', 'folder', 'good.diagram.json', 'linked.diagram.json', 'other-link.diagram.json', 'other.diagram.json', 'out.mermaid.md', 'refused.diagram.json'],
      'files after the diagram --mermaid refusals',
    );
  })],
  ['cli: a diagram session serves the file under its root and prints one document when it ends', () => withTemp(async (dir) => {
    const repo = path.join(dir, 'repo');
    write(repo, 'a.txt', 'a\n');
    execFileSync('git', ['init', '-q'], { cwd: repo, stdio: 'ignore' });
    const fixture = diagramFixture();
    fixture.boxes[0].files = ['a.txt', 'server/cli.mjs'];
    const text = JSON.stringify(fixture);
    const file = write(repo, 'docs/d.diagram.json', text);
    const sessionArgs = (target, ...flags) => ['diagram', target, '--port', '0', '--token', TOKEN, '--no-open', ...flags];
    const server = spawnCli(sessionArgs(file));
    try {
      const url = await serverUrl(server);
      const port = Number(new URL(url).port);
      const headers = { host: `127.0.0.1:${port}`, 'x-atlas-token': TOKEN };
      assertEqual(server.stderr(), `atlas: ${url}\n  root:    ${repo}\n  diagram: ${file} (1 linked files)\n`, 'the diagram session stderr block');
      const served = await request(port, { target: '/api/diagram', headers });
      assertEqual([served.json.file, served.json.root], [file, repo], 'the served diagram file and root');
      assertEqual((await request(port, { headers })).json.files, ['a.txt'], 'the diagram session listing');
      fixture.boxes[1].label = 'the skill';
      const save = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: fixture } });
      assertEqual([save.status, save.json.ok], [200, true], 'a save through the diagram session');
      const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual(finish.json, { ok: true, status: 'finished' }, 'finish reply');
      const exit = await server.exited();
      assert(exit.code === 0, `the diagram session exited ${exit.code ?? exit.signal}: ${exit.stdout}`);
      assertEqual(JSON.parse(exit.stdout), { status: 'finished', file }, 'the diagram session document');
      assert(exit.stdout.endsWith('}\n') && !exit.stdout.endsWith('\n\n'), 'the diagram session document has not one trailing newline');
    } finally {
      server.child.kill('SIGKILL');
    }
    const savedText = DIAGRAM_FIXTURE_TEXT
      .replace('"files":["server/cli.mjs"]', '"files":["a.txt","server/cli.mjs"]')
      .replace('"label":"annotate skill"', '"label":"the skill"');
    assert(fs.readFileSync(file, 'utf8') === savedText, `the diagram file after a save is not its canonical text: ${fs.readFileSync(file, 'utf8')}`);
    assert(text !== savedText, 'the diagram file was canonical before its save');
    assertEqual(fs.readdirSync(repo).sort(), ['.git', 'a.txt', 'docs'], 'files under the root after a diagram session');
    assertEqual(fs.readdirSync(path.join(repo, 'docs')), ['d.diagram.json'], 'files beside the diagram after a diagram session');

    const plain = path.join(dir, 'plain');
    const loose = write(plain, 'x.diagram.json', DIAGRAM_FIXTURE_TEXT);
    assert(!isRepository(plain), `${plain} is inside a git repository`);
    const docs = path.join(repo, 'docs');
    for (const [args, root] of [[sessionArgs(loose), plain], [sessionArgs(file, '--root', docs), docs]]) {
      const run = spawnCli(args);
      try {
        const url = await serverUrl(run);
        assertEqual(run.stderr(), `atlas: ${url}\n  root:    ${root}\n  diagram: ${args[1]} (0 linked files)\n`, `the stderr block of ${args.join(' ')}`);
        run.child.kill('SIGTERM');
        const exit = await run.exited();
        assert(exit.code === 0, `${args.join(' ')} exited ${exit.code ?? exit.signal} on SIGTERM: ${exit.stdout}`);
        assertEqual(JSON.parse(exit.stdout), { status: 'interrupted', file: args[1] }, `the document of ${args.join(' ')} on SIGTERM`);
      } finally {
        run.child.kill('SIGKILL');
      }
    }
    assert(fs.readFileSync(loose, 'utf8') === DIAGRAM_FIXTURE_TEXT, 'a diagram session with no save changed the diagram file');
    assertEqual(fs.readdirSync(plain), ['x.diagram.json'], 'files beside a diagram no save touched');
  })],
  ['cli: a comparison session names both files, lists the union and writes nothing', () => withTemp(async (dir) => {
    const repo = path.join(dir, 'repo');
    for (const name of ['a.txt', 'b.txt', 'c.txt']) {
      write(repo, name, `${name}\n`);
    }
    execFileSync('git', ['init', '-q'], { cwd: repo, stdio: 'ignore' });
    const proposed = diagramOf({ boxes: [diagramBox('a', { files: ['a.txt', 'docs/current.diagram.json'] }), diagramBox('n', { files: ['c.txt'] })] });
    const current = diagramOf({ boxes: [diagramBox('a', { files: ['b.txt', 'docs/proposed.diagram.json', 'gone.txt'] })] });
    const proposedText = JSON.stringify(proposed);
    const currentText = JSON.stringify(current);
    const file = write(repo, 'docs/proposed.diagram.json', proposedText);
    const against = write(repo, 'docs/current.diagram.json', currentText);
    const sessionArgs = (target, other, ...flags) => ['diagram', target, '--against', other, '--port', '0', '--token', TOKEN, '--no-open', ...flags];
    const server = spawnCli(sessionArgs(file, against));
    try {
      const url = await serverUrl(server);
      const port = Number(new URL(url).port);
      const headers = { host: `127.0.0.1:${port}`, 'x-atlas-token': TOKEN };
      assertEqual(server.stderr(), `atlas: ${url}\n  root:    ${repo}\n  diagram: ${file} (3 linked files)\n  against: ${against}\n`, 'the comparison session stderr block');
      const served = await request(port, { target: '/api/diagram', headers });
      assertEqual(served.json, { file, root: repo, document: proposed, against: { file: against, document: current } }, 'the served comparison');
      assertEqual((await request(port, { headers })).json.files, ['a.txt', 'b.txt', 'c.txt'], 'the comparison listing: the union, neither diagram file');
      const save = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: proposed } });
      assertEqual([save.status, save.json], [404, { error: 'not found' }], 'a save in a comparison session');
      const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual(finish.json, { ok: true, status: 'finished' }, 'finish reply');
      const exit = await server.exited();
      assert(exit.code === 0, `the comparison session exited ${exit.code ?? exit.signal}: ${exit.stdout}`);
      assertEqual(JSON.parse(exit.stdout), { status: 'finished', file, against }, 'the comparison session document');
      assertEqual(Object.keys(JSON.parse(exit.stdout)), ['status', 'file', 'against'], 'the comparison session document key order');
    } finally {
      server.child.kill('SIGKILL');
    }
    assert(fs.readFileSync(file, 'utf8') === proposedText && fs.readFileSync(against, 'utf8') === currentText, 'a comparison session rewrote a diagram file');
    assertEqual(fs.readdirSync(path.join(repo, 'docs')).sort(), ['current.diagram.json', 'proposed.diagram.json'], 'files beside the compared diagrams');

    const plain = path.join(dir, 'plain');
    write(plain, 'x.txt', 'x\n');
    const loose = write(plain, 'p.diagram.json', JSON.stringify(diagramOf({ boxes: [diagramBox('a', { files: ['x.txt'] })] })));
    const elsewhere = write(dir, 'other/c.diagram.json', JSON.stringify(diagramOf({ boxes: [diagramBox('a', { files: ['y.txt'] })] })));
    write(path.join(dir, 'other'), 'y.txt', 'y\n');
    assert(!isRepository(plain), `${plain} is inside a git repository`);
    for (const [args, root, count] of [[sessionArgs(loose, elsewhere), plain, 1], [sessionArgs(loose, elsewhere, '--root', dir), dir, 0]]) {
      const run = spawnCli(args);
      try {
        const url = await serverUrl(run);
        assertEqual(run.stderr(), `atlas: ${url}\n  root:    ${root}\n  diagram: ${loose} (${count} linked files)\n  against: ${elsewhere}\n`, `the stderr block of ${args.join(' ')}`);
        run.child.kill('SIGTERM');
        const exit = await run.exited();
        assert(exit.code === 0, `${args.join(' ')} exited ${exit.code ?? exit.signal} on SIGTERM: ${exit.stdout}`);
        assertEqual(JSON.parse(exit.stdout), { status: 'interrupted', file: loose, against: elsewhere }, `the document of ${args.join(' ')} on SIGTERM`);
      } finally {
        run.child.kill('SIGKILL');
      }
    }
    assertEqual(
      [fs.readFileSync(loose, 'utf8'), fs.readFileSync(elsewhere, 'utf8')],
      [JSON.stringify(diagramOf({ boxes: [diagramBox('a', { files: ['x.txt'] })] })), JSON.stringify(diagramOf({ boxes: [diagramBox('a', { files: ['y.txt'] })] }))],
      'the compared files outside a repository after their sessions',
    );
    assertEqual(fs.readdirSync(plain).sort(), ['p.diagram.json', 'x.txt'], 'files beside a compared diagram outside a repository');
    assertEqual(fs.readdirSync(path.join(dir, 'other')).sort(), ['c.diagram.json', 'y.txt'], 'files beside the current diagram outside a repository');
  })],
  ['cli: diagram session refusals exit before binding a port', () => withTemp((dir) => {
    const good = write(dir, 'good.diagram.json', DIAGRAM_FIXTURE_TEXT);
    const unknown = diagramFixture();
    unknown.arrows[0].weight = 2;
    const refused = write(dir, 'refused.diagram.json', JSON.stringify(unknown));
    const invalid = runCli(['diagram', refused, '--port', '0', '--no-open']);
    assertErrorDoc(invalid, 1, `diagram ${refused}: arrows[0] has unknown key weight`, 'a diagram session on a refused file');
    assertEqual(invalid.stderr, '', 'stderr of a refused diagram session');
    assertErrorDoc(runCli(['diagram', good, '--root', good, '--port', '0', '--no-open']), 1, `root ${good} is not a directory`, '--root naming a file');
    const other = write(dir, 'other.diagram.json', DIAGRAM_FIXTURE_TEXT);
    const linked = path.join(dir, 'linked.diagram.json');
    fs.symlinkSync(good, linked);
    const missing = path.join(dir, 'missing.diagram.json');
    for (const [args, fragment] of [
      [['diagram', refused, '--against', good, '--port', '0', '--no-open'], `diagram ${refused}: arrows[0] has unknown key weight`],
      [['diagram', good, '--against', refused, '--port', '0', '--no-open'], `diagram ${refused}: arrows[0] has unknown key weight`],
      [['diagram', refused, '--against', missing, '--port', '0', '--no-open'], `diagram ${refused}: arrows[0] has unknown key weight`],
      [['diagram', good, '--against', missing, '--port', '0', '--no-open'], `diagram ${missing}: not found`],
      [['diagram', missing, '--against', good, '--port', '0', '--no-open'], `diagram ${missing}: not found`],
    ]) {
      const res = runCli(args);
      assertErrorDoc(res, 1, fragment, JSON.stringify(args));
      assertEqual(res.stderr, '', `stderr of ${JSON.stringify(args)}`);
    }
    for (const [args, fragment] of [
      [['diagram', '--check', good, '--against', other], '--check takes no flag but --root'],
      [['diagram', good, '--against=', '--no-open'], 'bad --against: empty'],
      [['diagram', good, '--against', good, '--no-open'], 'bad --against: same file as <file>'],
      [['diagram', good, '--against', path.relative(process.cwd(), good), '--no-open'], 'bad --against: same file as <file>'],
      [['diagram', good, '--against', linked, '--no-open'], 'bad --against: same file as <file>'],
      [['diagram', linked, '--against', good, '--no-open'], 'bad --against: same file as <file>'],
      [['diagram', '--mermaid', good, '--out', 'x', '--against', other, '--port', '0'], '--mermaid takes no flag but --root, --out and --against'],
      [['diagram', '--mermaid', good, '--out', 'x', '--against', good], 'bad --against: same file as <file>'],
      [['diagram', '--check', '--port', '0', good], '--check takes no flag but --root'],
      [['diagram', '--check', '--root', dir, '--no-open', good], '--check takes no flag but --root'],
      [['diagram', '--check', '--token', TOKEN, good], '--check takes no flag but --root'],
      [['diagram', good, good, '--no-open'], 'usage: cli.mjs diagram --check <file>'],
      [['diagram', '', '--no-open'], 'bad <file>: empty'],
      [['diagram', good, '--root', '', '--no-open'], 'bad --root: empty'],
      [['diagram', good, '--port', '70000', '--no-open'], 'bad --port 70000'],
      [['diagram', good, '--token', 'short', '--no-open'], 'bad --token'],
      [['diagram', good, '--scope', 'x', '--no-open'], "'--scope'"],
      [['diagram', good, '--out', 'x', '--no-open'], '--out belongs to --mermaid'],
      [['diagram', '--check', '--mermaid', good], '--check and --mermaid are exclusive'],
      [['diagram', '--mermaid', good, '--out', 'x', '--no-open'], '--mermaid takes no flag but --root, --out and --against'],
    ]) {
      assertErrorDoc(runCli(args), 2, fragment, JSON.stringify(args));
    }
    assert(fs.readFileSync(good, 'utf8') === DIAGRAM_FIXTURE_TEXT, 'a refused diagram session changed the file');
    assert(fs.readFileSync(other, 'utf8') === DIAGRAM_FIXTURE_TEXT && fs.lstatSync(linked).isSymbolicLink(), 'a refused comparison session changed a file');
    assertEqual(fs.readdirSync(dir).sort(), ['good.diagram.json', 'linked.diagram.json', 'other.diagram.json', 'refused.diagram.json'], 'files after the diagram session refusals');
  })],
  ['cli: --explorer-unavailable gives its reason as the candidates notice; its refusals write nothing', () => withTemp((dir) => {
    const root = path.join(dir, 'repo');
    fs.mkdirSync(root);
    measureFixture(root);
    const measurements = path.join(dir, 'measurements.json');
    const measured = runCli(['measure', '--root', root, '--scope', 'src', '--out', measurements, '--hotspots', path.join(dir, 'hotspots.tsv')]);
    assert(measured.status === 0, `measure exited ${measured.status}: ${measured.stdout}`);
    const roles = write(dir, 'roles.json', '{"src/a.ts": {"kind": "util", "role": "entry", "exports": ["a"], "mixes": []}}');
    const out = path.join(dir, 'overview.json');
    const assembled = runCli(['assemble', '--measurements', measurements, '--roles', roles, '--explorer-unavailable', ' candidates need the deepen plugin, which is not installed. ', '--out', out]);
    assertEqual(assembled.doc, { status: 'ok', out, files: 4, candidates: 0, dropped: 0, notices: 1 }, 'the assemble document');
    const overview = readOverview(out);
    assertEqual(overview.notices, ['No deepening candidates: candidates need the deepen plugin, which is not installed.'], 'the notice from the given reason');
    assertEqual([overview.files[0].kind, overview.files[0].role], ['util', 'entry'], 'roles merged beside the given reason');

    const bare = path.join(dir, 'bare.json');
    runCli(['assemble', '--measurements', measurements, '--explorer-unavailable', 'the explorer failed: it timed out', '--out', bare]);
    assertEqual(readOverview(bare).notices, [
      'File roles are unavailable: no roles file was given.',
      'No deepening candidates: the explorer failed: it timed out.',
    ], 'the notices without roles and with a given reason');

    const kept = fs.readFileSync(out, 'utf8');
    const explorer = write(dir, 'explorer.txt', 'notes: none\n');
    const missing = path.join(dir, 'missing.json');
    for (const [flags, fragment] of [
      [['--explorer-unavailable='], 'bad --explorer-unavailable: empty'],
      [['--explorer-unavailable', ' . '], 'bad --explorer-unavailable: empty'],
      [['--explorer-unavailable', 'one\ntwo'], 'bad --explorer-unavailable: not one line'],
      [['--explorer-unavailable', 'one\rtwo'], 'bad --explorer-unavailable: not one line'],
      [['--explorer', explorer, '--explorer-unavailable', 'gone'], '--explorer and --explorer-unavailable are exclusive'],
    ]) {
      for (const source of [measurements, missing]) {
        const args = ['assemble', '--measurements', source, ...flags, '--out', out];
        assertErrorDoc(runCli(args), 2, fragment, JSON.stringify(args));
        assert(fs.readFileSync(out, 'utf8') === kept, `${JSON.stringify(args)} rewrote --out`);
      }
    }
  })],
  ['cli: a run survives a submit and prints one document on finish', () => withTemp(async (dir) => {
    const root = path.join(dir, 'root');
    write(root, 'a.txt', 'a\n');
    const out = path.join(dir, 'notes.json');
    const annotateArgs = (file) => ['annotate', '--root', root, '--out', file, '--port', '0', '--token', TOKEN, '--no-open'];
    const server = spawnCli(annotateArgs(out));
    try {
      const url = await serverUrl(server);
      const port = Number(new URL(url).port);
      const headers = { host: `127.0.0.1:${port}`, 'x-atlas-token': TOKEN };
      const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [{ id: 'n1', anchor: { kind: 'scope' }, body: 'one' }] } });
      assertEqual(sent.json, { ok: true, round: 1 }, 'submit reply');
      const alive = await request(port, { headers });
      assert(alive.status === 200, `the session after a submit got ${alive.status}`);
      const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual(finish.json, { ok: true, status: 'finished' }, 'finish reply');
      const serverExit = await server.exited();
      assert(serverExit.code === 0, `the server exited ${serverExit.code ?? serverExit.signal}: ${serverExit.stdout}`);
      let doc = null;
      try {
        doc = JSON.parse(serverExit.stdout);
      } catch {
        throw new CaseFailure(`the server's stdout is not one JSON document: ${JSON.stringify(serverExit.stdout)}`);
      }
      assertEqual(doc, { status: 'finished', out, annotations: 1, rounds: 1, root, scope: [] }, 'result document');
    } finally {
      server.child.kill('SIGKILL');
    }
    const other = path.join(dir, 'other.json');
    const interrupted = spawnCli(annotateArgs(other));
    try {
      await serverUrl(interrupted);
      interrupted.child.kill('SIGTERM');
      const exit = await interrupted.exited();
      assert(exit.code === 0, `a SIGTERM run exited ${exit.code ?? exit.signal}: ${exit.stdout}`);
      assertEqual(JSON.parse(exit.stdout), { status: 'interrupted', out: other, annotations: 0, rounds: 0, root, scope: [] }, 'result document on SIGTERM');
    } finally {
      interrupted.child.kill('SIGKILL');
    }
  })],
  ['cli: resume and scope refusals write nothing', () => withTemp((dir) => {
    const root = path.join(dir, 'root');
    write(root, 'a.txt', 'a\n');
    const out = path.join(dir, 'notes.json');
    const args = ['annotate', '--root', root, '--out', out, '--port', '0', '--no-open'];
    for (const [content, fragment] of [
      ['{', 'is not valid JSON'],
      ['{"annotations": 1}', 'no annotations array'],
      ['{"annotations":[{"anchor":{"kind":"scope"},"body":"ok"},{"anchor":{"kind":"bogus"},"body":"x"}]}', '1 of 2 notes are malformed (indices 1)'],
    ]) {
      fs.writeFileSync(out, content);
      assertErrorDoc(runCli(args), 1, fragment, `--out holding ${content.slice(0, 24)}`);
      assert(fs.readFileSync(out).equals(Buffer.from(content)), `--out holding ${content.slice(0, 24)} was rewritten`);
    }
    const resumedScope = '{"annotations": [], "scope": ["../outside"]}';
    fs.writeFileSync(out, resumedScope);
    assertErrorDoc(runCli(args), 2, 'is outside', 'a resumed scope outside the root');
    assert(fs.readFileSync(out).equals(Buffer.from(resumedScope)), 'a resumed scope outside the root rewrote --out');
    fs.rmSync(out);
    assertErrorDoc(runCli(['annotate', '--root', root, '--scope', '../outside', '--port', '0', '--no-open']), 2, 'is outside', 'a scope outside the root');
    assertEqual(fs.readdirSync(root), ['a.txt'], 'files under the root after the refusals');
    assertErrorDoc(runCli(['--self-test', 'extra']), 2, 'usage: cli.mjs annotate', '--self-test with another argument');
  })],
  ['cli: overview refusals write nothing', () => withTemp((dir) => {
    const root = path.join(dir, 'root');
    write(root, 'a.txt', 'a\n');
    const out = path.join(dir, 'notes.json');
    const notes = '{"annotations": []}';
    fs.writeFileSync(out, notes);
    const args = (overview) => ['annotate', '--root', root, '--out', out, '--overview', overview, '--port', '0', '--no-open'];
    for (const [name, content, fragment] of [
      ['missing.json', null, 'missing.json: not found'],
      ['broken.json', '{', 'broken.json: not valid JSON'],
      ['shape.json', JSON.stringify({ ...overviewFixture(root), version: 2 }), 'shape.json: version is not the number 1'],
    ]) {
      const overview = path.join(dir, name);
      if (content !== null) {
        fs.writeFileSync(overview, content);
      }
      assertErrorDoc(runCli(args(overview)), 1, fragment, `--overview ${name}`);
      assert(fs.readFileSync(out).equals(Buffer.from(notes)), `--overview ${name} rewrote --out`);
    }
    assertErrorDoc(runCli(['annotate', '--root', root, '--out', out, '--overview=', '--port', '0', '--no-open']), 2, 'bad --overview: empty', 'an empty --overview');
    assertErrorDoc(runCli(['annotate', '--root', root, '--out', out, '--port', '0', '--no-open', '--overview']), 2, 'usage: cli.mjs annotate', '--overview with no value');
    assert(fs.readFileSync(out).equals(Buffer.from(notes)), 'a bad --overview invocation rewrote --out');
    fs.rmSync(out);
    assertErrorDoc(runCli(['annotate', '--root', root, '--overview', path.join(dir, 'broken.json'), '--port', '0', '--no-open']), 1, 'not valid JSON', 'a fresh run with a bad overview');
    assertEqual(fs.readdirSync(root), ['a.txt'], 'files under the root after the overview refusals');
  })],
  ['cli: an overview run serves the document and keeps it out of the listing', () => withTemp(async (dir) => {
    const root = path.join(dir, 'root');
    write(root, 'a.txt', 'a\n');
    const overviewFile = write(root, 'claudedocs/atlas/notes.overview.json', JSON.stringify(overviewFixture(root)));
    const out = path.join(dir, 'notes.json');
    const server = spawnCli(['annotate', '--root', root, '--out', out, '--overview', overviewFile, '--port', '0', '--token', TOKEN, '--no-open']);
    try {
      const url = await serverUrl(server);
      const port = Number(new URL(url).port);
      const headers = { host: `127.0.0.1:${port}`, 'x-atlas-token': TOKEN };
      const served = await request(port, { target: '/api/overview', headers });
      assert(served.status === 200, `the overview route got ${served.status}`);
      assertEqual(served.json, expectedOverview(root), 'the served overview');
      assertEqual((await request(port, { headers })).json.files, ['a.txt'], 'listing on an overview run');
      const notes = [
        { id: 'n1', anchor: { kind: 'scope' }, body: 'one' },
        { id: 'c1', anchor: { kind: 'candidate', name: 'split-parsing' }, body: 'take it' },
      ];
      const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: notes } });
      assertEqual(sent.json, { ok: true, round: 1 }, 'submit reply');
      const stored = JSON.parse(fs.readFileSync(out, 'utf8')).annotations.map((a) => [a.id, a.anchor, a.round]);
      assertEqual(stored, [['n1', { kind: 'scope' }, 1], ['c1', { kind: 'candidate', name: 'split-parsing' }, 1]], 'notes file after a submit with a candidate note');
      const replied = await request(port, { method: 'POST', target: '/api/reply', headers, body: { round: 1, replies: [{ id: 'n1', body: 'noted' }] } });
      assertEqual(replied.json, { ok: true, replied: 1 }, 'reply answer');
      assertEqual((await request(port, { headers })).json.files, ['a.txt'], 'listing after a reply on an overview run');
      const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
      assertEqual(finish.json, { ok: true, status: 'finished' }, 'finish reply');
      const exit = await server.exited();
      assert(exit.code === 0, `the server exited ${exit.code ?? exit.signal}: ${exit.stdout}`);
      assertEqual(JSON.parse(exit.stdout), { status: 'finished', out, annotations: 2, rounds: 1, root, scope: [] }, 'result document on an overview run');
    } finally {
      server.child.kill('SIGKILL');
    }
  })],
  ['cli: a diagram run lists its linked files, takes box notes and reopens its diagram on resume', () => withTemp(async (dir) => {
    const root = path.join(dir, 'root');
    write(root, 'src/a.js', 'a\n');
    write(root, 'src/b.js', 'b\n');
    const diagramFile = write(root, 'docs/d.diagram.json', JSON.stringify(NOTE_DIAGRAM));
    const emptyFile = write(dir, 'empty.diagram.json', JSON.stringify({ groups: [], boxes: [], arrows: [], walkthroughs: [] }));
    const out = path.join(dir, 'notes.json');
    const live = async (args, fn) => {
      const server = spawnCli(['annotate', ...args, '--port', '0', '--token', TOKEN, '--no-open']);
      try {
        const url = await serverUrl(server);
        const port = Number(new URL(url).port);
        const headers = { host: `127.0.0.1:${port}`, 'x-atlas-token': TOKEN };
        await fn({ port, headers, stderr: server.stderr });
        const finish = await request(port, { method: 'POST', target: '/api/finish', headers });
        assertEqual(finish.json, { ok: true, status: 'finished' }, 'finish reply');
        const exit = await server.exited();
        assert(exit.code === 0, `the server exited ${exit.code ?? exit.signal}: ${exit.stdout}`);
        return JSON.parse(exit.stdout);
      } finally {
        server.child.kill('SIGKILL');
      }
    };

    let redrawnDocument = null;
    let unsentDocument = null;
    const first = await live(['--root', root, '--out', out, '--diagram', diagramFile], async ({ port, headers, stderr }) => {
      assert(stderr().includes('  scope: diagram links (1 files)\n'), `the scope line of a diagram run: ${stderr()}`);
      assert(stderr().includes(`  diagram: ${diagramFile}\n`), `the diagram line: ${stderr()}`);
      assertEqual((await request(port, { headers })).json.files, ['src/a.js'], 'listing of a diagram run with no scope');
      const served = await request(port, { target: '/api/diagram', headers });
      assertEqual([served.status, served.json.file, served.json.root], [200, diagramFile, root], 'the diagram route of a diagram run');
      const save = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: NOTE_DIAGRAM } });
      assert(save.status === 200, `a diagram save on a diagram run got ${save.status}`);
      const boxNote = { id: 'b1', anchor: { kind: 'box', id: 'cli' }, body: 'split it' };
      const put = await request(port, { method: 'PUT', target: '/api/session', headers, body: { annotations: [boxNote] } });
      assert(put.status === 200, `a box note on a diagram run got ${put.status}`);
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).diagram, diagramFile, 'the diagram the notes file records');
      const renamed = structuredClone(NOTE_DIAGRAM);
      renamed.boxes[0].label = 'server';
      const edit = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: renamed } });
      assert(edit.status === 200, `an edit on a diagram run got ${edit.status}`);
      const sent = await request(port, { method: 'POST', target: '/api/submit', headers, body: { annotations: [boxNote] } });
      assertEqual(sent.json, { ok: true, round: 1 }, 'the Send of a diagram run');
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).rounds[0].changes, [{ op: 'rename-box', id: 'cli', was: 'cli.mjs', now: 'server' }], 'the changes a diagram run records');
      const locked = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: NOTE_DIAGRAM } });
      assertEqual([locked.status, locked.json], [409, { error: 'a round is out' }], 'a save on a diagram run while the round is out');
      const redraw = { ...renamed, boxes: [...renamed.boxes, { id: 'agent', label: 'Agent box', kind: 'agent', files: [] }] };
      fs.writeFileSync(diagramFile, JSON.stringify(redraw));
      const replied = await request(port, { method: 'POST', target: '/api/reply', headers, body: { round: 1, overall: 'redrew' } });
      assertEqual(replied.json, { ok: true, replied: 0 }, 'the reply over a redraw on a diagram run');
      const redrawn = (await request(port, { target: '/api/diagram', headers })).json;
      assertEqual(redrawn.document.boxes.map((box) => box.id), ['cli', 'skill', 'shared', 'agent'], 'the boxes served after the redraw');
      assertEqual(redrawn.baseline, redrawn.document, 'the baseline after the redraw');
      const unsentEdit = structuredClone(redrawn.document);
      unsentEdit.boxes = unsentEdit.boxes.filter((box) => box.id !== 'agent');
      const kept = await request(port, { method: 'PUT', target: '/api/diagram', headers, body: { document: unsentEdit } });
      assert(kept.status === 200, `an edit after the reply got ${kept.status}`);
      redrawnDocument = redrawn.document;
      unsentDocument = (await request(port, { target: '/api/diagram', headers })).json.document;
    });
    assertEqual(first, { status: 'finished', out, annotations: 1, rounds: 1, root, scope: [] }, 'result document of a diagram run');

    await live(['--out', out, '--scope', '.'], async ({ port, headers, stderr }) => {
      assert(stderr().includes('  scope: . (2 files)\n') && stderr().includes(`  diagram: ${diagramFile}\n`), `the stderr block of a resumed diagram run: ${stderr()}`);
      const data = (await request(port, { headers })).json;
      assertEqual(data.files, ['src/a.js', 'src/b.js'], 'listing of a resumed diagram run over a scope, without the diagram files');
      assertEqual(data.session.annotations.map((a) => a.anchor), [{ kind: 'box', id: 'cli', label: 'cli.mjs' }], 'the box note after a resume');
      const reopened = (await request(port, { target: '/api/diagram', headers })).json;
      assertEqual(reopened.file, diagramFile, 'the diagram a resume reopens');
      assertEqual([reopened.document, reopened.baseline], [unsentDocument, redrawnDocument], 'the document and recorded baseline a resume serves');
      const changed = await request(port, { method: 'POST', target: '/api/submit', headers, body: {} });
      assertEqual(changed.json, { ok: true, round: 2 }, 'the Send of the unsent edit after a resume');
      assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).rounds[1].changes, [{ op: 'remove-box', id: 'agent', label: 'Agent box' }], 'the changes of an edit saved before the resume');
      assertEqual((await request(port, { method: 'POST', target: '/api/reply', headers, body: { round: 2, overall: 'kept it' } })).json, { ok: true, replied: 0 }, 'the reply closing round 2');
    });

    const recorded = JSON.parse(fs.readFileSync(out, 'utf8'));
    fs.writeFileSync(out, `${JSON.stringify({ ...recorded, diagram: path.relative(process.cwd(), diagramFile) }, null, 2)}\n`);
    await live(['--out', out, '--scope', '.'], async ({ port, headers, stderr }) => {
      assert(stderr().includes(`  diagram: ${diagramFile}\n`), `the diagram line of a resume recording a relative diagram: ${stderr()}`);
      assertEqual((await request(port, { headers })).json.files, ['src/a.js', 'src/b.js'], 'listing of a resume recording a relative diagram, without the diagram file');
      assertEqual((await request(port, { target: '/api/diagram', headers })).json.file, diagramFile, 'the diagram route of a resume recording a relative diagram');
    });
    assertEqual(JSON.parse(fs.readFileSync(out, 'utf8')).diagram, diagramFile, 'the diagram path a resume records, made absolute');

    await live(['--root', root, '--out', path.join(dir, 'empty.json'), '--diagram', emptyFile], async ({ port, headers, stderr }) => {
      assert(stderr().includes('  scope: diagram links (0 files)\n'), `the scope line of a diagram with no links: ${stderr()}`);
      assertEqual((await request(port, { headers })).json.files, [], 'listing of a diagram with no links');
    });

    const notes = fs.readFileSync(out);
    fs.rmSync(diagramFile);
    assertErrorDoc(runCli(['annotate', '--out', out, '--port', '0', '--no-open']), 1, `diagram ${diagramFile}: not found`, 'a resume whose diagram was deleted');
    assert(fs.readFileSync(out).equals(notes), 'a refused resume rewrote --out');
    assertErrorDoc(runCli(['annotate', '--root', root, '--out', out, '--diagram=', '--port', '0', '--no-open']), 2, 'bad --diagram: empty', 'an empty --diagram');
    const broken = write(dir, 'broken.diagram.json', '{');
    const refused = runCli(['annotate', '--root', root, '--out', path.join(dir, 'fresh.json'), '--diagram', broken, '--port', '0', '--no-open']);
    assertErrorDoc(refused, 1, `diagram ${broken}: not valid JSON`, 'a fresh run with an invalid diagram');
    assert(!refused.stderr.includes('atlas: http'), `a refused diagram bound a port: ${refused.stderr}`);
    assert(!fs.existsSync(path.join(dir, 'fresh.json')), 'a refused diagram wrote --out');
  })],
  ['maps.mjs starts a run: the root, the folder, the intent documents, the graph at the best depth and the code it does not read', () => withTemp((root) => {
    const { started, dir, read } = mapsFixture(root);
    assertEqual(started.lines.slice(0, 3), [`root ${root}`, `dir ${dir}`, 'intent: README.md, docs/adr/0001-files.md'], 'the opening lines, without a closed document');
    assert(started.lines.includes('depth 2: 3 modules, 3 edges, 1 cycles; left out 0 test files, 0 outside sites'), `the depth with the most modules: ${started.text}`);
    assert(started.lines.includes('edge src/cli -> src/orders | 1') && started.lines.includes('cycle src/orders, src/prices'), `an edge and the cycle: ${started.text}`);
    assertEqual(started.lines.at(-1), 'not read by the graph: jobs/report.py', 'the code of another language, tests left out');
    assertEqual(JSON.parse(read('graph.json')).collapsed.depth, 2, 'the kept graph');
    assertEqual(fs.readdirSync(dir).sort(), ['fold.json', 'graph.json', 'run.json'], 'one graph file');
    assertEqual(runMaps(root, 'start', 'src/$HOME'), { status: 1, lines: ['path not usable in a command: src/$HOME'], text: 'path not usable in a command: src/$HOME\n' }, 'a path a command cannot hold');
    const outside = runMaps(root, 'start', '..');
    assert(outside.status === 2 && outside.text.includes(`is outside ${root}`), `a path outside the root: ${outside.text}`);
    const scoped = runMaps(root, 'start', 'src/orders', 'src/prices');
    assert(scoped.text.includes('module src/orders') && !scoped.text.includes('module src/cli'), `a scope: ${scoped.text}`);
  })],

  ['maps.mjs keeps the first depth when it already has more than twenty modules, and says why there is no graph', async () => {
    await withTemp((root) => {
      const many = Object.fromEntries(Array.from({ length: 22 }, (_, i) => [`src/m${i}/deep/index.js`, 'export {};\n']));
      const { started } = mapsFixture(root, { files: { ...many, 'src/m0/other/index.js': 'export {};\n' }, paths: ['src'] });
      assert(started.text.includes('depth 2: 22 modules'), `more than twenty at the first depth: ${started.text}`);
    });
    await withTemp((root) => {
      const { started, dir } = mapsFixture(root, { inGit: false, files: { 'app/main.py': 'pass\n' } });
      assert(started.lines.includes('no import graph: no JavaScript or TypeScript here') && started.lines.includes('intent: none found'), `no script: ${started.text}`);
      assert(!fs.existsSync(path.join(dir, 'graph.json')), 'a graph file without a graph');
    });
    await withTemp((root) => {
      const { started } = mapsFixture(root, { files: { 'test/a.test.js': 'export {};\n' } });
      assert(started.lines.includes('no import graph: every JavaScript or TypeScript file here is a test file'), `tests only: ${started.text}`);
    });
  }],

  ['maps.mjs names every intent document, and every folder of code the graph does not read', () => withTemp((root) => {
    const numbered = (count, name) => Object.fromEntries(Array.from({ length: count }, (_, i) => [name(String(i + 1).padStart(2, '0')), 'x\n']));
    const { started } = mapsFixture(root, { files: { 'src/a/a.js': 'export {};\n', ...numbered(40, (i) => `docs/adr/${i}.md`), 'docs/decisions/layers.md': 'x\n', ...numbered(45, (i) => `api/m${i}.py`), 'jobs/nightly.py': 'pass\n', 'run.py': 'pass\n' } });
    const intent = started.lines.find((line) => line.startsWith('intent: '));
    assertEqual(intent.slice('intent: '.length).split(', ').filter((name) => name.startsWith('docs/')).length, 41, 'the intent documents');
    assert(intent.includes('docs/decisions/layers.md'), `the last document: ${intent}`);
    assertEqual(started.lines.at(-1), 'not read by the graph: api/ (45 files), jobs/ (1 file), ./ (1 file)', 'a long list, by folder');
  })],

  ['maps.mjs draws the map from the graph and the fold file, names what is unfinished and writes nothing it refuses', () => withTemp((root) => {
    const { put, run, diagram, dir } = mapsFixture(root);
    put('fold.json', { ...MAPS_FOLD, arrows: MAPS_FOLD.arrows.slice(0, 1).concat({ from: 'orders', to: 'prices', label: 'asks', why: 'A price.' }) });
    assertEqual(run('map').lines, [
      'module-map: passes the check, 0 groups, 4 boxes, 4 arrows, 1 walkthroughs',
      'unfinished: prices -> orders (1) needs a label and a why in arrows',
      'cycle Orders, Prices | unfinished: name all of them in the why of orders -> prices and prices -> orders',
    ], 'an unfinished map');
    put('fold.json', MAPS_FOLD);
    put('context.diagram.json', { boxes: [{ id: 'shop', label: 'Shop', kind: 'process', files: ['src/cli/main.js'] }, { id: 'clerk', label: 'Clerk', kind: 'actor' }] });
    const finished = run('map', '--facts');
    assertEqual(finished.lines.slice(0, 3), ['module-map: passes the check, 0 groups, 4 boxes, 4 arrows, 1 walkthroughs', 'context: passes the check, 0 groups, 2 boxes, 0 arrows, 0 walkthroughs', 'cycle Orders, Prices'], 'a finished map, and a context that names only what it holds');
    assert(finished.lines.includes('| Orders | 1 | 2 | 1 | 2 | 1 | Orders, Prices |'), `the facts table: ${finished.text}`);
    const [derived, , , relation] = diagram('module-map').arrows;
    assertEqual([derived.basis, derived.count, derived.evidence], ['derived', 1, [{ file: 'src/cli/main.js', line: 1 }]], 'an arrow of the graph');
    assertEqual([relation.id, relation.basis, relation.count], ['cli-to-report', 'asserted', undefined], 'a relation with evidence');
    assert(run('check').status === 0 && runCli(['diagram', '--check', '--root', root, path.join(dir, 'context.diagram.json')]).doc.canonical, 'the context in canonical form');

    const drawn = JSON.stringify(diagram('module-map'));
    const refused = (fold, problem) => {
      put('fold.json', { ...MAPS_FOLD, ...fold });
      const result = run('map');
      assert(result.status === 1 && result.text.includes(problem), `expected ${problem}: ${result.text}`);
      assertEqual(JSON.stringify(diagram('module-map')), drawn, `the map after ${problem}`);
    };
    refused({ boxes: MAPS_FOLD.boxes.slice(1) }, 'module "src/cli" is in no box');
    refused({ boxes: [...MAPS_FOLD.boxes.slice(0, 3), { ...MAPS_FOLD.boxes[3], files: ['jobs/none.py'] }] }, 'box "report": no file "jobs/none.py"');
    refused({ relations: [{ ...MAPS_FOLD.relations[0], evidence: [{ file: 'src/cli/main.js', line: 9 }] }] }, 'line 9 is past the end of src/cli/main.js');
    refused({ relations: [{ from: 'cli', to: 'orders', label: 'tells', why: 'x' }] }, 'relation cli-to-orders: an arrow has that id');
    refused({ walkthroughs: [{ name: 'x', steps: [{ arrows: ['none'], text: 'x' }] }] }, 'names no arrow none');
    assert(fs.existsSync(path.join(dir, 'facts.md')), 'the facts table of the finished map');
    assertEqual([run('map', '--facts').status, fs.existsSync(path.join(dir, 'facts.md'))], [1, false], 'the facts table after a map that failed');

    put('fold.json', MAPS_FOLD);
    write(root, 'src/prices/prices.js', "export const price = () => 1;\n");
    put('fold.json', { ...MAPS_FOLD, arrows: MAPS_FOLD.arrows.slice(0, 2) });
    write(root, 'src/orders/orders.js', "\n\nimport { price } from '../prices/prices.js';\nexport const place = () => price();\n");
    write(root, 'src/cli/main.js', "import { place } from '../orders/orders.js'; place();\n");
    put('fold.json', { ...MAPS_FOLD, arrows: MAPS_FOLD.arrows.slice(0, 2), relations: [] });
    assertEqual(run('map').lines[0], 'module-map: passes the check, 0 groups, 4 boxes, 3 arrows, 1 walkthroughs', 'lines that still exist need no new graph');
    write(root, 'src/prices/prices.js', '');
    assertEqual(run('map').lines[0], 'the code changed since the graph was made, so it was made again', 'a graph whose lines are gone');
  })],

  ['maps.mjs draws code no graph covers from its files and relations alone', () => withTemp((root) => {
    const fold = { boxes: [{ id: 'main', label: 'Main', kind: 'process', files: ['app/main.py'] }, { id: 'text', label: 'Text', kind: 'module', files: ['app/text.py'] }], relations: [{ from: 'main', to: 'text', label: 'calls', why: 'It prints.' }] };
    const { put, run, diagram } = mapsFixture(root, { inGit: false, files: { 'app/main.py': 'pass\n', 'app/text.py': 'pass\n' }, fold });
    assertEqual(run('map', '--facts').lines[0], 'module-map: passes the check, 0 groups, 2 boxes, 1 arrows, 0 walkthroughs', 'a map without a graph');
    assertEqual(diagram('module-map').arrows[0].basis, 'inferred', 'a relation without evidence');
    put('fold.json', { ...fold, arrows: [{ from: 'main', to: 'text' }], boxes: [{ ...fold.boxes[0], modules: ['app'] }, fold.boxes[1]] });
    assertEqual(run('map').lines, ['box "main": there is no graph, so list its files', 'arrows: there is no graph, so each arrow is a relation'], 'a fold file that expects a graph');
    put('fold.json', { boxes: Array.from({ length: 21 }, (_, i) => ({ id: `b${i}`, label: `B${i}`, kind: 'concept' })) });
    assertEqual(run('map').lines, ['21 boxes: a module map has twenty at most, fold further'], 'twenty-one boxes without a graph');
  })],

  ['maps.mjs applies a proposal to a copy of the map and lists what changed', () => withTemp((root) => {
    const { put, read, run, diagram, dir } = mapsFixture(root, { fold: { ...MAPS_FOLD, walkthroughs: undefined } });
    run('map');
    const current = diagram('module-map');
    put('proposal.json', {
      add_boxes: [{ id: 'money', label: 'Money', kind: 'module', files: ['src/prices/prices.js'] }],
      change_boxes: [{ id: 'orders', label: 'Sales' }],
      remove_boxes: ['report'],
      add_arrows: [{ from: 'cli', to: 'money', label: 'asks', why: 'One sign.' }],
      change_arrows: [{ id: 'orders-to-prices', to: 'money', label: 'asks', why: 'One sign.' }],
      remove_arrows: ['prices-to-orders'],
    });
    const result = run('proposal');
    assertEqual(result.lines[0], 'proposal: passes the check, 0 groups, 4 boxes, 3 arrows, 0 walkthroughs', 'the proposal');
    assert(result.text.includes('"op":"rename-box","id":"orders"') && result.text.includes('"op":"remove-box","id":"report"') && result.text.includes('"op":"add-box","id":"money"'), `the changes: ${result.text}`);
    const { boxes, arrows } = diagram('proposal');
    assertEqual(boxes.find(({ id }) => id === 'prices').files, [], 'a file moved out of its box');
    assertEqual(arrows.find(({ id }) => id === 'cli-to-orders'), current.arrows.find(({ id }) => id === 'cli-to-orders'), 'an arrow the proposal leaves alone');
    assertEqual(arrows.filter(({ basis }) => basis === 'inferred').map(({ id, evidence }) => [id, evidence]), [['orders-to-prices', undefined], ['cli-to-money', undefined]], 'new and redirected arrows are beliefs');
    assertEqual(diagram('module-map'), current, 'the current map');
    put('proposal.json', { change_boxes: [{ id: 'none', label: 'x' }] });
    assertEqual(run('proposal').lines, ['change_boxes "none": the current map has none'], 'a change of a box that is not there');
    put('proposal.json', { change_boxes: [{ id: 'orders', files: ['src/orders/orders.js'] }] });
    assertEqual(run('proposal').lines.at(-1), 'no changes: the proposal changes nothing drawn', 'a proposal that draws nothing new');

    const drawnFiles = ['proposal.diagram.json', 'comparison.mermaid.md'];
    const left = () => drawnFiles.filter((name) => fs.existsSync(path.join(dir, name)));
    const passesAgain = () => {
      put('proposal.json', { change_boxes: [{ id: 'orders', label: 'Sales' }] });
      run('proposal');
      put('fit.md', '# Fit\n');
      run('write-up');
      assertEqual(left(), drawnFiles, 'a proposal that passed and its comparison');
      assert(read('fit.md').includes('### Comparison'), 'the comparison in the write-up');
    };
    passesAgain();
    put('proposal.json', { change_boxes: [{ id: 'none', label: 'x' }] });
    assertEqual([run('proposal').status, left()], [1, []], 'the files of an earlier proposal after a failed one');
    run('write-up');
    assert(!read('fit.md').includes('## Diagrams in Mermaid'), 'the write-up after a failed proposal');
    assert(!run('keep').text.includes('-proposal-'), 'the kept copies after a failed proposal');
    passesAgain();
    put('fold.json', { boxes: [] });
    assertEqual([run('map').status, left()], [1, []], 'the files of a proposal once its map is drawn again');
  })],

  ['maps.mjs completes a write-up with its date and revision, the facts table and the compiled diagrams, and again without change', () => withTemp(async (root) => {
    const { put, read, run, dir } = mapsFixture(root);
    run('map', '--facts');
    put('architecture.md', '# Shop\n\n## Facts\n\n[facts]\n\n## Could not establish\n\nnone\n');
    const first = run('write-up');
    const text = read('architecture.md');
    assert(/^Drawn \d{4}-\d{2}-\d{2} at revision [0-9a-f]{7}\n\n# Shop\n/.test(text), `the first line: ${text.slice(0, 80)}`);
    assertEqual(first.lines[1], 'Module map and scenarios: compiled to Mermaid', 'the compiled view');
    assert(text.includes(read('facts.md').trim()) && !text.includes('[facts]'), 'the facts table in its place');
    assert(text.includes('\n## Diagrams in Mermaid\n\n### Module map and scenarios\n\n```mermaid\n') && text.endsWith('```\n'), 'the last section');
    run('write-up');
    assertEqual(read('architecture.md'), text, 'a second run');
    put('architecture.md', '# Shop\n');
    assert(run('write-up').text.includes('the write-up holds no facts table'), 'a write-up without the facts line');
    write(root, 'notes.txt', 'new\n');
    put('architecture.md', '# Shop\n');
    run('write-up');
    assert(read('architecture.md').split('\n')[0].endsWith(', with uncommitted changes'), 'a changed project');
    fs.writeFileSync(path.join(dir, 'module-map.diagram.json'), '{');
    assert(run('write-up').text.includes('Module map and scenarios: no Mermaid copy, diagram '), 'a diagram that does not compile');
    await withTemp((other) => {
      const plain = mapsFixture(other, { inGit: false });
      plain.put('new.md', 'No code yet.\n');
      assert(/^Drawn \d{4}-\d{2}-\d{2}, no git revision\n\nNo code yet\.\n$/.test((plain.run('write-up'), plain.read('new.md'))), 'outside git');
    });
  })],

  ['maps.mjs keeps copies under their names, points the kept write-up at them and refuses a path it cannot use', () => withTemp((root) => {
    const { put, run, dir } = mapsFixture(root, { paths: ['src'] });
    put('fold.json', { ...MAPS_FOLD, boxes: MAPS_FOLD.boxes.slice(0, 3), relations: [] });
    run('map', '--facts');
    put('architecture.md', `Map: ${dir}/module-map.diagram.json and claudedocs/atlas/${path.basename(dir)}/module-map.diagram.json\n\n[facts]\n`);
    assertEqual(run('keep').lines, ['architecture.md has no first line yet: finish the write-up first'], 'an unfinished write-up');
    run('write-up');
    for (const target of ['../x.md', '/x.md', 'docs/$x.md']) {
      assertEqual(run('keep', `write-up=${target}`).lines, [`path not usable: ${target}`], `the path ${target}`);
    }
    assert(!fs.existsSync(path.join(root, 'docs/diagrams')), 'a refused path copied something');
    const map = path.join(dir, 'module-map.diagram.json');
    fs.writeFileSync(map, fs.readFileSync(map, 'utf8').replace('"label":"Orders"', '"label":"Sales"'));
    const kept = run('keep');
    const [diagram, text] = [/kept (docs\/diagrams\/src-module-map-[\d-]+-[0-9a-f]{7}\.diagram\.json)/, /kept (docs\/design\/src-[\d-]+-[0-9a-f]{7}\.md)/].map((pattern) => pattern.exec(kept.text)?.[1]);
    assertEqual(kept.lines.at(-1), `git -C "${root}" add "${diagram}" "${text}"`, 'the next step');
    assert(kept.lines.includes('renamed in the viewer: "Orders" is now "Sales"'), `the rename: ${kept.text}`);
    const copy = fs.readFileSync(path.join(root, text), 'utf8');
    assert(copy.includes(`Map: ${diagram} and ${diagram}\n`) && copy.includes('["Sales"]'), 'the kept write-up');
    assertEqual(run('keep').lines, [`exists already: ${diagram}`, `exists already: ${text}`], 'a second time');
    assertEqual(run('keep', '--overwrite').status, 0, 'overwriting');
    assert(run('keep', 'module-map=docs/map.json').lines.includes('kept docs/map.json') && run('keep', 'poster').status === 1, 'one part under a path of its own');
    fs.writeFileSync(map, '{');
    assertEqual([run('keep', 'write-up=docs/broken.md').status, fs.existsSync(path.join(root, 'docs/broken.md'))], [1, false], 'nothing is copied when the map cannot be read');
    fs.rmSync(map);
    const alone = run('keep', 'write-up=docs/alone.md');
    assertEqual([alone.status, alone.lines], [0, ['kept docs/alone.md', `git -C "${root}" add "docs/alone.md"`]], 'a write-up without a map');
  })],
];

/** Run every case; return the document, or throw a RunError naming the first failure. */
export async function runSelfTest() {
  // Git reads these from the environment; a hook or a contributor's shell must not point the
  // listing cases at another repository or another configuration.
  for (const name of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE', 'GIT_CEILING_DIRECTORIES']) {
    delete process.env[name];
  }
  process.env.GIT_CONFIG_NOSYSTEM = '1';
  process.env.GIT_CONFIG_GLOBAL = os.devNull;
  for (const [name, fn] of CASES) {
    try {
      await fn();
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      throw new RunError(`self-test: ${name} — ${detail}`, 1);
    }
  }
  return { cases: CASES.length, ok: true };
}
