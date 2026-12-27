import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { hashTree } from './files.mjs';

export class Refusal extends Error {}

export function extractVersion(repo, source, plugins, target) {
  const folder = resolve(repo, source);
  if (source.startsWith('.') || source.startsWith('/')) {
    for (const plugin of plugins) {
      if (!existsSync(join(folder, plugin))) {
        throw new Refusal(`${folder} has no ${plugin}`);
      }
      cpSync(join(folder, plugin), join(target, plugin), { recursive: true });
    }
    return;
  }
  try {
    const archive = execFileSync('git', ['-C', repo, 'archive', source, ...plugins], { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
    execFileSync('tar', ['-x', '-C', target], { input: archive });
  } catch (error) {
    throw new Refusal(`cannot take ${plugins.join(', ')} from ${source}: ${String(error.stderr ?? error.message).trim()}`);
  }
}

export function freezeVersion({ repo, runs, plugins, name, source }) {
  const frozen = join(runs, 'versions', name);
  if (source === undefined) {
    if (!existsSync(frozen)) {
      throw new Refusal(`version ${name} is unknown: name its source once with --version ${name}=<git ref or ./path>`);
    }
    return { name, folder: frozen, hash: hashTree(frozen) };
  }
  const fresh = mkdtempSync(join(tmpdir(), 'skill-test-version-'));
  try {
    extractVersion(repo, source, plugins, fresh);
    const hash = hashTree(fresh);
    if (!existsSync(frozen)) {
      mkdirSync(join(runs, 'versions'), { recursive: true });
      cpSync(fresh, `${frozen}.partial`, { recursive: true });
      renameSync(`${frozen}.partial`, frozen);
    } else if (hashTree(frozen) !== hash) {
      throw new Refusal(`version ${name} was tested with another text before: give the changed text a new name`);
    }
    return { name, folder: frozen, hash };
  } finally {
    rmSync(fresh, { recursive: true });
  }
}
