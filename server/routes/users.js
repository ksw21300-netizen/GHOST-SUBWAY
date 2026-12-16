import { Router } from 'express';
import { register, login, getMe, updateMe, listUsers } from '../controllers/userController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { rateLimit } from '../middleware/security.js';

const router = Router();
// 로그인·가입: IP당 10분에 20번 (비밀번호 마구 넣어 보기 막기)
const authLimit = rateLimit({ windowMs: 10 * 60_000, max: Number(process.env.AUTH_PER_10MIN) || 20, message: '시도가 너무 많아요. 10분 뒤에 다시 해 주세요.' });

router.post('/register', authLimit, register);
router.post('/login', authLimit, login);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, updateMe);
router.get('/', authenticate, requireAdmin, listUsers);
export default router;
