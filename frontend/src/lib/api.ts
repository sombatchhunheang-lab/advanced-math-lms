const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

export function getAccessToken(): string | null {
  return localStorage.getItem('math_lms_access_token');
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem('math_lms_access_token', accessToken);
  localStorage.setItem('math_lms_refresh_token', refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem('math_lms_access_token');
  localStorage.removeItem('math_lms_refresh_token');
}

async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem('math_lms_refresh_token');
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.accessToken && data.refreshToken) {
      setTokens(data.accessToken, data.refreshToken);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, ...fetchOpts } = options;
  const headers = new Headers(fetchOpts.headers || {});
  if (!(fetchOpts.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getAccessToken();
  if (token && !skipAuth) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res = await fetch(`${API_BASE}${endpoint}`, { ...fetchOpts, headers });
  if (res.status === 401 && !skipAuth && endpoint !== '/auth/login' && endpoint !== '/auth/refresh') {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      headers.set('Authorization', `Bearer ${getAccessToken()}`);
      res = await fetch(`${API_BASE}${endpoint}`, { ...fetchOpts, headers });
    }
  }

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      errMsg = errBody.error || errMsg;
    } catch {
      // ignore non-json error
    }
    throw new Error(errMsg);
  }

  return (await res.json()) as T;
}

export async function downloadAuthorizedFile(endpoint: string, fallbackFilename: string): Promise<void> {
  const token = getAccessToken();
  const url = endpoint.startsWith('http')
    ? endpoint
    : endpoint.startsWith('/api/v1')
    ? `${API_BASE.replace(/\/api\/v1$/, '')}${endpoint}`
    : `${API_BASE}${endpoint}`;

  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(`Download failed (${res.status})`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : fallbackFilename;

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
