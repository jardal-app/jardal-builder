import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fill } from './template.js';
import { apiModuleSlots, apiPermissions, apiRegistry } from './api.js';
import { webMenu, webModuleSlots, webReducers, webRoutes, webTranslations } from './web.js';
import { mobileMenu, mobileModuleSlots, mobileRoutes } from './mobile.js';
import { builtinModules, passwordFragments } from './builtins.js';
import { composeFile } from './compose.js';
import { resolveModel } from '../spec/normalize.js';

export const PACKAGE_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TEMPLATES = path.join(PACKAGE_ROOT, 'templates');
const SKILL = path.join(PACKAGE_ROOT, 'skills', 'jardal-builder');
const SKILL_TARGETS = ['.agents/skills/jardal-builder', '.claude/skills/jardal-builder'];

const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf)$/i;
// npm drops dotfiles such as .gitignore from published packages, so templates use "_".
const DOTFILES = { _gitignore: '.gitignore', _dockerignore: '.dockerignore', '_env.example': '.env.example', _env: '.env' };
// Written when the project is created and never touched again.
const SCAFFOLD_ONCE = /(^|\/)(package-lock\.json|\.env|README\.md)$/;
const LEFTOVER = /__T_\w+?__|@slot:\w+|__(Module|module|section|ModuleLabel|LANG|LOCALE|APP_TITLE|APP_NAME|APP_ID)__/;

async function listFiles(directory, prefix = '') {
  const entries = await readdir(path.join(directory, prefix), { withFileTypes: true });
  const nested = await Promise.all(entries.map(entry => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(directory, relative) : [relative];
  }));
  return nested.flat().sort();
}

const outputName = relative => {
  const name = path.posix.basename(relative);
  return name in DOTFILES ? relative.slice(0, -name.length) + DOTFILES[name] : relative;
};

export async function loadDictionary(language) {
  const entries = JSON.parse(await readFile(path.join(TEMPLATES, 'dictionary.json'), 'utf8'));
  return Object.fromEntries(Object.entries(entries).map(([key, value]) => [key, value[language]]));
}

function baseValues(model) {
  return {
    LANG: model.language,
    LOCALE: model.language === 'es' ? 'es-ES' : 'en-US',
    APP_TITLE: model.title,
    APP_NAME: model.name,
    APP_ID: `com.example.${model.name.replaceAll('_', '')}`
  };
}

/**
 * Renders a canonical spec into the complete project: a Map of relative path to
 * `{ content, once }`. Same spec, same generator version, same bytes.
 */
export async function render(spec, { projectDir } = {}) {
  const model = resolveModel(spec);
  const dictionary = await loadDictionary(model.language);
  const values = baseValues(model);
  const files = new Map();

  const add = (file, content) => {
    if (typeof content === 'string') {
      const left = LEFTOVER.exec(content);
      if (left) throw new Error(`Unfilled "${left[0]}" in ${file}`);
    }
    files.set(file, { content, once: SCAFFOLD_ONCE.test(file) });
  };

  const addTree = async (source, destination, context) => {
    for (const relative of await listFiles(source)) {
      const buffer = await readFile(path.join(source, relative));
      const name = outputName(relative)
        .replaceAll('__Module__', context.values.Module)
        .replaceAll('__module__', context.values.module);
      const target = destination ? `${destination}/${name}` : name;
      if (BINARY.test(relative) || relative.endsWith('package-lock.json')) add(target, buffer);
      else add(target, fill(buffer.toString('utf8'), { values: context.values, slots: context.slots?.[relative], dictionary }));
    }
  };

  const generated = (file, content) => add(file, fill(content, { values, dictionary }));

  await addTree(path.join(TEMPLATES, 'root'), '', { values });
  for (const target of model.targets) {
    await addTree(path.join(TEMPLATES, target), target, { values });
    if (target !== 'api') await addTree(path.join(TEMPLATES, 'common'), target, { values });
  }
  for (const destination of SKILL_TARGETS) {
    // Copied verbatim: the skill is documentation, not a template.
    for (const relative of await listFiles(SKILL)) {
      files.set(`${destination}/${relative}`, { content: await readFile(path.join(SKILL, relative), 'utf8'), once: false });
    }
  }

  const valuesFor = module => ({
    ...values,
    Module: module.pascal,
    module: module.name,
    section: module.section,
    ModuleLabel: module.label
  });
  const webFeature = module => `web/src/features/Private/${module.section}/${module.name}`;

  // The data layer is the same for web and mobile; only the pages differ.
  const addScreens = async (target, directory, moduleValues, slots) => {
    await addTree(path.join(TEMPLATES, 'module', 'shared', 'api'), `${directory}/api`, {
      values: moduleValues,
      slots: { 'index.jsx': slots['api/index.jsx'] }
    });
    if (target === 'web') {
      await addTree(path.join(TEMPLATES, 'module', 'shared', 'store'), `${directory}/store`, { values: moduleValues });
    }
    await addTree(path.join(TEMPLATES, 'module', target), directory, { values: moduleValues, slots });
  };

  const admin = model.targets.includes('web') ? builtinModules(model.language) : [];
  const password = passwordFragments(model.language);
  for (const module of admin) {
    await addScreens('web', webFeature(module), valuesFor(module), webModuleSlots(module, module.name === 'user' ? password : {}));
  }

  const byName = new Map(model.modules.map(m => [m.name, m]));
  for (const module of model.modules) {
    const moduleValues = valuesFor(module);
    await addTree(path.join(TEMPLATES, 'module', 'api'), `api/modules/${module.name}`, {
      values: moduleValues,
      slots: apiModuleSlots(module, byName)
    });
    if (model.targets.includes('web')) {
      await addScreens('web', webFeature(module), moduleValues, webModuleSlots(module));
    }
    if (model.targets.includes('mobile')) {
      const directory = `mobile/src/features/Private/${module.section}/${module.name}`;
      await addScreens('mobile', directory, moduleValues, mobileModuleSlots(module));
    }
  }

  generated('api/modules/index.generated.js', apiRegistry(model.modules));
  generated('api/modules/permissions.generated.js', apiPermissions(model.modules));
  if (model.targets.includes('web')) {
    generated('web/src/app/router/modules.generated.jsx', webRoutes([...admin, ...model.modules]));
    generated('web/src/app/router/menu.generated.js', webMenu(model.sections));
    generated('web/src/app/store/modules.generated.js', webReducers([...admin, ...model.modules]));
    add('web/src/shared/language/modules.generated.json', webTranslations(model.sections, admin, password.label));
  }
  if (model.targets.includes('mobile')) {
    generated('mobile/src/features/Private/modules.generated.jsx', mobileRoutes(model.modules));
    generated('mobile/src/shared/components/Menu/menu.generated.js', mobileMenu(model.sections));
  }
  add('docker-compose.yml', composeFile(model));

  if (model.logo && projectDir) {
    const logo = await readFile(path.resolve(projectDir, model.logo));
    for (const target of model.targets.filter(t => t !== 'api')) {
      add(`${target}/public/logo.png`, logo);
      add(`${target}/src/assets/logo.png`, logo);
    }
  }

  return new Map([...files].sort(([a], [b]) => (a < b ? -1 : 1)));
}
