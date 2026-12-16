// 오늘의 운세: 원귀를 잡으면 그 원귀가 남기고 가는 좋은 운세 한 장.
// 서버·AI 없이 이 기기에서 만들어요. 같은 날 같은 원귀는 늘 같은 운세, 날이 바뀌면 새 운세가 나와요.
// 문장은 모두 좋은 내용만 담아요 (나쁜 운·경고·투자 권유는 넣지 않아요).
import { GHOST_BY_CODE } from '../game/board.js';
import METRO from '../data/metro.json';
import { jo } from './josa.js';
import CARDS from '../data/fortunes.json';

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
  ['금빛 노랑', '#ffcc00', '중앙'], ['황토색', '#c98a3a', '남서쪽'], ['흰색', '#f4f1ea', '서쪽'], ['은색', '#c7cdd6', '서북쪽'], ['보랏빛', '#8a4dff', '북쪽'], ['쪽빛 남색', '#2a3f9e', '북쪽'],
];
const TIMES = ['아침 8시 무렵', '오전 10시 무렵', '점심 무렵', '오후 3시 무렵', '해 질 녘', '저녁 7시 무렵', '밤 9시 무렵'];
const ITEMS = ['손수건', '열쇠고리', '교통카드', '노트', '머리끈', '이어폰', '우산', '볼펜', '거울'];
const GRADE = { legend: ['대길(大吉)', '아주 크게 좋은 날'], rare: ['중길(中吉)', '두루 좋은 날'], common: ['길(吉)', '기분 좋은 날'] };
const STATIONS = Object.entries(METRO.stations).map(([n, s]) => [s.label || n, s.lines]);
const LINE_NAME = Object.fromEntries(METRO.lines.map((l) => [l.id, l.short]));

function blessing(g) {
  if (g.rarity === 'legend') return `전설의 ${jo(g.name, '을/를')} 잡은 날이에요! 전설의 기운이 하루 종일 곁을 지켜 줘요.`;
  if (g.rarity === 'rare') return `${jo(g.name, '이/가')} 품고 있던 귀한 복을 당신에게 건네고 갔어요.`;
  return `결계 속 ${jo(g.name, '이/가')} 고맙다는 표시로 작은 복을 놓고 갔어요.`;
}

/** 원귀 코드와 날짜로 오늘의 운세 한 장을 만들어요. 카드 내용은 원귀마다 정해져 있고, 별점·행운 정보는 날마다 바뀌어요 */
export function makeFortune(code, day = kstDay()) {
  const g = GHOST_BY_CODE[code]; const c = CARD[code]; if (!g || !c) return null;
  const r = rng(hash(`${day}:${code}`));
  const base = g.rarity === 'legend' ? 5 : 4; // 전설은 모두 만점, 그 밖에도 최소 별 셋
  const star = () => Math.max(3, Math.min(5, base - (r() < 0.45 ? 1 : 0) + (r() < 0.25 ? 1 : 0)));
  const [colorName, colorHex, direction] = pick(r, COLORS);
  const [station, lines] = pick(r, STATIONS);
  const [grade, gradeText] = GRADE[g.rarity] || GRADE.common;
  return {
    code, day, name: g.name, rarity: g.rarity, grade, gradeText, card: c.card, bok: c.bok, bokText: c.bokText,
    blessing: blessing(g),
    rows: [
      { key: 'overall', label: '총운', stars: g.rarity === 'legend' ? 5 : Math.max(4, star()), text: c.message },
      { key: 'money', label: '재물운', stars: star(), text: c.money },
      { key: 'love', label: '인연운', stars: star(), text: c.love },
      { key: 'health', label: '건강운', stars: star(), text: c.health },
      { key: 'work', label: '일·공부운', stars: star(), text: c.work },
    ],
    lucky: {
      color: colorName, colorHex, direction,
      number: 1 + Math.floor(r() * 99),
      time: pick(r, TIMES),
      item: pick(r, ITEMS),
      station: `${station}역`, stationLines: lines.map((l) => LINE_NAME[l] || l),
    },
    advice: c.advice,
  };
}

/** 날짜 보기 좋게: 12월 16일 */
export const dayLabel = (day) => { const [, m, d] = day.split('-').map(Number); return `${m}월 ${d}일`; };
