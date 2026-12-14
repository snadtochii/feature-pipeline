// The JSON input files of `fold`, `facts` and `fit` (CONTRACT §19). `readJsonFile` reads and
// parses one file; every refusal is a `RunError` with exit 1 naming the file as `<what> <file>`,
// so `cli.mjs` stays the only place that exits.

import { readFileSync, statSync } from 'node:fs';
import { RunError } from './session.mjs';

export function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readJsonFile(file, what) {
  const label = `${what} ${file}`;
  let stat;
  try {
    stat = statSync(file);
  } catch (err) {
    if (err?.code === 'ENOENT' || err?.code === 'ENOTDIR') {
      throw new RunError(`${label}: not found`, 1);
    }
    throw new RunError(`${label}: could not be read (${err?.code ?? err?.message})`, 1);
  }
  if (!stat.isFile()) {
    throw new RunError(`${label}: not a regular file`, 1);
  }
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    throw new RunError(`${label}: could not be read (${err?.code ?? err?.message})`, 1);
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new RunError(`${label}: not valid JSON (${err.message})`, 1);
  }
}
