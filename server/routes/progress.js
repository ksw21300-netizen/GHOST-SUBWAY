import { Router } from 'express';
import { getMyProgress, syncMyProgress } from '../controllers/progressController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.get('/', authenticate, getMyProgress);
router.put('/', authenticate, syncMyProgress);
export default router;
