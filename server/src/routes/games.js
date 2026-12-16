import { Router } from 'express';
import mongoose from 'mongoose';
import GameSession from '../models/GameSession.js';
import { requirePlayer } from '../services/auth.js';
import { getCreatures } from '../services/creatureStore.js';
import { buildGame, chooseReward, httpError, judgeGame } from '../services/games.js';
import { grantCard, unlockAchievements } from '../services/progress.js';
import { rewardPayload } from './players.js';
import { TICKETS } from '../services/subway.js';

const router = Router();
router.use(requirePlayer);

/**
 * POST /api/games/start  { gameType, difficulty }
 * gameType: puzzle | memory | quiz | shadow | whack
 */
router.post('/start', async (req, res, next) => {
  try {
    const { gameType, difficulty = 'normal' } = req.body || {};
    const creatures = await getCreatures();
    const { payload, secret } = buildGame(gameType, difficulty, { creatures, owned: req.player.ownedCodes() });

    const session = await GameSession.create({ player: req.player._id, gameType, difficulty, secret });
    req.player.stats.plays += 1;
    await req.player.save();

    res.status(201).json({ sessionId: session._id.toString(), gameType, difficulty, payload });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/games/:id/finish  { submission }
 * puzzle: { swaps: [[a,b], ...] }   memory: { turns: [[a,b], ...] }
 * quiz·shadow: { answers: [0,2,1,...] }  whack: { hits: [spawnIndex, ...] }
 */
router.post('/:id/finish', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, '없는 게임이에요.');

    // 한 판은 한 번만 끝낼 수 있습니다 (같은 판으로 카드를 여러 번 받지 못하게)
    const session = await GameSession.findOneAndUpdate(
      { _id: req.params.id, player: req.player._id, finished: false },
      { $set: { finished: true } },
      { returnDocument: 'after' }
    );
    if (!session) throw httpError(404, '이미 끝났거나 없는 게임이에요.');

    const elapsedMs = Date.now() - session.createdAt.getTime();
    const result = judgeGame(session.gameType, session.difficulty, session.secret, req.body?.submission, elapsedMs);

    let reward = null;
    let achievements = [];
    if (result.won) {
      const creatures = await getCreatures();
      const card = chooseReward(session.gameType, session.difficulty, session.secret, {
        creatures,
        owned: req.player.ownedCodes()
      });
      const grant = grantCard(req.player, card);
      req.player.stats.wins += 1;
      // 훈련소(미니게임)에서 이기면 지하철 승차권도 받아요
      req.player.board.tickets = Math.min(TICKETS.max, req.player.board.tickets + TICKETS.gameWinBonus);
      req.player.stats.byGame.set(session.gameType, (req.player.stats.byGame.get(session.gameType) || 0) + 1);
      achievements = unlockAchievements(req.player, creatures, {
        gameType: session.gameType,
        difficulty: session.difficulty,
        won: true,
        perfect: Boolean(result.perfect)
      });
      await req.player.save();

      session.won = true;
      session.rewardCode = card.code;
      await session.save();
      reward = rewardPayload(card, grant);
    }

    res.json({ ...result, reward, achievements, player: req.player.toPublic() });
  } catch (err) {
    next(err);
  }
});

export default router;
