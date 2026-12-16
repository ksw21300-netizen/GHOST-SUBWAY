// 오늘의 운세: 원귀를 잡으면 그 원귀가 남기고 가는 운세 카드 한 장.
// 서버·AI 없이 이 기기에서 만들어요. 같은 날 같은 원귀는 늘 같은 운세, 날이 바뀌면 새 운세가 나와요.
// 좋은 운만 있는 게 아니에요: 분야마다 '좋은 날'과 '조심할 날'이 섞여 나오고, 모든 카드에 원귀의 경고가 있어요.
// (겁주는 말·투자 권유·위험한 조언은 넣지 않아요. 조심할 날도 '이것만 조심하면 된다'는 말투예요)
import { GHOST_BY_CODE } from '../game/board.js';
import METRO from '../data/metro.json';
import { jo } from './josa.js';
import CARDS from '../data/fortunes.json';
import POOLS from '../data/fortunePools.json';

/** 한국 시간 기준 오늘 (YYYY-MM-DD) */
export const kstDay = (now = Date.now()) => new Date(now + 9 * 3600_000).toISOString().slice(0, 10);

const hash = (s) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 2166136261);
// 씨앗(seed) 하나로 같은 순서의 무작위 수를 만들어요
function rng(seed) {
  let x = seed || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];

// 원귀마다 한 장씩, 175장 모두 다른 운세 카드 (tools/fortunes/build_fortunes.py 로 만들어요)
const CARD = Object.fromEntries(CARDS.map((c) => [c.code, c]));
export const CARD_COUNT = CARDS.length;

// 행운의 색과 방향은 오방색을 따라 짝지어요 (청-동, 적-남, 황-중앙, 백-서, 흑-북) + 사이 색
export const COLORS = [
  ['청색', '#1f6fd1', '동쪽'], ['하늘색', '#38bdf8', '동쪽'], ['연두', '#8fd14f', '동남쪽'], ['단청 빨강', '#d1240a', '남쪽'], ['분홍', '#ff5fa2', '남쪽'],
  ['금빛 노랑', '#ffcc00', '중앙'], ['황토색', '#c98a3a', '남서쪽'], ['흰색', '#f4f1ea', '서쪽'], ['은색', '#c7cdd6', '북서쪽'], ['보랏빛', '#8a4dff', '북쪽'], ['쪽빛 남색', '#2a3f9e', '북쪽'],
];
// 피할 방향: 행운의 방향의 맞은편
const OPPOSITE = { 동쪽: '서쪽', 서쪽: '동쪽', 남쪽: '북쪽', 북쪽: '남쪽', 동남쪽: '북서쪽', 북서쪽: '동남쪽', 남서쪽: '동북쪽', 동북쪽: '남서쪽', 중앙: '먼 길' };
const HOURS = ['아침 8시 무렵', '오전 10시 무렵', '점심 무렵', '오후 3시 무렵', '해 질 녘', '저녁 7시 무렵', '밤 9시 무렵'];
const ITEMS = ['손수건', '열쇠고리', '교통카드', '노트', '머리끈', '이어폰', '우산', '볼펜', '거울', '보조 배터리', '립밤', '책갈피'];
const STATIONS = Object.entries(METRO.stations).map(([n, s]) => [s.label || n, s.lines]);
const LINE_NAME = Object.fromEntries(METRO.lines.map((l) => [l.id, l.short]));
const ALL_CODES = CARDS.map((c) => c.code);

// 하루 종합 등급: 네 분야 별점의 평균으로 정해요
export const GRADES = [
  [4.5, '대길(大吉)', '아주 크게 좋은 날', 'great'],
  [3.8, '길(吉)', '좋은 일이 많은 날', 'good'],
  [3.2, '중길(中吉)', '무난하게 좋은 날', 'good'],
  [2.6, '평(平)', '좋고 나쁨이 섞인 날', 'mixed'],
  [2.0, '소흉(小凶)', '조심할 일이 있는 날', 'warn'],
  [0, '흉(凶)', '몸을 낮추고 조심할 날', 'bad'],
];
// 조심할 날이 나올 확률: 전설은 운이 세고, 어둠·역병·저승·원혼 무리는 조금 더 자주 조심할 날이 나와요
const BAD_BASE = { legend: 0.22, rare: 0.34, common: 0.42 };
const DARK = new Set(['dark', 'plague', 'underworld', 'ghost']);
const AREAS = [['money', '재물운'], ['love', '인연운'], ['health', '건강운'], ['work', '일·공부운']];

function blessing(g, tone) {
  if (tone === 'bad' || tone === 'warn') return `${jo(g.name, '이/가')} 결계 속에서 조용히 경고를 남겼어요. 오늘은 한 걸음 천천히 가세요.`;
  if (g.rarity === 'legend') return `전설의 ${jo(g.name, '을/를')} 잡은 날이에요! 전설의 기운이 곁을 지켜 줘요.`;
  if (g.rarity === 'rare') return `${jo(g.name, '이/가')} 품고 있던 귀한 복을 당신에게 건네고 갔어요.`;
  return `결계 속 ${jo(g.name, '이/가')} 고맙다는 표시로 작은 복을 놓고 갔어요.`;
}

/** 원귀 코드와 날짜로 오늘의 운세 한 장을 만들어요. 카드 문장은 원귀마다 정해져 있고, 좋은 날·조심할 날과 행운 정보는 날마다 바뀌어요 */
export function makeFortune(code, day = kstDay()) {
  const g = GHOST_BY_CODE[code]; const c = CARD[code]; if (!g || !c) return null;
  const r = rng(hash(`${day}:${code}`));
  const pBad = Math.min(0.55, (BAD_BASE[g.rarity] ?? 0.35) + (DARK.has(g.category) ? 0.08 : 0));
  const goodStars = () => (r() < 0.55 ? 5 : 4) - (r() < 0.15 ? 1 : 0);
  const badStars = () => (r() < 0.5 ? 2 : 1);

  let areas = AREAS.map(([key, label]) => {
    const bad = r() < pBad;
    return { key, label, state: bad ? 'bad' : 'good', stars: bad ? badStars() : goodStars(), text: c[key][bad ? 'bad' : 'good'] };
  });
  // 네 분야가 모두 나쁜 날은 없어요: 하나는 좋게
  if (areas.every((a) => a.state === 'bad')) {
    const k = Math.floor(r() * 4);
    areas = areas.map((a, i) => (i === k ? { ...a, state: 'good', stars: 4, text: c[a.key].good } : a));
  }
  const avg = areas.reduce((s, a) => s + a.stars, 0) / areas.length;
  const [, grade, gradeText, tone] = GRADES.find(([min]) => avg >= min);
  const overallStars = Math.max(1, Math.min(5, Math.round(avg)));
  const overallBad = tone === 'warn' || tone === 'bad';

  const [colorName, colorHex, direction] = pick(r, COLORS);
  const avoidColor = COLORS.find((x) => x[2] === OPPOSITE[direction]) || COLORS[(COLORS.findIndex((x) => x[0] === colorName) + 5) % COLORS.length];
  const [station, lines] = pick(r, STATIONS);
  const avoid = [...POOLS.avoid].sort(() => r() - 0.5).slice(0, 2);
  const times = ['morning', 'afternoon', 'night'].map((k) => {
    const bad = r() < pBad;
    return { key: k, label: { morning: '아침', afternoon: '낮', night: '밤' }[k], state: bad ? 'bad' : 'good', text: pick(r, POOLS.times[k][bad ? 'bad' : 'good']) };
  });
  const others = ALL_CODES.filter((x) => x !== code);
  const friend = pick(r, others); const foe = pick(r, others.filter((x) => x !== friend));

  return {
    code, day, name: g.name, rarity: g.rarity, grade, gradeText, tone, card: c.card, bok: c.bok, bokText: c.bokText,
    blessing: blessing(g, tone),
    rows: [
      { key: 'overall', label: '총운', state: overallBad ? 'bad' : 'good', stars: overallStars, text: overallBad ? `${c.message} 다만 오늘은 기운이 약해요. 아래 경고를 꼭 지켜 주세요.` : c.message },
      ...areas,
    ],
    caution: c.caution,
    times,
    avoid: { color: avoidColor[0], colorHex: avoidColor[1], direction: OPPOSITE[direction], actions: avoid },
    match: { friend: { code: friend, name: GHOST_BY_CODE[friend]?.name }, foe: { code: foe, name: GHOST_BY_CODE[foe]?.name } },
    lucky: {
      color: colorName, colorHex, direction,
      number: 1 + Math.floor(r() * 99),
      time: pick(r, HOURS),
      item: pick(r, ITEMS),
      food: pick(r, POOLS.foods),
      station: `${station}역`, stationLines: lines.map((l) => LINE_NAME[l] || l),
    },
    advice: c.advice,
  };
}

/** 날짜 보기 좋게: 12월 16일 */
export const dayLabel = (day) => { const [, m, d] = day.split('-').map(Number); return `${m}월 ${d}일`; };
