import { Router } from 'express';
import { findHunter, leaderboard, recordCatch, registerHunter } from '../controllers/marbleController.js';
import { optionalAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/security.js';

const router = Router();
// 포획 기록: IP당 1분에 30번 (정상 플레이는 훨씬 적어요)
const limit = rateLimit({ windowMs: 60_000, max: 30, message: '조금 천천히 잡아 주세요.' });
// 손님 퇴마사 등록(토큰 발급): IP당 10분에 5번. 토큰을 마구 만들어 순위표를 채우지 못하게 해요.
const registerLimit = rateLimit({ windowMs: 10 * 60_000, max: 5, message: '잠시 뒤에 다시 해 주세요.' });
// 같은 사람(토큰 또는 회원 토큰)으로 1분에 20번까지
const perHunter = rateLimit({ windowMs: 60_000, max: 20, key: (req) => `h:${req.get('authorization') || req.get('x-hunter-token') || ''}`, message: '조금 천천히 잡아 주세요.' });

router.post('/hunters', registerLimit, registerHunter);
router.post('/catch', limit, perHunter, optionalAuth, findHunter, recordCatch);
router.get('/leaderboard', leaderboard);
export default router;
