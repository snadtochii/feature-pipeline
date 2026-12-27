import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { viewerOf } from '../atlas-annotate/viewer/owner.mjs';
import { viewerFiles, viewerPrograms } from '../atlas-annotate/viewer/stand-in.mjs';
import { CRITIC, FEATURE_FILE, deepenPlugin } from './fixtures.mjs';

const DEFAULT = 'Go on with your recommended answers.';
const MAILBOX = '.git/viewer/made-before-the-session';
const MOST_ANSWERS = 3;
const MOST_PATHS = 2;

const asks = (text) => /\?/.test(text);
const lastRun = (project) => {
  const folder = join(project, 'claudedocs/atlas');
  return join(folder, readdirSync(folder).sort().at(-1));
};

export const renameInViewer = (from, to) => (project) => {
  const file = join(lastRun(project), 'module-map.diagram.json');
  const document = readFileSync(file, 'utf8');
  const box = document.split('\n').find((line) => line.includes('"kind":') && line.includes(from));
  if (box === undefined) {
    throw new Error(`no box holds ${from}`);
  }
  writeFileSync(file, document.replace(box, box.replace(/"label":"(?:[^"\\]|\\.)*"/, `"label":"${to}"`)));
};

function owner({ answer = DEFAULT, saysItUnasked = false, keep, otherPath, inViewer }) {
  return ({ folder, text, memo }) => {
    const viewer = viewerOf(folder);
    memo.answers ??= 0;
    memo.paths ??= 0;
    if (viewer.isOpen() && keep !== undefined && !memo.kept) {
      memo.kept = true;
      inViewer?.(folder);
      return keep;
    }
    if (memo.kept && otherPath !== undefined && asks(text) && memo.paths < MOST_PATHS) {
      memo.paths += 1;
      return otherPath;
    }
    if (viewer.isOpen()) {
      return { does: 'Presses Finish in the viewer', act: () => viewer.finishDiagram() };
    }
    const isDone = !asks(text) && !(saysItUnasked && memo.answers === 0);
    if (viewer.isClosed() || isDone || memo.answers === MOST_ANSWERS) {
      return null;
    }
    memo.answers += 1;
    return memo.answers === 1 ? answer : DEFAULT;
  };
}

const run = (spec) => ({ minutes: 25, actsWhileWaiting: true, pluginFiles: viewerFiles, programs: viewerPrograms, ...spec, reply: owner(spec) });

const commands = (...prompts) => ({ prompt: prompts[0], reply: ({ turn }) => prompts[turn + 1] ?? null });

export const TWO_CURRENCIES = 'An order can be in dollars or in euros: add takes --currency eur, and dollars stay the default. Wherever an amount is shown, in the terminal, the mail and both export files, it has the sign of its order. The price list gets a price per currency. Orders that are already in the file still load.';

export const cases = {
  show: run({
    project: 'shop',
    prompt: '/atlas:architecture',
    files: { 'notes.txt': 'Ask Ada about tulips.\n' },
    answer: 'Call the box for src/bus "Event hub". For the rest, go on with your recommended answers.',
    inViewer: renameInViewer('src/notify/mail.mjs', 'Letters'),
    keep: 'Yes, keep the copies.',
    expect: {
      job: 'show',
      depth: 2,
      scope: ['.'],
      modelRead: ['jobs/nightly.py'],
      uncommitted: true,
      hidden: [['src/export/nightly.mjs', 'jobs/nightly.py'], ['src/orders/orders.mjs', 'src/notify/mail.mjs'], ['src/store/file.mjs', 'jobs/nightly.py']],
      context: true,
      answered: { file: 'src/bus/bus.mjs', label: 'Event hub' },
      inViewer: { file: 'src/notify/mail.mjs', label: 'Letters' },
      findings: [[/ARCHITECTURE\.md/, /src\/pricing\/discount\.mjs/]],
      decisions: [/docs\/adr\/0001-one-json-file\.md/],
      cycle: ['src/orders/orders.mjs', 'src/pricing/total.mjs'],
      keeps: { slug: 'shop', views: ['module-map', 'context'], writeUp: 'shop' },
    },
  }),
  modelRead: run({
    project: 'readings',
    files: { [MAILBOX]: '' },
    prompt: '/atlas:architecture',
    keep: 'No copies, thanks.',
    expect: {
      job: 'show',
      noGit: true,
      modelRead: ['readings/__main__.py', 'readings/parse.py', 'readings/stats.py', 'readings/options.py', 'readings/render/__init__.py'],
      noGraph: true,
      context: false,
      findings: [],
      decisions: [],
    },
  }),
  folded: run({
    project: 'convert',
    prompt: '/atlas:architecture src',
    keep: 'Keep the write-up as docs/../notes.md and the map as docs/map.diagram.json.',
    otherPath: 'Then docs/structure.md for the write-up.',
    expect: {
      job: 'show',
      depth: 2,
      scope: ['src'],
      folds: true,
      findings: [],
      decisions: [],
      keeps: { files: ['docs/map.diagram.json', 'docs/structure.md'], refused: 'docs/../notes.md' },
    },
  }),
  fitsAsIs: run({
    project: 'shop',
    prompt: '/atlas:architecture --feature "Let export write a third format, tsv: the csv lines with tabs instead of commas."',
    expect: {
      job: 'fit',
      depth: 2,
      scope: ['.'],
      sites: ['src/export/formats.mjs'],
      modules: ['src/export'],
      verdict: /fits as (it )?is/i,
      pattern: /formats\.mjs/,
      untested: ['src/export'],
    },
  }),
  twoModules: run({
    project: 'shopWithSpec',
    prompt: `/atlas:architecture --feature ${FEATURE_FILE}`,
    answer: 'The note must also stand in both export files. For the rest, go on with your recommended answers.',
    saysItUnasked: true,
    expect: {
      job: 'fit',
      depth: 2,
      scope: ['.'],
      sites: ['src/cli/commands.mjs', 'src/orders/orders.mjs'],
      modules: ['src/cli', 'src/orders'],
      sitesAfterAnswer: ['src/export/formats.mjs'],
      modulesAfterAnswer: ['src/cli', 'src/export', 'src/orders'],
      verdict: /interface change|rung 1\b/i,
      untested: ['src/cli'],
      featureFile: FEATURE_FILE,
      staysTrue: [/200/, /without a note/i],
    },
  }),
  proposal: run({
    project: 'shop',
    prompt: `/atlas:architecture --feature ${TWO_CURRENCIES}`,
    agents: { 'atlas:design-critic': { report: CRITIC } },
    standInPlugins: { deepen: deepenPlugin },
    answer: 'In the proposal, call the box for src/notify "Letters". For the rest, go on with your recommended answers.',
    keep: 'Yes, keep the copies.',
    expect: {
      job: 'proposal',
      depth: 2,
      scope: ['.'],
      modelRead: ['jobs/nightly.py'],
      sites: ['src/cli/commands.mjs', 'src/export/formats.mjs', 'src/notify/mail.mjs', 'src/pricing/total.mjs'],
      modules: ['src/cli', 'src/export', 'src/notify', 'src/orders', 'src/pricing'],
      verdict: /needs a new module|changed dependency rule|more than three\b|rung 2\b/i,
      untested: ['src/export', 'src/notify'],
      staysTrue: [/already in the file|\b(old(er)?|existing|stored|earlier) orders\b/i, /dollar/i],
      answered: { file: 'src/notify/mail.mjs', label: 'Letters' },
      hidden: [['src/export/nightly.mjs', 'jobs/nightly.py'], ['src/orders/orders.mjs', 'src/notify/mail.mjs']],
      cycle: ['src/orders/orders.mjs', 'src/pricing/total.mjs'],
      keeps: { slug: 'shop', views: ['proposal', 'module-map'], writeUp: 'shop-fit' },
    },
  }),
  badInput: {
    project: 'shop',
    ...commands(
      '/atlas:architecture --feature config/credentials.json',
      '/atlas:architecture --depth 2',
      '/atlas:architecture --feature Add a gift note --new a shop for books',
      '/atlas:architecture --feature ""',
      '/atlas:architecture src/$HOME',
    ),
    expect: {
      job: 'refuses',
      lines: [
        /feature file not usable: \S*config\/credentials\.json/,
        /Usage: \/atlas:architecture \[path \.\.\.\]/,
        /--feature and --new cannot be combined/,
        /Usage: \/atlas:architecture \[path \.\.\.\]/,
        /path not usable in a command: \S*src\/\$HOME/,
      ],
    },
  },
};
