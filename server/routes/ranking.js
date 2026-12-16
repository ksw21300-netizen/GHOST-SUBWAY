import { Router } from 'express';
import { listRanking, submitRecord } from '../controllers/rankingController.js';
import { findHunter } from '../controllers/marbleController.js';
import { optionalAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/security.js';

const router = Router();
// 기록 올리기: 같은 퇴마사가 10분에 10번까지 (한 판이 끝날 때 한 번이면 충분해요)
const perHunter = rateLimit({ windowMs: 10 * 60_000, max: 10, key: (req) => `r:${req.get('authorization') || req.get('x-hunter-token') || req.ip}`, message: '기록은 잠시 뒤에 다시 올려 주세요.' });
router.get('/', listRanking);
router.post('/', perHunter, optionalAuth, findHunter, submitRecord);
export default router;
