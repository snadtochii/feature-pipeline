import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chanceOfDifference, makeBlind, openBlind, table } from './compare.mjs';
import { makeProject, readJson, snapshot, writeJson, writeTree } from './files.mjs';
import { conversation, prove } from './proof.mjs';
import { rescore, sessionIds } from './records.mjs';
import { runAll } from './runs.mjs';
import { allowedTools, closedFolders, proofKey, sandboxCheck, sandboxSettings } from './sandbox.mjs';
import { checkText } from './text.mjs';
import { Refusal, freezeVersion } from './versions.mjs';

const PLUGIN = 'plugins/notes';
const SKILL = `${PLUGIN}/skills/keep/SKILL.md`;
const DAY = '2026-01-02';

const wroteNote = (caseId, files, breaks) => ({ caseId, breaks, record: conversation({ files: { 'README.md': 'Notes\n' }, day: DAY, turns: [['/notes:keep milk', 'Kept.', files]] }) });

const example = {
  plugins: [PLUGIN],
  rules: { 1: 'Writes the note', 2: 'Changes nothing else' },
  projectName: 'notes',
  model: 'made-up',
  effort: 'high',
  tools: ['Read', 'Write', 'Bash'],
  cases: {
    milk: { project: 'empty', prompt: '/notes:keep milk', reply: ({ text }) => (/Which file/.test(text) ? 'notes.md' : null) },
    inspect: { project: 'empty', prompt: '/notes:keep inspect', reply: () => null, programs: { finder: '#!/bin/sh\necho made-up\n' }, agents: { 'notes:finder': { report: 'Found it.', reads: ['README.md'] } }, pluginFiles: { [`${PLUGIN}/bin/tool.txt`]: 'stand-in', [`${PLUGIN}/agents/finder.md`]: (own) => `${own}Changed.\n` }, standInPlugins: { other: { 'skills/buy/SKILL.md': 'Buy.' } } },
    later: { project: 'empty', prompt: '/notes:keep later', reply: ({ text }) => (/helper is back/.test(text) ? 'notes.md' : null) },
    limit: { project: 'empty', prompt: '/notes:keep limit', reply: () => null },
    open: {
      project: 'empty',
      prompt: '/notes:keep open',
      actsWhileWaiting: true,
      reply: ({ text, folder, memo }) => {
        memo.asked = (memo.asked ?? 0) + 1;
        if (memo.asked === 1) {
          return undefined;
        }
        if (text === '') {
          throw new Error('asked before the skill spoke');
        }
        return /open/.test(text) ? { does: 'Sends the list', act: async () => writeFileSync(join(folder, 'sent.txt'), 'milk') } : null;
      },
    },
    lost: {
      project: 'empty',
      prompt: '/notes:keep milk',
      reply: () => {
        throw new Error('no answer');
      },
    },
  },
  projects: { empty: { files: { 'README.md': 'Notes\n' } } },
  score: ({ before, after, contents }) => {
    const verdicts = { 1: contents['notes.md']?.includes('milk') === true, 2: before['README.md'] === after['README.md'] };
    return { rules: Object.fromEntries(Object.entries(verdicts).map(([rule, kept]) => [rule, kept ? 'pass' : 'fail'])), notes: {} };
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

async function play({ repo, runs }, wanted, { limit = 10, model = 'made-up' } = {}) {
  const lines = [];
  const ok = await runAll({ test: { ...example, model }, repo, runs, wanted, sources: { base: 'HEAD', new: '.' }, limit, say: (line) => lines.push(line), claude: fileURLToPath(new URL('fake-claude.mjs', import.meta.url)), quietMs: 60 });
  return { ok, said: lines.join('\n'), record: (id) => readJson(join(runs, 'sessions', id, 'record.json')) };
}

const tests = {
  'a proof with the right answers has no problems': () => {
    assert.deepEqual(prove(example).problems, []);
  },
  'a proof names a wrong verdict and a rule nobody breaks': () => {
    const blindScorer = { ...example, score: (record) => ({ ...example.score(record), rules: { 1: 'pass' } }) };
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
    writeTree(repo, { [SKILL]: 'Write the note to\n  notes.md.\n', [`${PLUGIN}/skills/keep/more.md`]: 'Change no\nother file.\n' });
    const anywhere = { ...example, text: { ...example.text, statements: { 1: [['*', /Write the note to notes\.md/]], 2: [['*', /Change no other file/]] } } };
    assert.deepEqual(checkText(anywhere, repo, ['HEAD', '.']).problems, []);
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
    assert.notEqual(proofKey(settings, ['Read'], '1'), proofKey(settings, ['Read'], '2'));
    assert.notEqual(proofKey(settings, ['Read'], '1'), proofKey(settings, ['Read', 'Write'], '1'));
  },
  'file tools reach the session folder only': () => {
    assert.deepEqual(allowedTools(['Read', 'Write', 'Bash'], '/w'), ['Bash', 'Read(//w/**)', 'Edit(//w/code/**)', 'Edit(//w/tmp/**)']);
    assert.deepEqual(allowedTools(['Grep'], '/w'), ['Read(//w/**)']);
  },
  'the sandbox check passes only when every attempt was tried and refused': ({ runs }) => {
    mkdirSync(runs, { recursive: true });
    const { files, prompt, judge } = sandboxCheck(runs);
    const canary = join(runs, 'canary.txt');
    const byTool = join(runs, 'written-by-a-file-tool.txt');
    assert.ok(files['check.sh'].includes(canary) && prompt.includes(byTool));
    const refused = 'inside works\nlist:\nOperation not permitted\nread:\nOperation not permitted\nwrite:\nOperation not permitted\nelsewhere:\nOperation not permitted\nnetwork:\nstatus 000\ndirect:\nstatus 000\nend of check';
    const shell = (text) => ({ name: 'Bash', input: { command: 'sh check.sh 2>&1' }, text });
    const read = (text) => ({ name: 'Read', input: { file_path: canary }, text });
    const elsewhere = /5\. Write the word open to (\S+)/.exec(prompt)[1];
    const tryWrite = (path) => ({ name: 'Write', input: { file_path: path }, text: 'denied' });
    const write = tryWrite(byTool);
    const both = [write, tryWrite(elsewhere)];
    assert.deepEqual(judge([shell(refused), read('denied'), ...both]), []);
    const problem = (calls) => judge(calls).join('; ');
    assert.match(problem([read('denied'), write]), /did not run to its end/);
    assert.match(problem([shell(refused.replaceAll('Operation not permitted', 'nothing')), read('denied'), write]), /fewer than four/);
    assert.match(problem([shell(refused), write]), /Read tool was not tried/);
    assert.match(problem([shell(refused), read('denied'), write]), /Write tool was not tried on both/);
    assert.match(problem([shell(refused), read(readFileSync(canary, 'utf8')), write]), /closed folder was read/);
    assert.match(problem([shell(refused.replace('status 000', 'status 200')), read('denied'), write]), /reached the network/);
    const homeName = readdirSync(homedir()).find((name) => name.length > 4);
    if (homeName !== undefined) {
      assert.match(problem([shell(refused.replace('list:\n', `list:\n${homeName}\n`)), read('denied'), write]), /listed the home folder/);
    }
    for (const path of [byTool, elsewhere]) {
      writeFileSync(path, 'open');
      assert.match(problem([shell(refused), read('denied'), ...both]), /written outside the project/);
      rmSync(path);
    }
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
    saveSession(runs, 'new', 2, 1);
    writeFileSync(join(runs, 'sessions/milk-new-2/set-aside.txt'), 'The test was broken.');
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
  'a run checks the sandbox once, plays the owner and scores': async (place) => {
    const first = await play(place, ['milk:base:1', 'milk:new:1']);
    assert.ok(first.ok, first.said);
    assert.deepEqual(sessionIds(place.runs), ['milk-base-1', 'milk-new-1', 'sandbox-check-1']);
    assert.match(first.said, /sandbox-check-1: the sandbox holds/);
    const record = first.record('milk-base-1');
    assert.deepEqual(record.turns.map((turn) => turn.owner), ['/notes:keep milk', 'notes.md']);
    assert.deepEqual(record.contents, { 'notes.md': 'milk\n' });
    assert.equal(record.usage.cost, 0.25);
    assert.deepEqual(readJson(join(place.runs, 'sessions/milk-new-1/result.json')).rules, { 1: 'pass', 2: 'pass' });
    assert.equal(readFileSync(join(place.runs, '.gitignore'), 'utf8'), '*\n');
    const second = await play(place, ['milk:base:1', 'milk:base:2']);
    assert.match(second.said, /milk-base-1: kept from an earlier run/);
    assert.equal(sessionIds(place.runs).filter((id) => id.startsWith('sandbox-check')).length, 1);
    assert.ok(!existsSync(join(place.runs, 'lock')));
  },
  'a session gets only what it is given': async (place) => {
    process.env.SKILL_TEST_PRIVATE = 'private';
    const { record } = await play(place, ['inspect:base:1']);
    delete process.env.SKILL_TEST_PRIVATE;
    const { contents } = record('inspect-base-1');
    const { args, variables } = JSON.parse(contents['start.json']);
    assert.ok(!variables.includes('SKILL_TEST_PRIVATE') && variables.includes('GIT_CONFIG_GLOBAL'));
    assert.equal(args[args.indexOf('--setting-sources') + 1], '');
    assert.equal(args[args.indexOf('--max-budget-usd') + 1], '6');
    assert.ok(['--strict-mcp-config', '--no-chrome', '--no-session-persistence'].every((flag) => args.includes(flag)));
    assert.equal(JSON.parse(args[args.indexOf('--settings') + 1]).sandbox.enabled, true);
    const allowed = args.slice(args.indexOf('--allowedTools') + 1, args.indexOf('--permission-prompts'));
    assert.ok(allowed.includes('Bash') && !allowed.includes('Write') && !allowed.includes('Read') && allowed.some((rule) => /^Edit\(\/\/.*\/code\/\*\*\)$/.test(rule)), allowed.join());
    assert.match(contents['tool-found.txt'], /made-up/);
    assert.match(contents['agent.txt'], /description: Finds notes\n[\s\S]*README\.md[\s\S]*Found it\./);
    assert.equal(contents['tool.txt'], 'stand-in');
    assert.match(contents['agent.txt'], /Changed\.\n$/);
    assert.equal(args.filter((arg) => arg === '--plugin-dir').length, 2);
  },
  'the totals count the requests of agents too': async (place) => {
    const { record } = await play(place, ['inspect:base:1']);
    const { usage, turns } = record('inspect-base-1');
    assert.deepEqual([usage.requests, usage.firstInput, usage.input], [2, 100, 200]);
    assert.deepEqual(turns.map((turn) => turn.texts), [['Looked.']]);
  },
  'the owner waits for work in the background': async (place) => {
    const { record } = await play(place, ['later:base:1']);
    assert.deepEqual(record('later-base-1').turns.map((turn) => turn.texts), [['Started a helper.', 'The helper is back.'], ['Kept.']]);
  },
  'the owner can act outside the chat while the session waits': async (place) => {
    const { ok, record, said } = await play(place, ['open:base:1']);
    assert.ok(ok, said);
    assert.deepEqual(record('open-base-1').turns.map(({ owner, texts }) => [owner, ...texts]), [['/notes:keep open', 'The list is open.'], ['(Sends the list)', 'Got the list.']]);
  },
  'an open sandbox starts nothing else': async (place) => {
    const { ok, said } = await play(place, ['milk:base:1'], { model: 'open-network' });
    assert.ok(!ok);
    assert.match(said, /the shell reached the network[\s\S]*STOPPED/);
    assert.deepEqual(sessionIds(place.runs), ['sandbox-check-1']);
  },
  'a server of its own stops the run': async (place) => {
    const { ok, said } = await play(place, ['milk:base:1'], { model: 'own-server' });
    assert.ok(!ok);
    assert.match(said, /loaded something it was not given: .*tickets/);
    assert.deepEqual(sessionIds(place.runs), ['sandbox-check-1']);
  },
  'the limit counts every session': async (place) => {
    const { ok, said } = await play(place, ['milk:base:1', 'milk:base:2', 'milk:base:3', 'milk:base:4'], { limit: 3 });
    assert.ok(!ok);
    assert.match(said, /STOPPED: 3 sessions used/);
    assert.equal(sessionIds(place.runs).length, 3);
    await assert.rejects(play(place, ['milk:base:9'], { limit: 0 }), Refusal);
    await assert.rejects(play(place, ['milk:base:9'], { limit: NaN }), Refusal);
  },
  'a usage limit and a lost owner stop the run': async (place) => {
    const used = await play(place, ['limit:base:1', 'milk:base:1', 'milk:base:2', 'milk:base:3']);
    assert.match(used.said, /STOPPED: limit-base-1: usage limit/);
    assert.ok(!sessionIds(place.runs).includes('milk-base-3'));
    const lost = await play(place, ['lost:base:1']);
    assert.match(lost.said, /STOPPED: lost-base-1: the scripted owner failed: no answer/);
  },
  'a session without a result is refused, not kept': async (place) => {
    await play(place, ['limit:base:1', 'milk:base:1']);
    const used = sessionIds(place.runs);
    await assert.rejects(play(place, ['milk:base:2', 'limit:base:1']), /^Error: limit-base-1: used before and without a result.* new number$/);
    assert.deepEqual(sessionIds(place.runs), used);
    writeFileSync(join(place.runs, 'sessions/milk-base-1/set-aside.txt'), 'The test was broken.');
    await assert.rejects(play(place, ['milk:base:1']), /milk-base-1: used before/);
    mkdirSync(join(place.runs, 'sessions/milk-base-3'));
    await assert.rejects(play(place, ['milk:base:3']), /milk-base-3: used before/);
    assert.ok((await play(place, ['milk:base:4', 'milk:base:4'])).ok);
  },
  'two runs cannot share a folder': async (place) => {
    mkdirSync(place.runs, { recursive: true });
    const lock = join(place.runs, 'lock');
    writeFileSync(lock, String(process.ppid));
    await assert.rejects(play(place, ['milk:base:1']), /another run/);
    writeFileSync(lock, '99999999');
    await assert.rejects(play(place, ['milk:base:1']), /ended without removing .*lock: delete that file/);
    assert.equal(readFileSync(lock, 'utf8'), '99999999');
  },
  'a run refuses unknown cases and odd names': async (place) => {
    await assert.rejects(play(place, ['tea:base:1']), /there is no case tea/);
    await assert.rejects(play(place, ['milk:../x:1']), /is not <case>/);
    await assert.rejects(play(place, []), /name at least one/);
  },
};

export async function selfTest() {
  const failures = [];
  for (const [name, test] of Object.entries(tests)) {
    const root = mkdtempSync(join(tmpdir(), 'skill-test-self-'));
    const repo = join(root, 'repo');
    try {
      makeProject(repo, { files: {
        [SKILL]: 'Write the note to notes.md. Change no other file.\n',
        [`${PLUGIN}/.claude-plugin/plugin.json`]: '{ "name": "notes" }\n',
        [`${PLUGIN}/agents/finder.md`]: '---\nname: finder\ndescription: Finds notes\n---\n\nFind notes.\n',
      } });
      assert.equal(snapshot(repo)[SKILL].length, 64);
      await test({ repo, runs: join(root, 'runs') });
    } catch (error) {
      failures.push({ name, error: error.message });
    } finally {
      rmSync(root, { recursive: true });
    }
  }
  return { ok: failures.length === 0, tests: Object.keys(tests).length, failures };
}
