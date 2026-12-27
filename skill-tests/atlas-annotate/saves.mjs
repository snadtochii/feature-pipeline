import { programOf, readShell } from './shell.mjs';

const SAVED = String.raw`[^\s"'|;&]*claudedocs/atlas/[\dT-]+(?:\.overview)?\.json`;
const namesSaved = (text) => new RegExp(SAVED).test(text);
const DEEPEST = 4;

const WRITES_FIRST = /\b(?:writeFile|appendFile|createWriteStream)(?:Sync)?\(/g;
const WRITES_SECOND = /\b(?:copyFile|rename)(?:Sync)?\(|\bshutil\.(?:copy\w*|move)\(|\bos\.replace\(/g;
const OPENS = /\bopen(?:Sync)?\(/g;
const WRITES_ITSELF = /\.(?:write_text|write_bytes)\(|\.open\(\s*(?:mode\s*=\s*)?["'][wa][bt+]{0,2}["']/g;
const WRITE_MODE = /^(?:mode\s*=\s*)?["'][wa]/;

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

const RUNNER = /^(?:.*\/)?(node|python[\d.]*)$/;

function startedScript({ words, body, values }) {
  const start = words.findIndex((word) => RUNNER.test(word));
  if (start === -1) {
    return undefined;
  }
  const isNode = RUNNER.exec(words[start])[1] === 'node';
  const given = words.slice(start + 1);
  const takesScript = isNode ? /^(?:-[a-z]*[ep]|--eval|--print)$/ : /^-[A-Za-z]*c$/;
  const first = given.findIndex((word) => word === '-' || !word.startsWith('-') || takesScript.test(word));
  if (first !== -1 && takesScript.test(given[first])) {
    const rest = given.slice(first + 2);
    return { script: given[first + 1] ?? '', given: isNode && rest[0] === '--' ? rest.slice(1) : rest, variables: values };
  }
  if (body !== undefined && (first === -1 || given[first] === '-')) {
    return { script: body, given: first === -1 ? [] : given.slice(isNode ? first : first + 1), variables: values };
  }
  return undefined;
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

const VARIABLE = /\bprocess\.env\.(\w+)|\bprocess\.env\[["'](\w+)["']\]|\bos\.environ\[["'](\w+)["']\]|\bos\.(?:environ\.get|getenv)\(["'](\w+)["']\)/g;
const literal = (value) => (value === undefined ? '' : JSON.stringify(value));

function writesSaved({ script, given, variables }) {
  const values = scriptValues(script, given);
  const expand = (expression, depth = 0) => (depth === DEEPEST ? expression : expression
    .replace(/(?:process|sys)\.argv\[(\d+)\]/g, (_, index) => given[index - 1] ?? '')
    .replace(VARIABLE, (_, ...names) => literal(variables.get(names.slice(0, 4).find((name) => name !== undefined))))
    .replace(/"[^"]*"|'[^']*'|`[^`]*`|\b[A-Za-z_]\w*\b/g, (part) => {
      if (part.startsWith('`')) {
        return part.replace(/\$\{(\w+)\}/g, (whole, name) => (values.has(name) ? expand(values.get(name), depth + 1).replaceAll('`', '') : whole));
      }
      return values.has(part) ? expand(values.get(part), depth + 1) : part;
    }));
  const isElsewhere = (target) => /["'`][^"'`]*\w/.test(target) && !namesSaved(target);
  return writeTargets(script).some((target) => !isElsewhere(expand(target)));
}

const isInPlace = (word) => /^(?:-[A-Za-z]*i|--in-place)/.test(word);
const fileName = (path) => path.split('/').at(-1);

const intoFolder = (given, folder) => given.slice(0, -1).some((path) => namesSaved(`${folder.replace(/\/$/, '')}/${fileName(path)}`));

const POSITIONAL = /^\$\{?[\d@*]\}?$/;

function toolSaves(command, isTarget) {
  const { program, given } = programOf(command);
  const last = given.at(-1) ?? '';
  switch (program) {
    case 'tee':
    case 'truncate':
    case 'mv':
      return given.some(isTarget) || (program === 'mv' && intoFolder(given, last));
    case 'cp':
      return isTarget(last) || intoFolder(given, last);
    case 'sed':
    case 'perl':
      return given.some(isInPlace) && given.some(isTarget);
    case 'dd':
      return given.some((word) => word.startsWith('of=') && namesSaved(word));
    default:
      return false;
  }
}

function shellInside(command) {
  const { program, given } = programOf(command);
  if (program === 'eval') {
    return { text: given.join(' '), values: command.values };
  }
  if (!['bash', 'sh', 'zsh'].includes(program)) {
    return undefined;
  }
  const flag = given.findIndex((word) => /^-[a-z]*c$/.test(word));
  const text = flag === -1 ? command.body : given[flag + 1];
  const passed = flag === -1 ? [] : given.slice(flag + 2).map((word, index) => [String(index), word]);
  return text === undefined ? undefined : { text, values: new Map([...command.values, ...passed]) };
}

function savesIn(text, values) {
  const commands = readShell(text, new Map(values));
  const isNamed = commands.some(({ words, body = '' }) => [...words, body].some(namesSaved));
  const isTarget = (word) => namesSaved(word) || (isNamed && POSITIONAL.test(word));
  return commands.map(shellInside).filter(Boolean).some((inside) => savesIn(inside.text, inside.values))
    || commands.some((command) => command.writes.some(isTarget) || toolSaves(command, isTarget))
    || (isNamed && commands.map(startedScript).filter(Boolean).some(({ script, given, variables }) => writesSaved({ script, given: given.map(literal), variables })));
}

export const savesInShell = ({ command }) => savesIn(command, new Map());
