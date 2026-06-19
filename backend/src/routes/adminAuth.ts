import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../config/db';
import { env } from '../config/env';

const router = Router();

const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// POST /api/admin/auth/login — 관리사무소 관리자 로그인
router.post('/login', async (req: Request, res: Response) => {
  const parsed = AdminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: '입력값을 확인하세요.' });
  }

  const { email, password } = parsed.data;

  const result = await query<{
    id: string; complex_id: string; email: string;
    name: string; password_hash: string; is_active: boolean;
  }>(
    `SELECT ca.id, ca.complex_id, ca.email, ca.name, ca.password_hash, ca.is_active
     FROM complex_admins ca
     WHERE ca.email = $1`,
    [email]
  );

  const admin = result.rows[0];
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    return res.status(401).json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' });
  }
  if (!admin.is_active) {
    return res.status(403).json({ error: '비활성화된 계정입니다.' });
  }

  const token = jwt.sign(
    { id: admin.id, complex_id: admin.complex_id, email: admin.email, name: admin.name, type: 'complex_admin' },
    env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  return res.json({
    token,
    admin: { id: admin.id, complex_id: admin.complex_id, name: admin.name, email: admin.email },
  });
});

export default router;
