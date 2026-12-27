import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

const GIT_IDENTITY = {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: 'Dev',
  GIT_AUTHOR_EMAIL: 'dev@example.com',
  GIT_COMMITTER_NAME: 'Dev',
  GIT_COMMITTER_EMAIL: 'dev@example.com',
};

export const gitWithoutPersonalConfig = () => ({ ...GIT_IDENTITY });

export const shortTempFolder = () => realpathSync(process.platform === 'win32' ? tmpdir() : '/tmp');

export const sha256 = (content) => createHash('sha256').update(content).digest('hex');

export function writeTree(root, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
    if (text.startsWith('#!')) {
      chmodSync(join(root, path), 0o755);
    }
  }
}

export function snapshot(root) {
  const found = {};
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.name === '.git') {
        continue;
      }
      if (entry.isDirectory()) {
        found[`${relative(root, path)}/`] = 'dir';
        walk(path);
      } else if (entry.isFile()) {
        found[relative(root, path)] = sha256(readFileSync(path));
      }
    }
  };
  if (existsSync(root)) {
    walk(root);
  }
  return found;
}

export function hashTree(root) {
  const files = Object.entries(snapshot(root)).filter(([, hash]) => hash !== 'dir');
  return sha256(files.sort(([a], [b]) => (a < b ? -1 : 1)).map(([path, hash]) => `${path} ${hash}`).join('\n'));
}

export function makeProject(root, { files, repos = ['.'] }) {
  writeTree(root, files);
  for (const repo of repos) {
    const git = (...args) => execFileSync('git', args, { cwd: join(root, repo), env: { PATH: process.env.PATH, ...GIT_IDENTITY }, stdio: 'ignore' });
    git('init', '-q', '-b', 'main');
    git('add', '-A');
    git('commit', '-q', '-m', 'Start');
  }
}

export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 1)}\n`);
