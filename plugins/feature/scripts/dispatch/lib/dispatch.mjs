// The dispatch step and the `sync` sessions (CONTRACT.md §10).
//
// Each admitted item runs as one
// `claude -p "/feature:ship <ID> --worktree --base <branch> --headless"` child, serially,
// `<branch>` being the base branch the git_base precondition found checked out,
// and each `sync` as one `claude -p "/feature:sync"` child.
// After a ship child exits, the row of each of the item's tickets and other
// walked children is re-read from the server and its pull request's state,
// base, `ship-failed` label and draft answer from `gh`, with the epic's
// integration pull request looked up when only a held child names it; the
// finish predicate decides the outcome, and each of those tickets' questions
// artifact is read for the report. The run stops at the first stuck item; a
// needs-decision item does not stop it. Results
// are written into the caller's pre-filled array as each session ends, and a
// teardown hook records the in-flight session as interrupted when the
// dispatcher is signalled, so every exit path keeps what finished.
//
// Private to the implementation: only dispatch.mjs is a command.

import fs from 'node:fs';
import path from 'node:path';

import { classifyPr, decideItem, isHeld, syncStatus } from './finish.mjs';
import { holdsLock } from './lock.mjs';
import { BASE_BRANCH_RE, gitClean, onPath } from './preconditions.mjs';
import { failingChecks, openPrFromHead, prState } from './prs.mjs';
import { parseQuestions } from './questions.mjs';
import { getQuestions, getTicket } from './server.mjs';
import { startSession } from './session.mjs';
import { logPathFor } from './state.mjs';
import { parseJsonResult } from './stream.mjs';
import { addTeardown } from './teardown.mjs';

export const ITEM_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const MINUTE_MS = 60_000;
const REREAD_RETRY_MS = 2_000;

/** The `sync` child's argument vector. */
export function syncArgv() {
  return ['-p', '/feature:sync', '--output-format', 'json', '--permission-prompts', 'none'];
}

/** The `ship` child's argument vector for a checked item id and base branch. */
export function shipArgv(id, home, baseBranch) {
  if (!ITEM_ID_RE.test(id)) {
    throw new Error(`not an item id: ${JSON.stringify(String(id).slice(0, 40))}`);
  }
  if (typeof baseBranch !== 'string' || !BASE_BRANCH_RE.test(baseBranch)) {
    throw new Error(`not a base branch: ${JSON.stringify(String(baseBranch).slice(0, 40))}`);
  }
  return [
    '-p',
    `/feature:ship ${id} --worktree --base ${baseBranch} --headless`,
    '--output-format',
    'stream-json',
    '--verbose',
    '--permission-prompts',
    'none',
    '--add-dir',
    path.join(home, '.feature-pipeline'),
  ];
}

/**
 * Run one `sync` session (`phase` is `before` or `after`) and return its
 * entry: `{ ok, reason, session_id, exit_code, cost_usd, log }`. `record`
 * receives the entry when the session ends, and an `interrupted` entry when
 * the dispatcher is signalled while it runs.
 */
export async function runSync(phase, { projectRoot, env, logDir, config, record = () => {} }) {
  const logPath = logPathFor(logDir, `sync-${phase}.json`);
  const handle = startSession({
    command: onPath('claude', env),
    argv: syncArgv(),
    cwd: projectRoot,
    env,
    logPath,
    stderrPath: logPathFor(logDir, `sync-${phase}.stderr.log`),
    capMs: config.dispatch.max_session_minutes * MINUTE_MS,
  });
  const dispose = addTeardown(() => {
    const facts = handle.stopNow();
    record({ ok: false, reason: 'interrupted', session_id: facts.session_id, exit_code: null, cost_usd: null, log: logPath });
  });
  let session;
  try {
    session = await handle.done;
  } finally {
    dispose();
  }
  let text = '';
  try {
    text = fs.readFileSync(logPath, 'utf8');
  } catch {
    text = '';
  }
  const result = parseJsonResult(text);
  const status = syncStatus({ session, result });
  const entry = {
    ok: status.ok,
    reason: status.reason,
    session_id: result?.session_id ?? session.facts.session_id,
    exit_code: session.exit_code,
    cost_usd: result?.total_cost_usd ?? null,
    log: logPath,
  };
  record(entry);
  return entry;
}

/**
 * Re-read one ticket's row and classify its pull request, retrying once:
 * `{ row, kind, base, draft }`, `kind` a `classifyPr` kind, `base` and `draft`
 * the pull request's base branch and draft answer, or `{ row, kind: 'no-pr' }`
 * when the row names no pull request. An `open-into-base` also carries
 * `failing`, its failing checks or null when unread, and `shipFailed`, whether
 * it carries the `ship-failed` label, and a `merged-into-integration` carries
 * `last`, the open pull request from that branch as `{ url, isDraft }`, or
 * null. `{ row, kind: 'unknown' }` when the
 * row was read but the rest failed twice, so the row's `pr_url` is kept; null
 * when the row itself could not be read (a 404 included).
 */
async function readTicket(id, { projectRoot, env, access, projectId, baseBranch, fetchImpl, retryMs }) {
  let lastRow = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryMs));
    }
    let got;
    try {
      got = await getTicket({ access, projectId, ticketId: id, ...(fetchImpl ? { fetchImpl } : {}) });
    } catch {
      continue;
    }
    if (!got.found) {
      continue;
    }
    if (got.row.pr_url === null) {
      return { row: got.row, kind: 'no-pr' };
    }
    lastRow = got.row;
    const pr = prState({ projectRoot, env, url: got.row.pr_url });
    if (!pr.ok) {
      continue;
    }
    const kind = classifyPr(pr.state, pr.base, baseBranch);
    const read = { row: got.row, kind, base: pr.base, draft: pr.draft };
    if (kind === 'open-into-base') {
      return { ...read, failing: failingChecks({ projectRoot, env, url: got.row.pr_url }), shipFailed: pr.shipFailed };
    }
    if (kind !== 'merged-into-integration') {
      return read;
    }
    const last = openPrFromHead({ projectRoot, env, head: pr.base, base: baseBranch });
    if (last.ok) {
      return { ...read, last: last.url === null ? null : { url: last.url, isDraft: last.isDraft } };
    }
  }
  return lastRow === null ? null : { row: lastRow, kind: 'unknown' };
}

/**
 * The integration branch an item's tickets can be held on: `integration/<EPIC-ID>`
 * for an epic item, `integration/<parent>` for a child item whose re-read row
 * names a valid parent, else null.
 */
function integrationBranchOf(item, tickets) {
  if (item.kind === 'epic') {
    return `integration/${item.id}`;
  }
  const parent = item.kind === 'child' ? tickets[0]?.row?.parent_id : null;
  return typeof parent === 'string' && ITEM_ID_RE.test(parent) ? `integration/${parent}` : null;
}

/**
 * The open pull request from an item's integration branch, read only when
 * a ticket is held on that branch and none merged into it, so its draft answer
 * is otherwise unknown: `{ url, isDraft }`, or null when there is none or the
 * read failed.
 */
function integrationLookup(reads, integrationBranch, { projectRoot, env, baseBranch }) {
  if (integrationBranch === null) {
    return null;
  }
  if (!reads.some((read) => isHeld(read, integrationBranch)) || reads.some((read) => read?.kind === 'merged-into-integration')) {
    return null;
  }
  const found = openPrFromHead({ projectRoot, env, head: integrationBranch, base: baseBranch });
  return found.ok && found.url !== null ? { url: found.url, isDraft: found.isDraft } : null;
}

/**
 * Read one ticket's questions artifact, retrying a failed read once:
 * `{ found: false }`, `{ found: true, body }`, or `{ failed: true }`.
 */
async function readQuestions(id, { access, projectId, fetchImpl, retryMs }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryMs));
    }
    try {
      return await getQuestions({ access, projectId, ticketId: id, ...(fetchImpl ? { fetchImpl } : {}) });
    } catch {
      continue;
    }
  }
  return { failed: true };
}

/**
 * Collect one needs-decision or stuck item's questions into `questions`: one entry per
 * ticket of its `tickets`, then its `others`, that has open questions
 * (`{ item, ticket, pr_url, questions }`), whose artifact is unreadable
 * (`unreadable: true`), or whose own draft awaits the owner with no artifact
 * (`missing: true`). A ticket with no artifact otherwise adds nothing. Never
 * changes the item's outcome.
 */
async function collectQuestions(item, decision, questions, ctx) {
  for (const ticket of [...item.tickets, ...item.others]) {
    const entry = { item: item.id, ticket, pr_url: decision.links[ticket] ?? null };
    const read = await readQuestions(ticket, ctx);
    if (read.failed) {
      questions.push({ ...entry, unreadable: true });
      continue;
    }
    if (!read.found) {
      if (decision.awaiting.includes(ticket)) {
        questions.push({ ...entry, missing: true });
      }
      continue;
    }
    const parsed = parseQuestions(ticket, read.body);
    if (!parsed.ok) {
      questions.push({ ...entry, unreadable: true });
    } else if (parsed.questions.length > 0) {
      questions.push({ ...entry, questions: parsed.questions });
    }
  }
}

/**
 * Dispatch the admitted items one after another. `ctx.results` is the
 * caller's array of `not dispatched` entries, one per item, replaced in place
 * as each session ends. Returns `{ started, stopReason }` — the number of
 * ship sessions started and why the loop stopped early, or null.
 */
export async function dispatchItems(items, ctx) {
  const { projectRoot, env, logDir, config, baseBranch, results, lock, notes, questions = [], retryMs = REREAD_RETRY_MS } = ctx;
  const leaveRest = (from, reason) => {
    for (let j = from; j < items.length; j += 1) {
      results[j] = { ...results[j], reason };
    }
  };
  let started = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (i > 0) {
      if (!holdsLock(lock)) {
        notes.push('the lock no longer names this run, so dispatch stopped');
        leaveRest(i, 'lock lost');
        return { started, stopReason: 'lock lost' };
      }
      if (!gitClean(projectRoot, env).ok) {
        leaveRest(i, 'working tree not clean');
        return { started, stopReason: 'working tree not clean' };
      }
    }
    const base = { id: item.id, kind: item.kind, tickets: [...item.tickets] };
    if (!ITEM_ID_RE.test(item.id)) {
      results[i] = { ...results[i], outcome: 'stuck', reason: 'invalid id' };
      leaveRest(i + 1, `run stopped at ${item.id}`);
      return { started, stopReason: 'invalid id' };
    }
    const logPath = logPathFor(logDir, `${item.id}.jsonl`);
    const handle = startSession({
      command: onPath('claude', env),
      argv: shipArgv(item.id, env.HOME, baseBranch),
      cwd: projectRoot,
      env,
      logPath,
      stderrPath: logPathFor(logDir, `${item.id}.stderr.log`),
      capMs: config.dispatch.max_session_minutes * MINUTE_MS * Math.max(1, item.tickets.length),
      maxRateLimitRetries: config.dispatch.max_rate_limit_retries,
    });
    started += 1;
    const dispose = addTeardown(() => {
      const facts = handle.stopNow();
      results[i] = {
        ...base,
        outcome: 'stuck',
        reason: 'interrupted',
        pr_url: null,
        session_id: facts.session_id,
        exit_code: null,
        cost_usd: facts.result?.total_cost_usd ?? null,
        rate_limit_retries: facts.rate_limit_retries,
        log: logPath,
      };
    });
    let session;
    try {
      session = await handle.done;
    } finally {
      dispose();
    }
    const tickets = [];
    for (const id of item.tickets) {
      tickets.push(await readTicket(id, { ...ctx, retryMs }));
    }
    const others = [];
    for (const id of item.others) {
      others.push({ id, read: await readTicket(id, { ...ctx, retryMs }) });
    }
    const integrationBranch = integrationBranchOf(item, tickets);
    const integration = integrationLookup([...tickets, ...others.map((other) => other.read)], integrationBranch, ctx);
    const decision = decideItem({ session, tickets, others, integrationBranch, integration });
    results[i] = {
      ...base,
      outcome: decision.outcome,
      reason: decision.reason,
      pr_url: decision.pr_url,
      session_id: session.facts.session_id,
      exit_code: session.exit_code,
      cost_usd: session.facts.result?.total_cost_usd ?? null,
      rate_limit_retries: session.facts.rate_limit_retries,
      log: logPath,
    };
    if (decision.note !== null) {
      notes.push(`${item.id}: ${decision.note}`);
    }
    if (decision.outcome !== 'shipped') {
      await collectQuestions(item, decision, questions, { ...ctx, retryMs });
    }
    if (decision.outcome === 'stuck') {
      leaveRest(i + 1, `run stopped at ${item.id}`);
      return { started, stopReason: decision.reason };
    }
  }
  return { started, stopReason: null };
}
