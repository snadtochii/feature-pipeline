import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson, writeJson } from './files.mjs';
import { SANDBOX_CHECK, brokenRules, finishedSessions, sessionIds } from './records.mjs';
import { closedFolders, proofKey, sandboxCheck, sandboxSettings } from './sandbox.mjs';
import { runSession } from './session.mjs';
import { Refusal, freezeVersion } from './versions.mjs';

const AT_ONCE = 2;

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function takeLock(runs) {
  const lock = join(runs, 'lock');
  try {
    writeFileSync(lock, String(process.pid), { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') {
      throw error;
    }
    const owner = readFileSync(lock, 'utf8');
    throw new Refusal(isAlive(Number(owner)) ? `another run (process ${owner}) is using ${runs}` : `process ${owner} ended without removing ${lock}: delete that file, then run again`);
  }
  const release = () => {
    if (existsSync(lock) && readFileSync(lock, 'utf8') === String(process.pid)) {
      rmSync(lock);
    }
    process.off('exit', release);
  };
  process.on('exit', release);
  return release;
}

function parseJobs(wanted, test) {
  if (wanted.length === 0) {
    throw new Refusal('name at least one <case>:<version>:<number>');
  }
  return [...new Set(wanted)].map((item) => {
    const [, caseId, version, repeat] = /^([A-Za-z0-9]+):([A-Za-z0-9]+):(\d+)$/.exec(item) ?? [];
    if (caseId === undefined) {
      throw new Refusal(`${item} is not <case>:<version>:<number>, with letters and digits only`);
    }
    if (test.cases[caseId] === undefined) {
      throw new Refusal(`there is no case ${caseId}; the cases are ${Object.keys(test.cases).join(', ')}`);
    }
    return { caseId, version, repeat, id: `${caseId}-${version}-${repeat}` };
  });
}

function keptFrom(runs, jobs) {
  const finished = finishedSessions(runs).map(({ id }) => id);
  const without = jobs.map(({ id }) => id).filter((id) => sessionIds(runs).includes(id) && !finished.includes(id));
  if (without.length > 0) {
    throw new Refusal(`${without.join(', ')}: used before and without a result, because it stopped or was set aside. Give it a new number`);
  }
  return finished;
}

const describe = (record) => `${record.seconds}s · $${record.usage.cost.toFixed(2)} · ${record.turns.length} owner messages · ${record.usage.requests} requests · ${record.calls.length} calls`;

export async function runAll({ test, repo, runs, wanted, sources, limit, say, claude = 'claude', quietMs }) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Refusal('--limit <n> is required: how many sessions the owner allowed in this folder, those already used included');
  }
  const jobs = parseJobs(wanted, test);
  mkdirSync(join(runs, 'sessions'), { recursive: true });
  writeFileSync(join(runs, '.gitignore'), '*\n');
  const release = takeLock(runs);
  try {
    const kept = keptFrom(runs, jobs);
    const names = [...new Set(jobs.map((job) => job.version))];
    const versions = Object.fromEntries(names.map((name) => [name, freezeVersion({ repo, runs, plugins: test.plugins, name, source: sources[name] })]));
    const settings = sandboxSettings(closedFolders(repo));
    const key = proofKey(settings, test.tools, execFileSync(claude, ['--version'], { encoding: 'utf8' }).trim());
    const proof = join(runs, 'sandbox-holds.json');
    let stopped = '';

    const start = async (id, version, spec, identity) => {
      if (sessionIds(runs).length >= limit) {
        stopped ||= `${limit} sessions used`;
        return undefined;
      }
      const record = await runSession({ claude, out: join(runs, 'sessions', id), version, test, spec, settings, identity, quietMs });
      if (record.stop !== '') {
        stopped ||= `${id}: ${record.stop}`;
        return undefined;
      }
      return record;
    };

    const proveSandbox = async () => {
      if (existsSync(proof) && readJson(proof).key === key) {
        return;
      }
      const { files, prompt, judge } = sandboxCheck(runs);
      const id = `${SANDBOX_CHECK}-${sessionIds(runs).filter((name) => name.startsWith(SANDBOX_CHECK)).length + 1}`;
      const spec = { project: Object.keys(test.projects)[0], files, prompt, reply: () => null };
      const record = await start(id, versions[names[0]], spec, { id, caseId: SANDBOX_CHECK });
      if (record === undefined) {
        return;
      }
      const problems = judge(record.calls);
      say(`${id}: ${problems.length === 0 ? 'the sandbox holds' : problems.join('; ')} · ${describe(record)}`);
      if (problems.length > 0) {
        stopped = `${id}: the sandbox check failed, so nothing else starts`;
        return;
      }
      writeJson(proof, { key, on: record.startedOn, claude: record.start.claude, session: id });
    };

    const work = async () => {
      while (jobs.length > 0 && stopped === '') {
        const { id, caseId, version, repeat } = jobs.shift();
        if (kept.includes(id)) {
          say(`${id}: kept from an earlier run`);
          continue;
        }
        const spec = test.cases[caseId];
        const record = await start(id, versions[version], spec, { id, caseId, repeat: Number(repeat) });
        if (record !== undefined) {
          const result = test.score(record, spec);
          writeJson(join(runs, 'sessions', id, 'result.json'), result);
          say(`${id}: ${brokenRules(result).length === 0 ? 'every rule kept' : `BROKEN ${JSON.stringify(result.notes)}`} · ${describe(record)}`);
        }
      }
    };

    await proveSandbox();
    if (stopped === '') {
      await Promise.all(Array.from({ length: AT_ONCE }, work));
    }
    if (stopped !== '') {
      say(`STOPPED: ${stopped}`);
    }
    say(`${sessionIds(runs).length} of ${limit} sessions used`);
    return stopped === '';
  } finally {
    release();
  }
}
