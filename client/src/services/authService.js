import { apiRequest } from '../api/http.js';

export const signupRequest = (payload, { signal } = {}) =>
  apiRequest('/auth/signup', {
    method: 'POST',
    data: payload,
    signal,
  });

export const loginRequest = (payload, { signal } = {}) =>
  apiRequest('/auth/login', {
    method: 'POST',
    data: payload,
    signal,
  });

export const logoutRequest = ({ signal } = {}) =>
  apiRequest('/auth/logout', {
    method: 'POST',
    signal,
  });

export const getCurrentUser = ({ signal } = {}) =>
  apiRequest('/auth/me', { signal });
