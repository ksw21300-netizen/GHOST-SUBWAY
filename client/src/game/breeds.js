// 보드게임 말 견종 (그림은 components/Puppy.jsx)
export const BREEDS = {
  pomeranian: { name: '포메라니안', fur: '#f3a73c', light: '#ffe3ad', dark: '#c97a1c', ear: 'point', fluff: true },
  shiba: { name: '시바견', fur: '#e4863a', light: '#fff4e2', dark: '#b65f1d', ear: 'tri', curl: true },
  bichon: { name: '비숑', fur: '#fffaf1', light: '#ffffff', dark: '#e3d6c3', ear: 'drop', fluff: true, cloud: true },
  corgi: { name: '웰시코기', fur: '#ea9a44', light: '#fff6ea', dark: '#bd6c22', ear: 'big' },
};
const BY_PERSONA = { aggressive: 'shiba', careful: 'bichon', rush: 'corgi' };

/** 플레이어 → 견종. 나(사람)는 포메라니안, AI 는 성격에 따라 */
export function breedOf(p) {
  if (!p || p.id === 'me' || !p.ai) return 'pomeranian';
  return BY_PERSONA[typeof p.ai === 'string' ? p.ai : p.persona] || 'corgi';
}

