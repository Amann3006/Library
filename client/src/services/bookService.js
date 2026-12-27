import { apiRequest } from '../api/http.js';

export const checkHealth = () => apiRequest('/health');

export const getBooks = ({ search = '', category = '' } = {}) => {
  const params = new URLSearchParams();
  if (typeof search === 'string' && search.trim()) {
    params.set('search', search.trim());
  }
  const query = params.toString() ? `?${params.toString()}` : '';
  return apiRequest(`/books${query}`).then((response) => {
    const rows = Array.isArray(response?.data) ? response.data : [];
    // Apply client-side category filter while backend handles title/author search.
    const filtered =
      category && category !== 'all'
        ? rows.filter((book) => book.category === category)
        : rows;
    return { ...response, data: filtered, allBooks: rows };
  });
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
