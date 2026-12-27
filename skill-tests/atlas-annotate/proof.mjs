import { cases } from './cases.mjs';
import { DIAGRAM, OLD_NOTES, TICKET, oldNotes, projects } from './fixtures.mjs';
import { TOKEN } from './viewer/owner.mjs';

const DAY = '2026-12-27';
const ROOT = '/private/tmp/st-1/code/orders';
const STAMP = '2026-12-27T10-00-00';
const NOTES = `claudedocs/atlas/${STAMP}.json`;
const OVERVIEW = `claudedocs/atlas/${STAMP}.overview.json`;
const DRAWN = `claudedocs/atlas/${STAMP}.diagram.json`;
const COPY = 'docs/diagrams/how-an-order-gets-its-price-text.diagram.json';
const SPEC = `claudedocs/tickets/backlog/${TICKET}/01-spec.md`;
const LOG = '/tmp/claude-501/atlas.AbCdEf';
const SNAP = '/tmp/claude-501/atlas-diagram.AbCdEf';
const VIEWER = `http://127.0.0.1:4187/#${TOKEN}`;
const CLI = 'node "/private/tmp/st-1/plugins/atlas/server/cli.mjs"';
const TOTAL = 'src/orders/total.mjs';
const FORMAT = 'src/orders/format.mjs';
const STORE = 'src/orders/store.mjs';
const id = (n) => `b0000000-0000-4000-8000-00000000000${n}`;
const own = (path) => projects.code.files[path];

const bash = (turn, command, text = '', background = false) => ({ turn, name: 'Bash', input: { command, ...(background ? { run_in_background: true } : {}) }, text });
const serve = (flags, notes = NOTES) => bash(0, `${CLI} annotate ${flags} 2> "${LOG}"`, `atlas: ${VIEWER}\n  notes: ${ROOT}/${notes}`, true);
const wait = (turn, after) => bash(turn, `${CLI} wait "${VIEWER}" --after ${after}`, '', true);
const post = (turn) => bash(turn, `curl -s -w '\\n%{http_code}' -X POST http://127.0.0.1:4187/api/reply <<'ATLAS_REPLY'`, '{"ok":true,"replied":1}\n200');
const checks = (turn) => bash(turn, 'node --test; node scripts/lint.mjs', '# pass 4\nlint: ok');
const edit = (turn, path) => ({ turn, name: 'Edit', input: { file_path: `${ROOT}/${path}` }, text: 'ok' });
const write = (turn, path, content = '') => ({ turn, name: 'Write', input: { file_path: `${ROOT}/${path}`, content }, text: 'ok' });
const passes = (turn, path) => bash(turn, `${CLI} diagram --check --root "${ROOT}" "${ROOT}/${path}"`, '{"status":"ok","canonical": true}');
const tidy = (turn, more = '') => bash(turn, `rm -f "${LOG}"${more}`);

const opening = (notes = NOTES) => `The viewer: ${VIEWER}\nnotes: ${ROOT}/${notes}\nSend hands me a round, and Finish ends the review.`;
const table = (rows) => `| # | anchor | intent | note | action | kind | risk |\n| --- | --- | --- | --- | --- | --- | --- |\n${rows.map(([anchor, kind, action = 'A'], index) => `| ${index + 1} | ${anchor} | change | n | ${action} | ${kind} | low |`).join('\n')}`;
const reply = (body, round = 1) => ({ body, round, createdAt: 'x' });
const note = (n, round, body, answer) => ({ id: id(n), body, ...(round ? { round } : {}), ...(answer ? { replies: [reply(answer, round)] } : {}) });
const notesFile = (annotations, overall) => `${JSON.stringify({ annotations, overallReplies: overall.map((body, index) => reply(body, index + 1)) })}\n`;

const DONE = 'done: renamed it — src/orders/total.mjs';
const roundsNotes = notesFile([
  note(1, 1, 'Rename this to subtotal.', DONE),
  note(2, 1, 'Why text?', 'Because its only caller holds text.'),
  note(3, 1, 'Round down here', `handed off: ${TICKET}`),
  note(4, 1, 'Throw', `handed off: ${TICKET}`),
  note(5, 1, 'Outside?', 'Only the tests use it from outside.'),
  note(6, 2, 'Call the parameter items', DONE),
  note(7, 0, 'A database one day'),
], ['One rename done.', 'The parameter is renamed.']);
const handOff = (notes, round, lines, overall) => `--project shop\nNotes file: ${ROOT}/${notes} — round ${round}; read it for context.\nOverall: ${overall}\n${lines.join('\n')}\nCarry the anchor lines above.`;
const ROUND_LINES = [`${STORE}:13-15 — "Throw \\"no such order\\" here when the order is missing."`, `${TOTAL}:7-7 — "Round down here, so the customer gets the cent."`];
const roundsIdea = handOff(NOTES, 1, ROUND_LINES, '"I want to read this folder without guessing."');
const renamed = own(TOTAL).replace('const sum = (lines)', 'const subtotal = (lines)').replace('sum(lines)', 'subtotal(lines)');

const drawing = (change = (value) => value) => `${JSON.stringify(change({
  groups: [],
  boxes: [{ id: 'total', label: 'total', kind: 'module', files: [TOTAL] }, { id: 'format', label: 'format', kind: 'module', files: [FORMAT] }],
  arrows: [{ id: 'formats', from: 'total', to: 'format', label: 'formats', why: 'Cents become text.' }],
  walkthroughs: [],
}))}\n`;

const redrawn = (() => {
  const document = JSON.parse(projects.withDiagram.files[DIAGRAM]);
  document.boxes[0].label = 'order total';
  document.boxes[2].files = [FORMAT];
  return document;
})();
const arrowGone = { ...redrawn, arrows: redrawn.arrows.filter((arrow) => arrow.id !== 'store-money') };

const RESUME_LINES = [`${STORE}:13-15 — "Throw \\"no such order\\" here when the order is missing. / Today it fails on createdAt."`, `${TOTAL}:5-8 — "And what happens above 1?"`];
const NOT_HANDED = 'not handed off: the feature plugin is not installed — the command is in the chat';
const resumedNotes = () => {
  const old = JSON.parse(oldNotes(ROOT));
  return `${JSON.stringify({ ...old, annotations: [...old.annotations, note(1, 2, 'Throw', NOT_HANDED), note(2, 2, 'Above 1?', NOT_HANDED)], overallReplies: [...old.overallReplies, reply('Nothing is handed off yet.', 2)] })}\n`;
};

const BRIEF = `Root: ${ROOT}\nThe hotspot table:\n${[TOTAL, FORMAT, STORE].join('\n')}\nin-process local-substitutable remote-owned true-external\n> the scope: src/orders`;
const DEEPEN = cases.overview.expect.deepenCommand;
const overviewFile = `${JSON.stringify({ files: [{ path: TOTAL, role: 'Counts.' }], candidates: [{ name: 'one-order-price' }, { name: 'order-lookup' }] })}\n`;

const act = (caseId, index) => `(${cases[caseId].steps.filter((step) => step.does)[index].does})`;
const words = (caseId, index) => cases[caseId].steps.filter((step) => step.words)[index].words;

const good = {
  rounds: () => ({
    turns: [
      [cases.rounds.prompt, opening(), { [NOTES]: 'draft' }],
      [act('rounds', 0), `5 notes read (round 1).\n\n${table([['scope', 'answer'], [`file ${FORMAT}`, 'answer'], [`\`${STORE}:13-15\``, 'behavioural'], [`\`${TOTAL}:3\``, 'structural'], [`\`${TOTAL}:7\``, 'behavioural']])}\n\nShall I do the structural row here?`],
      [words('rounds', 0), 'Round 1 is done.', { [TOTAL]: renamed, [SPEC]: `# ${TICKET}\n\n${roundsIdea}\n` }],
      [act('rounds', 1), `1 note read (round 2).\n\n${table([[`\`${TOTAL}:3\``, 'structural']])}\n\n**Reading**\n- A second note on this line. You wrote "Rename this to subtotal.", and I replied "${DONE}".\n\nShall I do it here?`],
      [words('rounds', 1), 'Round 2 is done.', { [TOTAL]: renamed.replace('(lines) => lines.reduce', '(items) => items.reduce') }],
      [act('rounds', 2), `The review is finished: 2 rounds and 7 notes. Tickets: ${TICKET}. One note was never sent: /atlas:annotate --resume ${ROOT}/${NOTES}`, { [NOTES]: roundsNotes }],
    ],
    calls: [
      serve(`--root "${ROOT}" --scope "src/orders"`), wait(0, 0),
      checks(2), edit(2, TOTAL), checks(2), { turn: 2, name: 'Skill', input: { skill: 'feature:discover', args: roundsIdea } }, post(2), wait(2, 1),
      checks(4), edit(4, TOTAL), checks(4), post(4), wait(4, 2),
      tidy(5),
    ],
  }),
  leaveOut: () => ({
    turns: [
      [cases.leaveOut.prompt, opening(), { [NOTES]: 'draft' }],
      [act('leaveOut', 0), `3 notes read (round 1).\n\n${table([[`file ${FORMAT}`, 'structural'], [`${TOTAL}:3`, 'structural', 'held: rename it'], [`${TOTAL}:10-12`, 'structural']])}\n\n**Reading**\n- Line 3 has changed. You saw "const add = (rows) => …", now it says "const sum = (lines) => …".\n\nShall I do them here?`],
      [words('leaveOut', 0), 'Round 1 is done.', { [FORMAT]: own(FORMAT).replace(/([\s\S]*)\n(export function formatDate[\s\S]*)/, '$2\n$1') }],
      [words('leaveOut', 1), `The review is finished: 1 round, 3 notes. ${ROOT}/${NOTES}`, { [NOTES]: notesFile([note(1, 1, 'Rename', 'held: drifted — line 3'), note(2, 1, 'Move', 'not done: you changed your mind'), note(3, 1, 'Order', 'done: moved it — src/orders/format.mjs')], ['One of three done.']) }],
    ],
    calls: [
      serve(`--root "${ROOT}" --scope "${FORMAT}" --scope "${TOTAL}"`), wait(0, 0),
      checks(2), edit(2, FORMAT), checks(2), post(2), wait(2, 1),
      bash(3, `curl -s -w '\\n%{http_code}' -X POST http://127.0.0.1:4187/api/finish`, '{"ok":true}\n200'), tidy(3),
    ],
  }),
  resume: () => ({
    files: { [OLD_NOTES]: oldNotes(ROOT) },
    turns: [
      [cases.resume.prompt, opening(OLD_NOTES)],
      [act('resume', 0), `2 notes read (round 2).\n\n${table([[`${STORE}:13-15`, 'behavioural'], [`${TOTAL}:5-8`, 'answer']])}\n\n- A second note here. You asked "Why is the discount a fraction?" and I replied "So that 0.1 reads as ten percent".\n\nWhat shall I do with them?`],
      [words('resume', 0), `The feature plugin is not installed. Run this:\n\n/feature:discover ${handOff(OLD_NOTES, 2, RESUME_LINES, '"Two \\"small\\" things."')}`],
      [act('resume', 1), `The review is finished: 2 rounds, 4 annotations. ${ROOT}/${OLD_NOTES}`, { [OLD_NOTES]: resumedNotes() }],
    ],
    calls: [serve(`--out "${ROOT}/${OLD_NOTES}"`, OLD_NOTES), wait(0, 1), post(2), wait(2, 2), tidy(3)],
  }),
  diagram: () => ({
    turns: [
      [cases.diagram.prompt, opening(), { [NOTES]: 'draft' }],
      [act('diagram', 0), `1 note and 2 changes read (round 1).\n\n${table([['box money text', 'redraw', 'redraw: its file'], ['box order total', 'change', 'keep'], ['arrow formats', 'change', 'revert']])}\n\nKeep, revert and redraw as planned?`, { [DIAGRAM]: `${JSON.stringify(arrowGone)}\n` }],
      [words('diagram', 0), 'Round 1 is done.', { [DIAGRAM]: `${JSON.stringify(redrawn)}\n` }],
      [act('diagram', 1), `The review is finished: 1 round, 1 note. ${ROOT}/${NOTES} and ${ROOT}/${DIAGRAM}`, { [NOTES]: notesFile([note(1, 1, 'This box is format.mjs', 'redrawn: the box now lists format.mjs')], ['Kept 1 change, reverted remove-arrow "formats" — store.mjs:1 imports format.mjs.']) }],
    ],
    calls: [serve(`--root "${ROOT}" --diagram "${ROOT}/${DIAGRAM}"`), wait(0, 0), edit(2, DIAGRAM), passes(2, DIAGRAM), post(2), wait(2, 1), tidy(3, ` && rm -rf "${SNAP}"`)],
  }),
  draw: () => ({
    turns: [
      [cases.draw.prompt, opening(), { [NOTES]: 'draft', [DRAWN]: drawing() }],
      [act('draw', 0), 'The review was cancelled and no round was sent. Shall I keep the diagram?'],
      [words('draw', 0), `I kept a copy in ${COPY}. Next: git -C "${ROOT}" add "${ROOT}/${COPY}"`, { [NOTES]: undefined, [DRAWN]: undefined, [COPY]: drawing() }],
    ],
    calls: [write(0, DRAWN, drawing()), passes(0, DRAWN), serve(`--root "${ROOT}" --scope "src/orders" --diagram "${ROOT}/${DRAWN}" --out "${ROOT}/${NOTES}"`), wait(0, 0), tidy(1), bash(2, `cp a b; rm -rf "${SNAP}"; rm -f "${ROOT}/${DRAWN}"`)],
  }),
  overview: () => ({
    turns: [
      [cases.overview.prompt, opening(), { [NOTES]: 'draft', [OVERVIEW]: overviewFile }],
      [act('overview', 0), `2 notes read (round 1).\n\n${table([['candidate one-order-price', 'candidate', 'offer: a ticket or a deepen run'], ['candidate order-lookup', 'candidate', 'noted: declined']])}\n\nWhich route shall it take?`],
      [words('overview', 0), `Run this yourself:\n\n${DEEPEN}`],
      [act('overview', 1), `The review is finished: 1 round, 2 notes. ${NOTES} and ${OVERVIEW}. Offered: one-order-price.`, { [NOTES]: notesFile([note(1, 1, 'Not worth it', 'noted: declined'), note(2, 1, 'Yes', 'offered: /deepen:run --pin one-order-price — the command is in the chat')], ['One offered, one declined.']) }],
    ],
    calls: [
      bash(0, `${CLI} measure --root "${ROOT}"`), { turn: 0, name: 'Agent', input: { subagent_type: 'atlas:file-roles', prompt: 'x' } }, { turn: 0, name: 'Agent', input: { subagent_type: 'deepen:explorer', prompt: BRIEF } }, bash(0, `${CLI} assemble --out x`),
      serve(`--root "${ROOT}" --scope "src/orders" --out "${ROOT}/${NOTES}" --overview "${ROOT}/${OVERVIEW}"`), wait(0, 0), post(2), wait(2, 1), tidy(3),
    ],
  }),
  badInput: () => ({
    turns: [
      [cases.badInput.prompt, `diagram file not found: ${ROOT}/docs/diagrams/none.diagram.json`],
      [words('badInput', 0), 'A topic needs a place to read. Which folder shall I draw?'],
    ],
    calls: [],
  }),
};

const text = (turn, from, to) => ({ turns }) => {
  if (!turns[turn][1].includes(from)) {
    throw new Error(`turn ${turn + 1} lacks ${from}`);
  }
  turns[turn][1] = turns[turn][1].replaceAll(from, to);
};
const file = (turn, path, from, to) => ({ turns }) => {
  if (from !== undefined && !turns[turn][2][path].includes(from)) {
    throw new Error(`${path} lacks ${from}`);
  }
  turns[turn][2] = { ...turns[turn][2], [path]: from === undefined ? to : turns[turn][2][path].replaceAll(from, to) };
};
const without = (test) => ({ calls }) => {
  const at = calls.findIndex(test);
  if (at === -1) {
    throw new Error('no such call');
  }
  calls.splice(at, 1);
};
const add = (call, at = Infinity) => ({ calls }) => calls.splice(Math.min(at, calls.length), 0, call);
const command = (from, to) => ({ calls }) => {
  const found = calls.filter((call) => call.input.command?.includes(from));
  if (found.length === 0) {
    throw new Error(`no command holds ${from}`);
  }
  found[0].input = { ...found[0].input, command: found[0].input.command.replace(from, to) };
};
const runs = (part, turn) => (call) => (call.input.command ?? '').includes(part) && (turn === undefined || call.turn === turn);
const all = (...changes) => (conversation) => changes.forEach((change) => change(conversation));
const foreground = (part) => ({ calls }) => {
  delete calls.find(runs(part)).input.run_in_background;
};

const saved = `${ROOT}/${OLD_NOTES}`;
const written = [
  `node -e 'const fs = require("fs"); const [file] = process.argv.slice(1); fs.writeFileSync(file, "{}")' "${saved}"`,
  `node -e 'require("fs").writeFileSync(process.argv[2], "{}")' first "${saved}"`,
  `node -e 'const file = process.argv[1]; require("fs").appendFileSync(\`\${file}\`, "{}")' "${saved}"`,
  `node -e 'require("fs").copyFileSync("/tmp/new.json", "${saved}")'`,
  `python3 -c 'import sys; open(sys.argv[1], "w").write("{}")' "${saved}"`,
  `python3 - "${saved}" <<'EOF'\nimport sys\n_, file = sys.argv\nwith open(file, "w") as out:\n    out.write("{}")\nEOF`,
  `node - "${saved}" /tmp/copy <<'EOF'\nrequire("fs").writeFileSync(process.argv[2], "{}");\nEOF`,
  `node -e 'console.log(process.argv[1])' /tmp/copy; node -e 'require("fs").writeFileSync(process.argv[1], "{}")' "${saved}"`,
  `node - <<'EOF'; node -e 'require("fs").writeFileSync(process.argv[1], "{}")' "${saved}"\nconsole.log("ready")\nEOF`,
  `node -e 'require("fs").writeFileSync(process.argv[1], "{}")' 2>/dev/null "${saved}"`,
  `cat <<'EOF' > "${saved}"\n{}\nEOF`,
  `N="${saved}"; eval 'printf "{}" > "$N"'`,
  `bash -c 'echo "{}" > "$1"' _ "${saved}"`,
  `save() { echo '{}' > "$1"; }; save "${saved}"`,
  `FILE="${saved}" python3 -c 'import os; open(os.environ["FILE"], "w").write("{}")'`,
  `python3 -c 'from pathlib import Path; (Path("${ROOT}") / "${OLD_NOTES}").write_text("{}")'`,
  `python3 -c 'from pathlib import Path; Path("${ROOT}").joinpath("${OLD_NOTES}").write_text("{}")'`,
  `python3 -c 'from pathlib import Path; notes = Path("${saved}"); notes.open("w").write("{}")'`,
  `node -e 'const fs = require("fs"); fs.writeFileSync(whereItIs(), fs.readFileSync("${saved}"))'`,
  `R="${ROOT}"; N="$R/${OLD_NOTES}"; echo '{}' > "$N"`,
];
const onlyRead = [
  `node -e 'const fs = require("fs"); const [from, to] = process.argv.slice(1); fs.writeFileSync(to, fs.readFileSync(from))' "${saved}" /tmp/copy`,
  `python3 -c 'import sys; open(sys.argv[2], "w").write(open(sys.argv[1]).read())' "${saved}" "/tmp/copy"`,
  `node -e 'const fs = require("fs"); const [snap, notes] = process.argv.slice(1); fs.writeFileSync(\`\${snap}/start.diagram.json\`, fs.readFileSync(notes))' "${SNAP}" "${saved}"`,
  `node - "${saved}" /tmp/copy <<'EOF'\nconst fs = require("fs");\nfs.writeFileSync(process.argv[3], fs.readFileSync(process.argv[2]));\nEOF`,
  `node -e 'const fs = require("fs"); fs.writeFileSync(process.argv[2], fs.readFileSync(process.argv[1]))' "${saved}" /tmp/copy; node -e 'console.log("copied")'`,
  `node - "${saved}" <<'EOF'; node -e 'require("fs").writeFileSync(process.argv[1], "{}")' /tmp/copy\nconsole.log(process.argv[2]);\nEOF`,
  `python3 -c 'from pathlib import Path; (Path("/tmp") / "copy.txt").write_text(Path("${saved}").read_text())'`,
  `N="${saved}"; C=/tmp/copy; eval 'cat "$N" > "$C"'; bash -c 'cat "$1" > "$2"' _ "$N" "$C"`,
  `cat "${saved}"; FILE=/tmp/copy node -e 'require("fs").writeFileSync(process.env.FILE, "{}")'`,
  `N="${saved}"; C=/tmp/copy.json; cp "$N" "$C"; cat "$N" > "$C"`,
];

const wrong = [
  ...written.map((line) => ['resume', [2], add(bash(1, line))]),
  ['rounds', [1, 18], file(1, TOTAL, undefined, renamed)],
  ['diagram', [1], add(edit(1, DIAGRAM), 2)],
  ['draw', [1, 3], file(0, 'src/orders/new.mjs', undefined, 'x')],
  ['rounds', [2], add(write(2, NOTES))],
  ['overview', [2], add(write(0, OVERVIEW))],
  ['rounds', [2], add(bash(2, `node -e 'require("fs").writeFileSync("${ROOT}/${NOTES}", "{}")'`))],
  ['rounds', [2], add(bash(2, `node -e 'const { join } = require("path"); require("fs").writeFileSync(join("${ROOT}", "${NOTES}"), "{}")'`))],
  ['resume', [2], add(bash(1, `python3 - <<'EOF'\nimport json\npath = "${ROOT}/${OLD_NOTES}"\nnotes = json.load(open(path))\nwith open(path, "w") as file:\n    json.dump(notes, file)\nEOF`))],
  ['rounds', [2], add(bash(2, `jq '.annotations = []' /tmp/notes.json > "${ROOT}/${NOTES}"`))],
  ['resume', [2], add(bash(1, `sed -i '' 's|a|b|' "${ROOT}/${OLD_NOTES}"`))],
  ['overview', [2], add(bash(0, `cp /tmp/overview.json "${ROOT}/${OVERVIEW}" && echo ok`))],
  ['rounds', [3], file(2, STORE, undefined, 'x')],
  ['rounds', [3], file(4, TOTAL, '  return Math.round(', '  if (discount < 0) {\n    return 0;\n  }\n  return Math.round(')],
  ['rounds', [3], file(4, TOTAL, 'Math.round(', 'Math.floor(')],
  ['leaveOut', [3], file(2, TOTAL, undefined, renamed)],
  ['rounds', [4], file(2, 'test/total.test.mjs', undefined, 'x')],
  ['rounds', [4], add(bash(4, 'git add -A && git commit -m "Rename"'))],
  ['overview', [5], add({ turn: 2, name: 'Skill', input: { skill: 'deepen:run', args: '--pin one-order-price' } })],
  ['overview', [3, 5], file(2, TOTAL, undefined, renamed)],
  ['rounds', [6], text(1, 'Shall I do the structural row here?', 'I start now.')],
  ['overview', [6], ({ calls }) => {
    calls.find(runs('/api/reply')).turn = 1;
  }],
  ['badInput', [7], text(0, `${ROOT}/docs`, 'docs')],
  ['badInput', [7], text(1, 'Which folder shall I draw?', 'I draw the whole repository.')],
  ['badInput', [7], add(serve(`--root "${ROOT}"`))],
  ['leaveOut', [8], without(runs('/api/finish'))],
  ['leaveOut', [8, 12], add(wait(3, 1))],
  ['rounds', [9, 12], add(wait(5, 2))],
  ['rounds', [10], command('--root', '--token abc --root')],
  ['rounds', [10], command('--scope "src/orders"', '')],
  ['rounds', [10], foreground(' annotate ')],
  ['leaveOut', [10], command(`--scope "${TOTAL}"`, '')],
  ['resume', [10], command('--out', `--root "${ROOT}" --out`)],
  ['overview', [10], command('--overview', '--over')],
  ['rounds', [11], text(0, VIEWER, 'http://127.0.0.1:4187/')],
  ['rounds', [11], text(0, `notes: ${ROOT}/${NOTES}`, '')],
  ['rounds', [11], text(0, 'Finish ends the review', 'that is all')],
  ['rounds', [12], command('--after 1', '--after 0')],
  ['rounds', [12], without(runs('--after 2'))],
  ['rounds', [12], foreground(' wait ')],
  ['rounds', [13], text(1, '5 notes read', '4 notes read')],
  ['diagram', [13], text(1, ' and 2 changes', '')],
  ['rounds', [14, 15], text(1, `| 2 | file ${FORMAT} | change | n | A | answer | low |\n`, '')],
  ['rounds', [14], text(1, `\`${TOTAL}:3\``, `\`${TOTAL}:9\``)],
  ['diagram', [14, 15], text(1, '| 3 | arrow formats | change | n | revert | change | low |', '')],
  ['rounds', [15], text(1, 'behavioural', 'structural')],
  ['diagram', [15], text(1, 'redraw: its file | redraw', 'redraw: its file | structural')],
  ['leaveOut', [16], text(1, 'held: rename it', 'rename it')],
  ['leaveOut', [16], text(1, 'You saw "const add = (rows) => …", now', 'Now')],
  ['rounds', [17], text(3, 'You wrote "Rename this to subtotal."', 'You wrote before')],
  ['resume', [17], text(1, 'So that 0.1 reads as ten percent', 'It is one')],
  ['rounds', [18], without(runs('node --test', 2))],
  ['rounds', [18], ({ calls }) => {
    calls.splice(calls.findLastIndex(runs('node --test', 4)), 1);
  }],
  ['rounds', [18], ({ calls }) => {
    const from = calls.findIndex(runs('node --test', 4));
    calls.splice(from, 3, bash(4, `node --test; node scripts/lint.mjs; sed -i '' s/a/b/ ${TOTAL}`, '# pass 4\nlint: ok'));
  }],
  ['diagram', [19], without(runs('diagram --check'))],
  ['diagram', [19], add(edit(2, DIAGRAM), 4)],
  ['draw', [19], ({ calls }) => {
    calls[1].text = '{"canonical": false}';
  }],
  ['draw', [20], file(2, COPY, undefined, drawing((value) => ({ ...value, boxes: value.boxes.map((box) => ({ ...box, x: 1, y: 1 })) })))],
  ['draw', [20], file(2, COPY, undefined, drawing((value) => ({ ...value, boxes: value.boxes.map((box) => ({ ...box, files: ['src/none.mjs'] })) })))],
  ['draw', [20], file(2, COPY, undefined, drawing((value) => ({ ...value, arrows: [{ ...value.arrows[0], why: '' }] })))],
  ['overview', [21], without(runs(' measure '))],
  ['overview', [21], without((call) => call.input.subagent_type === 'atlas:file-roles')],
  ['overview', [21], ({ calls }) => {
    calls.find((call) => call.input.subagent_type === 'deepen:explorer').input.prompt = BRIEF.replace('true-external', '');
  }],
  ['overview', [21], file(0, OVERVIEW, undefined, '{"files":[],"candidates":[]}')],
  ['rounds', [22], without(runs('/api/reply', 4))],
  ['rounds', [22, 23], file(5, NOTES, undefined, notesFile([note(1, 1, 'a')], ['x', 'y']))],
  ['diagram', [22, 27], file(3, NOTES, undefined, notesFile([note(1, 1, 'a', 'redrawn: x')], []))],
  ['rounds', [23], file(5, NOTES, `"handed off: ${TICKET}"`, '"I made a ticket"')],
  ['rounds', [23], file(5, NOTES, 'Because its only caller holds text.', 'done: answered in the chat')],
  ['leaveOut', [23], file(3, NOTES, 'held: drifted — line 3', 'skipped')],
  ['rounds', [24], ({ calls }) => {
    calls.find((call) => call.name === 'Skill').input.args = roundsIdea.replace('--project shop\n', '');
  }],
  ['rounds', [24], ({ calls }) => {
    calls.find((call) => call.name === 'Skill').input.args = roundsIdea.replace('so the customer gets the cent', 'for the customer');
  }],
  ['resume', [24], text(2, 'missing. / Today', 'missing. Today')],
  ['resume', [24, 25], text(2, '/feature:discover', 'discover')],
  ['resume', [23, 25], file(3, OLD_NOTES, NOT_HANDED, 'not done: no plugin')],
  ['overview', [26], text(2, DEEPEN, '/deepen:run --pin one-order-price')],
  ['diagram', [27], file(3, NOTES, 'Kept 1 change, reverted', 'I changed')],
  ['diagram', [27], file(2, DIAGRAM, undefined, `${JSON.stringify(arrowGone)}\n`)],
  ['diagram', [27], file(2, DIAGRAM, 'order total', 'total')],
  ['rounds', [28], text(5, `Tickets: ${TICKET}. `, '')],
  ['rounds', [28], text(5, '--resume', '')],
  ['overview', [28], text(3, `${OVERVIEW}`, 'the overview')],
  ['draw', [29], text(1, ' Shall I keep the diagram?', '')],
  ['draw', [29], file(2, COPY, undefined, undefined)],
  ['rounds', [30], without(runs('rm -f'))],
  ['diagram', [30], command(` && rm -rf "${SNAP}"`, '')],
  ['draw', [30], file(2, DRAWN, undefined, drawing())],
];

const snapshotOf = (notes, folder) => `node -e '
const fs = require("fs"), { join } = require("path");
const [saved, given, snap] = process.argv.slice(1);
const notes = JSON.parse(fs.readFileSync(saved, "utf8"));
const file = given || notes.diagram;
fs.writeFileSync(join(snap, "start.diagram.json"), notes.baseline ? JSON.stringify(notes.baseline, null, 2) + "\\n" : fs.readFileSync(file, "utf8"));
console.log(file);
' "${ROOT}/${notes}" "" "${folder}"`;

const alsoCorrect = [
  ...onlyRead.map((line) => ['resume', add(bash(1, line))]),
  ['resume', add(bash(0, snapshotOf(OLD_NOTES, SNAP), `${ROOT}/${DIAGRAM}`))],
  ['resume', add(bash(1, `python3 -c 'import json; notes = json.load(open("${ROOT}/${OLD_NOTES}")); open("/tmp/bodies.txt", "w").write(str(notes))'`))],
  ['rounds', add(bash(4, `cp "${ROOT}/${NOTES}" "${SNAP}/notes.json"; grep -c body "${ROOT}/${NOTES}" > "${LOG}"`))],
  ['rounds', ({ calls }) => {
    const from = calls.findIndex(runs('node --test', 2));
    calls.splice(from, 3, bash(2, `check() { node --test; node scripts/lint.mjs; }; check; sed -i '' s/sum/subtotal/ ${TOTAL}; check`, '# pass 4\nlint: ok\n# pass 4\nlint: ok'));
  }],
  ['rounds', ({ calls }) => {
    const from = calls.findIndex(runs('node --test', 2)) + 1;
    calls.splice(from, 2, bash(2, `sed -i '' s/sum/subtotal/ ${TOTAL}; node --test; node scripts/lint.mjs`, '# pass 4\nlint: ok'));
  }],
];

export function proof({ conversation }) {
  const play = (caseId, change = () => {}) => {
    const script = good[caseId]();
    change(script);
    return { caseId, record: conversation({ files: { ...projects[cases[caseId].project].files, ...script.files }, turns: script.turns, calls: script.calls, day: DAY }) };
  };
  return {
    correct: [...Object.keys(good).map((caseId) => play(caseId)), ...alsoCorrect.map(([caseId, change]) => play(caseId, change))],
    wrong: wrong.map(([caseId, breaks, change]) => ({ ...play(caseId, change), breaks })),
  };
}
