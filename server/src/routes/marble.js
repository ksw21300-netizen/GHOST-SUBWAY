import { Router } from 'express';
import Hunter from '../models/Hunter.js';
import { getCreatures } from '../services/creatureStore.js';
import { httpError } from '../services/games.js';
import { cleanName } from '../services/marble.js';
import { rateLimit } from '../middleware/security.js';

const router = Router();
// 포획 기록: IP당 1분에 30번 (정상 플레이는 훨씬 적어요)
const limit = rateLimit({ windowMs: 60_000, max: 30, message: '조금 천천히 잡아 주세요.' });


/** POST /api/marble/catch  { name, code, station } */
router.post('/catch', limit, async (req, res, next) => {
  try {
    const { code, station } = req.body || {};
    if (typeof code !== 'string') throw httpError(400, '없는 원귀예요.');
    const creatures = await getCreatures();
    if (!creatures.some((c) => c.code === code)) throw httpError(400, '없는 원귀예요.');
    const name = cleanName(req.body?.name);
    const nameKey = name.toLowerCase();
    let h = await Hunter.findOne({ nameKey });
    if (!h) h = new Hunter({ nameKey, name });
    h.catches.set(code, (h.catches.get(code) || 0) + 1);
    h.species = h.catches.size;
    h.total += 1;
    h.lastStation = String(station || '').slice(0, 20);
    await h.save();
    res.json({ name: h.name, species: h.species, total: h.total });
  } catch (err) {
    next(err);
  }
});

/** GET /api/marble/leaderboard */
router.get('/leaderboard', async (_req, res, next) => {
  try {
    const top = await Hunter.find({}, { name: 1, species: 1, total: 1, lastStation: 1 }).sort({ species: -1, total: -1 }).limit(20).lean();
    res.json({ hunters: top.map(({ name, species, total, lastStation }) => ({ name, species, total, lastStation })) });
  } catch (err) {
    next(err);
  }
});

export default router;
