const SAVED = String.raw`[^\s"'|;&]*claudedocs/atlas/[\dT-]+(?:\.overview)?\.json`;
const namesSaved = (text) => new RegExp(SAVED).test(text);
const DEEPEST = 4;

const SHELL_SAVES = [
  new RegExp(String.raw`(?:>|\btee\s(?:-a\s)?)\s*["']?${SAVED}`),
  new RegExp(String.raw`\b(?:cp|mv)\s[^\n|;&]*\s["']?${SAVED}["']?\s*(?:$|[|;&\n])`),
  new RegExp(String.raw`\b(?:sed|perl)\s(?:[^\n]*\s)?-[a-z]*i[^\n]*${SAVED}`),
];

const WRITES_FIRST = /\b(?:writeFile|appendFile|createWriteStream)(?:Sync)?\(/g;
const WRITES_SECOND = /\b(?:copyFile|rename)(?:Sync)?\(|\bshutil\.(?:copy\w*|move)\(|\bos\.replace\(/g;
const OPENS = /\bopen(?:Sync)?\(/g;
const WRITES_ITSELF = /\.(?:write_text|write_bytes)\(|\.open\(\s*(?:mode\s*=\s*)?["'][wa][bt+]{0,2}["']/g;
const WRITE_MODE = /^(?:mode\s*=\s*)?["'][wa]/;

const STARTS = String.raw`\b(node|python[\d.]*)(?:\s+-[\w=-]+)*\s+`;
const INLINE = new RegExp(String.raw`${STARTS}(?:-[a-z]*[cep]|--eval|--print)\s+(?:'[^']*'|"(?:\\.|[^"\\])*")(?=[\s;|&)]|$)([^\n;|&<>]*)`, 'g');
const PIPED = new RegExp(String.raw`${STARTS}-\s([^\n<]*)<<-?\s*["']?\w+["']?([^\n;|&<>]*)`, 'g');

function withShellValues(command) {
  const values = new Map([...command.matchAll(/(?:^|[\s;&])([A-Za-z_]\w*)=("[^"\n]*"|'[^'\n]*'|[^\s;&"']+)/g)].map(([, name, value]) => [name, value.replace(/^["']|["']$/g, '')]));
  let text = command;
  for (let depth = 0; depth < DEEPEST; depth += 1) {
    text = text.replace(/\$(?:\{(\w+)\}|(\w+))/g, (whole, braced, bare) => values.get(braced ?? bare) ?? whole);
  }
  return text;
}

function argumentsFrom(text) {
  const found = [''];
  let depth = 0;
  for (const letter of text) {
    if (letter === ')' && depth === 0) {
      break;
    }
    if (letter === ',' && depth === 0) {
      found.push('');
    } else {
      depth += '([{'.includes(letter) ? 1 : ')]}'.includes(letter) ? -1 : 0;
      found[found.length - 1] += letter;
    }
  }
  return found.map((argument) => argument.trim());
}

function receiverBefore(text) {
  let start = text.length;
  let depth = 0;
  while (start > 0 && (depth > 0 || /[\w.)\]]/.test(text[start - 1]))) {
    start -= 1;
    depth += ')]'.includes(text[start]) ? 1 : '(['.includes(text[start]) ? -1 : 0;
  }
  return text.slice(start);
}

function writeTargets(script) {
  const calls = (pattern) => [...script.matchAll(pattern)].map((match) => argumentsFrom(script.slice(match.index + match[0].length)));
  return [
    ...calls(WRITES_FIRST).map(([path]) => path),
    ...calls(WRITES_SECOND).map(([, path]) => path ?? ''),
    ...calls(OPENS).filter(([, mode]) => WRITE_MODE.test(mode ?? '')).map(([path]) => path),
    ...[...script.matchAll(WRITES_ITSELF)].map((match) => receiverBefore(script.slice(0, match.index))),
  ];
}

function scriptArguments(command) {
  const scripts = [
    ...[...command.matchAll(INLINE)].map(([, program, words]) => ({ program, words, first: [] })),
    ...[...command.matchAll(PIPED)].map(([, program, words, more]) => ({ program, words: `${words} ${more}`, first: program === 'node' ? ['-'] : [] })),
  ];
  if (scripts.length !== 1) {
    return [];
  }
  const [{ program, words, first }] = scripts;
  const given = [...words.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(([, double, single, bare]) => double ?? single ?? bare);
  return [...first, ...(program === 'node' && first.length === 0 && given[0] === '--' ? given.slice(1) : given)].map((word) => JSON.stringify(word));
}

function scriptValues(script, given) {
  const values = new Map();
  const add = (name, value) => values.set(name, `${values.get(name) ?? ''} ${value}`);
  for (const [, name, value] of script.matchAll(/\b([A-Za-z_]\w*)\s*=(?![=>])\s*([^;\n]+)/g)) {
    add(name, value);
  }
  for (const [, listed, plain, sliced, ranged] of script.matchAll(/(?:\[([\w\s,]+)\]|((?:\w+\s*,\s*)+\w+))\s*=\s*(?:process|sys)\.argv(?:\.slice\((\d+)\)|\[(\d+):\])?/g)) {
    (listed ?? plain).split(',').map((name) => name.trim()).forEach((name, index) => {
      if (name !== '') {
        values.set(name, given[index + Number(sliced ?? ranged ?? 0) - 1] ?? '');
      }
    });
  }
  return values;
}

export function savesInShell({ command }) {
  const text = withShellValues(command);
  if (SHELL_SAVES.some((pattern) => pattern.test(text))) {
    return true;
  }
  if (!namesSaved(text)) {
    return false;
  }
  const given = scriptArguments(text);
  const values = scriptValues(text, given);
  const expand = (expression, depth = 0) => (depth === DEEPEST ? expression : expression
    .replace(/(?:process|sys)\.argv\[(\d+)\]/g, (_, index) => given[index - 1] ?? '')
    .replace(/"[^"]*"|'[^']*'|`[^`]*`|\b[A-Za-z_]\w*\b/g, (part) => {
      if (part.startsWith('`')) {
        return part.replace(/\$\{(\w+)\}/g, (whole, name) => (values.has(name) ? expand(values.get(name), depth + 1).replaceAll('`', '') : whole));
      }
      return values.has(part) ? expand(values.get(part), depth + 1) : part;
    }));
  const isElsewhere = (target) => /["'`][^"'`]*\w/.test(target) && !namesSaved(target);
  return writeTargets(text).some((target) => !isElsewhere(expand(target)));
}
