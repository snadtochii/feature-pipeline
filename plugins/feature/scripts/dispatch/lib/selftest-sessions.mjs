// The self-test's child-session cases (CONTRACT.md §13).
//
// Stream parsing over fixture lines, the pull-request reads over an injected
// runner, the finish predicate over fixture ticket states, the argument
// vectors, the preconditions on a temporary repository, the session runner
// against the stand-in `claude` with millisecond caps, the synchronous inbox
// helper, and end-to-end runs that ship, ship through a child merged into an
// integration branch or an epic's one direct child, get stuck, stop on a walked
// child that did not merge, fail their first
// `sync`, refuse a dirty tree, survive a failed inbox capture, are signalled
// mid-session, and leave the checkout off its base branch; and `start`'s
// detached spawn, over an injected spawn and against a stand-in script.
// The shared helpers come in as `kit` from selftest.mjs, so neither module
// imports the other's bindings at load time. No case starts a real `claude`.
//
// Private to the implementation: only dispatch.mjs is a command.

import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

import { ComputeError } from '../../lib/output.mjs';

import { ITEM_ID_RE, shipArgv, syncArgv } from './dispatch.mjs';
import { classifyPr, decideItem, inboxBody, resumeHint, summaryLine, syncStatus } from './finish.mjs';
import { BASE_BRANCH_RE, checkPreconditions, gitBase, gitClean } from './preconditions.mjs';
import { failingChecks, openPrFromHead, prState } from './prs.mjs';
import { sendInboxSync } from './server.mjs';
import { MAX_TIMER_MS, startSession, timerDelay } from './session.mjs';
import { start, startSpawnArgs } from './start.mjs';
import { applyLine, newSessionFacts, parseJsonResult } from './stream.mjs';

const FORBIDDEN_FLAGS = ['--parallel', '--bare', '--settings', '--allowedTools', '--permission-mode'];
const PR = 'https://github.com/acme/my-app/pull/7';
const LAST = 'https://github.com/acme/my-app/pull/8';

/** Fold lines into fresh facts. */
function fold(lines) {
  let facts = newSessionFacts();
  let rateLimitEvents = 0;
  for (const line of lines) {
    const applied = applyLine(facts, line);
    facts = applied.facts;
    rateLimitEvents += applied.rateLimitEvent ? 1 : 0;
  }
  return { facts, rateLimitEvents };
}

/** A session runner result with a clean `result`, adjusted by `over`. */
function session(over = {}, factsOver = {}) {
  const result = { subtype: 'success', is_error: false, session_id: 's-1', total_cost_usd: 2, permission_denials: [] };
  return {
    exit_code: 0,
    signal: null,
    cap: null,
    spawnError: null,
    ...over,
    facts: { ...newSessionFacts(), session_id: 's-1', result, ...factsOver },
  };
}

const inReview = (fields = {}, kind = 'open-into-base') => ({ row: { status: 'in-review', kind: 'solo', pr_url: PR, ...fields }, kind });

/** Wait until `test()` holds or `ms` pass. */
async function until(test, ms) {
  const started = Date.now();
  while (!test() && Date.now() - started < ms) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return test();
}

function alive(pid) {
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  const ps = spawnSync('ps', ['-o', 'stat=', '-p', String(pid)], { encoding: 'utf8' });
  return ps.status === 0 && ps.stdout.trim() !== '' && !ps.stdout.trim().startsWith('Z');
}

export function sessionCases(kit) {
  const { assert, equal, tempDir, initRepo, writeConfig, commitAll, fakeBin, childEnv, world, worldEnv, withStub, stubHandler, runEntry, e2eRows, shippedRow, questionsBody, jsonl, initEvent, resultEvent, rateLimitEvent, PROJECT_ID, TOKEN } = kit;

  const readRuns = (w) => JSON.parse(fs.readFileSync(path.join(w.stateDir, 'runs.json'), 'utf8'));
  const claudeCalls = (w) =>
    fs.existsSync(w.files.FAKE_CLAUDE_ARGS)
      ? fs.readFileSync(w.files.FAKE_CLAUDE_ARGS, 'utf8').split('--\n').filter(Boolean).map((call) => call.split('\n').filter(Boolean))
      : [];
  const twoItems = `mode: server-native\nproject: ${PROJECT_ID}\ndispatch:\n  max_tickets_per_run: 2\n`;

  return [
    ['stream: fixture lines fold into session facts', () => {
      const { facts, rateLimitEvents } = fold([
        JSON.stringify(rateLimitEvent('abc-123')),
        JSON.stringify(initEvent('abc-999')),
        `${JSON.stringify({ type: 'system', subtype: 'api_retry', error: 'overloaded', session_id: 'abc-123' })}\r`,
        JSON.stringify(rateLimitEvent('abc-123')),
        JSON.stringify({ type: 'system', subtype: 'permission_denied', tool_name: 'Bash' }),
        JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: '{"type":"result","subtype":"success"}' }] } }),
        'not json at all',
        '',
        JSON.stringify(resultEvent('abc-123', { subtype: 'error_during_execution', is_error: true })),
        JSON.stringify(resultEvent('abc-123', { total_cost_usd: undefined, permission_denials: [{ tool_name: 'Edit' }, {}] })),
      ]);
      equal(facts.session_id, 'abc-123', 'a session id seen first on api_retry is kept, and the result agrees');
      equal([facts.rate_limit_retries, rateLimitEvents], [2, 2], 'only rate_limit retries count');
      equal(facts.permission_denied, ['Bash'], 'permission_denied events');
      equal([facts.unparsed_lines, facts.events], [1, 8], 'unparsed and parsed counts; blank lines ignored');
      equal(facts.result, { subtype: 'success', is_error: false, session_id: 'abc-123', total_cost_usd: null, permission_denials: ['Edit', 'unknown'] }, 'the last result wins; missing cost is null');
      equal(fold([JSON.stringify(initEvent('../../etc; rm'))]).facts.session_id, null, 'an unsafe session id is not taken');
      equal(fold([]).facts, newSessionFacts(), 'empty stream');
      equal(parseJsonResult(`  ${JSON.stringify(resultEvent('sync-1'))}\n`), { subtype: 'success', is_error: false, session_id: 'sync-1', total_cost_usd: 1.25, permission_denials: [] }, 'json document');
      equal([parseJsonResult(''), parseJsonResult('[]'), parseJsonResult('{"type":"assistant"}')], [null, null, null], 'not a result document');
    }],

    ['finish: the predicate and every stuck reason, in precedence', () => {
      const decideOn = (s, tickets) => decideItem({ session: s, tickets });
      const decide = (s, t) => {
        const d = decideOn(s, Array.isArray(t) ? t : [t]);
        return d.outcome === 'stuck' ? d.reason : d.outcome;
      };
      const merged = (last = LAST, isDraft = false, fields = {}) => ({ ...inReview(fields, 'merged-into-integration'), last: last === null ? null : { url: last, isDraft } });
      const matrix = [
        ['shipped', session(), inReview(), 'shipped'],
        ['two children merged, one last PR', session(), [merged(), merged()], 'shipped'],
        ['merged into integration', session(), merged(), 'shipped'],
        ['merged, no last PR', session(), merged(null), 'no open integration pull request'],
        ['open into another branch', session(), inReview({}, 'open-elsewhere'), 'pull request open into another branch'],
        ['no tickets', session(), [], 'state unknown'],
        ['no tickets, denied', session({}, { permission_denied: ['Bash'] }), [], 'state unknown'],
        ['one child not landed', session(), [merged(), inReview({ status: 'backlog' }, 'no-pr')], 'not in review (backlog)'],
        ['not open', session(), inReview({}, 'not-open'), 'pull request not open'],
        ['no pr_url', session(), inReview({ pr_url: null }, 'no-pr'), 'pull request not open'],
        ['not in review', session(), inReview({ status: 'in-progress' }), 'not in review (in-progress)'],
        ['state unknown', session(), null, 'state unknown'],
        ['PR state unknown', session(), inReview({}, 'unknown'), 'state unknown'],
        ['denied, not shipped', session({}, { permission_denied: ['Bash'] }), inReview({ status: 'in-progress' }), 'not in review (in-progress)'],
        ['result subtype', session({}, { result: { ...session().facts.result, subtype: 'error_max_turns' } }), inReview(), 'result error_max_turns'],
        ['result error', session({}, { result: { ...session().facts.result, is_error: true, subtype: 'error_max_turns' } }), inReview(), 'result error'],
        ['no result', session({}, { result: null }), inReview(), 'no result'],
        ['no session id', session({}, { session_id: null, result: null }), inReview(), 'no session'],
        ['spawn error', session({ exit_code: null, spawnError: 'ENOENT' }), inReview(), 'no session'],
        ['exit 1', session({ exit_code: 1 }, { result: null }), inReview(), 'exit 1'],
        ['SIGTERM', session({ exit_code: 143 }, { result: null, session_id: null }), inReview(), 'SIGTERM'],
        ['rate limited exit', session({ exit_code: 1 }, { rate_limit_retries: 3 }), inReview(), 'rate_limit'],
        ['interrupted', session({ exit_code: 130, cap: 'interrupted' }), inReview(), 'interrupted'],
        ['rate-limit cap', session({ exit_code: 130, cap: 'rate_limit' }), inReview(), 'rate_limit'],
        ['timeout', session({ exit_code: 143, cap: 'timeout' }, { rate_limit_retries: 2, result: null }), null, 'timeout'],
      ];
      for (const [label, s, t, want] of matrix) {
        equal(decide(s, t), want, label);
      }
      const noted = decideOn(session({}, { permission_denied: ['WebFetch'], result: { ...session().facts.result, permission_denials: ['Bash', 'WebFetch'] } }), [inReview()]);
      equal([noted.outcome, noted.note], ['shipped', 'denied tools: Bash, WebFetch'], 'shipped with denials is noted');
      const red = (failing, fields = {}) => ({ ...inReview(fields), failing });
      equal(decideOn(session(), [red(2)]).outcome, 'shipped', 'failing checks do not stop the run');
      equal(decideOn(session(), [red(2)]).note, `failing checks: ${PR} (2)`, 'failing checks are noted');
      equal(decideOn(session(), [red(0)]).note, null, 'no failing checks, no note');
      equal(decideOn(session(), [red(null)]).note, null, 'unread checks, no note');
      equal(decideOn(session({}, { permission_denied: ['Bash'] }), [red(1)]).note, `denied tools: Bash; failing checks: ${PR} (1)`, 'both notes');
      equal(decideItem({ session: session(), tickets: [inReview()], others: [{ id: 'ABC-22', read: red(1, { pr_url: LAST }) }] }).note, `failing checks: ${LAST} (1)`, 'a walked child\'s failing checks are noted');
      const labelled = (fields = {}) => ({ ...inReview(fields), shipFailed: true });
      const onlyLabelled = decideOn(session(), [labelled()]);
      equal([onlyLabelled.outcome, onlyLabelled.reason, onlyLabelled.note], ['shipped', null, `labelled ship-failed: ${PR}`], 'a labelled pull request ships with a note');
      equal(decideOn(session(), [{ ...inReview(), shipFailed: false }]).note, null, 'an unlabelled pull request has no note');
      equal(decideOn(session(), [{ ...red(1), shipFailed: true }]).note, `failing checks: ${PR} (1); labelled ship-failed: ${PR}`, 'the label sits beside failing checks');
      equal(decideOn(session(), [{ ...red(null), shipFailed: true }]).note, `labelled ship-failed: ${PR}`, 'unread checks leave the label clause alone');
      equal(decideItem({ session: session(), tickets: [inReview()], others: [{ id: 'ABC-22', read: labelled({ pr_url: LAST }) }] }).note, `labelled ship-failed: ${LAST}`, 'a walked child\'s label is noted');
      equal(decideOn(session(), [labelled(), labelled({ pr_url: LAST })]).note, `labelled ship-failed: ${PR}, ${LAST}`, 'two labelled tickets list both pull requests');
      equal(decideOn(session({ exit_code: 1 }), [labelled()]).note, null, 'a stuck item carries no label note');
      const deniedStuck = decideOn(session({}, { permission_denied: ['Bash'], result: { ...session().facts.result, permission_denials: ['Bash', 'Edit'] } }), [inReview({ status: 'in-progress', pr_url: null }, 'no-pr')]);
      equal([deniedStuck.outcome, deniedStuck.reason, deniedStuck.note], ['stuck', 'not in review (in-progress)', 'denied tools: Bash, Edit'], 'a stuck item names its ticket\'s state and notes the denials');
      equal(decideOn(session({ exit_code: 1 }, { permission_denied: ['Bash'] }), [inReview()]).note, null, 'a failed session carries no denial note');
      equal(decideOn(session({ exit_code: 1 }), [inReview()]).pr_url, PR, 'a stuck item keeps the row\'s pr_url');
      equal(decideOn(session(), [inReview({}, 'unknown')]).pr_url, PR, 'an unknown pull request state keeps the row\'s pr_url');
      equal(decideOn(session(), [merged()]).pr_url, LAST, 'a merged child records the last pull request');
      equal(decideOn(session(), [merged(), inReview({ status: 'backlog', pr_url: null }, 'no-pr')]).pr_url, PR, 'a stuck item keeps the first pr_url among its rows');
      const withOthers = (others, s = session()) => decideItem({ session: s, tickets: [merged()], others });
      const openIntoBranch = inReview({}, 'open-elsewhere');
      equal(withOthers([{ id: 'ABC-22', read: openIntoBranch }]).reason, 'child ABC-22 not landed: pull request open into another branch', 'a walked child left unmerged is stuck despite a reused last PR');
      equal(withOthers([{ id: 'ABC-22', read: inReview({ status: 'in-progress' }) }]).reason, 'child ABC-22 not landed: not in review (in-progress)', 'a walked child left in progress');
      equal(withOthers([{ id: 'ABC-22', read: null }]).reason, 'child ABC-22 not landed: state unknown', 'a walked child that could not be read');
      const deniedChild = withOthers([{ id: 'ABC-22', read: openIntoBranch }], session({}, { permission_denied: ['Bash'] }));
      equal([deniedChild.reason, deniedChild.note], ['child ABC-22 not landed: pull request open into another branch', 'denied tools: Bash'], 'a walked child\'s reason wins over denials, which are noted');
      equal(withOthers([{ id: 'ABC-22', read: inReview({ status: 'partial-completion', pr_url: null }, 'no-pr') }]).outcome, 'shipped', 'a walked partial-completion child is terminal');
      equal(withOthers([{ id: 'ABC-22', read: merged() }, { id: 'ABC-23', read: inReview({ status: 'done' }, 'no-pr') }]).pr_url, LAST, 'walked children merged or terminal ship, recording the first ticket\'s pull request');
      equal(decideItem({ session: session(), tickets: [], others: [{ id: 'ABC-22', read: merged() }] }).reason, 'state unknown', 'no tickets stays state unknown');

      const BRANCH = 'integration/ABC-20';
      const HELD = 'https://github.com/acme/my-app/pull/21';
      const epic = (tickets, others = [], over = {}) => decideItem({ session: session(), tickets, others, integrationBranch: BRANCH, integration: null, ...over });
      const draft = (fields = {}) => ({ ...inReview(fields), draft: true });
      const held = (id = 'ABC-21', fields = {}) => ({ ...inReview({ id, pr_url: HELD, ...fields }, 'open-elsewhere'), base: BRANCH, draft: true });
      const backlog = (id, blockedBy) => inReview({ id, status: 'backlog', pr_url: null, blocked_by: blockedBy }, 'no-pr');
      const soloDraft = decideOn(session(), [draft()]);
      equal([soloDraft.outcome, soloDraft.reason, soloDraft.pr_url, soloDraft.note], ['needs-decision', null, PR, null], 'a solo draft needs a decision');
      equal(decideOn(session(), [{ ...inReview(), draft: false }]).outcome, 'shipped', 'a ready pull request ships');
      const heldOnly = epic([held()]);
      equal([heldOnly.outcome, heldOnly.pr_url], ['needs-decision', HELD], 'a held child with no integration pull request records its own draft');
      equal(epic([held()], [], { integration: { url: LAST, isDraft: true } }).pr_url, LAST, 'the integration pull request found by the lookup is recorded');
      const waitingOn = epic([held(), backlog('ABC-22', ['ABC-21']), backlog('ABC-23', ['ABC-22'])]);
      equal([waitingOn.outcome, waitingOn.reason], ['needs-decision', null], 'backlog dependents of a held child wait, transitively');
      equal(epic([backlog('ABC-22', ['ABC-21'])], [{ id: 'ABC-21', read: held() }]).outcome, 'needs-decision', 'a held walked child holds its waiting dependent');
      equal(epic([held(), backlog('ABC-22', ['ABC-9'])]).reason, 'not in review (backlog)', 'a backlog ticket blocked by nothing held is not waiting');
      equal(epic([backlog('ABC-22', ['ABC-23']), backlog('ABC-23', ['ABC-22'])]).reason, 'not in review (backlog)', 'a blocked_by cycle with nothing held terminates');
      equal(epic([held(), inReview({ id: 'ABC-24', status: 'in-progress' })]).reason, 'not in review (in-progress)', 'a held child beside a failed one is stuck on the failed one');
      const draftIntegration = epic([merged(LAST, true, { id: 'ABC-22' })]);
      equal([draftIntegration.outcome, draftIntegration.pr_url], ['needs-decision', LAST], 'a child merged through a draft integration pull request');
      equal(epic([merged(LAST, true), inReview({ status: 'in-progress' })]).reason, 'not in review (in-progress)', 'a draft integration pull request beside a child in progress is stuck');
      equal(epic([held('ABC-21', {})], [], { integrationBranch: 'integration/ABC-30' }).reason, 'pull request open into another branch', 'a draft into another integration branch');
      equal(epic([{ ...held(), draft: false }]).reason, 'pull request open into another branch', 'a ready pull request into the integration branch is not held');
      equal(decideOn(session(), [held()]).reason, 'pull request open into another branch', 'a solo item has no integration branch to be held on');
      equal(decideOn(session(), [{ ...draft({ status: 'partial-completion' }) }]).reason, 'not in review (partial-completion)', 'a degraded solo draft stays stuck');
      equal(decideOn(session({ exit_code: 1 }), [draft()]).reason, 'exit 1', 'a draft after an unclean session is stuck on the session');
      equal(epic([merged(LAST, false)], [], { integration: { url: LAST, isDraft: true } }).outcome, 'needs-decision', 'a draft integration pull request from the lookup');
      equal(decideOn(session({}, { permission_denied: ['Bash'] }), [draft()]).note, 'denied tools: Bash', 'a needs-decision item notes its denied tools');
      equal(epic([held(), merged(LAST, false, { id: 'ABC-22' })], [{ id: 'ABC-23', read: inReview({ id: 'ABC-23' }) }]).links, { 'ABC-21': HELD, 'ABC-22': LAST, 'ABC-23': PR }, 'each ticket links its own draft, its integration pull request, or its row\'s');
      equal(decideOn(session({ exit_code: 1 }), [inReview({ id: 'ABC-1' })]).links, { 'ABC-1': PR }, 'a stuck item still links its tickets');
      const kinds = [
        ['OPEN', 'main', 'main', 'open-into-base'],
        ['OPEN', 'integration/ABC-20', 'main', 'open-elsewhere'],
        ['MERGED', 'integration/ABC-20', 'main', 'merged-into-integration'],
        ['MERGED', 'main', 'main', 'not-open'],
        ['MERGED', 'develop', 'main', 'not-open'],
        ['CLOSED', 'main', 'main', 'not-open'],
        ['CLOSED', 'integration/ABC-20', 'main', 'not-open'],
        ['OPEN', 'integration/main', 'integration/main', 'open-into-base'],
        ['MERGED', 'integration/main', 'integration/main', 'not-open'],
      ];
      for (const [state, base, baseBranch, want] of kinds) {
        equal(classifyPr(state, base, baseBranch), want, `${state} into ${base}, base branch ${baseBranch}`);
      }

      const sync = (s, r) => syncStatus({ session: s, result: r });
      const ok = session().facts.result;
      equal(sync(session(), ok), { ok: true, reason: null }, 'sync ok');
      equal(sync(session({ exit_code: 1 }), ok).reason, 'exit 1', 'sync exit');
      equal(sync(session(), null).reason, 'no result', 'sync output not parsed');
      equal(sync(session(), { ...ok, is_error: true }).reason, 'result error', 'sync is_error');
      equal(sync(session(), { ...ok, subtype: 'error_max_turns' }).reason, 'result error_max_turns', 'sync subtype');
      equal(sync(session(), { ...ok, permission_denials: ['Bash'] }).reason, 'permission_denied', 'sync denials');
      equal(sync(session({ cap: 'timeout' }), ok).reason, 'timeout', 'sync timeout');
      equal(sync(session({ exit_code: null, spawnError: 'ENOENT' }), null).reason, 'no session', 'sync spawn error');

      const items = [{ outcome: 'shipped' }, { outcome: 'needs-decision' }, { outcome: 'needs-decision' }, { outcome: 'stuck' }, { outcome: 'not dispatched' }];
      const line = summaryLine({ runId: '2026-10-14-a1b2c3', items, skips: [{}, {}], notAdmitted: [{}] });
      equal(line, 'Night dispatch 2026-10-14-a1b2c3: 1 shipped, 2 needs decision, 1 stuck, 4 skipped', 'summary line');
      equal(inboxBody(line, '# Dispatch run\n').split('\n').slice(0, 3), [line, '', '# Dispatch run'], 'inbox body shape');
      equal(resumeHint('abc-123'), 'claude --resume abc-123', 'resume hint');
    }],

    ['dispatch: the exact argument vectors', () => {
      equal(syncArgv(), ['-p', '/feature:sync', '--output-format', 'json', '--permission-prompts', 'none'], 'sync vector');
      equal(shipArgv('ABC-12', '/home/me', 'main'), ['-p', '/feature:ship ABC-12 --worktree --base main --headless', '--output-format', 'stream-json', '--verbose', '--permission-prompts', 'none', '--add-dir', path.join('/home/me', '.feature-pipeline')], 'ship vector');
      equal(shipArgv('ABC-12', '/h', 'release/2.x')[1], '/feature:ship ABC-12 --worktree --base release/2.x --headless', 'a non-main base rides in the prompt');
      for (const flag of FORBIDDEN_FLAGS) {
        assert(!syncArgv().includes(flag) && !shipArgv('ABC-12', '/h', 'main').includes(flag), `${flag} in a vector`);
      }
      const refuses = (id, branch) => {
        try {
          shipArgv(id, '/h', branch);
        } catch {
          return true;
        }
        return false;
      };
      for (const bad of ['ABC-1 --merge', 'ABC-1;rm', '-x', '', 'a/b', '../x']) {
        assert(!ITEM_ID_RE.test(bad), `id accepted: ${JSON.stringify(bad)}`);
        assert(refuses(bad, 'main'), `shipArgv took id ${JSON.stringify(bad)}`);
      }
      for (const bad of ['', 'main --merge', '-x', 'a b', '.hidden']) {
        assert(!BASE_BRANCH_RE.test(bad), `base accepted: ${JSON.stringify(bad)}`);
      }
      for (const bad of [undefined, null, '', 'main --merge', '-x', 'a b', '.hidden']) {
        assert(refuses('ABC-1', bad), `shipArgv took base ${JSON.stringify(bad)}`);
      }
    }],

    ['preconditions: dirty tree, off base, unset origin/HEAD, detached HEAD, gh auth', () => {
      const dir = tempDir('pre');
      try {
        const repo = initRepo(dir);
        writeConfig(repo, 'mode: server-native\n');
        commitAll(repo);
        const git = (...args) => spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
        const env = process.env;
        equal(gitClean(repo, env), { ok: true, detail: 'working tree clean' }, 'clean');
        equal(gitBase(repo, env), { ok: true, detail: 'on main', branch: 'main' }, 'on base');
        fs.writeFileSync(path.join(repo, 'stray.txt'), 'x');
        const dirty = gitClean(repo, env);
        assert(!dirty.ok && dirty.detail.includes('stray.txt'), `untracked file counts: ${JSON.stringify(dirty)}`);
        fs.rmSync(path.join(repo, 'stray.txt'));
        git('checkout', '-q', '-b', 'feature');
        equal(gitBase(repo, env), { ok: false, detail: 'on feature, base branch is main', branch: null }, 'off base');
        git('checkout', '-q', 'main');
        git('symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
        equal(gitBase(repo, env).detail, 'origin/HEAD not set — git remote set-head origin --auto', 'unset origin/HEAD');
        git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
        git('checkout', '-q', '--detach');
        equal(gitBase(repo, env).detail, 'HEAD is detached', 'detached HEAD');
        git('checkout', '-q', 'main');

        const bin = fakeBin(dir);
        const check = (extra, env = childEnv({ bin, home: dir, extra })) =>
          checkPreconditions({
            env,
            projectRoot: repo,
            server: { ok: true, detail: 'stub' },
            stateDir: { ok: true, detail: 'stub' },
            config: { project: PROJECT_ID },
          }).find((c) => c.name === 'gh');
        equal(check({ FAKE_GH_AUTH_STATUS: '1' }), { name: 'gh', ok: false, detail: 'gh auth status failed' }, 'gh auth failing');
        equal(check({}).ok, true, 'gh auth passing');
        equal(check({}, { PATH: path.join(dir, 'no-bin'), HOME: dir }).detail, 'not found on PATH', 'gh missing');
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],

    ['session: runner close, caps, escalation and logs against the stand-in', async () => {
      const dir = tempDir('session');
      const pids = [];
      try {
        const bin = fakeBin(dir);
        const out = path.join(dir, 'ship.jsonl');
        fs.writeFileSync(out, jsonl(initEvent('sess-a'), rateLimitEvent('sess-a'), rateLimitEvent('sess-a'), resultEvent('sess-a')));
        const start = (name, extra, opts = {}) => {
          const pidFile = path.join(dir, `${name}.pid`);
          const handle = startSession({
            command: path.join(bin, 'claude'),
            argv: ['-p', '/feature:ship ABC-1 --worktree'],
            cwd: dir,
            env: { ...process.env, FAKE_CLAUDE_SHIP_OUT: out, FAKE_CLAUDE_PID: pidFile, ...extra },
            logPath: path.join(dir, `${name}.jsonl`),
            stderrPath: path.join(dir, `${name}.stderr.log`),
            capMs: 60_000,
            ...opts,
          });
          return { handle, pidFile };
        };

        const normal = await start('normal', {}).handle.done;
        equal([normal.exit_code, normal.cap, normal.facts.session_id, normal.facts.rate_limit_retries, normal.facts.result?.subtype], [0, null, 'sess-a', 2, 'success'], 'normal close');
        equal(fs.readFileSync(normal.log, 'utf8').trim().split('\n').length, 4, 'every line logged');
        equal((fs.statSync(normal.log).mode & 0o777).toString(8), '600', 'log mode');

        const timed = await start('timeout', { FAKE_CLAUDE_HANG: '1' }, { capMs: 200, graceMs: 5_000, drainMs: 300 }).handle.done;
        equal([timed.exit_code, timed.cap], [130, 'timeout'], 'the time cap sends SIGINT');

        const limited = await start('limit', { FAKE_CLAUDE_HANG: '1' }, { maxRateLimitRetries: 1, graceMs: 5_000, drainMs: 300 }).handle.done;
        equal([limited.exit_code, limited.cap, limited.facts.rate_limit_retries], [130, 'rate_limit', 2], 'the retry cap sends SIGINT');

        const stubborn = start('stubborn', { FAKE_CLAUDE_HANG: 'stubborn' }, { capMs: 600, graceMs: 200, killMs: 200, drainMs: 300 });
        const killed = await stubborn.handle.done;
        equal([killed.exit_code, killed.signal, killed.cap], [137, 'SIGKILL', 'timeout'], 'SIGTERM ignored: the backstop kills the group');

        const stopped = start('stop', { FAKE_CLAUDE_HANG: '1' }, { drainMs: 300 });
        assert(await until(() => fs.existsSync(stopped.pidFile) && stopped.handle.facts().result !== null, 5_000), 'stand-in never started');
        pids.push(Number(fs.readFileSync(stopped.pidFile, 'utf8')));
        const seen = stopped.handle.stopNow();
        equal(seen.session_id, 'sess-a', 'stopNow returns the facts seen so far');
        const after = await stopped.handle.done;
        equal(after.cap, 'interrupted', 'stopNow marks the session interrupted');
        assert(await until(() => !alive(pids[0]), 5_000), 'stopNow left the stand-in running');

        const orphan = start('orphan', { FAKE_CLAUDE_HANG: 'orphan' }, { capMs: 1_000, graceMs: 5_000, drainMs: 5_000 });
        const childFile = `${orphan.pidFile}.child`;
        const childStarted = await until(() => fs.existsSync(childFile) && fs.readFileSync(childFile, 'utf8').trim() !== '', 5_000);
        pids.push(Number(fs.readFileSync(orphan.pidFile, 'utf8')));
        assert(childStarted, 'the orphan stand-in never started its grandchild');
        const grandchild = Number(fs.readFileSync(childFile, 'utf8'));
        const orphaned = await orphan.handle.done;
        equal([orphaned.exit_code, orphaned.cap], [130, 'timeout'], 'the orphan stand-in is capped');
        assert(await until(() => !alive(grandchild), 1_000), 'a capped session left a process of its group running');

        equal([timerDelay(3e9), timerDelay(1_000)], [MAX_TIMER_MS, 1_000], 'a cap past the timer range is clamped');
        const long = start('long', { FAKE_CLAUDE_HANG: '1' }, { capMs: 3e9, drainMs: 300 });
        assert(await until(() => fs.existsSync(long.pidFile), 5_000), 'the long-cap stand-in never started');
        pids.push(Number(fs.readFileSync(long.pidFile, 'utf8')));
        await new Promise((resolve) => setTimeout(resolve, 300));
        long.handle.stopNow();
        equal((await long.handle.done).cap, 'interrupted', 'a cap past the timer range does not fire at once');

        const missing = await startSession({ command: null, argv: [], cwd: dir, env: process.env, logPath: path.join(dir, 'n.jsonl'), stderrPath: path.join(dir, 'n.err'), capMs: 1_000 }).done;
        equal([missing.exit_code, missing.spawnError], [null, 'ENOENT'], 'no claude on PATH');
      } finally {
        for (const pid of pids) {
          try {
            process.kill(-pid, 'SIGKILL');
          } catch {
            // Already gone.
          }
        }
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a stuck ship stops the run; the rest is not dispatched', async () => {
      const w = world('e2e-stuck', { config: twoItems });
      try {
        fs.writeFileSync(w.files.FAKE_CLAUDE_SHIP_OUT, jsonl(initEvent('sess-stuck')));
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': { id: 'ABC-1', status: 'in-progress', kind: 'solo', pr_url: null } } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url, { FAKE_CLAUDE_SHIP_STATUS: '1' }) });
          assert(res.status === 0, `stuck run: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason, i.session_id, i.exit_code]), [['ABC-1', 'stuck', 'exit 1', 'sess-stuck', 1], ['ABC-2', 'not dispatched', 'run stopped at ABC-1', null, null]], 'items');
          equal(res.doc.sync.after?.ok, true, 'the closing sync still runs');
          equal(claudeCalls(w).map((call) => call[2]), ['/feature:sync', '/feature:ship ABC-1 --worktree --base main --headless', '/feature:sync'], 'one ship session');
          assert(fs.readFileSync(res.doc.report, 'utf8').includes('- Resume ABC-1: claude --resume sess-stuck'), 'resume line');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a rate-limit stop skips the closing sync', async () => {
      const w = world('e2e-limit');
      try {
        fs.writeFileSync(w.files.FAKE_CLAUDE_SHIP_OUT, jsonl(initEvent('sess-rl'), rateLimitEvent('sess-rl')));
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': { id: 'ABC-1', status: 'in-progress', kind: 'solo', pr_url: null } } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url, { FAKE_CLAUDE_SHIP_STATUS: '1' }) });
          assert(res.status === 0, `rate-limit run: exit ${res.status} ${res.stdout}`);
          equal([res.doc.items[0].outcome, res.doc.items[0].reason, res.doc.items[0].rate_limit_retries], ['stuck', 'rate_limit', 1], 'rate-limited item');
          equal(res.doc.sync.after, null, 'closing sync skipped');
          assert(res.doc.notes.includes('closing sync skipped after a rate-limit stop'), `notes: ${JSON.stringify(res.doc.notes)}`);
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a failed first sync stops the run before any ship', async () => {
      const w = world('e2e-sync');
      const inbox = [];
      try {
        await withStub(stubHandler({ rows: e2eRows(), inbox }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url, { FAKE_CLAUDE_SYNC_STATUS: '1' }) });
          assert(res.status === 1 && res.doc?.error === 'sync failed: exit 1', `failed sync: exit ${res.status} ${res.stdout}`);
          equal(claudeCalls(w).map((call) => call[2]), ['/feature:sync'], 'no ship session');
          const runs = readRuns(w);
          equal([runs[0].outcome, runs[0].sync.before.ok, runs[0].sync.before.reason, runs[0].items], ['stopped', false, 'exit 1', []], 'stopped record');
          equal(inbox.length, 1, 'a stopped run still sends its inbox item');
          assert(inbox[0].body.body.startsWith(`Night dispatch ${runs[0].run_id}: 0 shipped, 0 needs decision, 0 stuck, 0 skipped`), 'stopped inbox first line');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a dirty tree stops the run before any session', async () => {
      const w = world('e2e-dirty');
      try {
        fs.writeFileSync(path.join(w.repo, 'notes.txt'), 'uncommitted');
        await withStub(stubHandler({ rows: e2eRows() }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 1 && res.doc?.error === 'preconditions failed: git_clean (working tree not clean: notes.txt)', `dirty tree: exit ${res.status} ${res.stdout}`);
          equal(claudeCalls(w), [], 'claude never invoked');
          equal(readRuns(w).map((x) => x.outcome), ['stopped'], 'stopped record');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a failed inbox capture is a note, not an exit', async () => {
      const w = world('e2e-inbox');
      try {
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') }, inboxStatus: 500 }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `inbox 500: exit ${res.status} ${res.stdout}`);
          const report = fs.readFileSync(res.doc.report, 'utf8');
          assert(report.includes('- inbox capture failed: HTTP 500'), 'capture failure note');
          assert(!report.includes('without a project') && !report.includes('project name'), 'a project-lookup note');
          assert(!report.includes(TOKEN), 'token in the report');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: SIGTERM mid-session stops the child and records it interrupted', async () => {
      const w = world('e2e-sigterm');
      const inbox = [];
      try {
        fs.writeFileSync(w.files.FAKE_CLAUDE_SHIP_OUT, jsonl(initEvent('sess-int')));
        await withStub(stubHandler({ rows: e2eRows(), inbox }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], {
            env: worldEnv(w, url, { FAKE_CLAUDE_HANG: '1' }),
            onSpawn: (child) => {
              const started = Date.now();
              const poll = setInterval(() => {
                if (fs.existsSync(w.files.FAKE_CLAUDE_PID) || Date.now() - started > 15_000) {
                  clearInterval(poll);
                  setTimeout(() => child.kill('SIGTERM'), 200);
                }
              }, 50);
            },
          });
          assert(res.status === 1 && res.doc?.error === 'interrupted by SIGTERM', `signal: exit ${res.status} ${res.stdout}`);
          const runs = readRuns(w);
          equal([runs[0].outcome, runs[0].items.map((i) => [i.outcome, i.reason, i.session_id])], ['stopped', [['stuck', 'interrupted', 'sess-int']]], 'interrupted record');
          equal(inbox.length, 1, 'a signalled run still sends its inbox item');
          const item = inbox[0].body;
          equal([item.source, item.project_id, item.metadata.run_id, 'project' in item], ['feature:dispatch', PROJECT_ID, runs[0].run_id, false], 'signal inbox item fields');
          equal(item.body.split('\n')[0], `Night dispatch ${runs[0].run_id}: 0 shipped, 0 needs decision, 1 stuck, 2 skipped`, 'signal inbox first line');
          assert(item.body.includes('interrupted by SIGTERM') && !item.body.includes(TOKEN), 'signal inbox body');
          const report = fs.readFileSync(path.join(w.stateDir, 'reports', `${runs[0].run_id}.md`), 'utf8');
          assert(!report.includes('no inbox item') && !report.includes('inbox capture failed'), `signal report notes: ${report}`);
          const pid = Number(fs.readFileSync(w.files.FAKE_CLAUDE_PID, 'utf8'));
          assert(await until(() => !alive(pid), 5_000), 'the stand-in survived the dispatcher');
          assert(!fs.existsSync(path.join(w.repo, '.git', 'feature-dispatch.lock')), 'lock not released');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['inbox: the synchronous helper reports an unreachable server as notes', async () => {
      const probe = net.createServer();
      await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
      const { port } = probe.address();
      await new Promise((resolve) => probe.close(resolve));
      const origin = `http://127.0.0.1:${port}`;
      const notes = sendInboxSync({
        access: { apiBase: `${origin}/api`, origin, token: TOKEN, tokenSource: 'env' },
        projectId: PROJECT_ID,
        runId: '2026-10-14-a1b2c3',
        body: 'Night dispatch 2026-10-14-a1b2c3: 0 shipped, 0 needs decision, 1 stuck, 0 skipped\n',
        env: { PATH: process.env.PATH },
        timeoutMs: 2_000,
      });
      equal(notes, [`inbox capture failed: server unreachable at ${origin}`], 'helper notes');
      assert(!notes.join('\n').includes(TOKEN), 'token in the helper notes');
    }],

    ['end to end: ship gets the base branch the checkout is on, not main', async () => {
      const w = world('e2e-master', { branch: 'master' });
      try {
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `master run: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => i.outcome), ['shipped'], 'the item ships');
          equal(claudeCalls(w).map((call) => call[2]), ['/feature:sync', '/feature:ship ABC-1 --worktree --base master --headless', '/feature:sync'], 'ship runs against master');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['prs: a pull request\'s state and base, and the open one from a head', () => {
      const answer = (stdout, status = 0) => () => ({ stdout, stderr: '', status });
      const read = (stdout, status) => prState({ projectRoot: '/', env: {}, url: PR, runner: answer(stdout, status) });
      equal(read('MERGED integration/ABC-20 false false\n'), { ok: true, state: 'MERGED', base: 'integration/ABC-20', shipFailed: false, draft: false }, 'state and base, unlabelled');
      equal(read('OPEN main true false\n'), { ok: true, state: 'OPEN', base: 'main', shipFailed: true, draft: false }, 'state and base, labelled');
      equal(read('OPEN main false true\n'), { ok: true, state: 'OPEN', base: 'main', shipFailed: false, draft: true }, 'a draft');
      equal(read('OPEN\n').ok, false, 'no base is a failed read');
      equal(read('WEIRD main false false\n').ok, false, 'an unknown state is a failed read');
      equal(read('OPEN main false false\n', 1).ok, false, 'a non-zero exit is a failed read');
      equal(read('OPEN main\n').ok, false, 'no label answer is a failed read');
      equal(read('OPEN main false\n').ok, false, 'no draft answer is a failed read');
      equal(read('OPEN main maybe false\n').ok, false, 'a label answer other than true or false is a failed read');
      equal(read('OPEN main false maybe\n').ok, false, 'a draft answer other than true or false is a failed read');
      equal(read('OPEN main false TRUE\n').ok, false, 'an upper-case draft answer is a failed read');
      equal(read('OPEN main true false extra\n').ok, false, 'a fifth token is a failed read');
      const argvs = [];
      prState({ projectRoot: '/', env: {}, url: PR, runner: (command, args) => { argvs.push([command, ...args]); return { stdout: 'OPEN main false false\n', stderr: '', status: 0 }; } });
      equal(argvs, [['gh', 'pr', 'view', PR, '--json', 'state,baseRefName,labels,isDraft', '--jq', '.state + " " + .baseRefName + " " + (any(.labels[]; (.name | ascii_downcase) == "ship-failed") | tostring) + " " + (.isDraft | tostring)']], 'the read\'s exact argument vector');

      const lookup = (stdout, status) => openPrFromHead({ projectRoot: '/', env: {}, head: 'integration/ABC-20', base: 'main', runner: answer(stdout, status) });
      const same = (number, isDraft = false) => ({ number, url: `https://github.com/acme/my-app/pull/${number}`, isCrossRepository: false, isDraft });
      equal(lookup(JSON.stringify([same(3), same(9), { ...same(12), isCrossRepository: true }, { ...same(15), url: 'not a url' }])), { ok: true, url: same(9).url, isDraft: false }, 'the newest same-repository pull request');
      equal(lookup(JSON.stringify([same(3), same(9, true)])), { ok: true, url: same(9).url, isDraft: true }, 'a draft integration pull request');
      equal(lookup(JSON.stringify([same(3), { ...same(9), isDraft: 'no' }])).ok, false, 'a chosen pull request with no draft answer is a failed read');
      const headArgvs = [];
      openPrFromHead({ projectRoot: '/', env: {}, head: 'integration/ABC-20', base: 'main', runner: (command, args) => { headArgvs.push([command, ...args]); return { stdout: '[]', stderr: '', status: 0 }; } });
      equal(headArgvs, [['gh', 'pr', 'list', '--head', 'integration/ABC-20', '--base', 'main', '--state', 'open', '--json', 'number,url,isCrossRepository,isDraft']], 'the lookup\'s exact argument vector');
      equal(lookup(JSON.stringify([{ ...same(12), isCrossRepository: true }])), { ok: true, url: null, isDraft: false }, 'a fork\'s pull request does not count');
      equal(lookup('[]'), { ok: true, url: null, isDraft: false }, 'none open');
      equal(lookup('not json').ok, false, 'non-JSON is a failed read');
      equal(lookup('[]', 1).ok, false, 'a non-zero exit is a failed read');
      const failed = () => ({ stdout: '', stderr: 'HTTP 502\n  bad gateway\n', status: 1 });
      equal(openPrFromHead({ projectRoot: '/', env: {}, head: 'integration/ABC-20', base: 'main', runner: failed }).detail, 'gh pr list exited 1: HTTP 502 bad gateway', 'a failed lookup reports the tail of stderr');
      equal(prState({ projectRoot: '/', env: {}, url: PR, runner: failed }).detail, 'gh pr view exited 1: HTTP 502 bad gateway', 'a failed state read reports the tail of stderr');
      const absent = () => ({ error: { code: 'ENOENT' } });
      equal(prState({ projectRoot: '/', env: {}, url: PR, runner: absent }).detail, 'gh not found on PATH', 'gh missing');

      const checks = (stdout, status) => failingChecks({ projectRoot: '/', env: {}, url: PR, runner: answer(stdout, status) });
      equal([checks('2\n'), checks('0\n')], [2, 0], 'failing checks');
      equal([checks('2\n', 1), checks('not a number\n'), checks('')], [null, null, null], 'an unreadable answer is null');
      equal(failingChecks({ projectRoot: '/', env: {}, url: 'not a url', runner: () => { throw new Error('ran'); } }), null, 'a bad URL runs nothing');
    }],

    ['end to end: a direct pull request with failing checks ships with a note, and the run continues', async () => {
      const w = world('e2e-red', { config: twoItems });
      try {
        fs.writeFileSync(w.files.FAKE_GH_CHECKS_OUT, '1\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1'), 'ABC-2': shippedRow('ABC-2') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `red checks: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome]), [['ABC-1', 'shipped'], ['ABC-2', 'shipped']], 'both items ship');
          const note = `ABC-1: failing checks: ${shippedRow('ABC-1').pr_url} (1)`;
          assert(res.doc.notes.includes(note), `notes: ${JSON.stringify(res.doc.notes)}`);
          assert(fs.readFileSync(res.doc.report, 'utf8').includes(note), 'the report carries the note');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a labelled direct pull request ships with a note, and the run continues', async () => {
      const w = world('e2e-labelled', { config: twoItems });
      const inbox = [];
      try {
        fs.writeFileSync(`${w.files.FAKE_GH_VIEW_OUT}.1`, 'OPEN main true false\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1'), 'ABC-2': shippedRow('ABC-2') }, inbox }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `labelled: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome]), [['ABC-1', 'shipped'], ['ABC-2', 'shipped']], 'both items ship');
          const note = `ABC-1: labelled ship-failed: ${shippedRow('ABC-1').pr_url}`;
          assert(res.doc.notes.includes(note), `notes: ${JSON.stringify(res.doc.notes)}`);
          assert(!res.doc.notes.some((entry) => entry.startsWith('ABC-2:')), `an unlabelled item is noted: ${JSON.stringify(res.doc.notes)}`);
          assert(fs.readFileSync(res.doc.report, 'utf8').includes(note), 'the report carries the note');
          const body = inbox[0].body.body;
          assert(body.includes(note), 'the inbox item carries the note');
          equal(body.split('\n')[0], `Night dispatch ${res.doc.run_id}: 2 shipped, 0 needs decision, 0 stuck, 1 skipped`, 'the summary counts the item as shipped');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a read with no label answer is state unknown and stops the run', async () => {
      const w = world('e2e-malformed', { config: twoItems });
      try {
        fs.writeFileSync(w.files.FAKE_GH_VIEW_OUT, 'OPEN main\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `malformed read: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason]), [['ABC-1', 'stuck', 'state unknown'], ['ABC-2', 'not dispatched', 'run stopped at ABC-1']], 'items');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a child merged into an integration branch with an open pull request ships', async () => {
      const w = world('e2e-merged');
      try {
        fs.writeFileSync(w.files.FAKE_GH_VIEW_OUT, 'MERGED integration/ABC-20 false false\n');
        fs.writeFileSync(w.files.FAKE_GH_HEAD_OUT, JSON.stringify([{ number: 8, url: LAST, isCrossRepository: false, isDraft: false }]));
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `merged child: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason]), [['ABC-1', 'shipped', null]], 'the item ships');
          equal(readRuns(w)[0].items[0].pr_url, LAST, 'runs.json records the pull request a human must merge');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a child merged into an integration branch with no open pull request stops the run', async () => {
      const w = world('e2e-no-last', { config: twoItems });
      try {
        fs.writeFileSync(w.files.FAKE_GH_VIEW_OUT, 'MERGED integration/ABC-20 false false\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `no last PR: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason]), [['ABC-1', 'stuck', 'no open integration pull request'], ['ABC-2', 'not dispatched', 'run stopped at ABC-1']], 'items');
          equal(readRuns(w)[0].items[0].pr_url, shippedRow('ABC-1').pr_url, 'the row\'s pr_url is kept');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a pull request open into another branch stops the run', async () => {
      const w = world('e2e-other-base', { config: twoItems });
      try {
        fs.writeFileSync(w.files.FAKE_GH_VIEW_OUT, 'OPEN integration/ABC-20 false false\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `other base: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason]), [['ABC-1', 'stuck', 'pull request open into another branch'], ['ABC-2', 'not dispatched', 'run stopped at ABC-1']], 'items');
          equal(claudeCalls(w).map((call) => call[2]), ['/feature:sync', '/feature:ship ABC-1 --worktree --base main --headless', '/feature:sync'], 'the rest is not dispatched');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: an epic whose one remaining child goes direct ships without reading the epic row', async () => {
      const w = world('e2e-epic-direct');
      const seen = [];
      try {
        const [fresh] = e2eRows();
        const rows = [{ ...fresh, id: 'ABC-40', kind: 'epic' }, { ...fresh, id: 'ABC-41', kind: 'child', parent_id: 'ABC-40', tags: [] }];
        const child = shippedRow('ABC-41', { kind: 'child' });
        await withStub(stubHandler({ rows, tickets: { 'ABC-41': child }, seen }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `epic direct: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.kind, i.tickets, i.outcome]), [['ABC-40', 'epic', ['ABC-41'], 'shipped']], 'the epic ships');
          equal(readRuns(w)[0].items[0].pr_url, child.pr_url, 'the item records the child\'s pull request');
          assert(!seen.some((request) => request.url.includes('ABC-40')), 'the epic row was read');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a failed walked child stops the run even with a reused last pull request', async () => {
      const w = world('e2e-walked', { config: twoItems });
      try {
        const [fresh, later] = e2eRows();
        const rows = [
          { ...fresh, id: 'ABC-60', kind: 'epic' },
          { ...fresh, id: 'ABC-61', kind: 'child', parent_id: 'ABC-60', status: 'in-review', tags: [] },
          { ...fresh, id: 'ABC-62', kind: 'child', parent_id: 'ABC-60', tags: [] },
          later,
        ];
        fs.writeFileSync(`${w.files.FAKE_GH_VIEW_OUT}.61`, 'OPEN integration/ABC-60 false false\n');
        fs.writeFileSync(`${w.files.FAKE_GH_VIEW_OUT}.62`, 'MERGED integration/ABC-60 false false\n');
        fs.writeFileSync(w.files.FAKE_GH_HEAD_OUT, JSON.stringify([{ number: 8, url: LAST, isCrossRepository: false, isDraft: false }]));
        const tickets = { 'ABC-61': shippedRow('ABC-61', { kind: 'child' }), 'ABC-62': shippedRow('ABC-62', { kind: 'child' }) };
        await withStub(stubHandler({ rows, tickets }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `walked child: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.tickets, i.outcome, i.reason]), [
            ['ABC-60', ['ABC-62'], 'stuck', 'child ABC-61 not landed: pull request open into another branch'],
            ['ABC-2', ['ABC-2'], 'not dispatched', 'run stopped at ABC-60'],
          ], 'items');
          equal(claudeCalls(w).map((call) => call[2]), ['/feature:sync', '/feature:ship ABC-60 --worktree --base main --headless', '/feature:sync'], 'the invocation is the epic\'s, and the rest is not dispatched');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a solo draft needs a decision, and the next item still runs', async () => {
      const w = world('e2e-draft', { config: twoItems });
      const inbox = [];
      try {
        fs.writeFileSync(`${w.files.FAKE_GH_VIEW_OUT}.1`, 'OPEN main false true\n');
        const questions = {
          'ABC-1': questionsBody('ABC-1', [[1, 'blocking', 'open', 'pick a cache'], [2, 'suggestion', 'open', 'rename | the <!-- flag -->']]),
          'ABC-2': questionsBody('ABC-2', [[1, 'blocking', 'open', 'left by an earlier run']]),
        };
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1'), 'ABC-2': shippedRow('ABC-2') }, questions, inbox }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `draft: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason, i.pr_url]), [['ABC-1', 'needs-decision', null, shippedRow('ABC-1').pr_url], ['ABC-2', 'shipped', null, shippedRow('ABC-2').pr_url]], 'items');
          equal(claudeCalls(w).map((call) => call[2]), ['/feature:sync', '/feature:ship ABC-1 --worktree --base main --headless', '/feature:ship ABC-2 --worktree --base main --headless', '/feature:sync'], 'a needs-decision item does not stop the night');
          equal(inbox[0].body.body.split('\n')[0], `Night dispatch ${res.doc.run_id}: 1 shipped, 1 needs decision, 0 stuck, 1 skipped`, 'the summary counts the draft');
          equal(readRuns(w)[0].items.map((i) => i.outcome), ['needs-decision', 'shipped'], 'runs.json outcomes');
          assert(!fs.readFileSync(path.join(w.stateDir, 'runs.json'), 'utf8').includes('pick a cache'), 'question text reached runs.json');
          assert(!('questions' in res.doc), 'the run document gained a questions key');
          const pr = shippedRow('ABC-1').pr_url;
          const rows = [`| ABC-1 Q1 | blocking | pick a cache | ${pr} |`, `| ABC-1 Q2 | suggestion | rename \\| the &lt;!-- flag --&gt; | ${pr} |`, `- Next step for ABC-1: /feature:resolve ${pr}`];
          const report = fs.readFileSync(res.doc.report, 'utf8');
          for (const line of rows) {
            assert(report.includes(line), `report lacks ${line}`);
            assert(inbox[0].body.body.includes(line), `inbox body lacks ${line}`);
          }
          assert(!report.includes('<!-- flag'), 'an unescaped comment delimiter in the report');
          assert(!report.includes('left by an earlier run') && !inbox[0].body.body.includes('left by an earlier run'), 'a shipped item\'s questions artifact was read');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: an epic with a held child and a waiting dependent needs a decision', async () => {
      const w = world('e2e-held');
      const integration = 'https://github.com/acme/my-app/pull/70';
      try {
        const [fresh] = e2eRows();
        const rows = [
          { ...fresh, id: 'ABC-60', kind: 'epic' },
          { ...fresh, id: 'ABC-61', kind: 'child', parent_id: 'ABC-60', tags: [] },
          { ...fresh, id: 'ABC-62', kind: 'child', parent_id: 'ABC-60', blocked_by: ['ABC-61'], tags: [] },
        ];
        fs.writeFileSync(`${w.files.FAKE_GH_VIEW_OUT}.61`, 'OPEN integration/ABC-60 false true\n');
        fs.writeFileSync(w.files.FAKE_GH_HEAD_OUT, JSON.stringify([{ number: 70, url: integration, isCrossRepository: false, isDraft: true }]));
        const tickets = {
          'ABC-61': shippedRow('ABC-61', { kind: 'child' }),
          'ABC-62': { id: 'ABC-62', status: 'backlog', kind: 'child', pr_url: null, blocked_by: ['ABC-61'] },
        };
        const questions = { 'ABC-61': questionsBody('ABC-61', [[1, 'blocking', 'open', 'which schema']]) };
        await withStub(stubHandler({ rows, tickets, questions }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `held: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.tickets, i.outcome, i.reason, i.pr_url]), [['ABC-60', ['ABC-61', 'ABC-62'], 'needs-decision', null, integration]], 'items');
          const report = fs.readFileSync(res.doc.report, 'utf8');
          assert(report.includes(`| ABC-61 Q1 | blocking | which schema | ${tickets['ABC-61'].pr_url} |`), 'the held child\'s question links its own draft');
          assert(report.includes(`- Next step for ABC-60: /feature:resolve ${integration}`), 'the next step names the integration pull request');
          assert(!report.includes('| ABC-62 |'), 'a waiting ticket with no artifact adds a row');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a child item held on its epic\'s integration branch needs a decision, and the next item still runs', async () => {
      const w = world('e2e-held-child', { config: twoItems });
      try {
        const [fresh, later] = e2eRows();
        const rows = [
          { ...fresh, id: 'ABC-40', kind: 'epic', tags: [] },
          { ...fresh, id: 'ABC-41', kind: 'child', parent_id: 'ABC-40' },
          later,
        ];
        fs.writeFileSync(`${w.files.FAKE_GH_VIEW_OUT}.41`, 'OPEN integration/ABC-40 false true\n');
        const tickets = { 'ABC-41': shippedRow('ABC-41', { kind: 'child', parent_id: 'ABC-40' }), 'ABC-2': shippedRow('ABC-2') };
        await withStub(stubHandler({ rows, tickets }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `held child: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.kind, i.outcome, i.reason, i.pr_url]), [
            ['ABC-41', 'child', 'needs-decision', null, tickets['ABC-41'].pr_url],
            ['ABC-2', 'solo', 'shipped', null, tickets['ABC-2'].pr_url],
          ], 'the held child needs a decision and the next item runs');
          const report = fs.readFileSync(res.doc.report, 'utf8');
          assert(report.includes(`- Next step for ABC-41: /feature:resolve ${tickets['ABC-41'].pr_url}`), 'the next step names the held child\'s draft');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a stuck ticket with no pull request still carries its questions', async () => {
      const w = world('e2e-stuck-questions');
      try {
        const questions = { 'ABC-1': questionsBody('ABC-1', [[1, 'blocking', 'open', 'the tests need a database']]) };
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': { id: 'ABC-1', status: 'in-progress', kind: 'solo', pr_url: null } }, questions }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `stuck questions: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome, i.reason]), [['ABC-1', 'stuck', 'not in review (in-progress)']], 'items');
          const report = fs.readFileSync(res.doc.report, 'utf8');
          assert(report.includes('| ABC-1 Q1 | blocking | the tests need a database | — |'), 'the stuck ticket\'s question, with no pull request');
          assert(!report.includes('Next step for'), 'a stuck item names a next step');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: an unreadable questions artifact changes no outcome', async () => {
      const w = world('e2e-bad-questions');
      try {
        fs.writeFileSync(w.files.FAKE_GH_VIEW_OUT, 'OPEN main false true\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') }, questions: { 'ABC-1': 'not a questions artifact' } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `bad questions: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => [i.id, i.outcome]), [['ABC-1', 'needs-decision']], 'items');
          const report = fs.readFileSync(res.doc.report, 'utf8');
          assert(report.includes(`| ABC-1 | — | questions unreadable — see 07-questions.md on the ticket | ${shippedRow('ABC-1').pr_url} |`), 'the unreadable row');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a draft with no questions artifact says so', async () => {
      const w = world('e2e-no-questions');
      try {
        fs.writeFileSync(w.files.FAKE_GH_VIEW_OUT, 'OPEN main false true\n');
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url) });
          assert(res.status === 0, `no questions: exit ${res.status} ${res.stdout}`);
          const report = fs.readFileSync(res.doc.report, 'utf8');
          assert(report.includes(`| ABC-1 | — | no questions recorded — see the PR | ${shippedRow('ABC-1').pr_url} |`), 'the missing row');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['end to end: a ship that leaves the checkout off its base branch is noted', async () => {
      const w = world('e2e-branch');
      try {
        await withStub(stubHandler({ rows: e2eRows(), tickets: { 'ABC-1': shippedRow('ABC-1') } }), async (url) => {
          const res = await runEntry(['run', '--project-root', w.repo], { env: worldEnv(w, url, { FAKE_CLAUDE_SHIP_BRANCH: 'integration/ABC-1' }) });
          assert(res.status === 0, `branch run: exit ${res.status} ${res.stdout}`);
          equal(res.doc.items.map((i) => i.outcome), ['shipped'], 'the item still ships');
          const note = 'the next run fails its git_base precondition until the checkout is back on its base branch: on integration/ABC-1, base branch is main';
          assert(res.doc.notes.includes(note), `notes: ${JSON.stringify(res.doc.notes)}`);
          assert(fs.readFileSync(res.doc.report, 'utf8').includes(note), 'the report carries the note');
        });
      } finally {
        fs.rmSync(w.dir, { recursive: true, force: true });
      }
    }],

    ['start: one detached, unreferenced spawn of run with an argument vector', async () => {
      const root = tempDir('start-args');
      try {
        const env = { PATH: process.env.PATH };
        const expected = [process.execPath, ['/x/dispatch.mjs', 'run', '--project-root', root], { cwd: root, detached: true, stdio: 'ignore', env }];
        equal(startSpawnArgs({ projectRoot: root, scriptPath: '/x/dispatch.mjs', env }), expected, 'spawn arguments');
        const calls = [];
        let unrefs = 0;
        const spawned = (...call) => {
          calls.push(call);
          const child = new EventEmitter();
          child.pid = 4242;
          child.unref = () => {
            unrefs += 1;
          };
          setImmediate(() => child.emit('spawn'));
          return child;
        };
        equal(await start({ projectRoot: root, scriptPath: '/x/dispatch.mjs', env, spawnImpl: spawned }), { verb: 'start', ok: true, pid: 4242 }, 'start document');
        equal([calls, unrefs], [[expected], 1], 'one spawn, unreferenced');
        const refused = () => {
          const child = new EventEmitter();
          setImmediate(() => child.emit('error', new Error('spawn ENOENT')));
          return child;
        };
        const err = await start({ projectRoot: root, env, spawnImpl: refused }).then(() => null, (e) => e);
        assert(err instanceof ComputeError && err.message === 'could not start run: spawn ENOENT', `spawn failure: ${err?.message}`);
      } finally {
        fs.rmSync(root, { recursive: true, force: true });
      }
    }],

    ['start: the started process leads its own process group and gets run --project-root', async () => {
      const dir = tempDir('start-real');
      let pid = null;
      try {
        const standIn = path.join(dir, 'stand-in.mjs');
        const out = path.join(dir, 'argv.json');
        fs.writeFileSync(standIn, "import fs from 'node:fs';\nfs.writeFileSync(process.env.START_OUT, JSON.stringify(process.argv.slice(2)));\nsetTimeout(() => {}, 10_000);\n");
        const doc = await start({ projectRoot: dir, scriptPath: standIn, env: { PATH: process.env.PATH, START_OUT: out } });
        pid = doc.pid;
        assert(Number.isInteger(pid) && pid > 0, `pid: ${pid}`);
        assert(await until(() => fs.existsSync(out) && fs.readFileSync(out, 'utf8') !== '', 5_000), 'the stand-in never started');
        equal(JSON.parse(fs.readFileSync(out, 'utf8')), ['run', '--project-root', dir], 'stand-in argv');
        const pgid = spawnSync('ps', ['-o', 'pgid=', '-p', String(pid)], { encoding: 'utf8' }).stdout.trim();
        equal(pgid, String(pid), 'process group of the started process');
      } finally {
        if (pid !== null && alive(pid)) {
          process.kill(pid, 'SIGKILL');
        }
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],

    ['end to end: start answers with a pid, and a run refused before the lock leaves nothing', async () => {
      const dir = tempDir('start-e2e');
      let pid = null;
      try {
        const res = await runEntry(['start', '--project-root', dir], { env: { PATH: process.env.PATH, HOME: dir } });
        assert(res.status === 0 && res.doc?.ok === true && res.doc.verb === 'start' && Number.isInteger(res.doc.pid), `start: exit ${res.status} ${res.stdout}`);
        pid = res.doc.pid;
        assert(await until(() => !alive(pid), 10_000), 'the started run never exited');
        equal(fs.readdirSync(dir), [], 'files left by a run refused before the lock');
      } finally {
        if (pid !== null && alive(pid)) {
          process.kill(pid, 'SIGKILL');
        }
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],
  ];
}
