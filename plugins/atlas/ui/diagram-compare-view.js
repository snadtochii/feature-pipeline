// The Diagram tab's comparison (CONTRACT §18), as one seam the view draws through. A comparison
// reads the proposed document against the current one with ./diagram-compare.js, lays the union
// out once and gives the as-is, changes and to-be documents on those same positions, so a mode
// switch moves no box. It owns the mode drawn, the toolbar's mode switch and legend, the mark each
// box and arrow is drawn with, and the card rows saying what changed. Outside a comparison the view
// draws through PLAIN_VIEW, which marks nothing and adds no control.

import { arrowGeometry } from './diagram.js';
import { MARK_NAMES, MODES, changeLines, compareDiagrams, layoutComparison, markOf, modeDocument } from './diagram-compare.js';

const MODE_NAMES = { 'as-is': 'As-is', changes: 'Changes', 'to-be': 'To-be' };
const MARK_GLYPHS = { added: '+', removed: '−', changed: '~' };
const HEAD_IDS = ['d-head-added', 'd-head-removed', 'd-head-changed'];

// How far outside a marked box its mark outline runs, so the box keeps its kind's own outline.
export const MARK_RING = 4;

function html(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

// The seam outside a comparison: every mark null, no card row, no toolbar control, no extra
// arrowhead, and the arrows shaped over the document drawn.
export const PLAIN_VIEW = {
  markOf: () => null,
  cardRows: () => [],
  toolbar: () => null,
  headIds: () => [],
  arrowShapes: (laid) => arrowGeometry(laid),
};

// `mode` is the mode drawn first. `changed()` is called after a press on the mode switch has made
// another mode the one drawn; the caller then redraws `document()`.
export function createComparisonView({ current, proposed, mode, changed }) {
  const comparison = compareDiagrams(current, proposed);
  const entries = {
    box: new Map(comparison.boxes.map((entry) => [entry.key, entry])),
    arrow: new Map(comparison.arrows.map((entry) => [entry.key, entry])),
  };
  const union = layoutComparison(comparison);
  const noChanges = comparison.ops.length === 0;
  let drawn = mode;
  // The mode switch last built: { buttons: mode → button, legend }, or null.
  let controls = null;

  function press() {
    if (controls === null) {
      return;
    }
    for (const [name, button] of controls.buttons) {
      button.setAttribute('aria-pressed', String(name === drawn));
    }
    controls.legend.classList.toggle('hidden', !noChanges && drawn !== 'changes');
  }

  function setMode(next) {
    if (next === drawn) {
      return;
    }
    drawn = next;
    press();
    changed();
  }

  // The mark a box or an arrow is drawn with — { name, glyph, label } — or null.
  function mark(type, key) {
    const name = markOf(entries[type].get(key), drawn);
    return name === null ? null : { name, glyph: MARK_GLYPHS[name], label: MARK_NAMES[name] };
  }

  return {
    get mode() {
      return drawn;
    },
    // No box in the union, so every mode draws none.
    empty: () => union.boxes.length === 0,
    // The drawn mode's document, every box at its place in the union.
    document: () => modeDocument(comparison, drawn, union),
    markOf: mark,
    // The card rows saying what changed on a box or an arrow, in the changes mode.
    cardRows(type, key) {
      const shown = mark(type, key);
      return shown === null ? [] : changeLines(comparison, drawn, type, key).map((text) => html('div', `d-card-change cmp-${shown.name}`, text));
    },
    // The toolbar's controls, { node, legend }: the mode switch, disabled when there is nothing
    // to switch between, and the legend, which says "No changes" when the documents compare equal.
    toolbar() {
      const node = html('div', 'd-modes');
      node.setAttribute('role', 'group');
      node.setAttribute('aria-label', 'View');
      const off = noChanges || union.boxes.length === 0;
      const buttons = new Map();
      for (const name of MODES) {
        const button = html('button', 'small', MODE_NAMES[name]);
        button.disabled = off;
        button.addEventListener('click', () => setMode(name));
        buttons.set(name, button);
        node.append(button);
      }
      const legend = html('div', 'd-legend');
      if (noChanges) {
        legend.textContent = 'No changes';
      } else {
        legend.setAttribute('aria-label', 'Legend');
        for (const name of ['added', 'removed', 'changed']) {
          const item = html('span', `d-legend-item cmp-${name}`);
          const glyph = html('span', 'd-legend-glyph', MARK_GLYPHS[name]);
          glyph.setAttribute('aria-hidden', 'true');
          item.append(glyph, MARK_NAMES[name]);
          legend.append(item);
        }
      }
      controls = { buttons, legend };
      press();
      return { node, legend };
    },
    headIds: () => HEAD_IDS,
    // The arrows shaped over the union's arrows, with the boxes the mode draws standing in for
    // theirs, so parallel arrows keep their spread whichever mode is drawn.
    arrowShapes(laid) {
      const placed = new Map(laid.boxes.map((box) => [box.id, box]));
      return arrowGeometry({ ...union, boxes: union.boxes.map((box) => placed.get(box.id) ?? box) });
    },
  };
}
