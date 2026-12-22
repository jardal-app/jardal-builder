const OPERATORS = { equal: '$eq', greater: '$gt', less: '$lt', greaterOrEqual: '$gte', lessOrEqual: '$lte' };

const escapeRegex = text => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const textCondition = value => ({ $regex: escapeRegex(value), $options: 'i' });

function compare(value, parse) {
  const input = value && typeof value === 'object' ? value : { value, value_condition: 'equal' };
  if (input.value === undefined || input.value === null || input.value === '') return null;
  const parsed = parse(input.value);
  if (parsed === null) return null;
  return { [OPERATORS[input.value_condition] ?? '$eq']: parsed };
}

const toNumber = value => (value !== '' && Number.isFinite(Number(value)) ? Number(value) : null);
const toDate = value => (Number.isNaN(Date.parse(value)) ? null : new Date(value));

async function condition(type, value) {
  const kind = typeof type === 'string' ? type : type.kind;
  switch (kind) {
    case 'number':
      return compare(value, toNumber);
    case 'date':
      return compare(value, toDate);
    case 'boolean':
      if (value === true || value === 'true') return true;
      return value === false || value === 'false' ? false : null;
    case 'ref': {
      const inner = await condition(type.type ?? 'text', value);
      if (inner === null) return null;
      const matches = await type.model.find({ [type.field]: inner }).select('_id').limit(500);
      return { $in: matches.map(match => match._id) };
    }
    default:
      return typeof value === 'string' && value ? textCondition(value) : null;
  }
}

/**
 * Builds a MongoDB filter from the search box. `definitions` maps each searchable key to
 * 'text', 'number', 'date', 'boolean' or { kind: 'ref', model, field }. The key 'all'
 * searches every definition that accepts the value.
 */
export async function buildSearch(params = {}, definitions) {
  const everything = params.all !== undefined && params.all !== null && params.all !== '';
  const clauses = [];
  for (const [key, type] of Object.entries(definitions)) {
    const value = everything ? params.all : params[key];
    if (value === undefined || value === null || value === '') continue;
    if (everything && (type === 'boolean' || (type === 'number' && toNumber(value) === null))) continue;
    if (everything && type === 'date' && !/^\d{4}-\d{2}-\d{2}/.test(value)) continue;
    const result = await condition(type, value);
    if (result !== null) clauses.push({ [type.path ?? key]: result });
  }
  if (!clauses.length) return everything ? { _id: null } : {};
  if (everything) return { $or: clauses };
  return { $and: clauses };
}
