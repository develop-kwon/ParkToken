const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

const mockUser = {
  id: 'user-1',
  name: '김입주',
  email: 'test@parktoken.kr',
  phone: '01012345678',
  location_consent: true,
  unit_number: '101동501호',
  complex_id: 'complex-1',
};

const mockVehicles: any[] = [
  {
    id: 'v-1',
    plate_number: '12가 3456',
    vehicle_model: '아반떼',
    manufacturer: '현대',
    qr_active: true,
    qr_id: 'qr-001',
    token_permission: 'member_auto',
    auto_approve_start: '07:00',
    auto_approve_end: '22:00',
  },
  {
    id: 'v-2',
    plate_number: '34나 5678',
    vehicle_model: 'K5',
    manufacturer: '기아',
    qr_active: false,
    qr_id: null,
    token_permission: 'manual',
    auto_approve_start: null,
    auto_approve_end: null,
  },
];

const mockMovements: any[] = [
  { id: 'mv-1', vehicle_id: 'v-1', requester_name: '이입주', plate_number: '12가 3456', vehicle_model: '아반떼', status: 'completed',       token_issued_at: '2026-06-19T09:10:00Z', started_at: '2026-06-19T09:12:00Z', completed_at: '2026-06-19T09:15:30Z', is_overtime: false, boundary_breach: false, incident_video_url: null },
  { id: 'mv-2', vehicle_id: 'v-1', requester_name: '박입주', plate_number: '12가 3456', vehicle_model: '아반떼', status: 'completed',       token_issued_at: '2026-06-19T13:58:00Z', started_at: '2026-06-19T14:00:00Z', completed_at: '2026-06-19T14:09:20Z', is_overtime: true,  boundary_breach: false, incident_video_url: null },
  { id: 'mv-3', vehicle_id: 'v-1', requester_name: '최입주', plate_number: '12가 3456', vehicle_model: '아반떼', status: 'timed_out',       token_issued_at: '2026-06-18T10:58:00Z', started_at: '2026-06-18T11:00:00Z', completed_at: '2026-06-18T11:09:15Z', is_overtime: true,  boundary_breach: false, incident_video_url: null },
  { id: 'mv-4', vehicle_id: 'v-1', requester_name: '정입주', plate_number: '12가 3456', vehicle_model: '아반떼', status: 'boundary_breach', token_issued_at: '2026-06-17T15:28:00Z', started_at: '2026-06-17T15:30:00Z', completed_at: null,                        is_overtime: false, boundary_breach: true,  incident_video_url: null },
];

export const mockAuthApi = {
  login: async (_email: string, _password: string) => {
    await delay(500);
    return { data: { token: 'mock-token', user: mockUser } };
  },
  register: async (_data: any) => {
    await delay(500);
    return { data: { token: 'mock-token', user: mockUser } };
  },
  logout: async () => { await delay(200); return { data: {} }; },
  updateFcmToken: async (_token: string) => { await delay(200); return { data: {} }; },
  updateLocationConsent: async (consent: boolean) => {
    await delay(200);
    mockUser.location_consent = consent;
    return { data: {} };
  },
};

export const mockVehicleApi = {
  getVehicles: async () => { await delay(); return { data: mockVehicles }; },

  addVehicle: async (data: any) => {
    await delay(500);
    const v = { id: `v-new-${Date.now()}`, ...data, qr_active: false, qr_id: null, token_permission: 'manual', auto_approve_start: null, auto_approve_end: null };
    mockVehicles.push(v);
    return { data: v };
  },

  issueQr: async (vehicleId: string) => {
    await delay(500);
    const v = mockVehicles.find((v) => v.id === vehicleId);
    if (v) { v.qr_id = `qr-${Date.now()}`; v.qr_active = true; }
    return { data: { message: 'QR 발급 완료' } };
  },

  setQrActive: async (vehicleId: string, active: boolean) => {
    await delay(300);
    const v = mockVehicles.find((v) => v.id === vehicleId);
    if (v) v.qr_active = active;
    return { data: {} };
  },

  setPermission: async (vehicleId: string, permission: string, start: string | null = null, end: string | null = null) => {
    await delay(300);
    const v = mockVehicles.find((v) => v.id === vehicleId);
    if (v) { v.token_permission = permission; v.auto_approve_start = start; v.auto_approve_end = end; }
    return { data: {} };
  },

  getMovements: async (vehicleId: string, page = 1) => {
    await delay();
    const list = mockMovements.filter((m) => m.vehicle_id === vehicleId);
    return { data: { movements: list, total: list.length } };
  },

  uploadIncidentVideo: async (movementId: string, videoUri: string) => {
    await delay(800);
    const m = mockMovements.find((m) => m.id === movementId);
    if (m) m.incident_video_url = videoUri;
    return { data: { incident_video_url: videoUri } };
  },
};

export const mockTokenApi = {
  requestToken: async (_data: any) => {
    await delay(800);
    return {
      data: {
        token_id: 'token-mock-1',
        status: 'active',
        vehicle: { plate_number: '12가 3456', vehicle_model: '아반떼' },
      },
    };
  },
  approveToken: async (_tokenId: string) => { await delay(300); return { data: {} }; },
  rejectToken:  async (_tokenId: string) => { await delay(300); return { data: {} }; },
  useToken: async (_tokenId: string, _lat: number, _lng: number) => {
    await delay(500);
    return {
      data: {
        session_id: 'session-mock-1',
        token: 'MOCK-TOKEN-XYZ',
        expires_at: new Date(Date.now() + 30000).toISOString(),
      },
    };
  },
};

export const mockMovementApi = {
  sendGps: async (_sessionId: string, _lat: number, _lng: number) => {
    await delay(100);
    return { data: {} };
  },
  complete: async (_sessionId: string) => { await delay(300); return { data: {} }; },
  getHistory: async (_page = 1) => {
    await delay();
    return { data: { movements: mockMovements, total: mockMovements.length } };
  },
};

export const IS_MOCK = true;

export const mockUser$ = mockUser;
