/**
 * Lightweight client helper for the VPS Node API (/api/*).
 * Falls back gracefully when running standalone without the backend running.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function requestJson(path, options = {}) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return { ok: false, error: 'Fetch unavailable' };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 20000) : null;

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller?.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    if (timeout) clearTimeout(timeout);

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, status: response.status, error: data?.error || `HTTP ${response.status}` };
    }
    return { ok: true, data };
  } catch (err) {
    if (timeout) clearTimeout(timeout);
    return { ok: false, error: err?.message || 'VPS API unreachable' };
  }
}

export function apiGet(path) {
  return requestJson(path, { method: 'GET' });
}

export function apiPost(path, body) {
  return requestJson(path, {
    method: 'POST',
    body: JSON.stringify(body || {})
  });
}

export function apiPut(path, body) {
  return requestJson(path, {
    method: 'PUT',
    body: JSON.stringify(body || {})
  });
}

export function apiDelete(path) {
  return requestJson(path, { method: 'DELETE' });
}
