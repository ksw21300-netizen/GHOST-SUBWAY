// 서울 전 노선 순환판 60칸: 17개 노선이 모두 지나는 역 43개 + 특수 칸 10개 (모서리 4 + 변 6) + 놀이 역 7칸
// 놀이 역: 놀이 마당의 전통 놀이 7가지(딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기)가 한 칸씩
// 역과 그 역에 사는 원귀는 역 안내도(data/metro.json)와 같아요. 전설 9·희귀 13·보통 17 원귀가 살아서 예전 2호선판보다 어려워요.
import GHOSTS from '../data/ghosts.json';
import METRO from '../data/metro.json';
import { FINAL_BOSSES, MAX_TIER, tierOf } from './tiers.js';
import { MINIS, MINI_KEYS } from './minigames.js';
import { FOLK } from './folk.js';

export const LINE_COLORS = Object.fromEntries(METRO.lines.map((l) => [l.id, l.color]));
export const LINE_SHORT = Object.fromEntries(METRO.lines.map((l) => [l.id, l.short]));
export const LINE_NAME = Object.fromEntries(METRO.lines.map((l) => [l.id, l.name]));

export const GHOST_BY_CODE = Object.fromEntries(GHOSTS.map((g) => [g.code, g]));

// 시계 방향 순서. 서울역에서 출발해 도심 → 동북 → 동남 → 강남 → 서남 → 서북을 돌아와요
const ROUTE = `서울역 시청 종로3가 동대문역사문화공원 신당 왕십리 청량리 회기 신설동 성신여대입구 북한산우이 창동 노원 태릉입구 상봉
군자 건대입구 천호 잠실 석촌 종합운동장 수서 가락시장 선릉 강남 양재 고속터미널 사당 신림 노량진 여의도 신도림 대림 가산디지털단지
김포공항 마곡나루 디지털미디어시티 연신내 홍대입구 합정 공덕 삼각지 이태원`.split(/\s+/);

// 역 이름, 노선, 상주 귀신 코드 또는 omen|rest, 왜 이 역인지
const STATIONS = ROUTE.map((name) => {
  const s = METRO.stations[name];
  if (!s) throw new Error('역 안내도에 없는 역 ' + name);
  const who = s.kind === 'ghost' ? s.ghost : s.kind === 'event' ? 'omen' : 'rest';
  const g = GHOST_BY_CODE[s.ghost];
  return [name, s.lines, who, s.why || (g ? `${name}역에 깃든 원귀. ${g.subtitle || g.what?.split('.')[0] || ''}`.trim() : '')];
});

export const SPECIALS = {
  express: { name: '급행열차', short: '급행', desc: '다음 원귀 역까지 한 번에 달려가요' },
  slot: { name: '행운 슬롯', short: '슬롯머신', desc: '슬롯머신을 돌려 부적·승차권·도우미·보물 점수를 받아요' },
  blank: { name: '꽝', short: '빈 선로', desc: '원귀가 모자라 비어 있는 칸. 아무 일도 없어요' },
  start: { name: '서브웨이 본부', short: '출발', desc: '지나갈 때마다 승차권 +2', corner: true },
  hell: { name: '저승 대기실', short: '홍살문', desc: '더블이 나오거나 부적 3장을 바쳐야 나와요', corner: true },
  shrine: { name: '만신당', short: '도우미', desc: '무녀가 도우미 카드를 내줘요', corner: true },
  lasttrain: { name: '막차', short: '자정 열차', desc: '다음 턴엔 원하는 역으로 바로 가요', corner: true },
  trap: { name: '선로 함정', short: '함정', desc: '한 턴 쉬어요 (부적 1장으로 해제)' },
  back: { name: '역주행 열차', short: '뒤로', desc: '세 칸 뒤로 밀려나요' },
  hellgo: { name: '지옥행', short: '지옥행', desc: '곧장 저승 대기실로 끌려가요' },
  helper: { name: '떠돌이 퇴마사', short: '도우미', desc: '도우미 카드 한 장' },
};

// 칸 순서 (시계 방향). 숫자 = STATIONS 번호, 'f:놀이' = 놀이 역. 모서리(0·15·30·45) 사이 변마다 14칸
const SEQ = ['start', 0, 1, 2, 'trap', 3, 4, 'f:ddakji', 5, 6, 7, 8, 'f:gonggi', 9, 10,
  'hell', 11, 12, 13, 'back', 'f:jegi', 14, 15, 16, 17, 18, 'helper', 'f:mukjjippa', 19, 20,
  'shrine', 21, 22, 23, 'f:tuho', 24, 'hellgo', 25, 26, 27, 'f:biseok', 28, 29, 30, 31,
  'lasttrain', 32, 33, 'f:paengi', 34, 35, 'trap', 36, 37, 38, 'helper', 39, 40, 41, 42];

/** 놀이 역 칸: 그 자리에 서면 놀이 마당의 놀이를 한 판 해요 (엽전은 내지 않고, 판 안의 부적·퇴마 점수를 걸어요) */
export const folkTile = (index, key) => ({ index, type: 'mini', game: key, folk: true, name: `${FOLK[key].name} 역`, short: FOLK[key].name, desc: FOLK[key].desc });
const specialTile = (s, index) => (s.startsWith('f:') ? folkTile(index, s.slice(2)) : { index, type: s, ...SPECIALS[s] });

export const TILES = SEQ.map((s, index) => {
  if (typeof s === 'string') return specialTile(s, index);
  const [name, lines, who, why] = STATIONS[s];
  if (who === 'omen') return { index, type: 'omen', name, lines, station: true };
  if (who === 'rest') return { index, type: 'rest', name, lines, station: true };
  if (!GHOST_BY_CODE[who]) throw new Error('unknown ghost ' + who);
  return { index, type: 'ghost', name, lines, station: true, ghost: who, why, rarity: GHOST_BY_CODE[who].rarity };
});
export const N = TILES.length; // 60
export const HELL = TILES.findIndex((t) => t.type === 'hell');
export const START = 0;

const fixed = new Set(TILES.filter((t) => t.ghost).map((t) => t.ghost));
export const WANDERERS = GHOSTS.map((g) => g.code).filter((c) => !fixed.has(c) && !FINAL_BOSSES.includes(c)); // 역에 상주하지 않는 떠돌이 귀신

// 16x16 격자 위치 (모서리 사이 변마다 14칸)
export const SIDE_N = 14; export const GRID_N = SIDE_N + 2;
export function gridPos(i) {
  const s = SIDE_N; const g = GRID_N;
  if (i === 0) return { r: 1, c: 1, side: 'corner' };
  if (i <= s) return { r: 1, c: i + 1, side: 'top' };
  if (i === s + 1) return { r: 1, c: g, side: 'corner' };
  if (i <= 2 * s + 1) return { r: i - s, c: g, side: 'right' };
  if (i === 2 * s + 2) return { r: g, c: g, side: 'corner' };
  if (i <= 3 * s + 2) return { r: g, c: g - (i - (2 * s + 2)), side: 'bottom' };
  if (i === 3 * s + 3) return { r: g, c: 1, side: 'corner' };
  return { r: g - (i - (3 * s + 3)), c: 1, side: 'left' };
}

// 환승 지름길: 판을 가로지르는 실제 노선 (두 역 모두 그 노선이 지나요)
const idxOf = (name) => TILES.findIndex((t) => t.station && t.name === name);
export const SHORTCUTS = [
  { line: '3', a: idxOf('종로3가'), b: idxOf('고속터미널') },
  { line: '4', a: idxOf('창동'), b: idxOf('사당') },
  { line: '7', a: idxOf('노원'), b: idxOf('가산디지털단지') },
  { line: '9', a: idxOf('석촌'), b: idxOf('김포공항') },
];
export function shortcutAt(i) {
  const s = SHORTCUTS.find((c) => c.a === i || c.b === i);
  return s ? { ...s, to: s.a === i ? s.b : s.a } : null;
}
// 방향을 공짜로 바꿀 수 있는 곳: 다른 노선으로 갈아탈 수 있는 역과 모서리
export const isTransfer = (i) => (TILES[i].lines || []).length > 1 || !!TILES[i].corner;

// ─────────────────────────────────────────────
// 노선별 판: 고른 노선의 역으로 60칸을 채워요. 판 모양(모서리·특수 칸·저승 위치)은 전 노선판과 같아요.
// - 역 칸: 그 노선의 역을 노선 순서대로. 역에 사는 원귀가 있으면 원귀 칸, 점괘·쉼터 역은 그대로
// - 원귀가 모자라면 (역이 적거나, 같은 원귀가 두 역에 살면) 그 칸은 꽝
// - 행운 슬롯 4칸: 슬롯머신으로 상품을 받아요
export const ALL = 'all';
const SLOT_AT = new Set([6, 17, 28, 37]); // 역 칸 번호 중 슬롯머신이 들어갈 자리 (판 네 변에 하나씩)
const EXPRESS_AT = new Set([11, 33]);       // 급행열차 칸 두 곳 (판 위쪽과 아래쪽)
const STATION_SLOTS = 43 - SLOT_AT.size - EXPRESS_AT.size; // 37칸

/** 노선의 역 이름 (본선 먼저, 지선은 이어서, 겹치는 역은 한 번만) */
export function lineStations(id) {
  const l = METRO.lines.find((x) => x.id === id); if (!l) return [];
  const out = [];
  for (const p of l.paths) for (const n of p) if (METRO.stations[n] && !out.includes(n)) out.push(n);
  return out;
}
// 고를 수 있는 노선: 서울 안에 역이 있는 노선
export const LINES = METRO.lines.filter((l) => lineStations(l.id).length > 0).map((l) => ({ id: l.id, name: l.name, short: l.short, color: l.color }));

const ROUTED_IDS = new Set(METRO.lines.filter((l) => l.paths.length).map((l) => l.id));
/** 다른 노선으로 갈아탈 수 있는 역인지 (서울 안에 역이 있는 노선끼리) */
export const isHub = (name) => (METRO.stations[name]?.lines || []).filter((l) => ROUTED_IDS.has(l)).length > 1;

/** 많으면 덜어 내고(환승역은 꼭 남겨요), 적으면 고르게 흩어 놓아요. 길이 n 의 배열 (빈 자리는 null) */
function spread(list, n) {
  if (list.length >= n) {
    // 환승역을 먼저 남기고, 남은 자리는 나머지 역에서 고르게 골라 노선 순서대로 놓아요
    const hubs = list.filter(isHub); const rest = list.filter((x) => !isHub(x));
    const need = n - hubs.length;
    const keep = new Set([...hubs, ...Array.from({ length: Math.max(0, need) }, (_, i) => rest[Math.floor((i * rest.length) / need)])]);
    return list.filter((x) => keep.has(x)).slice(0, n);
  }
  const out = Array(n).fill(null);
  list.forEach((x, i) => { out[Math.floor((i * n) / list.length)] = x; });
  return out;
}

function makeLineTiles(id) {
  const slots = spread(lineStations(id), STATION_SLOTS);
  const used = new Set(); let k = 0;
  return SEQ.map((x, index) => {
    if (typeof x === 'string') return specialTile(x, index);
    if (SLOT_AT.has(x)) return { index, type: 'slot', ...SPECIALS.slot };
    if (EXPRESS_AT.has(x)) return { index, type: 'express', ...SPECIALS.express };
    const name = slots[k]; k += 1;
    if (!name) return { index, type: 'blank', ...SPECIALS.blank };
    const st = METRO.stations[name]; const lines = st.lines; const label = st.label || name;
    if (st.kind === 'event') return { index, type: 'omen', name: label, lines, station: true };
    if (st.kind === 'rest') return { index, type: 'rest', name: label, lines, station: true };
    const g = GHOST_BY_CODE[st.ghost];
    if (!g || used.has(st.ghost)) return { index, type: 'blank', name: label, short: '꽝', desc: SPECIALS.blank.desc, lines, station: true };
    used.add(st.ghost);
    return { index, type: 'ghost', name: label, lines, station: true, ghost: st.ghost, rarity: g.rarity,
      why: st.why || `${label}역에 깃든 원귀. ${g.subtitle || g.what?.split('.')[0] || ''}`.trim() };
  });
}

// 종점 보스: 그 판에 사는 최종 보스(10단계) 가운데 노선 순서상 마지막 원귀.
// 최종 보스가 살지 않는 노선은 종점 쪽 마지막 원귀 역에 최종 보스 한 마리가 찾아와 지켜요 (노선마다 정해진 한 마리).
function markBoss(tiles, key) {
  const ghosts = tiles.filter((t) => t.type === 'ghost');
  const finals = ghosts.filter((t) => tierOf(t.ghost) === MAX_TIER);
  if (finals.length) { const b = finals[finals.length - 1]; return tiles.map((t) => (t === b ? { ...t, boss: true } : t)); }
  const b = ghosts[ghosts.length - 1]; if (!b) return tiles;
  const on = new Set(ghosts.map((t) => t.ghost));
  const start = Math.max(0, LINES.findIndex((l) => l.id === key));
  const code = Array.from({ length: FINAL_BOSSES.length }, (_, i) => FINAL_BOSSES[(start + i) % FINAL_BOSSES.length]).find((c) => !on.has(c)) || FINAL_BOSSES[0];
  const g = GHOST_BY_CODE[code];
  return tiles.map((t) => (t === b ? { ...t, ghost: code, rarity: g.rarity, boss: true, guest: true, why: `${t.name}역 종점을 지키러 온 최종 보스. ${g.subtitle || ''}`.trim() } : t));
}

// 미니게임 역 세 곳 (가위바위보 · 홀짝 · 야바위): 판 세 변에 하나씩.
// 꽝 칸을 먼저 쓰고, 없으면 쉼터·점괘 역, 그래도 없으면 가장 낮은 단계 원귀 역을 미니게임 역으로 바꿔요.
const MINI_AT = [10, 31, 51];
function placeMinis(tiles) {
  const rank = (t) => (t.boss ? 99 : t.type === 'blank' ? (t.station ? 0 : 2.5) : t.type === 'rest' ? 1 : t.type === 'omen' ? 2 : t.type === 'ghost' ? 3 + tierOf(t.ghost) : 99);
  const cand = tiles.filter((t) => rank(t) < 99);
  const out = [...tiles]; const used = new Set();
  MINI_AT.forEach((at, k) => {
    const best = cand.filter((t) => !used.has(t.index)).sort((x, y) => rank(x) - rank(y) || Math.abs(x.index - at) - Math.abs(y.index - at))
      .find((t, _, arr) => rank(t) === rank(arr[0]) && Math.abs(t.index - at) <= 9) || cand.filter((t) => !used.has(t.index)).sort((x, y) => Math.abs(x.index - at) - Math.abs(y.index - at) || rank(x) - rank(y))[0];
    if (!best) return;
    used.add(best.index);
    const key = MINI_KEYS[k]; const m = MINIS[key];
    const name = best.station ? best.name : `도깨비 ${m.name}판`;
    out[best.index] = { index: best.index, type: 'mini', game: key, name, short: m.short, desc: m.desc, station: !!best.station, lines: best.lines };
  });
  return out;
}

function summary(tiles) {
  const ghosts = tiles.filter((t) => t.type === 'ghost');
  const count = (r) => ghosts.filter((t) => t.rarity === r).length;
  const pts = ghosts.reduce((a, t) => a + ({ common: 1, rare: 2, legend: 3 }[t.rarity] || 1), 0);
  return { ghosts: ghosts.length, legend: count('legend'), rare: count('rare'), common: count('common'),
    blank: tiles.filter((t) => t.type === 'blank').length, mini: tiles.filter((t) => t.type === 'mini' && !t.folk).length, folk: tiles.filter((t) => t.folk).length, slot: tiles.filter((t) => t.type === 'slot').length,
    express: tiles.filter((t) => t.type === 'express').length, boss: tiles.find((t) => t.boss) || null,
    stations: tiles.filter((t) => t.station).length, pts };
}

const cache = new Map();
/** 판 하나: { id, name, short, color, tiles, shortcuts, wanderers, stats, goal } */
export function getBoard(id = ALL) {
  const key = id && id !== ALL && LINES.some((l) => l.id === id) ? id : ALL;
  if (cache.has(key)) return cache.get(key);
  const tiles = placeMinis(markBoss(key === ALL ? TILES : makeLineTiles(key), key));
  const line = LINES.find((l) => l.id === key);
  const on = new Set(tiles.filter((t) => t.ghost).map((t) => t.ghost));
  const stats = summary(tiles);
  // 먼저 모아야 하는 보물 점수: 원귀가 적은 노선은 목표도 낮아요 (5~12점)
  const goal = key === ALL ? 12 : Math.max(5, Math.min(12, Math.round(stats.pts / 3)));
  const b = {
    id: key, name: line ? line.name : '전 노선 순환', short: line ? line.short : '전체', color: line ? line.color : '#00a84d',
    tiles, shortcuts: key === ALL ? SHORTCUTS : [], wanderers: GHOSTS.map((g) => g.code).filter((c) => !on.has(c) && !FINAL_BOSSES.includes(c)), stats, goal,
  };
  b.shortcutAt = (i) => { const s = b.shortcuts.find((c) => c.a === i || c.b === i); return s ? { ...s, to: s.a === i ? s.b : s.a } : null; };
  b.isTransfer = (i) => (tiles[i].lines || []).length > 1 || !!tiles[i].corner;
  cache.set(key, b);
  return b;
}
/** 게임 상태에 맞는 판 (예전 저장은 전 노선판) */
export const boardOf = (s) => getBoard(s?.line || ALL);
