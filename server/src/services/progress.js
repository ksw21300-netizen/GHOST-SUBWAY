import { CATEGORIES } from '../config/categories.js';

/*
 * 카드 받기, 부적 조각, 매일 출석, 칭호(업적)를 다루는 순수 함수 모음.
 * player 는 { cards:[{code,count}], shards, stats, achievements, lastDailyAt } 모양이면 됩니다
 * (Mongoose 문서와 테스트용 일반 객체 모두 사용 가능)
 */

// 이미 가진 카드가 또 나오면 등급만큼 부적 조각을 줍니다
export const SHARDS_FOR_DUPLICATE = { common: 1, rare: 2, legend: 3 };
export const EXCHANGE_COST = 5;

export function grantCard(player, card) {
  const found = player.cards.find((c) => c.code === card.code);
  if (found) {
    found.count += 1;
    const shardsGained = SHARDS_FOR_DUPLICATE[card.rarity] || 1;
    player.shards = (player.shards || 0) + shardsGained;
    return { isNew: false, count: found.count, shardsGained };
  }
  player.cards.push({ code: card.code, count: 1, firstAt: new Date() });
  return { isNew: true, count: 1, shardsGained: 0 };
}

/* ---------------- 매일 출석 ---------------- */

const TIME_ZONE = process.env.APP_TIME_ZONE || 'Asia/Seoul';

/** 'YYYY-MM-DD' (한국 시간 기준 날짜) */
export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date);
}

export function dailyAvailable(player, now = new Date()) {
  return !player.lastDailyAt || dayKey(player.lastDailyAt) !== dayKey(now);
}

/** 출석 처리. 어제도 왔으면 연속 출석 +1, 아니면 1부터 */
export function checkIn(player, now = new Date()) {
  const yesterday = dayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  const continued = player.lastDailyAt && dayKey(player.lastDailyAt) === yesterday;
  player.stats.dailyCount = (player.stats.dailyCount || 0) + 1;
  player.stats.dailyStreak = continued ? (player.stats.dailyStreak || 0) + 1 : 1;
  player.lastDailyAt = now;
}

/* ---------------- 칭호(업적) ---------------- */

const owned = (p) => new Set(p.cards.map((c) => c.code));
const wins = (p, game) => (p.stats.byGame?.get ? p.stats.byGame.get(game) : p.stats.byGame?.[game]) || 0;

const BASE_ACHIEVEMENTS = [
  { id: 'first_win', icon: '🏅', title: '첫 승리', desc: '게임에서 처음으로 이겼어요', check: (p) => p.stats.wins >= 1 },
  { id: 'cards_10', icon: '🎒', title: '꼬마 수집가', desc: '카드 10장을 모았어요', check: (p) => p.cards.length >= 10 },
  { id: 'cards_30', icon: '🔦', title: '요괴 탐험가', desc: '카드 30장을 모았어요', check: (p) => p.cards.length >= 30 },
  { id: 'cards_70', icon: '📚', title: '요괴 박사', desc: '카드 70장을 모았어요', check: (p) => p.cards.length >= 70 },
  { id: 'cards_all', icon: '👑', title: '퇴마 대왕', desc: '도감을 모두 채웠어요', check: (p, ctx) => p.cards.length >= ctx.total },
  {
    id: 'first_legend',
    icon: '🌟',
    title: '전설을 만나다',
    desc: '★★★ 전설 카드를 처음 얻었어요',
    check: (p, ctx) => [...owned(p)].some((code) => ctx.byCode.get(code)?.rarity === 'legend')
  },
  { id: 'quiz_perfect', icon: '🎓', title: '척척박사', desc: '퀴즈를 하나도 안 틀렸어요', check: (_p, _c, ev) => ev?.gameType === 'quiz' && ev.won && ev.perfect },
  { id: 'shadow_perfect', icon: '🕵️', title: '그림자 탐정', desc: '그림자 맞히기를 하나도 안 틀렸어요', check: (_p, _c, ev) => ev?.gameType === 'shadow' && ev.won && ev.perfect },
  { id: 'puzzle_hard', icon: '🧩', title: '퍼즐 달인', desc: '그림 조각 맞추기 어려움에서 이겼어요', check: (_p, _c, ev) => ev?.gameType === 'puzzle' && ev.won && ev.difficulty === 'hard' },
  { id: 'memory_hard', icon: '🧠', title: '기억력 왕', desc: '짝 맞추기 어려움에서 이겼어요', check: (_p, _c, ev) => ev?.gameType === 'memory' && ev.won && ev.difficulty === 'hard' },
  { id: 'whack_hard', icon: '🔥', title: '도깨비불 사냥꾼', desc: '도깨비불 잡기 어려움에서 이겼어요', check: (_p, _c, ev) => ev?.gameType === 'whack' && ev.won && ev.difficulty === 'hard' },
  {
    id: 'all_games',
    icon: '🎪',
    title: '놀이 대장',
    desc: '다섯 가지 게임에서 모두 한 번씩 이겼어요',
    check: (p) => ['puzzle', 'memory', 'quiz', 'whack', 'shadow'].every((g) => wins(p, g) > 0)
  },
  { id: 'daily_3', icon: '📅', title: '부지런한 친구', desc: '3일 연속 출석했어요', check: (p) => (p.stats.dailyStreak || 0) >= 3 },
  { id: 'daily_7', icon: '🗓️', title: '개근상', desc: '7일 연속 출석했어요', check: (p) => (p.stats.dailyStreak || 0) >= 7 },
  { id: 'exchange', icon: '🪄', title: '부적 장인', desc: '부적 조각으로 카드를 처음 바꿨어요', check: (_p, _c, ev) => ev?.type === 'exchange' },
  { id: 'first_catch', icon: '🔦', title: '새내기 퇴치단원', desc: '지하철역에서 귀신을 처음 퇴치했어요', check: (p) => (p.board?.catches || 0) >= 1 },
  { id: 'catch_20', icon: '🎖️', title: '베테랑 퇴치단원', desc: '지하철역에서 귀신을 20번 퇴치했어요', check: (p) => (p.board?.catches || 0) >= 20 },
  { id: 'catch_legend', icon: '⚡', title: '전설 사냥꾼', desc: '★★★ 전설 귀신을 부적 카메라로 퇴치했어요', check: (_p, _c, ev) => ev?.type === 'catch' && ev.rarity === 'legend' },
  {
    id: 'lines_all',
    icon: '🚇',
    title: '서울 한 바퀴',
    desc: '1호선부터 9호선까지 모든 노선에서 귀신을 퇴치했어요',
    check: (p) => (p.board?.linesCaught || []).length >= 9
  }
];

// 분류마다 '○○ 무리 완성' 칭호가 하나씩 있습니다
const SET_ACHIEVEMENTS = Object.entries(CATEGORIES).map(([key, cat]) => ({
  id: `set_${key}`,
  icon: cat.emoji,
  title: `${cat.label} 박사`,
  desc: `${cat.label} 무리를 모두 모았어요`,
  check: (p, ctx) => {
    const have = owned(p);
    return ctx.creatures.filter((c) => c.category === key).every((c) => have.has(c.code));
  }
}));

export const ACHIEVEMENTS = [...BASE_ACHIEVEMENTS, ...SET_ACHIEVEMENTS];
export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

export function publicAchievement(a) {
  return { id: a.id, icon: a.icon, title: a.title, desc: a.desc };
}

/**
 * 새로 얻은 칭호를 player.achievements 에 넣고, 새로 얻은 것만 돌려줍니다.
 * event: { gameType, difficulty, won, perfect } 또는 { type: 'exchange' } 등
 */
export function unlockAchievements(player, creatures, event) {
  const ctx = { creatures, total: creatures.length, byCode: new Map(creatures.map((c) => [c.code, c])) };
  const have = new Set(player.achievements || []);
  const unlocked = ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.check(player, ctx, event));
  unlocked.forEach((a) => player.achievements.push(a.id));
  return unlocked.map(publicAchievement);
}
