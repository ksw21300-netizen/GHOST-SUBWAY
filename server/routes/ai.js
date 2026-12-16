import { Router } from 'express';
import { narrate, needKey, validateNarration } from '../controllers/aiController.js';
import { dailyCap, rateLimit } from '../middleware/security.js';

const router = Router();
// AI 호출은 돈이 들어요: IP당 1분에 20번, 서버 전체 하루 AI_DAILY_LIMIT번(기본 2000)
const perIp = rateLimit({ windowMs: 60_000, max: Number(process.env.AI_PER_MIN) || 20, message: '잠시 뒤에 다시' });
const perDay = dailyCap(Number(process.env.AI_DAILY_LIMIT ?? 2000), '오늘 AI 이야기꾼이 쉬어요');

router.post('/narrate', needKey, perIp, validateNarration, perDay, narrate);
export default router;
