// In production, fall back to the deployed API when the env var is still the
// placeholder from setup. Local dev keeps using localhost / the LAN address.
const configured = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const isPlaceholder = !configured || configured.includes('your-api');
export const BASE = isPlaceholder
  ? (import.meta.env.DEV ? 'http://localhost:4000/api' : 'https://veltory-api.onrender.com/api')
  : configured;
const TOKEN_KEY = 'veltory_token';
const QUEUE_KEY = 'veltory_sales_queue';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const options = { method, headers: { ...headers } };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const token = getToken();
  if (token) options.headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE}${path}`, options);
  } catch {
    if (path === '/sales' && method === 'POST' && body?.clientRef) {
      enqueueSale(body);
      return { queued: true, offline: true };
    }
    throw new ApiError('You appear to be offline. Please check your connection.', 0);
  }

  if (!response.ok) {
    let payload = {};
    try {
      payload = await response.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(payload.error || `Request failed (${response.status})`, response.status, payload.details);
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  del: (path) => request(path, { method: 'DELETE' }),
};

export async function download(path, filename) {
  const token = getToken();
  const response = await fetch(`${BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new ApiError('Download failed', response.status);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/* ---------------- Offline POS queue ---------------- */

export function getQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

function persistQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  window.dispatchEvent(new Event('veltory:queue'));
}

export function enqueueSale(payload) {
  const queue = getQueue();
  queue.push({
    ...payload,
    clientRef: payload.clientRef || `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  });
  persistQueue(queue);
}

export async function flushQueue() {
  const queue = getQueue();
  if (!queue.length) return { flushed: 0, remaining: 0 };

  const remaining = [];
  let flushed = 0;
  const token = getToken();

  for (const sale of queue) {
    try {
      const response = await fetch(`${BASE}/sales`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(sale),
      });
      if (response.ok) flushed += 1;
      else if (response.status >= 500) remaining.push(sale);
      // 4xx means the payload can never succeed — drop it rather than loop forever.
    } catch {
      remaining.push(sale);
    }
  }

  persistQueue(remaining);
  if (flushed) window.dispatchEvent(new CustomEvent('veltory:synced', { detail: { flushed } }));
  return { flushed, remaining: remaining.length };
}

window.addEventListener('online', () => {
  flushQueue().catch(() => {});
});
