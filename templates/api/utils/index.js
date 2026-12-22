import { randomInt } from 'node:crypto';

export function authRequired(req, res, permissions = [], adminOnly = false) {
  if (!req.currentUser) {
    res.status(401).json({ message: '__T_loginRequired__' });
    return false;
  }
  if (req.currentUser.is_admin) return true;

  const missing = permissions.filter(permission => !req.currentUser.permissions.includes(permission));
  if (missing.length || adminOnly) {
    res.status(403).json({ message: '__T_forbidden__', permissions: missing });
    return false;
  }
  return true;
}

export function badRequest(res, error) {
  console.error(error);
  const duplicated = error?.code === 11000;
  const details = error?.errors
    ? Object.values(error.errors).map(item => item.message)
    : undefined;
  res.status(400).json({ message: duplicated ? '__T_duplicated__' : details?.join(' · ') || '__T_invalidData__' });
}

function buildQuery(query, { select, populate }) {
  if (select?.length) query.select(select.join(' '));
  if (populate?.length) query.populate(populate);
  return query;
}

export async function getAll(model, req, res) {
  try {
    const { find, page, limit, sort, count } = req.body.query;
    const query = buildQuery(model.find(find), req.body.query);
    if (page > 0 && limit > 0) query.skip((page - 1) * limit).limit(limit);
    if (sort) query.sort(sort);
    const total = count ? await model.countDocuments(find) : null;
    return { list: await query.exec(), count: total };
  } catch (error) {
    badRequest(res, error);
    return null;
  }
}

export async function getDocument(model, req, res) {
  try {
    const result = await buildQuery(model.findOne(req.body.query.find), req.body.query).exec();
    if (!result) res.status(404).json({ message: '__T_notFound__' });
    return result;
  } catch (error) {
    badRequest(res, error);
    return null;
  }
}

export function toEntity(value, Entity) {
  if (value == null) return null;
  if (Array.isArray(value)) return value.map(item => toEntity(item, Entity));
  return value._bsontype === 'ObjectId' ? value : new Entity(value);
}

export function mapper(doc, Entity) {
  if (!doc) return doc;
  return { ...new Entity(doc._doc ?? doc) };
}

export function makeHeaven(length) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length }, () => characters[randomInt(characters.length)]).join('');
}

export function durationToMilliseconds(duration) {
  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  const match = /^(\d+)([smhd])$/.exec(duration);
  if (!match) throw new Error('JWT_TIME must look like 30m, 8h or 7d');
  return Number(match[1]) * units[match[2]];
}
