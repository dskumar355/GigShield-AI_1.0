import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gs_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('gs_token');
      localStorage.removeItem('gs_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
};

export const userApi = {
  dashboard: () => api.get('/users/dashboard'),
  claims: () => api.get('/users/claims'),
  plans: () => api.get('/users/plans'),
  updatePlan: (plan_slug) => api.put('/users/plan', { plan_slug }),
  weatherAqi: () => api.get('/users/weather-aqi'),
};

export const claimsApi = {
  list: () => api.get('/claims'),
  submit: (payload) => api.post('/claims', payload),
  review: (claimId, payload) => api.put(`/claims/${claimId}/review`, payload),
};

export const adminApi = {
  users: () => api.get('/admin/users'),
  claims: () => api.get('/admin/claims'),
  analytics: () => api.get('/admin/analytics'),
};

export const fraudApi = {
  alerts: () => api.get('/fraud-detection/alerts'),
};

export const riskApi = {
  myScore: () => api.get('/risk-engine/my-score'),
};

export const notificationsApi = {
  list: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
};

export const paymentsApi = {
  createOrder: (plan_slug) => api.post('/payments/create-order', { plan_slug }),
  verify: (payload) => api.post('/payments/verify', payload),
};
