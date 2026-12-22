// Installs every app and creates api/.env with fresh secrets if it is missing.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const env = `${root}api/.env`;

if (!existsSync(env)) {
  const content = readFileSync(`${env}.example`, 'utf8')
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`)
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${randomBytes(12).toString('base64url')}`);
  writeFileSync(env, content, { mode: 0o600 });
  console.log('Created api/.env (the admin password is inside).');
}

for (const app of ['api', 'web', 'mobile']) {
  if (!existsSync(`${root}${app}/package.json`)) continue;
  console.log(`\nInstalling ${app}...`);
  const result = spawnSync('npm', ['install'], { cwd: `${root}${app}`, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('\nDone. Start with: npm run dev');
