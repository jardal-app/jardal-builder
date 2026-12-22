import { copyFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseFieldShorthand } from '../spec/field-types.js';
import { toSlug } from '../spec/naming.js';
import { UsageError, findProject, loadSpec } from '../spec/store.js';
import { applySpec, summarize } from './apply.js';

const sectionsOf = spec => spec.sections;
const modulesOf = spec => sectionsOf(spec).flatMap(s => s.modules);
const names = list => list.map(item => item.name).join(', ') || 'none';

function findSection(spec, name) {
  const section = sectionsOf(spec).find(s => s.name === toSlug(name ?? ''));
  if (!section) throw new UsageError(`No section "${name}". Sections: ${names(sectionsOf(spec))}`);
  return section;
}

function findModule(spec, name) {
  const module = modulesOf(spec).find(m => m.name === toSlug(name ?? ''));
  if (!module) throw new UsageError(`No module "${name}". Modules: ${names(modulesOf(spec))}`);
  return module;
}

function findField(module, name) {
  const field = module.fields.find(f => f.name === toSlug(name ?? ''));
  if (!field) throw new UsageError(`Module "${module.name}" has no field "${name}". Fields: ${names(module.fields)}`);
  return field;
}

const parseFields = args => args.map(arg => {
  try {
    return parseFieldShorthand(arg);
  } catch (error) {
    throw new UsageError(error.message);
  }
});

const refsTo = (spec, target) => modulesOf(spec)
  .filter(m => m.name !== target)
  .flatMap(m => m.fields.filter(f => f.type === 'ref' && f.ref === target).map(f => ({ module: m, field: f })));

function place(list, item, position) {
  const index = list.indexOf(item);
  const to = Math.min(Math.max(Number(position) - 1, 0), list.length - 1);
  if (!Number.isInteger(to)) throw new UsageError('--position must be a number starting at 1');
  list.splice(index, 1);
  list.splice(to, 0, item);
}

const presentation = flags => ({
  ...(flags.label && { label: flags.label }),
  ...(flags.singular && { singular: flags.singular }),
  ...(flags.icon && { icon: flags.icon })
});

function targetSection(spec, flags) {
  if (flags.section) {
    const name = toSlug(flags.section);
    let section = spec.sections.find(s => s.name === name);
    if (!section) spec.sections.push(section = { name: flags.section, modules: [] });
    return section;
  }
  if (spec.sections.length === 1) return spec.sections[0];
  if (!spec.sections.length) {
    spec.sections.push({ name: 'main', label: spec.language === 'es' ? 'Principal' : 'Main', modules: [] });
    return spec.sections[0];
  }
  throw new UsageError(`Choose --section. Sections: ${names(spec.sections)}`);
}

const DATA_NOTE = 'Records already stored keep their old keys; migrate them if this database has data.';

const EDITS = {
  add: {
    section(spec, [name], flags) {
      if (!name) throw new UsageError('Usage: jardal add section <name> [--label L] [--icon I]');
      spec.sections.push({ name, ...presentation(flags), modules: [] });
    },
    module(spec, [name, ...fields], flags) {
      if (!name || !fields.length) throw new UsageError('Usage: jardal add module <name> <field:type:flags>... [--section S]');
      targetSection(spec, flags).modules.push({ name, ...presentation(flags), fields: parseFields(fields) });
    },
    field(spec, [moduleName, ...fields]) {
      if (!moduleName || !fields.length) throw new UsageError('Usage: jardal add field <module> <field:type:flags>...');
      findModule(spec, moduleName).fields.push(...parseFields(fields));
    }
  },
  remove: {
    section(spec, [name], flags) {
      const section = findSection(spec, name);
      if (section.modules.length && !flags.cascade) {
        throw new UsageError(`Section "${section.name}" has modules (${names(section.modules)}). Move them or pass --cascade.`);
      }
      for (const module of [...section.modules]) EDITS.remove.module(spec, [module.name], flags);
      spec.sections.splice(spec.sections.indexOf(section), 1);
    },
    module(spec, [name], flags) {
      const module = findModule(spec, name);
      const refs = refsTo(spec, module.name);
      if (refs.length && !flags.cascade) {
        const list = refs.map(r => `${r.module.name}.${r.field.name}`).join(', ');
        throw new UsageError(`"${module.name}" is referenced by ${list}. Remove those fields first or pass --cascade.`);
      }
      for (const { module: owner, field } of refs) owner.fields.splice(owner.fields.indexOf(field), 1);
      for (const section of spec.sections) {
        const index = section.modules.indexOf(module);
        if (index >= 0) section.modules.splice(index, 1);
      }
    },
    field(spec, [moduleName, ...fields]) {
      const module = findModule(spec, moduleName);
      if (!fields.length) throw new UsageError('Usage: jardal remove field <module> <field>...');
      for (const name of fields) module.fields.splice(module.fields.indexOf(findField(module, name)), 1);
    }
  },
  rename: {
    section(spec, [from, to]) {
      if (!to) throw new UsageError('Usage: jardal rename section <old> <new>');
      const section = findSection(spec, from);
      section.name = to;
      delete section.label;
    },
    module(spec, [from, to], flags, notes) {
      if (!to) throw new UsageError('Usage: jardal rename module <old> <new> [--label L]');
      const module = findModule(spec, from);
      const renamed = toSlug(to);
      for (const { field } of refsTo(spec, module.name)) field.ref = renamed;
      for (const field of module.fields) if (field.ref === module.name) field.ref = renamed;
      module.name = renamed;
      delete module.label;
      delete module.singular;
      Object.assign(module, presentation(flags));
      notes.push(DATA_NOTE, 'Permissions were renamed with the module: grant them again to users and groups.');
    },
    field(spec, [moduleName, from, to], flags, notes) {
      if (!to) throw new UsageError('Usage: jardal rename field <module> <old> <new> [--label L]');
      const module = findModule(spec, moduleName);
      const field = findField(module, from);
      const renamed = toSlug(to);
      for (const owner of modulesOf(spec)) {
        for (const other of owner.fields) if (other.ref === module.name && other.display === field.name) other.display = renamed;
      }
      field.name = renamed;
      delete field.label;
      Object.assign(field, presentation(flags));
      notes.push(DATA_NOTE);
    }
  },
  move: {
    section(spec, [name], flags) {
      if (!flags.position) throw new UsageError('Usage: jardal move section <name> --position N');
      place(spec.sections, findSection(spec, name), flags.position);
    },
    module(spec, [name], flags) {
      const module = findModule(spec, name);
      if (!flags.section && !flags.position) throw new UsageError('Usage: jardal move module <name> [--section S] [--position N]');
      let section = spec.sections.find(s => s.modules.includes(module));
      if (flags.section) {
        section.modules.splice(section.modules.indexOf(module), 1);
        section = targetSection(spec, flags);
        section.modules.push(module);
      }
      if (flags.position) place(section.modules, module, flags.position);
    },
    field(spec, [moduleName, name], flags) {
      if (!flags.position) throw new UsageError('Usage: jardal move field <module> <field> --position N');
      const module = findModule(spec, moduleName);
      place(module.fields, findField(module, name), flags.position);
    }
  }
};

async function commit(projectDir, spec, flags, notes = []) {
  const result = await applySpec(projectDir, spec, { dryRun: flags['dry-run'], force: flags.force });
  return {
    ...summarize(result, { verbose: flags.verbose, dryRun: flags['dry-run'] }),
    ...(notes.length && { notes })
  };
}

export async function editProject(action, [kind, ...args], flags) {
  const edit = EDITS[action][kind];
  if (!edit) throw new UsageError(`Usage: jardal ${action} <${Object.keys(EDITS[action]).join('|')}> ...`);
  const projectDir = await findProject(flags.dir ?? '.');
  const { spec } = await loadSpec(projectDir);
  const notes = [];
  edit(spec, args, flags, notes);
  return commit(projectDir, spec, flags, notes);
}

export async function setProperty([key, value], flags) {
  const settable = ['title', 'language', 'targets', 'logo'];
  if (!settable.includes(key) || !value) throw new UsageError(`Usage: jardal set <${settable.join('|')}> <value>`);
  const projectDir = await findProject(flags.dir ?? '.');
  const { spec } = await loadSpec(projectDir);
  if (key !== 'logo') return commit(projectDir, { ...spec, [key]: value }, flags);

  const source = path.resolve(value);
  const header = (await readFile(source)).subarray(0, 8).toString('hex');
  if (header !== '89504e470d0a1a0a') throw new UsageError('The logo must be a PNG file.');
  const logo = 'assets/logo.png';
  if (!flags['dry-run'] && source !== path.join(projectDir, logo)) {
    await mkdir(path.join(projectDir, 'assets'), { recursive: true });
    await copyFile(source, path.join(projectDir, logo));
  }
  return commit(projectDir, { ...spec, logo }, flags);
}
