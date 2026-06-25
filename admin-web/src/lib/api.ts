import axios from 'axios';
import { mockAdminApi } from './mockData';

const IS_MOCK = process.env.NEXT_PUBLIC_DEV_MOCK === 'true';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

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

export const adminApi = IS_MOCK ? mockAdminApi : {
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

  updateResident: (id: string, data: { name: string; unit_number: string }) =>
    api.patch(`/api/complex/residents/${id}`, data),

  updateVehicle: (vehicleId: string, data: { plate_number: string; vehicle_model: string }) =>
    api.patch(`/api/complex/vehicles/${vehicleId}`, data),

  updatePenaltyStatus: (id: string, status: string) =>
    api.patch(`/api/complex/penalties/${id}/status`, { status }),

  getStats: () => api.get('/api/complex/stats'),

  getMovements: (params?: { page?: number; status?: string; date?: string }) =>
    api.get('/api/complex/movements', { params }),

  getPenalties: (params?: { page?: number; status?: string }) =>
    api.get('/api/complex/penalties', { params }),

  updateTimeLimit: (minutes: number) =>
    api.patch('/api/complex/settings', { movement_time_limit: minutes }),

  getIncidents: (params?: { page?: number; status?: string }) =>
    api.get('/api/complex/incidents', { params }),

  updateIncidentStatus: (id: string, status: string) =>
    api.patch(`/api/complex/incidents/${id}/status`, { status }),

  getPoints: (params?: { page?: number; status?: string }) =>
    api.get('/api/complex/points', { params }),
};
