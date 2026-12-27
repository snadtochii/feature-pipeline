#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { DiagramViolation, checkDiagram, serializeDiagram } from '../../../ui/diagram.js';
import { checkEvidence, compareDiagrams, modeDocument, readDiagram } from '../../../server/lib/diagram.mjs';
import { factsTable } from '../../../server/lib/facts.mjs';
import { git, gitRoot, listFiles } from '../../../server/lib/files.mjs';
import { isClosedPath } from '../../../server/lib/fit.mjs';
import { MAX_BOXES, foldGraph } from '../../../server/lib/fold.mjs';
import { buildGraph, collapseGraph, isTestPath, readGraphFile, serialiseGraph } from '../../../server/lib/graph.mjs';
import { isScriptPath } from '../../../server/lib/imports.mjs';
import { isObject, readJsonFile } from '../../../server/lib/inputs.mjs';
import { measureScope } from '../../../server/lib/measure.mjs';
import { compileComparison, compileMermaid } from '../../../server/lib/mermaid.mjs';
import { RunError, scopePath, writeAtomic } from '../../../server/lib/session.mjs';

const MOST_DEPTHS = 6;
const MOST_NAMES = 40;
const OTHER_CODE = new Set('.py .go .rs .java .kt .scala .clj .rb .php .cs .fs .swift .m .mm .dart .ex .exs .erl .hs .ml .lua .zig .sh .c .cc .cpp .cxx .h .hh .hpp .vue'.split(' '));
const DOCUMENTS = new Set(['.md', '.mdx', '.txt', '.rst', '.adoc']);
const MERMAID = '## Diagrams in Mermaid';
const FACTS_LINE = '[facts]';
const UNUSABLE = /[$`"\\\u0000-\u001f\u007f]/;
const MAP = 'module-map';
const JOBS = {
  'architecture.md': { suffix: '', views: [MAP, 'context'] },
  'new.md': { suffix: '-new', views: [MAP, 'context'] },
  'fit.md': { suffix: '-fit', views: ['proposal', MAP] },
};

const quote = JSON.stringify;
const listOf = (value) => (Array.isArray(value) ? value : []);
const fileOf = (dir, view) => join(dir, `${view}.diagram.json`);
const refuse = (...lines) => {
  throw new RunError(lines.join('\n'), 1);
};
const names = (paths) => `${paths.slice(0, MOST_NAMES).join(', ')}${paths.length > MOST_NAMES ? ` and ${paths.length - MOST_NAMES} more` : ''}`;
const byFolder = (paths) => {
  if (paths.length <= MOST_NAMES) {
    return paths.join(', ');
  }
  const countOf = new Map();
  for (const folder of paths.map(dirname)) {
    countOf.set(folder, (countOf.get(folder) ?? 0) + 1);
  }
  return [...countOf].map(([folder, count]) => `${folder}/ (${count} ${count === 1 ? 'file' : 'files'})`).join(', ');
};

const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile() === true;

function openRun(paths) {
  const root = gitRoot(process.cwd()) ?? process.cwd();
  const unusable = [root, ...paths].find((path) => UNUSABLE.test(path));
  if (unusable !== undefined) {
    refuse(`path not usable in a command: ${unusable}`);
  }
  const given = paths.map((path) => scopePath(root, resolve(path)));
  const scope = given.includes('.') ? [] : given;
  const name = basename(resolve(root, scope.length > 0 && isFile(join(root, scope[0])) ? dirname(scope[0]) : scope[0] ?? '.'));
  const parent = join(root, 'claudedocs/atlas');
  mkdirSync(parent, { recursive: true });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const dir = join(parent, new Date(Date.now() + attempt * 1000).toISOString().slice(0, 19).replaceAll(':', '-'));
    if (!existsSync(dir)) {
      mkdirSync(dir);
      writeAtomic(join(dir, 'run.json'), `${quote({ root, scope, name })}\n`);
      return { root, scope, dir };
    }
  }
  return refuse('three stamps in a row are taken');
}

const readRun = (dir) => readJsonFile(join(dir, 'run.json'), 'run');

function bestDepth(graph, scope) {
  const first = scope.length === 0 ? 1 : Math.min(...scope.map((path) => path.split('/').length)) + 1;
  const tried = [];
  for (let depth = first; tried.length < MOST_DEPTHS; depth += 1) {
    const { modules } = collapseGraph(graph, depth);
    tried.push({ depth, count: modules.length });
    if (modules.length > MAX_BOXES || !modules.some(({ id }) => id !== '.' && id.split('/').length === depth)) {
      break;
    }
  }
  const small = tried.filter(({ count }) => count <= MAX_BOXES);
  return small.length === 0 ? first : small.reduce((best, next) => (next.count > best.count ? next : best)).depth;
}

function graphLines({ depth, modules, edges, cycles, left_out: leftOut }) {
  return [
    `depth ${depth}: ${modules.length} modules, ${edges.length} edges, ${cycles.length} cycles; left out ${leftOut.test_files} test files, ${leftOut.outside} outside sites`,
    ...modules.map((module) => `module ${module.id} | files ${module.files} | lines ${module.lines} | churn ${module.churn ?? '-'} | in ${module.fan_in} | out ${module.fan_out}`),
    ...edges.map((edge) => `edge ${edge.from} -> ${edge.to} | ${edge.count}`),
    ...cycles.map((cycle) => `cycle ${cycle.join(', ')}`),
  ];
}

function isIntent(path, scope) {
  const name = basename(path);
  const folder = dirname(path);
  return DOCUMENTS.has(extname(path)) && !isClosedPath(path) && (
    /^docs\/(adr|decisions|design)\/|^docs\/architecture/i.test(path)
    || /^adr/i.test(name)
    || (folder === '.' && ['ARCHITECTURE.md', 'CLAUDE.md', 'AGENTS.md', 'README.md'].includes(name))
    || (name === 'README.md' && scope.includes(folder))
  );
}

function opened({ root, scope, dir }) {
  const intent = listFiles(root, []).filter((path) => isIntent(path, scope));
  return [`root ${root}`, `dir ${dir}`, `intent: ${intent.length === 0 ? 'none found' : intent.join(', ')}`];
}

function start(...paths) {
  const { root, scope, dir } = openRun(paths);
  const { document, warnings, summary } = buildGraph({ root, scope });
  const other = listFiles(root, scope).filter((path) => OTHER_CODE.has(extname(path)) && !isTestPath(path) && !isScriptPath(path));
  const hasModules = document.files.some(({ path }) => !isTestPath(path));
  const lines = [...opened({ root, scope, dir }), ...warnings.map((warning) => `atlas: graph: ${warning}`)];
  if (summary.files === 0 || !hasModules) {
    lines.push(`no import graph: ${summary.files === 0 ? 'no JavaScript or TypeScript here' : 'every JavaScript or TypeScript file here is a test file'}`);
  } else {
    const kept = buildGraph({ root, scope, depth: bestDepth(document, scope) }).document;
    writeAtomic(join(dir, 'graph.json'), serialiseGraph(kept));
    lines.push(...graphLines(kept.collapsed));
  }
  return [...lines, `not read by the graph: ${other.length === 0 ? 'none' : byFolder(other)}`];
}

const makeDir = (...paths) => opened(openRun(paths));

function checked(document) {
  try {
    return checkDiagram(document);
  } catch (error) {
    if (error instanceof DiagramViolation) {
      return refuse(error.message);
    }
    throw error;
  }
}

function writeDiagram(file, root, raw) {
  const document = checked(raw);
  const missing = document.boxes.flatMap((box) => box.files.filter((path) => !isFile(join(root, path))).map((path) => `box ${quote(box.id)}: no file ${quote(path)}`));
  if (missing.length > 0) {
    refuse(...missing);
  }
  checkEvidence(file, root, document);
  writeAtomic(file, serializeDiagram(document));
  return document;
}

const withEveryKey = (raw) => (isObject(raw) && Array.isArray(raw.boxes)
  ? { groups: [], arrows: [], walkthroughs: [], ...raw, boxes: raw.boxes.map((box) => (isObject(box) ? { files: [], ...box } : box)) }
  : raw);

const counts = ({ groups, boxes, arrows, walkthroughs }) => `${groups.length} groups, ${boxes.length} boxes, ${arrows.length} arrows, ${walkthroughs.length} walkthroughs`;
const passed = (view, document) => `${view}: passes the check, ${counts(document)}`;

function checkWritten(dir, root, view) {
  const file = fileOf(dir, view);
  try {
    return passed(view, writeDiagram(file, root, withEveryKey(readJsonFile(file, view))));
  } catch (error) {
    if (error instanceof RunError) {
      return refuse(`${view}: ${error.message}`);
    }
    throw error;
  }
}

function check(dir) {
  const { root } = readRun(dir);
  const views = ['context', MAP].filter((view) => existsSync(fileOf(dir, view)));
  return views.length === 0 ? refuse('no diagram to check') : views.map((view) => checkWritten(dir, root, view));
}

function relationArrows(relations, taken) {
  const ids = new Set(taken);
  return listOf(relations).map((relation) => {
    const { id = `${relation.from}-to-${relation.to}`, from, to, label, why, evidence } = relation;
    if (ids.has(id)) {
      refuse(`relation ${id}: an arrow has that id, so give the relation an id of its own`);
    }
    ids.add(id);
    return { id, from, to, label, why, ...(evidence === undefined ? { basis: 'inferred' } : { basis: 'asserted', evidence }) };
  });
}

function foldedMap(dir, fold) {
  const graphFile = join(dir, 'graph.json');
  if (!existsSync(graphFile)) {
    const boxes = listOf(fold.boxes);
    const problems = [
      boxes.length > MAX_BOXES && `${boxes.length} boxes: a module map has twenty at most, fold further`,
      ...boxes.filter((box) => box.modules !== undefined).map((box) => `box ${quote(box.id)}: there is no graph, so list its files`),
      listOf(fold.arrows).length > 0 && 'arrows: there is no graph, so each arrow is a relation',
    ].filter(Boolean);
    return problems.length > 0 ? refuse(...problems) : { document: { groups: listOf(fold.groups), boxes: boxes.map((box) => ({ ...box, files: listOf(box.files) })), arrows: [] }, needsText: [], cycles: [] };
  }
  const folded = foldGraph(readGraphFile(graphFile), fold);
  return folded.problems === undefined ? folded : refuse(...folded.problems);
}

function factsLines(dir, { root, scope }, document) {
  const out = join(dir, 'facts.md');
  try {
    const { document: measured, warnings } = measureScope({ root, scope, ownFiles: [out] });
    const { text, notMeasured } = factsTable(document, measured.files);
    writeAtomic(out, text);
    return [...warnings.map((warning) => `atlas: facts: ${warning}`), '', text.trimEnd(), ...(notMeasured.length === 0 ? [] : [`not measured: ${names(notMeasured)}`])];
  } catch (error) {
    if (error instanceof RunError) {
      rmSync(out, { force: true });
      return [`the facts table was not made: ${error.message}`];
    }
    throw error;
  }
}

function hasNewGraph(dir, { root, scope }) {
  const file = join(dir, 'graph.json');
  if (!existsSync(file)) {
    return false;
  }
  const text = serialiseGraph(buildGraph({ root, scope, depth: readGraphFile(file).collapsed.depth }).document);
  const isNew = text !== readFileSync(file, 'utf8');
  if (isNew) {
    writeAtomic(file, text);
  }
  return isNew;
}

function drawMap(dir, root, fold) {
  const { document: base, needsText, cycles } = foldedMap(dir, fold);
  const arrows = [...base.arrows, ...relationArrows(fold.relations, base.arrows.map(({ id }) => id))];
  const document = writeDiagram(fileOf(dir, MAP), root, { groups: base.groups, boxes: base.boxes, arrows, walkthroughs: listOf(fold.walkthroughs) });
  return { document, needsText, cycles, notes: [] };
}

function drawCurrentMap(dir, run, fold) {
  try {
    return drawMap(dir, run.root, fold);
  } catch (error) {
    if (!(error instanceof RunError) || !hasNewGraph(dir, run)) {
      throw error;
    }
    return { ...drawMap(dir, run.root, fold), notes: ['the code changed since the graph was made, so it was made again'] };
  }
}

function readFold(dir) {
  const fold = readJsonFile(join(dir, 'fold.json'), 'fold');
  return isObject(fold) ? fold : refuse('the fold file is not a JSON object');
}

const forgetProposal = (dir) => [fileOf(dir, 'proposal'), join(dir, 'comparison.mermaid.md')].forEach((file) => rmSync(file, { force: true }));

function buildMap(dir, ...flags) {
  const run = readRun(dir);
  const wantsFacts = flags.includes('--facts');
  forgetProposal(dir);
  if (wantsFacts) {
    rmSync(join(dir, 'facts.md'), { force: true });
  }
  const { document, needsText, cycles, notes } = drawCurrentMap(dir, run, readFold(dir));
  return [
    ...notes,
    passed(MAP, document),
    ...(existsSync(fileOf(dir, 'context')) ? [checkWritten(dir, run.root, 'context')] : []),
    ...needsText.map(({ from, to, count }) => `unfinished: ${from} -> ${to} (${count}) needs a label and a why in arrows`),
    ...cycles.map(({ boxes, unnamed }) => `cycle ${boxes.join(', ')}${unnamed.length === 0 ? '' : ` | unfinished: name all of them in the why of ${unnamed.join(' and ')}`}`),
    ...(wantsFacts ? factsLines(dir, run, document) : []),
  ];
}

const known = (list, entries, kind) => listOf(list).map((change) => {
  const id = isObject(change) ? change.id : change;
  return entries.some((entry) => entry.id === id) ? change : refuse(`${kind} ${quote(id)}: the current map has none`);
});

function applied(map, plan) {
  const gone = new Set(known(plan.remove_boxes, map.boxes, 'remove_boxes'));
  const cut = new Set(known(plan.remove_arrows, map.arrows, 'remove_arrows'));
  const boxEdits = new Map(known(plan.change_boxes, map.boxes, 'change_boxes').map((change) => [change.id, change]));
  const arrowEdits = new Map(known(plan.change_arrows, map.arrows, 'change_arrows').map((change) => [change.id, change]));
  const added = listOf(plan.add_boxes).map((box) => ({ ...box, files: listOf(box.files) }));
  const takers = [...added, ...[...boxEdits.values()].filter((change) => change.files !== undefined)];
  const ownerOf = new Map(takers.flatMap((box) => box.files.map((path) => [path, box.id])));
  const edited = (box) => {
    const { group, ...rest } = { ...box, ...boxEdits.get(box.id) };
    return { ...rest, files: rest.files.filter((path) => (ownerOf.get(path) ?? box.id) === box.id), ...(group === undefined || group === null ? {} : { group }) };
  };
  const redrawn = (arrow) => {
    const { from = arrow.from, to = arrow.to, label = arrow.label, why = arrow.why } = arrowEdits.get(arrow.id) ?? {};
    const isSame = from === arrow.from && to === arrow.to;
    return isSame ? { ...arrow, label, why } : { id: arrow.id, from, to, label, why, basis: 'inferred' };
  };
  const arrows = map.arrows.filter((arrow) => !cut.has(arrow.id)).map(redrawn).filter(({ from, to }) => !gone.has(from) && !gone.has(to));
  return {
    groups: [...map.groups, ...listOf(plan.add_groups)],
    boxes: [...map.boxes.filter((box) => !gone.has(box.id)).map(edited), ...added],
    arrows: [...arrows, ...listOf(plan.add_arrows).map(({ id, from, to, label, why }) => ({ id: id ?? `${from}-to-${to}`, from, to, label, why, basis: 'inferred' }))],
    walkthroughs: [],
  };
}

function compare(dir) {
  const comparison = compareDiagrams(readDiagram(fileOf(dir, MAP)).document, readDiagram(fileOf(dir, 'proposal')).document);
  return { ops: comparison.ops, text: compileComparison(comparison, modeDocument(comparison, 'changes')) };
}

function buildProposal(dir) {
  const { root } = readRun(dir);
  forgetProposal(dir);
  const plan = readJsonFile(join(dir, 'proposal.json'), 'proposal');
  if (!isObject(plan)) {
    refuse('the proposal file is not a JSON object');
  }
  const { document: map } = readDiagram(fileOf(dir, MAP));
  const document = writeDiagram(fileOf(dir, 'proposal'), root, applied(map, plan));
  const { ops } = compare(dir);
  return [passed('proposal', document), ...(ops.length === 0 ? ['no changes: the proposal changes nothing drawn'] : ['changes:', ...ops.map((op) => `- ${quote(op)}`)])];
}

function writeUpOf(dir) {
  const name = Object.keys(JOBS).find((entry) => existsSync(join(dir, entry)));
  return name === undefined ? refuse(`no write-up in ${dir}`) : name;
}

function firstLine(root) {
  const date = new Date().toISOString().slice(0, 10);
  try {
    const revision = git(root, ['rev-parse', '--short=7', 'HEAD']).trim();
    const isDirty = git(root, ['status', '--porcelain', '--', '.', ':(exclude)claudedocs/atlas']).trim() !== '';
    return `Drawn ${date} at revision ${revision}${isDirty ? ', with uncommitted changes' : ''}`;
  } catch {
    return `Drawn ${date}, no git revision`;
  }
}

function compiled(dir, root, name) {
  const views = name === 'fit.md'
    ? [['Comparison', 'proposal', 'comparison', () => compare(dir).text]]
    : [['Context', 'context'], ['Module map and scenarios', MAP]].map(([title, view]) => [title, view, view, () => compileMermaid(readDiagram(fileOf(dir, view)).document)]);
  return views.filter(([, view]) => existsSync(fileOf(dir, view))).map(([title, view, part, compile]) => {
    const out = join(dir, `${part}.mermaid.md`);
    try {
      checkEvidence(fileOf(dir, view), root, readDiagram(fileOf(dir, view)).document);
      const text = compile();
      writeAtomic(out, text);
      return { title, text };
    } catch (error) {
      if (error instanceof RunError) {
        rmSync(out, { force: true });
        return { title, error: error.message };
      }
      throw error;
    }
  });
}

function finishWriteUp(dir) {
  const { root } = readRun(dir);
  const name = writeUpOf(dir);
  const file = join(dir, name);
  const lines = readFileSync(file, 'utf8').split('\n');
  const cut = lines.indexOf(MERMAID);
  const own = (cut === -1 ? lines : lines.slice(0, cut)).join('\n').trim();
  const facts = join(dir, 'facts.md');
  const table = existsSync(facts) ? readFileSync(facts, 'utf8').trim() : 'The facts table was not made.';
  const body = own.split('\n').map((line) => (line.trim() === FACTS_LINE ? table : line)).join('\n');
  const text = /^Drawn \d/.test(body) ? body : `${firstLine(root)}\n\n${body}`;
  const views = compiled(dir, root, name);
  const parts = views.filter((view) => view.text !== undefined).map((view) => `### ${view.title}\n\n${view.text.trimEnd()}`);
  writeAtomic(file, `${text}${parts.length === 0 ? '' : `\n\n${MERMAID}\n\n${parts.join('\n\n')}`}\n`);
  return [
    `${file}: ${text.split('\n')[0]}`,
    ...views.map(({ title, error }) => `${title}: ${error === undefined ? 'compiled to Mermaid' : `no Mermaid copy, ${error}`}`),
    ...(name === 'architecture.md' && !body.includes(table) ? [`the write-up holds no facts table: put the line ${FACTS_LINE} under ## Facts and run this again`] : []),
  ];
}

const slugOf = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'map';

function keptFiles(dir, name, wanted) {
  const { suffix, views } = JOBS[name];
  const { root, name: scopeName } = readRun(dir);
  const [, date, revision = 'norev'] = /^Drawn (\S+?)(?: at revision ([0-9a-f]+)|, no git revision)/.exec(readFileSync(join(dir, name), 'utf8')) ?? refuse(`${name} has no first line yet: finish the write-up first`);
  const slug = slugOf(scopeName);
  const all = new Map([
    ...views.filter((view) => existsSync(fileOf(dir, view))).map((view) => [view, { from: fileOf(dir, view), to: `docs/diagrams/${slug}-${view}-${date}-${revision}.diagram.json` }]),
    ['write-up', { from: join(dir, name), to: `docs/design/${slug}${suffix}-${date}-${revision}.md` }],
  ]);
  const picked = wanted.length === 0 ? [...all.keys()].map((part) => [part]) : wanted.map((item) => [item.split('=')[0], item.split('=').slice(1).join('=')]);
  return picked.map(([part, path]) => {
    const { from, to } = all.get(part) ?? refuse(`nothing called ${part} to keep: ${[...all.keys()].join(', ')}`);
    const target = path === undefined || path === '' ? to : path;
    if (UNUSABLE.test(target) || target.startsWith('/') || target.split('/').includes('..')) {
      refuse(`path not usable: ${target}`);
    }
    return { from, to: target, full: join(root, target) };
  });
}

function renamed(dir) {
  if (!existsSync(join(dir, 'fold.json')) || !existsSync(fileOf(dir, MAP))) {
    return [];
  }
  const labels = new Map(listOf(readFold(dir).boxes).map(({ id, label }) => [id, label]));
  return readDiagram(fileOf(dir, MAP)).document.boxes
    .filter(({ id, label }) => labels.has(id) && labels.get(id) !== label)
    .map(({ id, label }) => `renamed in the viewer: ${quote(labels.get(id))} is now ${quote(label)}`);
}

function keep(dir, ...args) {
  const { root } = readRun(dir);
  const name = writeUpOf(dir);
  const kept = keptFiles(dir, name, args.filter((arg) => arg !== '--overwrite'));
  const taken = kept.filter(({ full }) => existsSync(full));
  if (taken.length > 0 && !args.includes('--overwrite')) {
    refuse(...taken.map(({ to }) => `exists already: ${to}`));
  }
  const finished = [...finishWriteUp(dir).slice(1), ...renamed(dir)];
  for (const { from, full } of kept) {
    mkdirSync(dirname(full), { recursive: true });
    copyFileSync(from, full);
  }
  const text = kept.find(({ from }) => from === join(dir, name));
  if (text !== undefined) {
    const diagrams = kept.filter((entry) => entry !== text);
    const moved = diagrams.reduce((current, { from, to }) => current.replaceAll(from, to).replaceAll(relative(root, from), to), readFileSync(text.full, 'utf8'));
    writeAtomic(text.full, moved);
  }
  return [...finished, ...kept.map(({ to }) => `kept ${to}`), `git -C "${root}" add ${kept.map(({ to }) => `"${to}"`).join(' ')}`];
}

const commands = { start, dir: makeDir, map: buildMap, check, proposal: buildProposal, 'write-up': finishWriteUp, keep };
const [name, ...args] = process.argv.slice(2);
if (commands[name] === undefined || (!['start', 'dir'].includes(name) && args.length === 0)) {
  console.error('usage: maps.mjs start [path ...] | dir [path ...] | map <dir> [--facts] | check <dir> | proposal <dir> | write-up <dir> | keep <dir> [--overwrite] [<part>[=<path>] ...]');
  process.exit(2);
}
try {
  console.log(commands[name](...args).join('\n'));
} catch (error) {
  if (!(error instanceof RunError)) {
    throw error;
  }
  console.log(error.message);
  process.exitCode = error.exitCode;
}
