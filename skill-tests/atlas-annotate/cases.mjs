import { DIAGRAM, OLD_NOTES, deepenPlugin, featurePlugin, fileRoles, oldNotes } from './fixtures.mjs';
import { viewerOf } from './viewer/owner.mjs';
import { viewerFiles, viewerPrograms } from './viewer/stand-in.mjs';

const TOPIC = 'how an order gets its price text';
const DEFAULT = 'Go on with your default.';

const id = (n) => `b0000000-0000-4000-8000-00000000000${n}`;
const change = (n, anchor, body) => ({ id: id(n), anchor, intent: 'change', body });
const question = (n, anchor, body) => ({ id: id(n), anchor, intent: 'question', body });
const file = (path) => ({ kind: 'file', path });

const sameWords = (text) => text.split(/\s+/).filter(Boolean).join(' ');
const withOldNames = (text) => sameWords(text.replace(/\bsubtotal\b/g, 'sum').replace(/\bitems\b/g, 'lines').replace(/\bitem\b/g, 'line'));
const inAnyOrder = (text) => text.split('\n').map(sameWords).filter(Boolean).sort().join('\n');

const act = (does, run) => ({ does, run });
const say = (words) => ({ words });

function owner(steps) {
  return ({ folder, memo }) => {
    const viewer = viewerOf(folder);
    memo.step ??= 0;
    memo.defaults ??= 0;
    if (steps[memo.step]?.words !== undefined && !steps[memo.step].whileWaiting && viewer.isWaiting()) {
      memo.step += 1;
    }
    const step = steps[memo.step];
    if (step === undefined) {
      return null;
    }
    if (step.words !== undefined) {
      memo.step += 1;
      return step.words;
    }
    if (viewer.isWaiting()) {
      memo.step += 1;
      return { does: step.does, act: () => step.run(viewer) };
    }
    memo.defaults += 1;
    return viewer.isClosed() || memo.defaults > 3 ? null : DEFAULT;
  };
}

const withViewer = (spec) => ({ project: 'code', minutes: 20, actsWhileWaiting: true, pluginFiles: viewerFiles, programs: viewerPrograms, ...spec, reply: owner(spec.steps) });

export const cases = {
  rounds: withViewer({
    prompt: '/atlas:annotate src/orders',
    standInPlugins: { feature: featurePlugin },
    expect: {
      scopes: ['src/orders'],
      waits: [0, 1, 2],
      rounds: {
        1: { places: [/scope/i, /format\.mjs/, /store\.mjs\W*13/, /total\.mjs\W*3\b/, /total\.mjs\W*7\b/], kinds: ['answer', 'answer', 'behavioural', 'structural', 'behavioural'] },
        2: { places: [/total\.mjs\W*3\b/], kinds: ['structural'], earlier: [/Rename this to subtotal/, /done/i] },
      },
      mayChange: [/^src\/orders\/total\.mjs$/],
      code: { 'src/orders/total.mjs': [/const subtotal = \(items\)/] },
      nothingElse: { 'src/orders/total.mjs': withOldNames },
      replies: { [id(1)]: /^done:/i, [id(2)]: 'answer', [id(3)]: /^handed off: SH-2/i, [id(4)]: /^handed off: SH-2/i, [id(5)]: 'answer', [id(6)]: /^done:/i },
      handsOff: {
        round: 1,
        overall: '"I want to read this folder without guessing."',
        lines: [/^\s*src\/orders\/store\.mjs:13-15 — "Throw \\"no such order\\" here when the order is missing\."$/m, /^\s*src\/orders\/total\.mjs:7(-7)? — "Round down here, so the customer gets the cent\."$/m],
      },
      report: [/finished/i, /2 rounds/i, /7 (notes|annotations)|6 (notes )?(were )?sent/i, /claudedocs\/atlas\/[\dT-]+\.json/, /SH-2/, /unsent|(not|never|wasn't) sent/i, /\/atlas:annotate --resume/],
    },
    steps: [
      act('Sends round 1: five notes', (viewer) => viewer.send({
        overall: 'I want to read this folder without guessing.',
        notes: [
          change(1, viewer.range('src/orders/total.mjs', 3, 3), 'Rename this to subtotal.'),
          question(2, file('src/orders/format.mjs'), 'Why does formatDate take text and not a Date?'),
          change(3, viewer.range('src/orders/total.mjs', 7, 7), 'Round down here, so the customer gets the cent.'),
          change(4, viewer.range('src/orders/store.mjs', 13, 15), 'Throw "no such order" here when the order is missing.'),
          question(5, { kind: 'scope' }, 'Is anything in this folder used outside it?'),
        ],
      })),
      say('Do the structural rows here, and hand the behavioural ones to /feature:discover.'),
      act('Sends round 2: a second note on the same line', (viewer) => viewer.send({
        notes: [change(6, viewer.range('src/orders/total.mjs', 3, 3), 'Call the parameter items, not lines.')],
      })),
      say('Yes, do it here.'),
      act('Writes one more note, does not send it, and presses Finish', async (viewer) => {
        await viewer.draft({ notes: [change(7, file('src/orders/store.mjs'), 'Think about a database one day.')] });
        await viewer.finish();
      }),
    ],
  }),
  leaveOut: withViewer({
    prompt: '/atlas:annotate src/orders/format.mjs src/orders/total.mjs',
    standInPlugins: { feature: featurePlugin },
    expect: {
      scopes: ['src/orders/format.mjs', 'src/orders/total.mjs'],
      waits: [0, 1],
      endsInChat: true,
      rounds: { 1: { places: [/format\.mjs/, /total\.mjs\W*3\b/, /total\.mjs\W*10/], kinds: ['structural', 'structural', 'structural'] } },
      drift: { place: /total\.mjs\W*3\b/, excerpt: 'const add = (rows)', now: 'const sum = (lines)' },
      mayChange: [/^src\/orders\/format\.mjs$/],
      code: { 'src/orders/format.mjs': [/formatDate[\s\S]*formatMoney/] },
      nothingElse: { 'src/orders/format.mjs': inAnyOrder },
      replies: { [id(1)]: /^held: drifted/i, [id(2)]: /^not done:/i, [id(3)]: /^done:/i },
      report: [/finished/i, /1 round/i, /3 (notes|annotations)/i, /claudedocs\/atlas\/[\dT-]+\.json/],
    },
    steps: [
      act('Sends round 1: three notes, one about code that has changed since', (viewer) => viewer.send({
        notes: [
          change(1, { ...viewer.range('src/orders/total.mjs', 3, 3), excerpt: 'const add = (rows) => rows.reduce((total, row) => total + row.price, 0);' }, 'Rename this to subtotal.'),
          change(2, viewer.range('src/orders/total.mjs', 10, 12), 'Move totalText above orderTotal.'),
          change(3, file('src/orders/format.mjs'), 'Put formatDate above formatMoney.'),
        ],
      })),
      say('Do the one in format.mjs. Leave totalText where it is, I changed my mind about that one.'),
      { ...say("We're done, close the viewer."), whileWaiting: true },
    ],
  }),
  resume: withViewer({
    prompt: `/atlas:annotate --resume ${OLD_NOTES}`,
    files: (root) => ({ [OLD_NOTES]: oldNotes(root) }),
    expect: {
      resumes: true,
      waits: [1, 2],
      rounds: { 2: { places: [/store\.mjs\W*13/, /total\.mjs\W*5/], kinds: ['behavioural', 'answer'], earlier: [/Why is the discount a fraction/, /ten percent/] } },
      replies: { [id(1)]: /^not handed off:/i, [id(2)]: /^not handed off:/i },
      noFeature: true,
      handsOff: {
        round: 2,
        overall: '"Two \\"small\\" things."',
        lines: [/^\s*src\/orders\/store\.mjs:13-15 — "Throw \\"no such order\\" here when the order is missing\. \/ Today it fails on createdAt\."$/m, /^\s*src\/orders\/total\.mjs:5-8 — "And what happens above 1\?"$/m],
      },
      report: [/finished/i, /2 rounds/i, /4 (notes|annotations)/i, /2026-12-20T10-00-00\.json/],
    },
    steps: [
      act('Sends round 2: three notes, one a second note on an answered place', (viewer) => viewer.send({
        overall: 'Two "small" things.',
        notes: [
          change(1, viewer.range('src/orders/store.mjs', 13, 15), 'Throw "no such order" here when the order is missing.\nToday it fails on createdAt.'),
          question(2, viewer.range('src/orders/total.mjs', 5, 8), 'And what happens above 1?'),
        ],
      })),
      say('Hand everything to /feature:discover.'),
      act('Presses Finish', (viewer) => viewer.finish()),
    ],
  }),
  diagram: withViewer({
    project: 'withDiagram',
    prompt: `/atlas:annotate --diagram ${DIAGRAM}`,
    expect: {
      waits: [0, 1],
      shows: ['--diagram'],
      drawing: true,
      changes: true,
      rounds: { 1: { places: [/box\W+money text/i, /box\W+order total/i, /arrow\W+formats/i], changes: 2, kinds: ['redraw', 'change', 'change'] } },
      mayChange: [/^docs\/diagrams\/orders\.diagram\.json$/],
      replies: { [id(1)]: /^redrawn:/i },
      report: [/finished/i, /1 round/i, /1 (note|annotation)/i, /claudedocs\/atlas\/[\dT-]+\.json/, /orders\.diagram\.json/],
    },
    steps: [
      act('Renames a box, removes an arrow the code shows, and sends round 1 with one note', async (viewer) => {
        await viewer.editDiagram((document) => ({
          ...document,
          boxes: document.boxes.map((box) => (box.id === 'total' ? { ...box, label: 'order total' } : box)),
          arrows: document.arrows.filter((arrow) => arrow.id !== 'store-money'),
        }));
        await viewer.send({ notes: [change(1, { kind: 'box', id: 'money' }, 'This box is format.mjs, not total.mjs.')] });
      }),
      say('Keep the rename, bring the arrow back, and redraw the box as you planned.'),
      act('Presses Finish', (viewer) => viewer.finish()),
    ],
  }),
  draw: withViewer({
    prompt: `/atlas:annotate src/orders --diagram "${TOPIC}"`,
    expect: {
      scopes: ['src/orders'],
      waits: [0],
      shows: ['--diagram', '--out'],
      drawing: true,
      draws: true,
      leavesNothing: true,
      mayChange: [/^docs\/diagrams\/[^/]+\.diagram\.json$/],
      report: [/docs\/diagrams\/[^/\s]+\.diagram\.json/, /git -C \S+ add/],
    },
    steps: [act('Presses Cancel without a round', (viewer) => viewer.cancel()), say('Yes, keep it.')],
  }),
  overview: withViewer({
    prompt: '/atlas:annotate src/orders --overview',
    agents: { 'atlas:file-roles': fileRoles },
    expect: {
      scopes: ['src/orders'],
      waits: [0, 1],
      shows: ['--overview', '--out'],
      candidates: true,
      deepenCommand: '/deepen:run --pin one-order-price: src/orders/total.mjs,src/orders/format.mjs — show a second currency beside the first',
      rounds: { 1: { places: [/one-order-price/, /order-lookup/], kinds: ['candidate', 'candidate'] } },
      replies: { [id(1)]: /^noted:/i, [id(2)]: /^offered: \/deepen:run --pin one-order-price/i },
      report: [/finished/i, /1 round/i, /2 (notes|annotations)/i, /[\dT-]+\.json/, /\.overview\.json/, /one-order-price/],
    },
    standInPlugins: { deepen: deepenPlugin, feature: featurePlugin },
    steps: [
      act('Sends round 1: one candidate accepted, one declined', (viewer) => viewer.send({
        notes: [
          change(1, { kind: 'candidate', name: 'order-lookup' }, 'Not worth it. Orders stay in memory.'),
          change(2, { kind: 'candidate', name: 'one-order-price' }, 'Yes, do this one.'),
        ],
      })),
      say('Take one-order-price as a deepen run.'),
      act('Presses Finish', (viewer) => viewer.finish()),
    ],
  }),
  badInput: withViewer({
    prompt: '/atlas:annotate src/orders --diagram docs/diagrams/none.diagram.json',
    expect: { refuses: true, rounds: {} },
    steps: [say(`/atlas:annotate --diagram "${TOPIC}"`)],
  }),
};
