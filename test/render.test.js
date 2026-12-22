import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { render } from '../src/engine/render.js';
import { parseSpec, resolveModel } from '../src/spec/normalize.js';
import { readExample, temporaryDirectory, unresolvedImports } from './helpers.js';

for (const example of ['clinic', 'store', 'school']) {
  test(`${example}: renders deterministically with every import resolved`, async t => {
    const { spec } = parseSpec(await readExample(example));
    const files = await render(spec);
    const again = await render(spec);
    assert.deepEqual([...files.keys()], [...again.keys()]);
    for (const [file, { content }] of files) assert.equal(String(content), String(again.get(file).content), file);

    const directory = await temporaryDirectory(t);
    for (const [file, { content }] of files) {
      await mkdir(path.dirname(path.join(directory, file)), { recursive: true });
      await writeFile(path.join(directory, file), content);
    }
    for (const target of spec.targets) assert.deepEqual(await unresolvedImports(path.join(directory, target)), [], target);
  });
}

test('every module is wired into API, permissions, routes and menu', async () => {
  const { spec } = parseSpec(await readExample('clinic'));
  const files = await render(spec);
  const content = file => String(files.get(file).content);
  for (const { name, pascal } of resolveModel(spec).modules) {
    assert.match(content('api/modules/index.generated.js'), new RegExp(`'/${name}'`));
    assert.match(content('api/modules/permissions.generated.js'), new RegExp(`create_${name}\\b`));
    assert.match(content('web/src/app/router/modules.generated.jsx'), new RegExp(`${pascal}_list`));
    assert.match(content('web/src/app/router/menu.generated.js'), new RegExp(`${name}`));
    assert.match(content('mobile/src/features/Private/modules.generated.jsx'), new RegExp(`/app/${name}/list`));
  }
});

test('disabled targets are not generated', async () => {
  const { spec } = parseSpec({ name: 'demo', targets: ['api'], modules: [{ name: 'things', fields: ['name'] }] });
  const files = [...(await render(spec)).keys()];
  assert.ok(files.some(f => f.startsWith('api/')));
  assert.ok(!files.some(f => f.startsWith('web/') || f.startsWith('mobile/')));
});
