// The import rule of the overview data and the graph file (CONTRACT §14, §16): where the script
// is in a file of each scanned kind, the import sites in it with their lines, and the listed
// file each site resolves to or that it points outside the scope. The scan is a heuristic over
// the source text, not a parser. A target counts only when it is a listed file, so resolution
// never probes the disk for one; the only files read are `tsconfig.json` files at or below the
// root, and the only files tested for existence are Svelte config files.

import { readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';

import { isRegularFile } from './files.mjs';

const JS_EXTENSIONS = ['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.mts', '.cts'];

const PROBE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];
const TS_SIBLINGS = { '.js': ['.ts', '.tsx'], '.jsx': ['.tsx', '.ts'], '.mjs': ['.mts'], '.cjs': ['.cts'] };
const MAX_EXTENDS_DEPTH = 8;
const SVELTE_CONFIGS = ['svelte.config.js', 'svelte.config.mjs', 'svelte.config.cjs', 'svelte.config.ts'];

const SPECIFIER_FORMS = [
  /(?<![\w$.])(?:import|export)\s(?:(?!\b(?:import|export)\b)[^'";])*?\bfrom\s*(['"])([^'"\n]+)\1/g,
  /(?<![\w$.])import\s*(['"])([^'"\n]+)\1/g,
  /(?<![\w$.])import\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g,
  /(?<![\w$.])require\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g,
];

const SCRIPT_OPEN = /<!--|<script(?=[\s/>])/gi;
const SCRIPT_CLOSE = /<\/script(?=[\s/>])/gi;

function blanked(text) {
  return text.replace(/[^\r\n]/g, ' ');
}

function keepOnly(text, ranges) {
  let out = '';
  let at = 0;
  for (const [start, end] of ranges) {
    out += blanked(text.slice(at, start)) + text.slice(start, end);
    at = end;
  }
  return out + blanked(text.slice(at));
}

function openTagEnd(text, start) {
  let i = start;
  while (i < text.length) {
    if (text[i] === '"' || text[i] === "'") {
      const close = text.indexOf(text[i], i + 1);
      if (close === -1) {
        return -1;
      }
      i = close + 1;
    } else if (text[i] === '>') {
      return i + 1;
    } else {
      i += 1;
    }
  }
  return -1;
}

function scriptElements(text, from) {
  const ranges = [];
  let i = from;
  while (i < text.length) {
    SCRIPT_OPEN.lastIndex = i;
    const open = SCRIPT_OPEN.exec(text);
    if (open === null) {
      break;
    }
    if (open[0] === '<!--') {
      const end = text.indexOf('-->', open.index + 4);
      if (end === -1) {
        break;
      }
      i = end + 3;
      continue;
    }
    const start = openTagEnd(text, open.index + open[0].length);
    if (start === -1) {
      break;
    }
    SCRIPT_CLOSE.lastIndex = start;
    const close = SCRIPT_CLOSE.exec(text);
    if (close === null) {
      break;
    }
    ranges.push([start, close.index]);
    i = close.index + close[0].length;
  }
  return ranges;
}

function astroFrontmatter(text) {
  let at = 0;
  let start = -1;
  while (at < text.length) {
    const newline = text.indexOf('\n', at);
    const lineEnd = newline === -1 ? text.length : newline;
    const next = newline === -1 ? text.length : newline + 1;
    const line = text.slice(at, lineEnd).replace(/\r$/, '');
    if (start === -1) {
      if (line.trim() !== '') {
        if (line !== '---') {
          return null;
        }
        start = next;
      }
    } else if (line === '---') {
      return { start, end: at, after: next };
    }
    at = next;
  }
  return null;
}

function svelteScript(text) {
  return keepOnly(text, scriptElements(text, 0));
}

function astroScript(text) {
  const frontmatter = astroFrontmatter(text);
  if (frontmatter === null) {
    return keepOnly(text, scriptElements(text, 0));
  }
  return keepOnly(text, [[frontmatter.start, frontmatter.end], ...scriptElements(text, frontmatter.after)]);
}

export const FILE_KINDS = [
  { extensions: JS_EXTENSIONS, script: (text) => text },
  { extensions: ['.svelte'], script: svelteScript },
  { extensions: ['.astro'], script: astroScript },
];

function kindOf(path) {
  const extension = posix.extname(path);
  return FILE_KINDS.find((kind) => kind.extensions.includes(extension)) ?? null;
}

export function isScriptPath(path) {
  return kindOf(path) !== null;
}

export function scriptText(path, text) {
  return kindOf(path)?.script(text) ?? null;
}

export function scanImports(text) {
  const code = withoutComments(text, { blankTemplates: true });
  const found = [];
  for (const form of SPECIFIER_FORMS) {
    for (const match of code.matchAll(form)) {
      found.push({ index: match.index, specifier: match[2] });
    }
  }
  found.sort((a, b) => a.index - b.index);
  let line = 1;
  let counted = 0;
  return found.map(({ index, specifier }) => {
    for (; counted < index; counted += 1) {
      if (code[counted] === '\n') {
        line += 1;
      }
    }
    return { line, specifier };
  });
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isRelativeSpecifier(spec) {
  return spec === '.' || spec === '..' || spec.startsWith('./') || spec.startsWith('../');
}

const QUOTES = new Set(["'", '"', '`']);

const REGEX_AFTER_CHARS = new Set('(,=:[!&|?{};+-*%>~^');
const REGEX_AFTER_WORDS = /(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/;

function stringEnd(text, start) {
  const quote = text[start];
  if (quote === '`') {
    return templateEnd(text, start);
  }
  let i = start + 1;
  while (i < text.length && text[i] !== quote && text[i] !== '\n') {
    i += text[i] === '\\' ? 2 : 1;
  }
  return Math.min(i + 1, text.length);
}

function templateEnd(text, start) {
  let i = start + 1;
  while (i < text.length) {
    if (text[i] === '\\') {
      i += 2;
    } else if (text[i] === '`') {
      return i + 1;
    } else if (text.startsWith('${', i)) {
      i = substitutionEnd(text, i + 2);
    } else {
      i += 1;
    }
  }
  return text.length;
}

function substitutionEnd(text, start) {
  let depth = 0;
  let i = start;
  while (i < text.length) {
    if (QUOTES.has(text[i])) {
      i = stringEnd(text, i);
    } else if (text[i] === '{') {
      depth += 1;
      i += 1;
    } else if (text[i] === '}') {
      if (depth === 0) {
        return i + 1;
      }
      depth -= 1;
      i += 1;
    } else {
      i += 1;
    }
  }
  return text.length;
}

function regexCanStart(code) {
  let end = code.length;
  while (end > 0 && /\s/.test(code[end - 1])) {
    end -= 1;
  }
  if (end === 0 || REGEX_AFTER_CHARS.has(code[end - 1])) {
    return true;
  }
  return REGEX_AFTER_WORDS.test(code.slice(Math.max(0, end - 11), end));
}

function regexEnd(text, start) {
  let inClass = false;
  for (let i = start + 1; i < text.length; i += 1) {
    const c = text[i];
    if (c === '\n' || c === '\r') {
      return -1;
    }
    if (c === '\\') {
      i += 1;
    } else if (c === '[') {
      inClass = true;
    } else if (c === ']') {
      inClass = false;
    } else if (c === '/' && !inClass) {
      return i + 1;
    }
  }
  return -1;
}

function lineBreaksOf(text) {
  return '\n'.repeat(text.length - text.replaceAll('\n', '').length);
}

function withoutComments(text, { blankTemplates = false } = {}) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (QUOTES.has(text[i])) {
      const end = stringEnd(text, i);
      const literal = text.slice(i, end);
      out += blankTemplates && text[i] === '`' ? ` ${lineBreaksOf(literal)}` : literal;
      i = end;
    } else if (text.startsWith('//', i)) {
      const end = text.indexOf('\n', i);
      i = end === -1 ? text.length : end;
    } else if (text.startsWith('/*', i)) {
      const close = text.indexOf('*/', i + 2);
      const end = close === -1 ? text.length : close + 2;
      out += ` ${lineBreaksOf(text.slice(i, end))}`;
      i = end;
    } else {
      const regex = text[i] === '/' && regexCanStart(out) ? regexEnd(text, i) : -1;
      if (regex === -1) {
        out += text[i];
        i += 1;
      } else {
        out += text.slice(i, regex);
        i = regex;
      }
    }
  }
  return out;
}

function withoutTrailingCommas(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '"') {
      const end = stringEnd(text, i);
      out += text.slice(i, end);
      i = end;
      continue;
    }
    if (text[i] !== ',' || !/^\s*[}\]]/.test(text.slice(i + 1))) {
      out += text[i];
    }
    i += 1;
  }
  return out;
}

export function parseJsonc(text) {
  return JSON.parse(withoutTrailingCommas(withoutComments(text)));
}

export function createResolver(root, listing) {
  const listed = new Set(listing);
  const aliasesByDir = new Map();
  const svelteProjectByDir = new Map();
  const warnings = [];

  const toRootRelative = (abs) => relative(root, abs).split(sep).join('/');
  const isInsideRoot = (abs) => {
    const rel = relative(root, abs);
    return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
  };
  const isReallyInsideRoot = (abs) => {
    try {
      return realpathSync(abs).startsWith(`${realpathSync(root)}${sep}`);
    } catch {
      return false;
    }
  };

  function loadConfig(abs, chain) {
    const label = toRootRelative(abs);
    let parsed;
    try {
      parsed = parseJsonc(readFileSync(abs, 'utf8'));
    } catch (err) {
      warnings.push(`tsconfig ${label}: ignored, it could not be parsed (${err?.code ?? err?.message})`);
      return null;
    }
    if (!isObject(parsed)) {
      warnings.push(`tsconfig ${label}: ignored, it is not a JSON object`);
      return null;
    }
    const config = { baseUrl: null, paths: null, pathsDir: null };
    const bases = typeof parsed.extends === 'string' ? [parsed.extends] : Array.isArray(parsed.extends) ? parsed.extends : [];
    for (const base of bases) {
      if (typeof base !== 'string' || !base.startsWith('.')) {
        continue;
      }
      const target = base.endsWith('.json') ? resolve(dirname(abs), base) : resolve(dirname(abs), `${base}.json`);
      let skipped = null;
      if (!isInsideRoot(target)) {
        skipped = 'resolves outside the root';
      } else if (chain.includes(target)) {
        skipped = 'forms a cycle';
      } else if (chain.length > MAX_EXTENDS_DEPTH) {
        skipped = `is more than ${MAX_EXTENDS_DEPTH} levels deep`;
      } else if (!isRegularFile(target)) {
        skipped = 'was not found';
      } else if (!isReallyInsideRoot(target)) {
        skipped = 'resolves outside the root';
      }
      if (skipped !== null) {
        warnings.push(`tsconfig ${label}: extends ${base} skipped, it ${skipped}`);
        continue;
      }
      const inherited = loadConfig(target, [...chain, target]);
      if (inherited !== null) {
        config.baseUrl = inherited.baseUrl ?? config.baseUrl;
        if (inherited.paths !== null) {
          config.paths = inherited.paths;
          config.pathsDir = inherited.pathsDir;
        }
      }
    }
    const options = isObject(parsed.compilerOptions) ? parsed.compilerOptions : {};
    if (typeof options.baseUrl === 'string') {
      config.baseUrl = resolve(dirname(abs), options.baseUrl);
    }
    if (isObject(options.paths)) {
      config.paths = options.paths;
      config.pathsDir = dirname(abs);
    }
    return config;
  }

  function compileAliases(config) {
    const exact = new Map();
    const wildcard = [];
    for (const [pattern, targets] of Object.entries(config.paths ?? {})) {
      if (!Array.isArray(targets)) {
        continue;
      }
      const strings = targets.filter((target) => typeof target === 'string');
      const star = pattern.indexOf('*');
      if (star === -1) {
        exact.set(pattern, strings);
      } else if (pattern.indexOf('*', star + 1) === -1) {
        wildcard.push({ prefix: pattern.slice(0, star), suffix: pattern.slice(star + 1), targets: strings });
      }
    }
    wildcard.sort((a, b) => b.prefix.length - a.prefix.length);
    return { base: config.baseUrl ?? config.pathsDir, exact, wildcard };
  }

  function aliasesFor(dir) {
    if (aliasesByDir.has(dir)) {
      return aliasesByDir.get(dir);
    }
    const abs = join(root, dir, 'tsconfig.json');
    const config = isRegularFile(abs) ? loadConfig(abs, [abs]) : null;
    let aliases = null;
    if (config !== null) {
      aliases = compileAliases(config);
    } else if (dir !== '') {
      const parent = posix.dirname(dir);
      aliases = aliasesFor(parent === '.' ? '' : parent);
    }
    aliasesByDir.set(dir, aliases);
    return aliases;
  }

  function probe(base) {
    const candidates = [];
    const ext = posix.extname(base);
    for (const sibling of TS_SIBLINGS[ext] ?? []) {
      candidates.push(`${base.slice(0, -ext.length)}${sibling}`);
    }
    candidates.push(base);
    for (const extension of PROBE_EXTENSIONS) {
      candidates.push(`${base}${extension}`);
    }
    const indexDir = base === '' || base === '.' ? '' : `${base}/`;
    for (const extension of PROBE_EXTENSIONS) {
      candidates.push(`${indexDir}index${extension}`);
    }
    return candidates.find((candidate) => listed.has(candidate)) ?? null;
  }

  function aliasTargets(aliases, spec) {
    if (aliases.exact.has(spec)) {
      return aliases.exact.get(spec);
    }
    const match = aliases.wildcard.find(({ prefix, suffix }) => spec.length >= prefix.length + suffix.length
      && spec.startsWith(prefix) && spec.endsWith(suffix));
    if (match === undefined) {
      return null;
    }
    const captured = spec.slice(match.prefix.length, spec.length - match.suffix.length);
    return match.targets.map((target) => target.replace('*', captured));
  }

  function svelteProjectFor(dir) {
    if (svelteProjectByDir.has(dir)) {
      return svelteProjectByDir.get(dir);
    }
    let project = null;
    if (SVELTE_CONFIGS.some((name) => isRegularFile(join(root, dir, name)))) {
      project = dir;
    } else if (dir !== '') {
      const parent = posix.dirname(dir);
      project = svelteProjectFor(parent === '.' ? '' : parent);
    }
    svelteProjectByDir.set(dir, project);
    return project;
  }

  function resolveSpecifier(path, spec) {
    const bare = spec.replace(/[?#].*$/, '');
    if (bare === '') {
      return null;
    }
    if (isRelativeSpecifier(bare)) {
      const joined = posix.normalize(posix.join(posix.dirname(path), bare)).replace(/\/+$/, '');
      return joined === '..' || joined.startsWith('../') ? null : probe(joined);
    }
    const parent = posix.dirname(path);
    const dir = parent === '.' ? '' : parent;
    const aliases = aliasesFor(dir);
    const targets = aliases === null ? null : aliasTargets(aliases, bare);
    if (targets !== null) {
      for (const target of targets) {
        const abs = resolve(aliases.base, target);
        if (!isInsideRoot(abs)) {
          continue;
        }
        const hit = probe(toRootRelative(abs));
        if (hit !== null) {
          return hit;
        }
      }
      return null;
    }
    if (bare === '$lib' || bare.startsWith('$lib/')) {
      const project = svelteProjectFor(dir);
      if (project !== null) {
        return probe(posix.join(project, 'src/lib', bare.slice('$lib'.length)).replace(/\/+$/, ''));
      }
    }
    return null;
  }

  function resolveSites(path, text) {
    const edges = [];
    const outside = [];
    const script = scriptText(path, text);
    if (script === null) {
      return { edges, outside };
    }
    for (const { line, specifier } of scanImports(script)) {
      const target = resolveSpecifier(path, specifier);
      if (target === null) {
        outside.push({ line, specifier });
      } else if (target !== path) {
        edges.push({ to: target, line, specifier });
      }
    }
    return { edges, outside };
  }

  function resolveImports(path, text) {
    const { edges, outside } = resolveSites(path, text);
    return { imports: [...new Set(edges.map((edge) => edge.to))], outside: [...new Set(outside.map((site) => site.specifier))] };
  }

  return { warnings, resolveSites, resolveImports };
}
