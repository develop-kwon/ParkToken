import { Router, Request, Response } from 'express';
import { z } from 'zod';
import QRCode from 'qrcode';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';
import { signQr, encrypt } from '../services/crypto';

const router = Router();

const VehicleSchema = z.object({
  plate_number: z.string().min(4).max(10),
  vehicle_model: z.string().min(1),
  manufacturer: z.enum(['hyundai', 'kia', 'other']),
  connected_car_account: z.string().optional(), // 커넥티드카 계정 ID
  connected_car_password: z.string().optional(),
});

// POST /api/vehicles — 차량 등록
router.post('/', authenticate, async (req: Request, res: Response) => {
  const parsed = VehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: '입력값을 확인하세요.', details: parsed.error.flatten() });
  }

  const { plate_number, vehicle_model, manufacturer, connected_car_account, connected_car_password } = parsed.data;

  // 번호판 중복 체크
  const existing = await query('SELECT id FROM vehicles WHERE plate_number = $1', [plate_number]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: '이미 등록된 차량번호입니다.' });
  }

  // 커넥티드카 토큰 암호화 저장
  let connectedCarToken: string | null = null;
  if (connected_car_account && connected_car_password) {
    connectedCarToken = encrypt(JSON.stringify({ account: connected_car_account, password: connected_car_password }));
  }

  const result = await query<{ id: string }>(
    `INSERT INTO vehicles (owner_id, plate_number, vehicle_model, manufacturer, connected_car_token)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [req.user!.id, plate_number, vehicle_model, manufacturer, connectedCarToken]
  );

  return res.status(201).json({ id: result.rows[0].id, plate_number, vehicle_model, manufacturer });
});

// GET /api/vehicles — 내 차량 목록
router.get('/', authenticate, async (req: Request, res: Response) => {
  const result = await query(
    `SELECT v.id, v.plate_number, v.vehicle_model, v.manufacturer,
            v.is_active, v.qr_active, v.token_permission,
            q.id AS qr_id, q.is_active AS qr_is_active, q.issued_at AS qr_issued_at
     FROM vehicles v
     LEFT JOIN qr_codes q ON q.vehicle_id = v.id AND q.is_active = true
     WHERE v.owner_id = $1 AND v.is_active = true`,
    [req.user!.id]
  );

  return res.json(result.rows);
});

// PATCH /api/vehicles/:id/permission — 토큰 허용 수준 설정
router.patch('/:id/permission', authenticate, async (req: Request, res: Response) => {
  const { permission } = req.body;
  const allowed = ['same_complex', 'members_only', 'manual'];
  if (!allowed.includes(permission)) {
    return res.status(400).json({ error: `permission은 ${allowed.join(', ')} 중 하나여야 합니다.` });
  }

  await query(
    'UPDATE vehicles SET token_permission = $1 WHERE id = $2 AND owner_id = $3',
    [permission, req.params.id, req.user!.id]
  );

  return res.json({ message: '토큰 허용 수준이 변경되었습니다.', permission });
});

// PATCH /api/vehicles/:id/qr-active — QR 활성/비활성화
router.patch('/:id/qr-active', authenticate, async (req: Request, res: Response) => {
  const { active } = req.body;
  if (typeof active !== 'boolean') return res.status(400).json({ error: 'active(boolean)가 필요합니다.' });

  await query(
    `UPDATE vehicles SET qr_active = $1 WHERE id = $2 AND owner_id = $3`,
    [active, req.params.id, req.user!.id]
  );

  if (!active) {
    // QR 코드도 즉시 비활성화
    await query('UPDATE qr_codes SET is_active = false WHERE vehicle_id = $1', [req.params.id]);
  }

  return res.json({ message: `QR ${active ? '활성화' : '비활성화'} 되었습니다.` });
});

// POST /api/vehicles/:id/qr — QR 스티커 발급 신청 (신규 QR 생성)
router.post('/:id/qr', authenticate, async (req: Request, res: Response) => {
  const vehicleId = req.params.id;

  const vehicle = await query<{ plate_number: string; owner_id: string }>(
    'SELECT plate_number, owner_id FROM vehicles WHERE id = $1',
    [vehicleId]
  );
  if (!vehicle.rows[0] || vehicle.rows[0].owner_id !== req.user!.id) {
    return res.status(404).json({ error: '차량을 찾을 수 없습니다.' });
  }

  // 기존 QR 비활성화
  await query('UPDATE qr_codes SET is_active = false WHERE vehicle_id = $1', [vehicleId]);

  const codeHash = signQr(vehicleId, vehicle.rows[0].plate_number);
  const qrResult = await query<{ id: string }>(
    'INSERT INTO qr_codes (vehicle_id, code_hash) VALUES ($1, $2) RETURNING id',
    [vehicleId, codeHash]
  );

  const qrId = qrResult.rows[0].id;
  // QR 코드에 담길 URL (앱 딥링크 또는 웹 URL)
  const qrPayload = `parktoken://scan?v=${vehicleId}&q=${qrId}&h=${codeHash}`;
  const qrImage = await QRCode.toDataURL(qrPayload, { width: 300, margin: 2 });

  return res.status(201).json({
    qr_id: qrId,
    qr_image: qrImage, // base64 PNG
    payload: qrPayload,
    message: 'QR 스티커가 발급되었습니다. 등록 주소로 배송됩니다.',
  });
});

// GET /api/vehicles/:id/movements — 이동 이력 조회
router.get('/:id/movements', authenticate, async (req: Request, res: Response) => {
  const vehicleId = req.params.id;
  const { page = '1', limit = '20' } = req.query;
  const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

  const result = await query(
    `SELECT ms.id, ms.status, ms.started_at, ms.completed_at,
            ms.is_overtime, ms.overtime_seconds, ms.boundary_breach,
            u.name AS requester_name,
            mv.storage_path AS video_path
     FROM movement_sessions ms
     JOIN tokens t ON t.id = ms.token_id
     JOIN users u ON u.id = ms.requester_id
     LEFT JOIN movement_videos mv ON mv.session_id = ms.id
     WHERE ms.vehicle_id = $1
     ORDER BY ms.started_at DESC
     LIMIT $2 OFFSET $3`,
    [vehicleId, limit, offset]
  );

  return res.json(result.rows);
});

export default router;
