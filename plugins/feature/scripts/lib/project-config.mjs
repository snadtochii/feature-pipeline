// The project-config lookup rule the plugin's scripts share — the same rule
// skills/flow/references/project-config.md states for the skills:
// `.feature-pipeline.yaml` at the project root, else
// `claudedocs/tickets/config.yaml`, else no project config. The root file
// wins when both exist and the two are never merged. Existence decides, as
// `[ -f <path> ]` does: a regular file, symbolic links followed. Reading,
// parsing and any refusal of what is read stay with each caller.
//
// Private to the implementation: no file under this directory is a command.

import fs from 'node:fs';
import path from 'node:path';

export const ROOT_CONFIG = '.feature-pipeline.yaml';
export const TICKETS_CONFIG = 'claudedocs/tickets/config.yaml';
export const NO_PROJECT_CONFIG = 'no project config (.feature-pipeline.yaml or claudedocs/tickets/config.yaml)';

/** Whether `file` exists as `[ -f ]` sees it. Never throws. */
export function configExists(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

/**
 * `{ name, path }` of the active config under `projectRoot` — `name` is
 * ROOT_CONFIG or TICKETS_CONFIG, `path` the absolute path — or null when
 * neither exists.
 */
export function activeConfig(projectRoot) {
  for (const name of [ROOT_CONFIG, TICKETS_CONFIG]) {
    const file = path.join(projectRoot, ...name.split('/'));
    if (configExists(file)) {
      return { name, path: file };
    }
  }
  return null;
}

/** Whether `dir` holds a root config file, for a caller deciding whether `dir` is a project root. */
export function hasRootConfig(dir) {
  return configExists(path.join(dir, ROOT_CONFIG));
}
