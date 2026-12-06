import axios from 'axios';

const TOKEN_KEY = 'smartagri_token';

export const storage = {
  get() {
    try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  /** remember = true keeps the session after the browser closes. */
  set(t, remember = true) {
    try {
      this.clear();
      (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, t);
    } catch { /* storage unavailable */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
  },
};

// VITE_API_URL can point at a deployed backend; in development Vite proxies /api to :8080.
const api = axios.create({ baseURL: (import.meta.env.VITE_API_URL || '') + '/api', timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = storage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      storage.clear();
      const p = window.location.pathname;
      if (p.startsWith('/admin') || p.startsWith('/farmer') || p.startsWith('/buyer')) window.location.href = '/login?expired=1';
    }
    return Promise.reject(err);
  }
);

/** Human-readable message from any API error. */
export function errorMessage(err) {
  if (!err) return '';
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (!err.response) return 'Cannot reach the server. Is the backend running?';
  return `Request failed (${err.response.status})`;
}

export function fieldErrors(err) {
  return err?.response?.data?.fieldErrors || {};
}

export default api;
