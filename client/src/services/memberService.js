import { apiRequest } from '../api/http.js';

export const getMembers = ({ search = '', signal } = {}) => {
  const trimmed = typeof search === 'string' ? search.trim() : '';
  return apiRequest('/members', {
    params: trimmed ? { search: trimmed } : undefined,
    signal,
  }).then((response) => ({
    ...response,
    data: Array.isArray(response?.data) ? response.data : [],
  }));
};

export const createMember = (payload, { signal } = {}) =>
  apiRequest('/members', {
    method: 'POST',
    data: payload,
    signal,
  });

export const updateMember = (id, payload, { signal } = {}) =>
  apiRequest(`/members/${encodeURIComponent(id)}`, {
    method: 'PUT',
    data: payload,
    signal,
  });

export const deleteMember = (id, { signal } = {}) =>
  apiRequest(`/members/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal,
  });
