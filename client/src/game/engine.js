// 게임 규칙 (순수 함수). 상태는 그대로 두고 새 상태를 돌려줘요.
import { N, HELL, START, GHOST_BY_CODE, boardOf, getBoard, LINES, ALL } from './board.js';

// 판 정보는 게임 상태의 노선(s.line)으로 찾아요. 예전 저장(노선 없음)은 전 노선판이에요
const tilesOf = (s) => boardOf(s).tiles;
const wander = (s, rng) => { const w = boardOf(s).wanderers; return w[Math.floor(rng() * w.length)]; };
import { PERSONAS, aiCatchChance } from './yut.js';
import { jo } from '../lib/josa.js';
import { TIERS, MAX_TIER, tierOf, tierRule, FINAL_BOSSES } from './tiers.js';
import { MINI_PRIZE, AI_MINI_WIN, prizeText, gameInfo } from './minigames.js';

export const RULES = {
  tickets: 10, talismans: 5, passStart: 2, rest: 1, hellTurns: 3, hellBail: 3, trapTalisman: 1, backSteps: 3,
  wanderChance: 0.25, maxDoubles: 3,
  turnCost: 1,            // 방향을 환승역이 아닌 곳에서 바꿀 때 승차권
  reaperStart: 26, reaperBonus: 1, reaperNight: 1, repelCost: 2,   // 저승사자: 주사위 1개 + 1칸 (자정~새벽 4시 +1)
  shortcutCost: 1, tunnelChance: 0.35,
  // 결계·부적·퇴마 점수는 원귀 10단계표(tiers.js)를 따라요. 종점 보스는 10단계: 결계 5겹, 부적 9장까지
  // 종점 보스를 잡으면 보물 5점과 퇴마 점수 보너스 50점을 더 받아요
  boss: { treasure: 5, points: 50 },
  transferCost: 2,
};

// 퇴마 상점: 퇴마 점수로 사요
export const SHOP = {
  ticket: { name: '승차권 1장', cost: 10 },
  talisman: { name: '부적 1장', cost: 15 },
  slot: { name: '행운 슬롯 한 번', cost: 30 },
  helper: { name: '도우미 카드 1장', cost: 40 },
  gold: { name: '금부적', cost: 35 },
  thunder: { name: '번개부적', cost: 25 },
};

// 콤보: 연달아 잡을수록 퇴마 점수가 늘어요 (2연속 1.5배, 3연속부터 2배)
export const comboMult = (n) => (n >= 3 ? 2 : n === 2 ? 1.5 : 1);
// 보름달 밤: 10턴마다 3턴 동안 떠요. 그동안 원귀 칸에 전설 원귀가 자주 나와요
export const MOON = { every: 10, turns: 3, legendChance: 0.35 };

export const HELPERS = {
  mudang: { name: '무녀', desc: '포획 때 부적을 두 장 더 던질 수 있어요' },
  monk: { name: '스님', desc: '함정에 걸려도 바로 풀려요' },
  dokkaebi: { name: '도깨비 친구', desc: '결계 한 겹을 먼저 쳐 두고 시작해요' },
  baksu: { name: '박수무당', desc: '저승 대기실에서 곧장 나와요' },
};
const HELPER_KEYS = Object.keys(HELPERS);

// 꽝 칸에 섰을 때 (원귀가 모자라 비어 있는 칸)
const BLANKS = [
  '꽝! 텅 빈 승강장에 바람만 불어요.',
  '꽝! 형광등만 깜빡이고 아무도 없어요.',
  '꽝! 원귀도 쉬는 날인가 봐요.',
  '꽝! 의자 위에 놓인 빈 우산 하나뿐이에요.',
  '꽝! 안내 방송만 메아리쳐요.',
  '꽝! 발자국 소리가 들렸지만 내 발소리였어요.',
];

const OMENS = [
  { id: 'luck', good: true, text: '길한 점괘. 승차권 3장을 얻었어요.', apply: (s) => ({ ...s, tickets: s.tickets + 3 }) },
  { id: 'talisman', good: true, text: '길한 점괘. 부적 2장을 얻었어요.', apply: (s) => ({ ...s, talismans: s.talismans + 2 }) },
  { id: 'helper', good: true, text: '길한 점괘. 도우미가 따라나섰어요.', apply: (s, rng) => giveHelper(s, rng) },
  { id: 'loss', good: false, text: '흉한 점괘. 승차권 2장을 잃었어요.', apply: (s) => ({ ...s, tickets: Math.max(0, s.tickets - 2) }) },
  { id: 'burn', good: false, text: '흉한 점괘. 부적 1장이 타 버렸어요.', apply: (s) => ({ ...s, talismans: Math.max(0, s.talismans - 1) }) },
  { id: 'wander', good: false, text: '흉한 점괘. 떠돌이 귀신이 나타났어요!', wander: true, apply: (s) => s },
];

// AI 라이벌: 같은 판을 돌며 원귀(보물)를 먼저 모으는 경쟁자
export const RIVAL = { goal: 12, start: 13, takenTurns: 6, pts: { common: 1, rare: 2, legend: 3 } };
/** 이 판의 목표 보물 점수 (노선마다 달라요) */
export const goalOf = (s) => s?.goal || RIVAL.goal;
export const RIVAL_KEYS = Object.keys(PERSONAS);
/** 잡은 원귀 → 보물 점수 (보통 1 · 희귀 2 · 전설 3) */
/** 내 점수 = 잡은 원귀 + 슬롯머신 보물 점수 */
export const myScore = (s) => score(s.caught) + (s.bonus || 0);
export const rivalScore = (s) => (s.rival ? score(s.rival.caught) + (s.rival.bonus || 0) : 0);
export const score = (caught = {}) => Object.entries(caught).reduce((a, [c, n]) => a + (RIVAL.pts[GHOST_BY_CODE[c]?.rarity] || 1) * n, 0);

export function newGame({ persona = 'aggressive', rival = true, line = ALL, picked = false, setBonus = 0 } = {}) {
  const b = boardOf({ line });
  return { picked, line: b.id, goal: b.goal, bonus: 0, points: 0, bosses: {}, slot: false, combo: 0, moon: 0, charms: { gold: 0, thunder: 0 }, setBonus, pos: START, tickets: RULES.tickets, talismans: RULES.talismans + setBonus, helpers: [], caught: {}, laps: 0, turn: 0,
    hell: 0, skip: 0, lastTrain: false, encounter: null, pendingTrap: false, log: [],
    dir: 1, reaper: RULES.reaperStart,
    rival: rival ? { persona, pos: RIVAL.start, caught: {}, skip: 0, bonus: 0 } : null, taken: {}, over: null };
}

export function checkOver(st) {
  if (st.over || !st.rival) return st;
  const me = myScore(st); const ai = rivalScore(st); const goal = goalOf(st);
  if (me >= goal) return { ...st, over: { winner: 'me', me, ai } };
  if (ai >= goal) return { ...st, over: { winner: 'ai', me, ai } };
  return st;
}

/** AI 라이벌 차례: 주사위 두 개로 시계 방향 이동, 원귀 역이면 성격에 따라 포획을 시도해요. */
export function moveRival(s, rng = Math.random) {
  if (!s.rival || s.over) return { state: s, path: [] };
  const P = PERSONAS[s.rival.persona];
  const taken = Object.fromEntries(Object.entries(s.taken || {}).map(([k, v]) => [k, v - 1]).filter(([, v]) => v > 0));
  const rv = { ...s.rival };
  if (rv.skip > 0) {
    rv.skip -= 1;
    return { state: push({ ...s, taken, rival: rv }, { text: `AI ${P.name}은(는) 저승에 붙들려 한 턴 쉬어요.`, rival: true }), path: [] };
  }
  const [a, b] = rollDice(rng);
  const p = path(rv.pos, a + b + (rv.persona === 'rush' ? 1 : 0), 1);
  rv.pos = p[p.length - 1];
  const t = tilesOf(s)[rv.pos];
  let ev;
  let bosses = s.bosses || {};
  if (t.type === 'ghost' && !taken[rv.pos]) {
    const g = GHOST_BY_CODE[t.ghost];
    const boss = isBossTile(s, rv.pos);
    const chance = (aiCatchChance[g.rarity] + (rv.persona === 'aggressive' ? 0.1 : rv.persona === 'careful' ? 0.05 : 0)) * (boss || tierOf(g) === MAX_TIER ? 0.4 : 1);
    if (rng() < chance) {
      rv.caught = { ...rv.caught, [t.ghost]: (rv.caught[t.ghost] || 0) + 1 };
      if (boss) { rv.bonus = (rv.bonus || 0) + RULES.boss.treasure - (RIVAL.pts[g.rarity] || 1); bosses = { ...bosses, [lineOf(s)]: 'ai' }; }
      taken[rv.pos] = RIVAL.takenTurns;
      ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} ${t.name}역에서 ${jo(g.name, '을/를')} 잡아 갔어요. 한동안 그 역엔 떠돌이만 나와요.`, good: false, rival: true, rivalCatch: true, ghost: t.ghost };
    } else ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} ${t.name}역에서 ${jo(g.name, '을/를')} 놓쳤어요.`, good: true, rival: true };
  } else if (t.type === 'slot') {
    const win = rng() < 0.3;
    if (win) rv.bonus = (rv.bonus || 0) + 1;
    ev = { tile: rv.pos, text: win ? `AI ${jo(P.name, '이/가')} 행운 슬롯에서 보물 1점을 땄어요.` : `AI ${jo(P.name, '이/가')} 행운 슬롯을 돌렸지만 꽝!`, good: !win, rival: true };
  } else if (t.type === 'mini') {
    const win = rng() < AI_MINI_WIN[t.game];
    ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} ${t.name}${t.station ? '역' : ''}에서 도깨비와 ${gameInfo(t.game).name} 한 판! ${win ? '이겼어요.' : '졌어요.'}`, good: !win, rival: true };
  } else if (t.type === 'hellgo') {
    rv.skip = 2;
    ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} 지옥행에 걸려 두 턴 쉬어요.`, good: true, rival: true };
  } else if (t.type === 'blank') {
    ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} ${t.station ? `${t.name}역 ` : ''}꽝 칸에 멈췄어요.`, rival: true };
  } else ev = { tile: rv.pos, text: `AI ${P.name}: ${t.name}${t.station ? '역' : ''}까지 이동`, rival: true };
  const st = checkOver(push({ ...s, taken, rival: rv, bosses }, ev));
  return { state: st, path: p, event: ev };
}

function giveHelper(s, rng) {
  const k = HELPER_KEYS[Math.floor(rng() * HELPER_KEYS.length)];
  return { ...s, helpers: [...s.helpers, k] };
}
const spendHelper = (s, k) => { const i = s.helpers.indexOf(k); return i < 0 ? s : { ...s, helpers: s.helpers.filter((_, j) => j !== i) }; };
const push = (s, e) => ({ ...s, log: [e, ...s.log].slice(0, 30) });

export function rollDice(rng = Math.random) { return [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)]; }

export function canRoll(s) {
  if (s.over) return { ok: false, why: '대결이 끝났어요. 새 판을 시작하세요' };
  if (s.encounter || s.pendingTrap || s.slot || s.mini) return { ok: false, why: '먼저 지금 칸을 마무리하세요' };
  if (s.lastTrain) return { ok: false, why: '막차: 갈 역을 고르세요' };
  if (s.tickets <= 0) return { ok: false, why: '승차권이 없어요' };
  return { ok: true };
}

const lineOf = (s) => s.line || ALL;
/** 아직 아무도 잡지 않은 종점 보스 칸인지 */
export const isBossTile = (s, i) => !!tilesOf(s)[i]?.boss && !(s.bosses || {})[lineOf(s)];

export function makeEncounter(code, tileIndex, s) {
  const g = GHOST_BY_CODE[code];
  const boss = isBossTile(s, tileIndex) && tilesOf(s)[tileIndex].ghost === code;
  const r = tierRule(boss ? FINAL_BOSSES[0] : g);
  const bonus = s.helpers.includes('mudang') ? 2 : 0;
  const head0 = s.helpers.includes('dokkaebi') && r.hits > 1 ? 1 : 0;
  // 금부적: 첫 결계를 두 겹으로 (결계가 한 겹 남을 때까지만). 번개부적: 부적 한 장 더
  const gold = (s.charms?.gold || 0) > 0 && r.hits - head0 > 1;
  const head = head0 + (gold ? 1 : 0);
  const thunder = (s.charms?.thunder || 0) > 0;
  // 부적이 모자라도 최소 한 장은 던질 수 있어요
  const throws = Math.max(1, Math.min(r.throws, s.talismans)) + bonus + (thunder ? 1 : 0);
  return { code, tile: tileIndex, rarity: g.rarity, tier: boss ? MAX_TIER : tierOf(g), hits: r.hits, preset: head, throws, mudang: bonus > 0, dokkaebi: head0 > 0, gold, thunder, boss };
}

// 칸에 도착했을 때
export function land(s, idx, rng = Math.random) {
  const t = tilesOf(s)[idx];
  let st = { ...s, pos: idx };
  const ev = { tile: idx, type: t.type, name: t.name };
  switch (t.type) {
    case 'ghost': {
      const gone = !!st.taken?.[idx];
      if (!gone && isBossTile(st, idx)) {
        st.encounter = makeEncounter(t.ghost, idx, st);
        return push(st, { ...ev, text: `종점 ${t.name}역의 보스 원귀 ${GHOST_BY_CODE[t.ghost].name} 출현! 결계 ${TIERS[MAX_TIER].hits}겹이 필요해요.`, ghost: t.ghost, boss: true });
      }
      const legends = (st.moon || 0) > 0 ? boardOf(s).wanderers.filter((c) => GHOST_BY_CODE[c].rarity === 'legend') : [];
      if (legends.length && rng() < MOON.legendChance) {
        const code = legends[Math.floor(rng() * legends.length)];
        st.encounter = makeEncounter(code, idx, st);
        return push(st, { ...ev, text: `보름달 아래 ${t.name}역에 전설의 ${GHOST_BY_CODE[code].name} 출현!`, ghost: code, moonLegend: true });
      }
      const code = gone || rng() < RULES.wanderChance ? wander(s, rng) : t.ghost;
      st.encounter = makeEncounter(code, idx, st);
      return push(st, { ...ev, text: gone ? `상주 원귀는 AI가 잡아 갔고, 대신 ${GHOST_BY_CODE[code].name} 출몰!` : `${t.name}역에 ${GHOST_BY_CODE[code].name} 출몰!`, ghost: code });
    }
    case 'omen': {
      const o = OMENS[Math.floor(rng() * OMENS.length)];
      st = o.apply(st, rng);
      if (o.wander) st.encounter = makeEncounter(wander(s, rng), idx, st);
      return push(st, { ...ev, text: o.text, good: o.good, omen: o.id });
    }
    case 'rest': return push({ ...st, tickets: st.tickets + RULES.rest }, { ...ev, text: '쉼터에서 숨을 돌렸어요. 승차권 +1', good: true });
    case 'start': return push({ ...st, tickets: st.tickets + RULES.passStart }, { ...ev, text: '본부 도착. 승차권 +2', good: true });
    case 'trap':
      if (st.helpers.includes('monk')) return push(spendHelper(st, 'monk'), { ...ev, text: '스님이 함정을 풀어 줬어요.', good: true });
      return push({ ...st, pendingTrap: true }, { ...ev, text: '선로 함정에 걸렸어요!', good: false });
    case 'back': {
      const to = (((idx - RULES.backSteps * (st.dir || 1)) % N) + N) % N;
      return land(push(st, { ...ev, text: '역주행 열차! 세 칸 뒤로', good: false }), to, rng);
    }
    case 'hellgo': return push({ ...st, pos: HELL, hell: RULES.hellTurns }, { ...ev, text: '지옥행! 저승 대기실로 끌려갔어요.', good: false });
    case 'hell': return push(st, { ...ev, text: '저승 대기실을 구경만 하고 지나가요.' });
    case 'helper':
    case 'shrine': {
      st = giveHelper(st, rng);
      const k = st.helpers[st.helpers.length - 1];
      return push(st, { ...ev, text: `${HELPERS[k].name} 카드를 받았어요. ${HELPERS[k].desc}`, good: true, helper: k });
    }
    case 'blank': return push(st, { ...ev, text: BLANKS[Math.floor(rng() * BLANKS.length)], blank: true });
    case 'express': {
      // 진행 방향으로 다음 원귀 역까지 (없으면 제자리)
      const dir = st.dir || 1; const tiles = tilesOf(st);
      let to = -1;
      for (let k = 1; k < N; k += 1) { const j = (((idx + dir * k) % N) + N) % N; if (tiles[j].type === 'ghost') { to = j; break; } }
      if (to < 0) return push(st, { ...ev, text: '급행열차가 왔지만 갈 원귀 역이 없어요.' });
      const steps = ((((to - idx) * dir) % N) + N) % N;
      const passed = passesStart(path(idx, steps, dir));
      if (passed) st = { ...st, tickets: st.tickets + RULES.passStart, laps: st.laps + 1 };
      st = push(st, { ...ev, text: `급행열차 탑승! ${steps}칸을 달려 ${tiles[to].name}역으로${passed ? ' (본부를 지나 승차권 +2)' : ''}`, good: true, express: true, to });
      return land(st, to, rng);
    }
    case 'slot': return push({ ...st, slot: true }, { ...ev, text: '행운 슬롯 칸! 슬롯머신을 돌려 보세요.', good: true });
    case 'mini': return push({ ...st, mini: { game: t.game, tile: idx } }, { ...ev, text: t.folk ? `${t.name}! 도깨비와 ${gameInfo(t.game).name} 한 판 겨뤄요.` : `${t.name}${t.station ? '역' : ''}에 도깨비 노름판! ${gameInfo(t.game).name} 한 판 해요.`, good: true, mini: t.game });
    case 'lasttrain': return push({ ...st, lastTrain: true }, { ...ev, text: '막차에 올라탔어요. 다음엔 원하는 역으로!', good: true });
    default: return st;
  }
}

// 한 칸씩 이동한 경로를 돌려줘요 (애니메이션용)
export function path(from, steps, dir = 1) { return Array.from({ length: steps }, (_, i) => (((from + dir * (i + 1)) % N) + N) % N); }
const passesStart = (p) => p.slice(0, -1).includes(START);

/** 저승사자까지 거리(가까운 쪽)와 그쪽 방향 */
export function reaperGap(s) {
  const r = s.reaper ?? RULES.reaperStart;
  const cw = (s.pos - r + N) % N;
  return cw <= N - cw ? { dist: cw, dir: 1 } : { dist: N - cw, dir: -1 };
}

/** 방향 바꾸기: 환승역·모서리에서는 공짜, 다른 곳에서는 승차권 1장 */
export function setDirection(s, dir) {
  if (dir === (s.dir || 1)) return s;
  const free = boardOf(s).isTransfer(s.pos);
  if (!free && s.tickets < RULES.turnCost + 1) throw new Error('방향을 바꿀 승차권이 모자라요');
  const st = { ...s, dir, tickets: free ? s.tickets : s.tickets - RULES.turnCost };
  const name = (s.line || ALL) === ALL ? (dir === 1 ? '외선순환(시계 방향)' : '내선순환(반시계 방향)') : (dir === 1 ? '하행(시계 방향)' : '상행(반시계 방향)');
  return push(st, { text: `${name}으로 갈아탔어요${free ? '' : '. 승차권 -1'}` });
}

/** 저승사자가 움직여요. 따라잡히면 부적 2장으로 물리치거나 저승으로 끌려가요. */
export function moveReaper(s, rng = Math.random, { night = false } = {}) {
  if (s.hell > 0) return { state: s, path: [] };
  const { dist, dir } = reaperGap(s);
  const speed = 1 + Math.floor(rng() * 6) + RULES.reaperBonus + (night ? RULES.reaperNight : 0);
  const r0 = s.reaper ?? RULES.reaperStart;
  if (speed < dist) {
    const p = path(r0, speed, dir);
    return { state: { ...s, reaper: p[p.length - 1] }, path: p, speed };
  }
  const p = path(r0, dist, dir);
  const away = (s.pos + N / 2) % N;
  if (s.talismans >= RULES.repelCost) {
    const st = push({ ...s, talismans: s.talismans - RULES.repelCost, reaper: away }, { text: `저승사자가 덮쳤어요! 부적 ${RULES.repelCost}장을 태워 판 반대편으로 쫓아냈어요.`, good: false, reaper: 'repel' });
    return { state: st, path: p, speed, repelled: true };
  }
  const st = push({ ...s, pos: HELL, hell: RULES.hellTurns, encounter: null, pendingTrap: false, slot: false, mini: null, lastTrain: false, reaper: (HELL + N / 2) % N },
    { text: '저승사자에게 붙잡혔어요! 저승 대기실로 끌려갑니다.', good: false, reaper: 'caught' });
  return { state: st, path: p, speed, caught: true };
}

/** 환승 지름길: 고리를 가로질러 반대편 환승역으로 (승차권 1장). 터널에서 원귀를 만날 수도 있어요. */
export function canShortcut(s) {
  const sc = boardOf(s).shortcutAt(s.pos);
  if (!sc) return null;
  if (s.slot || s.encounter || s.pendingTrap || s.lastTrain || s.hell > 0 || s.skip > 0) return null;
  if (s.tickets < RULES.shortcutCost) return null;
  return sc;
}
export function rideShortcut(s, rng = Math.random, opts = {}) {
  const sc = canShortcut(s);
  if (!sc) throw new Error('여기서는 지름길을 탈 수 없어요');
  let st = push({ ...s, tickets: s.tickets - RULES.shortcutCost, turn: s.turn + 1 }, { text: `${sc.line}호선 지름길로 ${tilesOf(s)[sc.to].name}까지 건너가요.` });
  if (rng() < RULES.tunnelChance) {
    const code = wander(s, rng);
    st = push({ ...st, pos: sc.to, encounter: makeEncounter(code, sc.to, st) }, { tile: sc.to, text: `${sc.line}호선 터널 속에서 ${GHOST_BY_CODE[code].name} 출몰!`, ghost: code, tunnel: true });
  } else st = land(st, sc.to, rng);
  const r = moveReaper(st, rng, opts);
  const v = moveRival(r.state, opts.rivalRng || rng);
  return { state: v.state, shortcut: sc, reaper: r, rival: v };
}

// 주사위 굴리기: { state, dice, path, doubles, again }
export function takeTurn(s, rng = Math.random, dice = rollDice(rng), opts = {}) {
  const chk = canRoll(s);
  if (!chk.ok) throw new Error(chk.why);
  let st = { ...s, tickets: s.tickets - 1, turn: s.turn + 1, moon: Math.max(0, (s.moon || 0) - 1) };
  if (st.turn % MOON.every === 0) st = push({ ...st, moon: MOON.turns }, { text: `보름달이 떴어요! ${MOON.turns}턴 동안 전설 원귀가 자주 나타나요.`, moon: true });
  const [a, b] = dice; const doubles = a === b;
  const withReaper = (out) => {
    const r = moveReaper(out.state, rng, opts);
    const v = moveRival(r.state, opts.rivalRng || rng);
    return { ...out, state: v.state, reaper: r, rival: v, again: out.again && !r.caught && !v.state.over };
  };
  if (st.skip > 0) return withReaper({ state: push({ ...st, skip: st.skip - 1 }, { text: '함정에 묶여 한 턴 쉬었어요.' }), dice, path: [], doubles: false });
  if (st.hell > 0) {
    if (!doubles) {
      st = { ...st, hell: st.hell - 1 };
      return withReaper({ state: push(st, { text: st.hell > 0 ? `저승에 갇혀 있어요. ${st.hell}턴 남음` : '형기를 마쳤어요. 다음 턴에 나가요.' }), dice, path: [], doubles });
    }
    st = push({ ...st, hell: 0 }, { text: '더블! 저승 대기실을 탈출했어요.', good: true });
  }
  const steps = a + b;
  const p = path(st.pos, steps, st.dir || 1);
  const passedStart = passesStart(p);
  if (passedStart) st = push({ ...st, tickets: st.tickets + RULES.passStart, laps: st.laps + 1 }, { text: '본부를 지나며 승차권 +2', good: true });
  const doublesCount = doubles ? (s.doublesCount || 0) + 1 : 0;
  if (doublesCount >= RULES.maxDoubles) {
    st = push({ ...st, pos: HELL, hell: RULES.hellTurns, doublesCount: 0 }, { text: '더블 세 번! 저승사자가 데려갔어요.', good: false });
    return { state: st, dice, path: p, doubles, again: false, toHell: true };
  }
  st = land({ ...st, doublesCount }, p[p.length - 1], rng);
  const again = doubles && st.hell === 0 && !st.pendingTrap;
  return withReaper({ state: st, dice, path: p, doubles, again });
}

export function payBail(s) {
  if (s.hell <= 0) return s;
  if (s.helpers.includes('baksu')) return push({ ...spendHelper(s, 'baksu'), hell: 0 }, { text: '박수무당의 굿으로 저승에서 나왔어요.', good: true });
  if (s.talismans < RULES.hellBail) throw new Error('부적이 모자라요');
  return push({ ...s, hell: 0, talismans: s.talismans - RULES.hellBail }, { text: '부적 3장을 바치고 나왔어요.', good: true });
}

export function resolveTrap(s, useTalisman) {
  if (!s.pendingTrap) return s;
  if (useTalisman) {
    if (s.talismans < RULES.trapTalisman) throw new Error('부적이 없어요');
    return push({ ...s, pendingTrap: false, talismans: s.talismans - 1 }, { text: '부적을 태워 함정을 풀었어요.', good: true });
  }
  return push({ ...s, pendingTrap: false, skip: 1 }, { text: '함정에 묶였어요. 다음 턴은 쉬어요.', good: false });
}

export function rideLastTrain(s, idx, rng = Math.random) {
  if (!s.lastTrain) return s;
  const d = ((((idx - s.pos) * (s.dir || 1)) % N) + N) % N;
  const passed = passesStart(path(s.pos, d, s.dir || 1));
  let st = { ...s, lastTrain: false };
  if (passed) st = { ...st, tickets: st.tickets + RULES.passStart, laps: st.laps + 1 };
  return land(push(st, { text: `막차를 타고 ${jo(tilesOf(s)[idx].name, '으로/로')}!`, good: true }), idx, rng);
}


// 포획 결과: hits = 맞힌 횟수, used = 던진 부적 수
export function finishEncounter(s, { hits, used }) {
  const e = s.encounter;
  if (!e) return s;
  const ok = hits + (e.preset || 0) >= e.hits;
  const spent = Math.max(0, used - (e.mudang ? 2 : 0) - (e.thunder ? 1 : 0));
  let st = { ...s, encounter: null, talismans: Math.max(0, s.talismans - spent) };
  if (e.mudang) st = spendHelper(st, 'mudang');
  if (e.gold || e.thunder) st = { ...st, charms: { gold: (st.charms?.gold || 0) - (e.gold ? 1 : 0), thunder: (st.charms?.thunder || 0) - (e.thunder ? 1 : 0) } };
  if (e.dokkaebi) st = spendHelper(st, 'dokkaebi');
  const g = GHOST_BY_CODE[e.code];
  if (ok) {
    const tr = TIERS[e.boss ? MAX_TIER : (e.tier || tierOf(e.code))]; const reward = tr.reward;
    const combo = (st.combo || 0) + 1; const mult = comboMult(combo);
    const pts = Math.round((tr.points + (e.boss ? RULES.boss.points : 0)) * mult);
    st = { ...st, combo, caught: { ...st.caught, [e.code]: (st.caught[e.code] || 0) + 1 }, talismans: st.talismans + reward, points: (st.points || 0) + pts, earned: (st.earned || 0) + pts };
    if (e.boss) st = { ...st, bonus: (st.bonus || 0) + RULES.boss.treasure - (RIVAL.pts[e.rarity] || 1), bosses: { ...(st.bosses || {}), [lineOf(st)]: 'me' } };
    return checkOver(push(st, { text: e.boss ? `종점 보스 ${g.name} 퇴치! 보물 ${RULES.boss.treasure}점 · 퇴마 점수 +${pts}${mult > 1 ? ` (${combo}연속 콤보 ×${mult})` : ''} · 부적 +${reward}` : `${g.name} 포획! 퇴마 점수 +${pts}${mult > 1 ? ` (${combo}연속 콤보 ×${mult})` : ''} · 부적 +${reward}`, good: true, ghost: e.code, caught: true, rarity: e.rarity, boss: !!e.boss, points: pts, combo }));
  }
  return push({ ...st, combo: 0 }, { text: `${jo(g.name, '이/가')} 달아났어요.${(s.combo || 0) > 1 ? ' 콤보가 끊겼어요.' : ''}`, good: false, ghost: e.code });
}
export function skipEncounter(s) { return s.encounter ? push({ ...s, encounter: null, combo: 0 }, { text: '귀신을 그냥 보냈어요.' }) : s; }

// 부적이 바닥나면 본부에서 기본 부적을 다시 받을 수 있게 (막힘 방지)
export function ensurePlayable(s) {
  if (s.tickets <= 0 && !s.encounter) return push({ ...s, tickets: 3 }, { text: '승차권이 바닥나 본부에서 3장을 보내 줬어요.' });
  return s;
}


// ─── 행운 슬롯 ───
// 릴 세 개가 돌아요. 같은 그림 셋 = 대박, 둘 = 작은 상품, 저승사자 둘 이상 = 저승사자가 다가와요.
export const SLOT_SYMBOLS = {
  talisman: { name: '부적', weight: 3 },
  ticket: { name: '승차권', weight: 3 },
  dokkaebi: { name: '도깨비', weight: 2 },
  pouch: { name: '복주머니', weight: 1.5 },
  reaper: { name: '저승사자', weight: 1.4 },
  miss: { name: '꽝', weight: 2.2 },
};
const SLOT_KEYS = Object.keys(SLOT_SYMBOLS);
const SLOT_TOTAL = SLOT_KEYS.reduce((a, k) => a + SLOT_SYMBOLS[k].weight, 0);
/** 슬롯 릴 세 개 (다른 판의 슬롯도 같은 확률로 돌려요) */
export const rollReels = (rng = Math.random) => [reel(rng), reel(rng), reel(rng)];
function reel(rng) {
  let x = rng() * SLOT_TOTAL;
  for (const k of SLOT_KEYS) { x -= SLOT_SYMBOLS[k].weight; if (x < 0) return k; }
  return 'miss';
}
// 상품표 [셋일 때, 둘일 때]
export const SLOT_PRIZES = {
  talisman: [{ talismans: 5, text: '부적 대박! 부적 +5' }, { talismans: 2, text: '부적 +2' }],
  ticket: [{ tickets: 6, text: '승차권 대박! 승차권 +6' }, { tickets: 2, text: '승차권 +2' }],
  dokkaebi: [{ helpers: 2, text: '도깨비 대박! 도우미 카드 2장' }, { helpers: 1, text: '도우미 카드 1장' }],
  pouch: [{ bonus: 3, text: '복주머니 대박! 보물 점수 +3' }, { bonus: 1, text: '보물 점수 +1' }],
};

/** 슬롯머신 돌리기: { state, reels, prize } (reels 는 그림 이름 세 개) */
export function spinSlot(s, rng = Math.random) {
  if (!s.slot) throw new Error('행운 슬롯 칸이 아니에요');
  const reels = [reel(rng), reel(rng), reel(rng)];
  const count = (k) => reels.filter((x) => x === k).length;
  let st = { ...s, slot: false };
  let prize;
  if (count('reaper') >= 2) {
    // 저승사자가 다가와요 (바로 붙잡지는 않아요: 한 칸 뒤까지)
    const { dist, dir } = reaperGap(st);
    const steps = Math.max(0, Math.min(count('reaper') === 3 ? 6 : 3, dist - 1));
    const p = steps ? path(st.reaper ?? RULES.reaperStart, steps, dir) : [];
    if (p.length) st = { ...st, reaper: p[p.length - 1] };
    prize = { kind: 'reaper', jackpot: count('reaper') === 3, steps, text: steps ? `저승사자 ${count('reaper')}개! 저승사자가 ${steps}칸 다가왔어요.` : `저승사자 ${count('reaper')}개! 다행히 더 다가오지는 못했어요.` };
    return { state: push(st, { text: `행운 슬롯: ${prize.text}`, good: false, slot: reels }), reels, prize };
  }
  const best = ['pouch', 'dokkaebi', 'talisman', 'ticket'].find((k) => count(k) === 3) || ['pouch', 'dokkaebi', 'talisman', 'ticket'].find((k) => count(k) === 2);
  if (!best) {
    prize = { kind: 'miss', text: '꽝! 다음 슬롯을 노려 보세요.' };
    return { state: push(st, { text: `행운 슬롯: ${prize.text}`, slot: reels }), reels, prize };
  }
  const jackpot = count(best) === 3;
  const p = SLOT_PRIZES[best][jackpot ? 0 : 1];
  if (p.talismans) st = { ...st, talismans: st.talismans + p.talismans };
  if (p.tickets) st = { ...st, tickets: st.tickets + p.tickets };
  if (p.bonus) st = { ...st, bonus: (st.bonus || 0) + p.bonus };
  for (let i = 0; i < (p.helpers || 0); i += 1) st = giveHelper(st, rng);
  prize = { kind: best, jackpot, ...p };
  return { state: checkOver(push(st, { text: `행운 슬롯: ${p.text}`, good: true, slot: reels })), reels, prize };
}


// ─── 퇴마 상점 ───
/** 퇴마 점수로 물건 사기. slot 을 사면 바로 슬롯을 돌릴 차례가 돼요 */
export function buy(s, key, rng = Math.random) {
  const item = SHOP[key];
  if (!item) throw new Error('없는 물건이에요');
  if (s.over) throw new Error('대결이 끝났어요');
  if (key === 'slot' && (s.slot || s.encounter || s.pendingTrap)) throw new Error('지금 칸을 먼저 마무리하세요');
  if ((s.points || 0) < item.cost) throw new Error(`퇴마 점수가 모자라요 (${item.cost}점 필요)`);
  let st = { ...s, points: s.points - item.cost };
  if (key === 'ticket') st = { ...st, tickets: st.tickets + 1 };
  if (key === 'talisman') st = { ...st, talismans: st.talismans + 1 };
  if (key === 'helper') st = giveHelper(st, rng);
  if (key === 'slot') st = { ...st, slot: true };
  if (key === 'gold' || key === 'thunder') st = { ...st, charms: { gold: st.charms?.gold || 0, thunder: st.charms?.thunder || 0, [key]: (st.charms?.[key] || 0) + 1 } };
  const extra = key === 'helper' ? ` (${HELPERS[st.helpers[st.helpers.length - 1]].name})` : '';
  return push(st, { text: `상점에서 ${item.name}${extra}을(를) 샀어요. 퇴마 점수 -${item.cost}`, good: true, shop: key });
}

// ─── 환승역 갈아타기 ───
/** 지금 역에서 갈아탈 수 있는 노선 (그 노선 판에 같은 역이 있어야 해요) */
export function transferOptions(s) {
  const t = tilesOf(s)[s.pos];
  if (!t?.station || !canRoll(s).ok || s.hell > 0 || s.skip > 0) return [];
  return (t.lines || []).filter((id) => id !== s.line && LINES.some((l) => l.id === id))
    .map((id) => { const b = getBoard(id); return { line: id, name: b.name, short: b.short, color: b.color, to: b.tiles.findIndex((x) => x.station && x.name === t.name) }; })
    .filter((o) => o.to >= 0);
}
/** 다른 노선 판으로 갈아타기 (승차권 2장). AI와 저승사자도 같은 자리 그대로 따라와요 */
export function transfer(s, line) {
  const o = transferOptions(s).find((x) => x.line === line);
  if (!o) throw new Error('여기서는 그 노선으로 갈아탈 수 없어요');
  if (s.tickets < RULES.transferCost) throw new Error(`승차권이 ${RULES.transferCost}장 필요해요`);
  const st = { ...s, line, pos: o.to, taken: {}, tickets: s.tickets - RULES.transferCost };
  return push(st, { tile: o.to, text: `${tilesOf(s)[s.pos].name}역에서 ${jo(o.name, '으로/로')} 갈아탔어요. 승차권 -${RULES.transferCost}`, good: true, transfer: line });
}

// ─── 미니게임 (가위바위보 · 홀짝 · 야바위) ───
/** 미니게임 결과: win=true 면 상, false 면 부적 1장을 잃어요. 그냥 지나가면 skip=true */
export function finishMini(s, { win, skip = false } = {}) {
  if (!s.mini) return s;
  const key = s.mini.game; const name = gameInfo(key).name;
  if (skip) return push({ ...s, mini: null }, { text: `도깨비의 ${name} 판을 그냥 지나쳤어요.` });
  const p = MINI_PRIZE[key][win ? 'win' : 'lose'];
  const st = { ...s, mini: null, talismans: Math.max(0, s.talismans + (p.talismans || 0)), points: (s.points || 0) + (p.points || 0), earned: (s.earned || 0) + (p.points || 0) };
  return push(st, { text: win ? `${name}에서 도깨비를 이겼어요! ${prizeText(key, true)}` : `${name}에서 졌어요. ${prizeText(key, false)}`, good: !!win, miniResult: key, win: !!win });
}
