#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const TRACKER = 'docs/agents/tracker.md';
const LISTED_COMMAND = /^\s*\d+\.\s+`([^`]+)`\s*$/;
const LIST_ITEM = /^\s*(?:\d+[.)]|[-*+])\s/;
const COMMAND_LIMIT_MS = 6 * 60 * 1000;
const TAIL_LINES = 25;
const RUNNER_ENVIRONMENT = [
  'PATH',
  'HOME',
  'USER',
  'LOGNAME',
  'SHELL',
  'LANG',
  'LC_ALL',
  'LC_CTYPE',
  'TMPDIR',
  'PNPM_HOME',
  'COREPACK_HOME',
  'XDG_CACHE_HOME',
  'XDG_CONFIG_HOME',
  'XDG_DATA_HOME',
];
const INSTALL_BY_LOCKFILE = [
  ['pnpm-lock.yaml', 'pnpm install --frozen-lockfile'],
  ['package-lock.json', 'npm ci'],
  ['yarn.lock', 'yarn install --immutable'],
  ['bun.lockb', 'bun install --frozen-lockfile'],
  ['bun.lock', 'bun install --frozen-lockfile'],
];

const problems = [];

function say(result, subject, detail = '') {
  console.log(`${result.padEnd(9)} ${subject.padEnd(33)} ${detail}`.trimEnd());
}

function quote(lines) {
  lines.forEach((line) => console.log(`            ${line.slice(0, 200)}`));
}

function fail(subject, detail, output = []) {
  problems.push(subject);
  say('FAILED', subject, detail);
  quote(output.slice(-TAIL_LINES));
}

function git(folder, args) {
  return execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: folder,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
}

function fileNames(folder) {
  return fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));
}

function readList(markdown) {
  const lines = markdown.split(/\r?\n/);
  const heading = lines.findIndex((line) => /^##\s+Checks\s*$/.test(line));
  const below = heading === -1 ? [] : lines.slice(heading + 1);
  const nextHeading = below.findIndex((line) => /^##\s/.test(line));
  const section = nextHeading === -1 ? below : below.slice(0, nextHeading);
  return {
    commands: section.map((line) => LISTED_COMMAND.exec(line)?.[1]).filter(Boolean),
    skipped: section.filter((line) => LIST_ITEM.test(line) && !LISTED_COMMAND.test(line)),
  };
}

function copyWhatGitWouldCommit(root) {
  const copy = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'guild-setup-'));
  const listed = git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']);
  for (const name of new Set(listed.split('\0').filter(Boolean))) {
    const source = path.join(root, name);
    if (fs.lstatSync(source, { throwIfNoEntry: false })) {
      fs.cpSync(source, path.join(copy, name), { recursive: true, verbatimSymlinks: true });
    }
  }
  git(copy, ['init', '--quiet']);
  git(copy, ['add', '--all', '--force']);
  const author = [
    '-c',
    'user.name=copy',
    '-c',
    'user.email=copy@localhost',
    '-c',
    'commit.gpgsign=false',
  ];
  git(copy, [...author, 'commit', '--quiet', '--message', 'copy']);
  return copy;
}

function restore(copy) {
  git(copy, ['reset', '--quiet', '--hard']);
  git(copy, ['clean', '--quiet', '--force', '-d']);
}

function run(command, copy) {
  const kept = RUNNER_ENVIRONMENT.filter((name) => process.env[name] !== undefined);
  const started = Date.now();
  const result = spawnSync('sh', ['-c', command], {
    cwd: copy,
    env: { ...Object.fromEntries(kept.map((name) => [name, process.env[name]])), CI: '1' },
    encoding: 'utf8',
    timeout: COMMAND_LIMIT_MS,
    maxBuffer: 256 * 1024 * 1024,
  });
  return {
    passed: result.status === 0,
    reason: result.error ? result.error.message : `exit ${result.status}`,
    seconds: Math.round((Date.now() - started) / 1000),
    output: stripVTControlCharacters(`${result.stdout}\n${result.stderr}`)
      .replaceAll(`${copy}${path.sep}`, '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    changed: git(copy, ['diff', '--name-only', '-z']).split('\0').filter(Boolean),
  };
}

function expectGreen(command, copy) {
  const result = run(command, copy);
  if (!result.passed) {
    fail(command, result.reason, result.output);
  } else if (result.changed.length > 0) {
    fail(command, `changed tracked files: ${result.changed.join(', ')}`);
    git(copy, ['add', '--all']);
  } else {
    say('green', command, `${result.seconds}s`);
  }
  return result.passed;
}

function proveGreen(commands, copy) {
  const install = INSTALL_BY_LOCKFILE.find(([lockfile]) =>
    fs.existsSync(path.join(copy, lockfile)),
  );
  if (!install || expectGreen(install[1], copy)) {
    commands.forEach((command) => expectGreen(command, copy));
  }
}

function proveRed(mistake, folder, commands, copy) {
  const [word, ...rest] = mistake.split('-');
  const message = rest.join('-');
  const command = commands.find((candidate) => candidate.split(/[^A-Za-z0-9]+/).includes(word));
  if (!command) {
    say('left out', mistake, `no command on the list has the word "${word}"`);
    return null;
  }
  const planted = fileNames(folder);
  fs.cpSync(folder, copy, { recursive: true });
  git(copy, ['add', '--all']);
  const { passed, output, changed } = run(command, copy);
  restore(copy);
  const rewritten = changed.filter((name) => planted.includes(name));
  const naming = output.findIndex((line) =>
    planted.some((name) => line.includes(path.basename(name))),
  );
  const saying = message === '' ? -1 : output.findIndex((line) => line.includes(message));
  if (passed && rewritten.length > 0) {
    say('red', mistake, command);
    quote([`rewrote ${rewritten.join(', ')}`]);
  } else if (passed) {
    fail(mistake, `\`${command}\` passed with the mistake in place`);
  } else if (message === '') {
    fail(mistake, `add the message you expect to the folder's name: "${word}-<message>"`, output);
  } else if (naming === -1 || saying === -1) {
    const missing = naming === -1 ? `naming ${planted.join(' or ')}` : `saying "${message}"`;
    fail(mistake, `\`${command}\` failed without ${missing}`, output);
  } else {
    say('red', mistake, command);
    quote(
      [...new Set([Math.min(naming, saying), Math.max(naming, saying)])].map((at) => output[at]),
    );
  }
  return command;
}

function prove(root, mistakes) {
  const tracker = path.join(root, TRACKER);
  const { commands, skipped } = readList(
    fs.existsSync(tracker) ? fs.readFileSync(tracker, 'utf8') : '',
  );
  skipped.forEach((line) => fail(line.trim(), `fp-checks skips this line of ${TRACKER}`));
  if (commands.length === 0) {
    fail(TRACKER, 'lists no command under "## Checks"');
  }
  if (problems.length > 0) {
    return;
  }
  const copy = copyWhatGitWouldCommit(root);
  try {
    proveGreen(commands, copy);
    if (problems.length > 0) {
      return;
    }
    const folders = fs
      .readdirSync(mistakes, { withFileTypes: true })
      .filter((entry) => entry.isDirectory());
    const tried = folders.map(({ name }) =>
      proveRed(name, path.join(mistakes, name), commands, copy),
    );
    commands
      .filter((command) => !tried.includes(command))
      .forEach((command) => fail(command, 'has no planted mistake'));
  } finally {
    fs.rmSync(copy, { recursive: true, force: true });
  }
}

if (process.argv[2] === '--self-test') {
  const { selfTest } = await import('./prove-self-test.mjs');
  selfTest();
}

const mistakes = process.argv[2];
if (process.argv.length !== 3 || !fs.existsSync(mistakes)) {
  console.error('usage: prove.mjs <folder with one subfolder per planted mistake>');
  process.exit(2);
}
prove(git(process.cwd(), ['rev-parse', '--show-toplevel']).trim(), path.resolve(mistakes));
console.log(problems.length === 0 ? '\nProven.' : `\nNot proven: ${problems.length} to fix.`);
process.exit(problems.length === 0 ? 0 : 1);
