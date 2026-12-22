// Boots the API of an installed generated project, signs in and lists every module.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseEnv } from 'node:util';

const project = path.resolve(process.argv[2] ?? '.');
const spec = JSON.parse(await readFile(path.join(project, 'jardal.json'), 'utf8'));
const env = parseEnv(await readFile(path.join(project, 'api', '.env'), 'utf8'));
const base = `http://localhost:${env.PORT || 4014}`;

const api = spawn(process.execPath, ['index.js'], { cwd: path.join(project, 'api'), stdio: 'inherit' });

async function waitUntilReady() {
  // The first start may have to download MongoDB.
  for (let attempt = 0; attempt < 600; attempt++) {
    if (api.exitCode !== null) throw new Error('The API stopped while starting');
    const response = await fetch(`${base}/health`).catch(() => null);
    if (response?.ok) return;
    await sleep(1000);
  }
  throw new Error('The API did not start in 10 minutes');
}

async function post(route, body, cookie) {
  const response = await fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`${route} answered ${response.status}: ${await response.text()}`);
  return response;
}

try {
  await waitUntilReady();
  const login = await post('/user/login', { username: env.ADMIN_USERNAME || 'admin', password: env.ADMIN_PASSWORD });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const modules = spec.sections.flatMap(section => section.modules).map(module => module.name);
  for (const name of ['user', 'group', 'permission', ...modules]) {
    await post(`/${name}/list`, {}, cookie);
    console.log(`ok  /${name}/list`);
  }
  console.log('Smoke test passed');
} finally {
  api.kill('SIGINT');
}
