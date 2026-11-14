// Tiny fetch wrapper: adds the JWT, parses JSON, throws readable errors.
const BASE = import.meta.env.VITE_API_URL || '';

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#13181f"/><g fill="none" stroke="#4fd1ff" stroke-width="3" opacity=".6"><circle cx="300" cy="200" r="46"/><circle cx="300" cy="200" r="14"/></g><text x="300" y="300" fill="#8993a4" font-family="sans-serif" font-size="18" text-anchor="middle">image unavailable</text></svg>');

export const imgUrl = (p) => (!p ? PLACEHOLDER : p.startsWith('/uploads') ? BASE + p : p);
export const onImgError = (e) => { if (e.currentTarget.src !== PLACEHOLDER) e.currentTarget.src = PLACEHOLDER; };
export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

// [VIVA: AUTHENTICATION on React side] Every request sends 'Authorization: Bearer <token>'.
export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: form || (body && JSON.stringify(body)) });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.errors?.map((e) => e.message).join(', ') || data.message || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}
