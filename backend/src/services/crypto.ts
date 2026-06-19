import crypto from 'crypto';
import { env } from '../config/env';

const ALGORITHM = 'aes-256-gcm';

export function encrypt(plaintext: string, key = env.TOKEN_ENCRYPTION_KEY): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(key, 'utf8').slice(0, 32), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

export function decrypt(ciphertext: string, key = env.TOKEN_ENCRYPTION_KEY): string {
  const buf = Buffer.from(ciphertext, 'base64url');
  const iv = buf.slice(0, 12);
  const tag = buf.slice(12, 28);
  const encrypted = buf.slice(28);
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(key, 'utf8').slice(0, 32), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

export function hashPhone(phone: string): string {
  return crypto.createHash('sha256').update(phone).digest('hex');
}

export function signQr(vehicleId: string, plateNumber: string): string {
  const payload = `${vehicleId}:${plateNumber}:${Date.now()}`;
  return crypto
    .createHmac('sha256', env.QR_SECRET_KEY)
    .update(payload)
    .digest('hex');
}

export function generateOtpToken(
  vehicleId: string,
  requesterId: string,
  locationHash: string,
  expiresAt: number
): string {
  const payload = JSON.stringify({ vehicleId, requesterId, locationHash, expiresAt });
  return encrypt(payload, env.TOKEN_ENCRYPTION_KEY);
}
