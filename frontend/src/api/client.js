const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

const buildHeaders = async (auth, extraHeaders = {}) => {
  const headers = {
    ...extraHeaders,
  };

  if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const token = await auth.getToken?.();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (auth.mode === 'demo' && auth.user) {
    headers['x-demo-user-id'] = auth.user.id;
    headers['x-demo-role'] = auth.user.role;
    headers['x-demo-user-name'] = auth.user.name;
  }

  return headers;
};

export async function apiRequest(path, options = {}, auth) {
  const headers = await buildHeaders(auth, options.headers || {});
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error?.message || 'Request failed.');
  }

  return payload.data;
}
