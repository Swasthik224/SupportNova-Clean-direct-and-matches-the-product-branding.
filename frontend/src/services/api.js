export const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 || res.status === 201 ? await res.json().catch(() => null) : await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || 'Request failed. Please try again.');
  return data;
}
