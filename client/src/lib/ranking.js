// 공개 순위판. 기록은 '순위판에 올리기'를 눌렀을 때만 올라가요.
// 어디에 올리는지 (먼저 되는 곳):
//   1) 서버(/api/ranking): 배포한 사이트. 퇴마사 출입증(토큰)이나 회원 계정으로 본인을 확인해요.
//   2) 함께 보는 미리보기(Claude 아티팩트의 공유 저장소): 서버 없이 미리보기를 연 사람끼리 순위를 나눠요.
//   3) 이 기기: 둘 다 안 되면 이 브라우저에만 남겨요.
import { api, apiUrl, getToken } from '../api/client.js';
import { getState, hunterToken, setState } from './store.js';
import { tierOf, tierPoints, MAX_TIER } from '../game/tiers.js';

export const GAMES = { marble: '노선별 귀신 마블', yut: '윷놀이 귀신판', ladder: '이무기 사다리' };
export const WIN_BONUS = 100;
export const FINAL_BONUS = 50;
const MAX_SCORE = 20000;

/**
 * 한 판의 순위판 점수.
 * - 마블: 그 판에서 모은 퇴마 점수(원귀 단계·콤보·종점 보스 보너스 포함)
 * - 윷놀이·사다리: 잡은 원귀의 단계 점수 합
 * 이기면 +100, 최종 보스 한 마리마다 +50
 */
export function runScore({ game, points, caught = [], win }) {
  const list = Array.isArray(caught) ? caught : Object.entries(caught).flatMap(([c, n]) => Array(n).fill(c));
  const base = game === 'marble' ? Math.max(0, Math.round(points || 0)) : tierPoints(list);
  const finals = list.filter((c) => tierOf(c) === MAX_TIER).length;
  return { score: Math.min(MAX_SCORE, base + (win ? WIN_BONUS : 0) + finals * FINAL_BONUS), caught: list.length, finals, win: !!win };
}

// ── 1) 서버 ──
async function serverList(game) {
  const r = await fetch(apiUrl(`/api/ranking?game=${game}`), { signal: AbortSignal.timeout(6000) });
  if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error('no server');
  const d = await r.json(); if (!Array.isArray(d.rows)) throw new Error('no server');
  return d.rows;
}
async function serverSubmit(rec) {
  if (getToken()) return api('POST', '/api/ranking', rec);
  const token = await hunterToken(); if (!token) throw new Error('no server');
  const r = await fetch(apiUrl('/api/ranking'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-hunter-token': token }, body: JSON.stringify(rec), signal: AbortSignal.timeout(8000) });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Object.assign(new Error(d?.message || 'no server'), { status: d ? r.status : 0 }); // JSON 이 아니면 서버가 없는 거예요
  return d;
}

// ── 2) 미리보기 공유 저장소 (사람마다 문서 하나: ranking/{내 id}) ──
let shared = null;
function sharedDb() {
  if (!shared) {
    shared = (async () => {
      const use = typeof window !== 'undefined' && window.claude && window.claude.use;
      if (!use) return null;
      const timeout = new Promise((ok) => setTimeout(() => ok(null), 8000));
      const [db, user] = await Promise.race([Promise.all([window.claude.use('db'), window.claude.use('user')]), timeout.then(() => [null, null])]);
      if (!db || !user) return null;
      const id = await user.id().catch(() => null);
      return id ? { db, id } : null;
    })().catch(() => null);
  }
  return shared;
}
const clean = (s) => String(s || '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20) || '익명 퇴마사';
async function sharedList(game) {
  const s = await sharedDb(); if (!s) throw new Error('no shared');
  const snap = await s.db.collection('ranking').get();
  return snap.docs.map((d) => ({ id: d.id, mine: d.id === s.id, ...(d.data()?.best?.[game] || {}), name: clean(d.data()?.name) }))
    .filter((r) => Number.isFinite(r.score) && r.score > 0 && r.score <= MAX_SCORE)
    .sort((a, b) => b.score - a.score || String(a.at).localeCompare(String(b.at))).slice(0, 50)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}
async function sharedSubmit(rec) {
  const s = await sharedDb(); if (!s) throw new Error('no shared');
  const ref = s.db.doc(`ranking/${s.id}`);
  const cur = await ref.get(); const data = cur.exists ? { ...cur.data() } : {};
  const best = { ...(data.best || {}) }; const old = best[rec.game];
  const improved = !old || rec.score > old.score;
  if (improved) best[rec.game] = { score: rec.score, line: rec.line, caught: rec.caught, finals: rec.finals, win: rec.win, at: new Date().toISOString() };
  await ref.set({ name: clean(rec.name), best });
  const rows = await sharedList(rec.game);
  return { improved, best: best[rec.game].score, rank: rows.find((r) => r.mine)?.rank || rows.length };
}

// ── 3) 이 기기 ──
function localList(game) {
  return (getState().localRanks?.[game] || []).slice().sort((a, b) => b.score - a.score).slice(0, 50).map((r, i) => ({ ...r, rank: i + 1, mine: true }));
}
function localSubmit(rec) {
  let out;
  setState((s) => {
    const all = { ...(s.localRanks || {}) }; const list = [...(all[rec.game] || [])];
    list.push({ id: `l${Date.now()}`, name: clean(rec.name), score: rec.score, line: rec.line, caught: rec.caught, finals: rec.finals, win: rec.win, at: new Date().toISOString() });
    list.sort((a, b) => b.score - a.score); all[rec.game] = list.slice(0, 20);
    const rank = all[rec.game].findIndex((r) => r.score === rec.score) + 1;
    out = { improved: rank === 1, best: all[rec.game][0].score, rank: rank || all[rec.game].length };
    return { ...s, localRanks: all };
  });
  return out;
}

/** 순위 목록: { source: 'server'|'shared'|'local', rows } */
export async function loadRanking(game) {
  try { return { source: 'server', rows: await serverList(game) }; } catch { /* 서버 없음 */ }
  try { return { source: 'shared', rows: await sharedList(game) }; } catch { /* 공유 저장소 없음 */ }
  return { source: 'local', rows: localList(game) };
}

/** 기록 올리기: { source, improved, best, rank } */
export async function submitRanking({ game, line = 'all', score, caught, finals, win, name }) {
  const rec = { game, line, score, caught, finals, win, name: clean(name || getState().nickname) };
  if (name) setState((s) => ({ ...s, nickname: clean(name) }));
  try { return { source: 'server', ...(await serverSubmit(rec)) }; } catch (e) { if (e.status && e.status !== 404) throw e; }
  try { return { source: 'shared', ...(await sharedSubmit(rec)) }; } catch { /* 공유 저장소 없음 */ }
  return { source: 'local', ...localSubmit(rec) };
}

export const SOURCE_NOTE = {
  server: '모든 퇴마사가 함께 보는 공개 순위판이에요.',
  shared: '이 미리보기를 연 사람끼리 함께 보는 순위판이에요.',
  local: '서버에 연결되지 않아 이 기기에만 기록했어요. 사이트를 배포하면 모두가 함께 보는 순위판이 돼요.',
};

// ── 도전: 순위판에서 고른 기록을 이번 판의 목표로 ──
export function setChallenge(c) { setState((s) => ({ ...s, challenge: c ? { name: clean(c.name), score: c.score, game: c.game, line: c.line || 'all' } : null })); }
export const challengeFor = (game) => { const c = getState().challenge; return c && c.game === game ? c : null; };
