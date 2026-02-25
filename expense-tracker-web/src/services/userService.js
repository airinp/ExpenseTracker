import apiClient from './apiClient';

const userService = {
  getProfile:              ()     => apiClient.get('/api/users/me'),
  updateProfile:           (data) => apiClient.put('/api/users/me', data),
  changePassword:          (data) => apiClient.put('/api/users/me/password', data),
  updatePreferredCurrency: (code) => apiClient.put('/api/users/me/preferred-currency', { preferredCurrency: code }),
};

export default userService;
