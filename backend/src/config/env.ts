import dotenv from 'dotenv';
dotenv.config();

function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env var: ${key}`);
  return value;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '4000'),

  DATABASE_URL: required('DATABASE_URL'),
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',

  JWT_SECRET: required('JWT_SECRET'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  QR_SECRET_KEY: required('QR_SECRET_KEY'),
  TOKEN_ENCRYPTION_KEY: required('TOKEN_ENCRYPTION_KEY'),

  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || '',
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY || '',
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL || '',

  HYUNDAI_API_URL: process.env.HYUNDAI_BLUELINK_API_URL || '',
  HYUNDAI_API_KEY: process.env.HYUNDAI_BLUELINK_API_KEY || '',
  KIA_API_URL: process.env.KIA_UVO_API_URL || '',
  KIA_API_KEY: process.env.KIA_UVO_API_KEY || '',

  TOKEN_EXPIRES_SECONDS: 30,
  TOKEN_RADIUS_METERS: parseInt(process.env.TOKEN_RADIUS_METERS || '20'),
  DEFAULT_BOUNDARY_RADIUS_METERS: parseInt(process.env.DEFAULT_BOUNDARY_RADIUS_METERS || '50'),
  MOVEMENT_TIMEOUT_SECONDS: 300, // 5분
};
