import path from 'node:path';
import { parseArgs } from 'node:util';
import { applySpec, summarize, VERSION } from './commands/apply.js';
import { editProject, setProperty } from './commands/edit.js';
import { describeTypes, doctor, showProject, validateSpec } from './commands/info.js';
import { createProject } from './commands/new.js';
import { installSkill } from './commands/skill.js';
import { SpecError } from './spec/normalize.js';
import { SPEC_FILE, UsageError, findProject, readSpecInput } from './spec/store.js';

const HELP = `Jardal Builder ${VERSION} — full-stack apps from a small spec (API + web + mobile).

Create
  jardal new <name> [--example clinic|store|school] [--from spec.json|-]
             [--language en|es] [--targets api,web,mobile] [--title T] [--install] [--no-git]

Change (your custom code is kept)
  jardal add section <name> [--label L] [--icon I]
  jardal add module <name> <field>... [--section S] [--label L] [--singular L] [--icon I]
  jardal add field <module> <field>...
  jardal remove section|module|field <names>... [--cascade]
  jardal rename section|module|field [module] <old> <new> [--label L]
  jardal move section|module|field [module] <name> [--section S] [--position N]
  jardal set title|language|targets|logo <value>
  jardal apply [spec.json|-]          regenerate from jardal.json, or replace it

Inspect
  jardal show                         modules and fields, compact
  jardal types                        field types, flags and icons
  jardal validate [spec.json|-]
  jardal doctor

Agents
  jardal skill install [--project]    teach Claude Code, Codex and others to use Jardal

Fields: name:type[:flag|key=value]...   title:string:required   price:number:min=0
        owner:ref=user:required         doctor:ref=doctors.name  'status:string=open|closed'

Options: --dir D  --json  --dry-run  --force  --verbose  --help  --version
Exit codes: 0 done, 1 error, 2 invalid input, 3 done with merge conflicts.`;

const OPTIONS = {
  ...Object.fromEntries(['from', 'example', 'language', 'targets', 'title', 'dir', 'section', 'label', 'singular', 'icon', 'position']
    .map(name => [name, { type: 'string' }])),
  ...Object.fromEntries(['dry-run', 'force', 'cascade', 'no-git', 'install', 'json', 'verbose', 'project']
    .map(name => [name, { type: 'boolean' }])),
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' }
};

async function apply([source], flags) {
  const projectDir = await findProject(flags.dir ?? '.');
  const input = await readSpecInput(source ?? path.join(projectDir, SPEC_FILE));
  const result = await applySpec(projectDir, input, { dryRun: flags['dry-run'], force: flags.force });
  return summarize(result, { verbose: flags.verbose, dryRun: flags['dry-run'] });
}

const COMMANDS = {
  new: ([name], flags) => createProject(name, flags),
  apply,
  add: (args, flags) => editProject('add', args, flags),
  remove: (args, flags) => editProject('remove', args, flags),
  rename: (args, flags) => editProject('rename', args, flags),
  move: (args, flags) => editProject('move', args, flags),
  set: setProperty,
  show: (args, flags) => showProject(flags),
  types: () => describeTypes(),
  validate: ([source], flags) => validateSpec(source, flags),
  doctor: (args, flags) => doctor(flags),
  skill: installSkill
};

const FILE_HINTS = {
  mergedFiles: 'Your edits were merged with the new code:',
  keptFiles: 'Kept your edited version:',
  orphanedFiles: 'No longer generated but edited by you, so left in place (port or delete):',
  conflictsFiles: 'CONFLICTS — yours was kept; merge the .jardal-new file next to each, then delete it:',
  createdFiles: 'Created:',
  updatedFiles: 'Updated:',
  deletedFiles: 'Deleted:'
};

function describe(result) {
  if (result.text !== undefined) return result.text;
  const counts = Object.entries(result.files).filter(([, n]) => n).map(([kind, n]) => `${n} ${kind}`).join(', ');
  const lines = [`${result.dryRun ? '[dry run] ' : '✔ '}${result.project}: ${result.modules} modules — ${counts || 'no file changes'}`];
  if (result.directory) lines.push(`  in ${result.directory}`);
  for (const [key, hint] of Object.entries(FILE_HINTS)) {
    if (result[key]) lines.push(hint, ...result[key].map(file => `  ${file}`));
  }
  for (const note of result.notes ?? []) lines.push(`note: ${note}`);
  for (const warning of result.warnings ?? []) lines.push(`warning ${warning.path}: ${warning.message}`);
  if (result.next) lines.push('Next:', ...result.next.map(step => `  ${step}`));
  return lines.join('\n');
}

export async function main(argv) {
  const json = argv.includes('--json');
  try {
    let parsed;
    try {
      parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true });
    } catch (error) {
      throw new UsageError(`${error.message.split('. ')[0]}. Run "jardal --help".`);
    }
    const { values: flags, positionals: [command, ...args] } = parsed;
    if (flags.version) {
      console.log(VERSION);
      return 0;
    }
    if (flags.help || !command || command === 'help') {
      console.log(HELP);
      return 0;
    }
    if (!Object.hasOwn(COMMANDS, command)) throw new UsageError(`Unknown command "${command}". Run "jardal --help".`);

    const result = await COMMANDS[command](args, flags);
    const exitCode = result.exitCode ?? (result.conflictsFiles ? 3 : 0);
    if (flags.json) {
      const { text, exitCode: _, data, ...rest } = result;
      console.log(JSON.stringify({ ok: exitCode === 0, ...(data ?? rest) }));
    } else {
      console.log(describe(result));
    }
    return exitCode;
  } catch (error) {
    const invalid = error instanceof SpecError || error instanceof UsageError;
    if (json) {
      console.log(JSON.stringify({ ok: false, error: { message: error.message, ...(error.errors && { details: error.errors }) } }));
    } else if (invalid) {
      console.error(`✘ ${error.message}`);
    } else {
      console.error(error.stack ?? String(error));
    }
    return invalid ? 2 : 1;
  }
}
