function withFolders(files) {
  const all = { ...files };
  for (const path of Object.keys(files)) {
    const parts = path.split('/');
    for (let depth = 1; depth < parts.length; depth += 1) {
      all[`${parts.slice(0, depth).join('/')}/`] = 'dir';
    }
  }
  return all;
}

export function conversation({ files, turns, calls = [], day }) {
  let now = { ...files };
  const played = turns.map(([owner, text, written = {}]) => {
    now = Object.fromEntries(Object.entries({ ...now, ...written }).filter(([, content]) => content !== undefined));
    return { owner, texts: [text].flat(), after: withFolders(now) };
  });
  return {
    before: withFolders(files),
    after: withFolders(now),
    turns: played,
    contents: Object.fromEntries(Object.entries(now).filter(([path, text]) => files[path] !== text)),
    calls,
    startedOn: day,
    endedOn: day,
  };
}

const inOrder = (rules) => [...new Set(rules)].sort((a, b) => a - b).join(', ');

export function prove(test) {
  const { correct, wrong } = test.proof({ conversation });
  const problems = [];
  const reached = new Set();
  const provenToBreak = new Set();
  correct.forEach(({ caseId, record }, index) => {
    const { rules, failed, notes } = test.score(record, test.cases[caseId]);
    Object.keys(rules).forEach((rule) => reached.add(rule));
    if (failed.length > 0) {
      problems.push(`correct conversation ${index + 1} (${caseId}) breaks ${inOrder(failed)}: ${JSON.stringify(notes)}`);
    }
  });
  wrong.forEach(({ caseId, record, breaks }, index) => {
    const { failed } = test.score(record, test.cases[caseId]);
    breaks.filter((rule) => failed.includes(rule)).forEach((rule) => provenToBreak.add(String(rule)));
    if (inOrder(failed) !== inOrder(breaks)) {
      problems.push(`wrong conversation ${index + 1} (${caseId}) breaks ${inOrder(failed) || 'nothing'}, expected ${inOrder(breaks)}`);
    }
  });
  const rules = Object.keys(test.rules);
  rules.filter((rule) => !reached.has(rule)).forEach((rule) => problems.push(`no correct conversation reaches rule ${rule}`));
  rules.filter((rule) => !provenToBreak.has(rule)).forEach((rule) => problems.push(`no wrong conversation breaks rule ${rule}`));
  return { problems, summary: `${correct.length} correct and ${wrong.length} wrong conversations, ${rules.length} rules, ${problems.length} problems` };
}
