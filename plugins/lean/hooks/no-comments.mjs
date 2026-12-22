#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const GOVERNED_AGENT = 'lean:implementer';
const SLASH = new Set('js jsx ts tsx mjs cjs mts cts go rs java kt swift c h cc cpp hpp cs php dart scala css scss less vue svelte astro'.split(' '));
const HASH = new Set('py rb sh bash zsh'.split(' '));
const MARKUP = new Set('html vue svelte astro'.split(' '));
const TOOL_SETTING = /^(!|<reference\b|@(vitest|jest)-environment\b|go:)/;
const SUPPRESSION_TOKENS = '@ts-(expect-error|ignore|nocheck)|(eslint|oxlint|stylelint)-disable|(biome|prettier|deno-lint)-ignore|(istanbul|c8|v8) ignore|\\bnoqa\\b|\\bnolint\\b|type: ?ignore|(pylint|rubocop): ?disable|pyright: ?ignore|shellcheck disable';
const ONE_LINE_STRING = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;
const SHOWN = 5;
const ELSEWHERE = [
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

function addedComments(before, after, ext) {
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

function applied(text, edit) {
  const before = edit.old_string || '';
  const after = edit.new_string || '';
  if (text === null || !before || !text.includes(before)) {
    return null;
  }
  return edit.replace_all ? text.split(before).join(after) : text.replace(before, () => after);
}

function versionsOf(payload) {
  const input = payload.tool_input || {};
  const onDisk = fs.existsSync(input.file_path) ? fs.readFileSync(input.file_path, 'utf8') : null;
  if (payload.tool_name === 'Write') {
    return [onDisk || '', input.content || ''];
  }
  const edits = payload.tool_name === 'MultiEdit' ? input.edits || [] : payload.tool_name === 'Edit' ? [input] : [];
  const after = edits.reduce(applied, onDisk);
  return after === null ? null : [onDisk, after];
}

function refusal(payload) {
  const agent = String(payload.agent_type || '').replace(/^plugin:/, '');
  const file = (payload.tool_input || {}).file_path;
  if (agent !== GOVERNED_AGENT || !file) {
    return null;
  }
  const ext = path.extname(file).slice(1).toLowerCase();
  const versions = versionsOf(payload);
  const added = versions ? addedComments(versions[0], versions[1], ext) : [];
  if (added.length === 0) {
    return null;
  }
  const shown = added.slice(0, SHOWN).map((line) => `  ${line.slice(0, 100)}`);
  if (added.length > SHOWN) {
    shown.push(`  and ${added.length - SHOWN} more`);
  }
  return [
    `lean refuses this edit to ${path.basename(file)}: it adds comments, and the code this run writes carries none.`,
    ...shown,
    'Send the edit again without them. What a comment would say belongs elsewhere:',
    ...ELSEWHERE,
  ].join('\n');
}

function git(cwd, args, env = process.env) {
  return execFileSync('git', args, { cwd, env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

function changedSince(root, from) {
  const fields = git(root, ['diff', '--name-status', '-M', '-z', from]).split('\0');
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
  const untracked = git(root, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean);
  return [...changed, ...untracked.map((file) => ({ file, was: null }))];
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

function branchSelfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'no-comments-branch-'));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };
  const run = (...args) => git(dir, ['-c', 'user.name=self-test', '-c', 'user.email=self-test@example.com', '-c', 'commit.gpgsign=false', ...args], env);
  const put = (file, content) => fs.writeFileSync(path.join(dir, file), content);
  const kept = '// kept from before\nexport const first = 1;\nexport const second = 2;\nexport const third = 3;\n';
  run('init', '-q', '-b', 'main');
  put('carried.ts', kept);
  put('moved.ts', kept);
  put('removed.ts', kept);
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
  return { checks: 3, failed };
}

function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'no-comments-'));
  let files = 0;
  const fileWith = (name, content) => {
    files += 1;
    const file = path.join(dir, `${files}-${name}`);
    fs.writeFileSync(file, content);
    return file;
  };
  const editIn = (name, content, before, after, agent = GOVERNED_AGENT) => ({
    agent_type: agent,
    tool_name: 'Edit',
    tool_input: { file_path: fileWith(name, content), old_string: before, new_string: after },
  });
  const edit = (name, before, after, agent) => editIn(name, before, before, after, agent);
  const write = (file, content) => ({ agent_type: GOVERNED_AGENT, tool_name: 'Write', tool_input: { file_path: file, content } });
  const existing = fileWith('existing.ts', '/** Kept from before. */\nexport const a = 1;\n');
  const block = '/**\n * Runs one change.\n */\nx';
  const template = 'const css = `\n  old line\n`;';
  const cases = [
    ['a doc comment on new code is refused', edit('a.ts', 'x', '/** The account menu. */\nx'), true],
    ['a line comment is refused', edit('a.ts', 'x', '// sorts the rows\nx'), true],
    ['a multi-line block comment is refused', edit('a.ts', 'x', '/**\n * Runs one change.\n * @param id the task\n */\nx'), true],
    ['a JSX comment is refused', edit('a.tsx', '<a />', '{/* the menu */}\n<a />'), true],
    ['a CSS comment is refused', edit('a.css', 'a{}', '/* layout */\na{}'), true],
    ['a hash comment is refused in Python', edit('a.py', 'x = 1', '# the count\nx = 1'), true],
    ['an HTML comment is refused', edit('a.html', '<p>', '<!-- intro -->\n<p>'), true],
    ['a workaround comment is refused', edit('a.ts', 'x', '// WORKAROUND(date-fns): repeats a skipped day\nx'), true],
    ['a type annotation block is refused', edit('a.js', 'x', "/**\n * @type {import('vite').UserConfig}\n */\nx"), true],
    ['tool settings pass', edit('a.ts', 'x', '// @vitest-environment node\n/// <reference types="vite/client" />\nx'), false],
    ['a tool setting in a block passes', edit('a.ts', 'x', '/**\n * @vitest-environment jsdom\n */\nx'), false],
    ['a Go build line passes', edit('a.go', 'package a', '//go:build linux\npackage a'), false],
    ['a shebang passes', write(path.join(dir, 'run.sh'), '#!/bin/sh\necho ok\n'), false],
    ['a multiplication on its own line is no comment', edit('a.ts', 'x', 'const area = width\n  * height;'), false],
    ['a URL is no comment', edit('a.ts', 'x', "const url = 'https://example.com';"), false],

    ['a type-error suppression is refused', edit('a.tsx', 'x', '// @ts-expect-error Button exposes variants, not className\nx'), true],
    ['a lint suppression is refused', edit('a.ts', 'x', '// eslint-disable-next-line no-console\nx'), true],
    ['a suppression after code is refused', edit('a.ts', 'x', 'log(x); // eslint-disable-line no-console'), true],
    ['a Python suppression after code is refused', edit('a.py', 'x', 'import os  # noqa: F401'), true],
    ['a Python suppression after a string is refused', edit('a.py', 'x', 'name = "a#b"  # noqa: E501'), true],
    ['a suppression named in a one-line string passes', edit('a.spec.ts', 'x', "const fixture = '// eslint-disable-next-line';"), false],
    ['a suppression named in a template string passes', edit('a.ts', 'x', 'const fixture = `\nlog(x); // eslint-disable-line\n`;'), false],
    ['Markdown that names a suppression passes', edit('pr-body.md', 'x', 'Removed the `// @ts-expect-error` lines. See https://example.com on noqa.'), false],
    ['JSON that names a suppression passes', edit('a.json', '{}', '{ "note": "// eslint-disable is refused" }'), false],
    ['markdown is not governed', edit('a.md', 'x', '<!-- note -->\n# Title'), false],

    ['a comment the edit only carries along passes', edit('a.ts', '// old note\nx', '// old note\ny'), false],
    ['a suppression the edit only carries along passes', edit('a.py', 'import os  # noqa: F401\nx', 'import os  # noqa: F401\ny'), false],
    ['a comment elsewhere in the file is left alone', editIn('a.ts', '// old note\nx\ny', 'y', 'z'), false],
    ['a reworded comment is refused', edit('a.ts', '// old note\nx', '// new note\nx'), true],
    ['a second copy of a comment is refused', editIn('a.ts', '// old note\nx\ny', 'y', '// old note\ny'), true],
    ['a moved comment passes', edit('a.ts', '// old note\nx\ny', 'x\n// old note\ny'), false],
    ['deleting a comment passes', edit('a.ts', '// old note\nx', 'x'), false],
    ['deleting one line of a comment passes', edit('a.ts', '// first\n// second\nx', '// first\nx'), false],
    ['deleting one line of a block comment passes', edit('a.ts', '/**\n * first\n * second\n */\nx', '/**\n * first\n */\nx'), false],

    ['a line added inside an existing block comment is refused', editIn('a.ts', block, ' * Runs one change.', ' * Runs one change.\n * Asks first.'), true],
    ['bare prose added inside an existing block comment is refused', editIn('a.ts', '/*\n   existing words\n */\nx', '   existing words', '   existing words\n   more prose'), true],
    ['a comment-like line added inside an existing template string passes', editIn('a.ts', template, '  old line', '  // literal fixture text'), false],
    ['a comment-like line in a new template string passes', edit('a.ts', 'x', 'const css = `\n// not a comment\n`;\nx'), false],
    ['a comment-like line in a Python string passes', edit('a.py', 'x', 'doc = \"\"\"\n# heading\n\"\"\"\nx'), false],
    ['a replacement pattern in the new text is taken literally', editIn('a.ts', '// kept\nx', 'x', '$`y'), false],
    ['a replace-all edit is read at every place', { agent_type: GOVERNED_AGENT, tool_name: 'Edit', tool_input: { file_path: fileWith('a.ts', 'const text = `\nMARK\n`;\nMARK'), old_string: 'MARK', new_string: '// note', replace_all: true } }, true],
    ['an edit whose old text is missing is left to fail', editIn('a.ts', 'x', 'absent', '// note\nabsent'), false],
    ['an edit to a missing file is left to fail', { agent_type: GOVERNED_AGENT, tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'missing.ts'), old_string: 'x', new_string: '// note\nx' } }, false],

    ['a new file with a comment is refused', write(path.join(dir, 'new.ts'), '// helper\nexport const b = 2;\n'), true],
    ["a rewrite that keeps the file's comment passes", write(existing, '/** Kept from before. */\nexport const a = 2;\n'), false],
    ['a rewrite that adds a comment is refused', write(existing, '/** Kept from before. */\n// more\nexport const a = 2;\n'), true],

    ['another agent is not governed', edit('a.ts', 'x', '// note\nx', 'lean:reviewer'), false],
    ['the main conversation is not governed', edit('a.ts', 'x', '// note\nx', null), false],
    ['the plugin-prefixed agent name is governed', edit('a.ts', 'x', '// note\nx', `plugin:${GOVERNED_AGENT}`), true],
    [
      'the edits of a MultiEdit are applied in order',
      { agent_type: GOVERNED_AGENT, tool_name: 'MultiEdit', tool_input: { file_path: fileWith('a.ts', 'x'), edits: [{ old_string: 'x', new_string: 'y' }, { old_string: 'y', new_string: '// note\ny' }] } },
      true,
    ],
  ];
  const failed = cases.filter(([, payload, refused]) => (refusal(payload) !== null) !== refused).map(([name]) => name);
  const message = refusal(edit('a.ts', 'x', '/**\n * Sorts the rows.\n */\nx'));
  if (!message.includes('  Sorts the rows.') || !message.includes('in its names')) {
    failed.push('the refusal names the comment and where its content belongs');
  }
  fs.rmSync(dir, { recursive: true, force: true });
  const branch = branchSelfTest();
  failed.push(...branch.failed);
  console.log(JSON.stringify({ ok: failed.length === 0, checks: cases.length + 1 + branch.checks, failed }, null, 2));
  process.exit(failed.length === 0 ? 0 : 1);
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else if (process.argv.includes('--branch')) {
  const base = process.argv[process.argv.indexOf('--branch') + 1];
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
} else {
  let reason = null;
  try {
    reason = refusal(JSON.parse(fs.readFileSync(0, 'utf8')));
  } catch {
    reason = null;
  }
  if (reason) {
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }));
  }
}
