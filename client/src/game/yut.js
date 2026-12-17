// 윷놀이 귀신판(큰 판 45자리): 말 4개, 지름길(모서리·방), 잡기, 업기, 원귀 자리, 놀이 자리
import GHOSTS from '../data/ghosts.json';
import { jo } from '../lib/josa.js';
import { pickStations, STATION_NAMES, FEMALE_GHOSTS } from './network.js';
import { gameInfo } from './minigames.js';

export const THROWS = { 1: '도', 2: '개', 3: '걸', 4: '윷', 5: '모' };
export const AGAIN = new Set([4, 5]);           // 윷·모는 한 번 더
export const PIECES = 4;

// 큰 윷판(45자리): 바깥 32자리(변마다 8칸) + 대각선 12자리(모서리~방 사이 3칸씩) + 가운데 방.
// 윷·모와 지름길 규칙은 전통 그대로예요: 모서리(뒷모·찌모)나 방에 '멈추면' 다음에 대각선으로 꺾어요.
export const SIDE = 8; export const OUTER = SIDE * 4; export const DIAG = 3;
export const BOARD_SIZE = OUTER + DIAG * 4 + 1; // 45
const CORNER_A = SIDE; const CORNER_B = SIDE * 2; const CORNER_C = SIDE * 3; // 뒷모(오른쪽 위) · 찌모(왼쪽 위) · 날밭(왼쪽 아래)

// 칸 좌표 (0~1). o0 = 출발이자 도착(참먹이, 오른쪽 아래)
export const NODES = {};
for (let i = 0; i < OUTER; i += 1) {
  let x; let y; const k = SIDE;
  if (i <= k) { x = 1; y = 1 - i / k; } else if (i <= 2 * k) { x = 1 - (i - k) / k; y = 0; } else if (i <= 3 * k) { x = 0; y = (i - 2 * k) / k; } else { x = (i - 3 * k) / k; y = 1; }
  NODES[`o${i}`] = { x, y, corner: i % k === 0 };
}
const D = DIAG + 1; // 모서리에서 방까지 걸음 수
NODES.C = { x: 0.5, y: 0.5, corner: true };
for (let j = 1; j <= DIAG; j += 1) {
  const t = j / (2 * D);
  NODES[`a${j}`] = { x: 1 - t, y: t };              // 뒷모 → 방
  NODES[`a${DIAG + j}`] = { x: 0.5 - t, y: 0.5 + t }; // 방 → 날밭
  NODES[`b${j}`] = { x: t, y: t };                  // 찌모 → 방
  NODES[`b${DIAG + j}`] = { x: 0.5 + t, y: 0.5 + t }; // 방 → 참먹이
}
const A = (j) => `a${j}`; const B = (j) => `b${j}`;
export const EDGES = [
  ...Array.from({ length: OUTER }, (_, i) => [`o${i}`, `o${(i + 1) % OUTER}`]),
  [`o${CORNER_A}`, A(1)], ...Array.from({ length: DIAG - 1 }, (_, j) => [A(j + 1), A(j + 2)]), [A(DIAG), 'C'],
  ['C', A(DIAG + 1)], ...Array.from({ length: DIAG - 1 }, (_, j) => [A(DIAG + j + 1), A(DIAG + j + 2)]), [A(2 * DIAG), `o${CORNER_C}`],
  [`o${CORNER_B}`, B(1)], ...Array.from({ length: DIAG - 1 }, (_, j) => [B(j + 1), B(j + 2)]), [B(DIAG), 'C'],
  ['C', B(DIAG + 1)], ...Array.from({ length: DIAG - 1 }, (_, j) => [B(DIAG + j + 1), B(DIAG + j + 2)]), [B(2 * DIAG), 'o0'],
];
// 대각선 위 다음 칸
const NEXT = {};
for (let j = 1; j < DIAG; j += 1) { NEXT[A(j)] = A(j + 1); NEXT[B(j)] = B(j + 1); NEXT[A(DIAG + j)] = A(DIAG + j + 1); NEXT[B(DIAG + j)] = B(DIAG + j + 1); }
NEXT[A(DIAG)] = 'C'; NEXT[B(DIAG)] = 'C'; NEXT[A(2 * DIAG)] = `o${CORNER_C}`; NEXT[B(2 * DIAG)] = 'HOME';

// 한 칸 앞: route는 대각선을 탄 방향(A: 오른쪽 위→왼쪽 아래, B: 왼쪽 위→출발)
function step(node, route, first) {
  if (node === null) return { node: 'o1', route: null };       // 판 밖 → 첫 칸
  if (first && node === `o${CORNER_A}`) return { node: A(1), route: 'A' };
  if (first && node === `o${CORNER_B}`) return { node: B(1), route: 'B' };
  if (first && node === 'C') return { node: B(DIAG + 1), route: 'B' };
  if (node === 'C') return { node: route === 'A' ? A(DIAG + 1) : B(DIAG + 1), route };
  if (NEXT[node]) return { node: NEXT[node], route };
  const i = Number(node.slice(1));
  if (i === OUTER - 1) return { node: 'HOME', route: null };
  return { node: `o${i + 1}`, route: i + 1 >= CORNER_C ? null : route };
}

/** 말을 n칸 옮긴 경로 (마지막이 도착 칸, 'HOME'이면 들어감) */
export function walk(node, route, n) {
  const path = []; let cur = node; let r = route;
  for (let k = 0; k < n; k += 1) {
    const s = step(cur, r, k === 0);
    path.push(s.node); cur = s.node; r = s.route;
    if (cur === 'HOME') break;
  }
  return { path, end: cur, route: r };
}

export function throwYut(rng = Math.random) {
  const sticks = Array.from({ length: 4 }, () => rng() < 0.5);   // true = 배(평평한 면)
  const flats = sticks.filter(Boolean).length;
  const v = flats === 0 ? 5 : flats;
  return { value: v, name: THROWS[v], sticks, again: AGAIN.has(v) };
}

export const PERSONAS = {
  aggressive: { name: '뽀뽀', title: '공격형 퇴마사', capture: 70, danger: 6, ghost: 10, shortcut: 10, finish: 40, stack: 6, color: '#ff4a1c' },
  careful: { name: '타니', title: '신중형 퇴마사', capture: 40, danger: 22, ghost: 12, shortcut: 14, finish: 50, stack: 12, color: '#00d68f' },
  rush: { name: '설이', title: '돌격형 퇴마사', capture: 30, danger: 2, ghost: 4, shortcut: 18, finish: 60, stack: 2, color: '#00e7ff' },
};

// 원귀 자리 18곳 (기본판 12곳보다 많아요). 가운데 '방'은 늘 전설, 그 밖에 전설 3·희귀 6·보통 8
export const HAUNT_NODES = ['o2', 'o5', 'o7', 'o10', 'o13', 'o15', 'o18', 'o21', 'o23', 'o26', 'o29', 'o31', 'a2', 'b2', 'a5', 'b5', 'b3', 'C'];
const HAUNT_MIX = { legend: 4, rare: 6 };

// 놀이 자리 8곳 (원귀가 없는 칸): 도깨비 노름판 3가지 + 놀이 마당의 전통 놀이 5가지. 이기면 윷을 한 번 더 던져요
export const MINI_NODES = { o3: 'rps', o6: 'ddakji', o11: 'holjjak', o14: 'gonggi', o19: 'jegi', o20: 'yabawi', o27: 'tuho', a4: 'paengi' };

export function newYut({ ai = 'aggressive', rng = Math.random } = {}) {
  // 서울 전 노선의 역에서 원귀를 골라 윷판 자리에 앉혀요
  // 윷놀이 귀신판은 여자 귀신만 (처녀귀신·구미호·아랑·물귀신 같은 원귀들)
  const picks = pickStations(HAUNT_NODES.length, rng, { ...HAUNT_MIX, only: FEMALE_GHOSTS });
  const legend = picks.find((p) => p.rarity === 'legend');
  const others = picks.filter((p) => p !== legend).sort(() => rng() - 0.5);
  const haunts = {}; const stations = {};
  HAUNT_NODES.forEach((n) => { const p = n === 'C' ? legend : others.pop(); haunts[n] = p.code; stations[n] = p.name; });
  const persona = PERSONAS[ai];
  return {
    players: [
      { id: 'me', name: '나', color: '#ff2e88', ai: null, pieces: Array.from({ length: PIECES }, () => ({ node: null, route: null })), ghosts: [] },
      { id: 'cpu', name: persona.name, title: persona.title, color: persona.color, ai, pieces: Array.from({ length: PIECES }, () => ({ node: null, route: null })), ghosts: [] },
    ],
    turn: 0, pending: [], canThrow: true, haunts, stations, winner: null, log: [], encounter: null, round: 1, size: BOARD_SIZE,
  };
}

const push = (g, text, extra = {}) => ({ ...g, log: [{ text, ...extra }, ...g.log].slice(0, 60) });
export const done = (p) => p.pieces.every((x) => x.node === 'HOME');

/** 윷 던지기: 결과를 쌓고, 윷·모면 한 번 더 */
export function doThrow(g, rng = Math.random, forced) {
  if (!g.canThrow || g.winner) return { game: g };
  const t = forced ? { value: forced, name: THROWS[forced], again: AGAIN.has(forced), sticks: [] } : throwYut(rng);
  const pl = g.players[g.turn];
  let ng = { ...g, pending: [...g.pending, t.value], canThrow: t.again };
  ng = push(ng, `${pl.name}: ${t.name}${t.again ? '! 한 번 더' : ''}`, { who: pl.id });
  return { game: ng, throw: t };
}

/** 이 결과(steps)로 옮길 수 있는 말 목록 */
export function options(g, steps) {
  const pl = g.players[g.turn];
  const out = []; const seen = new Set();
  pl.pieces.forEach((p, i) => {
    if (p.node === 'HOME') return;
    const key = p.node === null ? 'off' : p.node;
    if (seen.has(key)) return;                // 같은 칸(업힌 말)은 한 번만
    seen.add(key);
    const w = walk(p.node, p.route, steps);
    out.push({ piece: i, from: p.node, to: w.end, path: w.path, route: w.route });
  });
  return out;
}

/** 말 옮기기 */
export function move(g, pendingIdx, pieceIdx) {
  const steps = g.pending[pendingIdx];
  const me = g.players[g.turn];
  const p = me.pieces[pieceIdx];
  const w = walk(p.node, p.route, steps);
  const group = me.pieces.map((q, i) => (p.node !== null && q.node === p.node ? i : -1)).filter((i) => i >= 0);
  const movers = p.node === null ? [pieceIdx] : group;
  const players = g.players.map((pl) => ({ ...pl, pieces: pl.pieces.map((q) => ({ ...q })), ghosts: [...pl.ghosts] }));
  movers.forEach((i) => { players[g.turn].pieces[i] = { node: w.end, route: w.route }; });
  let ng = { ...g, players, pending: g.pending.filter((_, i) => i !== pendingIdx) };
  const name = me.name; const events = [];
  if (w.end === 'HOME') { ng = push(ng, `${name}의 말 ${movers.length}개가 들어왔어요!`, { who: me.id, good: true }); events.push('home'); }
  // 잡기
  if (w.end !== 'HOME') {
    const opp = 1 - g.turn;
    const hit = players[opp].pieces.map((q, i) => (q.node === w.end ? i : -1)).filter((i) => i >= 0);
    if (hit.length) {
      hit.forEach((i) => { players[opp].pieces[i] = { node: null, route: null }; });
      ng = { ...ng, canThrow: true };
      ng = push(ng, `${jo(name, '이/가')} ${players[opp].name}의 말 ${hit.length}개를 잡았어요! 한 번 더`, { who: me.id, capture: true });
      events.push('capture');
    }
    const stacked = players[g.turn].pieces.filter((q) => q.node === w.end).length;
    if (stacked > movers.length) { ng = push(ng, `${name}의 말이 업혔어요 (${stacked}개)`, { who: me.id }); events.push('stack'); }
    if (ng.haunts[w.end]) events.push('haunt');
    else if (MINI_NODES[w.end]) events.push('mini');
  }
  if (done(players[g.turn])) { ng = push({ ...ng, winner: me.id, canThrow: false, pending: [] }, `${name} 승리!`, { who: me.id, good: true }); events.push('win'); }
  return { game: ng, events, end: w.end, path: w.path };
}

/** 원귀 자리 처리: caught면 도감·점수에 */
export function resolveHaunt(g, node, caught) {
  const code = g.haunts[node]; if (!code) return g;
  const players = g.players.map((pl, i) => (i === g.turn && caught ? { ...pl, ghosts: [...pl.ghosts, code] } : pl));
  const haunts = { ...g.haunts }; if (caught) delete haunts[node];
  const gname = GHOSTS.find((x) => x.code === code)?.name;
  return push({ ...g, players, haunts, encounter: null }, caught ? `${jo(g.players[g.turn].name, '이/가')} ${jo(gname, '을/를')} 잡았어요` : `${jo(gname, '이/가')} 버티고 있어요`, { who: g.players[g.turn].id, ghost: code, good: caught });
}

/** 차례 넘기기: 던질 것도 옮길 것도 없을 때 */
export function endTurnIfDone(g) {
  if (g.winner || g.canThrow) return g;
  if (g.pending.length) {
    const any = g.pending.some((v) => options(g, v).length > 0);
    if (any) return g;
  }
  const turn = 1 - g.turn;
  return { ...g, turn, pending: [], canThrow: true, round: turn === 0 ? g.round + 1 : g.round };
}

// 도착까지 남은 칸: 판 모양에서 바로 세어요 (모서리·방에 멈춰 꺾는 경우는 빼고, 지나가는 길로)
const REMAIN = (() => {
  const m = {};
  for (const n of Object.keys(NODES)) { let cur = n; let r = n[0] === 'a' ? 'A' : n[0] === 'b' ? 'B' : null; let k = 0; while (cur !== 'HOME' && k < 99) { ({ node: cur, route: r } = step(cur, r, false)); k += 1; } m[n] = k; }
  return m;
})();
const dist = (node) => (node === null ? OUTER + 1 : node === 'HOME' ? 0 : (node === 'C' ? DIAG + 1 : REMAIN[node]));

/** 컴퓨터 퇴마사: 남은 결과 중 하나와 말 하나 고르기 */
export function aiChoose(g) {
  const pl = g.players[g.turn]; const P = PERSONAS[pl.ai] || PERSONAS.aggressive; const opp = g.players[1 - g.turn];
  let best = null;
  g.pending.forEach((v, pi) => {
    options(g, v).forEach((o) => {
      let s = (dist(o.from) - dist(o.to)) * 3;
      if (o.to === 'HOME') s += P.finish;
      if (o.to !== 'HOME' && opp.pieces.some((q) => q.node === o.to)) s += P.capture;
      if ([`o${CORNER_A}`, `o${CORNER_B}`, 'C'].includes(o.to)) s += P.shortcut;
      if (g.haunts[o.to]) s += P.ghost;
      if (o.to !== 'HOME' && pl.pieces.some((q, i) => i !== o.piece && q.node === o.to)) s += P.stack;
      // 위험: 상대 말이 1~5칸 뒤에 있으면
      const threat = opp.pieces.filter((q) => q.node !== 'HOME' && [1, 2, 3, 4, 5].some((n) => walk(q.node, q.route, n).end === o.to)).length;
      s -= threat * P.danger;
      if (o.from === null) s += 4;
      if (!best || s > best.s) best = { s, pi, piece: o.piece };
    });
  });
  return best;
}

export const aiCatchChance = { common: 0.7, rare: 0.5, legend: 0.3 };

// ── 이어하기 저장 검사: 저장본이 망가졌거나 예전 형식이면 버리고 새 판으로 ──
const CODES = new Set(GHOSTS.map((g) => g.code));
const isPiece = (q) => q && (q.node === null || q.node === 'HOME' || Object.hasOwn(NODES, q.node)) && (q.route === null || q.route === 'A' || q.route === 'B' || q.route === undefined);
/** 저장해 둔 윷놀이 판 { ai, g, haunt } 이 그대로 이어서 쓸 수 있는지 */
export function isValidYutSave(s) {
  if (!s || typeof s !== 'object' || !Object.hasOwn(PERSONAS, s.ai)) return false;
  const g = s.g;
  if (!g || !Array.isArray(g.players) || g.players.length !== 2 || g.winner) return false;
  if (g.size !== BOARD_SIZE) return false; // 예전 기본판(29자리) 저장은 큰 판에서 이어할 수 없어요
  if (!g.players.every((p) => p && Array.isArray(p.pieces) && p.pieces.length === PIECES && p.pieces.every(isPiece) && Array.isArray(p.ghosts) && p.ghosts.every((c) => CODES.has(c)))) return false;
  if (g.turn !== 0 && g.turn !== 1) return false;
  if (!Array.isArray(g.pending) || !g.pending.every((v) => Object.hasOwn(THROWS, v))) return false;
  if (typeof g.canThrow !== 'boolean' || !Array.isArray(g.log) || !g.haunts || typeof g.haunts !== 'object') return false;
  if (!Object.entries(g.haunts).every(([n, c]) => Object.hasOwn(NODES, n) && CODES.has(c))) return false;
  if (g.stations != null && (typeof g.stations !== 'object' || !Object.entries(g.stations).every(([n, st]) => Object.hasOwn(NODES, n) && STATION_NAMES.has(st)))) return false;
  if (s.haunt != null && !(Object.hasOwn(NODES, s.haunt.node) && g.haunts[s.haunt.node] === s.haunt.code)) return false;
  return true;
}

/** 미니게임 결과: 이기면 윷을 한 번 더 던져요 */
export function resolveMini(g, node, win) {
  const key = MINI_NODES[node]; if (!key) return g;
  const name = gameInfo(key).name;
  const who = g.players[g.turn].name;
  if (!win) return push(g, `${jo(who, '이/가')} 도깨비와의 ${name}에서 졌어요`, { who: g.players[g.turn].id, good: false });
  return push({ ...g, canThrow: true }, `${jo(who, '이/가')} 도깨비와의 ${name}에서 이겼어요! 윷 한 번 더`, { who: g.players[g.turn].id, good: true });
}
