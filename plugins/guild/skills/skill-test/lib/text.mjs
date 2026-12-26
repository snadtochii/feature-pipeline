import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshot } from './files.mjs';
import { Refusal, extractVersion } from './versions.mjs';

const ANYWHERE = '*';
const onOneLine = (text) => text.replace(/\s+/g, ' ');

function readSkill(repo, source, folder, plugins) {
  const target = mkdtempSync(join(tmpdir(), 'skill-test-text-'));
  try {
    extractVersion(repo, source, plugins, target);
    const root = join(target, folder);
    if (!existsSync(root)) {
      throw new Refusal(`${source} has no ${folder}`);
    }
    const files = Object.entries(snapshot(root)).filter(([, hash]) => hash !== 'dir').map(([path]) => path).sort();
    return Object.fromEntries(files.map((path) => {
      const text = readFileSync(join(root, path), 'utf8');
      return [path, { text: onOneLine(text), bytes: Buffer.byteLength(text) }];
    }));
  } finally {
    rmSync(target, { recursive: true });
  }
}

export function checkText(test, repo, sources) {
  const { folder, statements } = test.text;
  const all = Object.entries(statements).flatMap(([rule, list]) => list.map(([file, pattern]) => ({ rule, file, pattern })));
  const holders = (texts, { file, pattern }) => (file === ANYWHERE ? Object.keys(texts) : [file]).filter((path) => pattern.test(texts[path]?.text ?? ''));
  const isMissing = (texts, statement) => holders(texts, statement).length === 0;
  const isRepeated = (texts, statement) => {
    const found = holders(texts, statement);
    return found.length > 1 || (found.length === 1 && statement.pattern.test(texts[found[0]].text.replace(statement.pattern, '')));
  };
  const versions = sources.map((source) => ({ source, texts: readSkill(repo, source, folder, test.plugins) }));
  const problems = versions.flatMap(({ source, texts }) => all.filter((statement) => isMissing(texts, statement)).map(({ rule, file, pattern }) => `${source}: rule ${rule} has lost ${pattern}${file === ANYWHERE ? '' : ` in ${file}`}`));
  const { source, texts } = versions.at(-1);
  const unnoticed = all.filter((statement) => isRepeated(texts, statement));
  const files = [...new Set(versions.flatMap((version) => Object.keys(version.texts)))].sort();
  const size = (name, values) => `| ${name} | ${values.map((value) => value.toLocaleString('en-US')).join(' | ')} |`;
  return {
    problems,
    report: [
      ...versions.map((version) => `${version.source}: ${all.filter((statement) => !isMissing(version.texts, statement)).length} of ${all.length} statements found`),
      `control on ${source}: ${all.length - unnoticed.length} of ${all.length} deletions noticed`,
      ...unnoticed.map(({ rule, file, pattern }) => `  rule ${rule} is stated twice${file === ANYWHERE ? '' : ` in ${file}`}: ${pattern}`),
      '',
      `| Bytes | ${versions.map((version) => version.source).join(' | ')} |`,
      `| --- | ${versions.map(() => '---').join(' | ')} |`,
      ...files.map((file) => size(file, versions.map((version) => version.texts[file]?.bytes ?? 0))),
      size('All', versions.map((version) => Object.values(version.texts).reduce((sum, { bytes }) => sum + bytes, 0))),
    ].join('\n'),
  };
}
