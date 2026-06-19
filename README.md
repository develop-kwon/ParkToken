# ParkToken

QR 코드 기반 이중주차 차량 이동 요청 서비스 (MVP: 아파트 단지 모드)

## 서비스 개요

입주자가 자신의 차량에 QR 스티커를 부착하면, 이중주차로 막힌 차량의 운전자가 QR을 스캔해 이동 토큰을 발급받고, 차주의 승인 없이도 안전하게 차량을 이동할 수 있습니다.

## 프로젝트 구조

```
ParkToken/
├── backend/          # Express + TypeScript + PostgreSQL API 서버
├── admin-web/        # Next.js 관리자 웹 (단지 관리자용)
└── mobile/           # React Native + Expo 모바일 앱 (입주자/요청자용)
```

## 기술 스택

| 영역 | 기술 |
|------|------|
| Backend | Node.js, Express, TypeScript, PostgreSQL, Redis |
| Admin Web | Next.js 14, Tailwind CSS |
| Mobile | React Native, Expo SDK 54, React Navigation v7 |
| 인증 | JWT, BCrypt |
| 알림 | Firebase FCM |

## 시작하기

### 사전 준비

- Node.js 18+
- PostgreSQL 14+
- Redis
- Expo Go 앱 (모바일 테스트용)

### 환경변수 설정

**backend/.env**
```env
PORT=4000
DATABASE_URL=postgresql://user:password@localhost:5432/parktoken
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_jwt_secret
```

**admin-web/.env.local**
```env
NEXT_PUBLIC_API_URL=http://localhost:4000
# 백엔드 없이 UI 개발 시
NEXT_PUBLIC_DEV_MOCK=true
```

### 설치 및 실행

```bash
# 전체 의존성 설치
npm run install:all

# 백엔드 실행 (포트 4000)
npm run backend

# 관리자 웹 실행 (포트 3001)
npm run admin

# 모바일 앱 실행
cd mobile && npm start
```

### DB 초기화

```bash
# 마이그레이션 실행
npm run db:migrate

# 시드 데이터 삽입 (개발용)
cd backend && npx ts-node src/db/seed.ts
```

## Mock 모드

백엔드 없이 UI를 개발/테스트할 수 있습니다.

**Admin Web**: `admin-web/.env.local`에 `NEXT_PUBLIC_DEV_MOCK=true` 설정

**Mobile**: `mobile/src/lib/mockData.ts`에서 `IS_MOCK = true` (기본값)
- 자동 로그인 (김입주 / test@parktoken.kr)
- 차량 2대 (아반떼, K5) 포함 목 데이터

## 주요 기능

### 모바일 앱
- 입주자 회원가입 / 로그인
- 차량 등록 및 QR 스티커 발급 신청
- QR 스캔 → 이동 토큰 발급 → 차량 잠금 해제
- 이동 중 GPS 추적 및 경계 이탈 감지
- 이동 이력 조회

### 관리자 웹
- 단지 대시보드 (이동 현황, 입주자/차량 통계)
- 입주자 관리 (등록, 수정, 차량 정보 변경)
- 이동 현황 조회 (날짜 범위 필터)
- 패널티 관리 (납부 확인)
