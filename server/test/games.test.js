// DB 없이 게임 규칙과 보상 로직만 확인합니다:  npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildClue, buildGame, chooseReward, judgeGame } from '../src/services/games.js';
import { pickReward } from '../src/services/reward.js';

const creatures = JSON.parse(readFileSync(new URL('../src/data/creatures.json', import.meta.url), 'utf8'));
const ctx = { creatures, owned: new Set() };

// 재현 가능한 난수
function seeded(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('카드 데이터: 코드가 겹치지 않고 필수 항목이 있다', () => {
  const codes = new Set(creatures.map((c) => c.code));
  assert.equal(codes.size, creatures.length);
  creatures.forEach((c) => {
    assert.ok(c.name && c.category && c.rarity, c.code);
    assert.ok(c.what || c.story, `${c.name}: 설명 없음`);
  });
});

test('난수를 넘기지 않아도(실제 서버처럼) 모든 게임이 만들어진다', () => {
  for (const type of ['puzzle', 'memory', 'quiz', 'shadow', 'whack']) {
    for (const d of ['easy', 'normal', 'hard']) {
      const { payload, secret } = buildGame(type, d, ctx);
      assert.ok(payload && secret, `${type}/${d}`);
    }
  }
});

test('퍼즐: 조각을 제자리로 돌려놓으면 이기고, 그림 주인공이 보상이 된다', () => {
  const rng = seeded(1);
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const { payload, secret } = buildGame('puzzle', difficulty, ctx, rng);
    assert.ok(!('rewardCode' in payload), '화면에 정답 카드가 새면 안 됨');
    const order = [...payload.tiles];
    const swaps = [];
    for (let pos = 0; pos < order.length; pos += 1) {
      if (order[pos] !== pos) {
        const from = order.indexOf(pos);
        swaps.push([pos, from]);
        [order[pos], order[from]] = [order[from], order[pos]];
      }
    }
    const result = judgeGame('puzzle', difficulty, secret, { swaps }, 60_000);
    assert.equal(result.won, true, difficulty);
    assert.equal(chooseReward('puzzle', difficulty, secret, ctx, rng).code, secret.rewardCode);
    assert.equal(judgeGame('puzzle', difficulty, secret, { swaps: [] }, 60_000).won, false);
    assert.equal(judgeGame('puzzle', difficulty, secret, { swaps }, 500).won, false, '너무 빠르면 무효');
  }
});

test('짝 맞추기: 모든 짝을 횟수 안에 찾으면 이긴다', () => {
  const rng = seeded(2);
  const { payload, secret } = buildGame('memory', 'normal', ctx, rng);
  assert.equal(payload.deck.length, 16);
  const turns = [];
  payload.faces.forEach((_f, face) => {
    const idx = payload.deck.map((d, i) => (d === face ? i : -1)).filter((i) => i >= 0);
    turns.push(idx);
  });
  assert.equal(judgeGame('memory', 'normal', secret, { turns }, 60_000).won, true);
  // 같은 카드를 두 번 누른 기록은 무효
  assert.equal(judgeGame('memory', 'normal', secret, { turns: [[0, 0]] }, 60_000).won, false);
  // 횟수 초과
  const wasted = Array.from({ length: 40 }, () => [turns[0][0], turns[1][0]]);
  assert.equal(judgeGame('memory', 'normal', secret, { turns: [...wasted, ...turns] }, 60_000).won, false);
  const reward = chooseReward('memory', 'normal', secret, ctx, rng);
  assert.ok(secret.faceCodes.includes(reward.code), '보상은 판에 나온 카드 중에서');
});

test('퀴즈: 기준 이상 맞히면 이기고, 정답이 화면 정보에 없다', () => {
  const rng = seeded(3);
  const { payload, secret } = buildGame('quiz', 'hard', ctx, rng);
  assert.equal(payload.questions.length, 7);
  assert.ok(!JSON.stringify(payload).includes('answerIdx'));
  const perfect = judgeGame('quiz', 'hard', secret, { answers: secret.answerIdx }, 60_000);
  assert.equal(perfect.won, true);
  assert.equal(perfect.score, 7);
  const wrong = secret.answerIdx.map((a) => (a + 1) % 4);
  assert.equal(judgeGame('quiz', 'hard', secret, { answers: wrong }, 60_000).won, false);
});

test('퀴즈 설명에서 이름이 가려진다', () => {
  creatures.filter((c) => c.what).forEach((c) => {
    const clue = buildClue(c);
    assert.ok(!clue.includes(c.name), `${c.name}: ${clue}`);
  });
});

test('도깨비불 잡기: 불만 골라 목표 점수를 넘기면 이기고, 사람은 감점', () => {
  const rng = seeded(4);
  const { payload, secret } = buildGame('whack', 'easy', ctx, rng);
  const fires = payload.spawns.map((s, i) => (s.type === 'fire' ? i : -1)).filter((i) => i >= 0);
  const people = payload.spawns.map((s, i) => (s.type === 'person' ? i : -1)).filter((i) => i >= 0);
  assert.equal(judgeGame('whack', 'easy', secret, { hits: fires }, 31_000).won, true);
  const r = judgeGame('whack', 'easy', secret, { hits: [...fires.slice(0, 12), ...people.slice(0, 1)] }, 31_000);
  assert.equal(r.score, 11);
  assert.equal(r.won, false);
  assert.equal(judgeGame('whack', 'easy', secret, { hits: [fires[0], fires[0]] }, 31_000).won, false, '중복 무효');
  assert.equal(judgeGame('whack', 'easy', secret, { hits: fires }, 5_000).won, false, '시간 전 종료 무효');
});

test('보상: 어려울수록 전설 카드가 더 자주, 없는 카드가 더 자주 나온다', () => {
  const rng = seeded(5);
  const legendRate = (difficulty) => {
    let n = 0;
    for (let i = 0; i < 4000; i += 1) if (pickReward({ creatures, difficulty }, rng).rarity === 'legend') n += 1;
    return n / 4000;
  };
  assert.ok(legendRate('hard') > legendRate('easy') * 2);

  const commons = creatures.filter((c) => c.rarity === 'common');
  const owned = new Set(commons.slice(0, Math.floor(commons.length / 2)).map((c) => c.code));
  let newCount = 0;
  for (let i = 0; i < 4000; i += 1) {
    const card = pickReward({ creatures: commons, owned, difficulty: 'easy' }, rng);
    if (!owned.has(card.code)) newCount += 1;
  }
  assert.ok(newCount / 4000 > 0.65, `새 카드 비율 ${newCount / 4000}`);
});
