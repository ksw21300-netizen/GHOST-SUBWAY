// 도깨비 오락실 슬롯머신
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCADE, judgeArcade, spinArcade } from '../src/game/arcade.js';
import { applyArcade, freeSpinReady, getState, setState } from '../src/lib/store.js';

test('잭팟: 복주머니 셋이면 누적 잭팟 전부와 신칼, 도깨비 셋은 ×10과 금줄', () => {
  const j = judgeArcade(['pouch', 'pouch', 'pouch'], 30, 1234);
  assert.equal(j.kind, 'pouch'); assert.equal(j.jackpot, true); assert.equal(j.coins, 1234); assert.deepEqual(j.tools, ['sinkal']);
  assert.deepEqual(judgeArcade(['dokkaebi', 'dokkaebi', 'dokkaebi'], 10, 300), { kind: 'dokkaebi', jackpot: true, mult: 10, coins: 100, tools: ['geumjul'], text: '도깨비 셋! 엽전 100 + 금줄' });
  assert.equal(judgeArcade(['talisman', 'talisman', 'miss'], 10, 300).coins, 12);
  assert.equal(judgeArcade(['reaper', 'reaper', 'pouch'], 50, 300).coins, 0);
  assert.equal(judgeArcade(['miss', 'ticket', 'pouch'], 50, 300).kind, 'miss');
});

test('한 판: 엽전을 내고, 누적 잭팟에 25%가 쌓이고, 잭팟이 터지면 300부터 다시', () => {
  assert.throws(() => spinArcade({ coins: 5, pool: 300 }, 10));
  assert.throws(() => spinArcade({ coins: 100, pool: 300 }, 7));
  const miss = spinArcade({ coins: 100, pool: 300 }, 10, { rng: () => 0.99 }); // 꽝 꽝 꽝
  assert.deepEqual(miss.reels, ['miss', 'miss', 'miss']); assert.equal(miss.coins, 90); assert.equal(miss.pool, 303);
  const pouchAt = (3 + 3 + 2 + 0.75) / 12.8; // 복주머니 칸 한가운데
  const jack = spinArcade({ coins: 100, pool: 5000 }, 50, { rng: () => pouchAt });
  assert.equal(jack.prize.kind, 'pouch'); assert.equal(jack.coins, 100 - 50 + 5013); assert.equal(jack.pool, ARCADE.seed);
  assert.equal(spinArcade({ coins: 0, pool: 300 }, 10, { free: true, rng: () => 0.99 }).coins, 0, '무료 회전은 엽전을 안 내요');
});

test('오래 돌리면 평균 90% 안팎을 돌려받아요 (엽전이 무한히 불어나지 않게)', () => {
  let r = 7; const rng = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  let s = { coins: 1e9, pool: ARCADE.seed }; const start = s.coins; const n = 200000;
  for (let i = 0; i < n; i += 1) { const x = spinArcade(s, 10, { rng }); s = { coins: x.coins, pool: x.pool }; }
  const rtp = (s.coins - start + n * 10) / (n * 10);
  assert.ok(rtp > 0.8 && rtp < 1, `돌려받는 비율 ${rtp.toFixed(3)}`);
});

test('지갑 반영: 엽전·도구·누적 잭팟·하루 한 번 무료', () => {
  setState((s) => ({ ...s, coins: 100, tools: {}, arcade: null }));
  assert.equal(freeSpinReady(getState()), true);
  const x = spinArcade({ coins: 100, pool: 300 }, 10, { free: true, rng: () => (3 + 3 + 2 + 0.75) / 12.8 });
  applyArcade(x, { free: true });
  assert.equal(getState().tools.sinkal, 1); assert.equal(getState().arcade.jackpots, 1); assert.equal(freeSpinReady(getState()), false);
});
