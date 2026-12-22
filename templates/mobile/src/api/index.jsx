import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4014',
  timeout: 90000,
  headers: { 'Content-Type': 'application/json' },
  // The session lives in an HttpOnly cookie.
  withCredentials: true
});

// Empty inputs are sent as null so that clearing a field is saved.
const emptyToNull = value => {
  if (value === '') return null;
  if (Array.isArray(value)) return value.map(emptyToNull);
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, emptyToNull(item)]));
  }
  return value;
};

client.interceptors.request.use(config => {
  if (config.data && Object.getPrototypeOf(config.data) === Object.prototype) {
    config.data = emptyToNull(config.data);
  }
  return config;
});

export default client;
