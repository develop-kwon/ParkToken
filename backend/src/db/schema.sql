-- ParkToken Database Schema
-- PostgreSQL + PostGIS

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 단지 (Apartment Complex)
-- ============================================================
CREATE TABLE complexes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(100) NOT NULL,
  address       TEXT NOT NULL,
  -- 주차장 경계 폴리곤 (PostGIS)
  boundary      GEOGRAPHY(POLYGON, 4326),
  manager_email VARCHAR(255) UNIQUE NOT NULL,
  manager_name  VARCHAR(100) NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 관리사무소 관리자 계정
-- ============================================================
CREATE TABLE complex_admins (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  complex_id   UUID NOT NULL REFERENCES complexes(id) ON DELETE CASCADE,
  email        VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name         VARCHAR(100) NOT NULL,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  totp_secret  VARCHAR(100),           -- 2FA
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 입주자 (Resident) — 관리사무소가 등록
-- ============================================================
CREATE TABLE residents (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  complex_id    UUID NOT NULL REFERENCES complexes(id) ON DELETE CASCADE,
  name          VARCHAR(100) NOT NULL,
  unit_number   VARCHAR(50) NOT NULL,  -- 동·호수
  phone_hash    VARCHAR(255) NOT NULL, -- SHA-256 해시
  is_active     BOOLEAN NOT NULL DEFAULT true,
  suspended_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(complex_id, unit_number)
);

-- ============================================================
-- 사용자 계정 (차주 / 요청자)
-- ============================================================
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resident_id   UUID REFERENCES residents(id) ON DELETE SET NULL,
  email         VARCHAR(255) UNIQUE,
  password_hash VARCHAR(255),
  name          VARCHAR(100) NOT NULL,
  phone_hash    VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL DEFAULT 'owner',  -- owner | requester | admin
  is_active     BOOLEAN NOT NULL DEFAULT true,
  location_consent BOOLEAN NOT NULL DEFAULT false,
  fcm_token     TEXT,                  -- 푸시 알림 토큰
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 차량
-- ============================================================
CREATE TABLE vehicles (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plate_number        VARCHAR(20) NOT NULL UNIQUE,
  vehicle_model       VARCHAR(100) NOT NULL,
  manufacturer        VARCHAR(50) NOT NULL,  -- hyundai | kia | other
  connected_car_token TEXT,                  -- 커넥티드카 API 인증 토큰 (암호화)
  is_active           BOOLEAN NOT NULL DEFAULT true,
  qr_active           BOOLEAN NOT NULL DEFAULT true,
  -- 토큰 허용 수준: same_complex | members_only | manual
  token_permission    VARCHAR(30) NOT NULL DEFAULT 'same_complex',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- QR 코드 스티커
-- ============================================================
CREATE TABLE qr_codes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id    UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  code_hash     VARCHAR(255) NOT NULL UNIQUE, -- 서버 서명값 해시
  is_active     BOOLEAN NOT NULL DEFAULT true,
  issued_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ
);

-- ============================================================
-- OTP 토큰 (이동 권한 토큰)
-- ============================================================
CREATE TABLE tokens (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id      UUID NOT NULL REFERENCES vehicles(id),
  requester_id    UUID NOT NULL REFERENCES users(id),
  qr_code_id      UUID NOT NULL REFERENCES qr_codes(id),
  token_value     TEXT NOT NULL UNIQUE,        -- AES-256 암호화 토큰값
  -- 발급 위치 (QR 스캔 위치)
  issued_location GEOGRAPHY(POINT, 4326),
  status          VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | active | used | expired | rejected
  expires_at      TIMESTAMPTZ NOT NULL,                   -- 발급 후 30초
  used_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 이동 세션 (토큰 사용 후 차량 이동 기록)
-- ============================================================
CREATE TABLE movement_sessions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  token_id        UUID NOT NULL REFERENCES tokens(id),
  vehicle_id      UUID NOT NULL REFERENCES vehicles(id),
  requester_id    UUID NOT NULL REFERENCES users(id),
  status          VARCHAR(20) NOT NULL DEFAULT 'in_progress', -- in_progress | completed | boundary_breach | timed_out
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  -- 이동 시간 초과 여부 (5분)
  is_overtime     BOOLEAN NOT NULL DEFAULT false,
  overtime_seconds INTEGER,
  -- 경계 이탈 여부
  boundary_breach BOOLEAN NOT NULL DEFAULT false,
  breach_at       TIMESTAMPTZ,
  breach_location GEOGRAPHY(POINT, 4326),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GPS 위치 로그 (AES-256 암호화 후 저장)
-- ============================================================
CREATE TABLE gps_logs (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id   UUID NOT NULL REFERENCES movement_sessions(id) ON DELETE CASCADE,
  -- 암호화된 좌표 (복호화 후 PostGIS 사용)
  location_enc TEXT NOT NULL,
  location     GEOGRAPHY(POINT, 4326), -- 검색용 (암호화 병행)
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 패널티 기록
-- ============================================================
CREATE TABLE penalties (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id   UUID NOT NULL REFERENCES movement_sessions(id),
  requester_id UUID NOT NULL REFERENCES users(id),
  reason       VARCHAR(50) NOT NULL,   -- overtime | boundary_breach
  amount       INTEGER NOT NULL DEFAULT 0, -- 원 단위 (0~5단계: 이력만 누적)
  status       VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | paid | unpaid_blocked
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 이동 영상 (토큰 사용 중 녹화)
-- ============================================================
CREATE TABLE movement_videos (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id   UUID NOT NULL REFERENCES movement_sessions(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,    -- S3 or 로컬 경로
  duration_sec INTEGER,
  expires_at   TIMESTAMPTZ,      -- 1년 후 자동 파기
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 이벤트 로그 (감사 로그)
-- ============================================================
CREATE TABLE event_logs (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id     UUID,
  actor_type   VARCHAR(30),  -- user | complex_admin | system
  event_type   VARCHAR(100) NOT NULL,
  target_id    UUID,
  target_type  VARCHAR(50),
  metadata     JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 인덱스
-- ============================================================
CREATE INDEX idx_residents_complex_id ON residents(complex_id);
CREATE INDEX idx_residents_phone_hash ON residents(phone_hash);
CREATE INDEX idx_vehicles_owner_id ON vehicles(owner_id);
CREATE INDEX idx_vehicles_plate ON vehicles(plate_number);
CREATE INDEX idx_qr_codes_vehicle_id ON qr_codes(vehicle_id);
CREATE INDEX idx_tokens_vehicle_id ON tokens(vehicle_id);
CREATE INDEX idx_tokens_requester_id ON tokens(requester_id);
CREATE INDEX idx_tokens_status ON tokens(status);
CREATE INDEX idx_movement_sessions_vehicle_id ON movement_sessions(vehicle_id);
CREATE INDEX idx_gps_logs_session_id ON gps_logs(session_id);
CREATE INDEX idx_event_logs_actor_id ON event_logs(actor_id);
CREATE INDEX idx_event_logs_event_type ON event_logs(event_type);

-- PostGIS 공간 인덱스
CREATE INDEX idx_complexes_boundary ON complexes USING GIST(boundary);
CREATE INDEX idx_gps_logs_location ON gps_logs USING GIST(location);
CREATE INDEX idx_tokens_issued_location ON tokens USING GIST(issued_location);

-- ============================================================
-- 자동 updated_at 갱신 트리거
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_complexes_updated_at
  BEFORE UPDATE ON complexes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_vehicles_updated_at
  BEFORE UPDATE ON vehicles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
