// `fit` (CONTRACT §19): a Fit run's count of the sites file against a graph file. Each site and
// new file is placed in a graph module, a unit the model read, a new module candidate, a module
// outside the scope or the test files, by the graph's own test-file and module rules; each new
// dependency is searched for a cycle over today's module edges and every checked new dependency
// together; each touched graph module has its test files counted. It reads each site's file under
// the graph's root to check the line, and tests new files and their folders for existence.

import { statSync } from 'node:fs';
import { join } from 'node:path';
import { readSource } from './files.mjs';
import { isTestPath, moduleOf } from './graph.mjs';
import { isObject } from './inputs.mjs';
import { countLines } from './measure.mjs';

const quote = JSON.stringify;

// The closed-file rule of references/extraction.md §3, judged by the last segment alone.
export function isClosedPath(path) {
  const name = path.split('/').pop();
  const lower = name.toLowerCase();
  return (
    ((lower.startsWith('.env') || lower.endsWith('.env')) && !lower.endsWith('.example') && !lower.endsWith('.sample')) ||
    ['.pem', '.key', '.p12', '.pfx'].some((ext) => lower.endsWith(ext)) ||
    (lower.startsWith('id_') && !name.includes('.')) ||
    ['.npmrc', '.netrc', '.pypirc', '.pgpass', '.git-credentials'].includes(lower) ||
    lower.includes('secret') ||
    lower.includes('credential')
  );
}

const usable = (path) => typeof path === 'string' && path !== '' && !path.startsWith('/') && !path.split('/').some((s) => s === '' || s === '.' || s === '..');
const unitOf = (entry) => (typeof entry.unit === 'string' && entry.unit.trim() !== '' ? entry.unit.trim() : null);
const dirOf = (path) => path.split('/').slice(0, -1).join('/');
const exists = (abs) => statSync(abs, { throwIfNoEntry: false }) !== undefined;

function entries(input, key, problems) {
  const value = input[key];
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    problems.push(`${key} is not an array`);
    return [];
  }
  return value;
}

function placeSites(graph, sites, newFiles, rules, problems) {
  const graphPaths = new Set(graph.files.map((file) => file.path));
  const placed = [];
  sites.forEach((site, i) => {
    if (!isObject(site) || !usable(site.path) || !Number.isInteger(site.line) || site.line < 1 || typeof site.what !== 'string' || site.what === '') {
      problems.push(`site ${i + 1}: needs a root-relative path, a line from 1 and what`);
      return;
    }
    if (isClosedPath(site.path)) {
      problems.push(`closed file ${site.path}: never a site`);
      return;
    }
    const source = readSource(graph.root, site.path);
    if (source === null) {
      problems.push(`no file ${site.path}`);
      return;
    }
    if (typeof source.text !== 'string') {
      problems.push(`cannot read ${site.path}: ${source.reason}`);
      return;
    }
    const lines = countLines(source.text);
    if (site.line > lines) {
      problems.push(`line past the end ${site.path}:${site.line} (${lines} lines)`);
      return;
    }
    const inGraph = graphPaths.has(site.path);
    if (!inGraph && !isTestPath(site.path) && !rules.outside(site.path) && unitOf(site) === null) {
      problems.push(`site ${site.path}:${site.line}: not in the graph; name the unit the file belongs to in "unit"`);
      return;
    }
    placed.push({ at: `${site.path}:${site.line}`, path: site.path, what: site.what, added: false, inGraph, unit: inGraph ? null : unitOf(site) });
  });
  newFiles.forEach((file, i) => {
    if (!isObject(file) || !usable(file.path) || typeof file.what !== 'string' || file.what === '') {
      problems.push(`new file ${i + 1}: needs a root-relative path and what`);
      return;
    }
    if (exists(join(graph.root, file.path))) {
      problems.push(`exists already ${file.path}: list it under sites`);
      return;
    }
    placed.push({ at: `${file.path} (new)`, path: file.path, what: file.what, added: true, inGraph: false, unit: unitOf(file) });
  });
  return placed;
}

// The ends a new dependency may name, and which units start new modules. A unit is new when no
// site and no new file in an existing folder names it.
function ends(graph, placed, rules, problems) {
  const { moduleIds, outside } = rules;
  const unitIds = new Set(placed.filter((p) => p.unit !== null && !isTestPath(p.path) && !outside(p.path)).map((p) => p.unit));
  const candidateIds = new Set(
    placed
      .filter((p) => p.added && p.unit === null && !isTestPath(p.path) && !outside(p.path) && !moduleIds.has(rules.moduleOf(p.path)))
      .map((p) => rules.moduleOf(p.path)),
  );
  for (const p of placed) {
    if (p.unit !== null && (moduleIds.has(p.unit) || candidateIds.has(p.unit))) {
      problems.push(`unit ${quote(p.unit)} of ${p.at}: a graph module or a new module candidate has that id; name the unit the model read differently`);
    }
  }
  const anchored = new Set(
    placed.filter((p) => p.unit !== null && (!p.added || dirOf(p.path) === '' || exists(join(graph.root, dirOf(p.path))))).map((p) => p.unit),
  );
  return { unitIds, candidateIds, newUnit: (p) => p.added && !anchored.has(p.unit) };
}

function where(p, rules, newUnit, touched, candidates, outsidePaths) {
  const module = rules.moduleOf(p.path);
  if (isTestPath(p.path)) {
    return 'test file';
  }
  if (rules.outside(p.path)) {
    outsidePaths.push(p.path);
    touched.set(`${module} (outside the scope)`, false);
    return `module ${module} (outside the scope)`;
  }
  if (p.unit !== null && newUnit(p)) {
    candidates.add(p.unit);
    touched.set(`${p.unit} (new)`, false);
    return `new module candidate ${p.unit} (read by the model)`;
  }
  if (p.unit !== null) {
    touched.set(`${p.unit} (read by the model)`, false);
    return `unit ${p.unit} (read by the model)`;
  }
  if (p.added && !rules.moduleIds.has(module)) {
    candidates.add(module);
    touched.set(`${module} (new)`, false);
    return `new module candidate ${module}`;
  }
  touched.set(module, true);
  return `module ${module}`;
}

function dependencyResults(graph, deps, unchecked, unitIds) {
  const collapsed = graph.collapsed;
  const next = new Map();
  const today = new Set(collapsed.edges.map((edge) => quote([edge.from, edge.to])));
  for (const edge of [...collapsed.edges, ...deps.filter((dep) => unchecked(dep) === undefined)]) {
    if (!next.has(edge.from)) {
      next.set(edge.from, []);
    }
    if (!next.get(edge.from).includes(edge.to)) {
      next.get(edge.from).push(edge.to);
    }
  }
  return deps.map((dep) => {
    const base = { from: dep.from, to: dep.to };
    const out = unchecked(dep);
    if (out !== undefined) {
      return { ...base, result: `not checked (${out} is ${unitIds.has(out) ? 'read by the model' : 'outside the scope'}, and the graph holds none of its imports)` };
    }
    if (today.has(quote([dep.from, dep.to]))) {
      return { ...base, result: 'exists already' };
    }
    const cycle = collapsed.cycles.find((members) => members.includes(dep.from) && members.includes(dep.to));
    if (cycle) {
      return { ...base, result: `inside the existing cycle ${cycle.join(', ')}` };
    }
    const back = new Map([[dep.to, null]]);
    const queue = [dep.to];
    while (queue.length > 0 && !back.has(dep.from)) {
      const v = queue.shift();
      for (const w of next.get(v) ?? []) {
        if (!back.has(w)) {
          back.set(w, v);
          queue.push(w);
        }
      }
    }
    if (!back.has(dep.from)) {
      return { ...base, result: 'no cycle' };
    }
    const path = [];
    for (let v = dep.from; v !== null; v = back.get(v)) {
      path.unshift(v);
    }
    return { ...base, result: `closes the cycle ${dep.from} -> ${path.join(' -> ')}` };
  });
}

/**
 * Count `input`, the sites file's parsed JSON, against `graph`, a graph file read by
 * `readGraphFile`. Returns `{ problems }`, each a line naming one problem, or the count:
 * `{ sites, modulesTouched, outside, candidates, dependencies, tests, scoped }`.
 */
export function countFit(graph, input) {
  if (!isObject(input)) {
    return { problems: ['the sites file is not a JSON object'] };
  }
  const problems = [];
  const sites = entries(input, 'sites', problems);
  const newFiles = entries(input, 'new_files', problems);
  const deps = entries(input, 'new_dependencies', problems);
  const scope = graph.scope.filter((s) => s !== '.');
  const rules = {
    moduleIds: new Set(graph.collapsed.modules.map((module) => module.id)),
    moduleOf: (path) => moduleOf(path, graph.collapsed.depth),
    outside: (path) => scope.length > 0 && !scope.some((s) => path === s || path.startsWith(`${s}/`)),
  };
  const placed = placeSites(graph, sites, newFiles, rules, problems);
  const { unitIds, candidateIds, newUnit } = ends(graph, placed, rules, problems);
  const outsideEnd = (end) => !rules.moduleIds.has(end) && !candidateIds.has(end) && !unitIds.has(end);
  deps.forEach((dep, i) => {
    if (!isObject(dep) || typeof dep.from !== 'string' || typeof dep.to !== 'string') {
      problems.push(`new dependency ${i + 1}: needs from and to`);
      return;
    }
    for (const end of [dep.from, dep.to]) {
      if (outsideEnd(end) && !(usable(end) && rules.outside(end))) {
        problems.push(`no such module ${quote(end)} in new dependency ${dep.from} -> ${dep.to}: not a graph module, a new module candidate, a unit a site names or a module outside the scope`);
      }
    }
    if (dep.from === dep.to) {
      problems.push(`new dependency ${dep.from} -> ${dep.to}: both ends are one module`);
    }
  });
  if (problems.length > 0) {
    return { problems };
  }
  const touched = new Map();
  const candidates = new Set();
  const outsidePaths = [];
  const placedSites = placed.map((p) => ({ at: p.at, where: where(p, rules, newUnit, touched, candidates, outsidePaths), what: p.what }));
  const unchecked = (dep) => [dep.from, dep.to].find((end) => outsideEnd(end) || unitIds.has(end));
  const tests = [...touched]
    .filter(([, inGraph]) => inGraph)
    .map(([id]) => ({
      module: id,
      files: new Set(graph.edges.filter((edge) => isTestPath(edge.from) && !isTestPath(edge.to) && rules.moduleOf(edge.to) === id).map((edge) => edge.from)).size,
    }));
  return {
    sites: placedSites,
    modulesTouched: [...touched.keys()],
    outside: outsidePaths,
    candidates: [...candidates],
    dependencies: dependencyResults(graph, deps, unchecked, unitIds),
    tests,
    scoped: scope.length > 0,
  };
}
