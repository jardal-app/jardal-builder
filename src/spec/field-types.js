export const FIELD_TYPES = {
  string: {
    summary: 'Single-line text. With "options" it becomes a select (or checkboxes with "multiple").',
    props: ['minLength', 'maxLength', 'digitsOnly', 'transform', 'format', 'options', 'multiple', 'default', 'placeholder']
  },
  text: { summary: 'Multi-line text.', props: ['minLength', 'maxLength', 'default', 'placeholder'] },
  number: { summary: 'Numeric value.', props: ['min', 'max', 'step', 'autoIncrement', 'default', 'placeholder'] },
  boolean: { summary: 'Yes/no toggle.', props: ['default', 'trueLabel', 'falseLabel'] },
  date: { summary: 'Calendar date. default "now" preselects today.', props: ['default', 'min', 'max'] },
  datetime: { summary: 'Date and time.', props: ['default', 'min', 'max'] },
  time: { summary: 'Time of day (HH:MM).', props: ['default', 'min', 'max'] },
  ref: {
    summary: 'Foreign key to another module (or "user" / "group"). "multiple" for many, "embed" to store a snapshot.',
    props: ['ref', 'display', 'multiple', 'embed', 'widget']
  },
  file: {
    summary: 'File or image upload stored by the API.',
    props: ['accept', 'maxFiles', 'maxSizeMB', 'maxImageSizeMB', 'resizeImages']
  },
  location: { summary: 'Latitude/longitude picked on a map.', props: ['latitude', 'longitude'] }
};

export const COMMON_PROPS = ['name', 'type', 'label', 'required', 'list', 'readOnly'];

const TYPE_ALIASES = {
  str: 'string', varchar: 'string', enum: 'string', select: 'string', email: 'string', url: 'string',
  textarea: 'text', longtext: 'text', markdown: 'text',
  int: 'number', integer: 'number', float: 'number', double: 'number', decimal: 'number', money: 'number',
  bool: 'boolean', checkbox: 'boolean',
  'date-time': 'datetime', 'datetime-local': 'datetime', datetimelocal: 'datetime', timestamp: 'datetime',
  objectid: 'ref', reference: 'ref', relation: 'ref', foreign: 'ref', fk: 'ref',
  files: 'file', image: 'file', images: 'file', photo: 'file', photos: 'file', document: 'file',
  map: 'location', geo: 'location', gps: 'location', coordinates: 'location'
};

const IMAGE_ALIASES = new Set(['image', 'images', 'photo', 'photos']);
const MANY_ALIASES = new Set(['images', 'photos', 'files']);

export function normalizeType(raw) {
  const key = String(raw ?? 'string').trim().toLowerCase();
  const type = FIELD_TYPES[key] ? key : TYPE_ALIASES[key];
  if (!type) return { type: null, extra: {} };
  const extra = {};
  if (key === 'email' || key === 'url') extra.format = key;
  if (IMAGE_ALIASES.has(key)) extra.accept = 'image/*';
  if (MANY_ALIASES.has(key)) extra.maxFiles = 10;
  return { type, extra };
}

const FLAGS = {
  required: ['required', true],
  optional: ['required', false],
  list: ['list', true],
  nolist: ['list', false],
  multiple: ['multiple', true],
  many: ['multiple', true],
  readonly: ['readOnly', true],
  embed: ['embed', true],
  select: ['widget', 'select'],
  autocomplete: ['widget', 'autocomplete'],
  uppercase: ['transform', 'uppercase'],
  lowercase: ['transform', 'lowercase'],
  digits: ['digitsOnly', true],
  autoincrement: ['autoIncrement', true],
  noresize: ['resizeImages', false]
};

const KEYS = [
  'label', 'placeholder', 'default', 'min', 'max', 'step', 'minLength', 'maxLength', 'options',
  'display', 'format', 'accept', 'maxFiles', 'maxSizeMB', 'maxImageSizeMB', 'trueLabel',
  'falseLabel', 'latitude', 'longitude', 'ref'
];
const KEY_BY_LOWER = Object.fromEntries(KEYS.map(k => [k.toLowerCase(), k]));

const NUMERIC_KEYS = new Set(['step', 'minLength', 'maxLength', 'maxFiles', 'maxSizeMB', 'maxImageSizeMB', 'latitude', 'longitude']);

const splitKeyValue = segment => {
  const at = segment.indexOf('=');
  if (at < 0) return null;
  const key = KEY_BY_LOWER[segment.slice(0, at).trim().toLowerCase()];
  return key ? [key, segment.slice(at + 1)] : null;
};

/** Parses `name:type[:flag|key=value]...`, e.g. `doctor:ref=doctor.name:required`. */
export function parseFieldShorthand(source) {
  const [name, ...rest] = String(source).split(':');
  const field = { name: name.trim() };
  if (!rest.length) return { ...field, type: 'string' };

  const segments = [];
  for (const segment of rest.slice(1)) {
    const known = FLAGS[segment.trim().toLowerCase()] || splitKeyValue(segment);
    // Unknown segments belong to the previous value, which contained ':' (times, URLs).
    if (known || !segments.length) segments.push(segment);
    else segments[segments.length - 1] += `:${segment}`;
  }

  const typeSpec = rest[0].trim();
  const at = typeSpec.indexOf('=');
  field.type = at < 0 ? typeSpec || 'string' : typeSpec.slice(0, at);
  if (at >= 0) {
    const argument = typeSpec.slice(at + 1);
    if (normalizeType(field.type).type === 'ref') {
      const [ref, display] = argument.split('.');
      field.ref = ref;
      if (display) field.display = display;
    } else {
      field.options = argument;
    }
  }

  for (const segment of segments) {
    const flag = FLAGS[segment.trim().toLowerCase()];
    if (flag) {
      field[flag[0]] = flag[1];
      continue;
    }
    const pair = splitKeyValue(segment);
    if (!pair) throw new Error(`Unknown field option "${segment}" in "${source}"`);
    const [key, value] = pair;
    field[key] = NUMERIC_KEYS.has(key) && value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value;
  }
  if (typeof field.options === 'string') field.options = field.options.split('|').map(o => o.trim()).filter(Boolean);
  return field;
}
