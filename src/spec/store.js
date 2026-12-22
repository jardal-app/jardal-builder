import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SpecError, parseSpec } from './normalize.js';

export const SPEC_FILE = 'jardal.json';

export class UsageError extends Error {}

export async function findProject(start) {
  let directory = path.resolve(start);
  for (;;) {
    try {
      await readFile(path.join(directory, SPEC_FILE));
      return directory;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    const parent = path.dirname(directory);
    if (parent === directory) {
      throw new UsageError(`No ${SPEC_FILE} here or above ${path.resolve(start)}. Run "jardal new <name>" first.`);
    }
    directory = parent;
  }
}

export function parseJson(text, origin) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new SpecError([{ path: origin, message: `Invalid JSON: ${error.message}` }]);
  }
}

export async function readSpecInput(source) {
  if (source !== '-') return parseJson(await readFile(source, 'utf8'), source);
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return parseJson(Buffer.concat(chunks).toString('utf8'), 'stdin');
}

export async function loadSpec(projectDir) {
  return parseSpec(await readSpecInput(path.join(projectDir, SPEC_FILE)));
}

// One field per line keeps the file short to read and easy to diff.
export function formatSpec(spec) {
  const fieldLines = [];
  const marked = {
    ...spec,
    sections: spec.sections.map(section => ({
      ...section,
      modules: section.modules.map(module => ({
        ...module,
        fields: module.fields.map(field => `@@field${fieldLines.push(field) - 1}@@`)
      }))
    }))
  };
  const inline = field => `{ ${Object.entries(field).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')} }`;
  return `${JSON.stringify(marked, null, 2).replace(/"@@field(\d+)@@"/g, (_, i) => inline(fieldLines[i]))}\n`;
}

export async function saveSpec(projectDir, spec) {
  const target = path.join(projectDir, SPEC_FILE);
  await writeFile(`${target}.tmp`, formatSpec(spec));
  await rename(`${target}.tmp`, target);
}
