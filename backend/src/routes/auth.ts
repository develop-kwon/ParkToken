import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../config/db';
import { redis } from '../config/redis';
import { env } from '../config/env';
import { hashPhone } from '../services/crypto';
import { authenticate } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().regex(/^01[0-9]{8,9}$/),
  // 아파트 모드: 입주자 인증
  unit_number: z.string().optional(),
  complex_id: z.string().uuid().optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// POST /api/auth/register — 차주/요청자 회원가입
router.post('/register', async (req: Request, res: Response) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: '입력값이 올바르지 않습니다.', details: parsed.error.flatten() });
  }

  const { name, email, password, phone, unit_number, complex_id } = parsed.data;
  const phoneHash = hashPhone(phone);

  // 이메일 중복 체크
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: '이미 사용 중인 이메일입니다.' });
  }

  let residentId: string | null = null;

  // 아파트 모드: 입주자 인증 (관리사무소 DB 매칭)
  if (complex_id && unit_number) {
    const resident = await query<{ id: string; is_active: boolean }>(
      `SELECT id, is_active FROM residents
       WHERE complex_id = $1 AND unit_number = $2 AND phone_hash = $3`,
      [complex_id, unit_number, phoneHash]
    );

    if (resident.rows.length === 0) {
      return res.status(403).json({
        error: '입주자 인증에 실패했습니다. 관리사무소에 문의하세요.',
      });
    }
    if (!resident.rows[0].is_active) {
      return res.status(403).json({ error: '비활성화된 입주자 계정입니다.' });
    }
    residentId = resident.rows[0].id;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await query<{ id: string }>(
    `INSERT INTO users (name, email, password_hash, phone_hash, resident_id, role)
     VALUES ($1, $2, $3, $4, $5, 'owner')
     RETURNING id`,
    [name, email, passwordHash, phoneHash, residentId]
  );

  const userId = result.rows[0].id;
  const token = jwt.sign(
    { id: userId, name, email, role: 'owner', resident_id: residentId },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any }
  );

  return res.status(201).json({ token, user: { id: userId, name, email } });
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: '이메일 또는 비밀번호를 확인하세요.' });
  }

  const { email, password } = parsed.data;

  const result = await query<{
    id: string; name: string; email: string;
    password_hash: string; role: string; is_active: boolean;
    resident_id: string | null;
  }>(
    'SELECT id, name, email, password_hash, role, is_active, resident_id FROM users WHERE email = $1',
    [email]
  );

  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: '비활성화된 계정입니다.' });
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, resident_id: user.resident_id },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any }
  );

  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// POST /api/auth/logout
router.post('/logout', authenticate, async (req: Request, res: Response) => {
  const token = req.headers.authorization!.slice(7);
  // JWT 만료 시간까지 블랙리스트에 추가
  await redis.set(`blacklist:${token}`, '1', { EX: 60 * 60 * 24 * 7 });
  return res.json({ message: '로그아웃 되었습니다.' });
});

// PATCH /api/auth/fcm-token — FCM 토큰 등록
router.patch('/fcm-token', authenticate, async (req: Request, res: Response) => {
  const { fcm_token } = req.body;
  if (!fcm_token) return res.status(400).json({ error: 'fcm_token이 필요합니다.' });

  await query('UPDATE users SET fcm_token = $1 WHERE id = $2', [fcm_token, req.user!.id]);
  return res.json({ message: 'FCM 토큰이 등록되었습니다.' });
});

// PATCH /api/auth/location-consent — 위치정보 수집 동의
router.patch('/location-consent', authenticate, async (req: Request, res: Response) => {
  const { consent } = req.body;
  if (typeof consent !== 'boolean') return res.status(400).json({ error: 'consent(boolean)가 필요합니다.' });

  await query('UPDATE users SET location_consent = $1 WHERE id = $2', [consent, req.user!.id]);
  return res.json({ message: `위치정보 수집 ${consent ? '동의' : '거부'} 처리되었습니다.` });
});

export default router;
