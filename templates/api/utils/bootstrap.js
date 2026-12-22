import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import Permission from '../modules/permission/model.js';
import Group from '../modules/group/model.js';
import User from '../modules/user/infraestructure/UserModel.js';
import { nextSequence } from './database.js';
import { basePermissions } from './permissions.js';
import { modulePermissions } from '../modules/permissions.generated.js';

async function syncPermissions() {
  const wanted = new Map([...basePermissions, ...modulePermissions].map(p => [p.codename, p.name]));
  const stored = await Permission.find();

  for (const permission of stored) {
    if (!wanted.has(permission.codename)) {
      await User.updateMany({}, { $pull: { permissions: permission.id } });
      await Group.updateMany({}, { $pull: { permissions: permission.id } });
      await permission.deleteOne();
    } else if (permission.name !== wanted.get(permission.codename)) {
      permission.name = wanted.get(permission.codename);
      await permission.save();
    }
  }

  const existing = new Set(stored.map(p => p.codename));
  for (const [codename, name] of wanted) {
    if (existing.has(codename)) continue;
    await new Permission({ codename, name, number: await nextSequence('permission') }).save();
  }
}

async function ensureAdministrator() {
  if (await User.exists({ is_admin: true })) return;
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString('base64url');
  await new User({
    name: '__T_administrator__',
    username,
    password: await bcrypt.hash(password, 10),
    is_admin: true,
    is_active: true
  }).save();
  const shown = process.env.ADMIN_PASSWORD ? '(ADMIN_PASSWORD from .env)' : password;
  console.log(`Administrator created: ${username} / ${shown}`);
}

export async function bootstrap() {
  await syncPermissions();
  await ensureAdministrator();
}
