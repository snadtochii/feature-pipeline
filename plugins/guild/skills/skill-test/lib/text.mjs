import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshot } from './files.mjs';
import { Refusal, extractVersion } from './versions.mjs';

const without = (text, pattern) => text.replace(pattern, '');

function readSkill(repo, source, folder, plugins) {
  const target = mkdtempSync(join(tmpdir(), 'skill-test-text-'));
  try {
    extractVersion(repo, source, plugins, target);
    const root = join(target, folder);
    if (!existsSync(root)) {
      throw new Refusal(`${source} has no ${folder}`);
    }
    const files = Object.entries(snapshot(root)).filter(([, hash]) => hash !== 'dir').map(([path]) => path).sort();
    return Object.fromEntries(files.map((path) => [path, readFileSync(join(root, path), 'utf8')]));
  } finally {
    rmSync(target, { recursive: true });
  }
}

export function checkText(test, repo, sources) {
  const { folder, statements } = test.text;
  const all = Object.entries(statements).flatMap(([rule, list]) => list.map(([file, pattern]) => ({ rule, file, pattern })));
  const isMissing = (texts, { file, pattern }) => !pattern.test(texts[file] ?? '');
  const versions = sources.map((source) => ({ source, texts: readSkill(repo, source, folder, test.plugins) }));
  const problems = versions.flatMap(({ source, texts }) => all.filter((statement) => isMissing(texts, statement)).map(({ rule, file, pattern }) => `${source}: rule ${rule} has lost ${pattern} in ${file}`));
  const { source, texts } = versions.at(-1);
  const unnoticed = all.filter((statement) => !isMissing(texts, statement) && !isMissing({ ...texts, [statement.file]: without(texts[statement.file], statement.pattern) }, statement));
  const bytes = (text) => Buffer.byteLength(text ?? '');
  const files = [...new Set(versions.flatMap((version) => Object.keys(version.texts)))].sort();
  const size = (name, values) => `| ${name} | ${values.map((value) => value.toLocaleString('en-US')).join(' | ')} |`;
  return {
    problems,
    report: [
      ...versions.map((version) => `${version.source}: ${all.filter((statement) => !isMissing(version.texts, statement)).length} of ${all.length} statements found`),
      `control on ${source}: ${all.length - unnoticed.length} of ${all.length} deletions noticed`,
      ...unnoticed.map(({ rule, file, pattern }) => `  rule ${rule} is stated twice in ${file}: ${pattern}`),
      '',
      `| Bytes | ${versions.map((version) => version.source).join(' | ')} |`,
      `| --- | ${versions.map(() => '---').join(' | ')} |`,
      ...files.map((file) => size(file, versions.map((version) => bytes(version.texts[file])))),
      size('All', versions.map((version) => Object.values(version.texts).reduce((sum, text) => sum + bytes(text), 0))),
    ].join('\n'),
  };
}
