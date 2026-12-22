const SLOT = /^([ \t]*)(?:\{\/\*@slot:([A-Za-z]+)\*\/\}|\/\*@slot:([A-Za-z]+)\*\/)[ \t]*\n/gm;
const INLINE_SLOT = /\{\/\*@slot:([A-Za-z]+)\*\/\}|\/\*@slot:([A-Za-z]+)\*\//g;
const TOKEN = /__T_([A-Za-z0-9]+?)__/g;
const PLACEHOLDER = /__(Module|module|section|ModuleLabel|LANG|LOCALE|APP_TITLE|APP_NAME|APP_ID)__/g;

const indent = (text, prefix) =>
  text.split('\n').map(line => (line ? prefix + line : line)).join('\n');

const joinSlot = (slots, name) => {
  if (!(name in slots)) throw new Error(`Template slot "${name}" has no value`);
  return [].concat(slots[name]).filter(Boolean).join('\n');
};

/**
 * Fills a template: slots first (a slot alone on its line takes the line's indentation and
 * disappears when empty), then placeholders and dictionary tokens.
 */
export function fill(template, { values = {}, slots = {}, dictionary = {} } = {}) {
  return template
    .replace(SLOT, (_, prefix, jsx, js) => {
      const content = joinSlot(slots, jsx ?? js);
      return content ? `${indent(content, prefix)}\n` : '';
    })
    .replace(INLINE_SLOT, (_, jsx, js) => joinSlot(slots, jsx ?? js))
    .replace(PLACEHOLDER, (match, key) => {
      if (!(key in values)) throw new Error(`Template placeholder ${match} has no value`);
      return values[key];
    })
    .replace(TOKEN, (match, key) => {
      if (!(key in dictionary)) throw new Error(`Template token ${match} is missing from the dictionary`);
      return dictionary[key];
    });
}

/** JavaScript string literal, safe inside JSX braces. */
export const lit = value => JSON.stringify(value);

/** Tagged template that strips the common indentation, for readable generator fragments. */
export function dedent(strings, ...values) {
  const text = strings.reduce((out, part, i) => {
    let value = i < values.length ? values[i] : '';
    const column = /\n([ \t]*)$/.exec(out + part)?.[1];
    if (column !== undefined && typeof value === 'string') value = value.replaceAll('\n', `\n${column}`);
    return out + part + value;
  }, '');
  const lines = text.replace(/^\n/, '').replace(/\n[ \t]*$/, '').split('\n');
  const widths = lines.filter(l => l.trim()).map(l => l.match(/^[ \t]*/)[0].length);
  const common = widths.length ? Math.min(...widths) : 0;
  return lines.map(l => l.slice(common)).join('\n');
}
