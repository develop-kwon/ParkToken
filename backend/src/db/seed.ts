import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { pool } from '../config/db';

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const complexId = '11111111-1111-1111-1111-111111111111';
    const adminPassword = await bcrypt.hash('test1234!', 12);

    // 기존 테스트 데이터 삭제
    await client.query(`DELETE FROM complexes WHERE id = $1`, [complexId]);

    // 단지 등록
    await client.query(
      `INSERT INTO complexes (id, name, address, manager_email, manager_name)
       VALUES ($1, '테스트 아파트', '서울시 강남구 테헤란로 123', 'admin@test.com', '홍길동')`,
      [complexId]
    );

    // 관리자 계정 (이메일: admin@test.com / 비밀번호: test1234!)
    await client.query(
      `INSERT INTO complex_admins (complex_id, email, password_hash, name)
       VALUES ($1, 'admin@test.com', $2, '홍길동')
       ON CONFLICT (email) DO UPDATE SET password_hash = $2`,
      [complexId, adminPassword]
    );

    // 테스트 입주자
    const residents = [
      { name: '김입주', unit: '101동101호', phone: '01012345678' },
      { name: '이입주', unit: '101동102호', phone: '01087654321' },
      { name: '박입주', unit: '102동201호', phone: '01011112222' },
    ];
    for (const r of residents) {
      const phoneHash = crypto.createHash('sha256').update(r.phone).digest('hex');
      await client.query(
        `INSERT INTO residents (complex_id, name, unit_number, phone_hash)
         VALUES ($1, $2, $3, $4) ON CONFLICT (complex_id, unit_number) DO NOTHING`,
        [complexId, r.name, r.unit, phoneHash]
      );
    }

    await client.query('COMMIT');
    console.log('✅ 시드 데이터 삽입 완료');
    console.log('   관리자 로그인: admin@test.com / test1234!');
    console.log('   단지 ID:', complexId);
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('시드 실패:', e);
  } finally {
    client.release();
    process.exit(0);
  }
}

seed();
