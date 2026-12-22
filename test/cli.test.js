import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { jardal, temporaryDirectory } from './helpers.js';

const MODEL = 'api/modules/categories/infraestructure/CategoriesModel.js';

async function project(t) {
  const root = await temporaryDirectory(t);
  const created = jardal(root, 'new', 'demo', '--no-git', '--targets', 'api,web');
  assert.equal(created.code, 0);
  const directory = path.join(root, 'demo');
  assert.equal(jardal(directory, 'add', 'module', 'categories', 'name:string:required').code, 0);
  return directory;
}

const read = (directory, file) => readFile(path.join(directory, file), 'utf8');
const rewrite = async (directory, file, change) => writeFile(path.join(directory, file), change(await read(directory, file)));

test('new projects get private development secrets', async t => {
  const directory = await project(t);
  const env = await read(directory, 'api/.env');
  assert.match(env, /^JWT_SECRET=[0-9a-f]{96}$/m);
  assert.match(env, /^ADMIN_PASSWORD=.{16}$/m);
});

test('adding a related module keeps custom code', async t => {
  const directory = await project(t);
  await rewrite(directory, MODEL, text => `// custom rule\n${text}`);

  assert.equal(jardal(directory, 'add', 'module', 'products', 'name:string', 'category:ref=categories.name:required').code, 0);
  const result = jardal(directory, 'add', 'field', 'categories', 'description:text');

  assert.equal(result.code, 0);
  const model = await read(directory, MODEL);
  assert.match(model, /^\/\/ custom rule/);
  assert.match(model, /description:/);
});

test('overlapping edits produce a conflict file and keep the custom version', async t => {
  const directory = await project(t);
  assert.equal(jardal(directory, 'add', 'field', 'categories', 'description:text').code, 0);
  await rewrite(directory, MODEL, text => text.replace(/description: .*/, 'description: { type: String, index: true },'));

  const result = jardal(directory, 'rename', 'field', 'categories', 'description', 'summary');

  assert.equal(result.code, 3);
  assert.deepEqual(result.conflictsFiles, [MODEL]);
  assert.match(await read(directory, MODEL), /index: true/);
  assert.match(await read(directory, `${MODEL}.jardal-new`), /summary:/);
});

test('removing a referenced module needs --cascade', async t => {
  const directory = await project(t);
  jardal(directory, 'add', 'module', 'products', 'name:string', 'category:ref=categories.name');

  assert.equal(jardal(directory, 'remove', 'module', 'categories').code, 2);
  assert.equal(jardal(directory, 'remove', 'module', 'categories', '--cascade').code, 0);
  assert.ok(!existsSync(path.join(directory, MODEL)));
});

test('invalid input exits 2 and writes nothing', async t => {
  const directory = await project(t);
  const before = await read(directory, 'jardal.json');

  const result = jardal(directory, 'add', 'field', 'categories', 'owner:ref=nobody');

  assert.equal(result.code, 2);
  assert.equal(result.ok, false);
  assert.equal(await read(directory, 'jardal.json'), before);
});

test('dry run writes nothing', async t => {
  const directory = await project(t);
  const before = await read(directory, 'jardal.json');
  assert.equal(jardal(directory, 'add', 'field', 'categories', 'code', '--dry-run').code, 0);
  assert.equal(await read(directory, 'jardal.json'), before);
});

test('the skill installs into a project for every agent', async t => {
  const root = await temporaryDirectory(t);
  assert.equal(jardal(root, 'skill', 'install', '--project').code, 0);
  for (const folder of ['.agents', '.claude']) {
    assert.ok(existsSync(path.join(root, folder, 'skills', 'jardal-builder', 'SKILL.md')));
  }
});
