import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';
import { env } from '../config/env';
import { encrypt } from '../services/crypto';
import { remoteEngineStop } from '../services/connectedCar';
import { notifyOwnerMovementComplete, notifyOwnerBoundaryBreach } from '../services/notification';

const router = Router();

// POST /api/movements/:sessionId/gps — GPS 위치 로그 전송 (이동 중)
const GpsSchema = z.object({ lat: z.number(), lng: z.number() });

router.post('/:sessionId/gps', authenticate, async (req: Request, res: Response) => {
  const parsed = GpsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: '위치 정보가 올바르지 않습니다.' });

  const { lat, lng } = parsed.data;
  const { sessionId } = req.params;

  // 세션 조회
  const sessionResult = await query<{
    id: string; vehicle_id: string; status: string;
    manufacturer: string; connected_car_token: string | null; owner_id: string;
    plate_number: string; boundary: string | null;
  }>(
    `SELECT ms.id, ms.vehicle_id, ms.status,
            v.manufacturer, v.connected_car_token, v.owner_id, v.plate_number,
            ST_AsText(c.boundary) AS boundary
     FROM movement_sessions ms
     JOIN vehicles v ON v.id = ms.vehicle_id
     JOIN users u ON u.id = v.owner_id
     LEFT JOIN residents r ON r.id = u.resident_id
     LEFT JOIN complexes c ON c.id = r.complex_id
     WHERE ms.id = $1 AND ms.requester_id = $2`,
    [sessionId, req.user!.id]
  );

  const session = sessionResult.rows[0];
  if (!session || session.status !== 'in_progress') {
    return res.status(404).json({ error: '진행 중인 이동 세션이 없습니다.' });
  }

  // GPS 로그 저장 (AES-256 암호화)
  const encryptedLocation = encrypt(JSON.stringify({ lat, lng }));
  const locationPoint = `SRID=4326;POINT(${lng} ${lat})`;

  await query(
    `INSERT INTO gps_logs (session_id, location_enc, location)
     VALUES ($1, $2, ST_GeomFromEWKT($3))`,
    [sessionId, encryptedLocation, locationPoint]
  );

  // 경계 이탈 감지
  if (session.boundary) {
    const inBoundaryResult = await query<{ inside: boolean }>(
      `SELECT ST_Covers(
         ST_GeomFromText($1, 4326)::geography,
         ST_MakePoint($2, $3)::geography
       ) AS inside`,
      [session.boundary, lng, lat]
    );

    if (!inBoundaryResult.rows[0].inside) {
      // 경계 이탈 처리
      await query(
        `UPDATE movement_sessions
         SET status = 'boundary_breach', boundary_breach = true,
             breach_at = NOW(), breach_location = ST_MakePoint($1, $2)::geography
         WHERE id = $3`,
        [lng, lat, sessionId]
      );

      // 원격 시동 차단 + 차주 알림 동시 실행
      await Promise.all([
        session.connected_car_token
          ? remoteEngineStop(session.manufacturer as any, session.connected_car_token)
          : Promise.resolve(),
        notifyOwnerBoundaryBreach(session.owner_id, session.plate_number),
        query(
          `INSERT INTO event_logs (actor_type, event_type, target_id, target_type, metadata)
           VALUES ('system', 'BOUNDARY_BREACH', $1, 'movement_session', $2)`,
          [sessionId, JSON.stringify({ lat, lng, plate: session.plate_number })]
        ),
      ]);

      return res.status(200).json({
        status: 'boundary_breach',
        message: '경계 이탈이 감지되었습니다. 원격 시동이 차단되었습니다.',
      });
    }
  }

  return res.json({ status: 'ok', inside_boundary: true });
});

// POST /api/movements/:sessionId/complete — 이동 완료 보고
router.post('/:sessionId/complete', authenticate, async (req: Request, res: Response) => {
  const sessionResult = await query<{
    id: string; status: string; started_at: Date;
    vehicle_id: string; owner_id: string; plate_number: string;
  }>(
    `SELECT ms.id, ms.status, ms.started_at, ms.vehicle_id,
            v.owner_id, v.plate_number
     FROM movement_sessions ms
     JOIN vehicles v ON v.id = ms.vehicle_id
     WHERE ms.id = $1 AND ms.requester_id = $2`,
    [req.params.sessionId, req.user!.id]
  );

  const session = sessionResult.rows[0];
  if (!session) return res.status(404).json({ error: '세션을 찾을 수 없습니다.' });
  if (session.status !== 'in_progress') {
    return res.status(400).json({ error: `세션 상태: ${session.status}` });
  }

  const now = new Date();
  const elapsedSeconds = Math.floor((now.getTime() - new Date(session.started_at).getTime()) / 1000);
  const isOvertime = elapsedSeconds > env.MOVEMENT_TIMEOUT_SECONDS;
  const overtimeSeconds = isOvertime ? elapsedSeconds - env.MOVEMENT_TIMEOUT_SECONDS : 0;

  await query(
    `UPDATE movement_sessions
     SET status = 'completed', completed_at = NOW(),
         is_overtime = $1, overtime_seconds = $2
     WHERE id = $3`,
    [isOvertime, overtimeSeconds, session.id]
  );

  // 패널티 기록 (0~6개월: 이력만 누적)
  if (isOvertime) {
    await query(
      `INSERT INTO penalties (session_id, requester_id, reason, amount, status)
       VALUES ($1, $2, 'overtime', 0, 'pending')`,
      [session.id, req.user!.id]
    );
  }

  // 차주 이동 완료 알림
  await notifyOwnerMovementComplete(session.owner_id, session.plate_number);

  return res.json({
    message: '이동 완료가 보고되었습니다.',
    elapsed_seconds: elapsedSeconds,
    is_overtime: isOvertime,
    overtime_seconds: overtimeSeconds,
    penalty: isOvertime
      ? { reason: '이동 시간 초과', amount: 0, note: '현재 무료 운영 기간: 이력만 누적됩니다.' }
      : null,
  });
});

// GET /api/movements/history — 요청자 이동 이력 조회
router.get('/history', authenticate, async (req: Request, res: Response) => {
  const { page = '1', limit = '20' } = req.query;
  const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

  const result = await query(
    `SELECT ms.id, ms.status, ms.started_at, ms.completed_at,
            ms.is_overtime, ms.boundary_breach,
            v.plate_number, v.vehicle_model
     FROM movement_sessions ms
     JOIN vehicles v ON v.id = ms.vehicle_id
     WHERE ms.requester_id = $1
     ORDER BY ms.started_at DESC
     LIMIT $2 OFFSET $3`,
    [req.user!.id, limit, offset]
  );

  return res.json(result.rows);
});

export default router;
