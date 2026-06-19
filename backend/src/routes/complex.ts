import { Router, Request, Response } from 'express';
import multer from 'multer';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticateAdmin } from '../middleware/auth';
import { hashPhone } from '../services/crypto';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// GET /api/complex/me — 내 단지 정보 조회
router.get('/me', authenticateAdmin, async (req: Request, res: Response) => {
  const complexId = req.user!.complex_id!;
  const result = await query(
    `SELECT id, name, address, manager_name, manager_email, is_active, created_at,
            ST_AsGeoJSON(boundary)::json AS boundary
     FROM complexes WHERE id = $1`,
    [complexId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: '단지를 찾을 수 없습니다.' });
  return res.json(result.rows[0]);
});

// PUT /api/complex/boundary — 단지 도면(폴리곤) 업로드
const BoundarySchema = z.object({
  geojson: z.object({
    type: z.literal('Polygon'),
    coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
  }),
});

router.put('/boundary', authenticateAdmin, async (req: Request, res: Response) => {
  const parsed = BoundarySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'GeoJSON Polygon 형식이 올바르지 않습니다.' });
  }

  const complexId = req.user!.complex_id!;
  const geoJsonStr = JSON.stringify(parsed.data.geojson);

  await query(
    `UPDATE complexes SET boundary = ST_GeomFromGeoJSON($1)::geography WHERE id = $2`,
    [geoJsonStr, complexId]
  );

  return res.json({ message: '단지 경계가 등록되었습니다.' });
});

// GET /api/complex/residents — 입주자 목록 조회
router.get('/residents', authenticateAdmin, async (req: Request, res: Response) => {
  const complexId = req.user!.complex_id!;
  const { page = '1', limit = '50', search = '' } = req.query;
  const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

  const result = await query(
    `SELECT id, name, unit_number, is_active, suspended_at, created_at
     FROM residents
     WHERE complex_id = $1 AND ($2 = '' OR name ILIKE $3 OR unit_number ILIKE $3)
     ORDER BY unit_number ASC
     LIMIT $4 OFFSET $5`,
    [complexId, search, `%${search}%`, limit, offset]
  );

  const countResult = await query(
    'SELECT COUNT(*) FROM residents WHERE complex_id = $1',
    [complexId]
  );

  return res.json({
    residents: result.rows,
    total: parseInt(countResult.rows[0].count),
    page: parseInt(page as string),
    limit: parseInt(limit as string),
  });
});

// POST /api/complex/residents — 입주자 단건 추가
const ResidentSchema = z.object({
  name: z.string().min(2),
  unit_number: z.string().min(1),
  phone: z.string().regex(/^01[0-9]{8,9}$/),
});

router.post('/residents', authenticateAdmin, async (req: Request, res: Response) => {
  const parsed = ResidentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: '입력값을 확인하세요.', details: parsed.error.flatten() });
  }

  const complexId = req.user!.complex_id!;
  const { name, unit_number, phone } = parsed.data;
  const phoneHash = hashPhone(phone);

  const result = await query<{ id: string }>(
    `INSERT INTO residents (complex_id, name, unit_number, phone_hash)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (complex_id, unit_number) DO NOTHING
     RETURNING id`,
    [complexId, name, unit_number, phoneHash]
  );

  if (!result.rows[0]) {
    return res.status(409).json({ error: '이미 등록된 동호수입니다.' });
  }

  return res.status(201).json({ id: result.rows[0].id, name, unit_number });
});

// POST /api/complex/residents/csv — CSV 일괄 업로드
router.post('/residents/csv', authenticateAdmin, upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'CSV 파일이 필요합니다.' });

  const complexId = req.user!.complex_id!;
  const rows: { name: string; unit_number: string; phone: string }[] = [];

  await new Promise<void>((resolve, reject) => {
    Readable.from(req.file!.buffer)
      .pipe(csvParser({ headers: ['name', 'unit_number', 'phone'], skipLines: 1 }))
      .on('data', (row) => rows.push(row))
      .on('end', resolve)
      .on('error', reject);
  });

  let inserted = 0;
  let skipped = 0;

  for (const row of rows) {
    if (!row.name || !row.unit_number || !row.phone) { skipped++; continue; }
    const phoneHash = hashPhone(row.phone.replace(/-/g, ''));
    const r = await query(
      `INSERT INTO residents (complex_id, name, unit_number, phone_hash)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (complex_id, unit_number) DO NOTHING`,
      [complexId, row.name.trim(), row.unit_number.trim(), phoneHash]
    );
    r.rowCount ? inserted++ : skipped++;
  }

  return res.json({ message: `업로드 완료`, inserted, skipped });
});

// PATCH /api/complex/residents/:id/suspend — 입주자 정지/해제
router.patch('/residents/:id/suspend', authenticateAdmin, async (req: Request, res: Response) => {
  const complexId = req.user!.complex_id!;
  const { suspend } = req.body;

  await query(
    `UPDATE residents SET is_active = $1, suspended_at = $2
     WHERE id = $3 AND complex_id = $4`,
    [!suspend, suspend ? new Date() : null, req.params.id, complexId]
  );

  return res.json({ message: suspend ? '입주자가 정지되었습니다.' : '정지가 해제되었습니다.' });
});

// DELETE /api/complex/residents/:id — 입주자 비활성화 (전출)
router.delete('/residents/:id', authenticateAdmin, async (req: Request, res: Response) => {
  const complexId = req.user!.complex_id!;

  await query(
    `UPDATE residents SET is_active = false, suspended_at = NOW()
     WHERE id = $1 AND complex_id = $2`,
    [req.params.id, complexId]
  );

  return res.json({ message: '입주자가 비활성화되었습니다.' });
});

// GET /api/complex/stats — 단지 현황 통계
router.get('/stats', authenticateAdmin, async (req: Request, res: Response) => {
  const complexId = req.user!.complex_id!;

  const [residentCount, vehicleCount, movementToday, penaltyCount] = await Promise.all([
    query('SELECT COUNT(*) FROM residents WHERE complex_id = $1 AND is_active = true', [complexId]),
    query(`SELECT COUNT(*) FROM vehicles v
           JOIN users u ON u.id = v.owner_id
           JOIN residents r ON r.id = u.resident_id
           WHERE r.complex_id = $1 AND v.is_active = true`, [complexId]),
    query(`SELECT COUNT(*) FROM movement_sessions ms
           JOIN tokens t ON t.id = ms.token_id
           JOIN vehicles v ON v.id = ms.vehicle_id
           JOIN users u ON u.id = v.owner_id
           JOIN residents r ON r.id = u.resident_id
           WHERE r.complex_id = $1 AND ms.started_at >= CURRENT_DATE`, [complexId]),
    query(`SELECT COUNT(*) FROM penalties p
           JOIN movement_sessions ms ON ms.id = p.session_id
           JOIN tokens t ON t.id = ms.token_id
           JOIN vehicles v ON v.id = ms.vehicle_id
           JOIN users u ON u.id = v.owner_id
           JOIN residents r ON r.id = u.resident_id
           WHERE r.complex_id = $1 AND p.status = 'pending'`, [complexId]),
  ]);

  return res.json({
    residents: parseInt(residentCount.rows[0].count),
    vehicles: parseInt(vehicleCount.rows[0].count),
    movements_today: parseInt(movementToday.rows[0].count),
    pending_penalties: parseInt(penaltyCount.rows[0].count),
  });
});

export default router;
