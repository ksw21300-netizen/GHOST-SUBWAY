// 보드게임 말 견종 (그림은 components/Puppy.jsx)
// 나 = 포메라니안, AI 퇴마사 = 뽀뽀(황금색 포메라니안)·타니(블랙탄 포메라니안)·설이(말티즈)
export const BREEDS = {
  pomeranian: { name: '포메라니안', fur: '#f3a73c', light: '#ffe3ad', dark: '#c97a1c', ear: 'point', fluff: true, pom: true },
  pomGold: { name: '황금색 포메라니안', fur: '#f2c443', light: '#fff3c6', dark: '#c9951c', ear: 'point', fluff: true, pom: true, shine: true },
  pomBlackTan: { name: '블랙탄 포메라니안', fur: '#2e2522', light: '#d98b3c', dark: '#140f0d', ear: 'point', fluff: true, pom: true, tan: true, edge: '#8a7062' },
  maltese: { name: '말티즈', fur: '#fffaf2', light: '#ffffff', dark: '#e3d5c0', ear: 'long', fluff: true, cloud: true, bow: true },
};
const BY_PERSONA = { aggressive: 'pomGold', careful: 'pomBlackTan', rush: 'maltese' };

/** 플레이어 → 견종. 나(사람)는 포메라니안, AI 는 성격(뽀뽀·타니·설이)에 따라 */
export function breedOf(p) {
  if (p && p.friend != null) return ['pomGold', 'pomBlackTan', 'maltese'][p.friend % 3]; // 친구와 대결: 친구 말
  if (!p || p.id === 'me' || !p.ai) return 'pomeranian';
  return BY_PERSONA[typeof p.ai === 'string' ? p.ai : p.persona] || 'maltese';
}
