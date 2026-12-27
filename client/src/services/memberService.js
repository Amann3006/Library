import { apiRequest } from '../api/http.js';

export const getMembers = (search = '') => {
  const trimmed = typeof search === 'string' ? search.trim() : '';
  const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
  return apiRequest(`/members${query}`);
};

export const createMember = (payload) =>
  apiRequest('/members', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateMember = (id, payload) =>
  apiRequest(`/members/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const deleteMember = (id) =>
  apiRequest(`/members/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
