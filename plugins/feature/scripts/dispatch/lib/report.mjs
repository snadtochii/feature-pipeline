// The run report (CONTRACT.md §12).
//
// A pure renderer: one run's facts in, Markdown out, with the sections
// Outcome, Sync, Dispatched, Questions, Skips, Caps, Preconditions and Notes in
// that order. Every value is collapsed to one line and table cells escape `|`,
// because ids, notes and question summaries come from the server; a summary
// also has its HTML comment delimiters escaped. The report never carries a
// token, a credential-file line or a server URL.
//
// Private to the implementation: only dispatch.mjs is a command.

import { oneLine } from '../../lib/output.mjs';
import { resumeHint, summaryLine } from './finish.mjs';
import { questionCell } from './questions.mjs';

const NONE = 'None.';
const DASH = '—';

const text = (value) => (value === null || value === undefined || value === '' ? DASH : oneLine(value));
const cell = (value) => text(value).replace(/\|/g, '\\|');

/** One `sync` session's line: `- <label>: ok — session …` or `not run`. */
function syncLine(label, entry) {
  if (entry === null || entry === undefined) {
    return `- ${label}: not run`;
  }
  const state = entry.ok ? 'ok' : `FAILED (${text(entry.reason)})`;
  return `- ${label}: ${state} ${DASH} session ${text(entry.session_id)}, exit ${text(entry.exit_code)}, cost ${text(entry.cost_usd)} USD, log ${text(entry.log)}`;
}

const UNREADABLE = 'questions unreadable — see 07-questions.md on the ticket';
const MISSING = 'no questions recorded — see the PR';

/**
 * The Questions section's lines: one table row per open question, or per
 * ticket whose questions are unreadable or missing, in collection order, then
 * one `Next step` line per `needs-decision` item.
 */
function questionLines(entries, items) {
  const lines = [];
  const rows = entries.flatMap((entry) => {
    if (entry.unreadable || entry.missing) {
      return [[entry.ticket, null, entry.unreadable ? UNREADABLE : MISSING, entry.pr_url]];
    }
    return entry.questions.map((question) => [`${entry.ticket} ${question.id}`, question.kind, questionCell(question.summary), entry.pr_url]);
  });
  if (rows.length === 0) {
    lines.push(NONE);
  } else {
    lines.push('| Question | Kind | Summary | Pull request |', '|---|---|---|---|');
    for (const row of rows) {
      lines.push(`| ${row.map(cell).join(' | ')} |`);
    }
  }
  const undecided = items.filter((item) => item.outcome === 'needs-decision');
  if (undecided.length > 0) {
    lines.push('');
    for (const item of undecided) {
      lines.push(`- Next step for ${text(item.id)}: /feature:resolve ${text(item.pr_url)}`);
    }
  }
  return lines;
}

/**
 * Render a report from
 * `{ run_id, project, started, finished, outcome, error, sync, items,
 *    not_admitted, questions, skips, caps, preconditions, notes }`; missing
 * parts render as `None.`, a `sync` session that did not run as `not run`.
 */
export function renderReport(report) {
  const lines = [];
  const items = report.items ?? [];
  const notAdmitted = report.not_admitted ?? [];
  const skips = report.skips ?? [];
  const preconditions = report.preconditions ?? [];
  const notes = report.notes ?? [];
  const project = report.project ?? {};

  lines.push(`# Dispatch run ${text(report.run_id)}`, '');
  lines.push(`- project: ${text(project.name)} (${text(project.id)})`);
  lines.push(`- started: ${text(report.started)}`);
  lines.push(`- finished: ${text(report.finished)}`, '');

  lines.push('## Outcome', '', text(report.outcome), '');
  lines.push(summaryLine({ runId: report.run_id, items, skips, notAdmitted }));
  if (report.error) {
    lines.push('', `Error: ${text(report.error)}`);
  }
  lines.push('');

  lines.push('## Sync', '');
  lines.push(syncLine('before', report.sync?.before), syncLine('after', report.sync?.after), '');

  lines.push('## Dispatched', '');
  if (items.length === 0) {
    lines.push(NONE);
  } else {
    lines.push(
      '| Item | Kind | Tickets | Outcome | Reason | Pull request | Session | Exit | Cost (USD) | Rate-limit retries | Log |',
      '|---|---|---|---|---|---|---|---|---|---|---|',
    );
    for (const item of items) {
      const cells = [
        item.id,
        item.kind,
        (item.tickets ?? []).join(', '),
        item.outcome,
        item.reason,
        item.pr_url,
        item.session_id,
        item.exit_code,
        item.cost_usd,
        item.rate_limit_retries,
        item.log,
      ];
      lines.push(`| ${cells.map(cell).join(' | ')} |`);
    }
    const resumable = items.filter((item) => item.outcome === 'stuck' && item.session_id);
    if (resumable.length > 0) {
      lines.push('');
      for (const item of resumable) {
        lines.push(`- Resume ${text(item.id)}: ${text(resumeHint(item.session_id))}`);
      }
    }
  }
  if (notAdmitted.length > 0) {
    lines.push('', 'Not admitted:', '');
    for (const entry of notAdmitted) {
      lines.push(`- ${text(entry.id)} ${DASH} ${text(entry.reason)}`);
    }
  }
  lines.push('');

  lines.push('## Questions', '', ...questionLines(report.questions ?? [], items), '');

  lines.push('## Skips', '');
  if (skips.length === 0) {
    lines.push(NONE);
  } else {
    for (const entry of skips) {
      lines.push(`- ${text(entry.id)} ${DASH} ${text(entry.reason)}${entry.detail ? ` (${text(entry.detail)})` : ''}`);
    }
  }
  lines.push('');

  lines.push('## Caps', '');
  if (report.caps) {
    const caps = report.caps;
    lines.push(`- open PRs: ${caps.open_prs === null ? 'unknown' : caps.open_prs} / ${text(caps.max_open_prs)}`);
    lines.push(`- tickets admitted: ${text(caps.tickets_admitted)} / ${text(caps.max_tickets_per_run)}`);
    lines.push(`- reason: ${caps.reason ? text(caps.reason) : 'none'}`);
  } else {
    lines.push(NONE);
  }
  lines.push('');

  lines.push('## Preconditions', '');
  if (preconditions.length === 0) {
    lines.push(NONE);
  } else {
    for (const check of preconditions) {
      lines.push(`- ${check.ok ? 'ok' : 'FAILED'} ${text(check.name)} ${DASH} ${text(check.detail)}`);
    }
  }
  lines.push('');

  lines.push('## Notes', '');
  if (notes.length === 0) {
    lines.push(NONE);
  } else {
    for (const note of notes) {
      lines.push(`- ${text(note)}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
