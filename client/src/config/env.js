/**
 * Centralized frontend runtime configuration backed by Vite environment variables.
 * Only VITE_* variables are exposed to the browser — never place backend secrets here.
 */
const parsePositiveInt = (raw, fallback) => {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const normalizeBaseUrl = (raw) => {
  if (typeof raw !== 'string' || !raw.trim()) {
    return '/api';
  }
  return raw.trim().replace(/\/+$/, '');
};

export const buildClientConfig = (env = {}) => ({
  apiBaseUrl: normalizeBaseUrl(env.VITE_API_BASE_URL),
  apiTimeoutMs: parsePositiveInt(env.VITE_API_TIMEOUT_MS, 10000),
  searchDebounceMs: parsePositiveInt(env.VITE_SEARCH_DEBOUNCE_MS, 250),
  toastDurationMs: parsePositiveInt(env.VITE_TOAST_DURATION_MS, 4000),
});

export const clientConfig = buildClientConfig(import.meta.env);
export const API_BASE_URL = clientConfig.apiBaseUrl;
