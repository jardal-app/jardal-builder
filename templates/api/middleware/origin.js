import { config } from '../config.js';

// Multipart uploads skip CORS preflight, so the session cookie alone would allow CSRF.
export default function originGuard(req, res, next) {
  const { origin } = req.headers;
  const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (!safe && origin && !config.corsOrigins.includes(origin)) {
    return res.status(403).json({ message: '__T_originNotAllowed__' });
  }
  next();
}
