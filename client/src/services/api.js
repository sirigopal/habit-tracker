import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let message = 'Unable to connect to server. Please check your connection.';
    if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.code === 'ECONNABORTED') {
      message = 'Request timed out. Please try again.';
    } else if (error.message && error.response) {
      message = error.message;
    }
    const enhancedError = new Error(message);
    enhancedError.status = error.response?.status;
    enhancedError.details = error.response?.data?.details;
    return Promise.reject(enhancedError);
  }
);

export const healthApi = {
  check: () => api.get('/health'),
};

export const habitsApi = {
  getAll: (params = {}) => api.get('/habits', { params }),
  getById: (id, params = {}) => api.get(`/habits/${id}`, { params }),
  create: (payload) => api.post('/habits', payload),
  update: (id, payload) => api.put(`/habits/${id}`, payload),
  remove: (id) => api.delete(`/habits/${id}`),
};

export const checkInsApi = {
  create: (habitId, date, referenceDate) =>
    api.post(`/habits/${habitId}/checkins`, { date, referenceDate }),
  remove: (habitId, date, referenceDate) =>
    api.delete(`/habits/${habitId}/checkins/${date}`, {
      params: referenceDate ? { referenceDate } : {},
    }),
  getAll: (params = {}) => api.get('/checkins', { params }),
};

export const analyticsApi = {
  get: (params = {}) => api.get('/analytics', { params }),
};

export default api;
