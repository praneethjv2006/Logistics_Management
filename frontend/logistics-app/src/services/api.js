import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  directLogin: (data) => api.post('/auth/direct-login', data),
  getDemoAccess: () => api.get('/auth/demo-access'),
  registerFirst: (data) => api.post('/auth/register-first', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  getUsersByRole: (role) => api.get(`/auth/users/role/${role}`),
  updateUser: (id, data) => api.put(`/auth/users/${id}`, data),
  toggleUser: (id) => api.patch(`/auth/users/${id}/toggle`),
};

// Warehouses
export const warehouseAPI = {
  getAll: () => api.get('/warehouse'),
  getById: (id) => api.get(`/warehouse/${id}`),
  getByCity: (city) => api.get(`/warehouse/city/${city}`),
  create: (data) => api.post('/warehouse', data),
  update: (id, data) => api.put(`/warehouse/${id}`, data),
};

// Inventory
export const inventoryAPI = {
  getAll: (warehouseId) => api.get('/inventory', { params: { warehouseId } }),
  getById: (id) => api.get(`/inventory/${id}`),
  getLowStock: (warehouseId) => api.get('/inventory/low-stock', { params: { warehouseId } }),
  create: (data) => api.post('/inventory', data),
  update: (id, data) => api.put(`/inventory/${id}`, data),
  recordMovement: (data) => api.post('/inventory/movement', data),
  getMovements: (params) => api.get('/inventory/movements', { params }),
};

// Shipments
export const shipmentAPI = {
  getAll: (params) => api.get('/shipment', { params }),
  getById: (id) => api.get(`/shipment/${id}`),
  track: (trackingId) => api.get(`/shipment/track/${encodeURIComponent(trackingId)}`),
  create: (data) => api.post('/shipment', data),
  updateStatus: (id, data) => api.patch(`/shipment/${id}/status`, data),
  assign: (id, assignedTo) => api.patch(`/shipment/${id}/assign`, { assignedTo }),
};

// Dashboard
export const dashboardAPI = {
  getStats: (warehouseId) => api.get('/dashboard/stats', { params: { warehouseId } }),
  getMonthlyReport: (months, warehouseId) => api.get('/dashboard/monthly-report', { params: { months, warehouseId } }),
};

// Audit
export const auditAPI = {
  getLogs: (params) => api.get('/auditlog', { params }),
  getCount: (params) => api.get('/auditlog/count', { params }),
};

export default api;
