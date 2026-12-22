import { lit } from './template.js';

// Expressions shared by the web and mobile generators.

export const jsString = value => `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
export const optionsOf = field => `[${field.options.map(jsString).join(', ')}]`;
export const variable = name => name.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
export const optionsName = field => `${variable(field.target.name)}Options`;
export const isForeign = field => field.type === 'ref' && !field.embed;

export const wide = field =>
  field.type === 'file' || field.type === 'location' || field.type === 'text' || (field.multiple && field.type !== 'string');

/** Plain-text expression for a field read from `source`; `words` holds the yes/no expressions. */
export function textValue(field, source, words) {
  const value = `${source}?.${field.name}`;
  switch (field.type) {
    case 'ref':
      return field.multiple ? `formatList(${value}, '${field.display}')` : `${value}?.${field.display}`;
    case 'boolean': {
      const yes = field.trueLabel ? lit(field.trueLabel) : words.yes;
      const no = field.falseLabel ? lit(field.falseLabel) : words.no;
      return `${value} ? ${yes} : ${no}`;
    }
    case 'date':
      return `formatDate(${value})`;
    case 'datetime':
      return `formatDateTime(${value})`;
    case 'file':
      return `formatList(${value}, 'url')`;
    case 'location':
      return `formatList([${value}?.latitude, ${value}?.longitude])`;
    default:
      return field.multiple ? `formatList(${value})` : value;
  }
}

export function initialValue(field) {
  if (field.type === 'file') return '[]';
  if (field.type === 'location') return "{ latitude: '', longitude: '' }";
  if (field.multiple) return field.default ? `[${[].concat(field.default).map(jsString).join(', ')}]` : '[]';
  if (field.type === 'boolean') return String(field.default === true);
  if (field.type === 'ref') return "''";
  if (field.default === 'now') return { date: 'today()', datetime: 'nowDateTime()', time: 'nowTime()' }[field.type] ?? "''";
  if (field.default === undefined) return "''";
  return field.type === 'number' ? String(field.default) : jsString(field.default);
}

/** Statement that adapts a stored value to what the form input expects. */
export function convertRead(field) {
  const value = `update.${field.name}`;
  if (field.type === 'date') return `${value} = toDateInput(${value});`;
  if (field.type === 'datetime') return `${value} = toDateTimeInput(${value});`;
  if (field.type === 'location') return `${value} = { latitude: '', longitude: '', ...${value} };`;
  return '';
}

export function fieldTargets(module) {
  return [...new Map(module.fields.filter(f => f.type === 'ref').map(f => [f.target.name, f])).values()];
}

export function apiSlots(module) {
  const targets = fieldTargets(module).map(f => f.target);
  return {
    foreignFetchers: targets.map(target => [
      `export async function fetch${target.pascal}Options() {`,
      '  try {',
      `    const { data } = await client.post('/${target.name}/list');`,
      '    return Array.isArray(data?.list) ? data.list : [];',
      '  } catch {',
      '    return [];',
      '  }',
      '}',
      ''
    ].join('\n')),
    foreignExports: targets.map(target => `fetch${target.pascal}Options,`)
  };
}
