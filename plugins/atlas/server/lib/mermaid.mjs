// The Mermaid projection of a diagram document (CONTRACT.md §17): one fenced `flowchart` of the
// boxes, groups and arrows, then for each walkthrough a `Scenario:` line and one fenced
// `sequenceDiagram`, as one Markdown fragment. It takes a document `checkDiagram` accepted, reads
// nothing and imports nothing, and the same document always compiles to the same text.

const FENCE = '```';
const LINE_BREAK = '<br/>';
const BLANK = '#160;';
const SCENARIO_PARTICIPANT = 'w';

const NODE_SHAPES = {
  module: ['[', ']'],
  process: ['(', ')'],
  agent: ['{{', '}}'],
  actor: ['((', '))'],
  store: ['[(', ')]'],
  concept: ['([', '])'],
  queue: ['[[', ']]'],
  external: ['>', ']'],
};

const ENTITIES = new Map([
  ['#', '#35;'],
  ['"', '#quot;'],
  [';', '#59;'],
  ['%', '#37;'],
  ['&', '#amp;'],
  ['<', '#lt;'],
  ['>', '#gt;'],
  ['`', '#96;'],
  ['|', '#124;'],
  ['[', '#91;'],
  [']', '#93;'],
  ['{', '#123;'],
  ['}', '#125;'],
  ['(', '#40;'],
  [')', '#41;'],
  [':', '#58;'],
]);

const MARKDOWN_ENTITIES = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
]);
const MARKDOWN_PUNCTUATION = new Set(['\\', '`', '*', '_', '[', ']', '#', '|', '~']);

function isControl(char) {
  const code = char.codePointAt(0);
  return code <= 0x1f || code === 0x7f;
}

function mapCharacters(text, lineBreak, mapOther) {
  let out = '';
  let afterReturn = false;
  for (const char of text) {
    const crlfTail = afterReturn && char === '\n';
    afterReturn = char === '\r';
    if (crlfTail) {
      continue;
    }
    out += char === '\n' || char === '\r' ? lineBreak : mapOther(char);
  }
  return out;
}

function escapeText(text) {
  return mapCharacters(text, LINE_BREAK, (char) => ENTITIES.get(char) ?? (isControl(char) ? ' ' : char));
}

function escapeSequence(text) {
  const escaped = escapeText(text).replace(/\bend\b/gi, (word) => `#${word.codePointAt(0)};${word.slice(1)}`);
  return escaped.trim() === '' ? BLANK : escaped;
}

function markdownCharacter(char) {
  if (isControl(char)) {
    return ' ';
  }
  if (MARKDOWN_ENTITIES.has(char)) {
    return MARKDOWN_ENTITIES.get(char);
  }
  return MARKDOWN_PUNCTUATION.has(char) ? `\\${char}` : char;
}

function scenarioLine(name) {
  return `Scenario: ${mapCharacters(name, ' ', markdownCharacter)}`;
}

function indexDocument(document) {
  return {
    groupIds: new Map(document.groups.map((group, i) => [group.id, `g${i + 1}`])),
    boxIds: new Map(document.boxes.map((box, i) => [box.id, `b${i + 1}`])),
    boxes: new Map(document.boxes.map((box) => [box.id, box])),
    arrows: new Map(document.arrows.map((arrow) => [arrow.id, arrow])),
  };
}

function nodeLine(box, index, indent) {
  const [open, close] = NODE_SHAPES[box.kind];
  return `${indent}${index.boxIds.get(box.id)}${open}"${escapeText(box.label)}"${close}`;
}

function edgeLine(arrow, index) {
  const link = arrow.basis === 'inferred' ? '-.->' : '-->';
  const label = arrow.label === '' ? '' : `|"${escapeText(arrow.label)}"|`;
  return `  ${index.boxIds.get(arrow.from)} ${link}${label} ${index.boxIds.get(arrow.to)}`;
}

function flowchart(document, index) {
  const lines = ['flowchart TB'];
  for (const box of document.boxes) {
    if (box.group === undefined) {
      lines.push(nodeLine(box, index, '  '));
    }
  }
  for (const group of document.groups) {
    const members = document.boxes.filter((box) => box.group === group.id);
    if (members.length === 0) {
      continue;
    }
    lines.push(`  subgraph ${index.groupIds.get(group.id)}["${escapeText(group.label)}"]`);
    lines.push(...members.map((box) => nodeLine(box, index, '    ')));
    lines.push('  end');
  }
  lines.push(...document.arrows.map((arrow) => edgeLine(arrow, index)));
  return lines;
}

function participantsOf(walkthrough, index) {
  const participants = [];
  for (const step of walkthrough.steps) {
    for (const id of step.arrows) {
      const arrow = index.arrows.get(id);
      for (const box of [arrow.from, arrow.to]) {
        if (!participants.includes(box)) {
          participants.push(box);
        }
      }
    }
  }
  return participants;
}

function participantLine(id, index) {
  const box = index.boxes.get(id);
  const keyword = box.kind === 'actor' ? 'actor' : 'participant';
  return `  ${keyword} ${index.boxIds.get(id)} as ${escapeSequence(box.label)}`;
}

function messageLine(arrow, index) {
  const link = arrow.basis === 'inferred' ? '-->>' : '->>';
  return `  ${index.boxIds.get(arrow.from)}${link}${index.boxIds.get(arrow.to)}: ${escapeSequence(arrow.label)}`;
}

function noteSpan(step, participants, index) {
  const touched = new Set(step.arrows.flatMap((id) => [index.arrows.get(id).from, index.arrows.get(id).to]));
  const positions = participants.flatMap((id, i) => (touched.size === 0 || touched.has(id) ? [i] : []));
  const first = index.boxIds.get(participants[positions[0]]);
  const last = index.boxIds.get(participants[positions.at(-1)]);
  return first === last ? first : `${first},${last}`;
}

function sequence(walkthrough, index) {
  const participants = participantsOf(walkthrough, index);
  if (participants.length === 0) {
    return [
      'sequenceDiagram',
      `  participant ${SCENARIO_PARTICIPANT} as ${escapeSequence(walkthrough.name)}`,
      ...walkthrough.steps.map((step) => `  Note over ${SCENARIO_PARTICIPANT}: ${escapeSequence(step.text)}`),
    ];
  }
  const lines = ['sequenceDiagram', ...participants.map((id) => participantLine(id, index))];
  for (const step of walkthrough.steps) {
    lines.push(...step.arrows.map((id) => messageLine(index.arrows.get(id), index)));
    lines.push(`  Note over ${noteSpan(step, participants, index)}: ${escapeSequence(step.text)}`);
  }
  return lines;
}

function fenced(lines) {
  return [`${FENCE}mermaid`, ...lines, FENCE].join('\n');
}

export function compileMermaid(document) {
  const index = indexDocument(document);
  const blocks = [fenced(flowchart(document, index))];
  for (const walkthrough of document.walkthroughs) {
    blocks.push(scenarioLine(walkthrough.name), fenced(sequence(walkthrough, index)));
  }
  return `${blocks.join('\n\n')}\n`;
}
