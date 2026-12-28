import { apiRequest } from '../api/http.js';

export const getBorrows = ({ status = '', signal } = {}) => {
  const params = {};
  if (status && status !== 'all') {
    params.status = status;
  }
  return apiRequest('/borrows', {
    params: Object.keys(params).length > 0 ? params : undefined,
    signal,
  }).then((response) => ({
    ...response,
    data: Array.isArray(response?.data) ? response.data : [],
  }));
};

export const issueBookRequest = (payload, { signal } = {}) =>
  apiRequest('/borrows', {
    method: 'POST',
    data: payload,
    signal,
  });

export const returnBookRequest = (id, { signal } = {}) =>
  apiRequest(`/borrows/${encodeURIComponent(id)}/return`, {
    method: 'PATCH',
    signal,
  });
