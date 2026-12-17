// 원귀 10단계: 단계가 높을수록 결계를 많이 쳐야 하고, 귀신이 더 빨리 흔들리며, 부적이 맞기 어려워요.
// 1~3단계는 보통, 4~6단계는 희귀, 7~9단계는 전설 등급이에요. 10단계는 최종 보스 10마리뿐이에요.
import GHOSTS from '../data/ghosts.json';

// hits: 쳐야 하는 결계, throws: 던질 수 있는 부적, reward: 잡으면 돌려받는 부적, points: 퇴마 점수
// radius: 부적이 맞는 범위(1 = 기본), sway: 귀신이 흔들리는 크기, speed: 흔들리는 빠르기
export const TIERS = [
  null,
  { n: 1, name: '잡귀', hits: 1, throws: 3, reward: 1, points: 5, radius: 1.2, sway: 0.6, speed: 0.8 },
  { n: 2, name: '떠돌이귀', hits: 1, throws: 3, reward: 1, points: 10, radius: 1.1, sway: 0.8, speed: 0.9 },
  { n: 3, name: '원혼', hits: 1, throws: 3, reward: 1, points: 15, radius: 1, sway: 1, speed: 1 },
  { n: 4, name: '악귀', hits: 2, throws: 4, reward: 2, points: 20, radius: 1, sway: 1, speed: 1 },
  { n: 5, name: '요괴', hits: 2, throws: 4, reward: 2, points: 25, radius: 0.95, sway: 1.15, speed: 1.1 },
  { n: 6, name: '대요괴', hits: 2, throws: 5, reward: 2, points: 35, radius: 0.9, sway: 1.3, speed: 1.2 },
  { n: 7, name: '흉신', hits: 3, throws: 5, reward: 3, points: 45, radius: 0.9, sway: 1.4, speed: 1.3 },
  { n: 8, name: '재앙신', hits: 3, throws: 6, reward: 3, points: 55, radius: 0.85, sway: 1.55, speed: 1.4 },
  { n: 9, name: '마왕', hits: 4, throws: 7, reward: 3, points: 70, radius: 0.8, sway: 1.7, speed: 1.5 },
  { n: 10, name: '최종 보스', hits: 5, throws: 9, reward: 5, points: 150, radius: 0.72, sway: 2, speed: 1.75 },
  // 11단계는 대마왕 하나뿐: 최종 보스 10마리를 모두 잡아야 열리는 지옥의 문 안에 있어요 (game/hell.js)
  { n: 11, name: '대마왕', hits: 7, throws: 12, reward: 10, points: 1000, radius: 0.62, sway: 2.4, speed: 2.1 },
];
export const MAX_TIER = 10;

const BY_CODE = Object.fromEntries(GHOSTS.map((g) => [g.code, g]));
/** 원귀의 단계 (예전 자료처럼 tier 가 없으면 등급에서 짐작해요) */
export const tierOf = (g) => {
  const x = typeof g === 'string' ? BY_CODE[g] : g;
  return x?.tier || { common: 2, rare: 5, legend: 8 }[x?.rarity] || 1;
};
export const tierRule = (g) => TIERS[tierOf(g)];
/** "7단계 흉신" */
export const tierLabel = (g) => { const t = tierRule(g); return `${t.n}단계 ${t.name}`; };

// 최종 보스 10마리: 종점 보스 칸에만 나와요 (떠돌이·보름달 원귀로는 나오지 않아요)
export const FINAL_BOSSES = GHOSTS.filter((g) => tierOf(g) === MAX_TIER).map((g) => g.code);
export const isFinalBoss = (code) => FINAL_BOSSES.includes(code);

/** 잡은 원귀 목록(코드 배열 또는 {코드: 횟수})의 퇴마 점수 합 */
export function tierPoints(caught) {
  const list = Array.isArray(caught) ? caught.map((c) => [c, 1]) : Object.entries(caught || {});
  return list.reduce((a, [c, n]) => a + (BY_CODE[c] ? TIERS[tierOf(c)].points * n : 0), 0);
}
