import { apiRequest } from './http.js';

export const checkHealth = () => apiRequest('/health');

export const getBooks = (search = '') => {
  const trimmed = search.trim();
  const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
  return apiRequest(`/books${query}`);
};

export const createBook = (payload) =>
  apiRequest('/books', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateBook = (id, payload) =>
  apiRequest(`/books/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const deleteBook = (id) =>
  apiRequest(`/books/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
