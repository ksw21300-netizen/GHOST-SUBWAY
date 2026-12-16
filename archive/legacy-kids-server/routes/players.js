import { Router } from 'express';
import Player from '../models/Player.js';
import { hashPin, newToken, requirePlayer, validateLogin, verifyPin } from '../services/auth.js';
import { getCreatures } from '../services/creatureStore.js';
import { httpError } from '../services/games.js';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_MAP,
  EXCHANGE_COST,
  checkIn,
  dailyAvailable,
  grantCard,
  publicAchievement,
  unlockAchievements
} from '../services/progress.js';
import { pickReward } from '../services/reward.js';
import { TICKETS } from '../services/subway.js';

const router = Router();

// 비밀번호(4자리)를 여러 번 틀리면 잠시 막습니다
const failures = new Map(); // nicknameKey -> { count, until }
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000;

function checkLock(key) {
  const f = failures.get(key);
  if (f && f.until > Date.now()) throw httpError(429, '비밀번호를 여러 번 틀렸어요. 5분 뒤에 다시 해 주세요.');
}
function recordFail(key) {
  const f = failures.get(key) || { count: 0, until: 0 };
  f.count += 1;
  if (f.count >= MAX_FAILS) {
    f.until = Date.now() + LOCK_MS;
    f.count = 0;
  }
  failures.set(key, f);
}

export function rewardPayload(card, grant) {
  return { card: { ...card, owned: true, count: grant.count }, isNew: grant.isNew, shardsGained: grant.shardsGained };
}

/**
 * POST /api/players/login  { nickname, pin }
 * 처음 쓰는 별명이면 새로 만들고 첫 카드 1장을 선물합니다.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { name, key, pin } = validateLogin(req.body || {});
    checkLock(key);

    let player = await Player.findOne({ nicknameKey: key });
    let welcomeCard = null;

    if (player) {
      if (!verifyPin(pin, player.pinSalt, player.pinHash)) {
        recordFail(key);
        throw httpError(401, '이미 있는 별명이에요. 비밀번호가 맞지 않아요.');
      }
      failures.delete(key);
    } else {
      const { salt, hash } = hashPin(pin);
      const creatures = await getCreatures();
      const commons = creatures.filter((c) => c.rarity === 'common');
      welcomeCard = pickReward({ creatures: commons, difficulty: 'easy' });
      player = new Player({ nickname: name, nicknameKey: key, pinSalt: salt, pinHash: hash, token: newToken() });
      grantCard(player, welcomeCard);
      await player.save();
    }

    res.json({ token: player.token, player: player.toPublic(), welcomeCard });
  } catch (err) {
    if (err.code === 11000) return next(httpError(409, '방금 누가 같은 별명을 만들었어요. 다시 해 주세요.'));
    next(err);
  }
});

// GET /api/players/me
router.get('/me', requirePlayer, (req, res) => {
  res.json({ player: req.player.toPublic() });
});

/** POST /api/players/daily  하루 한 번 출석 선물 카드 */
router.post('/daily', requirePlayer, async (req, res, next) => {
  try {
    const player = req.player;
    if (!dailyAvailable(player)) throw httpError(409, '오늘 선물은 이미 받았어요. 내일 또 와요!');
    const creatures = await getCreatures();
    checkIn(player);
    player.board.tickets = Math.min(TICKETS.max, player.board.tickets + TICKETS.dailyBonus);
    const card = pickReward({ creatures, owned: player.ownedCodes(), difficulty: 'normal' });
    const grant = grantCard(player, card);
    const achievements = unlockAchievements(player, creatures, { type: 'daily' });
    await player.save();
    res.json({ reward: rewardPayload(card, grant), achievements, player: player.toPublic() });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/players/exchange  { category }
 * 부적 조각 5개로, 고른 무리에서 아직 없는 카드 한 장을 뽑습니다.
 */
router.post('/exchange', requirePlayer, async (req, res, next) => {
  try {
    const player = req.player;
    const { category } = req.body || {};
    if (player.shards < EXCHANGE_COST) throw httpError(400, `부적 조각이 ${EXCHANGE_COST}개 필요해요.`);
    const creatures = await getCreatures();
    const have = player.ownedCodes();
    const pool = creatures.filter((c) => !have.has(c.code) && (!category || c.category === category));
    if (!pool.length) throw httpError(400, '이 무리는 벌써 다 모았어요! 다른 무리를 골라 보세요.');

    const card = pickReward({ creatures: pool, owned: have, difficulty: 'easy' });
    player.shards -= EXCHANGE_COST;
    const grant = grantCard(player, card);
    const achievements = unlockAchievements(player, creatures, { type: 'exchange' });
    await player.save();
    res.json({ reward: rewardPayload(card, grant), achievements, player: player.toPublic() });
  } catch (err) {
    next(err);
  }
});

// GET /api/players/achievements  모든 칭호와 얻었는지 여부
router.get('/achievements', requirePlayer, (req, res) => {
  const have = new Set(req.player.achievements);
  res.json({
    achievements: ACHIEVEMENTS.map((a) => ({ ...publicAchievement(a), unlocked: have.has(a.id) })),
    title: req.player.title
  });
});

// POST /api/players/title  { id }  이름 옆에 달 칭호 고르기 (null 이면 떼기)
router.post('/title', requirePlayer, async (req, res, next) => {
  try {
    const { id = null } = req.body || {};
    if (id && (!ACHIEVEMENT_MAP.has(id) || !req.player.achievements.includes(id))) {
      throw httpError(400, '아직 얻지 못한 칭호예요.');
    }
    req.player.title = id;
    await req.player.save();
    res.json({ player: req.player.toPublic() });
  } catch (err) {
    next(err);
  }
});

// GET /api/players/leaderboard  카드를 가장 많이 모은 친구 10명
router.get('/leaderboard', async (_req, res, next) => {
  try {
    const top = await Player.aggregate([
      { $project: { _id: 0, nickname: 1, title: 1, uniqueCards: { $size: '$cards' } } },
      { $sort: { uniqueCards: -1, nickname: 1 } },
      { $limit: 10 }
    ]);
    res.json({
      top: top.map((t) => {
        const a = t.title && ACHIEVEMENT_MAP.get(t.title);
        return { nickname: t.nickname, uniqueCards: t.uniqueCards, title: a ? publicAchievement(a) : null };
      })
    });
  } catch (err) {
    next(err);
  }
});

export default router;
