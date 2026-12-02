export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:4000/api');

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.accessToken) {
          sessionStorage.setItem('bs_access_token', data.accessToken);
          return String(data.accessToken);
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = sessionStorage.getItem('bs_access_token');
  const buildHeaders = (t: string | null) => ({
    ...(init.body && typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers || {}),
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  });

  let res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: buildHeaders(token),
  });

  if (res.status === 401 && token) {
    const freshToken = await refreshAccessToken();
    if (freshToken) {
      res = await fetch(`${API_BASE}${path}`, {
        ...init,
        credentials: 'include',
        headers: buildHeaders(freshToken),
      });
    }
  }

  return res;
}
