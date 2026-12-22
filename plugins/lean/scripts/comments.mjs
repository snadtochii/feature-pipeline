#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SLASH = new Set('js jsx ts tsx mjs cjs mts cts go rs java kt swift c h cc cpp hpp cs php dart scala css scss less vue svelte astro'.split(' '));
const HASH = new Set('py rb sh bash zsh'.split(' '));
const MARKUP = new Set('html vue svelte astro'.split(' '));
const TOOL_SETTING = /^(!|<reference\b|@(vitest|jest)-environment\b|go:)/;
const SUPPRESSION_TOKENS = '@ts-(expect-error|ignore|nocheck)|(eslint|oxlint|stylelint)-disable|(biome|prettier|deno-lint)-ignore|(istanbul|c8|v8) ignore|\\bnoqa\\b|\\bnolint\\b|type: ?ignore|(pylint|rubocop): ?disable|pyright: ?ignore|shellcheck disable';
const ONE_LINE_STRING = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
export const ELSEWHERE = [
  '- what the code does: in its names, or nowhere',
  '- why a shortcut is acceptable: nowhere. Fix the shortcut, or name it in pr-body.md',
  '- a workaround for a dependency: in the name of the function that holds it, and in the commit body',
  '- a decision and its reason: in the commit body, or in an ADR where the project keeps them',
  "- a suppressed type or lint error: fix the code, assert a type with the test runner, or change the rule in the tool's config",
  '- a comment this change made stale: delete it',
];

function bodyOf(line) {
  return line.replace(/^(\{?\/\*+|\/{2,}|#+|<!--|\*+\/?)\s*/, '').replace(/\s*(\*+\/\}?|-->)\s*$/, '');
}

function commentLines(text, ext) {
  const slash = SLASH.has(ext);
  const hash = HASH.has(ext);
  const markup = MARKUP.has(ext);
  if (!slash && !hash && !markup) {
    return [];
  }
  const openers = [slash && '\\/\\/|\\/\\*', hash && '#', markup && '<!--'].filter(Boolean).join('|');
  const suppression = new RegExp(`(${openers}).*(${SUPPRESSION_TOKENS})`);
  const found = [];
  let closer = null;
  let inString = false;
  let run = 0;
  let inRun = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    let comment = false;
    if (closer) {
      comment = true;
      if (line.includes(closer)) {
        closer = null;
      }
    } else if (!inString) {
      const opened = slash && /^\{?\/\*/.test(line) ? '*/' : markup && line.startsWith('<!--') ? '-->' : null;
      if (opened) {
        comment = true;
        if (!line.slice(line.indexOf(opened === '*/' ? '/*' : '<!--') + 2).includes(opened)) {
          closer = opened;
        }
      } else if ((slash && line.startsWith('//')) || (hash && line.startsWith('#'))) {
        comment = true;
      }
    }
    if (comment) {
      const body = bodyOf(line);
      if (TOOL_SETTING.test(body)) {
        inRun = false;
        continue;
      }
      if (!inRun) {
        run += 1;
        inRun = true;
      }
      found.push({ text: line, body, run });
      continue;
    }
    inRun = false;
    const code = line.replace(ONE_LINE_STRING, '""');
    if (!inString && suppression.test(code)) {
      run += 1;
      found.push({ text: line, body: line, run });
    }
    const fences = slash ? code.match(/(?<!\\)`/g) : hash ? line.match(/\"\"\"|'''/g) : null;
    if (fences && fences.length % 2 === 1) {
      inString = !inString;
    }
  }
  const worded = new Set(found.filter((line) => line.body).map((line) => line.run));
  return found.filter((line) => worded.has(line.run));
}

export function addedComments(before, after, ext) {
  const unclaimed = new Map();
  for (const { text } of commentLines(before, ext)) {
    unclaimed.set(text, (unclaimed.get(text) || 0) + 1);
  }
  const addedByRun = new Map();
  for (const line of commentLines(after, ext)) {
    const count = unclaimed.get(line.text) || 0;
    if (count > 0) {
      unclaimed.set(line.text, count - 1);
    } else {
      addedByRun.set(line.run, [...(addedByRun.get(line.run) || []), line]);
    }
  }
  return [...addedByRun.values()].map((lines) => (lines.find((line) => line.body) || lines[0])).map((line) => line.body || line.text);
}

function git(cwd, args, env = process.env) {
  return execFileSync('git', args, { cwd, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

function workingTreeDiff(root, from) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'lean-comments-'));
  const env = { ...process.env, GIT_INDEX_FILE: path.join(scratch, 'index') };
  try {
    const index = path.resolve(root, git(root, ['rev-parse', '--git-path', 'index']).trim());
    if (fs.existsSync(index)) {
      fs.copyFileSync(index, env.GIT_INDEX_FILE);
    }
    git(root, ['add', '-A'], env);
    return git(root, ['diff', '--cached', '--name-status', '-M', '-z', from], env);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

function changedSince(root, from) {
  const fields = workingTreeDiff(root, from).split('\0');
  const changed = [];
  let at = 0;
  while (at < fields.length - 1) {
    const status = fields[at][0];
    if (status === 'R') {
      changed.push({ file: fields[at + 2], was: fields[at + 1] });
      at += 3;
    } else {
      if (status !== 'D') {
        changed.push({ file: fields[at + 1], was: status === 'A' ? null : fields[at + 1] });
      }
      at += 2;
    }
  }
  return changed;
}

function branchComments(cwd, base) {
  const root = git(cwd, ['rev-parse', '--show-toplevel']).trim();
  const from = git(root, ['merge-base', base, 'HEAD']).trim();
  const found = [];
  for (const { file, was } of changedSince(root, from)) {
    const ext = path.extname(file).slice(1).toLowerCase();
    const onDisk = path.join(root, file);
    if (!SLASH.has(ext) && !HASH.has(ext) && !MARKUP.has(ext)) {
      continue;
    }
    if (!fs.lstatSync(onDisk, { throwIfNoEntry: false })?.isFile()) {
      continue;
    }
    const before = was === null ? '' : git(root, ['show', `${from}:${was}`]);
    const added = addedComments(before, fs.readFileSync(onDisk, 'utf8'), ext);
    if (added.length > 0) {
      found.push({ file, added });
    }
  }
  return found;
}

function branchReport(found) {
  if (found.length === 0) {
    return null;
  }
  return [
    'lean-comments: this branch adds comments, and the code a run writes carries none.',
    ...found.flatMap(({ file, added }) => [file, ...added.map((line) => `  ${line.slice(0, 100)}`)]),
    'Remove them and commit. What a comment would say belongs elsewhere:',
    ...ELSEWHERE,
  ].join('\n');
}

function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'no-comments-branch-'));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };
  const run = (...args) => git(dir, ['-c', 'user.name=self-test', '-c', 'user.email=self-test@example.com', '-c', 'commit.gpgsign=false', ...args], env);
  const put = (file, content) => fs.writeFileSync(path.join(dir, file), content);
  const kept = '// kept from before\nexport const first = 1;\nexport const second = 2;\nexport const third = 3;\n';
  run('init', '-q', '-b', 'main');
  put('carried.ts', kept);
  put('moved.ts', kept);
  put('removed.ts', kept);
  put('shifted.ts', '// shifts with its file\nexport const shifted = [1, 2, 3, 4];\nexport const total = shifted.length;\n');
  put('quiet.py', 'import os\n');
  run('add', '-A');
  run('commit', '-q', '-m', 'base');
  run('checkout', '-q', '-b', 'work');
  const clean = branchComments(dir, 'main').length === 0;
  put('carried.ts', `${kept}export const fourth = 4;\n`);
  fs.renameSync(path.join(dir, 'moved.ts'), path.join(dir, 'renamed.ts'));
  fs.rmSync(path.join(dir, 'removed.ts'));
  put('committed.ts', '// sorts the rows\nexport const b = 2;\n');
  put('quiet.py', 'import os  # noqa: F401\n');
  put('setting.ts', '// @vitest-environment node\nexport const c = 3;\n');
  put('notes.md', '<!-- note -->\n# Title\n');
  run('add', '-A');
  run('commit', '-q', '-m', 'work');
  put('untracked.tsx', '{/* the menu */}\n');
  fs.renameSync(path.join(dir, 'shifted.ts'), path.join(dir, 'shifted-unstaged.ts'));
  put('carried.ts', `${kept}export const fourth = 4;\n/** Not yet committed. */\nexport const fifth = 5;\n`);
  const found = branchComments(dir, 'main');
  const report = branchReport(found) || '';
  fs.rmSync(dir, { recursive: true, force: true });
  const failed = [];
  if (!clean) {
    failed.push('a branch with no change reports nothing');
  }
  if (found.map(({ file }) => file).sort().join(' ') !== 'carried.ts committed.ts quiet.py untracked.tsx') {
    failed.push('the branch check names the committed, uncommitted and untracked files that add a comment, and no other');
  }
  if (!report.includes('committed.ts\n  sorts the rows') || !report.includes('  Not yet committed.') || report.includes('kept from before')) {
    failed.push('the branch report lists each added comment under its file and leaves carried ones out');
  }
  console.log(JSON.stringify({ ok: failed.length === 0, checks: 3, failed }, null, 2));
  process.exit(failed.length === 0 ? 0 : 1);
}

function main() {
  const base = process.argv[2];
  if (base === '--self-test') {
    selfTest();
  }
  if (!base) {
    console.error('usage: lean-comments <base-branch>');
    process.exit(2);
  }
  let report = null;
  try {
    report = branchReport(branchComments(process.cwd(), base));
  } catch (error) {
    console.error(`lean-comments: ${String(error.stderr || error.message).trim()}`);
    process.exit(2);
  }
  if (report) {
    console.log(report);
    process.exit(1);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
