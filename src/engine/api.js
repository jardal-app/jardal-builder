import { dedent, lit } from './template.js';

const SEARCH_KINDS = {
  string: 'text', text: 'text', time: 'text', number: 'number', boolean: 'boolean', date: 'date', datetime: 'date'
};

const declaration = parts => `{ ${parts.filter(Boolean).join(', ')} }`;

const requiredList = label => `validate: { validator: value => value?.length > 0, message: ${lit(`${label}: ${'__T_isRequired__'}`)} }`;

function baseType(field) {
  const required = field.required && 'required: true';
  switch (field.type) {
    case 'string':
    case 'text': {
      const values = field.options && `enum: ${lit(field.multiple ? field.options : [...field.options, null])}`;
      return declaration([
        'type: String',
        !field.multiple && required,
        !field.options && 'trim: true',
        field.minLength && `minlength: ${field.minLength}`,
        field.maxLength && `maxlength: ${field.maxLength}`,
        field.transform && `${field.transform}: true`,
        field.digitsOnly && 'match: /^\\d*$/',
        values,
        !field.multiple && field.default !== undefined && `default: ${lit(String(field.default))}`
      ]);
    }
    case 'number':
      return declaration([
        'type: Number',
        !field.autoIncrement && required,
        field.min !== undefined && `min: ${field.min}`,
        field.max !== undefined && `max: ${field.max}`,
        field.default !== undefined && `default: ${field.default}`
      ]);
    case 'boolean':
      return declaration(['type: Boolean', `default: ${field.default === true}`]);
    case 'date':
    case 'datetime':
      return declaration([
        'type: Date',
        required,
        field.default === 'now' ? 'default: Date.now' : field.default && `default: ${lit(field.default)}`
      ]);
    case 'time':
      return declaration([
        'type: String',
        required,
        'match: /^\\d{2}:\\d{2}(:\\d{2})?$/',
        field.default === 'now'
          ? 'default: () => new Date().toTimeString().slice(0, 5)'
          : field.default && `default: ${lit(field.default)}`
      ]);
    case 'ref':
      return field.embed
        ? declaration(['type: Schema.Types.Mixed', !field.multiple && required])
        : declaration(['type: Schema.Types.ObjectId', `ref: ${lit(field.target.pascal)}`, !field.multiple && required]);
    case 'location':
      return declaration([
        'type: Schema.Types.Mixed',
        field.required &&
          `validate: { validator: value => Boolean(value?.latitude && value?.longitude), message: ${lit(`${field.label}: __T_isRequired__`)} }`,
        field.required && 'required: true'
      ]);
    default:
      throw new Error(`No model type for "${field.type}"`);
  }
}

function modelField(field) {
  if (field.type === 'file') {
    return `${field.name}: ${declaration(['type: [Schema.Types.Mixed]', 'default: []', field.required && requiredList(field.label)])},`;
  }
  if (!field.multiple) return `${field.name}: ${baseType(field)},`;
  return `${field.name}: ${declaration([
    `type: [${baseType(field)}]`,
    `default: ${lit(field.default ?? [])}`,
    field.required && requiredList(field.label)
  ])},`;
}

const isForeign = field => field.type === 'ref' && !field.embed;

const isList = field => field.multiple || field.type === 'file';

function domainPieces(module, fields) {
  const imports = new Set();
  const lines = fields.map(field => {
    const source = `data.${field.name}`;
    const plain = `this.${field.name} = ${source} ?? ${isList(field) ? '[]' : 'null'};`;
    if (!isForeign(field) || field.target.name === 'group') return plain;
    let entity = 'UserEntity';
    if (field.target.name === module.name) entity = module.pascal;
    else if (!field.target.builtin) {
      entity = `${field.target.pascal}Entity`;
      imports.add(`import ${entity} from '../../${field.target.name}/domain/${field.target.pascal}.js';`);
    }
    return `this.${field.name} = toEntity(${source}, ${entity})${isList(field) ? ' ?? []' : ''};`;
  });
  return { imports: [...imports], lines };
}

function searchModel(module, target, imports) {
  if (target.name === 'user') return 'UserModel';
  const name = `${target.pascal}Model`;
  if (target.name === module.name) {
    imports.add(`import ${name} from '../infraestructure/${name}.js';`);
  } else if (target.name === 'group') {
    imports.add(`import ${name} from '../../group/model.js';`);
  } else {
    imports.add(`import ${name} from '../../${target.name}/infraestructure/${name}.js';`);
  }
  return name;
}

function searchPieces(module, fields, byName) {
  const imports = new Set();
  const lines = [];
  for (const field of fields) {
    let definition = SEARCH_KINDS[field.type] && `'${SEARCH_KINDS[field.type]}'`;
    if (field.type === 'ref') {
      const shown = byName.get(field.target.name)?.fields.find(f => f.name === field.display);
      const kind = SEARCH_KINDS[shown?.type] ?? 'text';
      definition = field.embed
        ? `{ kind: '${kind}', path: '${field.name}.${field.display}' }`
        : `{ kind: 'ref', model: ${searchModel(module, field.target, imports)}, field: '${field.display}'${kind === 'text' ? '' : `, type: '${kind}'`} }`;
    }
    if (definition) lines.push(`${field.name}: ${definition},`);
  }
  return { imports: [...imports], lines };
}

function controllerSlots(module) {
  const slots = { imports: [], beforeCreate: [], beforeUpdate: [], afterDelete: [] };
  const counters = module.fields.filter(f => f.autoIncrement);
  const files = module.fields.filter(f => f.type === 'file');
  if (counters.length) slots.imports.push("import { nextSequence } from '../../../utils/database.js';");
  if (files.length) slots.imports.push("import { deleteFiles } from '../../../storage/index.js';");
  for (const field of counters) {
    slots.beforeCreate.push(`data.${field.name} = await nextSequence('${module.name}_${field.name}');`);
    slots.beforeUpdate.push(`delete data.${field.name};`);
  }
  for (const field of files) slots.afterDelete.push(`await deleteFiles(document.${field.name});`);
  return slots;
}

/** Slot values for every API template of one module, keyed by template path. */
export function apiModuleSlots(module, byName) {
  const domain = domainPieces(module, module.fields);
  const search = searchPieces(module, module.fields, byName);
  return {
    'application/__Module__Controller.js': controllerSlots(module),
    'application/__Module__Routes.js': {},
    'domain/__Module__.js': { imports: domain.imports, fields: domain.lines },
    'domain/__Module__Service.js': { imports: search.imports, fields: search.lines },
    'infraestructure/__Module__Model.js': { fields: module.fields.map(modelField) },
    'infraestructure/__Module__Repository.js': {}
  };
}

export function apiRegistry(modules) {
  return `${dedent`
    // Generated by Jardal Builder from jardal.json.
    import { Router } from 'express';
    ${modules.map(m => `import ${m.pascal}Routes from './${m.name}/application/${m.pascal}Routes.js';`).join('\n')}

    const routes = Router();

    ${modules.map(m => `routes.use('/${m.name}', ${m.pascal}Routes);`).join('\n')}

    export default routes;
  `}\n`;
}

export function apiPermissions(modules) {
  const actions = [['create', 'permCreate'], ['read', 'permRead'], ['report', 'permReport'], ['update', 'permUpdate'], ['delete', 'permDelete']];
  const lines = modules.flatMap(module =>
    actions.map(([action, token]) => `{ codename: '${action}_${module.name}', name: \`__T_${token}__ ${module.label}\` },`)
  );
  return `// Generated by Jardal Builder from jardal.json.\nexport const modulePermissions = [\n${lines.map(l => `  ${l}`).join('\n')}\n];\n`;
}
