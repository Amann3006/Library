import axios from 'axios';
import { API_BASE_URL, clientConfig } from '../config/env.js';

export class ApiError extends Error {
  constructor(message, status = 0, details = [], { isCanceled = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.isCanceled = isCanceled;
  }
}

export const isRequestCanceled = (error) =>
  Boolean(
    error?.isCanceled ||
      axios.isCancel(error) ||
      error?.code === 'ERR_CANCELED' ||
      error?.name === 'AbortError' ||
      error?.name === 'CanceledError'
  );

/**
 * Normalizes any Axios error into a consistent ApiError so UI components
 * always receive predictable status codes, messages, and field details.
 */
export function normalizeAxiosError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (isRequestCanceled(error)) {
    return new ApiError('Request canceled.', 0, [], { isCanceled: true });
  }

  if (error?.code === 'ECONNABORTED') {
    return new ApiError(
      'Request timed out. Please verify the backend server is responsive.',
      408
    );
  }

  if (!error?.response) {
    return new ApiError(
      'Unable to reach the API server. Make sure the backend is running via "npm run dev".',
      0
    );
  }

  const { status, data } = error.response;
  const message =
    (data && typeof data === 'object' && typeof data.message === 'string' && data.message) ||
    `Request failed with status ${status}.`;
  const details =
    data && typeof data === 'object' && Array.isArray(data.details) ? data.details : [];

  return new ApiError(message, status, details);
}

/**
 * Shared Axios instance configured from client/src/config/env.js.
 * Uses relative /api base URL (forwarded by Vite proxy in dev) and sends HTTP-only cookies.
 */
export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: clientConfig.apiTimeoutMs,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeAxiosError(error))
);

/**
 * Unified request helper supporting AbortController signals, query params,
 * and both Axios (`data`) and fetch-style (`body`) payloads.
 */
export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    data,
    params,
    headers,
    signal,
  } = options;

  let payload = data;
  if (payload === undefined && body !== undefined) {
    if (typeof body === 'string') {
      try {
        payload = JSON.parse(body);
      } catch {
        payload = body;
      }
    } else {
      payload = body;
    }
  }

  const response = await httpClient.request({
    url: path.startsWith('/') ? path : `/${path}`,
    method,
    data: payload,
    params,
    signal,
    headers: {
      ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
  });

  if (response.data === '' || response.data === undefined || response.data === null) {
    return null;
  }

  if (typeof response.data !== 'object') {
    throw new ApiError(
      'Received an unexpected response from the server. Check API proxy settings.',
      response.status || 502
    );
  }

  return response.data;
}

export { API_BASE_URL };
