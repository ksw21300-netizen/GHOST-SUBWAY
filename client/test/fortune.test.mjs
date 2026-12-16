// 오늘의 운세 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import CARDS from '../src/data/fortunes.json' with { type: 'json' };
import GHOSTS from '../src/data/ghosts.json' with { type: 'json' };
import { makeFortune, kstDay, CARD_COUNT } from '../src/lib/fortune.js';

const BAD = /나쁜 운|불운|흉하|조심하세요|사고가|다칠|잃게 돼|손해|실패|주식|코인|도박|복권을 사/;

test('원귀 수만큼 카드가 있고, 카드마다 이름·운세가 모두 다르다', () => {
  assert.equal(CARD_COUNT, GHOSTS.length);
  assert.deepEqual(CARDS.map((c) => c.code).sort(), GHOSTS.map((g) => g.code).sort());
  assert.equal(new Set(CARDS.map((c) => c.card)).size, CARDS.length);
  assert.equal(new Set(CARDS.map((c) => c.message)).size, CARDS.length);
  assert.equal(new Set(CARDS.map((c) => JSON.stringify([c.message, c.money, c.love, c.health, c.work, c.advice]))).size, CARDS.length);
});

test('운세는 좋은 내용만 담는다', () => {
  for (const c of CARDS) for (const k of ['message', 'money', 'love', 'health', 'work', 'advice']) assert.ok(!BAD.test(c[k]), `${c.code} ${k}: ${c[k]}`);
});

test('같은 날 같은 원귀는 같은 운세, 날이 바뀌면 별점·행운이 바뀐다', () => {
  const a = makeFortune('g018', '2026-12-16'); const b = makeFortune('g018', '2026-12-16');
  assert.deepEqual(a, b);
  const days = ['2026-12-17', '2026-12-18', '2026-12-19'].map((d) => makeFortune('g018', d));
  assert.ok(days.some((d) => JSON.stringify(d.lucky) !== JSON.stringify(a.lucky)));
  assert.equal(a.rows[0].text, CARDS.find((c) => c.code === 'g018').message);
});

test('별점은 모두 3개 이상, 전설은 총운 만점', () => {
  for (const g of GHOSTS) {
    const f = makeFortune(g.code, '2026-12-16');
    for (const r of f.rows) assert.ok(r.stars >= 3 && r.stars <= 5);
    if (g.rarity === 'legend') assert.equal(f.rows[0].stars, 5);
    assert.ok(f.lucky.number >= 1 && f.lucky.number <= 99);
    assert.ok(!/\((이|가|을|를|은|는)\)/.test(f.blessing), f.blessing); // 조사는 받침에 맞게 하나만
  }
  assert.match(kstDay(Date.UTC(2026, 11, 16, 15, 30)), /2026-12-17/);
});
