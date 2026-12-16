import { Router } from 'express';
import mongoose from 'mongoose';
import GameSession from '../models/GameSession.js';
import { requirePlayer } from '../services/auth.js';
import { getCreatureMap, getCreatures } from '../services/creatureStore.js';
import { httpError } from '../services/games.js';
import { dayKey, grantCard, unlockAchievements } from '../services/progress.js';
import {
  ENCOUNTER_RULES,
  LINE_MAP,
  TICKETS,
  judgeCatch,
  publicMap,
  setCaught,
  stationOf,
  takeTurn
} from '../services/subway.js';
import { rewardPayload } from './players.js';

const router = Router();
router.use(requirePlayer);

/** 화면에 보낼 귀신 출몰 정보 (정체는 잡기 전까지 비밀) */
async function encounterView(session) {
  const map = await getCreatureMap();
  const c = map.get(session.secret.code);
  const rule = ENCOUNTER_RULES[c.rarity];
  const st = stationOf(session.secret.stationKey);
  return {
    id: session._id.toString(),
    station: st.name,
    line: session.secret.line,
    ghost: { emoji: c.emoji, category: c.category, rarity: c.rarity },
    hits: rule.hits,
    seconds: rule.seconds,
    speed: rule.speed
  };
}

async function pendingSession(player) {
  if (!player.board.pending) return null;
  const s = await GameSession.findOne({ _id: player.board.pending, player: player._id, finished: false });
  if (!s) player.board.pending = null;
  return s;
}

// GET /api/subway/map  노선도 + 역마다 무엇이 있는지
router.get('/map', async (req, res, next) => {
  try {
    const map = await getCreatureMap();
    const pending = await pendingSession(req.player);
    res.json({
      ...publicMap(req.player.ownedCodes(), req.player.board, map),
      tickets: TICKETS,
      pending: pending ? await encounterView(pending) : null,
      player: req.player.toPublic()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/subway/board  { line }
 * 처음 탈 노선을 고르거나, 환승역에서 다른 노선으로 갈아탑니다.
 */
router.post('/board', async (req, res, next) => {
  try {
    const { line: lineId } = req.body || {};
    const line = LINE_MAP.get(String(lineId));
    if (!line) throw httpError(400, '없는 노선이에요.');
    const board = req.player.board;
    if (await pendingSession(req.player)) throw httpError(409, '먼저 나타난 귀신부터 해결해요!');

    if (!board.line) {
      board.line = line.id;
      board.pos = 0;
      board.dir = 1;
    } else {
      const here = LINE_MAP.get(board.line).stations[board.pos].key;
      const idx = line.stations.findIndex((s) => s.key === here);
      if (idx < 0) throw httpError(400, '여기는 그 노선으로 갈아탈 수 있는 역이 아니에요.');
      board.line = line.id;
      board.pos = idx;
      board.dir = idx === line.stations.length - 1 && !line.loop ? -1 : 1;
    }
    await req.player.save();
    res.json({ player: req.player.toPublic() });
  } catch (err) {
    next(err);
  }
});

/** POST /api/subway/roll  주사위를 굴려 이동합니다 */
router.post('/roll', async (req, res, next) => {
  try {
    const player = req.player;
    const pending = await pendingSession(player);
    if (pending) throw httpError(409, '먼저 나타난 귀신부터 해결해요!');

    const creatureMap = await getCreatureMap();
    const turn = takeTurn({ board: player.board, player, creatureMap, owned: player.ownedCodes() });

    let encounter = null;
    if (turn.encounter) {
      const session = await GameSession.create({
        player: player._id,
        gameType: 'catch',
        difficulty: turn.encounter.rarity,
        secret: { ...turn.encounter, line: player.board.line }
      });
      player.board.pending = session._id.toString();
      encounter = await encounterView(session);
    }
    await player.save();
    res.json({ ...turn, encounter, player: player.toPublic() });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/subway/encounters/:id/finish  { hits }
 * 부적 카메라로 맞힌 횟수를 보내면 서버가 판정하고 카드를 줍니다.
 */
router.post('/encounters/:id/finish', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, '없는 귀신이에요.');
    const player = req.player;
    const session = await GameSession.findOneAndUpdate(
      { _id: req.params.id, player: player._id, gameType: 'catch', finished: false },
      { $set: { finished: true } },
      { returnDocument: 'after' }
    );
    if (!session) throw httpError(404, '이미 끝났거나 없는 귀신이에요.');
    if (player.board.pending === session._id.toString()) player.board.pending = null;

    const elapsed = Date.now() - session.createdAt.getTime();
    const result = judgeCatch(session.secret, req.body || {}, elapsed);

    let reward = null;
    let achievements = [];
    if (result.caught) {
      const creatures = await getCreatures();
      const card = creatures.find((c) => c.code === session.secret.code);
      const grant = grantCard(player, card);
      setCaught(player.board, session.secret.stationKey, dayKey());
      player.board.catches += 1;
      if (!player.board.linesCaught.includes(session.secret.line)) player.board.linesCaught.push(session.secret.line);
      achievements = unlockAchievements(player, creatures, { type: 'catch', rarity: card.rarity });
      session.won = true;
      session.rewardCode = card.code;
      await session.save();
      reward = rewardPayload(card, grant);
    }
    await player.save();
    res.json({ ...result, reward, achievements, player: player.toPublic() });
  } catch (err) {
    next(err);
  }
});

export default router;
