#!/usr/bin/env node
import { addressMarker, threadStates } from '../plugins/feature/skills/address-review/scripts/lib.mjs';
import { sample } from '../plugins/lean/scripts/threads-self-test.mjs';
import { findings, signedReply } from '../plugins/lean/scripts/threads.mjs';

const failures = [];
const same = (name, lean, feature) => {
  if (JSON.stringify(lean) !== JSON.stringify(feature)) {
    failures.push(`${name}\n  lean:    ${JSON.stringify(lean)}\n  feature: ${JSON.stringify(feature)}`);
  }
};
const byKey = (entries) => Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));

const data = sample();
same(
  'finding states',
  byKey(findings(data).map(({ key, state }) => [key, state])),
  byKey(
    threadStates(data)
      .threads.filter((thread) => !thread.shape.startsWith('human-'))
      .map(({ key, state }) => [key, state.replace('fix-failed', 'failed')]),
  ),
);
for (const key of ['inline:1', 'review:50#F2', 'comment:61#F1']) {
  for (const state of ['settled', 'held', 'failed']) {
    const marker = addressMarker(signedReply({ state, text: 'x' }, { key, head: 'c'.repeat(40), viewer: 'owner' }));
    same(`reply marker, ${key} ${state}`, [key.startsWith('inline:') ? undefined : key, state === 'held', state === 'failed'], [marker?.re, marker?.hold, marker?.failed]);
  }
}
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('OK: lean-threads and the address-review thread reader agree');
