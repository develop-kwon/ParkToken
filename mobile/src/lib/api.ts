import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { IS_MOCK, mockAuthApi, mockVehicleApi, mockTokenApi, mockMovementApi } from './mockData';

export { IS_MOCK };

const BASE_URL = 'http://localhost:4000';

export const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      await AsyncStorage.removeItem('auth_token');
    }
    return Promise.reject(err);
  }
);

export const authApi = IS_MOCK ? mockAuthApi : {
  register: (data: {
    name: string; email: string; password: string; phone: string;
    unit_number?: string; complex_id?: string;
  }) => api.post('/api/auth/register', data),

  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),

  logout: () => api.post('/api/auth/logout'),

  updateFcmToken: (fcm_token: string) =>
    api.patch('/api/auth/fcm-token', { fcm_token }),

  updateLocationConsent: (consent: boolean) =>
    api.patch('/api/auth/location-consent', { consent }),
};

export const vehicleApi = IS_MOCK ? mockVehicleApi : {
  getVehicles: () => api.get('/api/vehicles'),

  addVehicle: (data: {
    plate_number: string; vehicle_model: string; manufacturer: string;
    connected_car_account?: string; connected_car_password?: string;
  }) => api.post('/api/vehicles', data),

  issueQr: (vehicleId: string) =>
    api.post(`/api/vehicles/${vehicleId}/qr`),

  setQrActive: (vehicleId: string, active: boolean) =>
    api.patch(`/api/vehicles/${vehicleId}/qr-active`, { active }),

  setPermission: (vehicleId: string, permission: string, start: string | null = null, end: string | null = null) =>
    api.patch(`/api/vehicles/${vehicleId}/permission`, { permission, auto_approve_start: start, auto_approve_end: end }),

  getMovements: (vehicleId: string, page = 1) =>
    api.get(`/api/vehicles/${vehicleId}/movements`, { params: { page } }),

  uploadIncidentVideo: (movementId: string, videoUri: string) => {
    const form = new FormData();
    form.append('video', { uri: videoUri, type: 'video/mp4', name: 'incident.mp4' } as any);
    return api.post(`/api/movements/${movementId}/incident-video`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const tokenApi = IS_MOCK ? mockTokenApi : {
  requestToken: (data: {
    vehicle_id: string; qr_id: string; code_hash: string; lat: number; lng: number;
  }) => api.post('/api/tokens/request', data),

  approveToken: (tokenId: string) =>
    api.post(`/api/tokens/${tokenId}/approve`),

  rejectToken: (tokenId: string) =>
    api.post(`/api/tokens/${tokenId}/reject`),

  useToken: (tokenId: string, lat: number, lng: number) =>
    api.post(`/api/tokens/${tokenId}/use`, { lat, lng }),
};

export const movementApi = IS_MOCK ? mockMovementApi : {
  sendGps: (sessionId: string, lat: number, lng: number) =>
    api.post(`/api/movements/${sessionId}/gps`, { lat, lng }),

  complete: (sessionId: string) =>
    api.post(`/api/movements/${sessionId}/complete`),

  getHistory: (page = 1) =>
    api.get('/api/movements/history', { params: { page } }),
};
