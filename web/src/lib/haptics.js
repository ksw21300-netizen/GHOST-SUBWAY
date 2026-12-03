// 진동: 안드로이드 크롬 등에서 동작. 아이폰 사파리는 진동 API가 없어서 화면 흔들림으로 대신해요.
export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
const PATTERN = {
  appear: [260, 90, 260, 90, 520],   // 귀신 출몰: 두근, 두근, 쿵
  near: [60, 60, 60],
  hit: [40, 30, 90],
  miss: [25],
  caught: [80, 50, 80, 50, 300],
  bad: [200, 80, 200],
  dice: [15, 30, 15, 30, 15],
};
export function buzz(kind) {
  const p = PATTERN[kind] || [30];
  try { if (canVibrate) navigator.vibrate(p); } catch { /* 무시 */ }
  if (!canVibrate || kind === 'appear' || kind === 'caught') {
    document.documentElement.classList.remove('quake');
    void document.documentElement.offsetWidth;
    document.documentElement.classList.add('quake');
    setTimeout(() => document.documentElement.classList.remove('quake'), 700);
  }
}
