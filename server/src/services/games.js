import { pickReward } from './reward.js';
import { defaultRng, randInt, sample, shuffle } from './random.js';

/*
 * 게임 4종의 규칙.
 * - buildGame : 한 판을 만들고, 화면에 보낼 정보(payload)와 서버만 아는 정보(secret)를 나눕니다.
 * - judgeGame : 아이가 낸 결과(submission)를 서버에서 다시 계산해 승패를 정합니다.
 *   (화면에서 "이겼다"고만 보내서는 카드를 받을 수 없습니다)
 */
export const GAMES = {
  puzzle: {
    label: '그림 조각 맞추기',
    description: '뒤섞인 그림 조각을 두 개씩 눌러 자리를 바꿔요. 그림을 완성하면 그림 속 요괴 카드가 나와요!',
    rules: {
      easy: { size: 3, minSeconds: 3 },
      normal: { size: 4, minSeconds: 6 },
      hard: { size: 5, minSeconds: 10 }
    }
  },
  memory: {
    label: '짝 맞추기',
    description: '뒤집힌 카드 중에서 같은 그림 두 장을 찾아요. 정해진 횟수 안에 모두 찾으면 이겨요!',
    rules: {
      easy: { pairs: 6, maxTurns: 30, minSeconds: 6 },
      normal: { pairs: 8, maxTurns: 30, minSeconds: 8 },
      hard: { pairs: 10, maxTurns: 32, minSeconds: 10 }
    }
  },
  quiz: {
    label: '누구일까? 퀴즈',
    description: '설명을 읽고 어떤 귀신·요괴인지 맞혀요. 퀴즈에 나온 존재 중 하나가 카드로 나와요!',
    rules: {
      easy: { count: 5, pass: 3, choices: 3, hint: true, minSeconds: 5 },
      normal: { count: 5, pass: 4, choices: 4, hint: false, minSeconds: 6 },
      hard: { count: 7, pass: 6, choices: 4, hint: false, sameCategory: true, minSeconds: 8 }
    }
  },
  shadow: {
    label: '그림자 맞히기',
    description: '까만 그림자만 보고 어떤 요괴인지 맞혀요. 답을 고르면 진짜 모습이 짠 나타나요!',
    rules: {
      easy: { count: 5, pass: 3, choices: 3, showSubtitle: true, minSeconds: 5 },
      normal: { count: 5, pass: 4, choices: 4, showSubtitle: false, minSeconds: 6 },
      hard: { count: 7, pass: 6, choices: 4, showSubtitle: false, minSeconds: 8 }
    }
  },
  whack: {
    label: '도깨비불 잡기',
    description: '구멍에서 튀어나오는 도깨비불을 눌러 잡아요. 마을 사람을 누르면 1점이 깎여요!',
    rules: {
      easy: { seconds: 30, target: 12, spawnMs: 1100, stayMs: 1400, personRate: 0.15 },
      normal: { seconds: 30, target: 18, spawnMs: 850, stayMs: 1100, personRate: 0.2 },
      hard: { seconds: 30, target: 24, spawnMs: 650, stayMs: 900, personRate: 0.25 }
    }
  }
};

export const DIFFICULTIES = {
  easy: '쉬움',
  normal: '보통',
  hard: '어려움'
};

export function getRules(gameType, difficulty) {
  const game = GAMES[gameType];
  if (!game) throw httpError(400, '없는 게임입니다.');
  const rules = game.rules[difficulty];
  if (!rules) throw httpError(400, '난이도는 easy, normal, hard 중 하나예요.');
  return rules;
}

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

const artOf = (c) => ({ emoji: c.emoji, category: c.category, rarity: c.rarity });

/* ---------------- 게임 만들기 ---------------- */

export function buildGame(gameType, difficulty, { creatures, owned }, rng = defaultRng) {
  const rules = getRules(gameType, difficulty);
  switch (gameType) {
    case 'puzzle':
      return buildPuzzle(rules, difficulty, creatures, owned, rng);
    case 'memory':
      return buildMemory(rules, creatures, rng);
    case 'quiz':
      return buildQuiz(rules, creatures, rng);
    case 'shadow':
      return buildShadow(rules, creatures, rng);
    case 'whack':
      return buildWhack(rules, rng);
    default:
      throw httpError(400, '없는 게임입니다.');
  }
}

function buildPuzzle(rules, difficulty, creatures, owned, rng) {
  // 그림 속 주인공 = 보상 카드. 미리 정해 두고, 이름은 완성할 때까지 숨깁니다.
  const target = pickReward({ creatures, owned, difficulty }, rng);
  const n = rules.size * rules.size;
  let order;
  do {
    order = shuffle([...Array(n).keys()], rng);
  } while (order.filter((tile, pos) => tile === pos).length > Math.floor(n / 3));

  return {
    payload: { size: rules.size, tiles: order, art: artOf(target) },
    secret: { order, rewardCode: target.code }
  };
}

function buildMemory(rules, creatures, rng) {
  const chosen = sample(creatures, rules.pairs, rng);
  const deck = shuffle([...chosen.keys(), ...chosen.keys()], rng); // 그림 번호가 두 번씩
  return {
    payload: {
      faces: chosen.map((c) => ({ name: c.name, ...artOf(c) })),
      deck,
      maxTurns: rules.maxTurns
    },
    secret: { deck, faceCodes: chosen.map((c) => c.code), maxTurns: rules.maxTurns }
  };
}

export function buildClue(creature, maxLength = 170) {
  let text = creature.what || '';
  if (text.length < 60 && creature.does) text = `${text} ${creature.does}`;

  // 이름, 다른 이름, 이름 속 낱말을 ○○ 로 가립니다 (긴 것부터)
  const words = new Set([creature.name, creature.subtitle, ...(creature.aliases || [])]);
  creature.name.split(/과 |와 | /).forEach((w) => words.add(w));
  [...words]
    .filter((w) => w && w.length >= 2)
    .sort((a, b) => b.length - a.length)
    .forEach((w) => {
      text = text.split(w).join('○○');
    });

  if (text.length > maxLength) {
    const cut = text.slice(0, maxLength);
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('다.'), cut.lastIndexOf('요.'));
    text = end > 40 ? cut.slice(0, end + 2).trim() : `${cut.trim()}…`;
  }
  return text.trim();
}

function buildQuiz(rules, creatures, rng) {
  const usable = creatures.filter((c) => (c.what || '').length > 20);
  const answers = sample(usable, rules.count, rng);
  const questions = [];
  const answerIdx = [];

  answers.forEach((answer) => {
    let pool = usable.filter((c) => c.code !== answer.code);
    if (rules.sameCategory) {
      const same = pool.filter((c) => c.category === answer.category);
      if (same.length >= rules.choices - 1) pool = same;
    }
    const options = shuffle([answer, ...sample(pool, rules.choices - 1, rng)], rng);
    answerIdx.push(options.findIndex((o) => o.code === answer.code));
    questions.push({
      clue: buildClue(answer),
      hint: rules.hint ? artOf(answer) : null,
      choices: options.map((o) => o.name)
    });
  });

  return {
    payload: { questions, pass: rules.pass },
    secret: { answerIdx, codes: answers.map((a) => a.code), names: answers.map((a) => a.name), pass: rules.pass }
  };
}

// 그림자 맞히기: 자기만의 그림(이모지)이 있는 요괴만 문제로 냅니다.
// 보기에는 그림이 겹치는 요괴를 넣지 않아 정답이 하나로 정해집니다.
function buildShadow(rules, creatures, rng) {
  const pictureOf = (c) => c.emoji || `cat:${c.category}`;
  const pool = creatures.filter((c) => c.emoji);
  const answers = [];
  for (const c of shuffle(pool, rng)) {
    if (answers.length === rules.count) break;
    if (!answers.some((a) => a.emoji === c.emoji)) answers.push(c);
  }
  const label = (c) => (rules.showSubtitle && c.subtitle ? `${c.name} (${c.subtitle})` : c.name);
  const questions = [];
  const answerIdx = [];
  answers.forEach((answer) => {
    const distractPool = creatures.filter((c) => c.code !== answer.code && pictureOf(c) !== answer.emoji);
    const options = shuffle([answer, ...sample(distractPool, rules.choices - 1, rng)], rng);
    answerIdx.push(options.findIndex((o) => o.code === answer.code));
    questions.push({ art: artOf(answer), choices: options.map(label) });
  });
  return {
    payload: { questions, pass: rules.pass },
    secret: { answerIdx, codes: answers.map((a) => a.code), names: answers.map((a) => a.name), pass: rules.pass }
  };
}

function buildWhack(rules, rng) {
  const holes = 9;
  const end = rules.seconds * 1000 - rules.stayMs;
  let spawns;
  do {
    spawns = [];
    const recent = [];
    for (let t = 700; t < end; t += Math.round(rules.spawnMs * (0.75 + rng() * 0.5))) {
      let hole;
      do hole = randInt(holes, rng);
      while (recent.includes(hole));
      recent.push(hole);
      if (recent.length > 2) recent.shift();
      spawns.push({ t, hole, stay: rules.stayMs, type: rng() < rules.personRate ? 'person' : 'fire' });
    }
    // 목표 점수보다 도깨비불이 넉넉히 나오도록 보장
  } while (spawns.filter((s) => s.type === 'fire').length < rules.target + 4);

  return {
    payload: { seconds: rules.seconds, holes, target: rules.target, spawns },
    secret: { types: spawns.map((s) => s.type), target: rules.target, seconds: rules.seconds }
  };
}

/* ---------------- 결과 판정 ---------------- */

const isIndex = (v, max) => Number.isInteger(v) && v >= 0 && v < max;

export function judgeGame(gameType, difficulty, secret, submission = {}, elapsedMs = Infinity) {
  const rules = getRules(gameType, difficulty);
  const minMs = (rules.minSeconds ?? rules.seconds - 1) * 1000;
  const result = (() => {
    switch (gameType) {
      case 'puzzle':
        return judgePuzzle(secret, submission);
      case 'memory':
        return judgeMemory(secret, submission);
      case 'quiz':
      case 'shadow':
        return judgeQuiz(secret, submission);
      case 'whack':
        return judgeWhack(secret, submission);
      default:
        throw httpError(400, '없는 게임입니다.');
    }
  })();

  if (result.won && elapsedMs < minMs) {
    return { ...result, won: false, message: '너무 빨리 끝났어요. 다시 한 번 해 볼까요?' };
  }
  return result;
}

function judgePuzzle(secret, { swaps }) {
  if (!Array.isArray(swaps) || swaps.length > 1000) return { won: false, message: '움직임 기록이 이상해요.' };
  const order = [...secret.order];
  for (const pair of swaps) {
    if (!Array.isArray(pair) || !isIndex(pair[0], order.length) || !isIndex(pair[1], order.length)) {
      return { won: false, message: '움직임 기록이 이상해요.' };
    }
    const [a, b] = pair;
    [order[a], order[b]] = [order[b], order[a]];
  }
  const won = order.every((tile, pos) => tile === pos);
  return { won, score: swaps.length, message: won ? `${swaps.length}번 만에 그림을 완성했어요!` : '그림이 아직 완성되지 않았어요.' };
}

function judgeMemory(secret, { turns }) {
  if (!Array.isArray(turns)) return { won: false, message: '뒤집은 기록이 이상해요.' };
  const { deck, maxTurns } = secret;
  const matched = new Set();
  for (const pair of turns) {
    if (!Array.isArray(pair)) return { won: false, message: '뒤집은 기록이 이상해요.' };
    const [a, b] = pair;
    if (!isIndex(a, deck.length) || !isIndex(b, deck.length) || a === b || matched.has(a) || matched.has(b)) {
      return { won: false, message: '뒤집은 기록이 이상해요.' };
    }
    if (deck[a] === deck[b]) {
      matched.add(a);
      matched.add(b);
    }
  }
  const allFound = matched.size === deck.length;
  const won = allFound && turns.length <= maxTurns;
  let message = `${turns.length}번 만에 모두 찾았어요!`;
  if (!allFound) message = '아직 못 찾은 짝이 있어요.';
  else if (!won) message = `${maxTurns}번 안에 찾아야 해요. (${turns.length}번 걸렸어요)`;
  return { won, score: turns.length, message };
}

function judgeQuiz(secret, { answers }) {
  if (!Array.isArray(answers)) return { won: false, message: '답안이 없어요.' };
  const review = secret.answerIdx.map((right, i) => ({
    correct: answers[i] === right,
    answer: secret.names[i]
  }));
  const score = review.filter((r) => r.correct).length;
  const won = score >= secret.pass;
  return {
    won,
    score,
    perfect: score === review.length,
    review,
    message: won ? `${review.length}문제 중 ${score}문제를 맞혔어요!` : `${secret.pass}문제 이상 맞혀야 해요. (${score}문제 맞힘)`
  };
}

function judgeWhack(secret, { hits }) {
  if (!Array.isArray(hits)) return { won: false, message: '기록이 없어요.' };
  const unique = new Set(hits);
  if (unique.size !== hits.length || hits.some((h) => !isIndex(h, secret.types.length))) {
    return { won: false, message: '기록이 이상해요.' };
  }
  let score = 0;
  hits.forEach((h) => {
    score += secret.types[h] === 'fire' ? 1 : -1;
  });
  const won = score >= secret.target;
  return {
    won,
    score,
    message: won ? `${score}점! 도깨비불을 잔뜩 잡았어요!` : `${secret.target}점이 필요해요. (${score}점)`
  };
}

/* ---------------- 보상 ---------------- */

export function chooseReward(gameType, difficulty, secret, { creatures, owned }, rng = defaultRng) {
  if (gameType === 'puzzle') return creatures.find((c) => c.code === secret.rewardCode);
  let candidates;
  if (gameType === 'memory') candidates = creatures.filter((c) => secret.faceCodes.includes(c.code));
  if (gameType === 'quiz' || gameType === 'shadow') candidates = creatures.filter((c) => secret.codes.includes(c.code));
  return pickReward({ creatures, owned, difficulty, candidates }, rng);
}
