// 오늘의 운세 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import CARDS from '../src/data/fortunes.json' with { type: 'json' };
import POOLS from '../src/data/fortunePools.json' with { type: 'json' };
import GHOSTS from '../src/data/ghosts.json' with { type: 'json' };
import { makeFortune, kstDay, CARD_COUNT } from '../src/lib/fortune.js';

// 조심할 날이 있어도 겁주거나 위험한 말은 안 돼요
const NEVER = /죽음|죽는|죽게|자살|자해|사고가 나|큰 병|병에 걸|저주를 받|주식|코인|도박을 해|복권을 사|투자하세요/;
const texts = (c) => [c.message, c.caution, c.advice, ...['money', 'love', 'health', 'work'].flatMap((k) => [c[k].good, c[k].bad])];
const DAYS = Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);

test('원귀 수만큼 카드가 있고, 카드마다 이름·총운·경고가 모두 다르다', () => {
  assert.equal(CARD_COUNT, GHOSTS.length);
  assert.deepEqual(CARDS.map((c) => c.code).sort(), GHOSTS.map((g) => g.code).sort());
  for (const k of ['card', 'message', 'caution']) assert.equal(new Set(CARDS.map((c) => c[k])).size, CARDS.length, k);
  assert.equal(new Set(CARDS.map((c) => JSON.stringify(texts(c)))).size, CARDS.length);
});

test('조심할 문장은 있어도, 겁주는 말·위험한 권유는 없다', () => {
  for (const c of CARDS) for (const t of texts(c)) assert.ok(!NEVER.test(t), `${c.code}: ${t}`);
  for (const k of Object.keys(POOLS.times)) for (const t of [...POOLS.times[k].good, ...POOLS.times[k].bad]) assert.ok(!NEVER.test(t), t);
});

test('같은 날 같은 원귀는 같은 운세, 날이 바뀌면 바뀐다', () => {
  const a = makeFortune('g018', '2026-12-16');
  assert.deepEqual(a, makeFortune('g018', '2026-12-16'));
  assert.ok(DAYS.some((d) => JSON.stringify(makeFortune('g018', d).rows) !== JSON.stringify(a.rows)));
  assert.equal(a.rows[0].text.startsWith(CARDS.find((c) => c.code === 'g018').message), true);
  assert.equal(a.caution, CARDS.find((c) => c.code === 'g018').caution);
});

test('좋은 날과 조심할 날이 섞여 나온다 (대길부터 흉까지)', () => {
  const all = DAYS.flatMap((d) => GHOSTS.map((g) => makeFortune(g.code, d)));
  const areas = all.flatMap((f) => f.rows.slice(1));
  const badShare = areas.filter((r) => r.state === 'bad').length / areas.length;
  assert.ok(badShare > 0.2 && badShare < 0.45, `조심할 분야 비율 ${badShare}`);
  const grades = new Set(all.map((f) => f.grade));
  for (const g of ['대길(大吉)', '길(吉)', '평(平)', '소흉(小凶)', '흉(凶)']) assert.ok(grades.has(g), g);
  for (const f of all) {
    assert.ok(f.rows.slice(1).some((r) => r.state === 'good'), '네 분야가 모두 나쁜 날은 없어요');
    for (const r of f.rows) assert.ok(r.stars >= 1 && r.stars <= 5 && (r.state === 'bad' ? r.stars <= 2 || r.key === 'overall' : r.stars >= 3 || r.key === 'overall'));
    assert.equal(f.times.length, 3); assert.equal(f.avoid.actions.length, 2);
    assert.notEqual(f.match.friend.code, f.match.foe.code); assert.notEqual(f.match.friend.code, f.code);
    assert.ok(f.lucky.number >= 1 && f.lucky.number <= 99 && f.lucky.food);
    assert.notEqual(f.avoid.direction, f.lucky.direction);
    assert.ok(!/\((이|가|을|를|은|는)\)/.test(f.blessing), f.blessing);
  }
  const legend = all.filter((f) => f.rarity === 'legend'); const common = all.filter((f) => f.rarity === 'common');
  const bad = (xs) => xs.flatMap((f) => f.rows.slice(1)).filter((r) => r.state === 'bad').length / xs.length;
  assert.ok(bad(legend) < bad(common), '전설 원귀는 운이 더 세요');
  assert.match(kstDay(Date.UTC(2026, 11, 16, 15, 30)), /2026-12-17/);
});
