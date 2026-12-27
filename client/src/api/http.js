const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Shared fetch wrapper using the environment-configured API base URL (/api in dev via Vite proxy).
 * Parses JSON consistently and turns HTTP/network failures into clean ApiError instances.
 */
export async function apiRequest(path, options = {}) {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      credentials: 'include', // Always send/receive HTTP-only auth cookies.
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the API server. Make sure the backend is running via "npm run dev".',
      0
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}.`,
      response.status,
      Array.isArray(data?.details) ? data.details : []
    );
  }

  return data;
}

export { API_BASE_URL };
