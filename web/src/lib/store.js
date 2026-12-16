// 게임 저장: 이 기기(localStorage)에 저장하고, 서버가 켜져 있으면 포획 기록을 서버에도 보내요.
import { useSyncExternalStore } from 'react';
import { newGame } from '../game/engine.js';

const KEY = 'ghost-subway-save-v1'; // 서비스 이름(Ghost Subway)에 맞춘 저장 공간. 저장 형식을 크게 바꾸면 -v2 처럼 숫자를 올려요.
const blank = () => ({ game: null, dex: {}, nickname: '', fear: 'medium', seen: {}, hunterToken: '', yut: null, ladder: null });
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

// 순위표 출입증: 처음 포획 기록을 보낼 때 서버에서 한 번 받아 이 기기에 저장해 둬요.
// 토큰이 있어야만 포획 기록이 올라가서, 남이 내 이름으로 기록을 꾸며 올릴 수 없어요.
let registering = null;
async function hunterToken() {
  if (state.hunterToken) return state.hunterToken;
  if (!registering) {
    registering = (async () => {
      const r = await fetch('/api/marble/hunters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: state.nickname || '익명 퇴마사' }) });
      if (!r.ok) return null;
      const { token } = await r.json();
      if (typeof token !== 'string' || !/^[a-f0-9]{48}$/.test(token)) return null;
      setState((s) => ({ ...s, hunterToken: token }));
      return token;
    })().finally(() => { registering = null; });
  }
  return registering;
}

export async function reportCatch(code, station) {
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const token = await hunterToken();
      if (!token) return; // 서버가 없거나 등록이 막혔으면 이 기기 기록만 남겨요
      const r = await fetch('/api/marble/catch', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-hunter-token': token }, body: JSON.stringify({ code, station }) });
      if (r.status !== 401) return;
      setState((s) => ({ ...s, hunterToken: '' })); // 서버 DB가 초기화됐으면 출입증을 새로 받아요
    }
  } catch { /* 서버 없이도 게임은 계속돼요 */ }
}
