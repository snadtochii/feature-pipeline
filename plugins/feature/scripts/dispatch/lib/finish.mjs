// Item and run outcomes from session facts and server state (CONTRACT.md §10,
// Finish predicate and Inbox item).
//
// Pure. An item's session must have ended cleanly — exit 0, no cap fired, a
// `result` of subtype `success` that is not an error — and every ticket of the
// item must have landed, be held or be waiting. Landed: its row re-read from the
// server is `in-review` and its pull request is open into the base branch, or
// merged into an `integration/*` branch that has an open pull request into the
// base branch. Held: an epic's child whose draft pull request is open into the
// epic's integration branch. Waiting: a `backlog` ticket whose `blocked_by`
// reaches a held or waiting one. An epic's other non-terminal children, walked
// by the same session, follow the same rule or are terminal. Any other ticket
// makes the item `stuck` with the first reason that applies, in a fixed
// precedence. Otherwise a draft, a held or a waiting ticket, or a draft
// integration pull request, makes it `needs-decision`, and only a ready item
// is `shipped`. Tools denied in a session that ended cleanly are evidence in
// the item's note, whatever its outcome, never its reason.
//
// Private to the implementation: only dispatch.mjs is a command.

import { CHILD_TERMINAL } from './select.mjs';

const SIGTERM_EXIT = 143;

/**
 * Classify a pull request against the base branch: `open-into-base`,
 * `open-elsewhere`, `merged-into-integration` (merged into an `integration/*`
 * branch other than the base branch) or `not-open`.
 */
export function classifyPr(state, base, baseBranch) {
  if (state === 'OPEN') {
    return base === baseBranch ? 'open-into-base' : 'open-elsewhere';
  }
  if (state === 'MERGED' && base !== baseBranch && base.startsWith('integration/')) {
    return 'merged-into-integration';
  }
  return 'not-open';
}

/**
 * Whether a re-read ticket is held: `in-review`, its draft pull request open
 * into the item's integration branch.
 */
export function isHeld(read, integrationBranch) {
  return read?.row?.status === 'in-review' && read.kind === 'open-elsewhere' && read.draft === true
    && integrationBranch !== null && read.base === integrationBranch;
}

/**
 * Every landing has exactly one `state`:
 * - `ready` — its pull request is open, ready, into the base branch;
 * - `draft` — its own pull request into the base branch is a draft;
 * - `merged-ready` / `merged-draft` — it merged into an `integration/*` branch
 *   whose open pull request into the base branch is ready / a draft;
 * - `held` — its draft pull request is open into the item's integration branch;
 * - `waiting` — a `backlog` ticket blocked by a held or waiting one;
 * - `terminal` — an epic's other child that is already terminal.
 */
const STATE = Object.freeze({
  ready: { decided: true, ownDraft: false, merged: false },
  draft: { decided: false, ownDraft: true, merged: false },
  'merged-ready': { decided: true, ownDraft: false, merged: true },
  'merged-draft': { decided: false, ownDraft: false, merged: true },
  held: { decided: false, ownDraft: true, merged: false },
  waiting: { decided: false, ownDraft: false, merged: false },
  terminal: { decided: true, ownDraft: false, merged: false },
});

/**
 * One ticket's landing: `{ reason: null, state, url, failing, shipFailed }`
 * when it landed or is held, else `{ reason }`.
 */
function landing(ticket, integrationBranch) {
  if (ticket === null || ticket.kind === 'unknown') {
    return { reason: 'state unknown' };
  }
  if (ticket.row.status !== 'in-review') {
    return { reason: `not in review (${ticket.row.status})` };
  }
  switch (ticket.kind) {
    case 'open-into-base':
      return landed(ticket.draft === true ? 'draft' : 'ready', ticket.row.pr_url, ticket.failing ?? 0, ticket.shipFailed === true);
    case 'open-elsewhere':
      if (isHeld(ticket, integrationBranch)) {
        return landed('held', ticket.row.pr_url);
      }
      return { reason: 'pull request open into another branch' };
    case 'merged-into-integration':
      return ticket.last
        ? landed(ticket.last.isDraft === true ? 'merged-draft' : 'merged-ready', ticket.last.url)
        : { reason: 'no open integration pull request' };
    default:
      return { reason: 'pull request not open' };
  }
}

function landed(state, url = null, failing = 0, shipFailed = false) {
  return { reason: null, state, url, failing, shipFailed };
}

function otherLanding({ id, read }, integrationBranch) {
  if (CHILD_TERMINAL.has(read?.row?.status)) {
    return landed('terminal');
  }
  const entry = landing(read, integrationBranch);
  return entry.reason === null ? entry : { reason: `child ${id} not landed: ${entry.reason}` };
}

/**
 * Mark as waiting every `backlog` entry whose re-read `blocked_by` names a held
 * or waiting entry, until no more change. Each pass marks at least one entry or
 * ends, so a `blocked_by` cycle terminates. Returns the landings with the
 * waiting ones replaced.
 */
function markWaiting(entries, landings) {
  const marked = [...landings];
  const pending = new Set(entries.filter((entry, i) => marked[i].state === 'held' && entry.id !== null).map((entry) => entry.id));
  let grew = true;
  while (grew) {
    grew = false;
    entries.forEach((entry, i) => {
      const row = entry.read?.row;
      if (marked[i].reason === null || entry.id === null || row?.status !== 'backlog') {
        return;
      }
      if ((row.blocked_by ?? []).some((id) => pending.has(id))) {
        marked[i] = landed('waiting');
        pending.add(entry.id);
        grew = true;
      }
    });
  }
  return marked;
}

/** A ticket's pull request for a questions row: the integration pull request it merged through, else its row's. */
function ticketLink(read) {
  if (read?.kind === 'merged-into-integration' && read.last) {
    return read.last.url;
  }
  return read?.row?.pr_url ?? null;
}

/**
 * Decide one item. `session` is the session runner's result
 * (`{ exit_code, cap, spawnError, facts }`); `tickets` holds one re-read per
 * ticket of the item: `{ row: { id, status, pr_url, blocked_by }, kind, base,
 * draft }`, `kind` a `classifyPr` kind, `no-pr` when the row names no pull
 * request, or `unknown` when the row was read but the rest was not, and `base`
 * and `draft` the pull request's base branch and draft answer. An
 * `open-into-base` also carries `failing`, its failing checks or null when
 * unread, and `shipFailed`, whether it carries the `ship-failed` label, and a
 * `merged-into-integration` carries `last`, the open pull request from that
 * branch as `{ url, isDraft }`, or null. A re-read is null when the row could
 * not be read. `others` holds `{ id, read }` per other non-terminal child of an
 * epic item, `read` in the same form. `integrationBranch` is the epic item's
 * `integration/<EPIC-ID>`, or a child item's `integration/<parent>`, else null;
 * `integration` is the
 * `{ url, isDraft }` of its open integration pull request when the caller
 * looked it up, else null. Returns
 * `{ outcome, reason, pr_url, note, links, awaiting }`: a stuck item keeps the
 * first `pr_url` among its tickets' rows, `links` maps each re-read ticket's id
 * to its pull request for a questions row, and `awaiting` lists the ids whose
 * own draft or held pull request waits on the owner — empty unless the item
 * needs a decision, and never a ticket merged through a draft integration pull
 * request.
 */
export function decideItem({ session, tickets, others = [], integrationBranch = null, integration = null }) {
  const prUrl = tickets.find((ticket) => ticket?.row?.pr_url)?.row.pr_url ?? null;
  const entries = [
    ...tickets.map((read) => ({ id: read?.row?.id ?? null, read })),
    ...others.map(({ id, read }) => ({ id, read })),
  ];
  const links = Object.fromEntries(entries.filter((entry) => entry.id !== null).map((entry) => [entry.id, ticketLink(entry.read)]));
  const stuck = (reason, note = null) => ({ outcome: 'stuck', reason, pr_url: prUrl, note, links, awaiting: [] });
  const facts = session.facts;
  const exit = session.exit_code;

  if (session.cap === 'timeout' || session.cap === 'rate_limit' || session.cap === 'interrupted') {
    return stuck(session.cap);
  }
  if (session.spawnError) {
    return stuck('no session');
  }
  if (exit !== 0 && facts.rate_limit_retries > 0) {
    return stuck('rate_limit');
  }
  if (exit === SIGTERM_EXIT) {
    return stuck('SIGTERM');
  }
  if (exit !== 0) {
    return stuck(`exit ${exit}`);
  }
  if (facts.session_id === null) {
    return stuck('no session');
  }
  if (facts.result === null) {
    return stuck('no result');
  }
  if (facts.result.is_error) {
    return stuck('result error');
  }
  if (facts.result.subtype !== 'success') {
    return stuck(`result ${facts.result.subtype ?? 'unknown'}`);
  }
  const denied = deniedTools(facts);
  const landings = markWaiting(entries, [
    ...tickets.map((read) => landing(read, integrationBranch)),
    ...others.map((other) => otherLanding(other, integrationBranch)),
  ]);
  const unlanded = landings.find((entry) => entry.reason !== null);
  if (tickets.length === 0 || unlanded !== undefined) {
    return stuck(unlanded?.reason ?? 'state unknown', itemNote(denied, []));
  }
  const note = itemNote(denied, landings);
  const undecided = landings.some((entry) => !STATE[entry.state].decided);
  if (undecided || integration?.isDraft === true) {
    const prOf = (test) => landings.find((entry) => test(STATE[entry.state], entry.state))?.url;
    return {
      outcome: 'needs-decision',
      reason: null,
      pr_url: integration?.url ?? prOf((state) => state.merged) ?? prOf((_, name) => name === 'held') ?? prUrl,
      note,
      links,
      awaiting: entries.filter((entry, i) => entry.id !== null && STATE[landings[i].state].ownDraft).map((entry) => entry.id),
    };
  }
  return { outcome: 'shipped', reason: null, pr_url: landings[0].url, note, links, awaiting: [] };
}

/**
 * The item's evidence note, whatever its outcome: `denied tools: …`,
 * `failing checks: <url> (<n>)` and `labelled ship-failed: <url>`, joined by
 * `; `, or null when there is none.
 */
function itemNote(denied, landings) {
  const parts = [];
  if (denied.length > 0) {
    parts.push(`denied tools: ${denied.join(', ')}`);
  }
  const red = landings.filter((entry) => entry.failing > 0).map((entry) => `${entry.url} (${entry.failing})`);
  if (red.length > 0) {
    parts.push(`failing checks: ${red.join(', ')}`);
  }
  const labelled = landings.filter((entry) => entry.shipFailed).map((entry) => entry.url);
  if (labelled.length > 0) {
    parts.push(`labelled ship-failed: ${labelled.join(', ')}`);
  }
  return parts.length > 0 ? parts.join('; ') : null;
}

/** The distinct denied tool names from the stream and the result, sorted. */
export function deniedTools(facts) {
  return [...new Set([...facts.permission_denied, ...(facts.result?.permission_denials ?? [])])].sort();
}

/**
 * Whether a `sync` session succeeded: `{ ok, reason }`. `session` is the
 * runner's result; `result` the parsed json document, or null.
 */
export function syncStatus({ session, result }) {
  const fail = (reason) => ({ ok: false, reason });
  if (session.cap) {
    return fail(session.cap);
  }
  if (session.spawnError) {
    return fail('no session');
  }
  if (session.exit_code === SIGTERM_EXIT) {
    return fail('SIGTERM');
  }
  if (session.exit_code !== 0) {
    return fail(`exit ${session.exit_code}`);
  }
  if (result === null) {
    return fail('no result');
  }
  if (result.is_error) {
    return fail('result error');
  }
  if (result.subtype !== 'success') {
    return fail(`result ${result.subtype ?? 'unknown'}`);
  }
  if (result.permission_denials.length > 0) {
    return fail('permission_denied');
  }
  return { ok: true, reason: null };
}

/**
 * The inbox item's first line: `Night dispatch <run-id>: <n> shipped, <d>
 * needs decision, <m> stuck, <k> skipped`, where skipped counts the selection
 * skips, the candidates not admitted and the admitted items never dispatched.
 */
export function summaryLine({ runId, items, skips, notAdmitted }) {
  const count = (outcome) => items.filter((item) => item.outcome === outcome).length;
  const skipped = skips.length + notAdmitted.length + count('not dispatched');
  return `Night dispatch ${runId}: ${count('shipped')} shipped, ${count('needs-decision')} needs decision, ${count('stuck')} stuck, ${skipped} skipped`;
}

/** The inbox item's body: the summary line, a blank line, the report. */
export function inboxBody(summary, reportMarkdown) {
  return `${summary}\n\n${reportMarkdown}`;
}

/** The command that resumes a child session from any directory. */
export function resumeHint(sessionId) {
  return `claude --resume ${sessionId}`;
}
