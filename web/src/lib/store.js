// 게임 저장: 이 기기(localStorage)에 저장하고, 서버가 켜져 있으면 포획 기록을 서버에도 보내요.
import { useSyncExternalStore } from 'react';
import { newGame } from '../game/engine.js';

const KEY = 'ghost-treasure-save-v2'; // 도감 코드가 g001~g175로 바뀌어 새 저장 공간을 씀
const blank = () => ({ game: null, dex: {}, nickname: '', fear: 'medium', seen: {} });
let state = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); } })();
const subs = new Set();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 공간 없음 */ } }
export function getState() { return state; }
export function setState(fn) { state = typeof fn === 'function' ? fn(state) : { ...state, ...fn }; save(); subs.forEach((f) => f()); }
export function useStore(sel = (s) => s) { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state)); }

export function startGame(opts) { setState((s) => ({ ...s, game: newGame(opts) })); }
export function setGame(game) {
  setState((s) => {
    const dex = { ...s.dex };
    if (game && s.game) for (const [code, n] of Object.entries(game.caught)) if ((s.game.caught[code] || 0) < n) dex[code] = (dex[code] || 0) + (n - (s.game.caught[code] || 0));
    return { ...s, game, dex };
  });
}
export function markSeen(code) { setState((s) => ({ ...s, seen: { ...s.seen, [code]: true } })); }

export async function reportCatch(code, station) {
  const name = state.nickname || '익명 퇴마사';
  try {
    await fetch('/api/marble/catch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, code, station }) });
  } catch { /* 서버 없이도 게임은 계속돼요 */ }
}
