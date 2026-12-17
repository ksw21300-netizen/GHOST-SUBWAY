// 지옥의 문과 대마왕: 최종 보스 10마리를 모두 잡으면 새 방 '지옥의 문'이 열리고,
// 그 안 불구덩이에서 마지막 적 대마왕(11단계)과 싸워요.
// 대마왕은 원귀 175종 도감과 따로 두어서 역 배치·운세 카드·도감 수에는 영향이 없어요.
import { FINAL_BOSSES, TIERS } from './tiers.js';

export const DEMON_CODE = 'dmk';

/** 대마왕 (원귀 자료와 같은 모양이라 AR 포획 화면에서 그대로 써요) */
export const DEMON = {
  code: DEMON_CODE,
  no: 176,
  name: '대마왕',
  catalogName: '대마왕',
  rarity: 'legend',
  tier: 11,
  category: 'underworld',
  subtitle: '지옥 불구덩이의 주인',
  what: '최종 보스 열을 거느리는 지옥의 왕이에요. 열 보스가 모두 쓰러지면 직접 지옥의 문을 열고 나와요.',
  looks: '수십 개의 굽은 뿔과 흰 수염, 녹슨 쇠비늘 갑옷, 무엇이든 베어 버리는 갈고리 손톱이 달린 네 개의 긴 팔.',
  does: '눈에 보이지 않을 만큼 빠르게 움직이고, 괴성을 지르며 바위 기둥도 단번에 베고 모든 것을 부숴요.',
  story: '고스트 서브웨이가 지어낸 마지막 적이에요. 서울 지하철 끝자락 깊은 곳, 용암이 끓는 불구덩이에서 퇴마사를 기다려요.',
  tip: '결계 7겹이 필요하고 아주 빠르게 흔들려요. 악마의 부적으로 얼려 두고, 신칼·금줄로 결계를 미리 쳐 두세요.',
  source: '고스트 서브웨이 창작',
};

/** 11단계 대마왕 규칙 (10단계 최종 보스보다 모두 어려워요) */
export const DEMON_TIER = TIERS[11];

/** 처음 쓰러뜨리면 받는 상: 엽전 1,000개와 신칼 3·악마의 부적 1. 다시 잡으면 엽전 200개 */
export const DEMON_REWARD = { first: { coins: 1000, tools: { sinkal: 3, devil: 1 } }, again: { coins: 200, tools: {} } };

/** 잡은 최종 보스 수 */
export const hellProgress = (dex) => FINAL_BOSSES.filter((c) => (dex || {})[c] > 0).length;
/** 최종 보스 10마리를 모두 잡았으면 지옥의 문이 열려요 */
export const hellOpen = (dex) => hellProgress(dex) >= FINAL_BOSSES.length;

/** 대마왕 포획 판 (AR 포획 화면이 받는 모양) */
export function makeDemonEncounter() {
  return { code: DEMON_CODE, tile: -1, rarity: 'legend', tier: DEMON_TIER.n, hits: DEMON_TIER.hits, preset: 0, throws: DEMON_TIER.throws, demon: true, boss: false };
}
