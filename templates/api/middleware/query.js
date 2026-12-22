import { sanitizeQuery } from '../utils/sanitize.js';

export default function query(req, res, next) {
  req.body ??= {};
  req.body.query = sanitizeQuery(req.body.query);
  next();
}
