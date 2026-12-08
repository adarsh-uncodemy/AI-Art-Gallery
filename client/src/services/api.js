// The only place that talks to the backend. Cookies carry the login, so no token is kept in localStorage.
const BASE = import.meta.env.VITE_API_URL || '/api';

export async function api(path, { method = 'GET', body, query } = {}) {
  const url = new URL(BASE + path, window.location.origin);
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  });
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'X-Requested-With': 'fetch', ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Cannot reach the server. Check your connection and try again.'), { code: 'NETWORK' });
  }
  let json = null;
  try { json = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !json || !json.success) {
    const err = new Error(json?.error?.message || 'Something went wrong. Please try again.');
    err.code = json?.error?.code || 'ERROR';
    err.status = res.status;
    throw err;
  }
  return json.data;
}
