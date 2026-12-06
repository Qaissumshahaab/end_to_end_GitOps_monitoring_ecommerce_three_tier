// src/utils/api.js
//
// Backend URL resolution (highest priority first):
//   1. VITE_API_BASE_URL from the environment (.env, .env.local, host
//      platform config, etc.) — if set, this always wins, no matter what
//      else is configured.
//   2. Otherwise, a same-origin relative "/api" path, which relies on the
//      Vite dev proxy in vite.config.js (or a reverse proxy in production)
//      to forward requests to the backend.
//
// VITE_API_BASE_URL should include the /api prefix, e.g.
//   VITE_API_BASE_URL=http://localhost:5000/api
// but if it's provided without one, it's added automatically so requests
// never silently miss the /api prefix either way.
const resolveApiBaseUrl = () => {
  const envUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!envUrl) return null;

  const withoutTrailingSlash = envUrl.replace(/\/+$/, '');
  return /\/api$/i.test(withoutTrailingSlash) ? withoutTrailingSlash : `${withoutTrailingSlash}/api`;
};

const API_BASE_URL = resolveApiBaseUrl();

const formatUrl = (endpoint) => {
  let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  // Normalize away any leading "/api" the caller might already include, so
  // joining it back on below (for either the env base URL or the relative
  // fallback) never produces a duplicated "/api/api/...".
  if (cleanEndpoint === '/api') {
    cleanEndpoint = '';
  } else if (cleanEndpoint.startsWith('/api/')) {
    cleanEndpoint = cleanEndpoint.slice(4);
  }

  if (API_BASE_URL) {
    return `${API_BASE_URL}${cleanEndpoint}`;
  }

  return `/api${cleanEndpoint}`;
};

const request = async (endpoint, options = {}) => {
  const url = formatUrl(endpoint);
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);

  let data;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMessage =
      (data && (data.message || data.error || data.msg)) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${response.status}`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

export const api = {
  get: (endpoint, options = {}) =>
    request(endpoint, { method: 'GET', ...options }),

  post: (endpoint, body, options = {}) =>
    request(endpoint, { method: 'POST', body, ...options }),

  put: (endpoint, body, options = {}) =>
    request(endpoint, { method: 'PUT', body, ...options }),

  delete: (endpoint, options = {}) =>
    request(endpoint, { method: 'DELETE', ...options }),
};

export default api;
