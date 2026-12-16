// 그림자 맞히기, 부적 조각, 출석, 칭호 확인:  npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildGame, chooseReward, judgeGame } from '../src/services/games.js';
import { checkIn, dailyAvailable, grantCard, unlockAchievements } from '../src/services/progress.js';

const creatures = JSON.parse(readFileSync(new URL('../src/data/creatures.json', import.meta.url), 'utf8'));
const newPlayer = () => ({ cards: [], shards: 0, achievements: [], lastDailyAt: null, stats: { wins: 0, byGame: {} } });

test('그림자 맞히기: 그림이 겹치는 보기가 없고, 다 맞히면 perfect', () => {
  for (let round = 0; round < 50; round += 1) {
    const { payload, secret } = buildGame('shadow', 'hard', { creatures, owned: new Set() });
    assert.equal(payload.questions.length, 7);
    payload.questions.forEach((q, i) => {
      const answer = creatures.find((c) => c.code === secret.codes[i]);
      assert.equal(q.art.emoji, answer.emoji);
      const sameLook = q.choices.filter((name) => {
        const c = creatures.find((x) => x.name === name);
        return (c.emoji || `cat:${c.category}`) === answer.emoji;
      });
      assert.equal(sameLook.length, 1, `${answer.name}: 그림이 같은 보기가 있음`);
    });
    const r = judgeGame('shadow', 'hard', secret, { answers: secret.answerIdx }, 60_000);
    assert.equal(r.won && r.perfect, true);
    assert.ok(secret.codes.includes(chooseReward('shadow', 'hard', secret, { creatures, owned: new Set() }).code));
  }
});

test('그림자 맞히기 쉬움: 보기에 설명(부제)이 붙는다', () => {
  const { payload } = buildGame('shadow', 'easy', { creatures, owned: new Set() });
  assert.ok(payload.questions.some((q) => q.choices.some((c) => c.includes('('))));
});

test('중복 카드는 등급만큼 부적 조각이 된다', () => {
  const p = newPlayer();
  const legend = creatures.find((c) => c.rarity === 'legend');
  assert.deepEqual(grantCard(p, legend), { isNew: true, count: 1, shardsGained: 0 });
  assert.deepEqual(grantCard(p, legend), { isNew: false, count: 2, shardsGained: 3 });
  assert.equal(p.shards, 3);
});

test('출석: 하루 한 번, 이어서 오면 연속 출석이 늘어난다', () => {
  const p = newPlayer();
  const day1 = new Date('2026-12-01T01:00:00Z');
  assert.equal(dailyAvailable(p, day1), true);
  checkIn(p, day1);
  assert.equal(dailyAvailable(p, new Date('2026-12-01T10:00:00Z')), false, '같은 날(한국 시간)');
  checkIn(p, new Date('2026-12-02T01:00:00Z'));
  checkIn(p, new Date('2026-12-03T01:00:00Z'));
  assert.equal(p.stats.dailyStreak, 3);
  checkIn(p, new Date('2026-12-05T01:00:00Z'));
  assert.equal(p.stats.dailyStreak, 1, '하루 빠지면 다시 1');
});

test('칭호: 조건을 채우면 한 번만 얻는다', () => {
  const p = newPlayer();
  p.stats.wins = 1;
  creatures.filter((c) => c.category === 'tiger').forEach((c) => grantCard(p, c));
  const got = unlockAchievements(p, creatures, { gameType: 'quiz', won: true, perfect: true }).map((a) => a.id);
  assert.ok(got.includes('first_win'));
  assert.ok(got.includes('set_tiger'), '호랑이 무리 완성');
  assert.ok(got.includes('quiz_perfect'));
  assert.ok(!got.includes('cards_10'));
  assert.deepEqual(unlockAchievements(p, creatures, null), [], '두 번 주지 않음');
});
