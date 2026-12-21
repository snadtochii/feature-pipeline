#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const GOVERNED_AGENT = 'feature-lite:implementer';
const SLASH = new Set('js jsx ts tsx mjs cjs mts cts go rs java kt swift c h cc cpp hpp cs php dart scala css scss less vue svelte astro'.split(' '));
const HASH = new Set('py rb sh bash zsh'.split(' '));
const MARKUP = new Set('html vue svelte astro'.split(' '));
const TOOL_SETTING = /^(!|<reference\b|@(vitest|jest)-environment\b|go:)/;
const SUPPRESSION = /(\/\/|\/\*|#|<!--).*(@ts-(expect-error|ignore|nocheck)|(eslint|oxlint|stylelint)-disable|(biome|prettier|deno-lint)-ignore|(istanbul|c8|v8) ignore|\bnoqa\b|\bnolint\b|type: ?ignore|(pylint|rubocop): ?disable|pyright: ?ignore|shellcheck disable)/;
const STRING_FENCE = { slash: /(?<!\\)`/g, hash: /"""|'''/g };
const SHOWN = 5;

function bodyOf(line) {
  return line.replace(/^(\{?\/\*+|\/{2,}|#+|<!--|\*+\/?)\s*/, '').replace(/\s*(\*+\/\}?|-->)\s*$/, '');
}

function commentRuns(text, ext) {
  const slash = SLASH.has(ext);
  const hash = HASH.has(ext);
  const markup = MARKUP.has(ext);
  const fence = slash ? STRING_FENCE.slash : hash ? STRING_FENCE.hash : null;
  const runs = [];
  let closer = null;
  let inString = false;
  let run = null;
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
      } else if ((slash && /^(\/\/|\*(\s|\/|$))/.test(line)) || (hash && line.startsWith('#'))) {
        comment = true;
      }
    }
    const body = comment ? bodyOf(line) : '';
    if (!comment || TOOL_SETTING.test(body)) {
      if (!comment && !inString && SUPPRESSION.test(line)) {
        runs.push({ lines: [line], bodies: [line] });
      }
      if (!comment && fence && (line.match(fence) || []).length % 2 === 1) {
        inString = !inString;
      }
      run = null;
      continue;
    }
    if (!run) {
      run = { lines: [], bodies: [] };
      runs.push(run);
    }
    run.lines.push(line);
    if (body) {
      run.bodies.push(body);
    }
  }
  return runs
    .filter((found) => found.bodies.length > 0)
    .map((found) => ({ text: found.lines.join('\n'), first: found.bodies[0] }));
}

function addedComments(before, after, ext) {
  const known = new Set(commentRuns(before, ext).map((found) => found.text));
  return commentRuns(after, ext).filter((found) => !known.has(found.text));
}

function editsOf(payload) {
  const input = payload.tool_input || {};
  if (payload.tool_name === 'Write') {
    const before = fs.existsSync(input.file_path) ? fs.readFileSync(input.file_path, 'utf8') : '';
    return [[before, input.content || '']];
  }
  if (payload.tool_name === 'Edit') {
    return [[input.old_string || '', input.new_string || '']];
  }
  if (payload.tool_name === 'MultiEdit') {
    return (input.edits || []).map((edit) => [edit.old_string || '', edit.new_string || '']);
  }
  return [];
}

function refusal(payload) {
  const agent = String(payload.agent_type || '').replace(/^plugin:/, '');
  const file = (payload.tool_input || {}).file_path;
  if (agent !== GOVERNED_AGENT || !file) {
    return null;
  }
  const ext = path.extname(file).slice(1).toLowerCase();
  const added = editsOf(payload).flatMap(([before, after]) => addedComments(before, after, ext));
  if (added.length === 0) {
    return null;
  }
  const shown = added.slice(0, SHOWN).map((found) => `  ${found.first.slice(0, 100)}`);
  if (added.length > SHOWN) {
    shown.push(`  and ${added.length - SHOWN} more`);
  }
  return [
    `feature-lite refuses this edit to ${path.basename(file)}: it adds comments, and the code this run writes carries none.`,
    ...shown,
    'Send the edit again without them. What a comment would say belongs elsewhere:',
    '- what the code does: in its names, or nowhere',
    '- why a shortcut is acceptable: nowhere. Fix the shortcut, or name it in pr-body.md',
    '- a workaround for a dependency: in the name of the function that holds it, and in the commit body',
    '- a decision and its reason: in the commit body, or in an ADR where the project keeps them',
    '- a suppressed type or lint error: fix the code, assert a type with the test runner, or change the rule in the tool\'s config',
    '- a comment this change made stale: delete it',
  ].join('\n');
}

function selfTest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'no-comments-'));
  const existing = path.join(dir, 'existing.ts');
  fs.writeFileSync(existing, '/** Kept from before. */\nexport const a = 1;\n');
  const edit = (file, before, after, agent = GOVERNED_AGENT) => ({
    agent_type: agent,
    tool_name: 'Edit',
    tool_input: { file_path: file, old_string: before, new_string: after },
  });
  const write = (file, content) => ({ agent_type: GOVERNED_AGENT, tool_name: 'Write', tool_input: { file_path: file, content } });
  const cases = [
    ['a doc comment on new code is refused', edit('a.ts', 'x', '/** The account menu. */\nx'), true],
    ['a line comment is refused', edit('a.ts', 'x', '// sorts the rows\nx'), true],
    ['a multi-line block comment is refused', edit('a.ts', 'x', '/**\n * Runs one change.\n * @param id the task\n */\nx'), true],
    ['a line added inside an existing block comment is refused', edit('a.ts', ' * Runs one change.\n */', ' * Runs one change.\n * Asks first.\n */'), true],
    ['a generator method is no comment', edit('a.ts', 'x', '*rows() {\n  yield 1;\n}'), false],
    ['a JSX comment is refused', edit('a.tsx', '<a />', '{/* the menu */}\n<a />'), true],
    ['a CSS comment is refused', edit('a.css', 'a{}', '/* layout */\na{}'), true],
    ['a hash comment is refused in Python', edit('a.py', 'x = 1', '# the count\nx = 1'), true],
    ['an HTML comment is refused', edit('a.html', '<p>', '<!-- intro -->\n<p>'), true],
    ['a workaround comment is refused', edit('a.ts', 'x', '// WORKAROUND(date-fns): repeats a skipped day\nx'), true],
    ['tool settings pass', edit('a.ts', 'x', '// @vitest-environment node\n/// <reference types="vite/client" />\nx'), false],
    ['a Go build line passes', edit('a.go', 'package a', '//go:build linux\npackage a'), false],
    ['a type-error suppression is refused', edit('a.tsx', 'x', '// @ts-expect-error Button exposes variants, not className\nx'), true],
    ['a lint suppression is refused', edit('a.ts', 'x', '// eslint-disable-next-line no-console\nx'), true],
    ['a suppression after code is refused', edit('a.ts', 'x', 'log(x); // eslint-disable-line no-console'), true],
    ['a Python suppression after code is refused', edit('a.py', 'x', 'import os  # noqa: F401'), true],
    ['a suppression the edit only carries along passes', edit('a.py', 'import os  # noqa: F401\nx', 'import os  # noqa: F401\ny'), false],
    ['a suppression named inside a template string passes', edit('a.ts', 'x', 'const fixture = `\nlog(x); // eslint-disable-line\n`;'), false],
    ['a type annotation block is refused', edit('a.js', 'x', "/**\n * @type {import('vite').UserConfig}\n */\nx"), true],
    ['a comment the edit only carries along passes', edit('a.ts', '// old note\nx', '// old note\ny'), false],
    ['a reworded comment is refused', edit('a.ts', '// old note\nx', '// new note\nx'), true],
    ['deleting a comment passes', edit('a.ts', '// old note\nx', 'x'), false],
    ['a comment-like line in a template string passes', edit('a.ts', 'x', 'const css = `\n// not a comment\n`;\nx'), false],
    ['a comment-like line in a Python string passes', edit('a.py', 'x', 'doc = """\n# heading\n"""\nx'), false],
    ['a URL is no comment', edit('a.ts', 'x', "const url = 'https://example.com';"), false],
    ['a shebang passes', write(path.join(dir, 'run.sh'), '#!/bin/sh\necho ok\n'), false],
    ['markdown is not governed', edit('a.md', 'x', '<!-- note -->\n# Title'), false],
    ['a new file with a comment is refused', write(path.join(dir, 'new.ts'), '// helper\nexport const b = 2;\n'), true],
    ['a rewrite that keeps the file\'s comment passes', write(existing, '/** Kept from before. */\nexport const a = 2;\n'), false],
    ['a rewrite that adds a comment is refused', write(existing, '/** Kept from before. */\n// more\nexport const a = 2;\n'), true],
    ['another agent is not governed', edit('a.ts', 'x', '// note\nx', 'feature-lite:reviewer'), false],
    ['the main conversation is not governed', edit('a.ts', 'x', '// note\nx', null), false],
    ['the plugin-prefixed agent name is governed', edit('a.ts', 'x', '// note\nx', `plugin:${GOVERNED_AGENT}`), true],
    [
      'every edit of a MultiEdit is read',
      { agent_type: GOVERNED_AGENT, tool_name: 'MultiEdit', tool_input: { file_path: 'a.ts', edits: [{ old_string: 'x', new_string: 'y' }, { old_string: 'p', new_string: '// note\np' }] } },
      true,
    ],
  ];
  const failed = cases.filter(([, payload, refused]) => (refusal(payload) !== null) !== refused).map(([name]) => name);
  const message = refusal(edit('a.ts', 'x', '// sorts the rows\nx'));
  if (!message.includes('sorts the rows') || !message.includes('in its names')) {
    failed.push('the refusal names the comment and where its content belongs');
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(JSON.stringify({ ok: failed.length === 0, checks: cases.length + 1, failed }, null, 2));
  process.exit(failed.length === 0 ? 0 : 1);
}

if (process.argv.includes('--self-test')) {
  selfTest();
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
