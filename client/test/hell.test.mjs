// 지옥의 문 · 대마왕: 최종 보스 열 마리를 다 잡아야 열리고, 대마왕은 11단계로 가장 어려워요
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import GHOSTS from '../src/data/ghosts.json' with { type: 'json' };
import { TIERS, FINAL_BOSSES, tierOf, tierLabel } from '../src/game/tiers.js';
import { DEMON, DEMON_CODE, DEMON_TIER, DEMON_REWARD, hellOpen, hellProgress, makeDemonEncounter } from '../src/game/hell.js';
import { boostEncounter } from '../src/game/tools.js';

test('최종 보스 열 마리를 모두 잡아야 지옥의 문이 열린다', () => {
  assert.equal(hellOpen({}), false);
  const nine = Object.fromEntries(FINAL_BOSSES.slice(0, 9).map((c) => [c, 1]));
  assert.equal(hellProgress(nine), 9);
  assert.equal(hellOpen({ ...nine, g001: 5 }), false);
  assert.equal(hellOpen({ ...nine, [FINAL_BOSSES[9]]: 0 }), false);
  assert.equal(hellOpen({ ...nine, [FINAL_BOSSES[9]]: 2 }), true);
});

test('대마왕은 11단계, 최종 보스보다 모두 어렵고, 원귀 175종 도감과는 따로다', () => {
  assert.equal(DEMON_TIER, TIERS[11]);
  assert.equal(tierOf(DEMON), 11);
  assert.equal(tierLabel(DEMON), '11단계 대마왕');
  const B = TIERS[10];
  assert.ok(DEMON_TIER.hits > B.hits && DEMON_TIER.points > B.points && DEMON_TIER.radius < B.radius && DEMON_TIER.sway > B.sway && DEMON_TIER.speed > B.speed);
  assert.equal(GHOSTS.some((g) => g.code === DEMON_CODE || g.tier === 11), false);
  assert.equal(FINAL_BOSSES.includes(DEMON_CODE), false);
});

test('대마왕 포획 판과 도구, 상, 그림·영상 파일', () => {
  const e = makeDemonEncounter();
  assert.equal(e.hits, 7); assert.equal(e.throws, 12); assert.equal(e.demon, true); assert.equal(e.boss, false);
  // 도구를 써도 결계는 최소 한 겹은 직접 쳐야 해요
  const b = boostEncounter(e, ['sinkal', 'geumjul', 'devil']);
  assert.ok(b.preset < e.hits && b.fx.freeze);
  assert.ok(DEMON_REWARD.first.coins > DEMON_REWARD.again.coins);
  for (const p of ['../public/ghosts/dmk.webp', '../public/ghosts/dmk_s.webp', '../public/hell/demon.mp4', '../public/hell/demon.jpg', '../public/hell/ending.mp4', '../public/hell/ending.jpg', '../src/assets/hell/gate.webp', '../src/assets/scenes/hell.webp']) {
    assert.ok(existsSync(new URL(p, import.meta.url)), `${p} 가 없어요`);
  }
});
