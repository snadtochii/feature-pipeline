// A ticket's owner questions for the run report (CONTRACT.md §10, Questions).
//
// Pure. `parseQuestions` reads a `07-questions.md` body in the grammar of
// skills/flow/references/owner-questions.md §1 and keeps its open questions;
// `questionCell` turns a summary into report-safe text. Question text is
// untrusted data: it is only ever parsed and escaped here, never run.
//
// Private to the implementation: only dispatch.mjs is a command.

import { oneLine } from '../../lib/output.mjs';

const KINDS = new Set(['blocking', 'suggestion']);
const STATUSES = new Set(['open', 'ignored', 'implemented', 'filed']);
const QUESTION_HEADING = /^## Q(\d+) — (.*)$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const COUNT = /^\d+$/;
const SUMMARY_CAP = 200;

/** The header value of `key` among column-0 `key: value` lines, or undefined. */
function headerValue(lines, key) {
  const prefix = `${key}:`;
  const line = lines.find((candidate) => candidate.startsWith(prefix));
  return line === undefined ? undefined : line.slice(prefix.length).trim();
}

/**
 * Split `lines` into the header lines and the question blocks, skipping every
 * heading inside a fence. Question parsing ends at the first other `## `
 * heading (`## Deferral`); an unclosed fence ends nothing, so the blocks read
 * before it stand. Returns `{ header, blocks }`, each block
 * `{ number, summary, lines }`.
 */
function splitBlocks(lines) {
  const header = [];
  const blocks = [];
  let fence = null;
  for (const line of lines) {
    const opener = FENCE.exec(line);
    if (fence !== null) {
      if (opener !== null && opener[1][0] === fence[0] && opener[1].length >= fence.length && line.trim() === opener[1]) {
        fence = null;
      }
      blocks.at(-1)?.lines.push(line);
      continue;
    }
    if (opener !== null) {
      fence = opener[1];
      blocks.at(-1)?.lines.push(line);
      continue;
    }
    const question = QUESTION_HEADING.exec(line);
    if (question !== null) {
      blocks.push({ number: question[1], summary: question[2], lines: [] });
      continue;
    }
    if (line.startsWith('## ')) {
      break;
    }
    if (blocks.length === 0) {
      header.push(line);
    } else {
      blocks.at(-1).lines.push(line);
    }
  }
  return { header, blocks };
}

/** A block's `kind:` and `status:`, read from its column-0 lines before its first `### ` line. */
function blockFields(lines) {
  const firstSection = lines.findIndex((line) => line.startsWith('### '));
  const fields = firstSection === -1 ? lines : lines.slice(0, firstSection);
  return { kind: headerValue(fields, 'kind'), status: headerValue(fields, 'status') };
}

/**
 * Parse a `07-questions.md` body for `ticketId`: `{ ok: true, questions }`,
 * each `{ id, kind, summary }` for an `open` question in the order written, or
 * `{ ok: false }` when the header is missing, names another ticket or carries
 * counts that are not integers, a block's `kind:` or `status:` is outside the
 * grammar, or the header counts open questions and none could be parsed.
 */
export function parseQuestions(ticketId, body) {
  if (typeof body !== 'string') {
    return { ok: false };
  }
  const { header, blocks } = splitBlocks(body.split(/\r?\n/));
  const blocking = headerValue(header, 'blocking');
  const suggestions = headerValue(header, 'suggestions');
  if (headerValue(header, 'ticket') !== ticketId || !COUNT.test(blocking ?? '') || !COUNT.test(suggestions ?? '')) {
    return { ok: false };
  }
  const questions = [];
  for (const block of blocks) {
    const { kind, status } = blockFields(block.lines);
    if (!KINDS.has(kind) || !STATUSES.has(status)) {
      return { ok: false };
    }
    if (status === 'open') {
      questions.push({ id: `Q${block.number}`, kind, summary: block.summary });
    }
  }
  if (Number(blocking) + Number(suggestions) > 0 && questions.length === 0) {
    return { ok: false };
  }
  return { ok: true, questions };
}

/**
 * A question summary as one report line: collapsed to one line, capped at 200
 * characters with `…`, and its HTML comment delimiters escaped so it cannot
 * hide the rest of the report. The table's `|` escape is the report's own.
 */
export function questionCell(text) {
  const chars = [...oneLine(text ?? '')];
  const capped = chars.length > SUMMARY_CAP ? `${chars.slice(0, SUMMARY_CAP - 1).join('')}…` : chars.join('');
  return capped.replace(/<!--/g, '&lt;!--').replace(/-->/g, '--&gt;');
}
