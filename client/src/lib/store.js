// 게임 저장: 이 기기(localStorage)에 저장하고, 서버가 켜져 있으면 포획 기록을 서버에도 보내요.
// 로그인했으면 포획 기록은 계정으로 올라가고, 도감은 잠시 뒤 계정 도감과 합쳐져요.
import { useSyncExternalStore } from 'react';
import { newGame } from '../game/engine.js';
import { PERSONAS } from '../game/yut.js';
import { setBonusOf } from './sets.js';
import { api, apiUrl, getToken } from '../api/client.js';

const KEY = 'ghost-subway-save-v1'; // 서비스 이름(Ghost Subway)에 맞춘 저장 공간. 저장 형식을 크게 바꾸면 -v2 처럼 숫자를 올려요.
const blank = () => ({ game: null, dex: {}, nickname: '', fear: 'medium', seen: {}, hunterToken: '', yut: null, ladder: null, syncedAt: '' });
// 예전에 저장한 윷놀이·사다리 판의 AI 이름을 지금 이름(뽀뽀·타니·설이)으로 맞춰요
const renamePlayers = (g) => (g?.players ? { ...g, players: g.players.map((p) => (p.ai && PERSONAS[p.ai] ? { ...p, name: PERSONAS[p.ai].name } : p)) } : g);
// 저장본은 { v, at, ai, g: { players } } 모양이라 g 안의 선수 이름을 고쳐요 (예전 이름 두억·서하·무영 → 설이·타니·뽀뽀)
const renameAi = (save) => (save?.g ? { ...save, g: renamePlayers(save.g) } : renamePlayers(save));
let state = (() => {
  try { const s = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; return { ...s, yut: renameAi(s.yut), ladder: renameAi(s.ladder) }; } catch { return blank(); }
})();
const subs = new Set();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 공간 없음 */ } }
export function getState() { return state; }
export function setState(fn) { state = typeof fn === 'function' ? fn(state) : { ...state, ...fn }; save(); subs.forEach((f) => f()); }
export function useStore(sel = (s) => s) { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state)); }

// 새 판: 도감 세트를 하나라도 다 모았으면 부적 +3으로 시작해요
export function startGame(opts = {}) { setState((s) => ({ ...s, game: newGame({ ...opts, setBonus: setBonusOf(s.dex) }) })); }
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
export async function hunterToken() {
  if (state.hunterToken) return state.hunterToken;
  if (!registering) {
    registering = (async () => {
      const r = await fetch(apiUrl('/api/marble/hunters'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: state.nickname || '익명 퇴마사' }) });
      if (!r.ok) return null;
      const { token } = await r.json();
      if (typeof token !== 'string' || !/^[a-f0-9]{48}$/.test(token)) return null;
      setState((s) => ({ ...s, hunterToken: token }));
      return token;
    })().finally(() => { registering = null; });
  }
  return registering;
}

// 회원 도감 저장: 여러 마리를 연달아 잡아도 몇 초 모아서 한 번에 보내요
let syncTimer = null;
function scheduleDexSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const merged = await api('PUT', '/api/progress', { dex: state.dex });
      setState((s) => ({ ...s, dex: { ...s.dex, ...merged.dex }, syncedAt: merged.updatedAt || new Date().toISOString() }));
    } catch { /* 서버가 없으면 다음 기회에 */ }
  }, 3000);
}

export async function reportCatch(code, station) {
  try {
    if (getToken()) { // 회원: 계정으로 기록
      scheduleDexSync();
      await api('POST', '/api/marble/catch', { code, station });
      return;
    }
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const token = await hunterToken();
      if (!token) return; // 서버가 없거나 등록이 막혔으면 이 기기 기록만 남겨요
      const r = await fetch(apiUrl('/api/marble/catch'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-hunter-token': token }, body: JSON.stringify({ code, station }) });
      if (r.status !== 401) return;
      setState((s) => ({ ...s, hunterToken: '' })); // 서버 DB가 초기화됐으면 출입증을 새로 받아요
    }
  } catch { /* 서버 없이도 게임은 계속돼요 */ }
}

// 오늘 받은 운세: 원귀를 잡을 때마다 한 장씩 (날이 바뀌면 새로 모아요)
export function addFortune(code, day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)) {
  setState((s) => {
    const cur = s.fortunes?.day === day ? s.fortunes.list : [];
    return { ...s, fortunes: { day, list: cur.includes(code) ? cur : [...cur, code].slice(-30) } };
  });
}

// 오늘의 임무 진행 (귀신 마블): 일을 반영하고 새로 끝난 임무를 돌려줘요
export function recordMissions(events, apply) {
  let completed = [];
  setState((s) => {
    let progress = s.missions;
    for (const e of events) { const r = apply(progress, e); progress = r.progress; completed = completed.concat(r.completed); }
    return { ...s, missions: progress };
  });
  return completed;
}

// 노선 정복 배지: 그 노선 판에서 AI 퇴마사를 이긴 기록
export function addBadge(line, { me } = {}) {
  setState((s) => {
    const b = s.badges?.[line] || { wins: 0, best: 0 };
    return { ...s, badges: { ...(s.badges || {}), [line]: { wins: b.wins + 1, best: Math.max(b.best, me || 0), day: new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10) } } };
  });
}

// ─── 퇴마 엽전과 퇴마 도구 ───
// 놀이 마당에서 미션을 이기면 엽전을 받고, 엽전으로 퇴마 상점에서 도구를 사요. 도구는 원귀를 잡을 때 써요.
const kstToday = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
/** 미션 성공 보상: 놀이마다 하루 cap 번까지. 받은 엽전 수를 돌려줘요 (0 = 오늘은 다 받음) */
export function rewardFolk(game, coins, cap = 5) {
  let got = 0;
  setState((s) => {
    const day = kstToday(); const f = s.folk?.day === day ? s.folk : { day, wins: {} };
    const n = f.wins[game] || 0;
    got = n < cap ? coins : 0;
    return { ...s, coins: (s.coins || 0) + got, folk: { day, wins: { ...f.wins, [game]: n + 1 } } };
  });
  return got;
}
export const folkWinsToday = (s, game) => (s.folk?.day === kstToday() ? s.folk.wins[game] || 0 : 0);
/** 도구 사기: 엽전이 모자라면 Error */
export function buyTool(key, cost) {
  const s = getState();
  if ((s.coins || 0) < cost) throw new Error('엽전이 모자라요. 놀이 마당에서 미션을 해 보세요.');
  setState((st) => ({ ...st, coins: (st.coins || 0) - cost, tools: { ...(st.tools || {}), [key]: ((st.tools || {})[key] || 0) + 1 } }));
}
/** 포획에 쓸 도구를 하나씩 덜어요. 실제로 쓴 도구 목록을 돌려줘요 */
export function spendTools(keys) {
  const used = [];
  setState((s) => {
    const t = { ...(s.tools || {}) };
    for (const k of keys) if ((t[k] || 0) > 0) { t[k] -= 1; used.push(k); }
    return { ...s, tools: t };
  });
  return used;
}

// ─── 도깨비 오락실 (슬롯머신) ───
/** 오락실 한 판의 결과를 지갑·누적 잭팟·도구에 반영해요. 하루 한 번은 무료 회전 */
export function applyArcade(r, { free = false } = {}) {
  setState((s) => {
    const tools = { ...(s.tools || {}) };
    for (const k of r.prize.tools) tools[k] = (tools[k] || 0) + 1;
    const a = s.arcade || {};
    return { ...s, coins: r.coins, tools, arcade: { ...a, pool: r.pool, spins: (a.spins || 0) + 1, jackpots: (a.jackpots || 0) + (r.prize.grade ? 1 : 0), best: Math.max(a.best || 0, r.prize.coins), freeDay: free ? kstToday() : a.freeDay } };
  });
}
export const freeSpinReady = (s) => (s.arcade?.freeDay || '') !== kstToday();

/** 놀이 마당 도전 엽전 내기. 모자라면 Error */
export function payFolk(cost) {
  if ((getState().coins || 0) < cost) throw new Error(`엽전이 ${cost}개 있어야 도전할 수 있어요.`);
  setState((s) => ({ ...s, coins: (s.coins || 0) - cost }));
}
/** 처음 온 퇴마사에게 한 번만 주는 엽전. 준 수를 돌려줘요 */
export function grantStarter(coins) {
  let got = 0;
  setState((s) => { if (s.starterCoins) return s; got = coins; return { ...s, starterCoins: true, coins: (s.coins || 0) + coins }; });
  return got;
}
/** 도깨비 용돈: 엽전이 below 보다 적을 때 하루 한 번 */
export const allowanceReady = (s, below) => (s.coins || 0) < below && s.allowanceDay !== kstToday();
export function claimAllowance(coins, below) {
  let got = 0;
  setState((s) => { if (!allowanceReady(s, below)) return s; got = coins; return { ...s, coins: (s.coins || 0) + coins, allowanceDay: kstToday() }; });
  return got;
}

// ─── 지옥의 문 · 대마왕 ───
/** "지옥의 문이 열렸다" 알림을 봤다고 적어 둬요 (한 번만 떠요) */
export function markHellNotice() { setState((s) => (s.hell?.notice ? s : { ...s, hell: { ...(s.hell || {}), notice: true } })); }
/** 지옥의 문 안으로 처음 들어간 기록 */
export function enterHell() { setState((s) => ({ ...s, hell: { ...(s.hell || {}), notice: true, entered: (s.hell?.entered || 0) + 1 } })); }
/** 대마왕을 쓰러뜨렸어요: 처음이면 큰 상, 다시 잡으면 작은 상. 받은 상을 돌려줘요 */
export function defeatDemon(rewards) {
  let got = null;
  setState((s) => {
    const h = s.hell || {}; const first = !(h.wins > 0);
    got = { ...(first ? rewards.first : rewards.again), first };
    const tools = { ...(s.tools || {}) };
    for (const [k, n] of Object.entries(got.tools || {})) tools[k] = (tools[k] || 0) + n;
    return { ...s, coins: (s.coins || 0) + got.coins, tools, hell: { ...h, notice: true, wins: (h.wins || 0) + 1, firstWin: h.firstWin || kstToday() } };
  });
  return got;
}
/** 보스 결투 등급 보상처럼 엽전을 그냥 더해요 */
export function addCoins(n) { if (n > 0) setState((s) => ({ ...s, coins: (s.coins || 0) + n })); }
