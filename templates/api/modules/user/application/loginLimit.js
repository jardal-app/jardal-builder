const WINDOW = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map();

export default function loginLimit(req, res, next) {
  const key = `${req.ip}|${String(req.body?.username ?? '').toLowerCase()}`;
  const now = Date.now();
  const entry = failures.get(key);
  const active = entry && now - entry.since < WINDOW ? entry : null;

  if (active && active.count >= MAX_FAILURES) {
    return res.status(429).json({ message: '__T_tooManyAttempts__' });
  }

  res.on('finish', () => {
    if (res.statusCode !== 401) return failures.delete(key);
    if (failures.size > 10_000) failures.clear();
    failures.set(key, { since: active?.since ?? now, count: (active?.count ?? 0) + 1 });
  });
  next();
}
