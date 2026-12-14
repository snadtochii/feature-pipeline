// The graph file (CONTRACT §16): the import graph of the listed files, one edge per import
// site with its line, the specifiers that resolve to no listed file, and the graph collapsed to
// one module per folder at a depth. It reads the listed files of a scanned kind and the listed
// files they import, `tsconfig.json` files at or below the root, and `git` output, and tests
// Svelte config files for existence. `readGraphFile` reads a graph file back for `fold` and
// `fit` (CONTRACT §19), which need its collapsed part.

import { isAbsolute, posix } from 'node:path';

import { MAX_EVIDENCE } from '../../ui/diagram.js';
import { listFiles, readSource } from './files.mjs';
import { createResolver, isScriptPath } from './imports.mjs';
import { isObject, readJsonFile } from './inputs.mjs';
import { countLines, readChurn } from './measure.mjs';
import { RunError } from './session.mjs';

const TEST_FOLDERS = new Set(['__tests__', '__mocks__', 'test', 'tests', 'e2e']);

export function isTestPath(path) {
  const segments = path.split('/');
  const name = segments.pop();
  return segments.some((segment) => TEST_FOLDERS.has(segment)) || name.includes('.test.') || name.includes('.spec.');
}

export function moduleOf(path, depth) {
  const dir = posix.dirname(path);
  return dir === '.' ? '.' : dir.split('/').slice(0, depth).join('/');
}

export function cyclesOf(ids, edges) {
  const next = new Map(ids.map((id) => [id, []]));
  for (const { from, to } of edges) {
    next.get(from).push(to);
  }
  const index = new Map();
  const low = new Map();
  const stack = [];
  const onStack = new Set();
  const components = [];
  const visit = (id) => {
    index.set(id, index.size);
    low.set(id, index.get(id));
    stack.push(id);
    onStack.add(id);
  };
  for (const start of ids) {
    if (index.has(start)) {
      continue;
    }
    visit(start);
    const work = [{ id: start, at: 0 }];
    while (work.length > 0) {
      const frame = work[work.length - 1];
      const successors = next.get(frame.id);
      if (frame.at < successors.length) {
        const successor = successors[frame.at];
        frame.at += 1;
        if (!index.has(successor)) {
          visit(successor);
          work.push({ id: successor, at: 0 });
        } else if (onStack.has(successor)) {
          low.set(frame.id, Math.min(low.get(frame.id), index.get(successor)));
        }
        continue;
      }
      work.pop();
      if (work.length > 0) {
        const parent = work[work.length - 1].id;
        low.set(parent, Math.min(low.get(parent), low.get(frame.id)));
      }
      if (low.get(frame.id) === index.get(frame.id)) {
        const component = [];
        let member;
        do {
          member = stack.pop();
          onStack.delete(member);
          component.push(member);
        } while (member !== frame.id);
        if (component.length > 1) {
          components.push(component.sort());
        }
      }
    }
  }
  return components.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

export function collapseGraph({ files, edges, outside }, depth) {
  const tests = new Set(files.filter((file) => isTestPath(file.path)).map((file) => file.path));
  const modules = new Map();
  for (const file of files) {
    if (tests.has(file.path)) {
      continue;
    }
    const id = moduleOf(file.path, depth);
    const module = modules.get(id) ?? { id, files: 0, lines: 0, churn: 0, sources: new Set(), targets: new Set() };
    module.files += 1;
    module.lines += file.lines ?? 0;
    module.churn = module.churn === null || file.churn === null ? null : module.churn + file.churn;
    modules.set(id, module);
  }
  const pairs = new Map();
  for (const edge of edges) {
    if (tests.has(edge.from) || tests.has(edge.to)) {
      continue;
    }
    const from = moduleOf(edge.from, depth);
    const to = moduleOf(edge.to, depth);
    if (from === to) {
      continue;
    }
    const key = JSON.stringify([from, to]);
    const pair = pairs.get(key) ?? { from, to, count: 0, sites: new Map() };
    pair.count += 1;
    pair.sites.set(JSON.stringify([edge.from, edge.line]), { file: edge.from, line: edge.line });
    pairs.set(key, pair);
    modules.get(from).targets.add(to);
    modules.get(to).sources.add(from);
  }
  const bySite = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);
  const aggregated = [...pairs.values()]
    .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : a.to < b.to ? -1 : a.to > b.to ? 1 : 0))
    .map(({ from, to, count, sites }) => ({ from, to, count, evidence: [...sites.values()].sort(bySite).slice(0, MAX_EVIDENCE) }));
  const ids = [...modules.keys()].sort();
  return {
    depth,
    modules: ids.map((id) => {
      const module = modules.get(id);
      return { id, files: module.files, lines: module.lines, churn: module.churn, fan_in: module.sources.size, fan_out: module.targets.size };
    }),
    edges: aggregated,
    cycles: cyclesOf(ids, aggregated),
    left_out: { test_files: tests.size, outside: outside.filter((site) => !tests.has(site.from)).length },
  };
}

function lineCount(root, path) {
  const source = readSource(root, path);
  return typeof source?.text === 'string' ? { text: source.text, lines: countLines(source.text) } : { text: null, lines: null };
}

export function buildGraph({ root, scope, ownFiles = [], depth = null }) {
  const paths = listFiles(root, scope, ownFiles);
  if (paths.length === 0) {
    throw new RunError(`no files under ${scope.join(', ') || root}`, 1);
  }
  const targets = scope.length > 0 ? scope : ['.'];
  const { prefix, churn } = readChurn(root, targets);
  const resolver = createResolver(root, paths);
  const lines = new Map();
  const edges = [];
  const outside = [];
  for (const path of paths.filter(isScriptPath)) {
    const read = lineCount(root, path);
    lines.set(path, read.lines);
    if (read.text === null) {
      continue;
    }
    const sites = resolver.resolveSites(path, read.text);
    edges.push(...sites.edges.map(({ to, line, specifier }) => ({ from: path, to, line, specifier })));
    outside.push(...sites.outside.map(({ line, specifier }) => ({ from: path, line, specifier })));
  }
  for (const { to } of edges) {
    if (!lines.has(to)) {
      lines.set(to, lineCount(root, to).lines);
    }
  }
  const files = [...lines.keys()].sort().map((path) => ({ path, lines: lines.get(path), churn: churn === null ? null : churn.get(path) ?? 0 }));
  const collapsed = depth === null ? null : collapseGraph({ files, edges, outside }, depth);
  return {
    document: { version: 1, root, scope: targets, prefix, ...(collapsed === null ? {} : { collapsed }), files, edges, outside },
    warnings: resolver.warnings,
    summary: {
      files: files.length,
      edges: edges.length,
      outside: outside.length,
      churn: prefix === null ? null : 'git',
      depth,
      modules: collapsed?.modules.length ?? null,
      module_edges: collapsed?.edges.length ?? null,
      cycles: collapsed?.cycles.length ?? null,
      test_files: collapsed?.left_out.test_files ?? null,
    },
  };
}

function listBlock(key, items, indent, closing) {
  if (items.length === 0) {
    return [`${indent}${JSON.stringify(key)}: []${closing}`];
  }
  return [
    `${indent}${JSON.stringify(key)}: [`,
    ...items.map((item, i) => `${indent}  ${JSON.stringify(item)}${i < items.length - 1 ? ',' : ''}`),
    `${indent}]${closing}`,
  ];
}

export function serialiseGraph(document) {
  const lines = [
    '{',
    `  "version": ${JSON.stringify(document.version)},`,
    `  "root": ${JSON.stringify(document.root)},`,
    `  "scope": ${JSON.stringify(document.scope)},`,
    `  "prefix": ${JSON.stringify(document.prefix)},`,
  ];
  const { collapsed } = document;
  if (collapsed !== undefined) {
    lines.push(
      '  "collapsed": {',
      `    "depth": ${JSON.stringify(collapsed.depth)},`,
      ...listBlock('modules', collapsed.modules, '    ', ','),
      ...listBlock('edges', collapsed.edges, '    ', ','),
      ...listBlock('cycles', collapsed.cycles, '    ', ','),
      `    "left_out": ${JSON.stringify(collapsed.left_out)}`,
      '  },',
    );
  }
  lines.push(
    ...listBlock('files', document.files, '  ', ','),
    ...listBlock('edges', document.edges, '  ', ','),
    ...listBlock('outside', document.outside, '  ', ''),
    '}',
  );
  return `${lines.join('\n')}\n`;
}

const isList = (value, test) => Array.isArray(value) && value.every(test);

function graphProblem(value) {
  if (!isObject(value)) {
    return 'not a JSON object';
  }
  if (value.version !== 1) {
    return 'version is not 1';
  }
  if (typeof value.root !== 'string' || !isAbsolute(value.root)) {
    return 'root is not an absolute path';
  }
  if (!isList(value.scope, (entry) => typeof entry === 'string')) {
    return 'scope is not an array of paths';
  }
  if (!isList(value.files, (file) => isObject(file) && typeof file.path === 'string')) {
    return 'files is not an array of objects with a string path';
  }
  if (!isList(value.edges, (edge) => isObject(edge) && typeof edge.from === 'string' && typeof edge.to === 'string')) {
    return 'edges is not an array of objects with a string from and to';
  }
  const { collapsed } = value;
  if (collapsed === undefined) {
    return 'no collapsed graph: run graph with --depth';
  }
  if (!isObject(collapsed) || !Number.isSafeInteger(collapsed.depth) || collapsed.depth < 1) {
    return 'collapsed.depth is not a whole number of 1 or more';
  }
  if (!isList(collapsed.modules, (module) => isObject(module) && typeof module.id === 'string' && Number.isInteger(module.files))) {
    return 'collapsed.modules is not an array of objects with a string id and a file count';
  }
  const ids = new Set(collapsed.modules.map((module) => module.id));
  const isSite = (site) => isObject(site) && typeof site.file === 'string' && Number.isInteger(site.line);
  if (!isList(collapsed.edges, (edge) => isObject(edge) && ids.has(edge.from) && ids.has(edge.to) && Number.isInteger(edge.count) && isList(edge.evidence, isSite))) {
    return 'collapsed.edges is not an array of edges between its modules with a count and evidence';
  }
  if (!isList(collapsed.cycles, (cycle) => isList(cycle, (id) => ids.has(id)))) {
    return 'collapsed.cycles is not an array of lists of its module ids';
  }
  return null;
}

export function readGraphFile(file) {
  const value = readJsonFile(file, 'graph');
  const problem = graphProblem(value);
  if (problem !== null) {
    throw new RunError(`graph ${file}: ${problem}`, 1);
  }
  return value;
}
