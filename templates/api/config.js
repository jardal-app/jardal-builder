import 'dotenv/config';
import { randomBytes } from 'node:crypto';

const production = process.env.NODE_ENV === 'production';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('change-me')) {
  if (production) throw new Error('JWT_SECRET must be set in production');
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  console.warn('JWT_SECRET is not set: using a temporary one, sessions end on restart.');
}
process.env.JWT_TIME ||= '8h';

export const config = {
  production,
  port: Number(process.env.PORT) || 4014,
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:7011,http://localhost:8100')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
};
