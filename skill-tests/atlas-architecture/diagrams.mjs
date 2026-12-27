import { countLines } from '../../plugins/atlas/server/lib/measure.mjs';
import { foldGraph } from '../../plugins/atlas/server/lib/fold.mjs';
import { cyclesOf } from '../../plugins/atlas/server/lib/graph.mjs';
import { compileComparison, compileMermaid } from '../../plugins/atlas/server/lib/mermaid.mjs';
import { checkDiagram, serializeDiagram } from '../../plugins/atlas/ui/diagram.js';
import { compareDiagrams, modeDocument } from '../../plugins/atlas/ui/diagram-compare.js';

export const MERMAID_HEADING = '## Diagrams in Mermaid';

export function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const cleaned = (box) => box.files ?? [];
export const boxWith = (document, file) => document?.boxes.find((box) => cleaned(box).includes(file));

export function joinedBeyondImports({ boxes, arrows }, one, other) {
  const between = (a, b) => arrows.filter(({ from, to }) => (from === a && to === b) || (from === b && to === a));
  const beyond = (list) => list.some(({ basis }) => basis !== 'derived');
  return beyond(between(one, other)) || boxes.some(({ id }) => {
    const [near, far] = [between(one, id), between(id, other)];
    return near.length > 0 && far.length > 0 && (beyond(near) || beyond(far));
  });
}

export function problemsOf(name, text, textAt) {
  const document = parse(text ?? '');
  if (document === undefined) {
    return [`${name} is missing or not JSON`];
  }
  let checked;
  try {
    checked = checkDiagram(document);
  } catch (error) {
    return [`${name}: ${error.message}`];
  }
  const missing = checked.boxes.flatMap((box) => cleaned(box).filter((file) => textAt(file) === undefined).map((file) => `${name}: box ${box.id} links ${file}`));
  const sites = checked.arrows.flatMap((arrow) => (arrow.evidence ?? []).map((site) => ({ ...site, id: arrow.id })));
  const wrong = sites.filter(({ file, line }) => textAt(file) === undefined || line > countLines(textAt(file))).map(({ id, file, line }) => `${name}: arrow ${id} cites ${file}:${line}`);
  return [serializeDiagram(checked) !== text && `${name} is not in canonical form`, ...missing, ...wrong].filter(Boolean);
}

const facts = ({ from, to, evidence, count }) => JSON.stringify([from, to, (evidence ?? []).map(({ file, line }) => `${file}:${line}`), count]);

export function derivedProblems(name, document, graph, fold) {
  const derived = (document?.arrows ?? []).filter((arrow) => arrow.basis === 'derived');
  if (graph?.collapsed === undefined) {
    return derived.map((arrow) => `${name}: ${arrow.id} is derived, and there is no graph`);
  }
  const folded = foldGraph(graph, fold ?? {});
  if (folded.problems !== undefined) {
    return [`the fold file does not fit the graph: ${folded.problems[0]}`];
  }
  const wanted = new Set(folded.document.arrows.map(facts));
  const found = new Set(derived.map(facts));
  return [
    ...derived.filter((arrow) => !wanted.has(facts(arrow))).map((arrow) => `${name}: ${arrow.id} is not what the graph gives`),
    ...folded.document.arrows.filter((arrow) => !found.has(facts(arrow))).map((arrow) => `${name}: ${arrow.id} is lost`),
  ];
}

export function cycleProblems(name, document) {
  const derived = document.arrows.filter((arrow) => arrow.basis === 'derived');
  const labelOf = new Map(document.boxes.map((box) => [box.id, box.label.toLowerCase()]));
  return cyclesOf(document.boxes.map((box) => box.id), derived).flatMap((members) => derived
    .filter((arrow) => members.includes(arrow.from) && members.includes(arrow.to) && !members.every((id) => arrow.why.toLowerCase().includes(labelOf.get(id))))
    .map((arrow) => `${name}: ${arrow.id} does not name its cycle`));
}

const mermaidSection = (parts) => `${MERMAID_HEADING}\n\n${parts.map(([title, text]) => `### ${title}\n\n${text.trimEnd()}`).join('\n\n')}\n`;

export const viewsInMermaid = ({ context, map }) => mermaidSection([
  ...(context === undefined ? [] : [['Context', compileMermaid(checkDiagram(context))]]),
  ['Module map and scenarios', compileMermaid(checkDiagram(map))],
]);

export function changesBetween(map, proposal) {
  const comparison = compareDiagrams(checkDiagram(map), checkDiagram(proposal));
  return { ops: comparison.ops, mermaid: mermaidSection([['Comparison', compileComparison(comparison, modeDocument(comparison, 'changes'))]]) };
}

export const mermaidIn = (text) => {
  const start = text.indexOf(`\n${MERMAID_HEADING}\n`);
  return start === -1 ? '' : text.slice(start + 1);
};
