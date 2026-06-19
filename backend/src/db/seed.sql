-- 테스트용 시드 데이터
-- 실행: psql $DATABASE_URL -f src/db/seed.sql

-- 테스트 단지 등록
INSERT INTO complexes (id, name, address, manager_email, manager_name)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  '테스트 아파트',
  '서울시 강남구 테헤란로 123',
  'admin@test.com',
  '홍길동'
);

-- 관리사무소 관리자 계정 (비밀번호: test1234!)
-- bcrypt hash of "test1234!"
INSERT INTO complex_admins (complex_id, email, password_hash, name)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'admin@test.com',
  '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewX2aH5WW5hE4E5i',
  '홍길동'
);

-- 테스트 입주자 등록 (휴대폰: 01012345678 → SHA-256 해시)
INSERT INTO residents (complex_id, name, unit_number, phone_hash)
VALUES
  ('11111111-1111-1111-1111-111111111111', '김입주', '101동101호',
   encode(sha256('01012345678'::bytea), 'hex')),
  ('11111111-1111-1111-1111-111111111111', '이입주', '101동102호',
   encode(sha256('01087654321'::bytea), 'hex')),
  ('11111111-1111-1111-1111-111111111111', '박입주', '102동201호',
   encode(sha256('01011112222'::bytea), 'hex'));
