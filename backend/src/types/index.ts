export interface User {
  id: string;
  resident_id: string | null;
  email: string | null;
  name: string;
  phone_hash: string;
  role: 'owner' | 'requester' | 'admin';
  is_active: boolean;
  location_consent: boolean;
  fcm_token: string | null;
  created_at: Date;
}

export interface Complex {
  id: string;
  name: string;
  address: string;
  boundary: any; // GeoJSON polygon
  manager_email: string;
  manager_name: string;
  is_active: boolean;
}

export interface Resident {
  id: string;
  complex_id: string;
  name: string;
  unit_number: string;
  phone_hash: string;
  is_active: boolean;
}

export interface Vehicle {
  id: string;
  owner_id: string;
  plate_number: string;
  vehicle_model: string;
  manufacturer: 'hyundai' | 'kia' | 'other';
  connected_car_token: string | null;
  is_active: boolean;
  qr_active: boolean;
  token_permission: 'same_complex' | 'members_only' | 'manual';
}

export interface QrCode {
  id: string;
  vehicle_id: string;
  code_hash: string;
  is_active: boolean;
  issued_at: Date;
}

export interface Token {
  id: string;
  vehicle_id: string;
  requester_id: string;
  qr_code_id: string;
  token_value: string;
  issued_location: { lat: number; lng: number } | null;
  status: 'pending' | 'active' | 'used' | 'expired' | 'rejected';
  expires_at: Date;
  used_at: Date | null;
  created_at: Date;
}

export interface MovementSession {
  id: string;
  token_id: string;
  vehicle_id: string;
  requester_id: string;
  status: 'in_progress' | 'completed' | 'boundary_breach' | 'timed_out';
  started_at: Date;
  completed_at: Date | null;
  is_overtime: boolean;
  boundary_breach: boolean;
}

// Express request에 user 정보 추가
declare global {
  namespace Express {
    interface Request {
      user?: User & { complex_id?: string };
    }
  }
}
