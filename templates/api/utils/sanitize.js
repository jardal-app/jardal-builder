const OPERATORS = new Set([
  '$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$nin', '$and', '$or', '$nor', '$not',
  '$exists', '$regex', '$options'
]);
// Filtering or sorting by these would leak their values one query at a time.
const PRIVATE_KEYS = /(^|\.)(password|unlock_code)$/;

function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => (key.startsWith('$') ? OPERATORS.has(key) : !PRIVATE_KEYS.test(key)))
      .map(([key, item]) => [key, clean(item)])
  );
}

const fieldList = value =>
  [].concat(value ?? [])
    .filter(item => typeof item === 'string')
    .flatMap(item => item.split(/\s+/))
    .filter(item => item && !item.startsWith('+') && !PRIVATE_KEYS.test(item));

export function sanitizeQuery(query) {
  if (!query || typeof query !== 'object') return {};
  return {
    ...query,
    find: clean(query.find ?? {}),
    sort: clean(query.sort ?? {}),
    select: fieldList(query.select),
    populate: fieldList(query.populate)
  };
}
