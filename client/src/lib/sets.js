// 도감 세트: 같은 무리의 원귀를 모두 모으면 칭호를 받고, 다음 귀신 마블을 부적 +3으로 시작해요
import GHOSTS from '../data/ghosts.json';

export const SET_INFO = {
  tiger: ['호랑이', '산군의 벗'], fox: ['여우', '여우 사냥꾼'], dragon: ['용', '용왕의 손님'], bird: ['새', '하늘 길잡이'],
  snake: ['뱀·구렁이', '구렁이 길들이는 이'], dokkaebi: ['도깨비', '도깨비 친구'], sea: ['바다', '용궁 문지기'],
  plague: ['역병', '마마 쫓는 이'], dark: ['어둠', '등불 든 이'], modern: ['현대 괴담', '도시 전설 사냥꾼'],
  ghost: ['원혼', '한을 풀어 주는 이'], underworld: ['저승', '저승 차사의 동료'], legend: ['전설', '이야기꾼'], beast: ['짐승', '산짐승 조련사'],
};
export const SET_BONUS = 3;
const BY = {};
for (const g of GHOSTS) (BY[g.category] ||= []).push(g.code);

/** 세트마다 { key, name, title, total, have, done } (적은 세트부터) */
export function setProgress(dex = {}) {
  return Object.entries(BY).map(([key, codes]) => {
    const have = codes.filter((c) => dex[c]).length;
    return { key, name: SET_INFO[key]?.[0] || key, title: SET_INFO[key]?.[1] || key, total: codes.length, have, done: have === codes.length };
  }).sort((a, b) => a.total - b.total);
}
/** 다 모은 세트가 하나라도 있으면 다음 판 부적 +3 */
export const setBonusOf = (dex) => (setProgress(dex).some((x) => x.done) ? SET_BONUS : 0);
