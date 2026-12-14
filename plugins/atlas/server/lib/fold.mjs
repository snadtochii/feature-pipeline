// `fold` (CONTRACT §19): the module map built from a graph file and the model's fold file. The
// fold file names the boxes, the graph modules each stands for and the text of the arrows; this
// module checks it against the graph, gives each box its files by the graph's own test-file and
// module rules, derives one arrow per box pair the graph joins with the merged evidence and the
// summed count, finds the cycles among the boxes, and writes the map in canonical form.

import { DiagramViolation, MAX_EVIDENCE, checkDiagram, serializeDiagram } from '../../ui/diagram.js';
import { MAX_DIAGRAM_BYTES } from './diagram.mjs';
import { cyclesOf, isTestPath, moduleOf } from './graph.mjs';
import { isObject } from './inputs.mjs';

export const MAX_BOXES = 20;

const quote = JSON.stringify;
const bySite = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line);

function entries(fold, key, problems) {
  const value = fold[key];
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    problems.push(`${key} is not an array`);
    return [];
  }
  return value.filter((entry, i) => {
    if (!isObject(entry)) {
      problems.push(`${key}[${i}] is not an object`);
      return false;
    }
    return true;
  });
}

function placeBoxes(graph, boxes, problems) {
  const moduleIds = new Set(graph.collapsed.modules.map((module) => module.id));
  const boxOf = new Map();
  const boxIds = new Set();
  for (const box of boxes) {
    if (boxIds.has(box.id)) {
      problems.push(`box ${quote(box.id)} appears twice`);
    }
    boxIds.add(box.id);
    for (const id of Array.isArray(box.modules) ? box.modules : []) {
      if (!moduleIds.has(id)) {
        problems.push(`box ${quote(box.id)}: the graph has no module ${quote(id)}`);
      } else if (boxOf.has(id)) {
        problems.push(`module ${quote(id)} is in boxes ${quote(boxOf.get(id))} and ${quote(box.id)}`);
      } else {
        boxOf.set(id, box.id);
      }
    }
  }
  for (const module of graph.collapsed.modules) {
    if (!boxOf.has(module.id)) {
      problems.push(`module ${quote(module.id)} is in no box`);
    }
  }
  if (boxes.length > MAX_BOXES) {
    problems.push(`${boxes.length} boxes: a module map has twenty at most, fold further`);
  }
  return { boxOf, boxIds };
}

function boxFiles(graph, boxes, boxOf, problems) {
  const graphPaths = new Set(graph.files.map((file) => file.path));
  const ownFile = new Map();
  for (const box of boxes) {
    for (const file of Array.isArray(box.files) ? box.files : []) {
      if (typeof file !== 'string') {
        problems.push(`box ${quote(box.id)}: a file must be a root-relative path`);
      } else if (graphPaths.has(file)) {
        problems.push(`box ${quote(box.id)}: the graph holds ${quote(file)}, so its module stands for it`);
      } else if (ownFile.has(file)) {
        problems.push(`file ${quote(file)} is in boxes ${quote(ownFile.get(file))} and ${quote(box.id)}`);
      } else {
        ownFile.set(file, box.id);
      }
    }
  }
  const filesOf = new Map(boxes.map((box) => [box.id, []]));
  for (const file of graph.files) {
    const box = isTestPath(file.path) ? undefined : boxOf.get(moduleOf(file.path, graph.collapsed.depth));
    if (box !== undefined) {
      filesOf.get(box).push(file.path);
    }
  }
  for (const [file, box] of ownFile) {
    filesOf.get(box)?.push(file);
  }
  return filesOf;
}

function derivedArrows(graph, boxes, boxOf, boxIds, texts, problems) {
  const pairs = new Map();
  for (const edge of graph.collapsed.edges) {
    const from = boxOf.get(edge.from);
    const to = boxOf.get(edge.to);
    if (from === undefined || to === undefined || from === to) {
      continue;
    }
    const key = quote([from, to]);
    const pair = pairs.get(key) ?? { from, to, count: 0, sites: new Map() };
    pair.count += edge.count;
    for (const site of edge.evidence) {
      pair.sites.set(quote([site.file, site.line]), { file: site.file, line: site.line });
    }
    pairs.set(key, pair);
  }
  const text = new Map();
  for (const entry of texts) {
    const key = quote([entry.from, entry.to]);
    const named = `arrow ${quote(entry.from)} to ${quote(entry.to)}`;
    if (!boxIds.has(entry.from) || !boxIds.has(entry.to)) {
      problems.push(`${named}: no such box`);
    } else if (!pairs.has(key)) {
      problems.push(`${named}: the graph has no import between these boxes`);
    } else if (text.has(key)) {
      problems.push(`${named}: given twice`);
    } else {
      text.set(key, entry);
    }
  }
  const order = new Map(boxes.map((box, i) => [box.id, i]));
  const arrows = [...pairs.entries()]
    .sort(([, a], [, b]) => order.get(a.from) - order.get(b.from) || order.get(a.to) - order.get(b.to))
    .map(([key, pair]) => {
      const given = text.get(key);
      return {
        id: `${pair.from}-to-${pair.to}`,
        from: pair.from,
        to: pair.to,
        label: given ? String(given.label ?? '') : 'imports',
        why: given ? String(given.why ?? '') : '',
        basis: 'derived',
        evidence: [...pair.sites.values()].sort(bySite).slice(0, MAX_EVIDENCE),
        count: pair.count,
        named: given !== undefined,
      };
    });
  const arrowIds = new Set();
  for (const arrow of arrows) {
    if (arrowIds.has(arrow.id)) {
      problems.push(`arrow id ${quote(arrow.id)} is made twice: rename a box`);
    }
    arrowIds.add(arrow.id);
  }
  return arrows;
}

function cycleReport(boxes, arrows) {
  const labelOf = new Map(boxes.map((box) => [box.id, String(box.label ?? box.id)]));
  return cyclesOf(boxes.map((box) => box.id), arrows).map((members) => {
    const labels = members.map((id) => labelOf.get(id));
    const inside = new Set(members);
    const unnamed = arrows
      .filter((arrow) => inside.has(arrow.from) && inside.has(arrow.to) && !labels.every((label) => arrow.why.toLowerCase().includes(label.toLowerCase())))
      .map((arrow) => `${arrow.from} -> ${arrow.to}`);
    return { boxes: labels, unnamed };
  });
}

/**
 * Fold `graph`, a graph file read by `readGraphFile`, by `fold`, the fold file's parsed JSON.
 * Returns `{ problems }`, each a line naming one problem, or the map: `{ document, text,
 * arrowsLine, needsText, cycles }`.
 */
export function foldGraph(graph, fold) {
  if (!isObject(fold)) {
    return { problems: ['the fold file is not a JSON object'] };
  }
  const problems = [];
  const groups = entries(fold, 'groups', problems);
  const boxes = entries(fold, 'boxes', problems);
  const texts = entries(fold, 'arrows', problems);
  const { boxOf, boxIds } = placeBoxes(graph, boxes, problems);
  const filesOf = boxFiles(graph, boxes, boxOf, problems);
  const arrows = derivedArrows(graph, boxes, boxOf, boxIds, texts, problems);
  if (problems.length > 0) {
    return { problems };
  }
  let document;
  try {
    document = checkDiagram({
      groups: groups.map((group) => ({ id: group.id, label: group.label })),
      boxes: boxes.map((box) => ({ id: box.id, label: box.label, kind: box.kind, files: filesOf.get(box.id), ...(box.group === undefined ? {} : { group: box.group }) })),
      arrows: arrows.map(({ named, ...arrow }) => arrow),
      walkthroughs: [],
    });
  } catch (err) {
    if (err instanceof DiagramViolation) {
      return { problems: [`the module map it builds: ${err.message}`] };
    }
    throw err;
  }
  const text = serializeDiagram(document);
  const bytes = Buffer.byteLength(text);
  if (bytes > MAX_DIAGRAM_BYTES) {
    const files = document.boxes.reduce((sum, box) => sum + box.files.length, 0);
    return { problems: [`too large: the map would be ${(bytes / 1048576).toFixed(1)} MB, above the 2 MB diagram limit; its boxes list ${files} files`] };
  }
  return {
    document,
    text,
    arrowsLine: text.split('\n').findIndex((line) => line.startsWith('  "arrows":')) + 1,
    needsText: arrows.filter((arrow) => !arrow.named).map((arrow) => ({ from: arrow.from, to: arrow.to, count: arrow.count })),
    cycles: cycleReport(boxes, arrows),
  };
}
