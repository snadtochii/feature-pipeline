import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROVE = fileURLToPath(new URL('./prove.mjs', import.meta.url));
const FORMAT = 'node format.mjs';
const LINT = 'node lint.mjs';
const LOCKFILE = { 'pnpm-lock.yaml': '' };
const SPACES = { 'format/src/planted.txt': 'spaces   ' };
const BAD_WORD = { 'lint-bad word/src/planted.txt': 'bad\n' };
const PROJECT = {
  'src/start.txt': 'fine\n',
  'format.mjs': `import fs from 'node:fs';
for (const name of fs.readdirSync('src')) {
  fs.writeFileSync('src/' + name, fs.readFileSync('src/' + name, 'utf8').trimEnd() + '\\n');
}
`,
  'lint.mjs': `import fs from 'node:fs';
const found = fs.readdirSync('src').find((name) => fs.readFileSync('src/' + name, 'utf8').includes('bad'));
if (found) {
  console.error('src/' + found + ': bad word');
  process.exit(1);
}
`,
};

function write(folder, files) {
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    fs.writeFileSync(path.join(folder, name), text);
  }
}

function tracker(lines) {
  return { 'docs/agents/tracker.md': `# Tracker\n\n## Checks\n\n${lines.join('\n')}\n\n## Branches\n\n1. \`node not-a-check.mjs\`\n` };
}

function listed(...commands) {
  return tracker(commands.map((command, index) => `${index + 1}. \`${command}\``));
}

function runIn(home, { files, mistakes, install = '' }) {
  const repository = path.join(home, 'repository');
  const planted = path.join(home, 'mistakes');
  const temporary = path.join(home, 'temporary');
  const tools = path.join(home, 'tools');
  fs.mkdirSync(temporary);
  write(repository, { ...PROJECT, ...files });
  write(planted, mistakes);
  write(tools, { pnpm: `#!/bin/sh\n${install}\n` });
  fs.chmodSync(path.join(tools, 'pnpm'), 0o755);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull, TMPDIR: temporary, PATH: [tools, process.env.PATH].join(path.delimiter) };
  const git = (...args) => execFileSync('git', args, { cwd: repository, env, encoding: 'utf8' });
  git('init', '--quiet');
  const before = git('status', '--porcelain', '--untracked-files=all');
  const { status, stdout } = spawnSync(process.execPath, [PROVE, planted], { cwd: repository, env, encoding: 'utf8' });
  return {
    status,
    output: stdout,
    untouched: git('status', '--porcelain', '--untracked-files=all') === before && fs.readdirSync(temporary).length === 0,
  };
}

function run(scenario) {
  const home = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'guild-setup-self-test-'));
  try {
    return runIn(home, scenario);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}

const SCENARIOS = [
  {
    name: 'a green list whose every check catches its mistake is proven, and a word off the list is left out',
    files: { ...LOCKFILE, ...listed(FORMAT, LINT) },
    mistakes: { ...SPACES, ...BAD_WORD, 'build-denied/src/planted.txt': 'x\n' },
    status: 0,
    says: ['green     pnpm install --frozen-lockfile', 'green     node format.mjs', 'rewrote src/planted.txt', 'src/planted.txt: bad word', 'left out  build-denied', '\nProven.'],
  },
  {
    name: 'a check that lets its mistake through is not proven',
    files: listed(LINT),
    mistakes: { 'lint-bad word/src/planted.txt': 'fine\n' },
    status: 1,
    says: ['`node lint.mjs` passed with the mistake in place', 'Not proven: 1 to fix.'],
  },
  {
    name: 'a check that fails without the expected message is not proven',
    files: listed(LINT),
    mistakes: { 'lint-worse word/src/planted.txt': 'bad\n' },
    status: 1,
    says: ['`node lint.mjs` failed without saying "worse word"'],
  },
  {
    name: 'a mistake is tried without the one before it',
    files: listed(LINT),
    mistakes: { ...BAD_WORD, 'lint-second word/src/second.txt': 'fine\n' },
    status: 1,
    says: ['`node lint.mjs` passed with the mistake in place', 'Not proven: 1 to fix.'],
  },
  {
    name: 'a mistake that names no message is refused',
    files: listed(LINT),
    mistakes: { 'lint/src/planted.txt': 'bad\n' },
    status: 1,
    says: ['add the message you expect to the folder\'s name'],
  },
  {
    name: 'a check without a mistake is named',
    files: listed(FORMAT, LINT),
    mistakes: BAD_WORD,
    status: 1,
    says: ['node format.mjs                   has no planted mistake'],
  },
  {
    name: 'a red check stops the proof before the mistakes',
    files: { ...listed(FORMAT, LINT), 'src/start.txt': 'bad\n' },
    mistakes: { ...SPACES, ...BAD_WORD },
    status: 1,
    says: ['FAILED    node lint.mjs', 'src/start.txt: bad word'],
    omits: ['lint-bad word'],
  },
  {
    name: 'a check that changes a tracked file is named with the file',
    files: { ...listed(FORMAT, LINT), 'src/start.txt': 'spaces   ' },
    mistakes: { ...SPACES, ...BAD_WORD },
    status: 1,
    says: ['changed tracked files: src/start.txt'],
  },
  {
    name: 'a failed install stops the proof before the checks',
    files: { ...LOCKFILE, ...listed(FORMAT, LINT) },
    install: 'echo no such package; exit 1',
    mistakes: { ...SPACES, ...BAD_WORD },
    status: 1,
    says: ['FAILED    pnpm install --frozen-lockfile', 'no such package', 'Not proven: 1 to fix.'],
    omits: ['node format.mjs'],
  },
  {
    name: 'an install that changes a tracked file stops the proof before the checks',
    files: { ...LOCKFILE, ...listed(FORMAT, LINT) },
    install: 'echo more >> src/start.txt',
    mistakes: { ...SPACES, ...BAD_WORD },
    status: 1,
    says: ['FAILED    pnpm install --frozen-lockfile', 'changed tracked files: src/start.txt', 'Not proven: 1 to fix.'],
    omits: ['node format.mjs'],
  },
  {
    name: 'a line fp-checks would skip is refused',
    files: tracker(['1. Run `node format.mjs`', '2. `node lint.mjs`']),
    mistakes: { ...SPACES, ...BAD_WORD },
    status: 1,
    says: ['1. Run `node format.mjs`', 'fp-checks skips this line'],
  },
  {
    name: 'a project without a list is refused',
    files: {},
    mistakes: BAD_WORD,
    status: 1,
    says: ['lists no command under "## Checks"'],
  },
];

export function selfTest() {
  const failed = [];
  for (const { name, status, says, omits = [], ...scenario } of SCENARIOS) {
    const result = run(scenario);
    if (result.status !== status || !says.every((text) => result.output.includes(text)) || omits.some((text) => result.output.includes(text))) {
      failed.push(`${name}: exit ${result.status}, ${JSON.stringify(result.output)}`);
    }
    if (!result.untouched) {
      failed.push(`${name}: the repository or the temporary folder was not left as it was`);
    }
  }
  if (spawnSync(process.execPath, [PROVE], { encoding: 'utf8' }).status !== 2) {
    failed.push('a run without a folder of mistakes exits 2');
  }
  return { ok: failed.length === 0, checks: SCENARIOS.length * 2 + 1, failed };
}
