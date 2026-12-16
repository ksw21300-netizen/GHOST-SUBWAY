// 게임 규칙 (순수 함수). 상태는 그대로 두고 새 상태를 돌려줘요.
import { TILES, N, HELL, START, WANDERERS, GHOST_BY_CODE, shortcutAt, isTransfer } from './board.js';
import { PERSONAS, aiCatchChance } from './yut.js';
import { jo } from '../lib/josa.js';

export const RULES = {
  tickets: 10, talismans: 5, passStart: 2, rest: 1, hellTurns: 3, hellBail: 3, trapTalisman: 1, backSteps: 3,
  wanderChance: 0.25, maxDoubles: 3,
  turnCost: 1,            // 방향을 환승역이 아닌 곳에서 바꿀 때 승차권
  reaperStart: 26, reaperBonus: 1, reaperNight: 1, repelCost: 2,   // 저승사자: 주사위 1개 + 1칸 (자정~새벽 4시 +1)
  shortcutCost: 1, tunnelChance: 0.35,
  // 등급별: 맞혀야 하는 횟수, 던질 수 있는 부적 수, 잡으면 주는 부적
  catch: { common: { hits: 1, throws: 3, reward: 1 }, rare: { hits: 2, throws: 4, reward: 2 }, legend: { hits: 3, throws: 5, reward: 3 } },
};

export const HELPERS = {
  mudang: { name: '무녀', desc: '포획 때 부적을 두 장 더 던질 수 있어요' },
  monk: { name: '스님', desc: '함정에 걸려도 바로 풀려요' },
  dokkaebi: { name: '도깨비 친구', desc: '결계 한 겹을 먼저 쳐 두고 시작해요' },
  baksu: { name: '박수무당', desc: '저승 대기실에서 곧장 나와요' },
};
const HELPER_KEYS = Object.keys(HELPERS);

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
export const RIVAL_KEYS = Object.keys(PERSONAS);
/** 잡은 원귀 → 보물 점수 (보통 1 · 희귀 2 · 전설 3) */
export const score = (caught = {}) => Object.entries(caught).reduce((a, [c, n]) => a + (RIVAL.pts[GHOST_BY_CODE[c]?.rarity] || 1) * n, 0);

export function newGame({ persona = 'aggressive', rival = true } = {}) {
  return { pos: START, tickets: RULES.tickets, talismans: RULES.talismans, helpers: [], caught: {}, laps: 0, turn: 0,
    hell: 0, skip: 0, lastTrain: false, encounter: null, pendingTrap: false, log: [],
    dir: 1, reaper: RULES.reaperStart,
    rival: rival ? { persona, pos: RIVAL.start, caught: {}, skip: 0 } : null, taken: {}, over: null };
}

export function checkOver(st) {
  if (st.over || !st.rival) return st;
  const me = score(st.caught); const ai = score(st.rival.caught);
  if (me >= RIVAL.goal) return { ...st, over: { winner: 'me', me, ai } };
  if (ai >= RIVAL.goal) return { ...st, over: { winner: 'ai', me, ai } };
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
  const t = TILES[rv.pos];
  let ev;
  if (t.type === 'ghost' && !taken[rv.pos]) {
    const g = GHOST_BY_CODE[t.ghost];
    const chance = aiCatchChance[g.rarity] + (rv.persona === 'aggressive' ? 0.1 : rv.persona === 'careful' ? 0.05 : 0);
    if (rng() < chance) {
      rv.caught = { ...rv.caught, [t.ghost]: (rv.caught[t.ghost] || 0) + 1 };
      taken[rv.pos] = RIVAL.takenTurns;
      ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} ${t.name}역에서 ${jo(g.name, '을/를')} 잡아 갔어요. 한동안 그 역엔 떠돌이만 나와요.`, good: false, rival: true, rivalCatch: true, ghost: t.ghost };
    } else ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} ${t.name}역에서 ${jo(g.name, '을/를')} 놓쳤어요.`, good: true, rival: true };
  } else if (t.type === 'hellgo') {
    rv.skip = 2;
    ev = { tile: rv.pos, text: `AI ${jo(P.name, '이/가')} 지옥행에 걸려 두 턴 쉬어요.`, good: true, rival: true };
  } else ev = { tile: rv.pos, text: `AI ${P.name}: ${t.name}${t.station ? '역' : ''}까지 이동`, rival: true };
  const st = checkOver(push({ ...s, taken, rival: rv }, ev));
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
  if (s.encounter || s.pendingTrap) return { ok: false, why: '먼저 지금 칸을 마무리하세요' };
  if (s.lastTrain) return { ok: false, why: '막차: 갈 역을 고르세요' };
  if (s.tickets <= 0) return { ok: false, why: '승차권이 없어요' };
  return { ok: true };
}

export function makeEncounter(code, tileIndex, s) {
  const g = GHOST_BY_CODE[code];
  const r = RULES.catch[g.rarity];
  const bonus = s.helpers.includes('mudang') ? 2 : 0;
  const head = s.helpers.includes('dokkaebi') && r.hits > 1 ? 1 : 0;
  // 부적이 모자라도 최소 한 장은 던질 수 있어요
  const throws = Math.max(1, Math.min(r.throws, s.talismans)) + bonus;
  return { code, tile: tileIndex, rarity: g.rarity, hits: r.hits, preset: head, throws, mudang: bonus > 0, dokkaebi: head > 0 };
}

// 칸에 도착했을 때
export function land(s, idx, rng = Math.random) {
  const t = TILES[idx];
  let st = { ...s, pos: idx };
  const ev = { tile: idx, type: t.type, name: t.name };
  switch (t.type) {
    case 'ghost': {
      const gone = !!st.taken?.[idx];
      const code = gone || rng() < RULES.wanderChance ? WANDERERS[Math.floor(rng() * WANDERERS.length)] : t.ghost;
      st.encounter = makeEncounter(code, idx, st);
      return push(st, { ...ev, text: gone ? `상주 원귀는 AI가 잡아 갔고, 대신 ${GHOST_BY_CODE[code].name} 출몰!` : `${t.name}역에 ${GHOST_BY_CODE[code].name} 출몰!`, ghost: code });
    }
    case 'omen': {
      const o = OMENS[Math.floor(rng() * OMENS.length)];
      st = o.apply(st, rng);
      if (o.wander) st.encounter = makeEncounter(WANDERERS[Math.floor(rng() * WANDERERS.length)], idx, st);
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
  const free = isTransfer(s.pos);
  if (!free && s.tickets < RULES.turnCost + 1) throw new Error('방향을 바꿀 승차권이 모자라요');
  const st = { ...s, dir, tickets: free ? s.tickets : s.tickets - RULES.turnCost };
  return push(st, { text: `${dir === 1 ? '외선순환(시계 방향)' : '내선순환(반시계 방향)'}으로 갈아탔어요${free ? '' : '. 승차권 -1'}` });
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
  const st = push({ ...s, pos: HELL, hell: RULES.hellTurns, encounter: null, pendingTrap: false, lastTrain: false, reaper: (HELL + N / 2) % N },
    { text: '저승사자에게 붙잡혔어요! 저승 대기실로 끌려갑니다.', good: false, reaper: 'caught' });
  return { state: st, path: p, speed, caught: true };
}

/** 환승 지름길: 고리를 가로질러 반대편 환승역으로 (승차권 1장). 터널에서 원귀를 만날 수도 있어요. */
export function canShortcut(s) {
  const sc = shortcutAt(s.pos);
  if (!sc) return null;
  if (s.encounter || s.pendingTrap || s.lastTrain || s.hell > 0 || s.skip > 0) return null;
  if (s.tickets < RULES.shortcutCost) return null;
  return sc;
}
export function rideShortcut(s, rng = Math.random, opts = {}) {
  const sc = canShortcut(s);
  if (!sc) throw new Error('여기서는 지름길을 탈 수 없어요');
  let st = push({ ...s, tickets: s.tickets - RULES.shortcutCost, turn: s.turn + 1 }, { text: `${sc.line}호선 지름길로 ${TILES[sc.to].name}까지 건너가요.` });
  if (rng() < RULES.tunnelChance) {
    const code = WANDERERS[Math.floor(rng() * WANDERERS.length)];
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
  let st = { ...s, tickets: s.tickets - 1, turn: s.turn + 1 };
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
  return land(push(st, { text: `막차를 타고 ${jo(TILES[idx].name, '으로/로')}!`, good: true }), idx, rng);
}


// 포획 결과: hits = 맞힌 횟수, used = 던진 부적 수
export function finishEncounter(s, { hits, used }) {
  const e = s.encounter;
  if (!e) return s;
  const ok = hits + (e.preset || 0) >= e.hits;
  const spent = Math.max(0, used - (e.mudang ? 2 : 0));
  let st = { ...s, encounter: null, talismans: Math.max(0, s.talismans - spent) };
  if (e.mudang) st = spendHelper(st, 'mudang');
  if (e.dokkaebi) st = spendHelper(st, 'dokkaebi');
  const g = GHOST_BY_CODE[e.code];
  if (ok) {
    const reward = RULES.catch[e.rarity].reward;
    st = { ...st, caught: { ...st.caught, [e.code]: (st.caught[e.code] || 0) + 1 }, talismans: st.talismans + reward };
    return checkOver(push(st, { text: `${g.name} 포획! 부적 +${reward}`, good: true, ghost: e.code, caught: true }));
  }
  return push(st, { text: `${jo(g.name, '이/가')} 달아났어요.`, good: false, ghost: e.code });
}
export function skipEncounter(s) { return s.encounter ? push({ ...s, encounter: null }, { text: '귀신을 그냥 보냈어요.' }) : s; }

// 부적이 바닥나면 본부에서 기본 부적을 다시 받을 수 있게 (막힘 방지)
export function ensurePlayable(s) {
  if (s.tickets <= 0 && !s.encounter) return push({ ...s, tickets: 3 }, { text: '승차권이 바닥나 본부에서 3장을 보내 줬어요.' });
  return s;
}
