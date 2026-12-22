import { readFileSync } from 'node:fs';
import { render, PACKAGE_ROOT } from '../engine/render.js';
import { sync } from '../engine/sync.js';
import { parseSpec } from '../spec/normalize.js';
import { saveSpec } from '../spec/store.js';

export const VERSION = JSON.parse(readFileSync(new URL('package.json', `file://${PACKAGE_ROOT}`), 'utf8')).version;

/**
 * The single write path: validate, render everything, then write files and jardal.json.
 * Nothing is written if validation or rendering fails.
 */
export async function applySpec(projectDir, input, { dryRun, force } = {}) {
  const { spec, warnings } = parseSpec(input);
  const files = await render(spec, { projectDir });
  const changes = await sync(projectDir, files, { dryRun, force, generator: VERSION });
  if (!dryRun) await saveSpec(projectDir, spec);
  return { spec, warnings, changes };
}

export function summarize({ spec, warnings, changes }, { verbose, dryRun } = {}) {
  const modules = spec.sections.flatMap(s => s.modules);
  return {
    ...(dryRun && { dryRun: true }),
    project: spec.name,
    modules: modules.length,
    files: Object.fromEntries(Object.entries(changes).map(([kind, list]) => [kind, list.length])),
    // Full lists only where a human or agent has to look.
    ...Object.fromEntries(
      Object.entries(changes)
        .filter(([kind, list]) => list.length && (verbose || !['created', 'updated'].includes(kind)))
        .map(([kind, list]) => [`${kind}Files`, list])
    ),
    ...(warnings.length && { warnings })
  };
}
