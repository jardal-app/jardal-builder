import {
  BUILTIN_REFS, LABEL_PATTERN, RESERVED_FIELDS, RESERVED_MODULES, RESERVED_SECTIONS,
  SLUG_PATTERN, toLabel, toPascal, toSlug
} from './naming.js';
import { COMMON_PROPS, FIELD_TYPES, normalizeType, parseFieldShorthand } from './field-types.js';
import { ICONS, resolveIcon } from './icons.js';

export const SPEC_VERSION = 1;
export const SCHEMA_URL = 'https://raw.githubusercontent.com/jardal-app/jardal-builder/main/schema/jardal.schema.json';
export const LANGUAGES = ['en', 'es'];
export const TARGETS = ['api', 'web', 'mobile'];

const DISPLAYABLE = new Set(['string', 'text', 'number', 'date', 'datetime', 'time']);
const WIDGETS = ['select', 'autocomplete'];
const FORMATS = ['email', 'phone', 'url'];
const TRANSFORMS = ['uppercase', 'lowercase'];

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export class SpecError extends Error {
  constructor(errors) {
    super(errors.map(e => `${e.path}: ${e.message}${e.hint ? ` (${e.hint})` : ''}`).join('\n'));
    this.name = 'SpecError';
    this.errors = errors;
  }
}

/** Turns any accepted input into the canonical spec, collecting every problem at once. */
export function normalizeSpec(input) {
  const errors = [];
  const warnings = [];
  const fail = (path, message, hint) => errors.push({ path, message, ...(hint && { hint }) });
  const warn = (path, message) => warnings.push({ path, message });

  if (!isObject(input)) {
    fail('$', 'The spec must be a JSON object');
    return { spec: null, errors, warnings };
  }

  const known = ['$schema', 'version', 'name', 'title', 'language', 'targets', 'logo', 'sections', 'modules'];
  for (const key of Object.keys(input)) if (!known.includes(key)) warn(`$.${key}`, 'Unknown property, ignored');

  if (input.version !== undefined && input.version !== SPEC_VERSION) {
    fail('$.version', `Unsupported spec version ${input.version}`, `this CLI understands version ${SPEC_VERSION}`);
  }

  const name = toSlug(input.name ?? '');
  if (!SLUG_PATTERN.test(name)) fail('$.name', 'A project name is required', 'letters, digits and "_", starting with a letter');

  const label = (value, fallback, path) => {
    const text = String(value ?? fallback).trim();
    if (!LABEL_PATTERN.test(text)) {
      fail(path, `Invalid label "${text}"`, 'max 60 characters without quotes, backslashes or <>{}; use ’ for apostrophes');
    }
    return text;
  };

  const icon = (value, fallback, path) => {
    if (value === undefined || value === '') return fallback;
    const key = resolveIcon(value, null);
    if (key) return key;
    warn(path, `Unknown icon "${value}", using "${fallback}". Available: ${Object.keys(ICONS).join(', ')}`);
    return fallback;
  };

  const language = input.language ?? 'en';
  if (!LANGUAGES.includes(language)) fail('$.language', `Unsupported language "${language}"`, LANGUAGES.join(' | '));

  let targets = input.targets ?? TARGETS;
  if (typeof targets === 'string') targets = targets.split(',').map(t => t.trim()).filter(Boolean);
  if (!Array.isArray(targets) || !targets.length || targets.some(t => !TARGETS.includes(t))) {
    fail('$.targets', 'Invalid targets', `any of ${TARGETS.join(', ')}`);
    targets = TARGETS;
  }
  targets = TARGETS.filter(t => t === 'api' || targets.includes(t));

  const rawSections = [...(Array.isArray(input.sections) ? input.sections : [])];
  if (input.sections !== undefined && !Array.isArray(input.sections)) fail('$.sections', 'Must be an array');
  if (Array.isArray(input.modules) && input.modules.length) {
    rawSections.push({ name: 'main', label: language === 'es' ? 'Principal' : 'Main', modules: input.modules });
  }

  const unknown = (source, known, path) => {
    for (const key of Object.keys(source)) if (!known.includes(key)) warn(`${path}.${key}`, 'Unknown property, ignored');
  };

  const sectionNames = new Set();
  const moduleNames = new Set();
  const pascalNames = new Set();

  const sections = rawSections.map((rawSection, s) => {
    const path = `$.sections[${s}]`;
    const source = isObject(rawSection) ? rawSection : {};
    if (!isObject(rawSection)) fail(path, 'A section must be an object');
    unknown(source, ['name', 'label', 'icon', 'modules'], path);

    const sectionName = toSlug(source.name ?? '');
    if (!SLUG_PATTERN.test(sectionName)) fail(`${path}.name`, 'A section name is required');
    else if (RESERVED_SECTIONS.has(sectionName)) fail(`${path}.name`, `"${sectionName}" is reserved`, 'pick another name');
    else if (sectionNames.has(sectionName)) fail(`${path}.name`, `Duplicate section "${sectionName}"`);
    sectionNames.add(sectionName);

    const modules = (Array.isArray(source.modules) ? source.modules : []).map((rawModule, m) =>
      normalizeModule(rawModule, `${path}.modules[${m}]`)
    );

    return {
      name: sectionName,
      label: label(source.label, toLabel(sectionName || 'section'), `${path}.label`),
      icon: icon(source.icon, 'folder', `${path}.icon`),
      modules
    };
  });

  function normalizeModule(rawModule, path) {
    const source = isObject(rawModule) ? rawModule : {};
    if (!isObject(rawModule)) fail(path, 'A module must be an object');
    unknown(source, ['name', 'label', 'singular', 'icon', 'fields'], path);

    const moduleName = toSlug(source.name ?? '');
    if (!SLUG_PATTERN.test(moduleName)) fail(`${path}.name`, 'A module name is required');
    else if (/_(entity|model)$/.test(moduleName)) fail(`${path}.name`, 'Module names cannot end in "_entity" or "_model"');
    else if (RESERVED_MODULES.has(moduleName)) {
      fail(`${path}.name`, `"${moduleName}" is reserved`, BUILTIN_REFS[moduleName]
        ? `users and groups are built in; use a ref field with "ref": "${moduleName}"`
        : 'pick a more specific name');
    } else if (moduleNames.has(moduleName) || pascalNames.has(toPascal(moduleName))) {
      fail(`${path}.name`, `Duplicate module "${moduleName}"`, 'module names are unique across sections');
    }
    moduleNames.add(moduleName);
    pascalNames.add(toPascal(moduleName));

    const rawFields = Array.isArray(source.fields) ? source.fields : [];
    if (!rawFields.length) fail(`${path}.fields`, `Module "${moduleName}" needs at least one field`);

    const fieldNames = new Set();
    const fields = rawFields.map((rawField, f) => {
      const field = normalizeField(rawField, `${path}.fields[${f}]`);
      if (fieldNames.has(field.name)) fail(`${path}.fields[${f}].name`, `Duplicate field "${field.name}"`);
      fieldNames.add(field.name);
      return field;
    });

    const moduleLabel = label(source.label, toLabel(moduleName || 'module'), `${path}.label`);
    return {
      name: moduleName,
      label: moduleLabel,
      singular: label(source.singular, moduleLabel, `${path}.singular`),
      icon: icon(source.icon, 'document', `${path}.icon`),
      fields
    };
  }

  function normalizeField(rawField, path) {
    let source = rawField;
    if (typeof rawField === 'string') {
      try {
        source = parseFieldShorthand(rawField);
      } catch (error) {
        fail(path, error.message);
        source = { name: rawField.split(':')[0] };
      }
    }
    if (!isObject(source)) {
      fail(path, 'A field must be an object or a "name:type:flags" string');
      source = {};
    }

    const fieldName = toSlug(source.name ?? '');
    if (!SLUG_PATTERN.test(fieldName)) fail(`${path}.name`, 'A field name is required');
    else if (RESERVED_FIELDS.has(fieldName)) {
      fail(`${path}.name`, `"${fieldName}" is reserved`, 'createdAt, updatedAt and last_user are added automatically');
    }

    const { type, extra } = normalizeType(source.type);
    if (!type) {
      fail(`${path}.type`, `Unknown type "${source.type}"`, Object.keys(FIELD_TYPES).join(' | '));
      return { name: fieldName, type: 'string', label: toLabel(fieldName || 'field') };
    }

    const merged = { ...extra, ...source };
    const allowed = [...COMMON_PROPS, ...FIELD_TYPES[type].props];
    for (const key of Object.keys(source)) {
      // A string with options is always a dropdown, so asking for one is not a mistake.
      if (!allowed.includes(key) && !(key === 'widget' && type === 'string')) warn(`${path}.${key}`, `Not used by type "${type}", ignored`);
    }

    const text = String(merged.label ?? toLabel(fieldName || 'field')).trim();
    if (!text || text.length > 80 || /[\r\n]/.test(text)) fail(`${path}.label`, 'Labels are one line of 1 to 80 characters');

    const field = { name: fieldName, type, label: text };
    for (const key of allowed) {
      if (['name', 'type', 'label'].includes(key)) continue;
      const value = merged[key];
      const meaningfulFalse = key === 'default' || key === 'list' || key === 'resizeImages';
      if (value === undefined || value === null || value === '' || (value === false && !meaningfulFalse)) continue;
      field[key] = value;
    }
    checkField(field, path);
    return field;
  }

  function checkField(field, path) {
    const bad = (key, message, hint) => fail(`${path}.${key}`, message, hint);

    if (field.options !== undefined) {
      if (typeof field.options === 'string') field.options = field.options.split('|').map(o => o.trim()).filter(Boolean);
      const valid = Array.isArray(field.options) && field.options.length &&
        field.options.every(o => typeof o === 'string' && o.trim()) &&
        new Set(field.options).size === field.options.length;
      if (!valid) bad('options', 'Options must be a non-empty list of unique strings');
    }
    if (field.multiple && field.type === 'string' && !field.options) {
      bad('multiple', 'A multiple string needs "options"', 'or model it as a ref to another module');
    }
    if (field.widget && !WIDGETS.includes(field.widget)) bad('widget', `Unknown widget "${field.widget}"`, WIDGETS.join(' | '));
    if (field.format && !FORMATS.includes(field.format)) bad('format', `Unknown format "${field.format}"`, FORMATS.join(' | '));
    if (field.transform && !TRANSFORMS.includes(field.transform)) bad('transform', `Unknown transform "${field.transform}"`, TRANSFORMS.join(' | '));
    if (field.type === 'ref') {
      if (!field.ref) bad('ref', 'A ref field needs "ref"', 'a module name, "user" or "group"');
      else field.ref = toSlug(field.ref);
      if (field.display) field.display = toSlug(field.display);
    }
    for (const key of ['minLength', 'maxLength', 'maxFiles', 'maxSizeMB', 'maxImageSizeMB', 'step', 'latitude', 'longitude']) {
      if (field[key] !== undefined && !Number.isFinite(Number(field[key]))) bad(key, 'Must be a number');
      else if (field[key] !== undefined) field[key] = Number(field[key]);
    }
    if (field.type === 'number') {
      for (const key of ['min', 'max', 'default']) {
        if (field[key] !== undefined && !Number.isFinite(Number(field[key]))) bad(key, 'Must be a number');
        else if (field[key] !== undefined) field[key] = Number(field[key]);
      }
    }
    if (field.type === 'boolean' && field.default !== undefined) field.default = field.default === true || field.default === 'true';
    if (field.options && field.default !== undefined) {
      const values = [].concat(field.default);
      if (values.some(v => !field.options.includes(v))) bad('default', 'The default must be one of the options');
      field.default = field.multiple ? values : values[0];
    }
    if (field.accept !== undefined) field.accept = String(field.accept);
    for (const key of ['trueLabel', 'falseLabel', 'placeholder']) {
      if (field[key] !== undefined) field[key] = String(field[key]);
    }
  }

  // Refs are checked once every module is known.
  const byName = new Map(sections.flatMap(s => s.modules).map(m => [m.name, m]));
  sections.forEach((section, s) => section.modules.forEach((module, m) => module.fields.forEach((field, f) => {
    if (field.type !== 'ref' || !field.ref) return;
    const path = `$.sections[${s}].modules[${m}].fields[${f}]`;
    const builtin = BUILTIN_REFS[field.ref];
    const target = byName.get(field.ref);
    if (!builtin && !target) {
      fail(`${path}.ref`, `Unknown module "${field.ref}"`, `known: ${[...byName.keys(), ...Object.keys(BUILTIN_REFS)].join(', ')}`);
      return;
    }
    if (builtin) {
      if (field.embed) fail(`${path}.embed`, 'Users and groups cannot be embedded');
      if (field.display && !builtin.fields.includes(field.display)) {
        fail(`${path}.display`, `"${field.ref}" has no field "${field.display}"`, builtin.fields.join(' | '));
      }
      return;
    }
    if (field.display) {
      const shown = target.fields.find(x => x.name === field.display);
      if (!shown) fail(`${path}.display`, `"${field.ref}" has no field "${field.display}"`, target.fields.map(x => x.name).join(' | '));
      else if (!DISPLAYABLE.has(shown.type)) fail(`${path}.display`, `Field "${field.display}" (${shown.type}) cannot be used as a label`);
    } else if (!target.fields.some(x => DISPLAYABLE.has(x.type))) {
      fail(`${path}.ref`, `"${field.ref}" has no text field to show in lists`, `add a string field to "${field.ref}"`);
    }
  })));

  const spec = {
    $schema: input.$schema ?? SCHEMA_URL,
    version: SPEC_VERSION,
    name,
    title: label(input.title, toLabel(name || 'project'), '$.title'),
    language,
    targets,
    ...(input.logo && { logo: String(input.logo) }),
    sections
  };
  return { spec, errors, warnings };
}

export function parseSpec(input) {
  const result = normalizeSpec(input);
  if (result.errors.length) throw new SpecError(result.errors);
  return result;
}

const LIST_BY_DEFAULT = new Set(['string', 'number', 'boolean', 'date', 'datetime', 'time', 'ref']);

/** Expands a canonical spec into the model the engine renders, with every default applied. */
export function resolveModel(spec) {
  const sections = spec.sections.map(section => ({
    name: section.name,
    label: section.label,
    icon: section.icon,
    modules: section.modules.map(module => {
      const explicit = module.fields.some(f => f.list !== undefined);
      let automatic = 0;
      return {
        name: module.name,
        pascal: toPascal(module.name),
        label: module.label,
        singular: module.singular,
        icon: module.icon,
        section: section.name,
        fields: module.fields.map(field => ({
          ...field,
          list: explicit ? field.list === true : LIST_BY_DEFAULT.has(field.type) && ++automatic <= 5,
          required: field.required === true,
          multiple: field.type === 'file' ? (field.maxFiles ?? 1) > 1 : field.multiple === true
        }))
      };
    })
  }));

  const modules = sections.flatMap(s => s.modules);
  const byName = new Map(modules.map(m => [m.name, m]));

  for (const field of modules.flatMap(m => m.fields)) {
    if (field.type !== 'ref') continue;
    const builtin = BUILTIN_REFS[field.ref];
    const target = byName.get(field.ref);
    field.target = builtin
      ? { name: field.ref, pascal: builtin.pascal, builtin: true }
      : { name: target.name, pascal: target.pascal, builtin: false };
    field.display ??= builtin
      ? builtin.display
      : (target.fields.find(f => f.type === 'string') ?? target.fields.find(f => DISPLAYABLE.has(f.type))).name;
    field.widget ??= 'autocomplete';
  }

  return {
    name: spec.name,
    title: spec.title,
    language: spec.language,
    targets: spec.targets,
    logo: spec.logo,
    sections,
    modules
  };
}
