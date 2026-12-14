#!/usr/bin/env node
// atlas annotation server: `cli.mjs`.
//
// Usage:
//   cli.mjs annotate --root <abs-dir> [--scope <path>]... [--out <abs-file>] [--overview <file>] [--diagram <file>] [--port <n>] [--token <hex>] [--no-open]
//   cli.mjs wait <url> [--after <n>]
//   cli.mjs measure --root <dir> [--scope <path>]... --out <file> --hotspots <file>
//   cli.mjs graph --root <dir> [--scope <path>]... --out <file> [--depth <n>]
//   cli.mjs assemble --measurements <file> [--roles <file>] [--explorer <file> | --explorer-unavailable <reason>] --out <file>
//   cli.mjs fold --graph <file> --fold <file> --out <file>
//   cli.mjs facts --root <dir> [--scope <path>]... --diagram <file> --out <file>
//   cli.mjs fit --graph <file> --sites <file>
//   cli.mjs diagram --check <file> [--root <dir>]
//   cli.mjs diagram --mermaid <file> --out <file> [--against <file>] [--root <dir>]
//   cli.mjs diagram <file> [--root <dir>] [--port <n>] [--token <hex>] [--no-open]
//   cli.mjs diagram <file> --against <file> [--root <dir>] [--port <n>] [--token <hex>] [--no-open]
//   cli.mjs --self-test
//
// `annotate` serves a read-only code viewer for the files under the scope paths and collects
// the human's annotations over a run of rounds. The notes file named by --out is rewritten
// on every change (status `draft`). Each Send ends a round: the unsent notes are stamped with
// the round number and the server keeps serving on the same port with the same token. The run
// ends on Finish, Cancel or SIGINT/SIGTERM; then the notes file takes its final status, one
// JSON result document is printed on stdout, and the process exits.
// If --out already exists, its annotations and rounds are loaded so a review can resume, and
// its root and scope apply unless --root / --scope are given.
// Every /api call must carry the per-run token; it is random unless --token sets it, which
// lets a caller know the viewer URL before this process prints it.
// --overview names an overview document, checked when the run starts and served to the viewer.
// --diagram names a diagram file, checked when the run starts and shown for editing: the human's
// edits are saved to it except while a round is out, each Send records the structural changes,
// and the reply closing a round re-reads the file the agent may have redrawn. Its boxes and
// arrows take notes, the files they link join the listing, and the notes file records its path
// and the current round's starting file, so a resume reopens it unless --diagram is given and
// diffs its next Send against the recorded starting file.
//
// `wait` takes the URL `annotate` printed on stderr, blocks until the next round is sent or
// the run ends, and prints one wait document. --after is the last round the caller has seen.
//
// `measure` lists and measures the files under the scope paths and writes the measurement
// document to --out and the hotspot table to --hotspots. `assemble` turns a measurement
// document, a roles JSON and a deepen explorer's output into the overview document --overview
// reads. `graph` writes the import graph of the files under the scope paths to --out, one edge
// per import site, and with --depth the graph collapsed to one module per folder at that depth.
// All three print one success document on stdout and their warnings on stderr.
//
// `fold`, `facts` and `fit` are the architecture skill's computations. `fold` builds a module map
// from a graph file and the model's fold file and writes it to --out in canonical form. `facts`
// measures the files under the scope paths and writes the facts table of a module map to --out.
// `fit` counts a Fit run's sites file against a graph file and writes nothing. A fold file or
// sites file with problems is refused with one problem per line of the error.
//
// `diagram --check` reads and checks one diagram file, reads each file its arrows cite as
// evidence under --root to check the cited line is in it, prints one document saying whether its
// text is canonical with its entry counts, and writes nothing. `diagram --mermaid` runs the same
// checks, compiles the diagram to Mermaid as one Markdown fragment, writes it to --out and prints
// one document with its entry counts. With --against, `diagram --mermaid` checks both files under
// the root of <file>, writes the comparison of <file>, the proposed document, with --against, the
// current one, as one flowchart marked by state, and lists the operations between them in its
// document. `diagram <file>` without either is a diagram session: the
// same viewer with no notes file and no rounds, showing the diagram and the files it links under
// --root, and saving the human's edits to the diagram file as they are made. It ends on Finish or
// SIGINT/SIGTERM and writes nothing but the diagram file. `diagram <file> --against <file>` is a
// comparison session: <file> is the proposed document and --against the current one, both read
// and checked, and the viewer shows the proposal against the current diagram read-only, with the
// files either links; it writes nothing. Every form defaults --root to the git top level of the
// file's directory, else that directory.
//
// Exit: 0 the run or the diagram session ended (finished, cancelled or interrupted), the wait
// returned, the files were written, the count was printed or the diagram passed, 1 could not run,
// an input file was refused or the server was unreachable, 2 bad invocation.
// Zero dependencies: Node 22+ built-ins only. Everything under lib/ is private.

import { parseArgs } from 'node:util';
import { spawn } from 'node:child_process';
import { realpathSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { assembleOverview, readMeasurement, readOptional, serialiseOverview } from './lib/assemble.mjs';
import { checkEvidence, compareDiagrams, comparisonSessionInputs, diagramRoot, diagramSessionInputs, diagramWriter, diffDiagrams, modeDocument, readDiagram, restoreBaseline, runListing } from './lib/diagram.mjs';
import { factsTable } from './lib/facts.mjs';
import { readSource, revision } from './lib/files.mjs';
import { countFit } from './lib/fit.mjs';
import { foldGraph } from './lib/fold.mjs';
import { buildGraph, readGraphFile, serialiseGraph } from './lib/graph.mjs';
import { readJsonFile } from './lib/inputs.mjs';
import { measureScope } from './lib/measure.mjs';
import { compileComparison, compileMermaid } from './lib/mermaid.mjs';
import { readOverview } from './lib/overview.mjs';
import { startServer } from './lib/server.mjs';
import { RunError, createSession, finishRun, postReplies, readStored, saveSession, scopePath, sendRound, writeAtomic } from './lib/session.mjs';
import { TOKEN_PATTERN, parseRunUrl, waitForRound } from './lib/wait.mjs';

const WAIT_USAGE = 'usage: cli.mjs wait <url> [--after <n>]';
const MEASURE_USAGE = 'usage: cli.mjs measure --root <dir> [--scope <path>]... --out <file> --hotspots <file>';
const GRAPH_USAGE = 'usage: cli.mjs graph --root <dir> [--scope <path>]... --out <file> [--depth <n>]';
const ASSEMBLE_USAGE = 'usage: cli.mjs assemble --measurements <file> [--roles <file>] [--explorer <file> | --explorer-unavailable <reason>] --out <file>';
const FOLD_USAGE = 'usage: cli.mjs fold --graph <file> --fold <file> --out <file>';
const FACTS_USAGE = 'usage: cli.mjs facts --root <dir> [--scope <path>]... --diagram <file> --out <file>';
const FIT_USAGE = 'usage: cli.mjs fit --graph <file> --sites <file>';
const DIAGRAM_USAGE = [
  'usage: cli.mjs diagram --check <file> [--root <dir>]',
  '       cli.mjs diagram --mermaid <file> --out <file> [--against <file>] [--root <dir>]',
  '       cli.mjs diagram <file> [--root <dir>] [--port <n>] [--token <hex>] [--no-open]',
  '       cli.mjs diagram <file> --against <file> [--root <dir>] [--port <n>] [--token <hex>] [--no-open]',
].join('\n');
const USAGE = [
  'usage: cli.mjs annotate --root <dir> [--scope <path>]... [--out <file>] [--overview <file>] [--diagram <file>] [--port <n>] [--token <hex>] [--no-open]',
  ...[WAIT_USAGE, MEASURE_USAGE, GRAPH_USAGE, ASSEMBLE_USAGE, FOLD_USAGE, FACTS_USAGE, FIT_USAGE, DIAGRAM_USAGE].map((line) => `       ${line.slice('usage: '.length)}`),
].join('\n');

function writeDoc(doc) {
  process.stdout.write(`${JSON.stringify(doc, null, 2)}\n`);
}

function fail(message, code) {
  writeDoc({ status: 'error', error: message });
  process.exit(code);
}

function stamp() {
  return new Date().toISOString().replace(/\.\d+Z$/, '').replaceAll(':', '-');
}

function openInBrowser(url) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).unref();
  } catch {
    // The URL is on stderr; opening the browser is a convenience.
  }
}

function checkedPort(rawPort, token) {
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    fail(`bad --port ${rawPort}`, 2);
  }
  if (token !== undefined && !TOKEN_PATTERN.test(token)) {
    fail('bad --token: 16-128 characters of [A-Za-z0-9_-]', 2);
  }
  return port;
}

async function annotate(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        root: { type: 'string' },
        scope: { type: 'string', multiple: true, default: [] },
        out: { type: 'string' },
        overview: { type: 'string' },
        diagram: { type: 'string' },
        port: { type: 'string', default: '0' },
        token: { type: 'string' },
        'no-open': { type: 'boolean', default: false },
      },
    });
  } catch (err) {
    fail(`${err.message}\n${USAGE}`, 2);
  }
  const { values, positionals } = parsed;
  if (positionals[0] !== 'annotate') {
    fail(USAGE, 2);
  }
  const port = checkedPort(values.port, values.token);
  if (values.overview === '') {
    fail('bad --overview: empty', 2);
  }
  if (values.diagram === '') {
    fail('bad --diagram: empty', 2);
  }
  const overviewFile = values.overview === undefined ? null : resolve(values.overview);

  // On a resume the notes file is the record of what was being reviewed: its root, scope and
  // diagram apply unless the caller names them explicitly.
  const stored = values.out ? readStored(resolve(values.out)) : null;
  const root = resolve(values.root ?? (typeof stored?.root === 'string' ? stored.root : process.cwd()));
  const scopeArgs = values.scope.length > 0 ? values.scope : Array.isArray(stored?.scope) ? stored.scope : [];
  const scope = scopeArgs.map((raw) => scopePath(root, raw));
  const out = resolve(values.out ?? join(root, 'claudedocs', 'atlas', `${stamp()}.json`));
  const diagramFile = values.diagram !== undefined ? resolve(values.diagram) : typeof stored?.diagram === 'string' ? resolve(stored.diagram) : null;
  const read = diagramFile ? readDiagram(diagramFile) : null;
  const document = read ? read.document : null;
  const writer = read ? diagramWriter(diagramFile, read.text) : null;
  const own = [out, overviewFile, diagramFile].filter((file) => file !== null);
  const files = runListing(root, scope, own, document);
  if (files.length === 0 && document === null) {
    fail(`no files under ${scope.join(', ') || root}`, 1);
  }

  const session = createSession({ stored, out, root, scope, revision: revision(root), diagram: diagramFile });
  session.baseline = restoreBaseline(stored, out, diagramFile, document);
  const overview = overviewFile ? readOverview(overviewFile) : null;
  const save = () => saveSession(session);
  const scopeText = scope.length > 0 ? scope.join(', ') : document ? 'diagram links' : '.';
  const diagramLine = diagramFile ? `  diagram: ${diagramFile}\n` : '';

  await serve(
    {
      port,
      token: values.token,
      session,
      files,
      readSource: (path) => readSource(root, path),
      relist: (current) => runListing(root, scope, own, current),
      onSave: save,
      onSend: (allowed, changes, sent) => sendRound(session, allowed, changes, sent),
      onReply: (body, gate) => postReplies(session, body, gate),
      onEnd: (status) => finishRun(session, status),
      overview,
      diagram: document ? { file: diagramFile, root, document, baseline: session.baseline } : null,
      saveDiagram: writer ? (edited) => writer.save(edited) : null,
      rereadDiagram: writer ? () => writer.reread() : null,
      diffDiagrams: writer ? diffDiagrams : null,
    },
    {
      noOpen: values['no-open'],
      announce: (run) => {
        // The first draft is written only once the port is bound, so a failed bind leaves
        // nothing behind.
        save();
        process.stderr.write(`atlas: ${run.url}\n  root:  ${root}\n  scope: ${scopeText} (${files.length} files)\n  notes: ${out}\n${diagramLine}`);
      },
    },
  );
}

// Starts the server and serves until the run ends, printing its result document then — the one
// place it is printed, whichever way the run ends. The signal handlers are bound before
// `announce` prints the URL: a caller that has seen the URL may signal the run at once.
async function serve(options, { noOpen, announce }) {
  let run;
  try {
    run = await startServer(options);
  } catch (err) {
    fail(`could not listen on port ${options.port}: ${err.code ?? err.message}`, 1);
  }
  run.ended.then(
    (doc) => {
      writeDoc(doc);
      process.exit(0);
    },
    (err) => fail(String(err?.message ?? err), 1),
  );
  process.on('SIGINT', () => run.end('interrupted'));
  process.on('SIGTERM', () => run.end('interrupted'));
  announce(run);
  if (!noOpen) {
    openInBrowser(run.url);
  }
}

// Checks in order: the arguments parse, the positionals are exactly `wait <url>`, the URL is a
// run URL, and --after is a whole number. Then one wait, and its document.
async function waitCmd(argv) {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, options: { after: { type: 'string' } } });
  } catch (err) {
    fail(`${err.message}\n${WAIT_USAGE}`, 2);
  }
  const { values, positionals } = parsed;
  if (positionals.length !== 2 || positionals[0] !== 'wait') {
    fail(WAIT_USAGE, 2);
  }
  const url = positionals[1];
  parseRunUrl(url);
  if (values.after !== undefined && !/^\d+$/.test(values.after)) {
    fail(`bad --after ${values.after}`, 2);
  }
  writeDoc(await waitForRound({ url, after: values.after === undefined ? undefined : Number(values.after) }));
  process.exit(0);
}

function parseVerb(argv, verb, usage, options) {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, options });
  } catch (err) {
    fail(`${err.message}\n${usage}`, 2);
  }
  if (parsed.positionals.length !== 1 || parsed.positionals[0] !== verb) {
    fail(usage, 2);
  }
  return parsed.values;
}

function fileFlag(values, name, verb, required) {
  if (values[name] === undefined) {
    if (required) {
      fail(`${verb} needs --${name}`, 2);
    }
    return undefined;
  }
  if (values[name] === '') {
    fail(`bad --${name}: empty`, 2);
  }
  return resolve(values[name]);
}

function reasonFlag(values, name, exclusiveWith) {
  const value = values[name];
  if (value === undefined) {
    return undefined;
  }
  if (values[exclusiveWith] !== undefined) {
    fail(`--${exclusiveWith} and --${name} are exclusive`, 2);
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    fail(`bad --${name}: not one line`, 2);
  }
  const reason = value.trim().replace(/\.$/, '').trim();
  if (reason === '') {
    fail(`bad --${name}: empty`, 2);
  }
  return reason;
}

function writeOutput(file, text) {
  try {
    writeAtomic(file, text);
  } catch (err) {
    throw new RunError(`could not write ${file}: ${err?.code ?? err?.message}`, 1);
  }
}

function printWarnings(verb, warnings) {
  for (const warning of warnings) {
    process.stderr.write(`atlas: ${verb}: ${warning}\n`);
  }
}

function measureCmd(argv) {
  const values = parseVerb(argv, 'measure', MEASURE_USAGE, {
    root: { type: 'string' },
    scope: { type: 'string', multiple: true, default: [] },
    out: { type: 'string' },
    hotspots: { type: 'string' },
  });
  const root = fileFlag(values, 'root', 'measure', true);
  const out = fileFlag(values, 'out', 'measure', true);
  const hotspots = fileFlag(values, 'hotspots', 'measure', true);
  if (hotspots === out) {
    fail('bad --hotspots: same file as --out', 2);
  }
  const scope = values.scope.map((raw) => scopePath(root, raw));
  const { document, tsv, warnings, summary } = measureScope({ root, scope, ownFiles: [out, hotspots] });
  writeOutput(out, `${JSON.stringify(document, null, 2)}\n`);
  writeOutput(hotspots, tsv);
  printWarnings('measure', warnings);
  writeDoc({ status: 'ok', out, hotspots, ...summary });
  process.exit(0);
}

function graphCmd(argv) {
  const values = parseVerb(argv, 'graph', GRAPH_USAGE, {
    root: { type: 'string' },
    scope: { type: 'string', multiple: true, default: [] },
    out: { type: 'string' },
    depth: { type: 'string' },
  });
  const root = fileFlag(values, 'root', 'graph', true);
  const out = fileFlag(values, 'out', 'graph', true);
  let depth = null;
  if (values.depth !== undefined) {
    depth = Number(values.depth);
    if (!/^[1-9]\d*$/.test(values.depth) || !Number.isSafeInteger(depth)) {
      fail(`bad --depth: ${values.depth}`, 2);
    }
  }
  const scope = values.scope.map((raw) => scopePath(root, raw));
  const { document, warnings, summary } = buildGraph({ root, scope, ownFiles: [out], depth });
  writeOutput(out, serialiseGraph(document));
  printWarnings('graph', warnings);
  writeDoc({ status: 'ok', out, ...summary });
  process.exit(0);
}

function assembleCmd(argv) {
  const values = parseVerb(argv, 'assemble', ASSEMBLE_USAGE, {
    measurements: { type: 'string' },
    roles: { type: 'string' },
    explorer: { type: 'string' },
    'explorer-unavailable': { type: 'string' },
    out: { type: 'string' },
  });
  const measurements = fileFlag(values, 'measurements', 'assemble', true);
  const out = fileFlag(values, 'out', 'assemble', true);
  const rolesFile = fileFlag(values, 'roles', 'assemble', false);
  const explorerFile = fileFlag(values, 'explorer', 'assemble', false);
  const explorerUnavailable = reasonFlag(values, 'explorer-unavailable', 'explorer');
  const roles = readOptional(rolesFile, 'roles');
  const explorer = explorerUnavailable === undefined ? readOptional(explorerFile, 'explorer') : { reason: explorerUnavailable };
  const measurement = readMeasurement(measurements);
  const { document, warnings, dropped } = assembleOverview({
    measurement,
    rolesText: roles.text,
    rolesReason: roles.reason,
    explorerText: explorer.text,
    explorerReason: explorer.reason,
  });
  writeOutput(out, serialiseOverview(document, out));
  printWarnings('assemble', warnings);
  writeDoc({ status: 'ok', out, files: document.files.length, candidates: document.candidates.length, dropped, notices: document.notices.length });
  process.exit(0);
}

// --out names neither input file: the same resolved path, or an existing path reaching it.
function distinctOut(out, inputs) {
  for (const [name, file] of inputs) {
    if (out === file || sameFile(out, file)) {
      fail(`bad --out: same file as --${name}`, 2);
    }
  }
}

function refuseProblems(result) {
  if (result.problems !== undefined) {
    throw new RunError(result.problems.join('\n'), 1);
  }
  return result;
}

// Checks in order: the arguments parse, the positionals are exactly `fold`, --graph, --fold and
// --out are each given and non-empty, --out names neither input, then the graph file, the fold
// file and the fold itself — all before the one write.
function foldCmd(argv) {
  const values = parseVerb(argv, 'fold', FOLD_USAGE, {
    graph: { type: 'string' },
    fold: { type: 'string' },
    out: { type: 'string' },
  });
  const graphFile = fileFlag(values, 'graph', 'fold', true);
  const foldFile = fileFlag(values, 'fold', 'fold', true);
  const out = fileFlag(values, 'out', 'fold', true);
  distinctOut(out, [['graph', graphFile], ['fold', foldFile]]);
  const graph = readGraphFile(graphFile);
  const map = refuseProblems(foldGraph(graph, readJsonFile(foldFile, 'fold')));
  writeOutput(out, map.text);
  writeDoc({
    status: 'ok',
    out,
    boxes: map.document.boxes.length,
    arrows: map.document.arrows.length,
    arrows_line: map.arrowsLine,
    needs_text: map.needsText,
    cycles: map.cycles,
  });
  process.exit(0);
}

// Checks in order: the arguments parse, the positionals are exactly `facts`, --root, --diagram
// and --out are each given and non-empty, --out is not --diagram, then the scope paths, the
// diagram file and the listing — all before the one write.
function factsCmd(argv) {
  const values = parseVerb(argv, 'facts', FACTS_USAGE, {
    root: { type: 'string' },
    scope: { type: 'string', multiple: true, default: [] },
    diagram: { type: 'string' },
    out: { type: 'string' },
  });
  const root = fileFlag(values, 'root', 'facts', true);
  const diagramFile = fileFlag(values, 'diagram', 'facts', true);
  const out = fileFlag(values, 'out', 'facts', true);
  distinctOut(out, [['diagram', diagramFile]]);
  const scope = values.scope.map((raw) => scopePath(root, raw));
  const { document } = readDiagram(diagramFile);
  const measured = measureScope({ root, scope, ownFiles: [out, diagramFile] });
  const { text, notMeasured } = factsTable(document, measured.document.files);
  writeOutput(out, text);
  printWarnings('facts', measured.warnings);
  writeDoc({ status: 'ok', out, boxes: document.boxes.length, churn: measured.summary.churn, not_measured: notMeasured });
  process.exit(0);
}

// Checks in order: the arguments parse, the positionals are exactly `fit`, --graph and --sites
// are each given and non-empty, then the graph file, the sites file and the count itself.
function fitCmd(argv) {
  const values = parseVerb(argv, 'fit', FIT_USAGE, {
    graph: { type: 'string' },
    sites: { type: 'string' },
  });
  const graphFile = fileFlag(values, 'graph', 'fit', true);
  const sitesFile = fileFlag(values, 'sites', 'fit', true);
  const graph = readGraphFile(graphFile);
  const count = refuseProblems(countFit(graph, readJsonFile(sitesFile, 'sites')));
  writeDoc({
    status: 'ok',
    sites: count.sites,
    modules_touched: count.modulesTouched,
    outside: count.outside,
    candidates: count.candidates,
    dependencies: count.dependencies,
    tests: count.tests,
    scoped: count.scoped,
  });
  process.exit(0);
}

const SESSION_FLAGS = ['port', 'token', 'no-open'];

// A diagram session (CONTRACT §1): the file is read and checked, the root resolved and the
// linked files listed, all before the port is bound. Writes only the diagram file, on a save.
async function diagramSession(values, raw) {
  const port = checkedPort(values.port ?? '0', values.token);
  const givenRoot = fileFlag(values, 'root', 'diagram', false);
  const { document, text, file, root, files } = diagramSessionInputs(resolve(raw), givenRoot);
  const writer = diagramWriter(file, text);
  await serve(
    {
      port,
      token: values.token,
      session: null,
      files,
      readSource: (path) => readSource(root, path),
      relist: () => files,
      onEnd: (status) => ({ status, file }),
      diagram: { file, root, document },
      saveDiagram: (edited) => writer.save(edited),
    },
    {
      noOpen: values['no-open'],
      announce: (run) => {
        process.stderr.write(`atlas: ${run.url}\n  root:    ${root}\n  diagram: ${file} (${files.length} linked files)\n`);
      },
    },
  );
}

// A comparison session (CONTRACT §1): <file> and --against are read and checked in that order,
// the root resolved from <file> and the files either document links listed, all before the port
// is bound. Read-only: no writer is made, and it writes nothing.
async function comparisonSession(values, raw, rawAgainst) {
  const port = checkedPort(values.port ?? '0', values.token);
  const givenRoot = fileFlag(values, 'root', 'diagram', false);
  const { document, file, root, files, against } = comparisonSessionInputs(resolve(raw), resolve(rawAgainst), givenRoot);
  await serve(
    {
      port,
      token: values.token,
      session: null,
      files,
      readSource: (path) => readSource(root, path),
      relist: () => files,
      onEnd: (status) => ({ status, file, against: against.file }),
      diagram: { file, root, document, against },
      saveDiagram: null,
    },
    {
      noOpen: values['no-open'],
      announce: (run) => {
        process.stderr.write(`atlas: ${run.url}\n  root:    ${root}\n  diagram: ${file} (${files.length} linked files)\n  against: ${against.file}\n`);
      },
    },
  );
}

// The read, the shape check and the evidence check under the root: `root` when a comparison's
// first file has resolved it, else the root resolved from `file` and --root.
function checkedDiagram(file, givenRoot, root) {
  const read = readDiagram(file);
  const under = root ?? diagramRoot(realpathSync(file), givenRoot);
  checkEvidence(file, under, read.document);
  return { ...read, root: under };
}

// Two existing paths that reach one file: a link, or another spelling on a case-insensitive disk.
function sameFile(a, b) {
  try {
    const [x, y] = [statSync(a), statSync(b)];
    return x.dev === y.dev && x.ino === y.ino;
  } catch {
    return false;
  }
}

function entryCounts(document) {
  return {
    groups: document.groups.length,
    boxes: document.boxes.length,
    arrows: document.arrows.length,
    walkthroughs: document.walkthroughs.length,
  };
}

// A non-empty --root, then the read, the shape check, the root and the evidence check.
function diagramCheck(values, raw) {
  const file = resolve(raw);
  const { document, canonical } = checkedDiagram(file, fileFlag(values, 'root', 'diagram', false));
  writeDoc({ status: 'ok', file, canonical, ...entryCounts(document) });
  process.exit(0);
}

// A non-empty --out, a non-empty --root, --out naming neither <file> nor --against, then --check's
// checks — on <file>, then on --against under the root <file> resolved — all before the one write.
function diagramMermaid(values, raw) {
  const file = resolve(raw);
  const out = fileFlag(values, 'out', 'diagram', true);
  const givenRoot = fileFlag(values, 'root', 'diagram', false);
  if (out === file || sameFile(out, file)) {
    fail('bad --out: same file as <file>', 2);
  }
  if (values.against === undefined) {
    const { document } = checkedDiagram(file, givenRoot);
    writeOutput(out, compileMermaid(document));
    writeDoc({ status: 'ok', file, out, ...entryCounts(document) });
  } else {
    comparisonMermaid(file, resolve(values.against), out, givenRoot);
  }
  process.exit(0);
}

function comparisonMermaid(file, against, out, givenRoot) {
  if (out === against || sameFile(out, against)) {
    fail('bad --out: same file as --against', 2);
  }
  const proposed = checkedDiagram(file, givenRoot);
  const current = checkedDiagram(against, givenRoot, proposed.root);
  const comparison = compareDiagrams(current.document, proposed.document);
  const changes = modeDocument(comparison, 'changes');
  writeOutput(out, compileComparison(comparison, changes));
  writeDoc({ status: 'ok', file, against, out, groups: changes.groups.length, boxes: changes.boxes.length, arrows: changes.arrows.length, changes: comparison.ops });
}

// Checks in order: the arguments parse, the positionals are exactly `diagram <file>`, --check
// and --mermaid are not given together, neither is given with --port, --token or --no-open,
// --check is not given with --against, --out is not given without --mermaid, <file> is
// non-empty, and --against, when given, is non-empty and names another file than <file>. Then
// the form --check or --mermaid selects, a comparison session, or a diagram session.
async function diagramCmd(argv) {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        check: { type: 'boolean' },
        mermaid: { type: 'boolean' },
        root: { type: 'string' },
        out: { type: 'string' },
        against: { type: 'string' },
        port: { type: 'string' },
        token: { type: 'string' },
        'no-open': { type: 'boolean' },
      },
    });
  } catch (err) {
    fail(`${err.message}\n${DIAGRAM_USAGE}`, 2);
  }
  const { values, positionals } = parsed;
  if (positionals.length !== 2 || positionals[0] !== 'diagram') {
    fail(DIAGRAM_USAGE, 2);
  }
  if (values.check && values.mermaid) {
    fail('--check and --mermaid are exclusive', 2);
  }
  const sessionFlag = SESSION_FLAGS.some((name) => values[name] !== undefined);
  const against = values.against;
  if (values.check && (sessionFlag || against !== undefined)) {
    fail('--check takes no flag but --root', 2);
  }
  if (values.mermaid && sessionFlag) {
    fail('--mermaid takes no flag but --root, --out and --against', 2);
  }
  if (values.out !== undefined && !values.mermaid) {
    fail('--out belongs to --mermaid', 2);
  }
  if (positionals[1] === '') {
    fail('bad <file>: empty', 2);
  }
  if (against === '') {
    fail('bad --against: empty', 2);
  }
  if (against !== undefined && (resolve(against) === resolve(positionals[1]) || sameFile(against, positionals[1]))) {
    fail('bad --against: same file as <file>', 2);
  }
  if (values.check) {
    diagramCheck(values, positionals[1]);
  } else if (values.mermaid) {
    diagramMermaid(values, positionals[1]);
  } else if (against !== undefined) {
    await comparisonSession(values, positionals[1], against);
  } else {
    await diagramSession(values, positionals[1]);
  }
}

// `--self-test` is recognised only on its own; with any other argument it falls through to
// the argument parser and is a bad invocation. A rule that refuses throws a RunError, and
// this is the one place that turns it into the error document and the exit code.
async function main(argv) {
  try {
    if (argv.length === 1 && argv[0] === '--self-test') {
      writeDoc(await (await import('./lib/selftest.mjs')).runSelfTest());
      process.exit(0);
    }
    if (argv[0] === 'wait') {
      await waitCmd(argv);
      return;
    }
    if (argv[0] === 'measure') {
      measureCmd(argv);
      return;
    }
    if (argv[0] === 'graph') {
      graphCmd(argv);
      return;
    }
    if (argv[0] === 'assemble') {
      assembleCmd(argv);
      return;
    }
    if (argv[0] === 'fold') {
      foldCmd(argv);
      return;
    }
    if (argv[0] === 'facts') {
      factsCmd(argv);
      return;
    }
    if (argv[0] === 'fit') {
      fitCmd(argv);
      return;
    }
    if (argv[0] === 'diagram') {
      await diagramCmd(argv);
      return;
    }
    await annotate(argv);
  } catch (err) {
    if (err instanceof RunError) {
      fail(err.message, err.exitCode);
    }
    throw err;
  }
}

await main(process.argv.slice(2));
