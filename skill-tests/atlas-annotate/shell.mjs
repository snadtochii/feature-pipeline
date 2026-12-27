const ASSIGNMENT = /^([A-Za-z_]\w*)=([\s\S]*)$/;
const UNKNOWN = '$()';

function endOfGroup(text, start) {
  let depth = 1;
  for (let at = start; at < text.length; at += 1) {
    if (text[at] === '\\') {
      at += 1;
    } else if (text[at] === "'") {
      at = text.indexOf("'", at + 1);
      if (at === -1) {
        break;
      }
    } else if (text[at] === '(') {
      depth += 1;
    } else if (text[at] === ')') {
      depth -= 1;
      if (depth === 0) {
        return at;
      }
    }
  }
  return text.length;
}

export function readShell(text, values = new Map()) {
  const commands = [];
  const waiting = [];
  const fresh = () => ({ words: [], writes: [], body: undefined });
  let command = fresh();
  let word;
  let quoted = false;
  let redirect = '';
  let at = 0;

  const add = (more) => {
    word = (word ?? '') + more;
  };
  const readInside = (inner) => {
    commands.push(...readShell(inner, new Map(values)));
    return UNKNOWN;
  };
  const valueAt = (source, start) => {
    if (source[start + 1] === '(') {
      const end = endOfGroup(source, start + 2);
      return [readInside(source.slice(start + 2, end)), end + 1];
    }
    const [whole, braced, bare] = /^\$(?:\{(\w+)[^}]*\}|(\w+))/.exec(source.slice(start)) ?? ['$'];
    return [values.get(braced ?? bare) ?? whole, start + whole.length];
  };
  const filledIn = (source) => {
    let filled = '';
    for (let index = 0; index < source.length;) {
      if (source[index] === '\\' && /["\\$`\n]/.test(source[index + 1] ?? '')) {
        filled += source[index + 1] === '\n' ? '' : source[index + 1];
        index += 2;
      } else if (source[index] === '$') {
        const [value, next] = valueAt(source, index);
        filled += value;
        index = next;
      } else {
        filled += source[index];
        index += 1;
      }
    }
    return filled;
  };
  const endWord = () => {
    if (word === undefined) {
      return;
    }
    if (redirect === 'write') {
      command.writes.push(word);
    } else if (redirect === 'here') {
      waiting.push({ command, mark: word, plain: quoted });
    } else if (redirect === 'text') {
      command.body = word;
    } else if (redirect === '') {
      command.words.push(word);
    }
    word = undefined;
    quoted = false;
    redirect = '';
  };
  const endCommand = () => {
    endWord();
    const { words, writes } = command;
    for (const [, name, value] of words.map((item) => ASSIGNMENT.exec(item)).filter(Boolean)) {
      values.set(name, value);
    }
    if (words[0] === 'for' && words[2] === 'in') {
      values.set(words[1], words.slice(3).join(' '));
    }
    if (words.length + writes.length > 0) {
      command.values = new Map(values);
      commands.push(command);
    }
    command = fresh();
  };
  const readBodies = () => {
    for (const { command: reader, mark, plain } of waiting.splice(0)) {
      const lines = text.slice(at).split('\n');
      const end = lines.findIndex((line) => line.trim() === mark);
      const body = lines.slice(0, end === -1 ? lines.length : end).join('\n');
      reader.body = plain ? body : filledIn(body);
      at = end === -1 ? text.length : at + lines.slice(0, end + 1).join('\n').length;
      at += text[at] === '\n' ? 1 : 0;
    }
  };
  const redirectAt = () => {
    const rest = text.slice(at);
    const [operator] = /^(?:&>>?|<<<|<<-?|[<>]\(|>>|>\||>&(?=[\d-])|>&|<&(?=[\d-])|<|>)/.exec(rest);
    if (/^\d+$/.test(word ?? '') && !quoted) {
      word = undefined;
    }
    if (/^[<>]\($/.test(operator)) {
      const end = endOfGroup(text, at + 2);
      add(readInside(text.slice(at + 2, end)));
      at = end + 1;
      return;
    }
    endWord();
    at += operator.length;
    if (/^[<>]&$/.test(operator) && /[\d-]/.test(text[at] ?? '')) {
      at += /^[\d-]+/.exec(text.slice(at))[0].length;
      return;
    }
    redirect = operator.includes('>') ? 'write' : { '<<<': 'text', '<<': 'here', '<<-': 'here' }[operator] ?? 'read';
  };

  while (at < text.length) {
    const letter = text[at];
    if (letter === '\\') {
      if (text[at + 1] !== '\n') {
        add(text[at + 1] ?? '');
        quoted = true;
      }
      at += 2;
    } else if (letter === "'") {
      const end = text.indexOf("'", at + 1);
      add(text.slice(at + 1, end === -1 ? undefined : end));
      quoted = true;
      at = end === -1 ? text.length : end + 1;
    } else if (letter === '"') {
      const inner = /^(?:\\[\s\S]|[^"\\])*/.exec(text.slice(at + 1))[0];
      add(filledIn(inner));
      quoted = true;
      at += inner.length + 2;
    } else if (letter === '`') {
      const end = text.indexOf('`', at + 1);
      add(readInside(text.slice(at + 1, end === -1 ? undefined : end)));
      at = end === -1 ? text.length : end + 1;
    } else if (letter === '$') {
      const [value, next] = valueAt(text, at);
      add(value);
      at = next;
    } else if (letter === '#' && word === undefined) {
      at = text.indexOf('\n', at) === -1 ? text.length : text.indexOf('\n', at);
    } else if (letter === '<' || letter === '>' || (letter === '&' && text[at + 1] === '>')) {
      redirectAt();
    } else if (letter === '\n') {
      endCommand();
      at += 1;
      readBodies();
    } else if (';&|()'.includes(letter)) {
      endCommand();
      at += 1;
    } else if (/\s/.test(letter)) {
      endWord();
      at += 1;
    } else {
      add(letter);
      at += 1;
    }
  }
  endCommand();
  return commands;
}

const PREFIXES = ['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', 'time', 'command', 'exec', 'env', 'nohup'];

export function programOf({ words }) {
  const start = words.findIndex((word) => !PREFIXES.includes(word) && !ASSIGNMENT.test(word));
  const [program = '', ...given] = start === -1 ? [] : words.slice(start);
  return { program: program.split('/').at(-1), given };
}
