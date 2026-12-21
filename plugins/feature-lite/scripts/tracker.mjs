#!/usr/bin/env node
/*
 * State moves and the epic frontier for ticket files under
 * <root>/claudedocs/tickets.
 *
 *   tracker.mjs start    <id>        ticket -> in-progress
 *   tracker.mjs review   <id>        ticket -> in-review
 *   tracker.mjs done     <id>        ticket -> done
 *   tracker.mjs frontier <epic-id>   the epic's children, and the ones ready to build
 *   tracker.mjs --self-test
 *
 * Prints one JSON document. Exit 0 on success, 1 on a ticket or file problem,
 * 2 on a usage error. The root is the main checkout of the working directory's
 * repository, else the working directory, else the folder above either,
 * whichever holds the tree.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STATES = ['backlog', 'in-progress', 'review', 'done'];
const TERMINAL = new Set(['done', 'cancelled', 'partial-completion']);
const TARGETS = { start: ['in-progress', 'in-progress'], review: ['review', 'in-review'], done: ['done', 'done'] };
const ID = /^[A-Z][A-Z0-9]*-\d+$/;
const USAGE = 'usage: feature-lite-tracker <start|review|done> <ticket-id> | frontier <epic-id>';

class Fail extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

const isFile = (file) => fs.existsSync(file) && fs.statSync(file).isFile();
const isDir = (dir) => fs.existsSync(dir) && fs.statSync(dir).isDirectory();
const treeOf = (root) => path.join(root, 'claudedocs', 'tickets');
const list = (value) => (Array.isArray(value) ? value : typeof value === 'string' ? [value] : []);

function clean(raw) {
  const value = raw.trim();
  const quoted = /^(["'])(.*)\1/.exec(value);
  return quoted ? quoted[2] : value.replace(/(^|\s+)#.*$/, '').trim();
}

function frontmatterEnd(lines, file) {
  const end = lines[0]?.trim() === '---' ? lines.findIndex((line, index) => index > 0 && line.trim() === '---') : -1;
  if (end === -1) {
    throw new Fail(`${file}: no frontmatter block`);
  }
  return end;
}

function readFields(file) {
  const fields = {};
  let listKey = null;
  try {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    for (const line of lines.slice(1, frontmatterEnd(lines, file))) {
      const item = /^\s+-\s+(.*)$/.exec(line);
      const pair = /^([A-Za-z_][\w-]*):(.*)$/.exec(line);
      if (item && listKey) {
        fields[listKey].push(clean(item[1]));
      } else if (pair) {
        const value = clean(pair[2]);
        listKey = value === '' ? pair[1] : null;
        fields[pair[1]] = value === '' ? [] : value.startsWith('[') ? value.replace(/^\[|\].*$/g, '').split(',').map(clean).filter(Boolean) : value;
      }
    }
  } catch {
    return {};
  }
  return fields;
}

const statusIn = (file) => (typeof readFields(file).status === 'string' ? readFields(file).status : 'backlog');

function statusLine(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const end = frontmatterEnd(lines, file);
  const at = lines.findIndex((line, index) => index > 0 && index < end && /^status:/.test(line));
  if (at === -1) {
    throw new Fail(`${file}: no status line in its frontmatter`);
  }
  return { lines, at };
}

function setStatus(file, status) {
  const { lines, at } = statusLine(file);
  lines[at] = lines[at].replace(/^(status:[ \t]*)([^\s#]*)/, `$1${status}`);
  fs.writeFileSync(file, lines.join('\n'));
}

function projectRoot(start) {
  const git = spawnSync('git', ['-C', start, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' });
  const main = git.status === 0 ? path.dirname(git.stdout.trim()) : null;
  const found = [main, start, path.dirname(start), main && path.dirname(main)].find((dir) => dir && isDir(treeOf(dir)));
  if (!found) {
    throw new Fail(`no claudedocs/tickets under ${start}, its main checkout or the folder above`);
  }
  return found;
}

function locate(root, id) {
  const tree = treeOf(root);
  const hits = [];
  for (const state of STATES.filter((name) => isDir(path.join(tree, name)))) {
    const top = path.join(tree, state, id);
    if (isFile(path.join(top, 'prd.md'))) {
      hits.push({ kind: 'epic', dir: top });
    } else if (isFile(path.join(top, '01-spec.md'))) {
      hits.push({ kind: 'solo', dir: top });
    }
    for (const epicId of fs.readdirSync(path.join(tree, state))) {
      const epicDir = path.join(tree, state, epicId);
      if (isFile(path.join(epicDir, 'tasks', id, '01-spec.md'))) {
        hits.push({ kind: 'child', dir: path.join(epicDir, 'tasks', id), epicDir });
      }
    }
  }
  if (hits.length !== 1) {
    const found = hits.length === 0 ? 'not found' : `found ${hits.length} times: ${hits.map((hit) => hit.dir).join(', ')}`;
    throw new Fail(`${id}: ${found} under ${tree}`);
  }
  return hits[0];
}

function epicFacts(epicDir) {
  const tasks = path.join(epicDir, 'tasks');
  const ids = isDir(tasks) ? fs.readdirSync(tasks).filter((id) => isFile(path.join(tasks, id, '01-spec.md'))) : [];
  const children = ids.map((id) => {
    const dir = path.join(tasks, id);
    const spec = path.join(dir, '01-spec.md');
    return { id, status: statusIn(spec), dir, repos: list(readFields(spec).repos), blocked_by: list(readFields(spec).blocked_by) };
  });
  const roster = readFields(path.join(epicDir, 'prd.md')).children;
  const declared = Array.isArray(roster) ? roster : [];
  const missing = declared.filter((id) => !ids.includes(id));
  const undeclared = declared.length > 0 ? ids.filter((id) => !declared.includes(id)) : [];
  const warnings = [];
  if (declared.length === 0) {
    warnings.push('roster-unknown: prd.md has no readable children list, so the epic is never promoted');
  }
  if (undeclared.length > 0) {
    warnings.push(`roster-drift: ${undeclared.join(', ')} not in prd.md children`);
  }
  return { children, declared, missing, warnings };
}

function epicTarget(facts) {
  const covered = facts.declared.length > 0 && facts.missing.length === 0;
  const statuses = facts.children.map((child) => child.status);
  if (covered && statuses.every((status) => TERMINAL.has(status))) {
    return TARGETS.done;
  }
  if (covered && statuses.includes('in-review') && statuses.every((status) => status === 'in-review' || TERMINAL.has(status))) {
    return TARGETS.review;
  }
  return TARGETS.start;
}

function moveTo(root, dir, state) {
  const to = path.join(treeOf(root), state, path.basename(dir));
  if (to !== dir) {
    if (fs.existsSync(to)) {
      throw new Fail(`cannot move ${dir}: ${to} already exists`);
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.renameSync(dir, to);
  }
  return to;
}

function transition(root, id, verb) {
  const hit = locate(root, id);
  const [folder, status] = TARGETS[verb];
  if (hit.kind === 'epic') {
    throw new Fail(`${id} is an epic: its state follows its children, so ${verb} a child`);
  }
  statusLine(path.join(hit.dir, '01-spec.md'));
  if (hit.kind === 'solo') {
    const dir = moveTo(root, hit.dir, folder);
    setStatus(path.join(dir, '01-spec.md'), status);
    return { id, status, dir };
  }
  statusLine(path.join(hit.epicDir, 'prd.md'));
  const facts = epicFacts(hit.epicDir);
  facts.children.find((child) => child.id === id).status = status;
  const [epicFolder, epicStatus] = epicTarget(facts);
  const epicDir = moveTo(root, hit.epicDir, epicFolder);
  setStatus(path.join(epicDir, 'tasks', id, '01-spec.md'), status);
  setStatus(path.join(epicDir, 'prd.md'), epicStatus);
  return { id, status, dir: path.join(epicDir, 'tasks', id), epic: { id: path.basename(epicDir), status: epicStatus, dir: epicDir }, warnings: facts.warnings };
}

function frontier(root, id) {
  const hit = locate(root, id);
  if (hit.kind !== 'epic') {
    throw new Fail(`${id} is not an epic`);
  }
  const facts = epicFacts(hit.dir);
  const statuses = new Map(facts.children.map((child) => [child.id, child.status]));
  const landed = (blocker) => {
    if (statuses.has(blocker)) {
      return ['done', 'cancelled', 'in-review'].includes(statuses.get(blocker));
    }
    try {
      const hit = locate(root, blocker);
      return ['done', 'cancelled'].includes(statusIn(path.join(hit.dir, hit.kind === 'epic' ? 'prd.md' : '01-spec.md')));
    } catch {
      return false;
    }
  };
  const children = facts.children.map((child) => ({ ...child, waiting_on: child.blocked_by.filter((blocker) => !landed(blocker)) }));
  const open = (child) => child.status === 'backlog' || child.status === 'in-progress';
  return {
    id,
    status: statusIn(path.join(hit.dir, 'prd.md')),
    dir: hit.dir,
    ready: children.filter((child) => open(child) && child.waiting_on.length === 0).map((child) => child.id),
    complete: epicTarget(facts) === TARGETS.review,
    children,
    missing: facts.missing,
    warnings: facts.warnings,
  };
}

function run(argv) {
  const [verb, id, ...rest] = argv;
  if (rest.length > 0 || !(verb === 'frontier' || verb in TARGETS) || !ID.test(id ?? '')) {
    throw new Fail(USAGE, 2);
  }
  const root = projectRoot(process.cwd());
  return verb === 'frontier' ? frontier(root, id) : transition(root, id, verb);
}

function selfTest() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tracker-self-test-')));
  const failures = [];
  let checks = 0;
  const check = (name, actual, expected) => {
    checks += 1;
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  };
  const fails = (name, fn, pattern) => {
    checks += 1;
    try {
      fn();
      failures.push(`${name}: did not fail`);
    } catch (error) {
      if (!pattern.test(error.message)) {
        failures.push(`${name}: failed with "${error.message}"`);
      }
    }
  };
  const write = (rel, text) => {
    const file = path.join(treeOf(root), rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  const spec = (id, extra = '') =>
    `---\nid: ${id}\ntitle: "Ticket #${id}"\nstatus: backlog         # backlog | in-progress\n${extra}---\n\n## Description\nstatus: untouched\n`;
  const at = (rel) => fs.existsSync(path.join(treeOf(root), rel));
  const raw = (rel) => fs.readFileSync(path.join(treeOf(root), rel), 'utf8');
  const move = (id, verb) => transition(root, id, verb);
  const state = (result) => path.relative(treeOf(root), result.epic?.dir ?? result.dir).split(path.sep)[0];
  try {
    write('backlog/T-1/01-spec.md', spec('T-1'));
    write('backlog/T-1/exploration.md', 'notes\n');
    check('start solo', [state(move('T-1', 'start')), at('in-progress/T-1/exploration.md'), at('backlog/T-1')], ['in-progress', true, false]);
    check('status line keeps its comment', /^status: in-progress         # backlog \| in-progress$/m.test(raw('in-progress/T-1/01-spec.md')), true);
    check('body status text untouched', raw('in-progress/T-1/01-spec.md').includes('\nstatus: untouched\n'), true);
    check('start is idempotent', move('T-1', 'start').status, 'in-progress');
    check('review solo', [move('T-1', 'review').status, at('review/T-1/01-spec.md')], ['in-review', true]);
    check('done solo', [move('T-1', 'done').status, at('done/T-1/exploration.md')], ['done', true]);
    check('start again from done', state(move('T-1', 'start')), 'in-progress');
    move('T-1', 'done');

    write('backlog/E-1/prd.md', '---\nid: E-1\nkind: epic\nchildren: [E-2, E-3, E-4]   # roster\nstatus: backlog\n---\n');
    write('backlog/E-1/tasks/E-2/01-spec.md', spec('E-2', 'repos:\n  - api\n'));
    write('backlog/E-1/tasks/E-3/01-spec.md', spec('E-3', 'blocked_by: [E-2, T-1, T-99]\n'));
    let epic = frontier(root, 'E-1');
    check('frontier', [epic.status, epic.ready, epic.missing, epic.complete], ['backlog', ['E-2'], ['E-4'], false]);
    check('child facts', epic.children.map((child) => [child.id, child.repos, child.waiting_on]), [['E-2', ['api'], []], ['E-3', [], ['E-2', 'T-99']]]);
    fails('epic cannot be started', () => move('E-1', 'start'), /is an epic/);
    fails('frontier of a ticket', () => frontier(root, 'T-1'), /not an epic/);
    const child = move('E-2', 'start');
    check('start child moves the subtree', [child.status, state(child), child.epic.status, at('in-progress/E-1/tasks/E-3/01-spec.md')], ['in-progress', 'in-progress', 'in-progress', true]);
    check('started child stays ready', frontier(root, 'E-1').ready, ['E-2']);
    check('review child, sibling unstarted', [move('E-2', 'review').status, frontier(root, 'E-1').status], ['in-review', 'in-progress']);
    write('backlog/T-99/01-spec.md', spec('T-99').replace('status: backlog ', 'status: done    '));
    check('in-review sibling and done outsider unblock', frontier(root, 'E-1').ready, ['E-3']);
    move('E-3', 'start');
    check('declared child without a spec keeps the epic in progress', state(move('E-3', 'review')), 'in-progress');
    write('in-progress/E-1/tasks/E-4/01-spec.md', spec('E-4').replace('status: backlog ', 'status: cancelled '));
    check('a child cancelled by hand completes the frontier', [frontier(root, 'E-1').status, frontier(root, 'E-1').complete], ['in-progress', true]);
    check('all in review or terminal', [state(move('E-3', 'review')), frontier(root, 'E-1').status, frontier(root, 'E-1').ready], ['review', 'in-review', []]);
    check('one done, one in review', state(move('E-2', 'done')), 'review');
    check('all terminal', [state(move('E-3', 'done')), frontier(root, 'E-1').status, at('done/E-1/tasks/E-2/01-spec.md')], ['done', 'done', true]);
    check('restart pulls the epic back', state(move('E-3', 'start')), 'in-progress');

    write('backlog/R-1/prd.md', '---\nid: R-1\nkind: epic\nstatus: backlog\n---\n');
    write('backlog/R-1/tasks/R-2/01-spec.md', spec('R-2'));
    move('R-2', 'start');
    const unknown = move('R-2', 'done');
    check('unreadable roster never promotes', [state(unknown), unknown.warnings.length], ['in-progress', 1]);
    write('backlog/D-1/prd.md', '---\nid: D-1\nkind: epic\nchildren:\n  - D-2\nstatus: backlog\n---\n');
    write('backlog/D-1/tasks/D-2/01-spec.md', spec('D-2'));
    write('backlog/D-1/tasks/D-3/01-spec.md', spec('D-3'));
    check('roster drift warns', frontier(root, 'D-1').warnings.length, 1);
    move('D-2', 'start');
    check('undeclared child still has to finish', state(move('D-2', 'done')), 'in-progress');
    write('done/K-1/01-spec.md', spec('K-1').replace('status: backlog ', 'status: cancelled '));
    write('done/G-1/prd.md', '---\nid: G-1\nkind: epic\nstatus: done\n---\n');
    write('backlog/B-1/prd.md', '---\nid: B-1\nkind: epic\nchildren: [B-2, B-3]\nstatus: backlog\n---\n');
    write('backlog/B-1/tasks/B-2/01-spec.md', spec('B-2').replace('status: backlog ', 'status: cancelled '));
    write('backlog/B-1/tasks/B-3/01-spec.md', spec('B-3', 'blocked_by: [B-2, K-1, G-1]\n'));
    check('cancelled blockers and a done epic unblock', frontier(root, 'B-1').ready, ['B-3']);

    write('backlog/X-1/01-spec.md', spec('X-1'));
    write('done/X-1/01-spec.md', spec('X-1'));
    fails('duplicate id', () => move('X-1', 'start'), /found 2 times/);
    fails('unknown id', () => move('T-404', 'start'), /not found/);
    write('backlog/N-1/01-spec.md', '---\nid: N-1\n---\n');
    fails('no status line', () => move('N-1', 'start'), /no status line/);
    check('failed start leaves the ticket', [at('backlog/N-1/01-spec.md'), at('in-progress/N-1')], [true, false]);
    write('backlog/P-1/prd.md', '---\nid: P-1\nkind: epic\nchildren: [P-2]\n---\n');
    write('backlog/P-1/tasks/P-2/01-spec.md', spec('P-2'));
    fails('epic without a status line', () => move('P-2', 'start'), /no status line/);
    check('failed child start changes nothing', /^status: backlog /m.test(raw('backlog/P-1/tasks/P-2/01-spec.md')), true);
    write('backlog/Q-1/prd.md', '---\nid: Q-1\nkind: epic\nchildren: [Q-2]\nstatus: backlog\n---\n');
    write('backlog/Q-1/tasks/Q-2/01-spec.md', spec('Q-2'));
    write('in-progress/Q-1/other.md', 'occupied\n');
    fails('occupied epic destination', () => move('Q-2', 'start'), /already exists/);
    check('failed epic move leaves the child', /^status: backlog /m.test(raw('backlog/Q-1/tasks/Q-2/01-spec.md')), true);
    write('backlog/C-1/01-spec.md', spec('C-1'));
    write('in-progress/C-1/other.md', 'occupied\n');
    fails('occupied destination', () => move('C-1', 'start'), /already exists/);
    check('failed move leaves the ticket', [at('backlog/C-1/01-spec.md'), /^status: backlog /m.test(raw('backlog/C-1/01-spec.md'))], [true, true]);

    const cli = (cwd, ...args) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...args], { cwd, encoding: 'utf8' });
    check('cli frontier', JSON.parse(cli(root, 'frontier', 'D-1').stdout).ready, ['D-3']);
    check('cli usage errors', [cli(root).status, cli(root, 'start', 'bad id').status, cli(root, 'show', 'T-1').status, cli(root, 'start', 'T-1', 'extra').status], [2, 2, 2, 2]);
    const missing = cli(root, 'start', 'T-404');
    check('cli ticket error', [missing.status, JSON.parse(missing.stderr).ok], [1, false]);
    const repo = path.join(root, 'repo');
    const linked = path.join(root, 'linked');
    const git = (...args) => spawnSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
    fs.mkdirSync(repo);
    git('init', '-q');
    git('commit', '-q', '--allow-empty', '-m', 'init');
    git('worktree', 'add', '-q', linked);
    check('root above the repository', JSON.parse(cli(repo, 'frontier', 'D-1').stdout).dir, path.join(treeOf(root), 'in-progress', 'D-1'));
    write('../../repo/claudedocs/tickets/backlog/W-1/01-spec.md', spec('W-1'));
    check('root from a linked worktree', JSON.parse(cli(linked, 'start', 'W-1').stdout).dir, path.join(treeOf(repo), 'in-progress', 'W-1'));
    fs.mkdirSync(treeOf(linked), { recursive: true });
    check('main checkout wins over a ticket folder in a worktree', JSON.parse(cli(linked, 'review', 'W-1').stdout).dir, path.join(treeOf(repo), 'review', 'W-1'));
    check('no ticket tree', cli(os.tmpdir(), 'start', 'T-1').status, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  process.stdout.write(`${JSON.stringify({ ok: failures.length === 0, checks, failures }, null, 2)}\n`);
  process.exit(failures.length === 0 ? 0 : 1);
}

if (process.argv[2] === '--self-test') {
  selfTest();
} else {
  try {
    process.stdout.write(`${JSON.stringify(run(process.argv.slice(2)), null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ ok: false, error: error.message })}\n`);
    process.exit(error instanceof Fail ? error.code : 1);
  }
}
