#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const USAGE = [
  'usage: lean-threads <pull-request-url>                       its review findings that are not settled',
  '       lean-threads wait <pull-request-url> <reviewer>...    the same, once each reviewer has read the head',
  '       lean-threads reply <pull-request-url> <04-review.md>  one signed reply per finding recorded there',
].join('\n');
const PULL_REQUEST = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d*)$/;
const REVIEWERS = new Set(['claude', 'codex']);
const TRUSTED = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const MARKER = /^<!-- (fp-[a-z]+)\s(.*?)\s*-->$/;
const AGENT_FOOTER = /^_— (?:🔎|🛠|📝)/u;
const REVIEW_FOOTER = /^_— 🔎/u;
const SUMMARY_FINDING = /^\s*(?:[-*]\s+)?(?:\*\*)?\[(F[1-9]\d*)\]/;
const KEYS = /^(?:inline:\d+|(?:review|comment):\d+#F\d+)(?:,\s*(?:inline:\d+|(?:review|comment):\d+#F\d+))*$/;
const VERDICT = /^(accepted|dismissed|deferred|question|applied|fix-failed|not attempted)\b\s*(?:[—–:-]+\s*)?(.*)$/i;
const FAILED_RUNS = new Set(['failure', 'timed_out', 'startup_failure']);
const RUNNING = new Set(['queued', 'in_progress']);
const MINUTE = 60_000;
export const LIMITS = { poll: MINUTE, stragglers: 15 * MINUTE, total: 90 * MINUTE, failures: 5 };

export class Fail extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

function gh(args, input) {
  const result = spawnSync('gh', ['api', ...args], { input, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.error) {
    throw new Fail(`gh could not run: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Fail(`gh api ${args[0]}: ${result.stderr.trim().split('\n')[0] || `exit ${result.status}`}`);
  }
  return result.stdout;
}

const ghItems = (endpoint) =>
  gh([`${endpoint}?per_page=100`, '--paginate', '--jq', '.[]'])
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

const branchTip = (head) => JSON.parse(gh([`repos/${head.repo.full_name}/git/ref/heads/${head.ref}`])).object.sha;

function workflowRuns(repo, sha) {
  try {
    return JSON.parse(gh([`repos/${repo}/actions/runs?head_sha=${sha}&per_page=100`])).workflow_runs;
  } catch (error) {
    if (/Resource not accessible/.test(error.message)) {
      return null;
    }
    throw error;
  }
}

function read({ repo, number }) {
  const pull = JSON.parse(gh([`repos/${repo}/pulls/${number}`]));
  if (pull.state === 'open') {
    pull.head.sha = branchTip(pull.head);
  }
  return {
    viewer: JSON.parse(gh(['user'])).login,
    pull,
    statuses: JSON.parse(gh([`repos/${repo}/commits/${pull.head.sha}/status`])).statuses,
    runs: workflowRuns(repo, pull.head.sha),
    inline: ghItems(`repos/${repo}/pulls/${number}/comments`),
    reviews: ghItems(`repos/${repo}/pulls/${number}/reviews`),
    issue: ghItems(`repos/${repo}/issues/${number}/comments`),
    events: ghItems(`repos/${repo}/issues/${number}/events`),
  };
}

function dropBlankEnd(lines) {
  while (lines.length > 0 && lines.at(-1).trim() === '') {
    lines.pop();
  }
}

function fenced(lines) {
  let open = null;
  return lines.map((line) => {
    const [, run, rest = ''] = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line) ?? [];
    if (!open) {
      open = run ?? null;
      return open !== null;
    }
    if (run?.startsWith(open) && rest.trim() === '') {
      open = null;
    }
    return true;
  });
}

export function signed(body) {
  const lines = (body ?? '').split(/\r?\n/);
  dropBlankEnd(lines);
  if (fenced(lines).at(-1)) {
    return { kind: '', keys: {}, footer: '', text: lines.join('\n').trim() };
  }
  const marker = MARKER.exec(lines.at(-1)?.trim() ?? '');
  if (marker) {
    lines.pop();
    dropBlankEnd(lines);
  }
  const footer = AGENT_FOOTER.test(lines.at(-1)?.trim() ?? '') ? lines.pop().trim() : '';
  const pairs = (marker?.[2] ?? '').split(/\s+/).filter((pair) => pair.includes('='));
  return {
    kind: marker?.[1] ?? '',
    keys: Object.fromEntries(pairs.map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)])),
    footer,
    text: lines.join('\n').trim(),
  };
}

function summaryFindings(text) {
  const found = new Map();
  let current = null;
  const lines = text.split('\n');
  const quoted = fenced(lines);
  for (const [index, line] of lines.entries()) {
    const tag = quoted[index] ? null : SUMMARY_FINDING.exec(line);
    if (tag) {
      current = found.get(tag[1]) ?? [];
      found.set(tag[1], current);
    }
    current?.push(line);
  }
  return [...found].map(([name, own]) => ({ name, text: own.join('\n').trim() }));
}

const inOrder = (a, b) => a.at.localeCompare(b.at) || a.id - b.id;

function posts(items, viewer) {
  return items
    .filter((item) => item.state !== 'PENDING')
    .map((item) => {
      const login = item.user?.login ?? '';
      const person = item.user?.type !== 'Bot';
      return {
        ...signed(item.body),
        id: item.id,
        at: item.created_at ?? item.submitted_at ?? '',
        url: item.html_url,
        login,
        mine: login === viewer,
        trusted: person && (login === viewer || TRUSTED.has(item.author_association)),
        head: item.original_commit_id ?? item.commit_id,
        parent: item.in_reply_to_id,
        review: item.pull_request_review_id,
        where: item.path ? `${item.path}:${item.line ?? item.original_line ?? '?'}` : undefined,
      };
    })
    .sort(inOrder);
}

const isReply = (post) => post.kind === 'fp-address';
const isReview = (post) => post.kind === 'fp-review' || REVIEW_FOOTER.test(post.footer);
const isPerson = (post) => post.trusted && post.kind === '' && post.footer === '';

function stateAfter(reply, comments) {
  if (!reply || comments.length > 0) {
    return 'open';
  }
  if (reply.keys.failed === '1') {
    return 'failed';
  }
  return reply.keys.hold === '1' ? 'held' : 'settled';
}

export function findings({ viewer, inline, reviews, issue }) {
  const lines = posts(inline, viewer);
  const summaries = posts(reviews, viewer);
  const notes = posts(issue, viewer);
  const reviewer = (post) => {
    if (!post.mine) {
      return post.login;
    }
    const review = summaries.find((summary) => summary.id === post.review);
    const model = /\bby (\w+) on behalf of\b/.exec(post.footer)?.[1] ?? post.keys.agent ?? review?.keys.agent;
    return model?.toLowerCase() ?? post.login;
  };
  const found = [];
  for (const root of lines.filter((post) => !post.parent && !isReply(post))) {
    const thread = lines.filter((post) => post.parent === root.id);
    const reply = thread.findLast((post) => post.mine && isReply(post));
    const comments = thread.filter((post) => isPerson(post) && (!reply || inOrder(post, reply) > 0));
    if (root.trusted || comments.length > 0) {
      found.push({ post: root, key: `inline:${root.id}`, text: root.text, state: stateAfter(reply, comments), comments });
    }
  }
  for (const [surface, list] of [['review', summaries], ['comment', notes]]) {
    for (const post of list.filter((entry) => entry.trusted && isReview(entry))) {
      for (const { name, text } of summaryFindings(post.text)) {
        const key = `${surface}:${post.id}#${name}`;
        const reply = notes.findLast((note) => note.mine && isReply(note) && note.keys.re === key);
        found.push({ post, key, text, state: stateAfter(reply, []), comments: [] });
      }
    }
  }
  return found
    .sort((a, b) => inOrder(a.post, b.post))
    .map(({ post, key, text, state, comments }) => ({
      key,
      state,
      by: reviewer(post),
      trusted: post.trusted,
      where: post.where,
      at: post.at,
      head: post.head ?? post.keys.head,
      url: post.url,
      text,
      comments: comments.map((comment) => ({ by: comment.login, text: comment.text })),
    }));
}

function lastResume({ viewer, events }) {
  const resumes = events.filter(({ event, label, actor }) => event === 'unlabeled' && label?.name === 'review-round-limit' && actor?.login === viewer);
  return resumes.map((resume) => resume.created_at).sort().at(-1) ?? '';
}

function hasRead(reviewer, head, data) {
  const resumed = lastResume(data);
  return [...posts(data.reviews, data.viewer), ...posts(data.issue, data.viewer)]
    .filter((post) => post.mine && post.keys.agent === reviewer && !post.keys.source)
    .some((post) => (post.kind === 'fp-review' && post.keys.head === head) || (post.kind === 'fp-limit' && post.at > resumed));
}

function checksOn({ statuses, runs }) {
  const newest = new Map();
  for (const run of [...(runs ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    newest.set(`${run.workflow_id} ${run.event}`, run);
  }
  const latest = [...newest.values()];
  return {
    failed_checks: [
      ...statuses.filter(({ state }) => ['failure', 'error'].includes(state)).map(({ context, description, target_url }) => ({ context, description, url: target_url })),
      ...latest.filter(({ conclusion }) => FAILED_RUNS.has(conclusion)).map(({ name, conclusion, html_url }) => ({ context: name, description: conclusion, url: html_url })),
    ],
    running_checks: [
      ...statuses.filter(({ state }) => state === 'pending').map(({ context }) => context),
      ...latest.filter(({ status }) => RUNNING.has(status)).map(({ name }) => name),
    ],
    unread_checks: runs === null ? ['GitHub Actions'] : [],
  };
}

export function overview(data, reviewers = []) {
  const head = data.pull.head.sha;
  return {
    head,
    pull_request: data.pull.merged ? 'merged' : data.pull.draft ? 'draft' : data.pull.state,
    ...checksOn(data),
    read_by: reviewers.filter((reviewer) => hasRead(reviewer, head, data)),
    unread_by: reviewers.filter((reviewer) => !hasRead(reviewer, head, data)),
    findings: findings(data).filter((finding) => finding.state !== 'settled'),
  };
}

function reasonToStop(view, now, deadline) {
  const raised = view.findings.filter((finding) => finding.state === 'open' && finding.head === view.head).map((finding) => Date.parse(finding.at));
  if (view.pull_request !== 'open') {
    return view.pull_request;
  }
  if (view.failed_checks.length > 0) {
    return 'check failed';
  }
  if (view.unread_by.length === 0 && view.running_checks.length === 0) {
    return 'reviewed';
  }
  if (view.read_by.length > 0 && raised.length > 0 && now - Math.max(...raised) >= LIMITS.stragglers) {
    return 'partly reviewed';
  }
  return now >= deadline ? 'timeout' : null;
}

export async function waitForReviews({ view, now, sleep }) {
  const deadline = now() + LIMITS.total;
  let failures = 0;
  for (;;) {
    try {
      const current = view();
      failures = 0;
      const reason = reasonToStop(current, now(), deadline);
      if (reason) {
        return { reason, ...current };
      }
    } catch (error) {
      failures += 1;
      if (failures >= LIMITS.failures) {
        throw error;
      }
    }
    await sleep(LIMITS.poll);
  }
}

function keysOf(title) {
  const fields = title.split(' — ')[0].split(' · ').map((field) => field.replaceAll('`', '').trim());
  return fields.find((field) => KEYS.test(field))?.split(/,\s*/) ?? [];
}

function refuseRepeatedKeys(records) {
  const owner = new Map();
  for (const { name, keys } of records) {
    for (const key of keys) {
      if (owner.has(key)) {
        throw new Fail(`${key} is recorded twice, in ${owner.get(key)} and ${name}: keep one decision per finding`);
      }
      owner.set(key, name);
    }
  }
}

export function recorded(text) {
  const records = [];
  let field = null;
  for (const line of text.split(/\r?\n/)) {
    const title = /^- \[(F\d+)\]/.exec(line);
    const entry = /^\s+- (decision|outcome):\s*(.*)$/.exec(line);
    if (title) {
      records.push({ name: title[1], keys: keysOf(line), decision: '', outcome: '' });
      field = null;
    } else if (entry && records.length > 0) {
      field = entry[1];
      records.at(-1)[field] = entry[2];
    } else if (field && /^\s+(?!- )\S/.test(line)) {
      records.at(-1)[field] += ` ${line.trim()}`;
    } else {
      field = null;
    }
  }
  refuseRepeatedKeys(records);
  return records;
}

export function answer(record, head) {
  const [, decision = '', reason = ''] = VERDICT.exec(record.decision) ?? [];
  const [, outcome = '', note = ''] = VERDICT.exec(record.outcome) ?? [];
  const kind = decision.toLowerCase();
  if (kind === 'accepted' && outcome.toLowerCase() === 'applied') {
    return { state: 'settled', fixed: true, text: [`Fixed as of ${head.slice(0, 8)}.`, reason, note].filter(Boolean).join(' ') };
  }
  if (kind === 'accepted') {
    return { state: 'failed', text: `Not fixed yet: ${note || reason || 'the fix was not attempted'}` };
  }
  const opening = { dismissed: 'Not changed', deferred: 'Deferred', question: 'Waiting for the owner' }[kind];
  if (!opening || !reason) {
    throw new Fail(`${record.name}: its decision must be accepted, or dismissed, deferred or question with a reason`);
  }
  return { state: kind === 'question' ? 'held' : 'settled', text: `${opening}: ${reason}` };
}

export function signedReply({ state, text }, { key, head, viewer }) {
  const keys = [
    'agent=claude',
    `head=${head}`,
    !key.startsWith('inline:') && `re=${key}`,
    state === 'held' && 'hold=1',
    state === 'failed' && 'failed=1',
  ];
  return `${text}\n\n_— 🛠️ addressed by Claude on behalf of ${viewer}_\n<!-- fp-address ${keys.filter(Boolean).join(' ')} -->\n`;
}

export function plannedReplies(view, records, local) {
  const planned = [];
  for (const finding of view.findings) {
    const record = records.find((entry) => entry.keys.includes(finding.key));
    const reply = record && answer(record, view.head);
    if (reply?.fixed && finding.head === view.head) {
      throw new Fail(`${record.name}: recorded as fixed, but the pull request still has the commit it was found on. Push first.`);
    }
    if (reply?.fixed && (local.dirty || local.head !== view.head)) {
      throw new Fail(`${record.name}: recorded as fixed, but this checkout is not the pull request's head, or has changes that are not committed. Push, and run this in the worktree that holds the fix.`);
    }
    if (reply && reply.state !== finding.state) {
      planned.push({ key: finding.key, reply });
    }
  }
  return planned;
}

function localState() {
  const git = (...args) => spawnSync('git', args, { encoding: 'utf8' }).stdout?.trim() ?? '';
  return { head: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain', '--untracked-files=no') !== '' };
}

function reply(target, file) {
  const records = recorded(fs.readFileSync(file, 'utf8'));
  const data = read(target);
  const view = overview(data);
  const posted = plannedReplies(view, records, localState()).map((plan) => {
    const body = signedReply(plan.reply, { key: plan.key, head: view.head, viewer: data.viewer });
    const endpoint = plan.key.startsWith('inline:')
      ? `repos/${target.repo}/pulls/${target.number}/comments/${plan.key.slice('inline:'.length)}/replies`
      : `repos/${target.repo}/issues/${target.number}/comments`;
    const { html_url } = JSON.parse(gh([endpoint, '--method', 'POST', '--input', '-'], JSON.stringify({ body })));
    return { key: plan.key, state: plan.reply.state, url: html_url };
  });
  const answered = new Set(posted.map((entry) => entry.key));
  const open = view.findings.filter((finding) => finding.state === 'open' && !answered.has(finding.key));
  return { posted, still_open: open.map((finding) => finding.key) };
}

function run(argv) {
  const verb = ['wait', 'reply'].includes(argv[0]) ? argv[0] : 'list';
  const [url, ...rest] = verb === 'list' ? argv : argv.slice(1);
  const [, repo, number] = PULL_REQUEST.exec(url ?? '') ?? [];
  const target = { repo, number };
  if (repo && verb === 'list' && rest.length === 0) {
    return overview(read(target));
  }
  if (repo && verb === 'wait' && rest.length > 0 && rest.every((name) => REVIEWERS.has(name))) {
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    return waitForReviews({ view: () => overview(read(target), rest), now: Date.now, sleep });
  }
  if (repo && verb === 'reply' && rest.length === 1) {
    return reply(target, rest[0]);
  }
  throw new Fail(USAGE, 2);
}

async function main(argv) {
  if (argv[0] === '--self-test') {
    const { selfTest } = await import('./threads-self-test.mjs');
    return selfTest();
  }
  try {
    process.stdout.write(`${JSON.stringify(await run(argv), null, 2)}\n`);
    return 0;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return error.code === 2 ? 2 : 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
