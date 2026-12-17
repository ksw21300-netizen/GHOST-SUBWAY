// 도깨비 오락실 슬롯머신
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCADE, judgeArcade, spinArcade } from '../src/game/arcade.js';
import { applyArcade, freeSpinReady, getState, setState } from '../src/lib/store.js';

test('잭팟: 누적 잭팟 + 건 엽전 ×30~70 보너스 + 도구, 많이 걸수록 커지고 대박·초대박이면 신칼을 더', () => {
  const j = judgeArcade(['pouch', 'pouch', 'pouch'], 30, 1234);
  assert.equal(j.kind, 'pouch'); assert.equal(j.jackpot, true); assert.equal(j.coins, 1234 + 30 * 40); assert.deepEqual(j.tools, ['sinkal', 'geumjul']); assert.equal(j.grade, '잭팟');
  const big = judgeArcade(['pouch', 'pouch', 'pouch'], 100, 4000);
  assert.equal(big.coins, 4000 + 7000); assert.equal(big.grade, '초대박 잭팟');
  assert.equal(big.tools.filter((t) => t === 'sinkal').length, 3 + 2); assert.equal(big.tools.filter((t) => t === 'holy').length, 2);
  assert.equal(judgeArcade(['pouch', 'pouch', 'pouch'], 10, 2800).grade, '대박 잭팟', '2800 + 300 = 3100');
  assert.deepEqual(judgeArcade(['dokkaebi', 'dokkaebi', 'dokkaebi'], 100, 300).tools, ['geumjul', 'geumjul']);
  assert.deepEqual(judgeArcade(['dokkaebi', 'dokkaebi', 'dokkaebi'], 10, 300), { kind: 'dokkaebi', jackpot: true, mult: 10, coins: 100, tools: ['geumjul'], text: '도깨비 셋! 엽전 100 + 금줄' });
  assert.equal(judgeArcade(['talisman', 'talisman', 'miss'], 10, 300).coins, 12);
  assert.equal(judgeArcade(['reaper', 'reaper', 'pouch'], 50, 300).coins, 0);
  assert.equal(judgeArcade(['miss', 'ticket', 'pouch'], 50, 300).kind, 'miss');
});

test('한 판: 엽전을 내고, 누적 잭팟에 20%가 쌓이고, 잭팟이 터지면 300부터 다시', () => {
  assert.throws(() => spinArcade({ coins: 5, pool: 300 }, 10));
  assert.throws(() => spinArcade({ coins: 100, pool: 300 }, 7));
  const miss = spinArcade({ coins: 100, pool: 300 }, 10, { rng: () => 0.99 }); // 꽝 꽝 꽝
  assert.deepEqual(miss.reels, ['miss', 'miss', 'miss']); assert.equal(miss.coins, 90); assert.equal(miss.pool, 302);
  assert.equal(spinArcade({ coins: 500, pool: 300 }, 100, { rng: () => 0.99 }).coins, 400, '100엽전 판');
  const pouchAt = (3 + 3 + 2 + 0.75) / 12.8; // 복주머니 칸 한가운데
  const jack = spinArcade({ coins: 100, pool: 5000 }, 50, { rng: () => pouchAt });
  assert.equal(jack.prize.kind, 'pouch'); assert.equal(jack.coins, 100 - 50 + 5010 + 50 * 50); assert.equal(jack.pool, ARCADE.seed);
  assert.equal(spinArcade({ coins: 0, pool: 300 }, 100, { free: true, rng: () => 0.99 }).bet, 10, '무료 회전은 10엽전 판');
  assert.equal(spinArcade({ coins: 0, pool: 300 }, 10, { free: true, rng: () => 0.99 }).coins, 0, '무료 회전은 엽전을 안 내요');
});

test('오래 돌리면 어떤 판이든 평균 90% 안팎을 돌려받아요 (엽전이 무한히 불어나지 않게)', () => {
  const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const bet of ARCADE.bets) {
    const rng = mul(7 + bet); let s = { coins: 1e12, pool: ARCADE.seed }; const start = s.coins; const n = 300000;
    for (let i = 0; i < n; i += 1) { const x = spinArcade(s, bet, { rng }); s = { coins: x.coins, pool: x.pool }; }
    const rtp = (s.coins - start + n * bet) / (n * bet);
    assert.ok(rtp > 0.82 && rtp < 0.99, `🪙${bet} 판 돌려받는 비율 ${rtp.toFixed(3)}`);
  }
});

test('지갑 반영: 엽전·도구·누적 잭팟·하루 한 번 무료', () => {
  setState((s) => ({ ...s, coins: 100, tools: {}, arcade: null }));
  assert.equal(freeSpinReady(getState()), true);
  const x = spinArcade({ coins: 100, pool: 300 }, 10, { free: true, rng: () => (3 + 3 + 2 + 0.75) / 12.8 });
  applyArcade(x, { free: true });
  assert.equal(getState().tools.sinkal, 1); assert.equal(getState().arcade.jackpots, 1); assert.equal(freeSpinReady(getState()), false);
  assert.equal(getState().coins, 100 + 302 + 300);
});
