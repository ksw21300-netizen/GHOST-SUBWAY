import { Router } from 'express';
import Hunter from '../models/Hunter.js';
import { getCreatures } from '../services/creatureStore.js';
import { httpError } from '../services/games.js';
import { HUNTER_TOKEN_RE, catchAllowance, cleanName, hashHunterToken, kstDay, newHunterToken, readCatchRequest } from '../services/marble.js';
import { rateLimit } from '../middleware/security.js';

const router = Router();
// 포획 기록: IP당 1분에 30번 (정상 플레이는 훨씬 적어요)
const limit = rateLimit({ windowMs: 60_000, max: 30, message: '조금 천천히 잡아 주세요.' });
// 퇴마사 등록(토큰 발급): IP당 10분에 5번. 토큰을 마구 만들어 순위표를 채우지 못하게 해요.
const registerLimit = rateLimit({ windowMs: 10 * 60_000, max: 5, message: '잠시 뒤에 다시 해 주세요.' });
// 같은 토큰으로 1분에 20번까지
const perHunter = rateLimit({ windowMs: 60_000, max: 20, key: (req) => `h:${req.get('x-hunter-token') || ''}`, message: '조금 천천히 잡아 주세요.' });

/** POST /api/marble/hunters  { name } → { token, name }  기기마다 한 번 받아 두는 출입증 */
router.post('/hunters', registerLimit, async (req, res, next) => {
  try {
    const token = newHunterToken();
    const name = cleanName(req.body?.name);
    await Hunter.create({ tokenHash: hashHunterToken(token), name });
    res.status(201).json({ token, name });
  } catch (err) {
    next(err);
  }
});

/** 요청 헤더의 x-hunter-token 으로 퇴마사를 찾아요 */
async function requireHunter(req, _res, next) {
  try {
    const token = req.get('x-hunter-token');
    if (!token || !HUNTER_TOKEN_RE.test(token)) throw httpError(401, '퇴마사 등록이 필요해요.');
    const hunter = await Hunter.findOne({ tokenHash: hashHunterToken(token) });
    if (!hunter) throw httpError(401, '퇴마사 등록이 필요해요.');
    req.hunter = hunter;
    next();
  } catch (err) {
    next(err);
  }
}

/** POST /api/marble/catch  { code, station }  (헤더 x-hunter-token 필요) */
router.post('/catch', limit, perHunter, requireHunter, async (req, res, next) => {
  try {
    const creatures = await getCreatures();
    const parsed = readCatchRequest(req.body, new Set(creatures.map((c) => c.code)));
    if (!parsed) throw httpError(400, '없는 원귀예요.');
    const today = kstDay();
    const allow = catchAllowance(req.hunter, today);
    if (!allow.ok) throw httpError(429, '오늘 올릴 수 있는 포획 기록을 다 채웠어요. 내일 다시 잡아 주세요.');

    // 동시에 여러 요청이 와도 숫자가 빠지지 않게 $inc 로 한 번에 올려요 (code 는 도감 코드라 안전한 키)
    const update = {
      $inc: { [`catches.${parsed.code}`]: 1, total: 1 },
      $set: { lastStation: parsed.station },
    };
    if (req.hunter.dayKey === today) update.$inc.dayCount = 1;
    else update.$set = { ...update.$set, dayKey: today, dayCount: 1 };
    const h = await Hunter.findOneAndUpdate({ _id: req.hunter._id }, update, { returnDocument: 'after' });
    if (h.species !== h.catches.size) {
      h.species = h.catches.size;
      await Hunter.updateOne({ _id: h._id }, { $set: { species: h.species } });
    }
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
