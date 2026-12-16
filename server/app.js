import cors from 'cors';
import express from 'express';
import userRoutes from './routes/users.js';
import progressRoutes from './routes/progress.js';
import marbleRoutes from './routes/marble.js';
import aiRoutes from './routes/ai.js';
import adminRoutes from './routes/admin.js';
import rankingRoutes from './routes/ranking.js';
import { notFound, errorHandler } from './middleware/error.js';
import { rateLimit, sanitizeInput, securityHeaders } from './middleware/security.js';

// 앱 만들기만 해요 (실행은 index.js). 테스트가 DB 없이 이 앱을 띄워 확인할 수 있게 나눠 두었어요.
export function createApp({ clientUrl = process.env.CLIENT_URL || process.env.CLIENT_ORIGIN } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // 프록시(Render·Heroku·Nginx 등) 뒤에서 돌릴 때 실제 IP로 속도 제한하려면 TRUST_PROXY=1
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  const origins = (clientUrl || 'http://localhost:5173').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
  app.use(securityHeaders());
  app.use(cors({ origin: origins, methods: ['GET', 'POST', 'PUT'], allowedHeaders: ['Content-Type', 'Authorization', 'x-hunter-token'], maxAge: 600 }));
  app.use(express.json({ limit: '20kb' }));
  app.use(sanitizeInput);
  // 전체 API: IP당 1분에 120번
  app.use('/api', rateLimit({ windowMs: 60_000, max: Number(process.env.RATE_LIMIT_PER_MIN) || 120 }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/users', userRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/marble', marbleRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/ranking', rankingRoutes);
  // 새 기능의 라우트는 여기에 추가: app.use('/api/posts', postRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
