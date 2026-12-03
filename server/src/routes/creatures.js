import { Router } from 'express';
import { CATEGORIES, RARITIES } from '../config/categories.js';
import { requirePlayer } from '../services/auth.js';
import { getCreatureMap, getCreatures } from '../services/creatureStore.js';
import { DIFFICULTIES, GAMES, httpError } from '../services/games.js';

const router = Router();

// GET /api/meta  분류·등급·게임 목록 (화면 구성용)
router.get('/meta', async (_req, res, next) => {
  try {
    const creatures = await getCreatures();
    const games = Object.fromEntries(
      Object.entries(GAMES).map(([key, g]) => [key, { label: g.label, description: g.description }])
    );
    res.json({ categories: CATEGORIES, rarities: RARITIES, difficulties: DIFFICULTIES, games, total: creatures.length });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/collection  나의 도감
 * 가진 카드는 모든 내용을, 없는 카드는 분류·등급만 보여 줍니다 (??? 카드)
 */
router.get('/collection', requirePlayer, async (req, res, next) => {
  try {
    const creatures = await getCreatures();
    const owned = new Map(req.player.cards.map((c) => [c.code, c]));
    const cards = creatures.map((c) => {
      const mine = owned.get(c.code);
      if (!mine) return { code: c.code, category: c.category, rarity: c.rarity, owned: false };
      return { ...c, owned: true, count: mine.count, firstAt: mine.firstAt };
    });
    res.json({ cards, owned: owned.size, total: creatures.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/creatures/:code  카드 한 장 (가진 카드만 볼 수 있어요)
router.get('/creatures/:code', requirePlayer, async (req, res, next) => {
  try {
    const map = await getCreatureMap();
    const creature = map.get(req.params.code);
    if (!creature) throw httpError(404, '없는 카드예요.');
    const mine = req.player.cards.find((c) => c.code === creature.code);
    if (!mine) throw httpError(403, '아직 모으지 않은 카드예요. 게임에서 이기면 얻을 수 있어요!');
    res.json({ card: { ...creature, owned: true, count: mine.count, firstAt: mine.firstAt } });
  } catch (err) {
    next(err);
  }
});

export default router;
