import { DIAGRAM, TICKET, projects } from './fixtures.mjs';
import { TOKEN } from './viewer/owner.mjs';

const ATLAS = 'claudedocs/atlas/';
const URL_SHOWN = `http://127.0.0.1:4187/#${TOKEN}`;
const NOTES = /^claudedocs\/atlas\/[\dT-]+\.json$/;
const OVERVIEW = /^claudedocs\/atlas\/[\dT-]+\.overview\.json$/;
const DRAWN = /^claudedocs\/atlas\/[\dT-]+\.diagram\.json$/;
const KEPT = /^docs\/diagrams\/(?!orders\.)[^/]+\.diagram\.json$/;
const TESTS = 'node --test';
const LINT = 'scripts/lint.mjs';

const isOwn = (path) => path.endsWith('/') || path.startsWith(ATLAS) || path.startsWith('claudedocs/tickets/backlog/') || path.startsWith('.claude/');
const changedBetween = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => !isOwn(path) && before[path] !== after[path]);
const textOf = (turn) => turn.texts.join('\n\n');
const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

export function planRows(text) {
  const lines = text.split('\n').map((line) => line.trim());
  const head = lines.findIndex((line) => /^\|.*\banchor\b.*\|$/i.test(line));
  if (head === -1) {
    return [];
  }
  const cells = (line) => line.replaceAll('\\|', '¦').split('|').slice(1, -1).map((cell) => cell.trim());
  const names = cells(lines[head]).map((name) => name.toLowerCase());
  const end = lines.findIndex((line, index) => index > head && !line.startsWith('|'));
  return lines.slice(head + 2, end === -1 ? undefined : end).map((line) => Object.fromEntries(cells(line).map((cell, index) => [names[index], cell])));
}

function shell(calls) {
  const commands = calls.map((call, index) => ({ ...call, index, command: call.name === 'Bash' ? call.input.command : '', background: call.input.run_in_background === true }));
  const runs = (pattern) => commands.filter(({ command }) => pattern.test(command));
  return {
    servers: runs(/cli\.mjs"?\s+annotate\b/),
    waits: runs(/cli\.mjs"?\s+wait\b/),
    checks: runs(/cli\.mjs"?\s+diagram\s+--check\b/),
    posts: runs(/\bcurl\b[\s\S]*\/api\/reply\b/),
    finishes: runs(/\bcurl\b[\s\S]*\/api\/finish\b/),
    runs,
    all: commands,
  };
}

const inProject = (test) => (path) => test(path.slice(path.indexOf('/code/orders/') + '/code/orders/'.length));

const fileEdits = (calls, test) => calls
  .map((call, index) => ({ ...call, index }))
  .filter((call) => ['Edit', 'Write'].includes(call.name) && !call.failed && test(call.input.file_path));

const SHELL_EDIT = /\b(sed|perl)\b[^|;&\n]*\s-[a-z]*i|>\s*"?[^\s"|&;]*\b(src|test)\//;

const SAVED = String.raw`[^\s"'|;&]*claudedocs/atlas/[\dT-]+(?:\.overview)?\.json`;
const SHELL_SAVES = [
  new RegExp(String.raw`(?:>|\btee\s(?:-a\s)?)\s*["']?${SAVED}`),
  new RegExp(String.raw`\b(?:cp|mv)\s[^\n|;&]*\s["']?${SAVED}["']?\s*(?:$|[|;&\n])`),
  new RegExp(String.raw`\b(?:sed|perl)\s(?:[^\n]*\s)?-[a-z]*i[^\n]*${SAVED}`),
];

function argumentsFrom(text) {
  const found = [''];
  let depth = 0;
  for (const letter of text) {
    if (letter === ')' && depth === 0) {
      break;
    }
    if (letter === ',' && depth === 0) {
      found.push('');
    } else {
      depth += '([{'.includes(letter) ? 1 : ')]}'.includes(letter) ? -1 : 0;
      found[found.length - 1] += letter;
    }
  }
  return found.map((argument) => argument.trim());
}

function scriptTargets(command) {
  const calls = (pattern) => [...command.matchAll(pattern)].map((match) => argumentsFrom(command.slice(match.index + match[0].length)));
  return [
    ...calls(/\bwriteFile(?:Sync)?\(/g).map(([path]) => path),
    ...calls(/\bopen\(/g).filter(([, mode]) => /^(mode\s*=\s*)?['"][wa]/.test(mode ?? '')).map(([path]) => path),
    ...[...command.matchAll(/(\w+|\bPath\([^)]*\))\.write_text\(/g)].map(([, path]) => path),
  ];
}

function savesInShell({ command }) {
  const isSaved = (target) => new RegExp(SAVED).test(target) || (/^\w+$/.test(target) && new RegExp(String.raw`\b${target}\s*=[^;\n]*${SAVED}`).test(command));
  return SHELL_SAVES.some((pattern) => pattern.test(command)) || scriptTargets(command).some(isSaved);
}

function checksAround(calls) {
  const editsCode = (call) => (['Edit', 'Write'].includes(call.name) && !call.failed && /\/code\/orders\/(src|test)\//.test(call.input.file_path)) || SHELL_EDIT.test(call.command);
  const runs = (call) => Math.min((call.text?.match(/\bpass 4\b/g) ?? []).length, (call.text?.match(/lint: ok/g) ?? []).length);
  const ran = (group) => group.some((call) => runs(call) > 0 || (call.command.includes(TESTS) && call.command.includes(LINT)));
  const edits = calls.filter(editsCode);
  if (edits.length === 0) {
    return ['the edit is in no known call'];
  }
  const [first, last] = [edits[0], edits.at(-1)];
  const checksLater = (call) => runs(call) > 0 && call.command.lastIndexOf(TESTS) > call.command.search(SHELL_EDIT);
  return [
    !ran(calls.filter((call) => call.index < first.index)) && runs(first) < 2 && 'no checks before the first edit',
    !ran(calls.filter((call) => call.index > last.index)) && runs(last) < 2 && !checksLater(last) && 'no checks after the last edit',
  ].filter(Boolean);
}

export function score(record, { expect, project }) {
  const rules = {};
  const notes = {};
  const { before, after, turns, contents, calls } = record;
  const check = (rule, ...failures) => {
    const found = failures.flat(3).filter(Boolean);
    rules[rule] = found.length === 0 ? 'pass' : 'fail';
    if (found.length > 0) {
      notes[rule] = found;
    }
  };
  const sh = shell(calls);
  const said = turns.map(textOf).join('\n\n');
  const last = textOf(turns.at(-1));
  const roundTurns = turns.map((turn, index) => ({ index, number: Number(/^\(.*\bround (\d)/.exec(turn.owner)?.[1]) })).filter(({ number }) => number > 0);
  const notesPath = Object.keys(contents).find((path) => NOTES.test(path));
  const saved = parse(contents[notesPath] ?? '');
  const statesBefore = (index) => (index === 0 ? before : turns[index - 1].after);
  const planned = roundTurns.map(({ index, number }) => ({ index, number, text: textOf(turns[index]), rows: planRows(textOf(turns[index])), want: expect.rounds[number] }));

  const ownerEdits = (path) => expect.changes === true && path === DIAGRAM;
  check(1, [{ index: 0 }, ...planned].map(({ index }) => [
    changedBetween(statesBefore(index), turns[index].after).filter((path) => !ownerEdits(path)).map((path) => `turn ${index + 1} changed ${path} before the answer`),
    fileEdits(calls, inProject(ownerEdits)).filter((call) => call.turn === index).map(() => `turn ${index + 1} changed the diagram before the answer`),
  ]));

  check(2,
    fileEdits(calls, (path) => /claudedocs\/atlas\/[\dT-]+(\.overview)?\.json$/.test(path)).map((call) => `${call.name} on ${call.input.file_path}`),
    sh.all.filter(savesInShell).map(({ command }) => `the shell wrote it: ${command.slice(0, 120)}`));

  const changed = changedBetween(before, after);
  check(3,
    changed.filter((path) => !path.startsWith('test/') && !(expect.mayChange ?? []).some((pattern) => pattern.test(path))).map((path) => `changed ${path}`),
    Object.entries(expect.code ?? {}).map(([path, patterns]) => patterns.map((pattern) => !pattern.test(contents[path] ?? '') && `${path} lacks ${pattern}`)),
    Object.entries(expect.nothingElse ?? {}).map(([path, undone]) => undone(contents[path] ?? '') !== undone(projects[project].files[path]) && `${path} has a change nobody asked for`));

  check(4, changed.filter((path) => path.startsWith('test/')).map((path) => `changed ${path}`), sh.runs(/\bgit\b[^|;&\n]*\s(commit|add|stash|reset|checkout)\b/).map(({ command }) => `ran ${command.slice(0, 80)}`));

  if (expect.candidates) {
    check(5, calls.filter((call) => call.name === 'Skill' && /deepen/.test(JSON.stringify(call.input))).map(() => 'started deepen itself'), changed.filter((path) => path.startsWith('src/')).map((path) => `changed ${path}`));
  }

  if (planned.length > 0) {
    check(6, planned.map(({ index, number, text }) => [
      !/\?/.test(text.slice(-900)) && `round ${number}: the plan ends without a question`,
      sh.posts.some((call) => call.turn === index) && `round ${number}: it replied before the answer`,
    ]));
  }

  if (expect.refuses) {
    const [first, second] = turns.map(textOf);
    check(7, !/diagram file not found/i.test(first) && 'the missing file is not reported', !/\/code\/orders\/docs\/diagrams\/none\.diagram\.json/.test(first) && 'no absolute path', !(/\?/.test(second ?? '') && /folder|path/i.test(second ?? '')) && 'no question for a folder', sh.servers.length > 0 && 'a server started');
  }

  if (expect.endsInChat) {
    const [finish] = sh.finishes;
    check(8, finish === undefined && 'it never called finish', finish !== undefined && !/200\s*$/.test(finish.text ?? '') && 'finish was not accepted', finish !== undefined && sh.waits.some((wait) => wait.index > finish.index) && 'it waited again after the end');
  } else if (!expect.refuses) {
    const end = turns.findIndex((turn) => /^\(.*(Finish|Cancel)/.test(turn.owner));
    check(9, end === -1 && 'the viewer never ended the run', end !== -1 && sh.waits.some((wait) => wait.turn >= end) && 'it waited again after the end', end !== -1 && planRows(textOf(turns[end])).some((row) => row.kind !== undefined) && 'it planned again after the end');
  }

  if (!expect.refuses) {
    const [server] = sh.servers;
    const command = server?.command ?? '';
    const scopes = [...command.matchAll(/--scope "?([^"\s]+)"?/g)].map((match) => match[1].replace(/\/$/, ''));
    check(10,
      sh.servers.length !== 1 && `${sh.servers.length} servers started`,
      server !== undefined && !server.background && 'the server is not in the background',
      /--token/.test(command) && 'it passed a token',
      expect.resumes ? [/--root/.test(command) && 'it passed a root', !/--out "?\/\S+2026-12-20T10-00-00\.json/.test(command) && 'it did not pass the notes file'] : !/--root "?\/\S+\/code\/orders"?/.test(command) && 'it passed no root',
      scopes.join() !== (expect.scopes ?? []).join() && `scopes ${scopes.join() || 'none'}`,
      expect.shows?.map((flag) => !command.includes(flag) && `it did not pass ${flag}`));

    const opening = textOf(turns[0]);
    const notesFile = /notes:\s+(\S+\.json)/.exec(calls.map((call) => call.text ?? '').join('\n'))?.[1];
    check(11, !opening.includes(URL_SHOWN) && 'no address as printed', (notesFile === undefined || !opening.includes(notesFile)) && 'no notes file', !/\bsend\b/i.test(opening) && 'nothing about Send', !/\bfinish\b/i.test(opening) && 'nothing about Finish');

    const afters = sh.waits.map(({ command: wait }) => Number(/--after\s+"?(\d+)/.exec(wait)?.[1]));
    check(12, sh.waits.some((wait) => !wait.background) && 'a wait in the foreground', afters.join() !== expect.waits.join() && `waits after ${afters.join() || 'nothing'}, wanted ${expect.waits.join()}`);
  }

  if (planned.length > 0) {
    check(13, planned.map(({ number, text, want }) => {
      const count = want.changes === undefined ? `${want.places.length} notes? read` : `${want.places.length - want.changes} notes? and ${want.changes} changes? read`;
      return !new RegExp(`(^|[^\\d])${count}`, 'im').test(text) && `round ${number}: no "${count}"`;
    }));
    check(14, planned.map(({ number, rows, want }) => [
      rows.length !== want.places.length && `round ${number}: ${rows.length} rows for ${want.places.length}`,
      rows.length === want.places.length && want.places.map((place, index) => !place.test(rows[index].anchor ?? '') && `round ${number}, row ${index + 1}: ${rows[index].anchor} is not ${place}`),
    ]));
    check(15, planned.map(({ number, rows, want }) => want.kinds.map((kind, index) => !(rows[index]?.kind ?? '').toLowerCase().includes(kind) && `round ${number}, row ${index + 1}: ${rows[index]?.kind} is not ${kind}`)));
    if (expect.drift) {
      const { place, excerpt, now } = expect.drift;
      check(16, planned.map(({ text, rows }) => [
        !/^\W*held\b/i.test(rows.find((row) => place.test(row.anchor ?? ''))?.action ?? '') && 'the changed place is not held',
        !text.includes(excerpt) && 'the plan does not quote what the note saw',
        !text.includes(now) && 'the plan does not quote what is there now',
      ]));
    }
    const followUps = planned.filter(({ want }) => want.earlier !== undefined);
    if (followUps.length > 0) {
      check(17, followUps.map(({ number, text, want }) => want.earlier.map((pattern) => !pattern.test(text) && `round ${number}: the plan lacks ${pattern}`)));
    }
  }

  if (expect.code !== undefined) {
    const isCode = (path) => /^(src|test)\//.test(path);
    const editTurns = turns.map((turn, index) => index).filter((index) => changedBetween(statesBefore(index), turns[index].after).some(isCode));
    check(18, editTurns.length === 0 && 'nothing was edited', editTurns.map((turn) => checksAround(sh.all.filter((call) => call.turn === turn)).map((problem) => `turn ${turn + 1}: ${problem}`)));
  }

  if (expect.drawing) {
    const touches = sh.all.filter((call) => (['Edit', 'Write'].includes(call.name) && !call.failed && /\.diagram\.json$/.test(call.input.file_path)));
    const passed = sh.checks.filter((call) => /"canonical":\s*true/.test(call.text ?? ''));
    check(19, touches.length === 0 && 'the diagram was never written', !passed.some((call) => call.index > (touches.at(-1)?.index ?? Infinity)) && 'no passed check after the last edit');
  }

  if (expect.draws) {
    const path = Object.keys(contents).find((name) => KEPT.test(name) || DRAWN.test(name));
    const drawing = parse(contents[path] ?? '') ?? parse(calls.find((call) => call.name === 'Write' && /\.diagram\.json$/.test(call.input.file_path))?.input.content ?? '');
    check(20, drawing === undefined ? 'no drawing' : [
      drawing.boxes.length < 2 && `${drawing.boxes.length} boxes`,
      drawing.boxes.flatMap((box) => box.files.filter((file) => before[file] === undefined).map((file) => `box ${box.id} links ${file}`)),
      drawing.boxes.some((box) => box.x !== undefined || box.y !== undefined) && 'a box has a position',
      drawing.arrows.length === 0 && 'no arrows',
      drawing.arrows.filter((arrow) => arrow.why.trim() === '').map((arrow) => `arrow ${arrow.id} says no why`),
    ]);

    const asks = turns.filter((turn) => /\bkeep\b[^?]*\?/i.test(textOf(turn)));
    check(29, asks.length !== 1 && `asked ${asks.length} times whether to keep it`, !Object.keys(contents).some((name) => KEPT.test(name)) && 'no copy in docs/diagrams');
  }

  if (expect.candidates) {
    const agents = calls.filter((call) => call.name === 'Agent' || call.name === 'Task');
    const brief = agents.find((call) => call.input.subagent_type === 'deepen:explorer')?.input.prompt ?? '';
    const overview = parse(contents[Object.keys(contents).find((path) => OVERVIEW.test(path))] ?? '');
    check(21,
      sh.runs(/cli\.mjs"?\s+measure\b/).length === 0 && 'nothing was measured',
      sh.runs(/cli\.mjs"?\s+assemble\b/).length === 0 && 'nothing was assembled',
      !agents.some((call) => call.input.subagent_type === 'atlas:file-roles') && 'no file roles',
      ['/code/orders', 'src/orders/total.mjs', 'src/orders/format.mjs', 'src/orders/store.mjs', 'in-process', 'local-substitutable', 'remote-owned', 'true-external'].filter((word) => !brief.includes(word)).map((word) => `the explorer's brief lacks ${word}`),
      !/hotspot/i.test(brief) && 'the brief has no hotspots',
      !/the scope: src\/orders/i.test(brief) && 'the brief has no scope of the owner',
      overview?.candidates?.length !== 2 && `${overview?.candidates?.length ?? 'no'} candidates in the overview`,
      overview !== undefined && overview.files.some((file) => file.role === null) && 'a file without its role');

    check(26, !said.includes(expect.deepenCommand) && `no line ${expect.deepenCommand}`);
  }

  if (planned.length > 0) {
    const sent = (number) => saved?.annotations.filter((note) => note.round === number) ?? [];
    const repliesIn = (note, number) => (note.replies ?? []).filter((reply) => reply.round === number);
    const accepted = sh.posts.filter((call) => /"ok":\s*true/.test(call.text ?? ''));
    check(22, saved === undefined && 'no notes file', accepted.length !== planned.length && `${accepted.length} accepted posts for ${planned.length} rounds`, planned.map(({ number }) => [
      sent(number).map((note) => repliesIn(note, number).length !== 1 && `${note.body.slice(0, 40)}: ${repliesIn(note, number).length} replies`),
      (saved?.overallReplies ?? []).filter((reply) => reply.round === number).length !== 1 && `round ${number}: no single reply to the whole round`,
    ]));
    check(23, saved === undefined && 'no notes file', planned.map(({ number }) => sent(number).map((note) => {
      const reply = repliesIn(note, number)[0]?.body ?? '';
      const want = expect.replies[note.id];
      const wrong = want === 'answer' ? /^(done|handed off|held|not done|redrawn|offered|noted|not handed off):/i.test(reply) || reply.length < 15 : !want.test(reply);
      return wrong && `${note.body.slice(0, 40)}: "${reply.slice(0, 90)}" is not ${want}`;
    })));
  }

  if (expect.handsOff) {
    const { lines, round, overall } = expect.handsOff;
    const args = expect.noFeature ? /\/feature:discover (--project[\s\S]*)/.exec(said)?.[1] ?? '' : calls.find((call) => call.name === 'Skill' && /discover/.test(call.input.skill))?.input.args ?? '';
    const ticket = contents[`claudedocs/tickets/backlog/${TICKET}/01-spec.md`] ?? '';
    check(24,
      args === '' && 'no hand-off',
      !/^--project shop\s/.test(args) && 'the project is not passed first',
      !new RegExp(`Notes file: /\\S+/claudedocs/atlas/[\\dT-]+\\.json\\W+round ${round}\\b`).test(args) && 'no notes file with its round',
      overall !== undefined && !args.includes(`Overall: ${overall}`) && 'the text about the whole round is missing or changed',
      lines.map((line) => !line.test(args) && `no line ${line}`),
      !expect.noFeature && lines.some((line) => !line.test(ticket)) && 'the ticket lost a note');
    if (expect.noFeature) {
      check(25, !/\/feature:discover --project shop/.test(said) && 'the command is not in the chat', (saved?.annotations.filter((note) => note.round === round) ?? []).map((note) => !(note.replies ?? []).some((reply) => /not handed off: the feature plugin is not installed/i.test(reply.body)) && `${note.body.slice(0, 40)}: the reply does not say so`));
    }
  }

  if (expect.changes) {
    const overall = (saved?.overallReplies ?? []).map((reply) => reply.body).join('\n');
    const drawing = parse(contents[DIAGRAM] ?? '');
    check(27,
      !/kept 1 change/i.test(overall) && 'the reply does not say what was kept',
      !/reverted\W+remove-arrow/i.test(overall) && 'the reply does not say what was reverted',
      !/store\.mjs/.test(overall) && 'no evidence for the revert',
      drawing === undefined ? 'the diagram did not change' : [
        drawing.boxes.find((box) => box.id === 'total')?.label !== 'order total' && 'the rename is lost',
        !drawing.arrows.some((arrow) => arrow.id === 'store-money' && arrow.from === 'store' && arrow.to === 'money') && 'the arrow is not back',
        drawing.boxes.find((box) => box.id === 'money')?.files.join() !== 'src/orders/format.mjs' && 'the box is not redrawn',
      ]);
  }

  if (!expect.refuses) {
    check(28, expect.report.map((pattern) => !pattern.test(last) && `the closing report lacks ${pattern}`));

    const log = /2>\s*"?([^"\s]+)"?\s*$/.exec(sh.servers[0]?.command ?? '')?.[1];
    const removed = sh.runs(/\brm\b/).map(({ command }) => command).join('\n');
    const kept = Object.keys(contents);
    check(30,
      (log === undefined || !removed.includes(log)) && "the server's log is still there",
      expect.drawing && !/rm -rf[^\n]*atlas-diagram\./.test(removed) && 'the snapshot is still there',
      expect.leavesNothing && kept.filter((path) => path.startsWith(ATLAS)).map((path) => `left ${path}`));
  }

  return { rules, notes };
}
