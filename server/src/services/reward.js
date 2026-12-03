import { weightedPick } from './random.js';

// 난이도가 높을수록 희귀·전설 카드가 잘 나옵니다 (합계 100)
export const RARITY_ODDS = {
  easy: { common: 75, rare: 22, legend: 3 },
  normal: { common: 60, rare: 32, legend: 8 },
  hard: { common: 45, rare: 38, legend: 17 }
};

// 아직 없는 카드는 이 배수만큼 더 잘 나옵니다 (중복을 줄여 모으는 재미를 살림)
export const NEW_CARD_BONUS = 3;

/**
 * 보상 카드를 한 장 고릅니다.
 * 1) 난이도별 확률로 등급을 먼저 정하고
 * 2) 그 등급 안에서 아직 없는 카드를 더 높은 확률로 고릅니다.
 * candidates 가 주어지면 그 안에서만 고릅니다(예: 퀴즈에 나온 존재들).
 */
export function pickReward({ creatures, owned = new Set(), difficulty = 'normal', candidates }, rng) {
  const pool = candidates && candidates.length ? candidates : creatures;
  if (!pool.length) throw new Error('보상으로 줄 카드가 없습니다.');
  const odds = RARITY_ODDS[difficulty] || RARITY_ODDS.normal;

  const available = Object.keys(odds).filter((r) => pool.some((c) => c.rarity === r));
  const rarity = weightedPick(available, (r) => odds[r], rng);
  const sameRarity = pool.filter((c) => c.rarity === rarity);

  return weightedPick(sameRarity, (c) => (owned.has(c.code) ? 1 : NEW_CARD_BONUS), rng);
}
