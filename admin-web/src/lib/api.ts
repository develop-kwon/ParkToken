import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({ baseURL: BASE_URL });

// 요청 인터셉터: JWT 자동 첨부
api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 응답 인터셉터: 401 시 로그인 페이지로
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('admin_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const adminApi = {
  login: (email: string, password: string) =>
    api.post('/api/admin/auth/login', { email, password }),

  getComplex: () => api.get('/api/complex/me'),

  updateBoundary: (geojson: object) => api.put('/api/complex/boundary', { geojson }),

  getResidents: (params?: { page?: number; limit?: number; search?: string }) =>
    api.get('/api/complex/residents', { params }),

  addResident: (data: { name: string; unit_number: string; phone: string }) =>
    api.post('/api/complex/residents', data),

  uploadResidentsCsv: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/complex/residents/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  suspendResident: (id: string, suspend: boolean) =>
    api.patch(`/api/complex/residents/${id}/suspend`, { suspend }),

  deleteResident: (id: string) => api.delete(`/api/complex/residents/${id}`),

  getStats: () => api.get('/api/complex/stats'),
};
