import { spawnSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { render } from '../engine/render.js';
import { pendingConflicts, readState, sync } from '../engine/sync.js';
import { COMMON_PROPS, FIELD_TYPES } from '../spec/field-types.js';
import { ICONS } from '../spec/icons.js';
import { BUILTIN_REFS } from '../spec/naming.js';
import { parseSpec } from '../spec/normalize.js';
import { SPEC_FILE, findProject, loadSpec, readSpecInput } from '../spec/store.js';

const FLAGGED = { required: 'required', multiple: 'multiple', readOnly: 'readonly', embed: 'embed', autoIncrement: 'autoincrement', digitsOnly: 'digits' };

/** Compact `name:type:flags` form of a canonical field, the same syntax the CLI accepts. */
export function toShorthand({ name, type, label, ref, display, options, ...rest }) {
  let typed = type;
  if (ref) typed += `=${ref}${display ? `.${display}` : ''}`;
  else if (options) typed += `=${options.join('|')}`;
  const flags = Object.entries(rest).map(([key, value]) => {
    if (FLAGGED[key] && value === true) return FLAGGED[key];
    if (key === 'list') return value ? 'list' : 'nolist';
    if (key === 'widget' || key === 'transform') return value;
    if (key === 'resizeImages') return value ? null : 'noresize';
    return `${key}=${value}`;
  });
  return [name, typed, ...flags.filter(Boolean)].join(':');
}

export async function showProject(flags) {
  const directory = await findProject(flags.dir ?? '.');
  const { spec } = await loadSpec(directory);
  const conflicts = await pendingConflicts(directory);
  const text = [
    `${spec.name} — "${spec.title}" (${spec.language}) — ${spec.targets.join(', ')}`,
    ...spec.sections.flatMap(section => [
      `[${section.name}] ${section.label}`,
      ...section.modules.map(m => `  ${m.name}: ${m.fields.map(toShorthand).join(', ')}`)
    ]),
    ...(conflicts.length ? ['Unresolved conflicts:', ...conflicts.map(file => `  ${file}`)] : [])
  ].join('\n');
  return { text, data: { directory, spec, conflicts } };
}

export async function validateSpec(source, flags) {
  const file = source ?? path.join(await findProject(flags.dir ?? '.'), SPEC_FILE);
  const { spec, warnings } = parseSpec(await readSpecInput(file));
  const modules = spec.sections.flatMap(s => s.modules);
  return {
    text: [`Valid: ${spec.name}, ${modules.length} modules.`, ...warnings.map(w => `warning ${w.path}: ${w.message}`)].join('\n'),
    data: { valid: true, modules: modules.length, warnings }
  };
}

export function describeTypes() {
  const text = [
    'Field syntax: name:type[:flag|key=value]...',
    '  e.g. email:email:required   status:string=open|closed:select   doctor:ref=doctors.name:required',
    '',
    ...Object.entries(FIELD_TYPES).map(([type, info]) => `${type.padEnd(9)} ${info.summary}\n          props: ${info.props.join(', ')}`),
    '',
    `Every type also accepts: ${COMMON_PROPS.filter(p => !['name', 'type'].includes(p)).join(', ')}`,
    'Flags: required optional list nolist multiple readonly embed select autocomplete uppercase lowercase digits autoincrement noresize',
    'Aliases: email url textarea int float money bool timestamp fk relation image images photo files map gps',
    `Built-in refs: ${Object.entries(BUILTIN_REFS).map(([name, info]) => `${name} (${info.fields.join(', ')})`).join('; ')}`,
    '',
    `Icons: ${Object.keys(ICONS).join(', ')}`
  ].join('\n');
  return { text, data: { types: FIELD_TYPES, commonProps: COMMON_PROPS, builtinRefs: BUILTIN_REFS, icons: Object.keys(ICONS) } };
}

const exists = file => access(file).then(() => true, () => false);
const hasCommand = command => spawnSync(command, ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0;

export async function doctor(flags) {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok, ...(detail && { detail }) });

  const [major, minor] = process.versions.node.split('.').map(Number);
  check('node', major > 20 || (major === 20 && minor >= 19), `v${process.versions.node}, needs 20.19 or newer`);
  check('git', hasCommand('git'), 'used to merge your edits with regenerated files');
  check('npm', hasCommand('npm'), 'used to install project dependencies');

  const directory = await findProject(flags.dir ?? '.').catch(() => null);
  if (directory) {
    try {
      const { spec } = await loadSpec(directory);
      check('spec', true, `${SPEC_FILE} is valid`);
      const state = await readState(directory);
      check('state', Boolean(state), state ? `generated with ${state.generator}` : 'no .jardal folder; run "jardal apply"');
      const changes = await sync(directory, await render(spec, { projectDir: directory }), { dryRun: true });
      const stale = [...changes.created, ...changes.updated, ...changes.merged, ...changes.deleted];
      check('in sync', !stale.length, stale.length ? `${stale.length} files behind ${SPEC_FILE}; run "jardal apply"` : undefined);
      const conflicts = await pendingConflicts(directory);
      check('conflicts', !conflicts.length, conflicts.join(', ') || undefined);
      check('api/.env', await exists(path.join(directory, 'api', '.env')), 'copy api/.env.example and set JWT_SECRET and ADMIN_PASSWORD');
      for (const target of spec.targets) {
        check(`${target} dependencies`, await exists(path.join(directory, target, 'node_modules')), 'run "npm run setup"');
      }
    } catch (error) {
      check('spec', false, error.message);
    }
  }

  const text = [
    ...checks.map(c => `${c.ok ? '✔' : '✘'} ${c.name}${c.detail && !c.ok ? ` — ${c.detail}` : ''}`),
    ...(directory ? [] : ['(not inside a Jardal project)'])
  ].join('\n');
  return { text, data: { checks }, exitCode: checks.every(c => c.ok) ? 0 : 1 };
}
