import apiClient from './apiClient';

export const authService = {
  login: (username, password) =>
    apiClient.post('/api/auth/login', { username, password }),

  register: (username, email, password) =>
    apiClient.post('/api/auth/register', { username, email, password }),
};
