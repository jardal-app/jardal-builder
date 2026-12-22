const words = value =>
  String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);

export const toSlug = value => words(value).join('_').toLowerCase();

export const toPascal = slug =>
  toSlug(slug)
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');

export const toLabel = slug => {
  const text = toSlug(slug).replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const SLUG_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;

// Labels are printed inside JSX attributes and template literals of the generated apps.
export const LABEL_PATTERN = /^[^<>{}"'`\\\r\n]{1,60}$/;

export const BUILTIN_REFS = {
  user: { pascal: 'User', display: 'name', fields: ['name', 'username', 'email'] },
  group: { pascal: 'Group', display: 'name', fields: ['name'] }
};

export const RESERVED_MODULES = new Set([
  'user', 'users', 'group', 'groups', 'permission', 'permissions', 'notification', 'notifications',
  'files', 'storage', 'auth', 'health', 'seq', 'store', 'dashboard', 'login', 'logout', 'admin', 'api',
  'app', 'profile', 'private', 'public', 'schema', 'model', 'mongoose', 'express',
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do',
  'else', 'enum', 'export', 'extends', 'false', 'finally', 'for', 'function', 'if', 'import', 'in',
  'instanceof', 'new', 'null', 'return', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof',
  'var', 'void', 'while', 'with', 'yield', 'let', 'static', 'await', 'async', 'implements',
  'interface', 'package', 'protected', 'arguments', 'eval', 'constructor', 'prototype'
]);

export const RESERVED_SECTIONS = new Set(['admin', 'public', 'private', 'shared', 'app']);

export const RESERVED_FIELDS = new Set([
  'id', '_id', '__v', 'all', 'created_at', 'updated_at', 'createdat', 'updatedat', 'last_user',
  'constructor', 'prototype', 'collection', 'emit', 'errors', 'get', 'set', 'init', 'isnew', 'on',
  'once', 'listeners', 'remove', 'save', 'schema', 'validate', 'populated', 'model', 'db',
  'base', 'discriminators', 'increment', 'overwrite'
]);
