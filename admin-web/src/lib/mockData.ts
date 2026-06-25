/* ── 단지 ── */
export const mockComplex = {
  id: '11111111-1111-1111-1111-111111111111',
  name: '테스트 아파트',
  address: '서울시 강남구 테헤란로 123',
  manager_name: '홍길동',
  manager_email: 'admin@test.com',
  is_active: true,
  movement_time_limit: 5,
  boundary: {
    type: 'Polygon',
    coordinates: [[[127.0276, 37.4979],[127.0286, 37.4979],[127.0286, 37.4989],[127.0276, 37.4989],[127.0276, 37.4979]]],
  },
};

/* ── 통계 ── */
export const mockStats = {
  residents: 42,
  vehicles: 38,
  movements_today: 7,
  pending_penalties: 2,
};

/* ── 입주자 ── */
export const mockResidents = Array.from({ length: 12 }, (_, i) => ({
  id: `res-${i + 1}`,
  name: ['김입주','이입주','박입주','최입주','정입주','강입주','조입주','윤입주','장입주','임입주','한입주','오입주'][i],
  unit_number: `${101 + Math.floor(i / 4)}동${501 + (i % 4)}호`,
  is_active: i !== 3 && i !== 8,
  suspended_at: i === 3 ? '2026-05-10T09:00:00Z' : null,
  created_at: `2026-0${(i % 5) + 1}-${10 + i}T08:00:00Z`,
}));

/* ── 차량 ── */
export const mockVehicles = [
  { id: 'v-1',  resident_id: 'res-1',  plate_number: '12가 3456', vehicle_model: '아반떼',   manufacturer: '현대' },
  { id: 'v-2',  resident_id: 'res-2',  plate_number: '34나 5678', vehicle_model: 'K5',       manufacturer: '기아' },
  { id: 'v-3',  resident_id: 'res-3',  plate_number: '56다 7890', vehicle_model: '쏘나타',   manufacturer: '현대' },
  { id: 'v-4',  resident_id: 'res-4',  plate_number: '78라 1234', vehicle_model: '그랜저',   manufacturer: '현대' },
  { id: 'v-5',  resident_id: 'res-5',  plate_number: '90마 2345', vehicle_model: '카니발',   manufacturer: '기아' },
  { id: 'v-6',  resident_id: 'res-5',  plate_number: '11바 0001', vehicle_model: 'EV6',      manufacturer: '기아' },
  { id: 'v-7',  resident_id: 'res-6',  plate_number: '11바 3456', vehicle_model: '스포티지', manufacturer: '기아' },
  { id: 'v-8',  resident_id: 'res-7',  plate_number: '22사 4567', vehicle_model: '투싼',     manufacturer: '현대' },
  { id: 'v-9',  resident_id: 'res-8',  plate_number: '33아 5678', vehicle_model: '팰리세이드',manufacturer: '현대' },
  { id: 'v-10', resident_id: 'res-9',  plate_number: '44자 6789', vehicle_model: '모하비',   manufacturer: '기아' },
  { id: 'v-11', resident_id: 'res-10', plate_number: '55차 7890', vehicle_model: '아이오닉5', manufacturer: '현대' },
  { id: 'v-12', resident_id: 'res-11', plate_number: '66카 8901', vehicle_model: 'EV9',      manufacturer: '기아' },
];

/* ── 이동 현황 ── */
export const mockMovements = [
  { id: 'mv-1', requester_name: '김입주', unit_number: '101동501호', plate_number: '12가 3456', vehicle_model: '아반떼', status: 'completed',       started_at: '2026-06-19T09:12:00Z', completed_at: '2026-06-19T09:15:30Z', elapsed_seconds: 210, is_overtime: false, boundary_breach: false },
  { id: 'mv-2', requester_name: '이입주', unit_number: '101동502호', plate_number: '34나 5678', vehicle_model: 'K5',    status: 'completed',       started_at: '2026-06-19T10:03:00Z', completed_at: '2026-06-19T10:11:20Z', elapsed_seconds: 500, is_overtime: true,  boundary_breach: false },
  { id: 'mv-3', requester_name: '박입주', unit_number: '102동201호', plate_number: '56다 7890', vehicle_model: '쏘나타', status: 'boundary_breach', started_at: '2026-06-19T11:30:00Z', completed_at: null,                   elapsed_seconds: 180, is_overtime: false, boundary_breach: true  },
  { id: 'mv-4', requester_name: '최입주', unit_number: '102동202호', plate_number: '78라 1234', vehicle_model: '그랜저', status: 'completed',       started_at: '2026-06-19T13:45:00Z', completed_at: '2026-06-19T13:48:00Z', elapsed_seconds: 180, is_overtime: false, boundary_breach: false },
  { id: 'mv-5', requester_name: '정입주', unit_number: '103동301호', plate_number: '90마 2345', vehicle_model: '카니발', status: 'completed',       started_at: '2026-06-19T14:22:00Z', completed_at: '2026-06-19T14:30:50Z', elapsed_seconds: 530, is_overtime: true,  boundary_breach: false },
  { id: 'mv-6', requester_name: '강입주', unit_number: '103동302호', plate_number: '11바 3456', vehicle_model: '스포티지', status: 'in_progress',   started_at: '2026-06-19T15:55:00Z', completed_at: null,                   elapsed_seconds: null, is_overtime: false, boundary_breach: false },
  { id: 'mv-7', requester_name: '조입주', unit_number: '101동503호', plate_number: '22사 4567', vehicle_model: '투싼',   status: 'completed',       started_at: '2026-06-18T09:10:00Z', completed_at: '2026-06-18T09:13:20Z', elapsed_seconds: 200, is_overtime: false, boundary_breach: false },
  { id: 'mv-8', requester_name: '윤입주', unit_number: '101동504호', plate_number: '33아 5678', vehicle_model: '팰리세이드', status: 'timed_out',   started_at: '2026-06-18T11:00:00Z', completed_at: '2026-06-18T11:09:15Z', elapsed_seconds: 555, is_overtime: true,  boundary_breach: false },
];

/* ── 패널티 현황 ── */
export const mockPenalties = [
  { id: 'pen-1', requester_name: '이입주', unit_number: '101동502호', plate_number: '34나 5678', reason: 'overtime',        overtime_seconds: 200, amount: 0, status: 'pending',        created_at: '2026-06-19T10:11:20Z' },
  { id: 'pen-2', requester_name: '정입주', unit_number: '103동301호', plate_number: '90마 2345', reason: 'overtime',        overtime_seconds: 230, amount: 0, status: 'pending',        created_at: '2026-06-19T14:30:50Z' },
  { id: 'pen-3', requester_name: '윤입주', unit_number: '101동504호', plate_number: '33아 5678', reason: 'overtime',        overtime_seconds: 255, amount: 0, status: 'unpaid_blocked', created_at: '2026-06-18T11:09:15Z' },
  { id: 'pen-4', requester_name: '박입주', unit_number: '102동201호', plate_number: '56다 7890', reason: 'boundary_breach', overtime_seconds: null, amount: 0, status: 'pending',       created_at: '2026-06-19T11:30:00Z' },
];

/* ── 사고 접수 ── */
export const mockIncidents = [
  { id: 'inc-1', movement_id: 'mv-2', owner_name: '이입주', owner_unit: '101동502호', requester_name: '이입주', plate_number: '34나 5678', vehicle_model: 'K5', occurred_at: '2026-06-19T10:11:20Z', description: '이동 중 좌측 문콕 발생한 것으로 추정', video_url: 'https://example.com/blackbox/mv-2.mp4', status: 'pending' },
  { id: 'inc-2', movement_id: 'mv-3', owner_name: '박입주', owner_unit: '102동201호', requester_name: '박입주', plate_number: '56다 7890', vehicle_model: '쏘나타', occurred_at: '2026-06-19T11:30:00Z', description: '경계 이탈 후 후방 범퍼 긁힘', video_url: 'https://example.com/blackbox/mv-3.mp4', status: 'pending' },
  { id: 'inc-3', movement_id: 'mv-7', owner_name: '조입주', owner_unit: '101동503호', requester_name: '조입주', plate_number: '22사 4567', vehicle_model: '투싼', occurred_at: '2026-06-18T09:13:20Z', description: '주차 후 전면 범퍼 이상 발견', video_url: null, status: 'resolved' },
];

/* ── 포인트 내역 ── */
export const mockPoints = [
  { id: 'pt-1', user_name: '김입주', unit_number: '101동501호', movement_id: 'mv-1', plate_number: '12가 3456', points: 100, reason: '차량 이동 완료', created_at: '2026-06-19T09:15:30Z', status: 'paid' },
  { id: 'pt-2', user_name: '최입주', unit_number: '102동202호', movement_id: 'mv-4', plate_number: '78라 1234', points: 100, reason: '차량 이동 완료', created_at: '2026-06-19T13:48:00Z', status: 'paid' },
  { id: 'pt-3', user_name: '조입주', unit_number: '101동503호', movement_id: 'mv-7', plate_number: '22사 4567', points: 100, reason: '차량 이동 완료', created_at: '2026-06-18T09:13:20Z', status: 'held' },
  { id: 'pt-4', user_name: '이입주', unit_number: '101동502호', movement_id: 'mv-2', plate_number: '34나 5678', points: 100, reason: '차량 이동 완료', created_at: '2026-06-19T10:11:20Z', status: 'cancelled' },
];

/* ── 딜레이 유틸 ── */
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

/* ── Mock API ── */
export const mockAdminApi = {
  login: async (_email: string, _password: string) => {
    await delay();
    return { data: { token: 'mock-token', admin: { id: 'admin-1', name: '홍길동', email: 'admin@test.com', complex_id: '11111111-1111-1111-1111-111111111111' } } };
  },

  getComplex: async () => { await delay(); return { data: mockComplex }; },

  updateBoundary: async (_geojson: object) => { await delay(500); return { data: { message: '단지 경계가 등록되었습니다.' } }; },

  getResidents: async (params?: { page?: number; limit?: number; search?: string }) => {
    await delay();
    const search = params?.search?.toLowerCase() || '';
    const filtered = search
      ? mockResidents.filter((r) => r.name.includes(search) || r.unit_number.includes(search))
      : mockResidents;
    const withVehicles = filtered.map((r) => ({
      ...r,
      vehicles: mockVehicles.filter((v) => v.resident_id === r.id),
    }));
    return { data: { residents: withVehicles, total: filtered.length, page: 1, limit: 20 } };
  },

  addResident: async (data: { name: string; unit_number: string; phone: string }) => {
    await delay(400);
    mockResidents.push({ id: `res-new-${Date.now()}`, name: data.name, unit_number: data.unit_number, is_active: true, suspended_at: null, created_at: new Date().toISOString() });
    return { data: { id: `res-new-${Date.now()}`, ...data } };
  },

  uploadResidentsCsv: async (_file: File) => { await delay(800); return { data: { inserted: 3, skipped: 1 } }; },

  suspendResident: async (id: string, suspend: boolean) => {
    await delay(300);
    const r = mockResidents.find((r) => r.id === id);
    if (r) { r.is_active = !suspend; r.suspended_at = suspend ? new Date().toISOString() : null; }
    return { data: { message: suspend ? '정지되었습니다.' : '해제되었습니다.' } };
  },

  deleteResident: async (id: string) => {
    await delay(300);
    const r = mockResidents.find((r) => r.id === id);
    if (r) r.is_active = false;
    return { data: { message: '비활성화되었습니다.' } };
  },

  updateResident: async (id: string, data: { name: string; unit_number: string }) => {
    await delay(300);
    const r = mockResidents.find((r) => r.id === id);
    if (r) { r.name = data.name; r.unit_number = data.unit_number; }
    return { data: { message: '수정되었습니다.' } };
  },

  updateVehicle: async (vehicleId: string, data: { plate_number: string; vehicle_model: string }) => {
    await delay(300);
    const v = mockVehicles.find((v) => v.id === vehicleId);
    if (v) { v.plate_number = data.plate_number; v.vehicle_model = data.vehicle_model; }
    return { data: { message: '차량 정보가 수정되었습니다.' } };
  },

  updatePenaltyStatus: async (id: string, status: string) => {
    await delay(300);
    const p = mockPenalties.find((p) => p.id === id);
    if (p) p.status = status;
    return { data: { message: '상태가 변경되었습니다.' } };
  },

  updateTimeLimit: async (minutes: number) => {
    await delay(300);
    mockComplex.movement_time_limit = minutes;
    return { data: { message: '이동 제한 시간이 저장되었습니다.' } };
  },

  getIncidents: async (params?: { page?: number; status?: string }) => {
    await delay();
    let list = [...mockIncidents];
    if (params?.status && params.status !== 'all') list = list.filter((i) => i.status === params.status);
    const page = params?.page || 1;
    const limit = 10;
    return { data: { incidents: list.slice((page - 1) * limit, page * limit), total: list.length } };
  },

  updateIncidentStatus: async (id: string, status: string) => {
    await delay(300);
    const inc = mockIncidents.find((i) => i.id === id);
    if (inc) inc.status = status;
    return { data: { message: '처리 상태가 변경되었습니다.' } };
  },

  getPoints: async (params?: { page?: number; status?: string }) => {
    await delay();
    let list = [...mockPoints];
    if (params?.status && params.status !== 'all') list = list.filter((p) => p.status === params.status);
    const page = params?.page || 1;
    const limit = 10;
    return { data: { points: list.slice((page - 1) * limit, page * limit), total: list.length } };
  },

  getStats: async () => { await delay(); return { data: mockStats }; },

  getMovements: async (params?: { page?: number; status?: string; date?: string; date_from?: string; date_to?: string }) => {
    await delay();
    let list = [...mockMovements];
    if (params?.status && params.status !== 'all') list = list.filter((m) => m.status === params.status);
    if (params?.date === 'today') {
      list = list.filter((m) => m.started_at.startsWith('2026-06-19'));
    } else if (params?.date_from || params?.date_to) {
      const from = params.date_from ? new Date(params.date_from) : new Date(0);
      const to   = params.date_to   ? new Date(params.date_to + 'T23:59:59') : new Date();
      list = list.filter((m) => { const d = new Date(m.started_at); return d >= from && d <= to; });
    }
    const page = params?.page || 1;
    const limit = 10;
    return { data: { movements: list.slice((page - 1) * limit, page * limit), total: list.length } };
  },

  getPenalties: async (params?: { page?: number; status?: string }) => {
    await delay();
    let list = [...mockPenalties];
    if (params?.status && params.status !== 'all') list = list.filter((p) => p.status === params.status);
    const page = params?.page || 1;
    const limit = 10;
    return { data: { penalties: list.slice((page - 1) * limit, page * limit), total: list.length } };
  },
};
