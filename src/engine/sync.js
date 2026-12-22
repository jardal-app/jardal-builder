import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzipSync, gzipSync } from 'node:zlib';

const run = promisify(execFile);
const STATE_DIR = '.jardal';
export const CONFLICT_SUFFIX = '.jardal-new';
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf)$/i;

const toBuffer = content => (Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8'));
// Line endings are ignored so that a Windows checkout does not look like a custom edit.
const normalized = (file, buffer) =>
  BINARY.test(file) ? buffer : Buffer.from(buffer.toString('utf8').replaceAll('\r\n', '\n'), 'utf8');
const hash = (file, buffer) => createHash('sha256').update(normalized(file, buffer)).digest('hex');

const readOptional = async file => {
  try {
    return await readFile(file);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};

export async function readState(projectDir) {
  const manifest = await readOptional(path.join(projectDir, STATE_DIR, 'manifest.json'));
  if (!manifest) return null;
  const packed = await readOptional(path.join(projectDir, STATE_DIR, 'base.json.gz'));
  const { base = {}, offered = {} } = packed ? JSON.parse(gunzipSync(packed).toString('utf8')) : {};
  return { ...JSON.parse(manifest.toString('utf8')), base, offered };
}

async function writeState(projectDir, files, generator, unresolved) {
  const hashes = {};
  const base = {};
  const offered = {};
  for (const [file, { content, once }] of files) {
    const buffer = toBuffer(content);
    const conflict = unresolved.get(file);
    // While a conflict is open the old ancestor stays, so the next change still merges from it.
    if (conflict) {
      if (conflict.previous) hashes[file] = conflict.previous;
      if (conflict.base !== undefined) base[file] = conflict.base;
      offered[file] = buffer.toString('utf8');
      continue;
    }
    hashes[file] = hash(file, buffer);
    if (!once && !BINARY.test(file)) base[file] = buffer.toString('utf8');
  }
  const directory = path.join(projectDir, STATE_DIR);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'manifest.json'), `${JSON.stringify({ generator, files: hashes }, null, 1)}\n`);
  await writeFile(path.join(directory, 'base.json.gz'), gzipSync(JSON.stringify({ base, offered }), { level: 9 }));
}

async function merge(current, base, next) {
  const directory = await mkdtemp(path.join(tmpdir(), 'jardal-merge-'));
  try {
    const paths = ['yours', 'previous', 'generated'].map(name => path.join(directory, name));
    await Promise.all([current, base, next].map((content, i) => writeFile(paths[i], content)));
    const { stdout } = await run(
      'git',
      ['merge-file', '-p', '-L', 'yours', '-L', 'previous', '-L', 'generated', ...paths],
      { maxBuffer: 32 * 1024 * 1024 }
    );
    return stdout;
  } catch {
    return null;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function plan(projectDir, files, state, force) {
  const actions = [];
  const unresolved = new Map();
  const report = { created: [], updated: [], merged: [], deleted: [], kept: [], conflicts: [], orphaned: [] };

  for (const [file, { content, once }] of files) {
    const next = toBuffer(content);
    const disk = await readOptional(path.join(projectDir, file));
    let previous = state?.files?.[file];
    let base = state?.base?.[file];
    const offered = state?.offered?.[file];
    const pending = offered !== undefined && (await readOptional(path.join(projectDir, file + CONFLICT_SUFFIX))) !== null;
    // Deleting the .jardal-new file marks the conflict as resolved.
    if (offered !== undefined && !pending) {
      base = offered;
      previous = hash(file, toBuffer(offered));
    }
    let conflicted = false;
    const write = (bucket, data = next) => {
      report[bucket].push(file);
      actions.push({ file, data });
    };

    if (once) {
      if (disk === null && previous === undefined) write('created');
    } else if (disk === null) {
      // A generated file you deleted stays deleted until its content changes.
      if (previous !== hash(file, next)) write('created');
    } else if (hash(file, disk) === hash(file, next)) {
      // Already up to date.
    } else if (previous === hash(file, disk)) {
      write('updated');
    } else if (previous === hash(file, next)) {
      report.kept.push(file);
    } else {
      const merged = base === undefined ? null : await merge(normalized(file, disk), base, next);
      if (merged !== null) write('merged', Buffer.from(merged, 'utf8'));
      else if (force) write('updated');
      else {
        conflicted = true;
        report.conflicts.push(file);
        unresolved.set(file, { previous, base });
        actions.push({ file: file + CONFLICT_SUFFIX, data: next });
      }
    }
    if (pending && !conflicted) actions.push({ file: file + CONFLICT_SUFFIX, data: null });
  }

  for (const [file, previous] of Object.entries(state?.files ?? {})) {
    if (files.has(file)) continue;
    if (state.offered[file] !== undefined && (await readOptional(path.join(projectDir, file + CONFLICT_SUFFIX))) !== null) {
      actions.push({ file: file + CONFLICT_SUFFIX, data: null });
    }
    const disk = await readOptional(path.join(projectDir, file));
    if (disk === null) continue;
    if (hash(file, disk) === previous) {
      report.deleted.push(file);
      actions.push({ file, data: null });
    } else {
      report.orphaned.push(file);
    }
  }

  return { actions, report, unresolved };
}

async function removeEmptyParents(projectDir, file) {
  let directory = path.dirname(file);
  while (directory !== '.') {
    const full = path.join(projectDir, directory);
    if ((await readdir(full)).length) return;
    await rmdir(full);
    directory = path.dirname(directory);
  }
}

/**
 * Writes a render into the project, preserving custom code: untouched files are replaced,
 * edited files are kept or three-way merged, and real conflicts are left beside the file.
 */
export async function sync(projectDir, files, { dryRun = false, force = false, generator } = {}) {
  const state = await readState(projectDir);
  const { actions, report, unresolved } = await plan(projectDir, files, state, force);
  if (dryRun) return report;

  for (const { file, data } of actions) {
    const full = path.join(projectDir, file);
    if (data === null) {
      await unlink(full);
      await removeEmptyParents(projectDir, file);
    } else {
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, data);
    }
  }
  await writeState(projectDir, files, generator, unresolved);
  return report;
}

export async function pendingConflicts(projectDir) {
  const state = await readState(projectDir);
  const found = await Promise.all(Object.keys(state?.offered ?? {}).map(async file =>
    (await readOptional(path.join(projectDir, file + CONFLICT_SUFFIX))) ? file + CONFLICT_SUFFIX : null
  ));
  return found.filter(Boolean);
}
