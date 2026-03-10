import apiClient from './apiClient';

export const transactionService = {
  getAll: () => apiClient.get('/api/transactions'),
  create: (data) => apiClient.post('/api/transactions', data),
  createTransfer: (data) => apiClient.post('/api/transactions/transfer', data),
  update: (id, data) => apiClient.put(`/api/transactions/${id}`, data),
  delete: (id) => apiClient.delete(`/api/transactions/${id}`),
};

export const categoryService = {
  getAll: () => apiClient.get('/api/categories'),
  create: (data) => apiClient.post('/api/categories', data),
  update: (id, data) => apiClient.put(`/api/categories/${id}`, data),
  delete: (id) => apiClient.delete(`/api/categories/${id}`),
};

export const transactionTypeService = {
  getAll: () => apiClient.get('/api/transaction-types'),
};

export const bankAccountService = {
  getAll: (includeDeleted = false) => apiClient.get('/api/bank-accounts', { params: { includeDeleted } }),
  getAllDeleted: () => apiClient.get('/api/bank-accounts/deleted'),
  create: (data) => apiClient.post('/api/bank-accounts', data),
  update: (id, data) => apiClient.put(`/api/bank-accounts/${id}`, data),
  delete: (id) => apiClient.delete(`/api/bank-accounts/${id}`),
  restore: (id) => apiClient.post(`/api/bank-accounts/${id}/restore`),
};

export const transactionPlanService = {
  getAll: (yearMonth) => apiClient.get('/api/transaction-plans', { params: yearMonth ? { yearMonth } : {} }),
  getById: (id) => apiClient.get(`/api/transaction-plans/${id}`),
  create: (data) => apiClient.post('/api/transaction-plans', data),
  update: (id, data) => apiClient.put(`/api/transaction-plans/${id}`, data),
  delete: (id) => apiClient.delete(`/api/transaction-plans/${id}`),
};
