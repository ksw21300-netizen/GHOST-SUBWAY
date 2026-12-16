import Hunter from '../models/Hunter.js';
import { httpError } from '../middleware/error.js';
import { GHOST_CODES } from '../services/ghosts.js';
import { HUNTER_TOKEN_RE, catchAllowance, cleanName, hashHunterToken, kstDay, newHunterToken, readCatchRequest } from '../services/marble.js';

// POST /api/marble/hunters  { name } → { token, name }  손님 기기마다 한 번 받아 두는 출입증
export async function registerHunter(req, res) {
  const token = newHunterToken();
  const name = cleanName(req.body?.name);
  await Hunter.create({ tokenHash: hashHunterToken(token), name });
  res.status(201).json({ token, name });
}

// 회원이면 계정의 기록을, 손님이면 x-hunter-token 의 기록을 찾아요
export async function findHunter(req, _res, next) {
  try {
    if (req.user) {
      req.hunter = await Hunter.findOneAndUpdate(
        { user: req.user._id },
        { $setOnInsert: { user: req.user._id, name: req.user.name } },
        { upsert: true, returnDocument: 'after' }
      );
      return next();
    }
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

// POST /api/marble/catch  { code, station }
export async function recordCatch(req, res) {
  const parsed = readCatchRequest(req.body, GHOST_CODES);
  if (!parsed) throw httpError(400, '없는 원귀예요.');
  const today = kstDay();
  if (!catchAllowance(req.hunter, today).ok) throw httpError(429, '오늘 올릴 수 있는 포획 기록을 다 채웠어요. 내일 다시 잡아 주세요.');

  // 동시에 여러 요청이 와도 숫자가 빠지지 않게 $inc 로 한 번에 올려요 (code 는 도감 코드라 안전한 키)
  const update = { $inc: { [`catches.${parsed.code}`]: 1, total: 1 }, $set: { lastStation: parsed.station } };
  if (req.hunter.dayKey === today) update.$inc.dayCount = 1;
  else update.$set = { ...update.$set, dayKey: today, dayCount: 1 };
  const h = await Hunter.findOneAndUpdate({ _id: req.hunter._id }, update, { returnDocument: 'after' });
  if (h.species !== h.catches.size) {
    h.species = h.catches.size;
    await Hunter.updateOne({ _id: h._id }, { $set: { species: h.species } });
  }
  res.json({ name: h.name, species: h.species, total: h.total });
}

// GET /api/marble/leaderboard
export async function leaderboard(_req, res) {
  const top = await Hunter.find({}, { name: 1, species: 1, total: 1, lastStation: 1, user: 1 }).sort({ species: -1, total: -1 }).limit(20).lean();
  res.json({ hunters: top.map(({ name, species, total, lastStation, user }) => ({ name, species, total, lastStation, member: !!user })) });
}
