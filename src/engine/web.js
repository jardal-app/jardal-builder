import { dedent, lit } from './template.js';
import { webIcon } from '../spec/icons.js';
import { apiSlots, convertRead, fieldTargets, initialValue, isForeign, jsString, optionsName, optionsOf, textValue, variable, wide } from './fields.js';

const WORDS = { yes: "t('Common.Yes')", no: "t('Common.No')" };

const COMPONENTS = {
  Autocomplete: "import Autocomplete from '@/shared/components/Autocomplete';",
  BadgeBool: "import BadgeBool from '@/shared/components/BadgeBool';",
  DetailItem: "import DetailItem from '@/shared/components/DetailItem';",
  FilesUpload: "import FilesUpload from '@/shared/components/FilesUpload';",
  FilesViewer: "import FilesViewer from '@/shared/components/FilesViewer';",
  MapInput: "import MapInput from '@/shared/components/MapInput';",
  MapThumbnail: "import MapThumbnail from '@/shared/components/MapThumbnail';",
  MultiCheckbox: "import MultiCheckbox from '@/shared/components/Multicheckbox';",
  Select: "import Select from '@/shared/components/Select1';",
  TextField: "import TextField from '@/shared/components/TextField';",
  Toggle: "import Toggle from '@/shared/components/Toggle';"
};

const HELPERS = ['formatDate', 'formatDateTime', 'formatList', 'isEmpty', 'today', 'nowDateTime', 'nowTime', 'toDateInput', 'toDateTimeInput', 'toIso'];

// Imports follow from what the fragments actually use, so they cannot drift apart.
function importsFor(slots, provided = []) {
  const code = Object.values(slots).flat().join('\n');
  const lines = Object.entries(COMPONENTS)
    .filter(([name]) => !provided.includes(name) && new RegExp(`<${name}\\b`).test(code))
    .map(([, line]) => line);
  if (/\buseRef\(/.test(code)) lines.unshift("import { useRef } from 'react';");
  const helpers = HELPERS.filter(name => new RegExp(`\\b${name}\\(`).test(code));
  if (helpers.length) lines.push(`import { ${helpers.join(', ')} } from '@/shared/utils/format';`);
  return lines;
}

const tl = (module, field) => `t('Modules.${module.name}.fields.${field.name}')`;
const badge = (field, value) => {
  const labels = [
    field.trueLabel && `trueLabel={${lit(field.trueLabel)}}`,
    field.falseLabel && `falseLabel={${lit(field.falseLabel)}}`
  ].filter(Boolean).join(' ');
  return `<BadgeBool value={${value}}${labels && ` ${labels}`} />`;
};

const searchType = field =>
  ({ number: 'number', boolean: 'boolean', date: 'date', datetime: 'datetime-local' })[field.type] ?? 'string';

const searchable = field => field.type !== 'file' && field.type !== 'location';

const searchFields = module =>
  module.fields.filter(searchable).map(f => `{ id: '${f.name}', name: ${tl(module, f)}, type: '${searchType(f)}' },`);

const populateFields = module => module.fields.filter(isForeign).map(f => `'${f.name}',`);

function listColumn(module, field) {
  const header = `header: ${tl(module, field)}`;
  const key = `field: '${field.name}'`;
  const row = `row.${field.name}`;
  if (field.type === 'ref') {
    return field.multiple
      ? `{ ${header}, render: row => formatList(${row}, '${field.display}') },`
      : `{ ${header}, field: '${field.name}.${field.display}' },`;
  }
  if (field.type === 'file') return `{ ${header}, ${key}, type: 'file' },`;
  if (field.type === 'location') return `{ ${header}, ${key}, type: 'map' },`;
  if (field.multiple) return `{ ${header}, render: row => formatList(${row}) },`;
  if (field.type === 'boolean') return `{ ${header}, ${key}, sortable: true, render: row => ${badge(field, row)} },`;
  const type = field.type === 'date' || field.type === 'datetime' ? `, type: '${field.type}'` : '';
  return `{ ${header}, ${key}${type}, sortable: true },`;
}

function listSlots(module) {
  const slots = {
    populate: populateFields(module),
    headers: module.fields.filter(f => f.list).map(f => listColumn(module, f)),
    searchFields: searchFields(module)
  };
  return { ...slots, imports: importsFor(slots) };
}

const attribute = (name, value) => (value === undefined ? '' : ` ${name}={${lit(value)}}`);

function textInput(module, field, extra = '') {
  const type = { number: 'number', date: 'date', datetime: 'datetime-local', time: 'time' }[field.type]
    ?? { email: 'email', phone: 'tel', url: 'url' }[field.format];
  const flags = [
    type && `type="${type}"`,
    field.required && !field.autoIncrement && 'required',
    (field.readOnly || field.autoIncrement) && 'readOnly',
    field.transform === 'uppercase' && 'uppercase',
    field.transform === 'lowercase' && 'inputClassName="lowercase"',
    field.digitsOnly && 'pattern="[0-9]+"'
  ].filter(Boolean).map(f => ` ${f}`).join('');
  const attributes = ['min', 'max', 'step', 'minLength', 'maxLength', 'placeholder']
    .map(name => attribute(name, field[name])).join('');
  return dedent`
    <TextField
      label={${tl(module, field)}}
      name="${field.name}"
      value={record.${field.name} ?? ''}
      onChange={e => setValue('${field.name}', e.target.value)}${flags}${attributes}${extra}
    />
  `;
}

function refInput(module, field) {
  const name = field.name;
  const options = optionsName(field);
  const label = `label={${tl(module, field)}}`;
  if (field.multiple) {
    const values = field.embed ? `record.${name}.map(item => item._id)` : `record.${name}`;
    const change = field.embed
      ? `ids => setValue('${name}', ids.map(id => record.${name}.find(x => x._id === id) ?? ${options}.find(x => x._id === id)))`
      : `value => setValue('${name}', value)`;
    return `<MultiCheckbox ${label} options={${options}} field="${field.display}" values={${values}} setValues={${change}} />`;
  }
  const value = field.embed ? `record.${name}?._id ?? ''` : `record.${name} ?? ''`;
  const change = field.embed
    ? `id => setValue('${name}', ${options}.find(x => x._id === id) ?? '')`
    : `value => setValue('${name}', value)`;
  const component = field.widget === 'select' ? `Select ${label} options={${options}} field="${field.display}"`
    : `Autocomplete ${label} options={${options}} fields={['${field.display}']}`;
  return `<${component} value={${value}} setValue={${change}} />`;
}

function formInput(module, field) {
  const name = field.name;
  const label = `label={${tl(module, field)}}`;
  const change = `value => setValue('${name}', value)`;
  switch (field.type) {
    case 'ref':
      return refInput(module, field);
    case 'boolean':
      return `<Toggle ${label} value={record.${name}} setValue={${change}} />`;
    case 'file': {
      const accept = field.accept ? ` accept=${lit(field.accept)}` : '';
      return `<FilesUpload ${label} name="${name}" files={record.${name}} setFiles={${change}} ref={${variable(name)}UploadRef}${accept}` +
        ` maxFiles={${field.maxFiles ?? 1}} maxSize={${field.maxSizeMB ?? 5}} maxSizeImage={${field.maxImageSizeMB ?? 0.5}}` +
        `${field.resizeImages === false ? ' resize={false}' : ''} />`;
    }
    case 'location': {
      const defaults = [
        field.latitude !== undefined && `latDefault="${field.latitude}"`,
        field.longitude !== undefined && `lonDefault="${field.longitude}"`
      ].filter(Boolean).map(a => ` ${a}`).join('');
      return `<MapInput ${label} coordinates={record.${name}} setCoordinates={${change}}${defaults} />`;
    }
    case 'text':
      return textInput(module, field, ' multiline rows={3}');
    default:
      if (!field.options) return textInput(module, field);
      return field.multiple
        ? `<MultiCheckbox ${label} options={${optionsOf(field)}} values={record.${name}} setValues={${change}} />`
        : `<Select ${label} options={${optionsOf(field)}} value={record.${name} ?? ''} setValue={${change}} />`;
  }
}

function validation(module, field) {
  if (!field.required || field.autoIncrement || field.type === 'boolean') return '';
  const value = `record.${field.name}`;
  let empty = `isEmpty(${value})`;
  if (field.type === 'location') empty = `!${value}?.latitude || !${value}?.longitude`;
  if (field.type === 'file') empty = `!${value}.length && !${variable(field.name)}UploadRef.current?.localFiles.length`;
  return `if (${empty}) errors.push(t('Common.Errors.Required', { field: ${tl(module, field)} }));`;
}

function formSlots(module, extra = {}) {
  const { fields } = module;
  const targets = fieldTargets(module);
  const files = fields.filter(f => f.type === 'file');
  const slots = {
    apiImports: targets.map(f => `fetch${f.target.pascal}Options,`),
    fieldsModel: fields.map(f => `${f.name}: ${initialValue(f)},`),
    extraStates: files.map(f => `const ${variable(f.name)}UploadRef = useRef();`),
    foreigns: targets.map(f => `const [${optionsName(f)}, set${f.target.pascal}Options] = useState([]);`),
    callForeigns: targets.map(f => `fetch${f.target.pascal}Options().then(set${f.target.pascal}Options),`),
    validations: fields.map(f => validation(module, f)).filter(Boolean),
    beforeSend: files.map(f => `record.${f.name} = [...record.${f.name}, ...await ${variable(f.name)}UploadRef.current.uploadFilesComponent()];`),
    payload: fields.filter(f => f.type === 'datetime').map(f => `payload.${f.name} = toIso(record.${f.name});`),
    convertRead: fields.map(convertRead).filter(Boolean),
    inputs: fields.map(f => dedent`
      <div className="${wide(f) ? 'col-span-full' : 'col-span-1'}">
        ${formInput(module, f)}
      </div>
    `)
  };
  for (const [slot, fragments] of Object.entries(extra)) slots[slot] = [...slots[slot], ...fragments];
  return { ...slots, imports: importsFor(slots) };
}

function detailContent(field) {
  const value = `record?.${field.name}`;
  if (field.type === 'file') return `<FilesViewer files={${value} ?? []} />`;
  if (field.type === 'location') return `<MapThumbnail latitude={${value}?.latitude} longitude={${value}?.longitude} showCoords />`;
  if (field.type === 'boolean') return badge(field, value);
  return `{${textValue(field, 'record', WORDS)}}`;
}

function detailSlots(module) {
  const slots = {
    populate: populateFields(module),
    details: module.fields.map(f => dedent`
      <DetailItem label={${tl(module, f)}}${f.type === 'text' ? ' multiline' : ''}>
        ${detailContent(f)}
      </DetailItem>
    `)
  };
  return { ...slots, imports: importsFor(slots) };
}

function reportCell(field) {
  const value = `record?.${field.name}`;
  const content = field.type === 'file' ? `<FilesViewer files={${value} ?? []} />` : `{${textValue(field, 'record', WORDS)}}`;
  return `{camposSeleccionados.includes('${field.name}') && <td>${content}</td>}`;
}

function reportSlots(module) {
  const slots = {
    defaultColumns: module.fields.filter(f => f.list).map(f => `'${f.name}',`),
    populate: populateFields(module),
    columns: module.fields.map(f => `{ _id: '${f.name}', name: ${tl(module, f)} },`),
    excel: module.fields.map(f => `if (camposSeleccionados.includes('${f.name}')) r.${f.name} = ${textValue(f, 'i', WORDS)};`),
    searchFields: searchFields(module),
    cells: module.fields.map(reportCell),
    cards: module.fields.filter(f => f.type !== 'file').map(f => dedent`
      {camposSeleccionados.includes('${f.name}') && (
        <p className="text-xs">
          <strong>{${tl(module, f)}}:</strong> {${textValue(f, 'record', WORDS)}}
        </p>
      )}
    `)
  };
  return { ...slots, imports: importsFor(slots, ['MultiCheckbox', 'Select']) };
}

/** Slot values for every web template of one module, keyed by template path. */
export function webModuleSlots(module, { form } = {}) {
  const detail = detailSlots(module);
  return {
    'api/index.jsx': apiSlots(module),
    'store/__module__.slice.jsx': {},
    'pages/__Module___list/index.jsx': listSlots(module),
    'pages/__Module___form/index.jsx': formSlots(module, form),
    'pages/__Module___detail/index.jsx': detail,
    'pages/__Module___delete/index.jsx': detail,
    'pages/__Module___report/index.jsx': reportSlots(module)
  };
}

const PAGES = ['list', 'report', 'form', 'detail', 'delete'];
const feature = module => `@/features/Private/${module.section}/${module.name}`;

export function webRoutes(modules) {
  const imports = modules.flatMap(m => PAGES.map(p => `import ${m.pascal}_${p} from '${feature(m)}/pages/${m.pascal}_${p}';`));
  const routes = modules.flatMap(m => [
    ['list', 'list', 'read'], ['report', 'report', 'report'], ['create', 'form', 'create'],
    ['detail/:id', 'detail', 'read'], ['update/:id', 'form', 'update'], ['delete/:id', 'delete', 'delete']
  ].map(([path, page, action]) =>
    `{ path: '${m.name}/${path}', element: <Page Component={${m.pascal}_${page}} permissions={['${action}_${m.name}']} /> },`
  ));
  return `${dedent`
    // Generated by Jardal Builder from jardal.json.
    import Page from './Page';
    ${imports.join('\n')}

    export const moduleRoutes = [
      ${routes.join('\n')}
    ];
  `}\n`;
}

export function webMenu(sections) {
  const blocks = sections.filter(s => s.modules.length).map(section => dedent`
    {
      name: 'Sections.${section.name}.Title',
      icon: '${webIcon(section.icon)}',
      children: [
        ${section.modules.map(m => `{ name: 'Modules.${m.name}.Title', href: '${m.name}/list', icon: '${webIcon(m.icon)}', permissions: ['read_${m.name}'] },`).join('\n')}
      ]
    },
  `);
  return `${dedent`
    // Generated by Jardal Builder from jardal.json.
    export const moduleNavigation = [
      ${blocks.join('\n')}
    ];
  `}\n`;
}

export function webReducers(modules) {
  return `${dedent`
    // Generated by Jardal Builder from jardal.json.
    ${modules.map(m => `import ${variable(m.name)}Reducer from '${feature(m)}/store/${m.name}.slice.jsx';`).join('\n')}

    export const moduleReducers = {
      ${modules.map(m => `${m.name}: ${variable(m.name)}Reducer,`).join('\n')}
    };
  `}\n`;
}

export function webTranslations(sections, admin, adminFields) {
  const modules = [...admin, ...sections.flatMap(s => s.modules)];
  return `${JSON.stringify({
    Sections: Object.fromEntries(sections.map(s => [s.name, { Title: s.label, Entity: s.label }])),
    Modules: Object.fromEntries(modules.map(m => [m.name, {
      Title: m.label,
      Entity: m.singular,
      fields: {
        ...Object.fromEntries(m.fields.map(f => [f.name, f.label])),
        ...(m.name === 'user' && admin.length && adminFields)
      }
    }]))
  }, null, 2)}\n`;
}
