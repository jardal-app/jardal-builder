import jwt from 'jsonwebtoken';
import User from '../modules/user/infraestructure/UserModel.js';

export function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

export default async function authentication(req, res, next) {
  const cookie = req.cookies?.heaven;
  const claims = verifyToken(cookie ? cookie.slice(7, -7) : null);
  // Checked on every request so that disabling or deleting an account ends its sessions at once.
  req.currentUser = claims && await User.exists({ _id: claims.id, is_active: true }) ? claims : null;
  next();
}
