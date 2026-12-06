// Configuration for the dispatcher (CONTRACT.md §5).
//
// The project config — the file ../../lib/project-config.mjs selects — is read
// with the plugin's shared reader, which skips what it does not interpret, so a
// block the dispatcher does not read can never fail a run. `validateConfig`
// turns the parsed document into the effective dispatch settings, defaulting
// what is missing and refusing what is wrong.
//
// Private to the implementation: only dispatch.mjs is a command.

import fs from 'node:fs';

import { parseMiniYaml } from '../../lib/mini-yaml.mjs';
import { ComputeError } from '../../lib/output.mjs';
import { activeConfig } from '../../lib/project-config.mjs';

export const DISPATCH_DEFAULTS = Object.freeze({
  tag: 'agent-ready',
  max_age_days: 14,
  max_tickets_per_run: 2,
  max_open_prs: 3,
  max_session_minutes: 180,
  max_rate_limit_retries: 10,
});

const NUMERIC_KEYS = ['max_age_days', 'max_tickets_per_run', 'max_open_prs', 'max_session_minutes', 'max_rate_limit_retries'];
const DISPATCH_KEYS = ['tag', ...NUMERIC_KEYS];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const FS_NATIVE_REFUSAL = 'fs-native projects are not dispatched';

/**
 * The effective configuration from a parsed document read from `configName`:
 * `{ project, dispatch: {tag, max_age_days, max_tickets_per_run, max_open_prs,
 * max_session_minutes, max_rate_limit_retries}, notes }`. Every note and error
 * names `configName`. Throws ComputeError for a non-server-native mode or an
 * invalid value. Pure.
 */
export function validateConfig(doc, configName) {
  if (doc.mode !== 'server-native') {
    throw new ComputeError(`${configName}: ${FS_NATIVE_REFUSAL}`);
  }
  const project = doc.project;
  if (typeof project !== 'string' || !UUID.test(project)) {
    throw new ComputeError(`${configName}: project must be the server project UUID`);
  }
  const notes = [];
  const dispatch = { ...DISPATCH_DEFAULTS };
  if (!Object.hasOwn(doc, 'dispatch')) {
    notes.push(`${configName} has no dispatch: block — using every default`);
    return { project,dispatch, notes };
  }
  const block = doc.dispatch;
  if (block === null || typeof block !== 'object') {
    throw new ComputeError(`${configName}: dispatch must be a mapping`);
  }
  for (const key of Object.keys(block).sort()) {
    if (!DISPATCH_KEYS.includes(key)) {
      notes.push(`${configName}: unknown key dispatch.${key} ignored`);
    }
  }
  for (const key of DISPATCH_KEYS) {
    if (!Object.hasOwn(block, key)) {
      notes.push(`${configName}: dispatch.${key} not set — using ${DISPATCH_DEFAULTS[key]}`);
      continue;
    }
    const value = block[key];
    if (key === 'tag') {
      if (typeof value !== 'string' || value === '') {
        throw new ComputeError(`${configName}: dispatch.tag must not be empty`);
      }
      dispatch.tag = value;
      continue;
    }
    if (typeof value !== 'string' || !/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value))) {
      throw new ComputeError(`${configName}: dispatch.${key} must be a positive integer`);
    }
    dispatch[key] = Number(value);
  }
  return { project,dispatch, notes };
}

/** Read and validate the active project config under `projectRoot`; none at either location is fs-native. */
export function loadDispatchConfig(projectRoot) {
  const active = activeConfig(projectRoot);
  if (active === null) {
    throw new ComputeError(FS_NATIVE_REFUSAL);
  }
  let text;
  try {
    text = fs.readFileSync(active.path, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') {
      throw new ComputeError(FS_NATIVE_REFUSAL);
    }
    throw new ComputeError(`cannot read ${active.name} (${err.code ?? 'error'})`);
  }
  return validateConfig(parseMiniYaml(text), active.name);
}
