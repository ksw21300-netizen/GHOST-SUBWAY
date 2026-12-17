// 이무기 사다리: 100칸, 승천 사다리는 오르고 이무기에게 물리면 미끄러짐
import GHOSTS from '../data/ghosts.json';
import { PERSONAS } from './yut.js';
import { jo } from '../lib/josa.js';
import { pickStations, STATION_NAMES } from './network.js';
import { rollReels } from './engine.js';
import { gameInfo } from './minigames.js';

export const SIZE = 100;
export const LADDERS = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 };
export const SERPENTS = { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41 };
// 원귀 칸 14곳 (예전 9곳보다 많아요). 서울 전 노선의 역에서 골라요: 전설 3·희귀 5·보통 6
export const GHOST_SQ = [7, 9, 17, 23, 29, 36, 47, 52, 58, 68, 71, 79, 84, 95];
export const BONUS = 3;          // 원귀를 잡으면 앞으로 3칸
// 승천 구슬 칸: 밟으면 구슬을 얻고, 다음에 이무기에게 물려도 한 번은 미끄러지지 않아요
export const ORB_SQ = [11, 38, 60, 86];
// 놀이 칸 7곳: 놀이 마당의 전통 놀이 한 판. 이기면 3칸 앞으로, 지면 2칸 뒤로
export const FOLK_SQ = { 15: 'ddakji', 21: 'gonggi', 34: 'jegi', 48: 'mukjjippa', 56: 'tuho', 73: 'biseok', 88: 'paengi' };
export const MINI_WIN_STEPS = 3; export const MINI_LOSE_STEPS = 2;
// 행운 슬롯 칸 4곳: 슬롯머신을 돌려 칸을 오르내리거나 구슬·한 번 더를 받아요
export const SLOT_SQ = [19, 44, 65, 83];
// 슬롯 상품표 [셋일 때, 둘일 때]: steps 는 움직일 칸, orb 는 승천 구슬, again 은 주사위 한 번 더
export const LADDER_SLOT_PRIZES = {
  pouch: [{ steps: 6, text: '복주머니 대박! 6칸 앞으로' }, { steps: 3, text: '복주머니! 3칸 앞으로' }],
  dokkaebi: [{ orb: true, steps: 3, text: '도깨비 대박! 승천 구슬을 얻고 3칸 앞으로' }, { orb: true, text: '도깨비가 승천 구슬을 줬어요' }],
  talisman: [{ steps: 2, again: true, text: '부적 대박! 2칸 앞으로, 주사위 한 번 더' }, { again: true, text: '부적! 주사위 한 번 더' }],
  ticket: [{ steps: 4, text: '승차권 대박! 4칸 앞으로' }, { steps: 1, text: '승차권! 1칸 앞으로' }],
  reaper: [{ steps: -6, text: '저승사자 셋! 6칸 뒤로 끌려가요' }, { steps: -3, text: '저승사자 둘! 3칸 뒤로 끌려가요' }],
};
// 친구와 대결 (한 휴대폰을 번갈아): 친구 말 색
export const FRIEND_COLORS = ['#ffcc00', '#00e7ff', '#00d68f'];

// 칸 번호 → 격자 위치 (1은 왼쪽 아래, 지그재그)
export function cell(n) {
  const r = Math.floor((n - 1) / 10); const c0 = (n - 1) % 10;
  const c = r % 2 === 0 ? c0 : 9 - c0;
  return { row: 9 - r, col: c };
}

export function newLadder({ ais = ['careful'], rng = Math.random } = {}) {
  const picks = pickStations(GHOST_SQ.length, rng, { legend: 3, rare: 5 });
  // 위로 갈수록 센 원귀 (전설은 높은 칸에)
  const order = { common: 0, rare: 1, legend: 2 };
  picks.sort((a, b) => order[a.rarity] - order[b.rarity] || rng() - 0.5);
  const ghosts = {}; const stations = {};
  GHOST_SQ.forEach((sq, i) => { ghosts[sq] = picks[i].code; stations[sq] = picks[i].name; });
  // ais 칸이 'friend' 면 사람 친구 (한 휴대폰을 번갈아 써요), 그 밖에는 AI 퇴마사
  let f = 0;
  const players = [{ id: 'me', name: '나', color: '#ff2e88', ai: null, pos: 0, ghosts: [], orb: false },
    ...ais.map((a, i) => (a === 'friend'
      ? { id: `p${i + 2}`, name: `친구 ${f + 1}`, title: '퇴치단원', color: FRIEND_COLORS[f % 3], ai: null, friend: f++, pos: 0, ghosts: [], orb: false }
      : { id: `cpu${i}`, name: PERSONAS[a].name, title: PERSONAS[a].title, color: PERSONAS[a].color, ai: a, pos: 0, ghosts: [], orb: false }))];
  return { players, turn: 0, ghosts, stations, winner: null, log: [], lastRoll: null, round: 1 };
}
const push = (g, text, extra = {}) => ({ ...g, log: [{ text, ...extra }, ...g.log].slice(0, 80) });

/** 주사위 하나 굴려 이동. 넘치면 남은 만큼 되돌아와요. */
export function roll(g, rng = Math.random, forced) {
  if (g.winner) return { game: g };
  const d = forced || 1 + Math.floor(rng() * 6);
  const pl = g.players[g.turn];
  let to = pl.pos + d; const path = [];
  for (let k = 1; k <= d; k += 1) { const n = pl.pos + k; path.push(n <= SIZE ? n : SIZE - (n - SIZE)); }
  if (to > SIZE) to = SIZE - (to - SIZE);
  const ng = push({ ...g, lastRoll: d }, `${pl.name}: ${d}`, { who: pl.id });
  const ev = { roll: d, path, from: pl.pos, landed: to, to };
  return { game: land(ng, ev, true), ev };
}

/** 칸에 내려서 생기는 일: 사다리·이무기·구슬·원귀, (chain 이면) 놀이 칸·슬롯 칸, 100칸 승천 */
function land(g, ev, chain) {
  const pl = g.players[g.turn]; const to = ev.to;
  let ng = g; let orb = !!pl.orb;
  if (LADDERS[to]) { ev.ladder = [to, LADDERS[to]]; ev.to = LADDERS[to]; ng = push(ng, `${jo(pl.name, '이/가')} 승천 사다리를 타고 ${to} → ${ev.to}`, { who: pl.id, good: true }); }
  else if (SERPENTS[to] && orb) { orb = false; ev.blocked = true; ng = push(ng, `${pl.name}의 승천 구슬이 빛나며 이무기를 막았어요! ${to}칸 그대로`, { who: pl.id, good: true }); }
  else if (SERPENTS[to]) { ev.serpent = [to, SERPENTS[to]]; ev.to = SERPENTS[to]; ng = push(ng, `${jo(pl.name, '이/가')} 이무기에게 물려 ${to} → ${ev.to}`, { who: pl.id, good: false }); }
  if (ORB_SQ.includes(ev.to) && !orb) { orb = true; ev.orb = true; ng = push(ng, `${jo(pl.name, '이/가')} 승천 구슬을 얻었어요. 다음 이무기 한 번은 막아 줘요`, { who: pl.id, good: true }); }
  if (ng.ghosts[ev.to]) ev.ghost = ng.ghosts[ev.to];
  else if (chain && FOLK_SQ[ev.to]) { ev.mini = FOLK_SQ[ev.to]; ng = push(ng, `${ev.to}칸 놀이 마당: 도깨비가 ${gameInfo(ev.mini).name} 한 판을 청해요`, { who: pl.id }); }
  else if (chain && SLOT_SQ.includes(ev.to)) { ev.slot = true; ng = push(ng, `${ev.to}칸 행운 슬롯!`, { who: pl.id }); }
  const players = ng.players.map((p, i) => (i === g.turn ? { ...p, pos: ev.to, orb } : p));
  ng = { ...ng, players };
  if (ev.to === SIZE) { ng = push({ ...ng, winner: pl.id }, `${jo(pl.name, '이/가')} 100칸에 올라 승천했어요!`, { who: pl.id, good: true }); ev.win = true; }
  return ng;
}

/** 지금 차례의 말을 n칸 옮겨요 (음수면 뒤로). 놀이·슬롯 칸은 이어서 열리지 않아요 */
export function shift(g, n) {
  const pl = g.players[g.turn];
  if (!n || g.winner) return { game: g, ev: { path: [], from: pl.pos, to: pl.pos } };
  const path = []; let pos = pl.pos; const dir = n > 0 ? 1 : -1;
  for (let k = 0; k < Math.abs(n); k += 1) {
    const nxt = pos + dir;
    if (nxt > SIZE || nxt < 1) break;
    pos = nxt; path.push(pos);
  }
  const ev = { path, from: pl.pos, to: pos };
  return { game: land(g, ev, false), ev };
}

/** 놀이 칸 결과: 이기면 3칸 앞으로, 지면 2칸 뒤로 (skip 이면 그대로) */
export function resolveMini(g, win, skip = false) {
  const pl = g.players[g.turn]; const key = FOLK_SQ[pl.pos]; const name = key ? gameInfo(key).name : '놀이';
  if (skip) return { game: push(g, `${jo(pl.name, '이/가')} 놀이를 그냥 지나쳤어요`, { who: pl.id }), ev: null };
  const ng = push(g, win ? `${jo(pl.name, '이/가')} 도깨비와의 ${name}에서 이겼어요! ${MINI_WIN_STEPS}칸 앞으로` : `${jo(pl.name, '이/가')} ${name}에서 졌어요… ${MINI_LOSE_STEPS}칸 뒤로`, { who: pl.id, good: !!win });
  return shift(ng, win ? MINI_WIN_STEPS : -MINI_LOSE_STEPS);
}

/** 행운 슬롯: { game, ev, reels, prize, again } */
export function spinSlot(g, rng = Math.random) {
  const pl = g.players[g.turn];
  const reels = rollReels(rng);
  const count = (k) => reels.filter((x) => x === k).length;
  const best = count('reaper') >= 2 ? 'reaper' : ['pouch', 'dokkaebi', 'talisman', 'ticket'].find((k) => count(k) === 3) || ['pouch', 'dokkaebi', 'talisman', 'ticket'].find((k) => count(k) === 2);
  if (!best) {
    const prize = { kind: 'miss', text: '꽝! 다음 슬롯을 노려 보세요.' };
    return { game: push(g, `${pl.name}의 행운 슬롯: 꽝`, { who: pl.id, slot: reels }), ev: null, reels, prize, again: false };
  }
  const jackpot = count(best) === 3;
  const p = LADDER_SLOT_PRIZES[best][jackpot ? 0 : 1];
  const prize = { kind: best, jackpot, ...p };
  let ng = push(g, `${pl.name}의 행운 슬롯: ${p.text}`, { who: pl.id, good: best !== 'reaper', slot: reels });
  if (p.orb) ng = { ...ng, players: ng.players.map((q, i) => (i === g.turn ? { ...q, orb: true } : q)) };
  const r = shift(ng, p.steps || 0);
  return { game: r.game, ev: r.ev, reels, prize, again: !!p.again && !r.game.winner };
}

/** 원귀 칸: 잡으면 3칸 더 가고 원귀는 사라져요 */
export function resolveGhost(g, caught) {
  const pl = g.players[g.turn]; const code = g.ghosts[pl.pos];
  if (!code) return { game: g };
  const gname = GHOSTS.find((x) => x.code === code)?.name;
  if (!caught) return { game: push(g, `${jo(pl.name, '이/가')} ${jo(gname, '을/를')} 놓쳤어요`, { who: pl.id, ghost: code }) };
  const ghosts = { ...g.ghosts }; delete ghosts[pl.pos];
  let to = Math.min(SIZE, pl.pos + BONUS);
  let ng = push({ ...g, ghosts }, `${jo(pl.name, '이/가')} ${gname} 포획! ${BONUS}칸 앞으로`, { who: pl.id, ghost: code, good: true });
  const ev = { from: pl.pos, to };
  let orb = !!pl.orb;
  if (LADDERS[to]) { ev.ladder = [to, LADDERS[to]]; to = LADDERS[to]; ng = push(ng, `이어서 승천 사다리! → ${to}`, { who: pl.id, good: true }); }
  else if (SERPENTS[to] && orb) { orb = false; ev.blocked = true; ng = push(ng, `승천 구슬이 이무기를 막았어요! ${to}칸 그대로`, { who: pl.id, good: true }); }
  else if (SERPENTS[to]) { ev.serpent = [to, SERPENTS[to]]; to = SERPENTS[to]; ng = push(ng, `하필 이무기 자리… → ${to}`, { who: pl.id, good: false }); }
  if (ORB_SQ.includes(to) && !orb) { orb = true; ev.orb = true; ng = push(ng, `승천 구슬을 얻었어요`, { who: pl.id, good: true }); }
  ev.to = to;
  const players = ng.players.map((p, i) => (i === g.turn ? { ...p, pos: to, orb, ghosts: [...p.ghosts, code] } : p));
  ng = { ...ng, players };
  if (to === SIZE) ng = push({ ...ng, winner: pl.id }, `${pl.name} 승천!`, { who: pl.id, good: true });
  return { game: ng, ev };
}

export function nextTurn(g) {
  if (g.winner) return g;
  const turn = (g.turn + 1) % g.players.length;
  return { ...g, turn, round: turn === 0 ? g.round + 1 : g.round };
}

// ── 이어하기 저장 검사: 저장본이 망가졌거나 예전 형식이면 버리고 새 판으로 ──
const CODES = new Set(GHOSTS.map((g) => g.code));
const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
/** 저장해 둔 사다리 판 { cfg, g, haunt } 이 그대로 이어서 쓸 수 있는지 */
export function isValidLadderSave(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.cfg) || !s.cfg.every((a) => a === 'friend' || Object.hasOwn(PERSONAS, a))) return false;
  const g = s.g;
  if (!g || !Array.isArray(g.players) || g.players.length !== s.cfg.length + 1 || g.winner) return false;
  if (!g.players.every((p) => p && isInt(p.pos, 0, SIZE - 1) && Array.isArray(p.ghosts) && p.ghosts.every((c) => CODES.has(c)))) return false;
  if (!isInt(g.turn, 0, g.players.length - 1) || !isInt(g.round, 1, 100000) || !Array.isArray(g.log)) return false;
  if (!g.ghosts || typeof g.ghosts !== 'object' || !Object.entries(g.ghosts).every(([sq, c]) => GHOST_SQ.includes(Number(sq)) && CODES.has(c))) return false;
  if (g.stations != null && (typeof g.stations !== 'object' || !Object.entries(g.stations).every(([sq, st]) => GHOST_SQ.includes(Number(sq)) && STATION_NAMES.has(st)))) return false;
  if (!g.players.every((p) => p.orb == null || typeof p.orb === 'boolean')) return false;
  if (s.haunt != null && !(!g.players[g.turn].ai && g.ghosts[g.players[g.turn].pos] === s.haunt.code)) return false;
  return true;
}
