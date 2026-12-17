// 미니게임 세 가지: 가위바위보 · 홀짝 · 야바위. 역 칸(마블)과 윷판 자리에서 열려요.
// 상대는 노름판을 차린 도깨비예요. 규칙은 순수 함수로 두고, 화면은 components/MiniGame.jsx 가 그려요.

import { FOLK } from './folk.js';
export const MINIS = {
  rps: { name: '가위바위보', short: '가위바위보', icon: '✊', desc: '도깨비와 가위바위보 한 판. 비기면 다시!' },
  holjjak: { name: '홀짝', short: '홀짝', icon: '⚪', desc: '도깨비 주먹 속 바둑돌이 홀일까 짝일까?' },
  yabawi: { name: '야바위', short: '야바위', icon: '🥣', desc: '섞이는 놋그릇 셋 가운데 여의주가 든 그릇을 찾아요' },
};
export const MINI_KEYS = Object.keys(MINIS);
/** 미니게임이든 놀이 마당 놀이든 이름·설명 (마블 놀이 역과 윷판 놀이 자리에서 써요) */
export const gameInfo = (key) => MINIS[key] || FOLK[key] || { name: key, desc: '' };

// 마블 보상: 이기면 [부적, 퇴마 점수], 지면 부적을 잃어요 (야바위는 맞히기 어려워서 상이 커요)
export const MINI_PRIZE = {
  rps: { win: { talismans: 2, points: 20 }, lose: { talismans: -1 } },
  holjjak: { win: { talismans: 2, points: 15 }, lose: { talismans: -1 } },
  yabawi: { win: { talismans: 3, points: 30 }, lose: { talismans: -1 } },
  // 놀이 역(전통 놀이 7가지): 어려운 공기놀이·제기차기는 상이 커요
  ddakji: { win: { talismans: 2, points: 20 }, lose: { talismans: -1 } },
  gonggi: { win: { talismans: 3, points: 35 }, lose: { talismans: -1 } },
  jegi: { win: { talismans: 3, points: 30 }, lose: { talismans: -1 } },
  mukjjippa: { win: { talismans: 2, points: 20 }, lose: { talismans: -1 } },
  tuho: { win: { talismans: 2, points: 25 }, lose: { talismans: -1 } },
  biseok: { win: { talismans: 2, points: 25 }, lose: { talismans: -1 } },
  paengi: { win: { talismans: 2, points: 25 }, lose: { talismans: -1 } },
};
export const prizeText = (key, win) => {
  const p = MINI_PRIZE[key][win ? 'win' : 'lose'];
  return win ? `부적 +${p.talismans} · 퇴마 점수 +${p.points}` : `부적 ${p.talismans}`;
};

// ── 가위바위보 ──
export const RPS = ['rock', 'scissors', 'paper'];
export const RPS_NAME = { rock: '바위', scissors: '가위', paper: '보' };
const BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
/** 'win' | 'lose' | 'draw' (내 쪽에서 본 결과) */
export function rpsResult(me, them) {
  if (!BEATS[me] || !BEATS[them]) throw new Error('가위·바위·보 가운데 하나여야 해요');
  if (me === them) return 'draw';
  return BEATS[me] === them ? 'win' : 'lose';
}
export const rpsPick = (rng = Math.random) => RPS[Math.floor(rng() * 3)];

// ── 홀짝: 도깨비가 바둑돌을 1~9개 쥐어요 ──
export const holjjakRoll = (rng = Math.random) => 1 + Math.floor(rng() * 9);
export const isOdd = (n) => n % 2 === 1;
/** guess: 'odd'(홀) | 'even'(짝) */
export const holjjakWin = (guess, n) => (guess === 'odd') === isOdd(n);

// ── 야바위: 그릇 세 개. 바꿔치기(swap)를 여러 번 한 뒤 여의주가 든 자리를 맞혀요 ──
/** 섞는 순서 [[i, j], …]. 같은 자리끼리는 바꾸지 않아요 */
export function yabawiShuffle(n = 7, rng = Math.random) {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    const i = Math.floor(rng() * 3); let j = Math.floor(rng() * 2); if (j >= i) j += 1;
    out.push([i, j]);
  }
  return out;
}
/** 처음 자리에서 섞은 뒤 여의주가 있는 자리 */
export function yabawiFinal(start, swaps) {
  let at = start;
  for (const [i, j] of swaps) { if (at === i) at = j; else if (at === j) at = i; }
  return at;
}
/** 그릇마다 지금 놓인 자리 (그릇 id → 자리). 화면에서 그릇을 미끄러뜨릴 때 써요 */
export function yabawiSlots(swaps, upto = swaps.length) {
  const slot = [0, 1, 2];
  for (const [i, j] of swaps.slice(0, upto)) {
    const a = slot.indexOf(i); const b = slot.indexOf(j);
    slot[a] = j; slot[b] = i;
  }
  return slot;
}

// AI가 미니게임 칸에 섰을 때: 이길 확률 (가위바위보·홀짝 반반, 야바위 셋 중 하나)
export const AI_MINI_WIN = { rps: 0.5, holjjak: 0.5, yabawi: 1 / 3, ddakji: 0.45, gonggi: 0.35, jegi: 0.35, mukjjippa: 0.5, tuho: 0.4, biseok: 0.4, paengi: 0.45 };
