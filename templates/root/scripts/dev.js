// Runs the apps named on the command line together, prefixing their output.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const apps = process.argv.slice(2).filter(app => existsSync(`${root}${app}/package.json`));
const children = [];

const stop = code => {
  for (const child of children) child.kill('SIGTERM');
  process.exitCode = code;
};

for (const app of apps) {
  const child = spawn('npm', ['run', 'dev'], { cwd: `${root}${app}`, shell: process.platform === 'win32' });
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on('line', line => console.log(`[${app}] ${line}`));
  }
  child.on('exit', code => {
    if (code) stop(code);
  });
  children.push(child);
}

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0));
