import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';
import { env } from '../config/env';
import { generateOtpToken } from '../services/crypto';
import { notifyOwnerTokenRequest } from '../services/notification';
import { remoteUnlock } from '../services/connectedCar';

const router = Router();

const ScanSchema = z.object({
  vehicle_id: z.string().uuid(),
  qr_id: z.string().uuid(),
  code_hash: z.string(),
  lat: z.number(),
  lng: z.number(),
});

// POST /api/tokens/request — QR 스캔 후 토큰 요청
router.post('/request', authenticate, async (req: Request, res: Response) => {
  const parsed = ScanSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'QR 정보가 올바르지 않습니다.' });
  }

  const { vehicle_id, qr_id, code_hash, lat, lng } = parsed.data;
  const requesterId = req.user!.id;

  // 위치정보 동의 확인
  const userResult = await query<{ location_consent: boolean; resident_id: string | null }>(
    'SELECT location_consent, resident_id FROM users WHERE id = $1',
    [requesterId]
  );
  if (!userResult.rows[0]?.location_consent) {
    return res.status(403).json({
      error: '위치정보 수집 동의가 필요합니다.',
      code: 'LOCATION_CONSENT_REQUIRED',
    });
  }

  // QR 코드 유효성 검증
  const qrResult = await query<{
    id: string; vehicle_id: string; code_hash: string; is_active: boolean;
  }>(
    'SELECT id, vehicle_id, code_hash, is_active FROM qr_codes WHERE id = $1',
    [qr_id]
  );
  const qr = qrResult.rows[0];
  if (!qr || !qr.is_active || qr.vehicle_id !== vehicle_id || qr.code_hash !== code_hash) {
    return res.status(400).json({ error: '유효하지 않거나 비활성화된 QR 코드입니다.' });
  }

  // 차량 및 차주 정보 조회
  const vehicleResult = await query<{
    id: string; owner_id: string; plate_number: string; manufacturer: string;
    connected_car_token: string | null; token_permission: string; qr_active: boolean;
    owner_name: string; resident_id: string | null;
  }>(
    `SELECT v.id, v.owner_id, v.plate_number, v.manufacturer,
            v.connected_car_token, v.token_permission, v.qr_active,
            u.name AS owner_name, u.resident_id
     FROM vehicles v JOIN users u ON u.id = v.owner_id
     WHERE v.id = $1 AND v.is_active = true`,
    [vehicle_id]
  );
  const vehicle = vehicleResult.rows[0];
  if (!vehicle || !vehicle.qr_active) {
    return res.status(404).json({ error: '차량을 찾을 수 없거나 QR이 비활성화 상태입니다.' });
  }

  // 아파트 모드: 같은 단지 입주자 검증
  if (vehicle.token_permission === 'same_complex') {
    const requesterResident = await query<{ complex_id: string }>(
      'SELECT r.complex_id FROM residents r JOIN users u ON u.resident_id = r.id WHERE u.id = $1',
      [requesterId]
    );
    const ownerResident = await query<{ complex_id: string }>(
      'SELECT r.complex_id FROM residents r JOIN users u ON u.resident_id = r.id WHERE u.id = $1',
      [vehicle.owner_id]
    );

    if (
      !requesterResident.rows[0] ||
      !ownerResident.rows[0] ||
      requesterResident.rows[0].complex_id !== ownerResident.rows[0].complex_id
    ) {
      return res.status(403).json({ error: '같은 단지 입주자만 토큰을 요청할 수 있습니다.' });
    }
  }

  // 하루 5회 초과 요청 체크 (관리자 알림)
  const todayCount = await query(
    `SELECT COUNT(*) FROM tokens
     WHERE vehicle_id = $1 AND created_at >= CURRENT_DATE`,
    [vehicle_id]
  );
  if (parseInt(todayCount.rows[0].count) >= 5) {
    // TODO: 관리자 알림 발송
    console.warn(`[Token] Vehicle ${vehicle_id} has ${todayCount.rows[0].count} requests today`);
  }

  // 수동 승인 모드: pending 상태로 저장 후 차주에게 알림
  if (vehicle.token_permission === 'manual') {
    const locationHash = crypto
      .createHash('sha256')
      .update(`${lat.toFixed(4)}:${lng.toFixed(4)}`)
      .digest('hex');
    const expiresAt = new Date(Date.now() + env.TOKEN_EXPIRES_SECONDS * 1000);

    const tokenValue = generateOtpToken(vehicle_id, requesterId, locationHash, expiresAt.getTime());
    const locationPoint = `SRID=4326;POINT(${lng} ${lat})`;

    const tokenResult = await query<{ id: string }>(
      `INSERT INTO tokens (vehicle_id, requester_id, qr_code_id, token_value, issued_location, status, expires_at)
       VALUES ($1, $2, $3, $4, ST_GeomFromEWKT($5), 'pending', $6)
       RETURNING id`,
      [vehicle_id, requesterId, qr_id, tokenValue, locationPoint, expiresAt]
    );

    await notifyOwnerTokenRequest(vehicle.owner_id, req.user!.name, vehicle.plate_number);

    return res.status(202).json({
      status: 'pending',
      token_id: tokenResult.rows[0].id,
      message: '차주에게 승인 요청을 보냈습니다. 승인 후 토큰이 발급됩니다.',
    });
  }

  // 자동 승인: 즉시 토큰 발급
  return await issueToken(req, res, vehicle, qr_id, requesterId, lat, lng);
});

async function issueToken(
  req: Request, res: Response,
  vehicle: any, qrId: string, requesterId: string,
  lat: number, lng: number
) {
  const locationHash = crypto
    .createHash('sha256')
    .update(`${lat.toFixed(4)}:${lng.toFixed(4)}`)
    .digest('hex');
  const expiresAt = new Date(Date.now() + env.TOKEN_EXPIRES_SECONDS * 1000);
  const tokenValue = generateOtpToken(vehicle.id, requesterId, locationHash, expiresAt.getTime());
  const locationPoint = `SRID=4326;POINT(${lng} ${lat})`;

  const tokenResult = await query<{ id: string }>(
    `INSERT INTO tokens (vehicle_id, requester_id, qr_code_id, token_value, issued_location, status, expires_at)
     VALUES ($1, $2, $3, $4, ST_GeomFromEWKT($5), 'active', $6)
     RETURNING id`,
    [vehicle.id, requesterId, qrId, tokenValue, locationPoint, expiresAt]
  );

  // 차주 푸시 알림
  await notifyOwnerTokenRequest(vehicle.owner_id, req.user!.name, vehicle.plate_number);

  return res.status(201).json({
    status: 'active',
    token_id: tokenResult.rows[0].id,
    token: tokenValue,
    expires_at: expiresAt.toISOString(),
    expires_in_seconds: env.TOKEN_EXPIRES_SECONDS,
    vehicle: { plate_number: vehicle.plate_number, model: vehicle.vehicle_model },
  });
}

// POST /api/tokens/:id/approve — 차주가 수동 승인
router.post('/:id/approve', authenticate, async (req: Request, res: Response) => {
  const tokenResult = await query<{
    id: string; vehicle_id: string; requester_id: string;
    status: string; expires_at: Date;
  }>(
    `SELECT t.id, t.vehicle_id, t.requester_id, t.status, t.expires_at
     FROM tokens t
     JOIN vehicles v ON v.id = t.vehicle_id
     WHERE t.id = $1 AND v.owner_id = $2`,
    [req.params.id, req.user!.id]
  );

  const token = tokenResult.rows[0];
  if (!token) return res.status(404).json({ error: '토큰을 찾을 수 없습니다.' });
  if (token.status !== 'pending') return res.status(400).json({ error: '대기 중인 토큰이 아닙니다.' });

  // 30초 재발급 (승인 시점 기준)
  const newExpiresAt = new Date(Date.now() + env.TOKEN_EXPIRES_SECONDS * 1000);
  await query(
    `UPDATE tokens SET status = 'active', expires_at = $1 WHERE id = $2`,
    [newExpiresAt, token.id]
  );

  return res.json({ message: '토큰이 승인되었습니다.', expires_at: newExpiresAt.toISOString() });
});

// POST /api/tokens/:id/reject — 차주가 거부
router.post('/:id/reject', authenticate, async (req: Request, res: Response) => {
  await query(
    `UPDATE tokens SET status = 'rejected'
     WHERE id = $1 AND vehicle_id IN (SELECT id FROM vehicles WHERE owner_id = $2)`,
    [req.params.id, req.user!.id]
  );
  return res.json({ message: '토큰 요청을 거부했습니다.' });
});

// POST /api/tokens/:id/use — 토큰 사용 (차량 잠금 해제)
router.post('/:id/use', authenticate, async (req: Request, res: Response) => {
  const { lat, lng } = req.body;
  if (!lat || !lng) return res.status(400).json({ error: '위치 정보가 필요합니다.' });

  const tokenResult = await query<{
    id: string; vehicle_id: string; status: string; expires_at: Date;
    issued_location: string; token_value: string;
    manufacturer: string; connected_car_token: string | null;
    owner_id: string; plate_number: string;
  }>(
    `SELECT t.id, t.vehicle_id, t.status, t.expires_at, t.token_value,
            ST_AsText(t.issued_location) AS issued_location,
            v.manufacturer, v.connected_car_token, v.owner_id, v.plate_number
     FROM tokens t JOIN vehicles v ON v.id = t.vehicle_id
     WHERE t.id = $1 AND t.requester_id = $2`,
    [req.params.id, req.user!.id]
  );

  const token = tokenResult.rows[0];
  if (!token) return res.status(404).json({ error: '토큰을 찾을 수 없습니다.' });
  if (token.status !== 'active') return res.status(400).json({ error: `토큰 상태: ${token.status}` });
  if (new Date() > new Date(token.expires_at)) {
    await query('UPDATE tokens SET status = $1 WHERE id = $2', ['expired', token.id]);
    return res.status(400).json({ error: '토큰이 만료되었습니다.' });
  }

  // 위치 검증: 발급 위치로부터 TOKEN_RADIUS_METERS 이내
  const distResult = await query<{ dist: number }>(
    `SELECT ST_Distance(
       ST_GeomFromText($1, 4326)::geography,
       ST_MakePoint($2, $3)::geography
     ) AS dist`,
    [token.issued_location, lng, lat]
  );
  if (distResult.rows[0].dist > env.TOKEN_RADIUS_METERS) {
    return res.status(400).json({
      error: `발급 위치에서 너무 멀리 있습니다. (현재 거리: ${Math.round(distResult.rows[0].dist)}m, 허용: ${env.TOKEN_RADIUS_METERS}m)`,
    });
  }

  // 토큰 사용 처리
  await query('UPDATE tokens SET status = $1, used_at = NOW() WHERE id = $2', ['used', token.id]);

  // 이동 세션 생성
  const sessionResult = await query<{ id: string }>(
    `INSERT INTO movement_sessions (token_id, vehicle_id, requester_id)
     VALUES ($1, $2, $3) RETURNING id`,
    [token.id, token.vehicle_id, req.user!.id]
  );

  // 커넥티드카 잠금 해제
  if (token.connected_car_token && token.manufacturer !== 'other') {
    await remoteUnlock(token.manufacturer as any, token.connected_car_token);
  }

  return res.json({
    message: '차량 잠금이 해제되었습니다.',
    session_id: sessionResult.rows[0].id,
    vehicle: { plate_number: token.plate_number },
  });
});

export default router;
