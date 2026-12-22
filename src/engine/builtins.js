// The users and groups admin screens are rendered from the same templates as your modules.

const LABELS = {
  en: {
    user: ['Users', 'User'], group: ['Groups', 'Group'], name: 'Name', username: 'Username', password: 'Password',
    email: 'Email', phone: 'Phone', document_type: 'Document type', document_number: 'Document number',
    birth_date: 'Birth date', photo_url: 'Photo', groups: 'Groups', permissions: 'Permissions',
    is_active: 'Active', is_admin: 'Administrator'
  },
  es: {
    user: ['Usuarios', 'Usuario'], group: ['Grupos', 'Grupo'], name: 'Nombre', username: 'Nombre de usuario',
    password: 'Contraseña', email: 'Correo', phone: 'Teléfono', document_type: 'Tipo de documento',
    document_number: 'Número de documento', birth_date: 'Fecha de nacimiento', photo_url: 'Foto',
    groups: 'Grupos', permissions: 'Permisos', is_active: 'Activo', is_admin: 'Administrador'
  }
};

const refTo = (name, pascal) => ({
  ref: name, display: 'name', widget: 'autocomplete', target: { name, pascal, builtin: true }
});

export function builtinModules(language) {
  const labels = LABELS[language];
  const field = (name, type, extra = {}) =>
    ({ name, type, label: labels[name], list: false, required: false, multiple: false, ...extra });
  const module = (name, pascal, icon, fields) =>
    ({ name, pascal, icon, section: 'admin', label: labels[name][0], singular: labels[name][1], fields });

  return [
    module('user', 'User', 'user', [
      field('name', 'string', { required: true, list: true, transform: 'uppercase', maxLength: 50 }),
      field('username', 'string', { required: true, list: true, transform: 'lowercase', minLength: 4, maxLength: 25 }),
      field('email', 'string', { format: 'email', list: true }),
      field('phone', 'string', { format: 'phone', maxLength: 20 }),
      field('document_type', 'string', { options: ['IDENTITY_CARD', 'PASSPORT', 'FOREIGN_ID', 'DRIVER_LICENSE', 'OTHER'] }),
      field('document_number', 'string', { maxLength: 20 }),
      field('birth_date', 'date'),
      field('photo_url', 'file', { accept: 'image/*', maxFiles: 1 }),
      field('groups', 'ref', { ...refTo('group', 'Group'), multiple: true, list: true }),
      field('permissions', 'ref', { ...refTo('permission', 'Permission'), multiple: true }),
      field('is_active', 'boolean', { default: true, list: true }),
      field('is_admin', 'boolean')
    ]),
    module('group', 'Group', 'users', [
      field('name', 'string', { required: true, list: true, transform: 'uppercase', maxLength: 50 }),
      field('permissions', 'ref', { ...refTo('permission', 'Permission'), multiple: true })
    ])
  ];
}

export function passwordFragments(language) {
  const label = "t('Modules.user.fields.password')";
  return {
    label: { password: LABELS[language].password },
    form: {
      fieldsModel: ["password: '',"],
      validations: [`if (!id && isEmpty(record.password)) errors.push(t('Common.Errors.Required', { field: ${label} }));`],
      inputs: [[
        '<div className="col-span-1">',
        '  <TextField',
        `    label={${label}}`,
        '    name="password"',
        '    type="password"',
        "    value={record.password ?? ''}",
        "    onChange={e => setValue('password', e.target.value)}",
        '    required={!id}',
        '    minLength={8}',
        '  />',
        '</div>'
      ].join('\n')]
    }
  };
}
