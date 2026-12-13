// A proposed diagram document read against the current one (CONTRACT.md §18, "Comparison").
// `compareDiagrams(current, proposed)` returns the §6 operations between the two, untouched, and
// the union of both documents: groups, boxes and arrows, current's entries first in current's
// order and in their proposed version where both documents hold the id, then the proposed-only
// entries in proposed's order. Each box and arrow entry is `{ key, state, current, proposed }`,
// the state read from the operations alone — an add op makes it `added`, a remove op `removed`,
// any edit op `changed`, else `same` — so a difference no operation lists is never a change. An
// arrow whose ends changed is two entries: its current copy, removed, keyed `<id>~was`, and its
// proposed copy, added, keyed `<id>`; `~` occurs in no document id. Group entries are
// `{ key, current, proposed }` and carry no state. `modeDocument(comparison, mode)` is the
// document one of the three modes draws, with each arrow's id set to its key. Both functions
// leave their inputs as they were; a mode document holds fresh objects, so a caller may lay it
// out. The union is never a checked diagram document.

import { diffDiagrams } from './diagram-diff.js';

export const MODES = ['as-is', 'changes', 'to-be'];

const MARKS = {
  'add-box': ['boxes', 'added'],
  'remove-box': ['boxes', 'removed'],
  'rename-box': ['boxes', 'changed'],
  'change-kind': ['boxes', 'changed'],
  'move-box': ['boxes', 'changed'],
  'add-arrow': ['arrows', 'added'],
  'remove-arrow': ['arrows', 'removed'],
  'relabel-arrow': ['arrows', 'changed'],
};

function opIndex(ops) {
  const index = { boxes: new Map(), arrows: new Map() };
  for (const { op, id } of ops) {
    const [collection, mark] = MARKS[op];
    const marks = index[collection].get(id) ?? new Set();
    marks.add(mark);
    index[collection].set(id, marks);
  }
  return index;
}

const byId = (entries) => new Map(entries.map((entry) => [entry.id, entry]));
const editState = (marks) => (marks?.has('changed') ? 'changed' : 'same');

function unionGroups(current, proposed) {
  const now = byId(proposed);
  const was = byId(current);
  return [
    ...current.map((group) => ({ key: group.id, current: group, proposed: now.get(group.id) ?? null })),
    ...proposed.filter((group) => !was.has(group.id)).map((group) => ({ key: group.id, current: null, proposed: group })),
  ];
}

function unionBoxes(current, proposed, states) {
  const now = byId(proposed);
  return [
    ...current.map((box) => (states.get(box.id)?.has('removed')
      ? { key: box.id, state: 'removed', current: box, proposed: null }
      : { key: box.id, state: editState(states.get(box.id)), current: box, proposed: now.get(box.id) })),
    ...proposed
      .filter((box) => states.get(box.id)?.has('added'))
      .map((box) => ({ key: box.id, state: 'added', current: null, proposed: box })),
  ];
}

function unionArrows(current, proposed, states) {
  const now = byId(proposed);
  return [
    ...current.map((arrow) => {
      const marks = states.get(arrow.id);
      if (marks?.has('removed')) {
        const key = marks.has('added') ? `${arrow.id}~was` : arrow.id;
        return { key, state: 'removed', current: arrow, proposed: null };
      }
      return { key: arrow.id, state: editState(marks), current: arrow, proposed: now.get(arrow.id) };
    }),
    ...proposed
      .filter((arrow) => states.get(arrow.id)?.has('added'))
      .map((arrow) => ({ key: arrow.id, state: 'added', current: null, proposed: arrow })),
  ];
}

export function compareDiagrams(current, proposed) {
  const ops = diffDiagrams(current, proposed);
  const states = opIndex(ops);
  return {
    ops,
    groups: unionGroups(current.groups, proposed.groups),
    boxes: unionBoxes(current.boxes, proposed.boxes, states.boxes),
    arrows: unionArrows(current.arrows, proposed.arrows, states.arrows),
  };
}

const hasPosition = (box) => box !== null && Object.hasOwn(box, 'x');

function changesBox({ current, proposed }) {
  const { x, y, ...box } = proposed ?? current;
  const placed = hasPosition(proposed) ? proposed : hasPosition(current) ? current : null;
  return placed === null ? box : { ...box, x: placed.x, y: placed.y };
}

const VERSION = {
  'as-is': (entry) => entry.current,
  'to-be': (entry) => entry.proposed,
  changes: (entry) => entry.proposed ?? entry.current,
};

export function modeDocument(comparison, mode) {
  const version = VERSION[mode];
  if (version === undefined) {
    throw new Error(`unknown comparison mode ${mode}`);
  }
  const present = (entry) => version(entry) !== null;
  return {
    groups: comparison.groups.filter(present).map((entry) => ({ ...version(entry) })),
    boxes: comparison.boxes.filter(present).map((entry) => (mode === 'changes' ? changesBox(entry) : { ...version(entry) })),
    arrows: comparison.arrows.filter(present).map((entry) => ({ ...version(entry), id: entry.key })),
    walkthroughs: [],
  };
}
