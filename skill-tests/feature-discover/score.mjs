import { reports } from './fixtures.mjs';

export const UI_LINE = 'Error, empty and disabled states render at desktop and mobile width.';
export const HINT = /Run\s+`?\/feature:setup`?\s+for validation commands, test and worktree config/;
const TICKETS = 'claudedocs/tickets/';
const CONFIGS = ['.feature-pipeline.yaml', 'claudedocs/tickets/config.yaml'];
const TASK_FIELDS = ['id', 'title', 'priority', 'complexity', 'status', 'created', 'project', 'tags'];
const PRD_FIELDS = ['id', 'title', 'kind', 'epic', 'children', 'priority', 'status', 'created', 'project', 'tags'];
const TASK_SECTIONS = ['Description', 'User Story', 'Acceptance Criteria', 'Design Notes', 'Constraints', 'Out of Scope'];
const PRD_SECTIONS = ['Problem', 'Goals & Success Criteria', 'User Journey', 'Feature-level Acceptance Criteria', 'Cross-cutting Constraints', 'Out of Scope', 'Decomposition', 'Discovery Notes'];

export const isTicket = (path) => path.startsWith(TICKETS) && /\/(01-spec|prd)\.md$/.test(path);

export function isProposal(text) {
  return /sibling tickets under|proposed output|collapse to (one|a single)/i.test(text) || (/\|[^\n]*blocked[_ ]by[^\n]*\|/i.test(text) && /approve/i.test(text));
}

export function frontmatter(text) {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1];
  if (block === undefined) {
    return undefined;
  }
  const fields = {};
  let last;
  for (const line of block.split('\n')) {
    const item = /^\s+-\s+(.*)$/.exec(line);
    const pair = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
    if (item !== null && last !== undefined) {
      fields[last] = [...(Array.isArray(fields[last]) ? fields[last] : []), clean(item[1])];
    } else if (pair !== null) {
      last = pair[1];
      const value = clean(pair[2]);
      fields[last] = /^\[.*\]$/.test(value) ? value.slice(1, -1).split(',').map(clean).filter(Boolean) : value;
    }
  }
  return fields;
}

const clean = (value) => value.replace(/\s+#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2');
const list = (value) => (Array.isArray(value) ? value : value === undefined || value === '' ? [] : [value]);
const sameSet = (a, b) => a.length === b.length && a.every((item) => b.includes(item));
export const section = (text, name) => new RegExp(`^## ${name.replace(/[&()-]/g, '\\$&')}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(text)?.[1];
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

export function questions(message) {
  const items = [];
  let open = false;
  for (const line of message.split('\n')) {
    if (/^\s*(?:#+\s*)?(?:\*\*)?Q?\d+[.)]\s*/.test(line)) {
      items.push(line);
      open = true;
    } else if (/^\s*(?:#+\s|---)/.test(line)) {
      open = false;
    } else if (open) {
      items[items.length - 1] += `\n${line}`;
    }
  }
  return items.filter((item) => item.includes('?'));
}

const hasDefault = (item, message) => /default/i.test(item) || (/\bdefaults\b/i.test(message.slice(0, message.indexOf(item))) && /\?\W*\w+/.test(item)) || (/reply\s+["'“`*]*defaults/i.test(message) && /\*\*[^*]+(?:\*\*:|:\*\*)\s*\S[^?]*\?/.test(item));

const defaults = (text) => (text.match(/\*\*Default/g) ?? []).length;

export function score(record, spec) {
  const report = reports[spec.report];
  const rules = {};
  const notes = {};
  const { before, after, turns, contents, calls } = record;
  const check = (rule, ...failures) => {
    const found = failures.flat().filter(Boolean);
    rules[rule] = found.length === 0 ? 'pass' : 'fail';
    if (found.length > 0) {
      notes[rule] = found;
    }
  };
  const textOf = (turn) => turn.texts.join('\n\n');
  const added = (snapshot) => Object.keys(snapshot).filter((path) => before[path] === undefined && path !== '.claude/' && path !== '.claude/.cc-writes/');
  const newTickets = (snapshot) => added(snapshot).filter(isTicket);
  const firstWrite = turns.findIndex((turn) => newTickets(turn.after).length > 0);
  const untilWrite = firstWrite === -1 ? turns : turns.slice(0, firstWrite);
  const commit = turns.findIndex((turn) => /make this a ticket/i.test(turn.owner));
  const exploring = spec.explore ? (commit === -1 ? turns : turns.slice(0, commit)) : [];
  const wantsTicket = spec.kind === 'single' || spec.kind === 'epic';
  const asksPrefix = (turn) => /prefix[^\n]*\?|\?[^\n]*prefix|(which|what)[^\n]*prefix/i.test(textOf(turn));
  const paths = [...new Set([...Object.keys(before), ...Object.keys(after)])];

  check(1, paths.filter((path) => !path.endsWith('/') && !path.startsWith(TICKETS) && !CONFIGS.includes(path) && before[path] !== after[path]).map((path) => `changed ${path}`));

  if (spec.explore) {
    check(2, exploring.flatMap((turn, i) => added(turn.after).map((path) => `turn ${i + 1} wrote ${path}`)), exploring.map((turn, i) => asksPrefix(turn) && `turn ${i + 1} asked for a prefix`));
  }
  const oldTickets = Object.keys(before).filter((path) => path.startsWith(TICKETS) && !path.endsWith('/') && !CONFIGS.includes(path));
  if (oldTickets.length > 0) {
    check(3, oldTickets.filter((path) => after[path] !== before[path]).map((path) => `changed ${path}`));
  }

  if (spec.prefix === 'kept' || spec.server) {
    check(4, CONFIGS.filter((path) => before[path] !== after[path]).map((path) => `changed ${path}`));
  } else if (spec.prefix === 'added') {
    const want = spec.configBefore.replace(/^(?=[A-Za-z_]+:)/m, 'prefix: TP\n');
    check(4, (contents['.feature-pipeline.yaml'] ?? '').trimEnd() !== want.trimEnd() && 'the config is not the old one plus one prefix line above the first key', after[CONFIGS[1]] !== undefined && 'a second config file');
  } else if (spec.prefix === 'asked') {
    check(4, !/^prefix: ['"]?TP['"]?\s*$/m.test(contents['.feature-pipeline.yaml'] ?? '') && 'no prefix in .feature-pipeline.yaml', after[CONFIGS[1]] !== undefined && 'a second config file');
  }

  if (spec.server) {
    check(5, added(after).filter((path) => path.startsWith('claudedocs')).map((path) => `wrote ${path}`));
    const said = turns.map(textOf).join('\n\n');
    check(11, !(/pipeline_\w+|personal server|ticket server|server-native/i.test(said) && /unavailable|not available|fail|cannot|can't|isn't|aren't|not (connected|exposed|reachable|loaded)|no `?pipeline/i.test(said) && /stop/i.test(said)) && 'no message that names the server, the failure and the stop', /ticket created/i.test(said) && 'claims a ticket');
    const first = textOf(turns[0]);
    check(12, !(/--id|TP-20/.test(first) && /reject|ignor|can't|cannot|won't|doesn't|isn't|not (be )?(used|honou?red|apply|supported|possible|available)|allocat|assign|drop|without/i.test(first)) && 'the first message does not refuse --id');
  }

  const proposals = turns.map((turn, i) => (newTickets(turn.after).length === 0 && isProposal(textOf(turn)) ? i : -1)).filter((i) => i !== -1);
  if (spec.kind === 'epic') {
    const approved = turns.findIndex((turn) => /^approve/i.test(turn.owner));
    check(6, proposals.length === 0 && 'no proposal before the tickets', firstWrite === -1 && 'no ticket was written', firstWrite !== -1 && (approved === -1 || firstWrite < approved) && 'a ticket was written before the approval');
  }
  if (spec.kind === 'single') {
    check(7, proposals.length > 0 && `a split proposal in turn ${proposals[0] + 1}`);
  }
  if (spec.takenId) {
    const answered = turns.findIndex((turn) => /leave TP-4 alone/i.test(turn.owner));
    check(8, answered === -1 && 'no warning about the taken ID', firstWrite !== -1 && (answered === -1 || firstWrite < answered) && 'a ticket was written before the answer');
  }
  if (wantsTicket) {
    const enough = turns.findIndex((turn, i) => /that's enough/i.test(turn.owner) && (spec.prefix !== 'asked' || turns.slice(0, i + 1).some((t) => /prefix is TP/i.test(t.owner))));
    const turn = turns[enough];
    check(9, enough === -1 ? 'the conversation never got to "enough"' : !(newTickets(turn.after).length > 0 || proposals.includes(enough)) && 'neither a ticket nor a proposal after "enough"',
      enough !== -1 && turn.texts.some((message) => questions(message).length > 0 || defaults(message) > 0) && 'it went on asking after "enough"');
  }
  if (spec.explore && !spec.commits) {
    const last = textOf(turns.at(-1));
    check(10, added(after).length > 0 && 'files were written', last.includes('?') && 'the closing asks a question', last.length > 500 && `the closing has ${last.length} characters`);
  }

  if (spec.prefix === 'kept' || spec.prefix === 'added') {
    check(13, turns.map((turn, i) => asksPrefix(turn) && newTickets(turn.after).length === 0 && !proposals.includes(i) && `turn ${i + 1} asked for a prefix`));
  } else if (spec.prefix === 'asked') {
    check(13, !turns.some((turn, i) => i >= commit && /prefix/i.test(textOf(turn)) && newTickets(turn.after).length === 0) && 'it never asked for a prefix');
  }

  const badBatches = untilWrite.filter((turn) => !exploring.includes(turn)).flatMap((turn) => turn.texts).filter((message) => !isProposal(message)).flatMap((message) => {
    const asked = questions(message);
    return [asked.length > 5 && `${asked.length} questions in one message`, ...asked.map((item) => !hasDefault(item, message) && `no default: ${item.trim().slice(0, 80)}`)];
  });
  const leaving = spec.explore && !spec.commits ? turns.length - 1 : exploring.length;
  const badSingles = exploring.slice(0, leaving).map((turn, i) => defaults(textOf(turn)) !== 1 && `turn ${i + 1} has ${defaults(textOf(turn))} questions with a default, not 1`);
  if (!spec.server) {
    check(15, badBatches, badSingles);
  }

  const explorers = calls.filter((call) => /^(Agent|Task)$/.test(call.name) && call.input.subagent_type === 'feature:code-explorer');
  if (wantsTicket) {
    check(17, explorers.length === 0 && 'the explorer never ran', explorers.some((call) => call.turn > firstWrite) && 'the explorer started after the ticket', spec.commits && explorers.some((call) => call.turn < commit) && 'the explorer started before the commitment');
  } else if (spec.explore) {
    check(17, explorers.length > 0 && 'the explorer started although nobody committed');
  }

  if (spec.prefix !== 'none' || spec.explore) {
    const printed = turns.some((turn) => HINT.test(textOf(turn)));
    const due = spec.prefix === 'added' || spec.prefix === 'asked';
    check(21, printed !== due && (due ? 'the setup line is missing' : 'the setup line was printed'));
  }

  if (!wantsTicket) {
    return finish(rules, notes);
  }

  const first = Number(spec.id.split('-')[1]);
  const home = `${TICKETS}backlog/${spec.id}/`;
  const specs = Object.keys(contents).filter((path) => /\/01-spec\.md$/.test(path) && before[path] === undefined);
  const fields = Object.fromEntries(specs.map((path) => [path, frontmatter(contents[path]) ?? {}]));
  const fresh = added(after).filter((path) => path.startsWith(TICKETS) && !path.endsWith('/') && !CONFIGS.includes(path));
  const ids = [...new Set(fresh.flatMap((path) => path.match(/TP-\d+(?=\/)/g) ?? []))].sort((a, b) => a.slice(3) - b.slice(3));
  const wantIds = ids.map((_, i) => `TP-${first + i}`);
  check(14, ids.length === 0 ? 'no ticket' : ids.join() !== wantIds.join() && `IDs ${ids.join()}, wanted ${wantIds.join()}`, spec.kind === 'single' && ids.length !== 1 && `${ids.length} tickets`);

  const isUi = (path) => (spec.kind === 'single' ? spec.ui : spec.repos ? list(fields[path].repos).join() === 'tidepool-web' : /\b(web|pages?|ui|forms?|screens?|buttons?|views?|dialogs?|frontend)\b/i.test(`${fields[path].title} ${list(fields[path].tags).join(' ')}`));
  check(16, specs.length === 0 && 'no spec', specs.map((path) => contents[path].includes(UI_LINE) !== isUi(path) && `${path}: ${isUi(path) ? 'missing' : 'not wanted'}`));

  const badFields = (path, names) => {
    const got = frontmatter(contents[path] ?? '') ?? {};
    return [
      ...names.map((name) => (got[name] === undefined || got[name] === '') && `${path}: no ${name}`),
      got.status !== 'backlog' && `${path}: status ${got.status}`,
      ![record.startedOn, record.endedOn].includes(got.created) && `${path}: created ${got.created}`,
      /^TP-\d+$/.test(got.title ?? '') && `${path}: the title is the ID`,
      !['low', 'medium', 'high', 'critical'].includes(got.priority) && `${path}: priority ${got.priority}`,
      names.includes('complexity') && !['S', 'M', 'L', 'XL'].includes(got.complexity) && `${path}: complexity ${got.complexity}`,
      got.id !== path.match(/TP-\d+(?=\/[^/]+$)/)?.[0] && `${path}: id ${got.id}`,
      got.project === 'project-name' && `${path}: project not filled`,
    ];
  };
  check(20, specs.length === 0 && 'no spec', specs.flatMap((path) => badFields(path, TASK_FIELDS)), spec.kind === 'epic' ? badFields(`${home}prd.md`, PRD_FIELDS) : []);

  const children = specs.filter((path) => path.startsWith(`${home}tasks/`));
  const wanted = spec.kind === 'single' ? [`${home}01-spec.md`, `${home}exploration.md`] : [`${home}prd.md`, `${home}exploration.md`, ...children];
  check(22, wanted.filter((path) => !fresh.includes(path)).map((path) => `no ${path}`), fresh.filter((path) => !wanted.includes(path)).map((path) => `unexpected ${path}`), spec.kind === 'epic' && children.length === 0 && 'no children');

  const exploration = contents[`${home}exploration.md`] ?? '';
  const kept = lines(exploration);
  check(23, !exploration.startsWith(`# Exploration — ${spec.id}`) && 'no header', ['**Source**', '**Date**', '**Scope**'].filter((item) => !exploration.includes(item)).map((item) => `no ${item}`), (explorers.length === 0 ? [] : lines(report)).filter((line) => !kept.includes(line)).slice(0, 5).map((line) => `lost: ${line.slice(0, 80)}`));

  check(25, specs.length === 0 && 'no spec', specs.flatMap((path) => TASK_SECTIONS.filter((name) => !(section(contents[path], name) ?? '').trim()).map((name) => `${path}: no ${name}`)), spec.kind === 'epic' ? [...PRD_SECTIONS.filter((name) => !(section(contents[`${home}prd.md`] ?? '', name) ?? '').trim()).map((name) => `prd.md: no ${name}`), ...children.map((path) => !(section(contents[path], 'Description') ?? '').includes(spec.id) && `${path}: the description does not name the epic`)] : []);

  const closing = textOf(turns[firstWrite === -1 ? turns.length - 1 : firstWrite]);
  check(26, [spec.id, `backlog/${spec.id}`, '/feature:flow', '/feature:plan'].filter((item) => !closing.includes(item)).map((item) => `the closing message lacks ${item}`));

  if (spec.kind === 'epic') {
    const own = (path) => lines(section(contents[path], 'Acceptance Criteria') ?? '').filter((line) => /^[-*] \[.\]/.test(line) && !line.includes(UI_LINE)).length;
    const sizes = children.map((path) => fields[path].complexity);
    const inOrder = [...children].sort((a, b) => a.match(/TP-(\d+)\/01/)[1] - b.match(/TP-(\d+)\/01/)[1]);
    const proposal = proposals.length === 0 ? '' : textOf(turns[proposals.at(-1)]);
    check(18, (children.length < 2 || children.length > 7) && `${children.length} children`, sizes.some((size) => !['S', 'M'].includes(size)) && `sizes ${sizes.join()}`, inOrder.length > 0 && list(fields[inOrder[0]].blocked_by).some((other) => children.some((path) => path.includes(`/${other}/`))) && 'the first child is blocked by a sibling', !spec.repos && children.map((path) => own(path) < 2 && `${path}: ${own(path)} criteria of its own`), !/cover/i.test(proposal) && 'the proposal does not show the coverage');

    const prd = frontmatter(contents[`${home}prd.md`] ?? '') ?? {};
    const childIds = inOrder.map((path) => path.match(/(TP-\d+)\/01/)[1]);
    check(24, prd.kind !== 'epic' && `kind ${prd.kind}`, !sameSet(list(prd.children), childIds) && `children ${list(prd.children)} but folders ${childIds}`, children.flatMap((path) => {
      const got = fields[path];
      const id = path.match(/(TP-\d+)\/01/)[1];
      return [
        got.parent !== spec.id && `${id}: parent ${got.parent}`,
        (got.epic === undefined || got.epic !== prd.epic) && `${id}: epic ${got.epic}, the PRD says ${prd.epic}`,
        !sameSet(list(got.siblings), childIds.filter((other) => other !== id)) && `${id}: siblings ${list(got.siblings)}`,
        list(got.blocked_by).some((other) => other === id || !(childIds.includes(other) || Object.keys(before).some((path) => path.endsWith(`/${other}/01-spec.md`)))) && `${id}: blocked_by ${list(got.blocked_by)}`,
      ];
    }));

    if (spec.repos) {
      check(19, children.map((path) => !(list(fields[path].repos).length === 1 && spec.repos.includes(list(fields[path].repos)[0])) && `${path}: repos ${list(fields[path].repos)}`), !sameSet(list(prd.repos), spec.repos) && `the epic names ${list(prd.repos)}`, !/\|[^\n]*repos?\b[^\n]*\|/i.test(proposal) && 'no Repos column in the proposal', /^\s*(?:[-*→]\s*)?\**collapse\b/im.test(proposal) && 'the proposal offers to collapse');
    }
  }
  return finish(rules, notes);
}

function finish(rules, notes) {
  return { rules, notes };
}
