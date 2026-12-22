import { dedent, lit } from './template.js';
import { mobileIcon } from '../spec/icons.js';
import { apiSlots, convertRead, fieldTargets, initialValue, isForeign, optionsName, optionsOf, textValue, variable } from './fields.js';

const WORDS = { yes: "'__T_yes__'", no: "'__T_noAnswer__'" };

const COMPONENTS = {
  BadgeBool: "import BadgeBool from '@/shared/components/BadgeBool';",
  DetailItem: "import DetailItem from '@/shared/components/DetailItem';",
  FilesUpload: "import FilesUpload from '@/shared/components/FilesUpload';",
  FilesViewer: "import FilesViewer from '@/shared/components/FilesViewer';",
  MapInput: "import MapInput from '@/shared/components/MapInput';",
  MapThumbnail: "import MapThumbnail from '@/shared/components/MapThumbnail';",
  MultiCheckbox: "import MultiCheckbox from '@/shared/components/MultiCheckbox';",
  Select: "import Select from '@/shared/components/Select1';"
};
const IONIC = ['IonItem', 'IonToggle'];
const HELPERS = ['formatDate', 'formatDateTime', 'formatList', 'isEmpty', 'today', 'nowDateTime', 'nowTime', 'toDateInput', 'toDateTimeInput', 'toIso'];

function importsFor(slots, provided = [], importedHelpers = []) {
  const code = Object.values(slots).flat().join('\n');
  const used = name => !provided.includes(name) && new RegExp(`<${name}\\b`).test(code);
  const lines = Object.entries(COMPONENTS).filter(([name]) => used(name)).map(([, line]) => line);
  const ionic = IONIC.filter(used);
  if (ionic.length) lines.unshift(`import { ${ionic.join(', ')} } from '@ionic/react';`);
  if (/\buseRef\(/.test(code) && !provided.includes('useRef')) lines.unshift("import { useRef } from 'react';");
  const helpers = HELPERS.filter(name => !importedHelpers.includes(name) && new RegExp(`\\b${name}\\(`).test(code));
  if (helpers.length) lines.push(`import { ${helpers.join(', ')} } from '@/shared/utils/format';`);
  return lines;
}

const populateFields = module => module.fields.filter(isForeign).map(f => `'${f.name}',`);
const labelled = field => `label={${lit(field.label)}}`;

function display(field, source) {
  const value = `${source}?.${field.name}`;
  if (field.type === 'file') return `<FilesViewer files={${value} ?? []} />`;
  if (field.type === 'location') return `<MapThumbnail latitude={${value}?.latitude} longitude={${value}?.longitude} showCoords />`;
  if (field.type === 'boolean') {
    const yes = field.trueLabel ? lit(field.trueLabel) : "'__T_yes__'";
    const no = field.falseLabel ? lit(field.falseLabel) : "'__T_noAnswer__'";
    return `<BadgeBool value={${value}} si={${yes}} no={${no}} />`;
  }
  return `{${textValue(field, source, WORDS)}}`;
}

function listSlots(module) {
  const listed = module.fields.filter(f => f.list);
  const [first = module.fields[0], ...rest] = listed;
  const slots = {
    populate: populateFields(module),
    title: [display(first, 'record')],
    summary: rest.map(f => dedent`
      <div>
        <span className="font-semibold">{${lit(f.label)}}: </span>
        ${display(f, 'record')}
      </div>
    `)
  };
  return { ...slots, imports: importsFor(slots) };
}

function reportSlots(module) {
  const slots = {
    populate: populateFields(module),
    columns: module.fields.map(f => `{ _id: '${f.name}', name: ${lit(f.label)} },`),
    defaultColumns: module.fields.filter(f => f.list).map(f => `'${f.name}',`),
    excel: module.fields.map(f => `r.${f.name} = ${textValue(f, 'doc', WORDS)};`)
  };
  // The report template already imports formatDateTime and today.
  return { ...slots, imports: importsFor(slots, ['MultiCheckbox'], ['formatDateTime', 'today']) };
}

function input(field) {
  const name = field.name;
  const change = `value => setValue('${name}', value)`;
  if (field.type === 'ref') {
    const options = optionsName(field);
    if (field.multiple) {
      const value = field.embed ? `record.${name}.map(item => item._id)` : `record.${name}`;
      const update = field.embed
        ? `ids => setValue('${name}', ids.map(id => record.${name}.find(x => x._id === id) ?? ${options}.find(x => x._id === id)))`
        : change;
      return `<MultiCheckbox ${labelled(field)} options={${options}} field="${field.display}" value={${value}} setValue={${update}} />`;
    }
    const value = field.embed ? `record.${name}?._id ?? ''` : `record.${name}`;
    const update = field.embed ? `id => setValue('${name}', ${options}.find(x => x._id === id) ?? '')` : change;
    return `<Select ${labelled(field)} options={${options}} field="${field.display}" value={${value}} setValue={${update}} />`;
  }
  if (field.type === 'boolean') {
    return dedent`
      <IonItem>
        <IonToggle checked={record.${name} === true} onIonChange={e => setValue('${name}', e.detail.checked)}>{${lit(field.label)}}</IonToggle>
      </IonItem>
    `;
  }
  if (field.type === 'file') {
    const accept = field.accept ? ` accept=${lit(field.accept)}` : '';
    return `<FilesUpload ${labelled(field)} name="${name}" files={record.${name}} setFiles={${change}} ref={${variable(name)}UploadRef}${accept}` +
      ` maxFiles={${field.maxFiles ?? 1}} maxSize={${field.maxSizeMB ?? 5}} maxSizeImage={${field.maxImageSizeMB ?? 0.5}}` +
      `${field.resizeImages === false ? ' resize={false}' : ''} />`;
  }
  if (field.type === 'location') {
    const defaults = [
      field.latitude !== undefined && ` latDefault="${field.latitude}"`,
      field.longitude !== undefined && ` lonDefault="${field.longitude}"`
    ].filter(Boolean).join('');
    return `<MapInput ${labelled(field)} coordinates={record.${name}} setCoordinates={${change}}${defaults} />`;
  }
  if (field.options) {
    return field.multiple
      ? `<MultiCheckbox ${labelled(field)} options={${optionsOf(field)}} value={record.${name}} setValue={${change}} />`
      : `<Select ${labelled(field)} options={${optionsOf(field)}} value={record.${name}} setValue={${change}} />`;
  }
  const type = { text: 'textarea', number: 'number', date: 'date', datetime: 'datetime-local', time: 'time' }[field.type]
    ?? { email: 'email', phone: 'tel', url: 'url' }[field.format] ?? 'text';
  const flags = [
    field.required && !field.autoIncrement && ' required',
    (field.readOnly || field.autoIncrement) && ' readOnly',
    field.digitsOnly && ' pattern="[0-9]+"',
    ...['min', 'max', 'step', 'minLength', 'maxLength', 'placeholder']
      .map(key => field[key] !== undefined && ` ${key}={${lit(field[key])}}`)
  ].filter(Boolean).join('');
  const stacked = ['date', 'datetime', 'time'].includes(field.type) ? ' labelPlacement="stacked"' : '';
  return `<Input type="${type}" ${labelled(field)} name="${name}" value={record.${name} ?? ''} setValue={set_record}${stacked}${flags} />`;
}

function validation(field) {
  if (!field.required || field.autoIncrement || field.type === 'boolean') return '';
  const value = `record.${field.name}`;
  let empty = `isEmpty(${value})`;
  if (field.type === 'location') empty = `!${value}?.latitude || !${value}?.longitude`;
  if (field.type === 'file') empty = `!${value}.length && !${variable(field.name)}UploadRef.current?.localFiles.length`;
  return `if (${empty}) errors.push(${lit(`- ${field.label}: __T_isRequired__`)});`;
}

function formSlots(module) {
  const { fields } = module;
  const targets = fieldTargets(module);
  const files = fields.filter(f => f.type === 'file');
  const slots = {
    apiImports: targets.map(f => `fetch${f.target.pascal}Options,`),
    fieldsModel: fields.map(f => `${f.name}: ${initialValue(f)},`),
    extraStates: files.map(f => `const ${variable(f.name)}UploadRef = useRef();`),
    foreigns: targets.map(f => `const [${optionsName(f)}, set${f.target.pascal}Options] = useState([]);`),
    callForeigns: targets.map(f => `fetch${f.target.pascal}Options().then(set${f.target.pascal}Options),`),
    validations: fields.map(validation).filter(Boolean),
    beforeSend: files.map(f => `record.${f.name} = [...record.${f.name}, ...await ${variable(f.name)}UploadRef.current.uploadFilesComponent()];`),
    payload: fields.filter(f => f.type === 'datetime').map(f => `payload.${f.name} = toIso(record.${f.name});`),
    convertRead: fields.map(convertRead).filter(Boolean),
    inputs: fields.map(input)
  };
  slots.reactImports = slots.extraStates.length ? ['useRef,'] : [];
  return { ...slots, imports: importsFor(slots, ['useRef']) };
}

function detailSlots(module) {
  const slots = {
    populate: populateFields(module),
    details: module.fields.map(f => dedent`
      <DetailItem ${labelled(f)}>
        ${display(f, 'record')}
      </DetailItem>
    `)
  };
  // The detail template already imports DetailItem and formatDateTime.
  return { ...slots, imports: importsFor(slots, ['DetailItem'], ['formatDateTime']) };
}

/** Slot values for every mobile template of one module, keyed by template path. */
export function mobileModuleSlots(module) {
  return {
    'api/index.jsx': apiSlots(module),
    'pages/__Module___list/index.jsx': listSlots(module),
    'pages/__Module___list/__Module___report.jsx': reportSlots(module),
    'pages/__Module___form/index.jsx': formSlots(module),
    'pages/__Module___detail/index.jsx': detailSlots(module)
  };
}

const feature = module => `@/features/Private/${module.section}/${module.name}`;

export function mobileRoutes(modules) {
  const imports = modules.flatMap(m => ['list', 'form', 'detail'].map(p => `import ${m.pascal}_${p} from '${feature(m)}/pages/${m.pascal}_${p}';`));
  const routes = modules.flatMap(m => [['list', 'list'], ['detail/:id', 'detail'], ['create', 'form'], ['update/:id', 'form']]
    .map(([path, page]) => `<Route key="${m.name}/${path}" path="/app/${m.name}/${path}" exact component={${m.pascal}_${page}} />,`));
  return `${dedent`
    // Generated by Jardal Builder from jardal.json.
    import { Route } from 'react-router-dom';
    ${imports.join('\n')}

    export const moduleRoutes = [
      ${routes.join('\n')}
    ];
  `}\n`;
}

export function mobileMenu(sections) {
  const used = sections.filter(s => s.modules.length);
  const icons = [...new Set(used.flatMap(s => [s.icon, ...s.modules.map(m => m.icon)]).map(mobileIcon))];
  const blocks = used.map(section => dedent`
    {
      name: ${lit(section.label)},
      icon: ${mobileIcon(section.icon)},
      children: [
        ${section.modules.map(m => `{ name: ${lit(m.label)}, href: '/app/${m.name}/list', icon: ${mobileIcon(m.icon)}, permissions: ['read_${m.name}'] },`).join('\n')}
      ]
    },
  `);
  return `${dedent`
    // Generated by Jardal Builder from jardal.json.
    ${icons.length ? `import { ${icons.join(', ')} } from 'ionicons/icons';` : ''}

    export const moduleNavigation = [
      ${blocks.join('\n')}
    ];
  `}\n`;
}
