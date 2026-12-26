#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { makeBlind, openBlind, table } from './lib/compare.mjs';
import { prove } from './lib/proof.mjs';
import { conversationText, rescore } from './lib/records.mjs';
import { runAll } from './lib/runs.mjs';
import { selfTest } from './lib/self-test.mjs';
import { checkText } from './lib/text.mjs';
import { Refusal } from './lib/versions.mjs';

const USAGE = `usage: cli.mjs prove <tests>...
       cli.mjs text <tests> <git ref or ./path>...
       cli.mjs run <tests> --limit <n> [--version <name>=<git ref or ./path>]... <case>:<version>:<number>... [--runs <folder>]
       cli.mjs rescore <tests> [--runs <folder>]
       cli.mjs table <tests> [<base version> <version>...] [--runs <folder>]
       cli.mjs show <tests> <session> [--runs <folder>]
       cli.mjs blind <tests> <case> <version> <version> [--runs <folder>]
       cli.mjs unblind <tests> <case> [--runs <folder>]
       cli.mjs --self-test`;

const verbs = {
  prove: ({ test, folder }) => {
    const { problems, summary } = prove(test);
    return { lines: [...problems, `${basename(folder)}: ${summary}`], ok: problems.length === 0 };
  },
  text: ({ test, repo, rest }) => {
    if (rest.length === 0) {
      throw new Refusal('name at least one version, such as origin/main or .');
    }
    const { problems, report } = checkText(test, repo, rest);
    return { lines: [...problems, report], ok: problems.length === 0 };
  },
  run: async ({ test, repo, runs, rest, limit, versions }) => {
    const sources = Object.fromEntries(versions.map((item) => {
      const [, name, source] = /^([A-Za-z0-9]+)=(.+)$/.exec(item) ?? [];
      if (name === undefined) {
        throw new Refusal(`--version ${item} is not <name>=<git ref or ./path>`);
      }
      return [name, source];
    }));
    return { lines: [], ok: await runAll({ test, repo, runs, wanted: rest, sources, limit: Number(limit), say: console.log }) };
  },
  rescore: ({ test, runs }) => ({ lines: rescore(test, runs), ok: true }),
  table: ({ test, runs, rest }) => ({ lines: [table(test, runs, rest)], ok: true }),
  show: ({ runs, rest: [session] }) => {
    const file = join(runs, 'sessions', session ?? '', 'record.json');
    if (!existsSync(file)) {
      throw new Refusal(`there is no session ${session ?? ''} in ${runs}`);
    }
    return { lines: [conversationText(JSON.parse(readFileSync(file, 'utf8')))], ok: true };
  },
  blind: ({ test, runs, rest: [caseId, ...versions] }) => {
    if (versions.length !== 2) {
      throw new Refusal('blind needs a case and two versions');
    }
    return { lines: [makeBlind(test, runs, caseId, versions)], ok: true };
  },
  unblind: ({ test, runs, rest: [caseId] }) => ({ lines: [openBlind(test, runs, caseId)], ok: true }),
};

async function openTests(tests) {
  const folder = resolve(tests);
  const entry = join(folder, 'test.mjs');
  if (!existsSync(entry)) {
    throw new Refusal(`${folder} has no test.mjs`);
  }
  const { default: test } = await import(pathToFileURL(entry));
  const repo = execFileSync('git', ['-C', folder, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  return { test, folder, repo };
}

async function main(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { runs: { type: 'string' }, limit: { type: 'string' }, version: { type: 'string', multiple: true, default: [] }, 'self-test': { type: 'boolean' } } });
  if (values['self-test']) {
    const result = await selfTest();
    return { lines: [JSON.stringify(result, null, 2)], ok: result.ok };
  }
  const [verb, tests, ...rest] = positionals;
  if (verbs[verb] === undefined || tests === undefined) {
    throw new Refusal(USAGE);
  }
  if (verb === 'prove') {
    const results = await Promise.all([tests, ...rest].map(async (name) => verbs.prove(await openTests(name))));
    return { lines: results.flatMap(({ lines }) => lines), ok: results.every(({ ok }) => ok) };
  }
  const opened = await openTests(tests);
  return verbs[verb]({ ...opened, runs: resolve(values.runs ?? join(opened.folder, 'runs')), rest, limit: values.limit, versions: values.version });
}

try {
  const { lines, ok } = await main(process.argv.slice(2));
  if (lines.length > 0) {
    console.log(lines.join('\n'));
  }
  process.exitCode = ok ? 0 : 1;
} catch (error) {
  if (!(error instanceof Refusal) && !String(error.code).startsWith('ERR_PARSE_ARGS')) {
    throw error;
  }
  console.error(error.message);
  process.exitCode = 2;
}
