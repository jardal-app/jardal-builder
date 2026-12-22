// Static checks of the package itself: syntax, dictionary, skill limits and examples.
import { spawnSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { PACKAGE_ROOT } from '../src/engine/render.js';
import { LANGUAGES, parseSpec } from '../src/spec/normalize.js';

const problems = [];
const read = file => readFile(path.join(PACKAGE_ROOT, file), 'utf8');

async function files(directory) {
  const entries = await readdir(path.join(PACKAGE_ROOT, directory), { recursive: true, withFileTypes: true });
  return entries.filter(e => e.isFile()).map(e => path.relative(PACKAGE_ROOT, path.join(e.parentPath, e.name)));
}

for (const directory of ['bin', 'src', 'scripts', 'test']) {
  for (const file of (await files(directory)).filter(f => f.endsWith('.js'))) {
    const result = spawnSync(process.execPath, ['--check', path.join(PACKAGE_ROOT, file)], { encoding: 'utf8' });
    if (result.status !== 0) problems.push(`${file}: ${result.stderr}`);
  }
}

const dictionary = JSON.parse(await read('templates/dictionary.json'));
for (const [key, entry] of Object.entries(dictionary)) {
  for (const language of LANGUAGES) {
    if (!entry[language]) problems.push(`dictionary "${key}" has no "${language}" text`);
    else if (/['"`\\]/.test(entry[language])) problems.push(`dictionary "${key}.${language}" contains a quote or backslash`);
  }
}

for (const file of [...await files('templates'), ...await files('src')].filter(f => !f.endsWith('.png'))) {
  for (const [, key] of (await read(file)).matchAll(/__T_([A-Za-z0-9]+?)__/g)) {
    if (!(key in dictionary)) problems.push(`${file}: token "${key}" is not in the dictionary`);
  }
}

const skill = await read('skills/jardal-builder/SKILL.md');
const description = /^description: (.*)$/m.exec(skill)?.[1] ?? '';
if (!/^name: [a-z0-9-]{1,64}$/m.test(skill)) problems.push('SKILL.md: invalid name');
if (!description || description.length > 1024) problems.push('SKILL.md: description must have 1 to 1024 characters');
if (skill.split('\n').length > 500) problems.push('SKILL.md: longer than 500 lines');

for (const file of await files('examples')) {
  const { warnings } = parseSpec(JSON.parse(await read(file)));
  for (const warning of warnings) problems.push(`${file}: ${warning.path} ${warning.message}`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All checks passed.');
