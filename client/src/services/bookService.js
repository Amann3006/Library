import { apiRequest } from '../api/http.js';

export const checkHealth = ({ signal } = {}) =>
  apiRequest('/health', { signal });

export const getBooks = ({ search = '', signal } = {}) => {
  const trimmed = typeof search === 'string' ? search.trim() : '';
  return apiRequest('/books', {
    params: trimmed ? { search: trimmed } : undefined,
    signal,
  }).then((response) => {
    const rows = Array.isArray(response?.data) ? response.data : [];
    return { ...response, data: rows };
  });
};

export const createBook = (payload, { signal } = {}) =>
  apiRequest('/books', {
    method: 'POST',
    data: payload,
    signal,
  });

export const updateBook = (id, payload, { signal } = {}) =>
  apiRequest(`/books/${encodeURIComponent(id)}`, {
    method: 'PUT',
    data: payload,
    signal,
  });

export const deleteBook = (id, { signal } = {}) =>
  apiRequest(`/books/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal,
  });
