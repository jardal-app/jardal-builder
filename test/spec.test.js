import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFieldShorthand } from '../src/spec/field-types.js';
import { toPascal, toSlug } from '../src/spec/naming.js';
import { SpecError, parseSpec, resolveModel } from '../src/spec/normalize.js';
import { formatSpec } from '../src/spec/store.js';

const spec = modules => ({ name: 'demo', modules });
const errorsOf = input => {
  try {
    parseSpec(input);
  } catch (error) {
    assert.ok(error instanceof SpecError, error.message);
    return error.errors.map(e => e.path);
  }
  return [];
};

test('names become safe identifiers', () => {
  assert.equal(toSlug('Órdenes de Compra'), 'ordenes_de_compra');
  assert.equal(toSlug('purchaseOrder'), 'purchase_order');
  assert.equal(toPascal('purchase_order'), 'PurchaseOrder');
});

test('shorthand fields', () => {
  assert.deepEqual(parseFieldShorthand('owner:ref=user:required'), { name: 'owner', type: 'ref', ref: 'user', required: true });
  assert.deepEqual(parseFieldShorthand('doctor:ref=doctors.name'), { name: 'doctor', type: 'ref', ref: 'doctors', display: 'name' });
  assert.deepEqual(parseFieldShorthand('state:string=open|closed').options, ['open', 'closed']);
  assert.equal(parseFieldShorthand('opens:time:default=08:30').default, '08:30');
  assert.equal(parseFieldShorthand('title').type, 'string');
  assert.throws(() => parseFieldShorthand('a:string:nonsense'));
});

test('every problem is reported at once', () => {
  const paths = errorsOf(spec([
    { name: 'users', fields: ['name'] },
    { name: 'things', fields: ['createdAt:date', 'owner:ref=missing', 'kind:wat'] }
  ]));
  assert.equal(paths.length, 4);
});

test('list columns default to the first five plain fields', () => {
  const { spec: parsed } = parseSpec(spec([{ name: 'things', fields: ['a', 'b:text', 'c', 'd', 'e', 'f', 'g'] }]));
  const [module] = resolveModel(parsed).modules;
  assert.deepEqual(module.fields.filter(f => f.list).map(f => f.name), ['a', 'c', 'd', 'e', 'f']);
});

test('formatted specs parse back to the same spec', () => {
  const { spec: parsed } = parseSpec(spec([{ name: 'things', fields: ['name:string:required'] }]));
  assert.deepEqual(parseSpec(JSON.parse(formatSpec(parsed))).spec, parsed);
});
