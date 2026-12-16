import cors from 'cors';
import express from 'express';
import creatureRoutes from './routes/creatures.js';
import gameRoutes from './routes/games.js';
import playerRoutes from './routes/players.js';
import subwayRoutes from './routes/subway.js';
import marbleRoutes from './routes/marble.js';
import aiRoutes from './routes/ai.js';
import { rateLimit, sanitizeInput, securityHeaders } from './middleware/security.js';

export function createApp({ clientOrigin } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // 프록시(Nginx·Render·Fly 등) 뒤에서 돌릴 때 실제 IP로 속도 제한하려면 TRUST_PROXY=1
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  const origins = (clientOrigin || 'http://localhost:5173,http://localhost:5174').split(',').map((o) => o.trim()).filter(Boolean);
  app.use(securityHeaders());
  app.use(cors({ origin: origins, methods: ['GET', 'POST'], allowedHeaders: ['Content-Type', 'x-player-token', 'x-hunter-token'], maxAge: 600 }));
  app.use(express.json({ limit: '20kb' }));
  app.use(sanitizeInput);
  // 전체 API: IP당 1분에 120번
  app.use('/api', rateLimit({ windowMs: 60_000, max: Number(process.env.RATE_LIMIT_PER_MIN) || 120 }));
  // 로그인: IP당 10분에 20번 (별명별 5번 실패 잠금과 함께)
  app.use('/api/players/login', rateLimit({ windowMs: 10 * 60_000, max: 20, message: '로그인 시도가 너무 많아요. 10분 뒤에 다시 해 주세요.' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', creatureRoutes);
  app.use('/api/players', playerRoutes);
  app.use('/api/games', gameRoutes);
  app.use('/api/subway', subwayRoutes);
  app.use('/api/marble', marbleRoutes);
  app.use('/api/ai', aiRoutes);

  app.use('/api', (_req, res) => res.status(404).json({ message: '없는 주소예요.' }));

  // 오류 응답 형식을 { message } 로 통일
  // 요청 본문 읽기 오류(express.json)는 err.type 이 붙고 메시지가 영어 내부 문구라서, 한국어 고정 문구로 바꿔 보내요.
  const BODY_ERRORS = {
    'entity.parse.failed': '요청 형식이 올바르지 않아요.',
    'entity.too.large': '보낸 내용이 너무 커요.',
  };
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    let message = err.message;
    if (status >= 500) message = '서버에 문제가 생겼어요. 잠시 뒤에 다시 해 주세요.';
    else if (err.type) message = BODY_ERRORS[err.type] || '요청을 처리할 수 없어요.';
    res.status(status).json({ message });
  });

  return app;
}
