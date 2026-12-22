import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PACKAGE_ROOT } from '../src/engine/render.js';

const CLI = path.join(PACKAGE_ROOT, 'bin', 'jardal.js');

export async function temporaryDirectory(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'jardal-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

export function jardal(cwd, ...args) {
  const result = spawnSync(process.execPath, [CLI, ...args, '--json'], { cwd, encoding: 'utf8' });
  if (!result.stdout) throw new Error(result.stderr);
  return { code: result.status, ...JSON.parse(result.stdout) };
}

export const readExample = async name =>
  JSON.parse(await readFile(path.join(PACKAGE_ROOT, 'examples', `${name}.jardal.json`), 'utf8'));

const EXTENSIONS = ['', '.js', '.jsx', '.json', '/index.js', '/index.jsx'];
const IMPORT = /^\s*(?:import\s+(?:[\w*{}\s,]+?\s+from\s+)?|export\s+[\w*{}\s,]+?\s+from\s+)['"]([^'"]+)['"]/gm;

/** Imports of one generated app that point to a missing file or an undeclared package. */
export async function unresolvedImports(appDirectory) {
  const manifest = JSON.parse(await readFile(path.join(appDirectory, 'package.json'), 'utf8'));
  const declared = new Set(Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }));
  const entries = await readdir(appDirectory, { recursive: true, withFileTypes: true });
  const problems = [];

  for (const entry of entries) {
    const file = path.join(entry.parentPath, entry.name);
    if (!entry.isFile() || !/\.jsx?$/.test(file) || file.includes('node_modules')) continue;
    for (const [, specifier] of (await readFile(file, 'utf8')).matchAll(IMPORT)) {
      if (specifier.startsWith('.') || specifier.startsWith('@/')) {
        const target = specifier.startsWith('@/')
          ? path.join(appDirectory, 'src', specifier.slice(2))
          : path.resolve(path.dirname(file), specifier);
        if (!EXTENSIONS.some(extension => existsSync(target + extension) && path.extname(target + extension))) {
          problems.push(`${path.relative(appDirectory, file)}: ${specifier}`);
        }
      } else if (!specifier.startsWith('node:')) {
        const parts = specifier.split('/');
        const name = specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
        if (!declared.has(name)) problems.push(`${path.relative(appDirectory, file)}: ${name} is not in package.json`);
      }
    }
  }
  return problems;
}
