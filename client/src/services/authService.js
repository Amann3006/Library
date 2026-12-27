import { apiRequest } from '../api/http.js';

export const signupRequest = (payload) =>
  apiRequest('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const loginRequest = (payload) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const logoutRequest = () =>
  apiRequest('/auth/logout', {
    method: 'POST',
  });

export const getCurrentUser = () => apiRequest('/auth/me');
