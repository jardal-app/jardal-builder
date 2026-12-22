const pad = number => String(number).padStart(2, '0');
const isBlank = value => value === undefined || value === null || value === '';

export const isEmpty = value => isBlank(value) || (Array.isArray(value) && !value.length);

export const formatList = (value, key) =>
  [].concat(value ?? [])
    .map(item => (key ? item?.[key] : item))
    .filter(item => !isBlank(item))
    .join(', ');

// Plain dates are stored as midnight UTC, so they are read back in UTC.
export const formatDate = value => (value ? new Date(value).toLocaleDateString('__LOCALE__', { timeZone: 'UTC' }) : '');
export const formatDateTime = value => (value ? new Date(value).toLocaleString('__LOCALE__') : '');

const localDate = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const localTime = date => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const today = () => localDate(new Date());
export const nowTime = () => localTime(new Date());
export const nowDateTime = () => `${today()}T${nowTime()}`;

export const toDateInput = value => (value ? String(value).slice(0, 10) : '');
export const toDateTimeInput = value => {
  if (!value) return '';
  const date = new Date(value);
  return `${localDate(date)}T${localTime(date)}`;
};
export const toIso = value => (value ? new Date(value).toISOString() : value);
