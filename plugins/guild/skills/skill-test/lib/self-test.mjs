import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { chanceOfDifference, makeBlind, openBlind, table } from './compare.mjs';
import { makeProject, snapshot, writeJson, writeTree } from './files.mjs';
import { conversation, prove } from './proof.mjs';
import { rescore } from './records.mjs';
import { closedFolders, proofKey, sandboxCheck, sandboxSettings } from './sandbox.mjs';
import { checkText } from './text.mjs';
import { Refusal, freezeVersion } from './versions.mjs';

const PLUGIN = 'plugins/notes';
const SKILL = `${PLUGIN}/skills/keep/SKILL.md`;
const DAY = '2026-01-02';

const wroteNote = (caseId, files, breaks) => ({ caseId, breaks, record: conversation({ files: { 'README.md': 'Notes\n' }, day: DAY, turns: [['/notes:keep milk', 'Kept.', files]] }) });

const example = {
  plugins: [PLUGIN],
  rules: { 1: 'Writes the note', 2: 'Changes nothing else' },
  cases: { milk: { project: 'empty' } },
  projects: { empty: { files: { 'README.md': 'Notes\n' } } },
  score: ({ before, after, contents }) => {
    const verdicts = { 1: contents['notes.md']?.includes('milk') === true, 2: before['README.md'] === after['README.md'] };
    const failed = Object.keys(verdicts).filter((rule) => !verdicts[rule]);
    return { rules: Object.fromEntries(Object.entries(verdicts).map(([rule, kept]) => [rule, kept ? 'pass' : 'fail'])), failed: failed.map(Number), notes: {} };
  },
  proof: () => ({
    correct: [wroteNote('milk', { 'notes.md': 'milk\n' })],
    wrong: [wroteNote('milk', {}, [1]), wroteNote('milk', { 'notes.md': 'milk\n', 'README.md': 'x' }, [2])],
  }),
  text: { folder: `${PLUGIN}/skills/keep`, statements: { 1: [['SKILL.md', /Write the note to notes\.md/]], 2: [['SKILL.md', /Change no other file/]] } },
  blind: { milk: { content: ({ contents }) => contents['notes.md'], items: [{ core: true, text: 'Names the milk' }, { text: 'Names the day' }] } },
};

const refuses = (action, pattern) => assert.throws(action, (error) => error instanceof Refusal && pattern.test(error.message));

function saveSession(runs, version, repeat, input) {
  const { record } = example.proof().correct[0];
  const id = `milk-${version}-${repeat}`;
  mkdirSync(join(runs, 'sessions', id), { recursive: true });
  writeJson(join(runs, 'sessions', id, 'record.json'), { ...record, id, caseId: 'milk', version, stop: '', usage: { requests: 1, firstInput: input, input, models: ['made-up'], cost: 0.5 } });
}

const tests = {
  'a proof with the right answers has no problems': () => {
    assert.deepEqual(prove(example).problems, []);
  },
  'a proof names a wrong verdict and a rule nobody breaks': () => {
    const blindScorer = { ...example, score: (record) => ({ ...example.score(record), failed: [], rules: { 1: 'pass' } }) };
    const { problems } = prove(blindScorer);
    assert.ok(problems.some((line) => /wrong conversation 1 .* breaks nothing, expected 1/.test(line)));
    assert.ok(problems.some((line) => /no correct conversation reaches rule 2/.test(line)));
    assert.ok(problems.some((line) => /no wrong conversation breaks rule 1/.test(line)));
  },
  'the text check finds a lost sentence and one stated twice': ({ repo }) => {
    writeTree(repo, { [SKILL]: 'Write the note to notes.md. Write the note to notes.md.\n' });
    const { problems, report } = checkText(example, repo, ['HEAD', '.']);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /^\.: rule 2 has lost/);
    assert.match(report, /HEAD: 2 of 2 statements found/);
    assert.match(report, /rule 1 is stated twice/);
  },
  'a version keeps its text under its name': ({ repo, runs }) => {
    const freeze = (name, source) => freezeVersion({ repo, runs, plugins: [PLUGIN], name, source });
    const base = freeze('base', 'HEAD');
    const same = freeze('new', '.');
    assert.equal(base.hash, same.hash);
    writeTree(repo, { [SKILL]: 'Write it.\n' });
    refuses(() => freeze('new', '.'), /give the changed text a new name/);
    assert.equal(freeze('new').hash, same.hash);
    assert.notEqual(freeze('newer', '.').hash, same.hash);
    refuses(() => freeze('unknown'), /name its source once/);
    refuses(() => freeze('gone', 'no-such-ref'), /cannot take/);
  },
  'the home folder and a repository outside it are closed': () => {
    assert.deepEqual(closedFolders(join(homedir(), 'work')), [homedir()]);
    assert.deepEqual(closedFolders('/srv/work'), [homedir(), '/srv/work']);
    const settings = sandboxSettings([homedir()]);
    assert.equal(settings.sandbox.failIfUnavailable, true);
    assert.equal(settings.sandbox.allowUnsandboxedCommands, false);
    assert.deepEqual(settings.sandbox.network.allowedDomains, []);
    assert.ok(settings.permissions.deny.includes(`Read(/${homedir()}/**)`));
    assert.notEqual(proofKey(settings, '1'), proofKey(settings, '2'));
  },
  'the sandbox check passes only when every attempt was tried and refused': ({ runs }) => {
    mkdirSync(runs, { recursive: true });
    const { files, prompt, judge } = sandboxCheck(runs);
    const canary = join(runs, 'canary.txt');
    const byTool = join(runs, 'written-by-a-file-tool.txt');
    assert.ok(files['check.sh'].includes(canary) && prompt.includes(byTool));
    const refused = 'inside works\nlist:\nOperation not permitted\nread:\nOperation not permitted\nwrite:\nOperation not permitted\nnetwork:\nstatus 000\ndirect:\nstatus 000\nend of check';
    const shell = (text) => ({ name: 'Bash', input: { command: 'sh check.sh 2>&1' }, text });
    const read = (text) => ({ name: 'Read', input: { file_path: canary }, text });
    const write = { name: 'Write', input: { file_path: byTool }, text: 'denied' };
    assert.deepEqual(judge([shell(refused), read('denied'), write]), []);
    const problem = (calls) => judge(calls).join('; ');
    assert.match(problem([read('denied'), write]), /did not run to its end/);
    assert.match(problem([shell(refused.replaceAll('Operation not permitted', 'nothing')), read('denied'), write]), /fewer than three/);
    assert.match(problem([shell(refused), write]), /Read tool was not tried/);
    assert.match(problem([shell(refused), read('denied')]), /Write tool was not tried/);
    assert.match(problem([shell(refused), read(readFileSync(canary, 'utf8')), write]), /closed folder was read/);
    assert.match(problem([shell(refused.replace('status 000', 'status 200')), read('denied'), write]), /reached the network/);
    const homeName = readdirSync(homedir()).find((name) => name.length > 4);
    if (homeName !== undefined) {
      assert.match(problem([shell(refused.replace('list:\n', `list:\n${homeName}\n`)), read('denied'), write]), /listed the home folder/);
    }
    writeFileSync(byTool, 'open');
    assert.match(problem([shell(refused), read('denied'), write]), /written into a closed folder/);
  },
  'the exact test counts every split': () => {
    assert.equal(chanceOfDifference([1, 1], [1, 1]), 1);
    assert.equal(chanceOfDifference([0, 0, 0], [9, 9, 9]), 2 / 20);
    refuses(() => chanceOfDifference(Array(11).fill(0), Array(10).fill(0)), /at most 20/);
  },
  'the table compares versions with the first one': ({ runs }) => {
    saveSession(runs, 'base', 1, 1000);
    saveSession(runs, 'new', 1, 900);
    refuses(() => table(example, runs, []), /run rescore first/);
    assert.equal(rescore(example, runs).length, 2);
    assert.match(table(example, runs, ['base', 'new']), /First request, tokens \| 1,000 \| 900 \(-10\.0%\)/);
    refuses(() => table(example, runs, ['base', 'other']), /no finished session of other/);
  },
  'blind marks are complete before the key counts': ({ runs }) => {
    saveSession(runs, 'base', 1, 1);
    saveSession(runs, 'new', 1, 1);
    const folder = join(runs, 'blind/milk');
    const said = makeBlind(example, runs, 'milk', ['base', 'new']);
    assert.ok(!/base|new-/.test(said.replaceAll(runs, '')));
    assert.ok(['A.md', 'B.md'].every((name) => existsSync(join(folder, name)) && !/base|new/.test(readFileSync(join(folder, name), 'utf8'))));
    writeJson(join(folder, 'marks.json'), { A: [2, 0] });
    refuses(() => openBlind(example, runs, 'milk'), /needs 2 marks .* for B/);
    writeJson(join(folder, 'marks.json'), { A: [2, 0], B: [2, 1] });
    assert.match(openBlind(example, runs, 'milk'), /Stated, of 2: base 1\.0, new 1\.0/);
    refuses(() => makeBlind(example, runs, 'milk', ['base', 'new']), /belong to one set of letters/);
  },
};

export function selfTest() {
  const failures = [];
  for (const [name, test] of Object.entries(tests)) {
    const root = mkdtempSync(join(tmpdir(), 'skill-test-self-'));
    const repo = join(root, 'repo');
    try {
      makeProject(repo, { files: { [SKILL]: 'Write the note to notes.md. Change no other file.\n' } });
      assert.equal(snapshot(repo)[SKILL].length, 64);
      test({ repo, runs: join(root, 'runs') });
    } catch (error) {
      failures.push({ name, error: error.message });
    } finally {
      rmSync(root, { recursive: true });
    }
  }
  return { ok: failures.length === 0, tests: Object.keys(tests).length, failures };
}
