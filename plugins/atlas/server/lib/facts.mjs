// `facts` (CONTRACT §19): the facts table of a module map. Lines and churn are summed from a
// measurement document over each box's files, so a box the graph did not draw is measured too;
// fan-in, fan-out and cycles are counted over the drawn arrows of every basis.

import { cyclesOf } from './graph.mjs';

const cell = (value) => String(value).replace(/\|/g, '\\|');

/**
 * The facts table of `document`, a checked diagram, over `files`, a measurement document's
 * `files`. Returns `{ text, notMeasured }`: the table as Markdown, and the files a box lists that
 * the measurement does not.
 */
export function factsTable(document, files) {
  const byPath = new Map(files.map((file) => [file.path, file]));
  const ids = document.boxes.map((box) => box.id);
  const arrows = document.arrows.filter((arrow) => arrow.from !== arrow.to);
  const labelOf = new Map(document.boxes.map((box) => [box.id, box.label]));
  const cycleOf = new Map();
  for (const members of cyclesOf(ids, arrows)) {
    const labels = members.map((id) => labelOf.get(id)).join(', ');
    for (const id of members) {
      cycleOf.set(id, labels);
    }
  }
  const rows = document.boxes.map((box) => {
    const measured = box.files.map((path) => byPath.get(path)).filter(Boolean);
    const lines = measured.reduce((sum, file) => sum + (typeof file.lines === 'number' ? file.lines : 0), 0);
    const churn = measured.some((file) => typeof file.churn === 'number')
      ? measured.reduce((sum, file) => sum + (typeof file.churn === 'number' ? file.churn : 0), 0)
      : '-';
    const fanIn = new Set(arrows.filter((arrow) => arrow.to === box.id).map((arrow) => arrow.from)).size;
    const fanOut = new Set(arrows.filter((arrow) => arrow.from === box.id).map((arrow) => arrow.to)).size;
    return `| ${cell(box.label)} | ${box.files.length} | ${lines} | ${churn} | ${fanIn} | ${fanOut} | ${cell(cycleOf.get(box.id) ?? '-')} |`;
  });
  const text = [
    'Numbers are pointers, not verdicts.',
    '',
    '| Module | Files | Lines | Churn | Fan-in | Fan-out | Cycle |',
    '|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
  return { text, notMeasured: document.boxes.flatMap((box) => box.files.filter((path) => !byPath.has(path))) };
}
