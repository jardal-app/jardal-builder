import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PACKAGE_ROOT } from '../engine/render.js';
import { SLUG_PATTERN, toSlug } from '../spec/naming.js';
import { UsageError, readSpecInput } from '../spec/store.js';
import { applySpec, summarize } from './apply.js';

export async function listExamples() {
  const names = await readdir(path.join(PACKAGE_ROOT, 'examples'));
  return names.filter(n => n.endsWith('.jardal.json')).map(n => n.replace('.jardal.json', '')).sort();
}

async function initialSpec(flags) {
  if (flags.from) return readSpecInput(flags.from);
  if (!flags.example) return { sections: [] };
  const examples = await listExamples();
  if (!examples.includes(flags.example)) {
    throw new UsageError(`Unknown example "${flags.example}". Available: ${examples.join(', ')}`);
  }
  return readSpecInput(path.join(PACKAGE_ROOT, 'examples', `${flags.example}.jardal.json`));
}

async function assertUsable(directory, force) {
  const entries = await readdir(directory).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  if (entries.some(entry => entry !== '.git') && !force) {
    throw new UsageError(`${directory} is not empty. Choose another --dir, or pass --force to generate into it.`);
  }
}

/** Gives the development API its own secrets; an existing .env is never touched. */
async function writeSecrets(projectDir) {
  const example = await readFile(path.join(projectDir, 'api', '.env.example'), 'utf8');
  const env = example
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`)
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${randomBytes(12).toString('base64url')}`);
  await writeFile(path.join(projectDir, 'api', '.env'), env, { flag: 'wx', mode: 0o600 }).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
}

export async function createProject(name, flags) {
  if (!name && !flags.from) throw new UsageError('Usage: jardal new <name> [--example clinic | --from spec.json]');
  const input = await initialSpec(flags);
  const projectName = toSlug(name ?? input.name ?? '');
  if (!SLUG_PATTERN.test(projectName)) throw new UsageError(`"${name}" is not a usable project name (start with a letter).`);

  const spec = {
    ...input,
    name: projectName,
    ...(flags.title && { title: flags.title }),
    ...(flags.language && { language: flags.language }),
    ...(flags.targets && { targets: flags.targets })
  };
  // An example takes its title from the name you give; your own spec keeps its title.
  if (name && !flags.title && flags.example) delete spec.title;

  const directory = path.resolve(flags.dir ?? projectName.replaceAll('_', '-'));
  await assertUsable(directory, flags.force);
  await mkdir(directory, { recursive: true });

  const result = await applySpec(directory, spec, { force: flags.force });
  await writeSecrets(directory);
  if (!flags['no-git']) spawnSync('git', ['init', '--quiet'], { cwd: directory, stdio: 'ignore' });

  let installed = false;
  if (flags.install) {
    const install = spawnSync(process.execPath, ['scripts/setup.js'], {
      cwd: directory,
      stdio: flags.json ? 'ignore' : 'inherit'
    });
    if (install.status !== 0) throw new Error(`Project created in ${directory}, but installing dependencies failed. Run "npm run setup" there.`);
    installed = true;
  }

  const relative = path.relative(process.cwd(), directory) || '.';
  return {
    ...summarize(result, flags),
    directory,
    next: [
      `cd ${relative}`,
      !installed && 'npm run setup',
      'npm run dev',
      'open http://localhost:7011 — user "admin", password is ADMIN_PASSWORD in api/.env'
    ].filter(Boolean)
  };
}
