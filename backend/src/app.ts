import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { connectRedis } from './config/redis';
import { errorHandler } from './middleware/errorHandler';

import authRouter from './routes/auth';
import adminAuthRouter from './routes/adminAuth';
import complexRouter from './routes/complex';
import vehicleRouter from './routes/vehicle';
import tokenRouter from './routes/token';
import movementRouter from './routes/movement';

const app = express();

app.use(helmet());
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));

// 전역 Rate Limit
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

// 토큰 발급 Rate Limit (엄격)
const tokenLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });

// 라우터
app.use('/api/auth', authRouter);
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/complex', complexRouter);
app.use('/api/vehicles', vehicleRouter);
app.use('/api/tokens', tokenLimiter, tokenRouter);
app.use('/api/movements', movementRouter);

// 헬스체크
app.get('/health', (_, res) => res.json({ status: 'ok', version: '1.0.0', mode: 'apartment_mvp' }));

app.use(errorHandler);

async function bootstrap() {
  await connectRedis();
  app.listen(env.PORT, () => {
    console.log(`ParkToken API running on port ${env.PORT} [${env.NODE_ENV}]`);
  });
}

bootstrap().catch(console.error);

export default app;
