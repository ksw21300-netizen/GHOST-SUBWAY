// 보스 결투: 최종 보스 10마리와 대마왕은 부적을 던지는 대신 손가락으로 직접 싸워요.
// 보스 체력을 0으로 만들고 봉인 문양을 따라 그리면 포획, 내 기력이 0이 되면 패배예요.
//
// 좌표: 보스 그림 상자(가로 720 × 세로 964 비율) 안에서 x, y 를 0~1 로 써요 (y 는 아래로 갈수록 커요).
// 화면 쪽(components/BossDuel.jsx)이 손가락 위치를 이 좌표로 바꿔 act() 에 넘겨요.
// tick() 과 act() 는 상태를 바로 고치고, 화면에 보여 줄 일(피해 숫자·소리)은 s.ev 에 쌓아요.

import { TOOLS } from './tools.js';
import { jo } from '../lib/josa.js';

const ASPECT = 964 / 720; // 세로가 가로보다 이만큼 길어요 (거리 계산용)

/** 퇴마 도구가 결투에서 하는 일 (결투에 들고 갈 도구는 3개까지, 들고 가면 하나씩 없어지고 결투 내내 쿨타임마다 써요) */
export const DUEL_TOOLS = {
  bell: { gesture: '길게 눌렀다 떼기', does: '방울 충격파 — 큰 피해 + 1.5초 기절', cd: 7 },
  salt: { gesture: '동그라미 그리기', does: '소금 결계 — 원 안의 보스가 5초 동안 계속 피해', cd: 10 },
  beans: { gesture: '톡톡 치기', does: '붉은 팥 — 톡톡 치기 피해 1.6배' },
  cross: { gesture: '막기 버튼', does: '은 십자가 — 막기가 더 쉽고 되받아치기 2배' },
  geumjul: { gesture: '두 손가락 벌리기', does: '금줄 — 3초 동안 묶어 공격을 멈춰요', cd: 12 },
  peach: { gesture: '늘 켜짐', does: '동도지 — 모든 공격 1.2배' },
  mirror: { gesture: '늘 켜짐', does: '명두 — 받은 피해의 30%를 되돌려요, 염라대왕의 업경도 막아요' },
  holy: { gesture: '휴대폰 흔들기', does: '성수 — 6초 동안 화상 피해, 불길도 꺼요', cd: 12 },
  mugwort: { gesture: '휴대폰 흔들기', does: '쑥향 — 내 기력 25 회복', cd: 14 },
  sinkal: { gesture: '긋기', does: '신칼 — 베기 피해 1.6배, 부위를 더 빨리 부숴요', cd: 0 },
  devil: { gesture: '필살기 버튼', does: '악마의 부적 — 10초 동안 보스가 얼어붙고 피해 2배 (한 번)' },
};

// 보스마다 다른 싸움 방식
//  parts: 먼저 부숴야 하는 부위 (다 부수기 전에는 몸통 피해가 15%만 들어가요)
//  special: 그 보스만의 패턴
export const DUEL_BOSSES = {
  dmk: {
    name: '대마왕', hp: 3200, atk: 17, every: [2.4, 1.9, 1.5], special: 'arms',
    rule: '네 개의 팔을 하나씩 베어 부러뜨리세요. 팔이 남아 있으면 몸통에는 피해가 거의 안 들어가요. 팔이 부러질수록 공격이 약해져요.',
    parts: [['al', '왼쪽 바깥 팔', 0.13, 0.56], ['ai', '왼쪽 안 팔', 0.28, 0.6], ['bi', '오른쪽 안 팔', 0.67, 0.56], ['bl', '오른쪽 바깥 팔', 0.86, 0.58]], partHp: 380, partR: 0.1,
  },
  g018: { name: '구미호', hp: 1700, atk: 13, every: [2.8, 2.3, 1.9], special: 'decoy', rule: '아홉 분신이 나타나면 그림자가 있는 진짜를 찾아 치세요. 가짜를 치면 구미호가 기운을 되찾아요.' },
  g077: { name: '불가사리', hp: 1500, atk: 15, every: [2.9, 2.4, 2.0], special: 'iron', rule: '쇠를 먹는 짐승이라 베면(긋기) 오히려 회복해요. 톡톡 치기·소금·성수·방울로 싸우세요.' },
  g118: { name: '염라대왕', hp: 1700, atk: 14, every: [2.8, 2.3, 1.9], special: 'mirror', rule: '업경(거울)이 빛나는 동안 공격하면 그 피해가 나에게 돌아와요. 거울이 닫혔을 때만 공격하세요. 명두가 있으면 막을 수 있어요.' },
  g130: { name: '이무기', hp: 1700, atk: 14, every: [2.3, 1.9, 1.5], special: 'wave', rule: '왼쪽·오른쪽으로 물결이 밀려와요. 빨간 쪽의 반대편으로 손가락을 그어 피하세요. 물속에 잠기면 공격이 안 들어가요.' },
  g087: {
    name: '삼두구미', hp: 1700, atk: 14, every: [2.7, 2.2, 1.8], special: 'heads',
    rule: '세 머리를 모두 부숴야 몸통에 피해가 들어가요. 머리가 줄수록 공격도 줄어요.',
    parts: [['h1', '왼쪽 머리', 0.16, 0.45], ['h2', '가운데 머리', 0.28, 0.42], ['h3', '오른쪽 머리', 0.41, 0.41]], partHp: 280, partR: 0.075,
  },
  g152: {
    name: '지하국대적', hp: 1800, atk: 13, every: [2.6, 2.1, 1.7], special: 'hydra',
    rule: '아홉 머리를 모두 부숴야 해요. 부순 머리는 9초 뒤 다시 자라니 빠르게 몰아치세요. 성수의 화상은 다시 자라는 것을 늦춰요.',
    parts: [['h1', '머리 1', 0.33, 0.33], ['h2', '머리 2', 0.53, 0.3], ['h3', '머리 3', 0.72, 0.35], ['h4', '머리 4', 0.24, 0.45], ['h5', '머리 5', 0.45, 0.42], ['h6', '머리 6', 0.65, 0.43], ['h7', '머리 7', 0.82, 0.47], ['h8', '머리 8', 0.3, 0.56], ['h9', '머리 9', 0.62, 0.56]], partHp: 110, partR: 0.07,
  },
  g103: { name: '시왕', hp: 1700, atk: 14, every: [2.8, 2.3, 1.9], special: 'judges', rule: '체력이 75%·50%·25%가 될 때마다 심판의 인(도장)이 보호막을 쳐요. 5초 안에 15번 톡톡 쳐서 깨세요. 못 깨면 시왕이 회복해요.' },
  g002: { name: '강철이', hp: 1700, atk: 14, every: [2.7, 2.2, 1.8], special: 'fire', rule: '바닥에 불길이 번져요. 불길을 건드리면 내가 데어요. 성수를 흔들면 불이 꺼지고, 막판의 열기는 쑥향이 막아 줘요.' },
  g088: { name: '삼두일족응', hp: 1600, atk: 15, every: [2.6, 2.1, 1.7], special: 'flier', rule: '빠르게 날아다녀요. 하늘에서 내리꽂을 때 줄어드는 원이 다 줄어드는 순간 그 원을 치면 되받아쳐요.' },
  g042: { name: '단피몽두', hp: 1600, atk: 14, every: [2.8, 2.3, 1.9], special: 'fade', rule: '어둠 속으로 사라지면 공격이 안 들어가요. 길게 눌렀다 떼면 등불이 켜져 3초 동안 모습이 드러나요.' },
};
export const DUEL_CODES = Object.keys(DUEL_BOSSES);
/** 싸움 방식 이름 */
export const STYLE_NAME = { arms: '부위 파괴', decoy: '분신 찾기', iron: '베기 금지', mirror: '업경 반사', wave: '물결 피하기', heads: '세 머리 부수기', hydra: '다시 자라는 머리', judges: '심판의 인', fire: '불길 피하기', flier: '내리꽂기 되받아치기', fade: '어둠 속 등불' };
export const isDuelBoss = (code) => code in DUEL_BOSSES;

/** 봉인 문양: 보스 체력이 0이 되면 이 점들을 차례로 지나도록 따라 그려요 (0~1 화면 좌표) */
export const SEAL_PATTERNS = [
  [[0.2, 0.25], [0.8, 0.25], [0.8, 0.5], [0.2, 0.5], [0.2, 0.75], [0.8, 0.75]], // ㄹ 모양
  [[0.5, 0.15], [0.5, 0.85], [0.2, 0.5], [0.8, 0.5]],                           // 십자 획
  [[0.2, 0.2], [0.5, 0.5], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]],                 // 번개 획
];

const PHASE_AT = [0.6, 0.3]; // 체력 60%·30% 아래로 내려가면 2단계(분노)·3단계(광폭)
const PLAYER_HP = 100;
const GUARD_CD = 1.1;
const TAP_GAP = 0.11;   // 톡톡 치기는 1초에 9번까지
const SLASH_GAP = 0.38; // 긋기는 1초에 2~3번까지 (그 사이 긋기는 피하기로만 쳐요)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * ASPECT);
function segDist(px, py, x1, y1, x2, y2) {
  const ax = x1, ay = y1 * ASPECT, bx = x2, by = y2 * ASPECT, qx = px, qy = py * ASPECT;
  const dx = bx - ax, dy = by - ay; const L = dx * dx + dy * dy;
  const k = L ? clamp(((qx - ax) * dx + (qy - ay) * dy) / L, 0, 1) : 0;
  return Math.hypot(qx - (ax + k * dx), qy - (ay + k * dy));
}

/** 새 결투. tools: 들고 간 도구, preset: 마블 판의 도우미(도깨비·금부적)가 미리 깎아 둔 몫 */
export function newDuel(code, { tools = [], preset = 0, rng = Math.random } = {}) {
  const cfg = DUEL_BOSSES[code];
  if (!cfg) throw new Error(`결투 보스가 아니에요: ${code}`);
  const maxHp = cfg.hp;
  const parts = (cfg.parts || []).map(([id, name, x, y]) => ({ id, name, x, y, r: cfg.partR, hp: cfg.partHp, max: cfg.partHp, broken: false, regrowAt: 0 }));
  const s = {
    code, cfg, rng, t: 0, status: 'fight', phase: 1,
    maxHp, hp: Math.round(maxHp * (1 - Math.min(0.4, 0.08 * preset))), php: PLAYER_HP, pmax: PLAYER_HP,
    parts, tools: [...new Set(tools)].filter((k) => k in DUEL_TOOLS), cool: {}, guardAt: -99, guardReady: 0,
    attack: null, nextAttack: 2.2, lastTap: -9, lastSlash: -9, combo: 0, maxCombo: 0, lastHit: -9, hits: 0, taken: 0, dealt: 0,
    stun: 0, bind: 0, freeze: 0, devilUsed: false, burn: 0, zones: [], weak: null, nextWeak: 4,
    pos: { x: 0, y: 0, tx: 0, ty: 0 }, // 보스가 움직이는 만큼 (삼두일족응)
    sp: {}, ev: [], seal: null,
  };
  initSpecial(s);
  return s;
}

const has = (s, k) => s.tools.includes(k);
const ev = (s, e) => { s.ev.push({ t: s.t, ...e }); if (s.ev.length > 60) s.ev.shift(); };
const held = (s) => s.t < s.freeze || s.t < s.bind || s.t < s.stun; // 보스가 공격하지 못하는 동안
export const remaining = (s, until) => Math.max(0, until - s.t);
export const coolLeft = (s, k) => Math.max(0, (s.cool[k] || 0) - s.t);
export const partsLeft = (s) => s.parts.filter((p) => !p.broken).length;
export const gated = (s) => s.parts.length > 0 && partsLeft(s) > 0;

function initSpecial(s) {
  const sp = s.sp;
  switch (s.cfg.special) {
    case 'decoy': sp.nextDecoy = 6; sp.decoys = null; break;
    case 'mirror': sp.open = false; sp.flip = 3.5; break;
    case 'wave': sp.nextDive = 10; sp.under = 0; break;
    case 'judges': sp.marks = [0.75, 0.5, 0.25]; sp.shield = null; break;
    case 'fire': sp.nextFire = 4; sp.fires = []; break;
    case 'flier': sp.nextMove = 0; break;
    case 'fade': sp.hidden = false; sp.flip = 4; sp.lit = 0; break;
    default: break;
  }
}

// ─── 보스 쪽 시간 흐름 ───
export function tick(s, dt) {
  if (s.status !== 'fight') return s;
  dt = Math.min(dt, 0.1);
  s.t += dt;
  const ph = s.hp / s.maxHp > PHASE_AT[0] ? 1 : s.hp / s.maxHp > PHASE_AT[1] ? 2 : 3;
  if (ph !== s.phase) { s.phase = ph; ev(s, { k: 'phase', n: ph }); }

  // 화상·소금 결계
  if (s.t < s.burn) hurtBoss(s, 8 * dt, { kind: 'burn', quiet: true });
  s.zones = s.zones.filter((z) => z.until > s.t);
  for (const z of s.zones) {
    const inPart = s.parts.find((p) => !p.broken && dist(p.x + s.pos.x, p.y + s.pos.y, z.x, z.y) < z.r + p.r);
    hurtBoss(s, 12 * dt, { kind: 'salt', part: inPart, quiet: true });
  }
  // 다시 자라는 머리 (지하국대적)
  for (const p of s.parts) {
    if (p.broken && p.regrowAt && s.t >= p.regrowAt && partsLeft(s) > 0) {
      if (s.t < s.burn) { p.regrowAt = s.burn + 1; continue; }
      p.broken = false; p.hp = p.max; p.regrowAt = 0; ev(s, { k: 'regrow', part: p.id, text: `${jo(p.name, '이/가')} 다시 자랐어요!` });
    }
  }
  // 약점: 잠깐 빛나는 곳을 치면 3배
  if (s.weak && s.t > s.weak.until) s.weak = null;
  if (!s.weak && s.t >= s.nextWeak) {
    const live = s.parts.filter((p) => !p.broken);
    const at = live.length ? live[Math.floor(s.rng() * live.length)] : { x: 0.35 + s.rng() * 0.3, y: 0.22 + s.rng() * 0.3 };
    s.weak = { x: at.x, y: at.y, until: s.t + 1.7 }; s.nextWeak = s.t + 5 + s.rng() * 2.5;
    ev(s, { k: 'weak' });
  }
  if (s.t - s.lastHit > 1.6) s.combo = 0;

  tickSpecial(s, dt);

  // 공격: 예고 → 떨어짐
  if (held(s)) {
    if (s.attack) { ev(s, { k: 'cancel' }); s.attack = null; }
    s.nextAttack = Math.max(s.nextAttack, Math.max(s.freeze, s.bind, s.stun) + 0.8);
  } else if (!s.attack && s.t >= s.nextAttack) {
    s.attack = makeAttack(s);
    ev(s, { k: 'warn', kind: s.attack.kind, side: s.attack.side });
  } else if (s.attack && s.t >= s.attack.at) {
    resolveAttack(s);
  }
  checkEnd(s);
  return s;
}

function attackGap(s) {
  const base = s.cfg.every[s.phase - 1];
  // 부위가 부서질수록 덜 자주 공격해요 (대마왕 팔·삼두구미 머리)
  const fewer = s.parts.length && s.cfg.special !== 'hydra' ? 1 + 0.6 * (s.parts.length - partsLeft(s)) / s.parts.length : 1;
  return base * fewer;
}
function makeAttack(s) {
  const warn = [1.3, 1.1, 0.9][s.phase - 1];
  const sp = s.cfg.special; const r = s.rng();
  let kind = 'side';
  if (sp === 'flier' && r < 0.55) kind = 'dive';
  else if ((s.phase === 3 && r < 0.3) || (sp === 'arms' && !gated(s) && r < 0.45)) kind = 'full';
  else if (sp !== 'wave' && r > 0.82) kind = 'full';
  let side = s.rng() < 0.5 ? 'L' : 'R';
  // 대마왕: 남은 팔이 있는 쪽에서 휩쓸어요
  if (sp === 'arms' && kind === 'side') {
    const L = s.parts.filter((p) => !p.broken && p.x < 0.5).length; const R = s.parts.filter((p) => !p.broken && p.x >= 0.5).length;
    if (L && !R) side = 'L'; else if (R && !L) side = 'R';
  }
  const a = { kind, side, warn: s.t, at: s.t + warn, dmg: Math.round(s.cfg.atk * [1, 1.2, 1.45][s.phase - 1] * (kind === 'full' ? 1.25 : 1)), dodged: false };
  if (kind === 'dive') { a.x = 0.25 + s.rng() * 0.5; a.y = 0.35 + s.rng() * 0.35; a.at = s.t + warn + 0.3; }
  return a;
}
function resolveAttack(s) {
  const a = s.attack; s.attack = null;
  s.nextAttack = s.t + attackGap(s) * (0.8 + s.rng() * 0.4);
  if (a.kind === 'side' && a.dodged) { ev(s, { k: 'dodged' }); return; }
  const win = has(s, 'cross') ? 0.5 : 0.32;
  const g = a.at - s.guardAt;
  if (g >= 0 && g <= win) {
    const counter = has(s, 'cross') ? 80 : 40;
    ev(s, { k: 'parry', text: '완벽한 막기! 되받아쳐요' });
    hurtBoss(s, counter, { kind: 'parry', crit: true });
    return;
  }
  let dmg = a.dmg;
  if (g >= 0 && g <= 1.0) { dmg = Math.round(dmg * 0.5); ev(s, { k: 'guard', text: '막았어요 (피해 절반)' }); }
  hurtPlayer(s, dmg, a.kind);
}

function hurtPlayer(s, n, why) {
  if (n <= 0 || s.status !== 'fight') return;
  s.php = Math.max(0, s.php - n); s.taken += n; s.combo = 0;
  ev(s, { k: 'ouch', n, why });
  if (has(s, 'mirror') && why !== 'heat' && why !== 'fire') hurtBoss(s, Math.round(n * 0.3), { kind: 'mirror' });
}

function tickSpecial(s, dt) {
  const sp = s.sp; const frozen = s.t < s.freeze;
  switch (s.cfg.special) {
    case 'decoy':
      if (sp.decoys && s.t > sp.decoys.until) { sp.decoys = null; ev(s, { k: 'info', text: '분신이 사라졌어요.' }); }
      if (!sp.decoys && !frozen && s.t >= sp.nextDecoy) {
        const pts = []; for (let i = 0; i < 9; i += 1) pts.push({ x: 0.15 + (i % 3) * 0.35, y: 0.2 + Math.floor(i / 3) * 0.3, alive: true });
        sp.decoys = { pts, real: Math.floor(s.rng() * 9), until: s.t + 5 }; sp.nextDecoy = s.t + [9, 7.5, 6][s.phase - 1];
        ev(s, { k: 'info', text: '아홉 분신! 그림자가 있는 진짜를 찾으세요.' });
      }
      break;
    case 'mirror':
      if (frozen) { sp.open = false; break; }
      if (s.t >= sp.flip) { sp.open = !sp.open; sp.flip = s.t + (sp.open ? [3, 3.5, 4][s.phase - 1] : 3.4); ev(s, { k: 'info', text: sp.open ? '업경이 빛나요! 지금 치면 나에게 돌아와요.' : '업경이 닫혔어요. 지금이에요!' }); }
      break;
    case 'wave':
      if (s.t < sp.under) break;
      if (!frozen && s.t >= sp.nextDive) { sp.under = s.t + 2.5; sp.nextDive = s.t + 11; ev(s, { k: 'info', text: '이무기가 물속으로 잠겼어요.' }); }
      break;
    case 'judges':
      if (sp.shield && s.t > sp.shield.until) {
        const heal = Math.round(s.maxHp * 0.1); s.hp = Math.min(s.maxHp, s.hp + heal); sp.shield = null;
        ev(s, { k: 'heal', n: heal, text: '심판의 인을 깨지 못해 시왕이 회복했어요.' });
      }
      break;
    case 'fire':
      sp.fires = sp.fires.filter((f) => f.until > s.t);
      if (!frozen && s.t >= sp.nextFire) {
        sp.fires.push({ x: 0.15 + s.rng() * 0.7, y: 0.3 + s.rng() * 0.6, r: 0.13, until: s.t + 6 });
        sp.nextFire = s.t + [6, 4.5, 3.5][s.phase - 1];
      }
      if (s.phase === 3 && !has(s, 'mugwort')) { sp.heat = (sp.heat || 0) + dt; if (sp.heat >= 1) { sp.heat -= 1; hurtPlayer(s, 1, 'heat'); } }
      break;
    case 'flier':
      if (frozen || s.t < s.bind) break;
      if (s.t >= sp.nextMove) { s.pos.tx = (s.rng() - 0.5) * 0.4; s.pos.ty = (s.rng() - 0.5) * 0.2; sp.nextMove = s.t + [1.6, 1.2, 0.9][s.phase - 1]; }
      s.pos.x += (s.pos.tx - s.pos.x) * Math.min(1, dt * 4); s.pos.y += (s.pos.ty - s.pos.y) * Math.min(1, dt * 4);
      break;
    case 'fade':
      if (frozen || s.t < sp.lit) { sp.hidden = false; break; }
      if (s.t >= sp.flip) { sp.hidden = !sp.hidden; sp.flip = s.t + (sp.hidden ? 2.6 : 3.2); if (sp.hidden) ev(s, { k: 'info', text: '단피몽두가 어둠 속으로 사라졌어요. 길게 눌러 등불을 켜세요.' }); }
      break;
    default: break;
  }
}

/** 보스에게 피해. 막히면 0을 돌려줘요 */
function hurtBoss(s, amt, { kind = 'tap', part = null, crit = false, x, y, quiet = false } = {}) {
  if (s.status !== 'fight' || amt <= 0) return 0;
  const sp = s.sp;
  const frozen = s.t < s.freeze;
  if (kind !== 'parry' && kind !== 'mirror') {
    if (s.cfg.special === 'judges' && sp.shield) { if (!quiet) ev(s, { k: 'blocked', text: '심판의 인이 막아요! 톡톡 15번!' }); return 0; }
    if (s.cfg.special === 'wave' && s.t < sp.under) { if (!quiet) ev(s, { k: 'blocked', text: '물속이라 닿지 않아요.' }); return 0; }
    if (s.cfg.special === 'fade' && sp.hidden) { if (!quiet) ev(s, { k: 'blocked', text: '보이지 않아요. 길게 눌러 등불을!' }); return 0; }
    if (s.cfg.special === 'mirror' && sp.open && !frozen) {
      if (has(s, 'mirror')) amt *= 0.5;
      else { if (!quiet) { ev(s, { k: 'reflect', text: '업경이 되돌려요!' }); hurtPlayer(s, Math.max(1, Math.round(amt * 0.4)), 'reflect'); } return 0; }
    }
  }
  if (frozen) amt *= 2;
  if (has(s, 'peach')) amt *= 1.2;
  if (part && !part.broken) {
    part.hp -= amt;
    if (part.hp <= 0) {
      part.broken = true; part.hp = 0;
      if (s.cfg.special === 'hydra') part.regrowAt = s.t + 9;
      ev(s, { k: 'break', part: part.id, text: `${jo(part.name, '을/를')} 부쉈어요!${partsLeft(s) === 0 ? ' 몸통이 드러났어요!' : ''}` });
    }
    amt *= 0.6;
  } else if (gated(s) && kind !== 'parry' && kind !== 'mirror') {
    amt *= 0.15;
    if (!quiet) ev(s, { k: 'blocked', text: s.cfg.special === 'arms' ? '팔이 막아요! 팔부터 베세요.' : '머리부터 부숴야 해요!' });
  }
  const before = s.hp;
  s.hp = Math.max(0, s.hp - amt); s.dealt += before - s.hp;
  if (!quiet) ev(s, { k: 'dmg', n: Math.max(1, Math.round(amt)), crit, x, y });
  // 시왕: 75%·50%·25% 에서 심판의 인
  if (s.cfg.special === 'judges' && s.hp > 0) {
    const m = sp.marks.find((v) => before / s.maxHp > v && s.hp / s.maxHp <= v);
    if (m) { sp.marks = sp.marks.filter((v) => v !== m); s.hp = Math.max(s.hp, Math.round(s.maxHp * m)); sp.shield = { need: 15, got: 0, until: s.t + 5 }; ev(s, { k: 'info', text: '심판의 인! 5초 안에 15번 톡톡 치세요.' }); }
  }
  return amt;
}
function scoreHit(s) {
  s.combo += 1; s.maxCombo = Math.max(s.maxCombo, s.combo); s.lastHit = s.t; s.hits += 1;
  return 1 + Math.min(s.combo, 20) / 40; // 연속 공격(콤보)일수록 최대 1.5배
}

/** 그 자리에 무엇이 있나: 부위 / 몸통 / 없음 */
export function hitTest(s, x, y) {
  const px = x - s.pos.x; const py = y - s.pos.y;
  const part = s.parts.find((p) => !p.broken && dist(p.x, p.y, px, py) < p.r);
  if (part) return { part };
  if (px > 0.1 && px < 0.9 && py > 0.08 && py < 0.97) return { body: true };
  return null;
}
function touchFire(s, x, y) {
  if (s.cfg.special !== 'fire') return false;
  const f = s.sp.fires.find((z) => dist(z.x, z.y, x, y) < z.r);
  if (f) { hurtPlayer(s, 3, 'fire'); ev(s, { k: 'info', text: '앗 뜨거! 불길을 피하세요.' }); }
  return !!f;
}

// ─── 신비의 물약: 기력 다시 채우기 ───
/** 물약을 마셔요. 기력이 가득하면 마시지 않고 false (물약이 헛되이 없어지지 않게) */
export function drink(s, heal) {
  if (s.status !== 'fight' || !(heal > 0)) return false;
  if (s.php >= s.pmax) { ev(s, { k: 'info', text: '기력이 가득해요. 물약은 아껴 두세요.' }); return false; }
  const before = s.php; s.php = Math.min(s.pmax, s.php + heal);
  ev(s, { k: 'heal-me', n: Math.round(s.php - before), text: `신비의 물약! 기력이 ${Math.round(s.php - before)} 차올랐어요.` });
  return true;
}

// ─── 결투 중에 꺼내는 퇴마 도구 (기력 막대 아래 도구 줄) ───
export const MAX_DUEL_TOOLS = 3;
/** 도구를 새로 꺼낼 수 있는지 */
export const canEquip = (s, k) => s.status === 'fight' && k in DUEL_TOOLS && !has(s, k) && s.tools.length < MAX_DUEL_TOOLS;
/** 결투 중에 도구 하나를 꺼내요 (상점에서 산 것을 하나 써요). 꺼낸 도구는 결투가 끝날 때까지 켜져 있어요 */
export function equip(s, k) {
  if (!canEquip(s, k)) return false;
  s.tools.push(k);
  ev(s, { k: 'info', text: `${jo(TOOLS[k].name, '을/를')} 꺼냈어요! ${DUEL_TOOLS[k].does.split(' — ')[1] || ''}` });
  return true;
}
// 도구 칸을 눌러 바로 쓰는 도구 (나머지는 늘 켜져 있거나 손동작으로 써요)
export const BUTTON_TOOLS = new Set(['bell', 'salt', 'geumjul', 'holy', 'mugwort', 'devil']);
/** 도구 칸을 눌러 도구를 써요: 방울은 충격파, 소금은 보스 둘레에 결계, 금줄은 묶기, 성수·쑥향, 악마의 부적 */
export function fireTool(s, k) {
  if (s.status !== 'fight' || !has(s, k)) return s;
  const cx = 0.5 + s.pos.x; const cy = 0.48 + s.pos.y;
  switch (k) {
    case 'bell':
      if (coolLeft(s, 'bell') > 0) { ev(s, { k: 'info', text: `방울은 ${Math.ceil(coolLeft(s, 'bell'))}초 뒤에 다시 울려요.` }); return s; }
      return hold(s, { ms: 1500, x: cx, y: cy });
    case 'salt': return circle(s, { x: cx, y: cy, r: 0.3 });
    case 'geumjul': return pinch(s);
    case 'holy': if (!castHoly(s)) ev(s, { k: 'info', text: '성수는 아직 다시 쓸 수 없어요.' }); return s;
    case 'mugwort': if (!castMugwort(s)) ev(s, { k: 'info', text: '쑥향은 아직 다시 쓸 수 없어요.' }); return s;
    case 'devil': return act(s, { type: 'devil' });
    default: ev(s, { k: 'info', text: `${TOOLS[k].name}: ${DUEL_TOOLS[k].gesture === '늘 켜짐' ? '늘 켜져 있어요' : `${jo(DUEL_TOOLS[k].gesture, '으로/로')} 써요`}.` }); return s;
  }
}

// ─── 퇴마사의 터치 ───
export function act(s, a) {
  if (s.status !== 'fight') return s;
  switch (a.type) {
    case 'tap': return tap(s, a.x, a.y);
    case 'slash': return slash(s, a);
    case 'hold': return hold(s, a);
    case 'circle': return circle(s, a);
    case 'pinch': return pinch(s);
    case 'shake': return shake(s);
    case 'guard':
      if (s.t < s.guardReady) return s;
      s.guardAt = s.t; s.guardReady = s.t + GUARD_CD; ev(s, { k: 'guarding' }); return s;
    case 'devil':
      if (!has(s, 'devil') || s.devilUsed) return s;
      s.devilUsed = true; s.freeze = s.t + 10; ev(s, { k: 'devil', text: '악마의 부적! 10초 동안 얼어붙어요 (피해 2배)' }); return s;
    default: return s;
  }
}

function tap(s, x, y) {
  const sp = s.sp;
  if (touchFire(s, x, y)) return s;
  // 시왕의 심판의 인: 어디든 톡톡
  if (s.cfg.special === 'judges' && sp.shield) {
    sp.shield.got += 1; ev(s, { k: 'stamp', n: sp.shield.got });
    if (sp.shield.got >= sp.shield.need) { sp.shield = null; s.stun = s.t + 2; ev(s, { k: 'break', text: '심판의 인이 깨졌어요! 시왕이 휘청여요.' }); }
    return s;
  }
  // 삼두일족응이 내리꽂을 때 원을 치면 되받아치기
  const at = s.attack;
  if (at && at.kind === 'dive' && s.t >= at.at - 0.6 && dist(at.x, at.y, x, y) < 0.14) {
    s.attack = null; s.nextAttack = s.t + attackGap(s);
    ev(s, { k: 'parry', text: '되받아치기!' }); hurtBoss(s, 70, { kind: 'parry', crit: true, x, y }); scoreHit(s);
    return s;
  }
  // 구미호의 분신
  if (sp.decoys) {
    const d = sp.decoys; const i = d.pts.findIndex((p) => p.alive && dist(p.x, p.y, x, y) < 0.12);
    if (i < 0) { ev(s, { k: 'miss', x, y }); return s; }
    if (i !== d.real) {
      d.pts[i].alive = false; const heal = Math.round(s.maxHp * 0.02); s.hp = Math.min(s.maxHp, s.hp + heal);
      ev(s, { k: 'heal', n: heal, text: '가짜예요! 구미호가 웃어요.' }); s.combo = 0; return s;
    }
    sp.decoys = null; ev(s, { k: 'info', text: '진짜를 찾았어요!' });
    hurtBoss(s, 60 * scoreHit(s), { kind: 'tap', crit: true, x, y });
    return s;
  }
  const h = hitTest(s, x, y);
  if (!h) { ev(s, { k: 'miss', x, y }); return s; }
  if (s.t - s.lastTap < TAP_GAP) return s; // 너무 빠른 연타는 한 번으로
  s.lastTap = s.t;
  let dmg = (has(s, 'beans') ? 4 : 2.5) * scoreHit(s); let crit = false;
  if (s.weak && dist(s.weak.x + s.pos.x, s.weak.y + s.pos.y, x, y) < 0.1) { dmg *= 3; crit = true; s.weak = null; ev(s, { k: 'crit' }); }
  hurtBoss(s, dmg, { kind: 'tap', part: h.part, crit, x, y });
  return s;
}

function slash(s, { x1, y1, x2, y2, speed = 1 }) {
  const sp = s.sp;
  if (touchFire(s, x2, y2) || touchFire(s, (x1 + x2) / 2, (y1 + y2) / 2)) return s;
  const len = Math.hypot(x2 - x1, (y2 - y1) * ASPECT);
  // 피하기: 예고된 쪽의 반대편으로 손가락을 그었으면
  const at = s.attack;
  if (at && at.kind === 'side' && !at.dodged) {
    const safe = at.side === 'L' ? x2 > 0.55 : x2 < 0.45;
    if (safe) { at.dodged = true; ev(s, { k: 'dodge', text: '피했어요!' }); }
  }
  if (sp.decoys) {
    const d = sp.decoys; let real = false;
    d.pts.forEach((p, i) => { if (p.alive && segDist(p.x, p.y, x1, y1, x2, y2) < 0.08) { if (i === d.real) real = true; else p.alive = false; } });
    if (real) { sp.decoys = null; hurtBoss(s, 60 * scoreHit(s), { kind: 'slash', crit: true, x: x2, y: y2 }); }
    return s;
  }
  if (s.cfg.special === 'judges' && sp.shield) { ev(s, { k: 'blocked', text: '심판의 인은 톡톡 쳐야 깨져요!' }); return s; }
  const ox = s.pos.x; const oy = s.pos.y;
  const hitParts = s.parts.filter((p) => !p.broken && segDist(p.x + ox, p.y + oy, x1, y1, x2, y2) < p.r);
  let onBody = false;
  for (let k = 0; k <= 8; k += 1) { const h = hitTest(s, x1 + (x2 - x1) * k / 8, y1 + (y2 - y1) * k / 8); if (h) { onBody = true; break; } }
  if (!hitParts.length && !onBody) { ev(s, { k: 'swish' }); return s; }
  if (s.t - s.lastSlash < SLASH_GAP) { ev(s, { k: 'swish' }); return s; } // 숨 고르는 사이의 긋기
  s.lastSlash = s.t;
  let dmg = (4 + 8 * Math.min(1, len / 0.8)) * (speed > 1.5 ? 1.15 : 1) * scoreHit(s);
  if (has(s, 'sinkal')) dmg *= 1.6;
  let crit = false;
  if (s.weak && segDist(s.weak.x + ox, s.weak.y + oy, x1, y1, x2, y2) < 0.1) { dmg *= 3; crit = true; s.weak = null; ev(s, { k: 'crit' }); }
  // 불가사리: 쇠를 먹어 오히려 회복
  if (s.cfg.special === 'iron') {
    const heal = Math.round(dmg * 0.5); s.hp = Math.min(s.maxHp, s.hp + heal); s.combo = 0;
    ev(s, { k: 'heal', n: heal, text: '쇠붙이를 먹고 회복했어요! 베지 말고 톡톡·소금으로!' });
    return s;
  }
  if (hitParts.length) hitParts.forEach((p) => hurtBoss(s, dmg, { kind: 'slash', part: p, crit, x: p.x + ox, y: p.y + oy }));
  else hurtBoss(s, dmg, { kind: 'slash', crit, x: x2, y: y2 });
  ev(s, { k: 'slashHit' });
  return s;
}

function hold(s, { ms = 0, x = 0.5, y = 0.5 }) {
  const c = clamp((ms - 450) / 1050, 0, 1);
  if (s.cfg.special === 'fade') { s.sp.lit = s.t + 3; s.sp.hidden = false; ev(s, { k: 'lantern', text: '등불을 켰어요! 3초 동안 보여요.' }); }
  const bell = has(s, 'bell') && coolLeft(s, 'bell') <= 0;
  if (bell) { s.cool.bell = s.t + DUEL_TOOLS.bell.cd; s.stun = s.t + 1.5; ev(s, { k: 'bell', text: '방울 충격파! 보스가 기절했어요.' }); }
  const h = hitTest(s, x, y);
  hurtBoss(s, (bell ? 20 + 40 * c : 10 + 20 * c) * scoreHit(s), { kind: 'hold', part: h?.part, x, y, crit: c >= 1 });
  return s;
}
function circle(s, { x, y, r }) {
  if (!has(s, 'salt')) { ev(s, { k: 'info', text: '굵은 소금을 들고 와야 동그라미 결계가 생겨요.' }); return s; }
  if (coolLeft(s, 'salt') > 0) { ev(s, { k: 'info', text: `소금 결계는 ${Math.ceil(coolLeft(s, 'salt'))}초 뒤에 다시 써요.` }); return s; }
  s.cool.salt = s.t + DUEL_TOOLS.salt.cd;
  s.zones.push({ x, y, r: clamp(r, 0.12, 0.35), until: s.t + 5 });
  ev(s, { k: 'salt', text: '소금 결계!' });
  return s;
}
function pinch(s) {
  if (!has(s, 'geumjul')) { ev(s, { k: 'info', text: '금줄을 들고 와야 두 손가락으로 묶을 수 있어요.' }); return s; }
  if (coolLeft(s, 'geumjul') > 0) return s;
  s.cool.geumjul = s.t + DUEL_TOOLS.geumjul.cd; s.bind = s.t + 3;
  ev(s, { k: 'bind', text: '금줄로 묶었어요! 3초 동안 못 움직여요.' });
  return s;
}
function castHoly(s) {
  if (!has(s, 'holy') || coolLeft(s, 'holy') > 0) return false;
  s.cool.holy = s.t + DUEL_TOOLS.holy.cd; s.burn = s.t + 6;
  if (s.cfg.special === 'fire' && s.sp.fires.length) { s.sp.fires = []; ev(s, { k: 'info', text: '성수가 불길을 껐어요!' }); }
  ev(s, { k: 'holy', text: '성수! 6초 동안 화상' });
  return true;
}
function castMugwort(s) {
  if (!has(s, 'mugwort') || coolLeft(s, 'mugwort') > 0) return false;
  s.cool.mugwort = s.t + DUEL_TOOLS.mugwort.cd; const before = s.php; s.php = Math.min(s.pmax, s.php + 25);
  ev(s, { k: 'heal-me', n: s.php - before, text: '쑥향으로 기력을 되찾았어요.' });
  return true;
}
function shake(s) {
  const a = castHoly(s); const b = castMugwort(s);
  if (!a && !b) ev(s, { k: 'info', text: has(s, 'holy') || has(s, 'mugwort') ? '아직 다시 쓸 수 없어요.' : '성수나 쑥향을 들고 와야 흔들기를 쓸 수 있어요.' });
  return s;
}

function checkEnd(s) {
  if (s.status !== 'fight') return;
  if (s.php <= 0) { s.status = 'lost'; s.attack = null; ev(s, { k: 'lost' }); return; }
  if (s.hp <= 0) {
    s.status = 'seal'; s.attack = null;
    s.seal = { pattern: SEAL_PATTERNS[Math.floor(s.rng() * SEAL_PATTERNS.length)], tries: 0 };
    ev(s, { k: 'seal' });
  }
}

/** 봉인 의식 결과: 문양을 얼마나 따라 그렸는지(0~1). 60% 이상이면 포획, 아니면 보스가 15% 회복하고 다시 싸워요 */
export function finishSeal(s, accuracy) {
  if (s.status !== 'seal') return s;
  if (accuracy >= 0.6) { s.status = 'won'; s.grade = gradeOf(s); ev(s, { k: 'won', grade: s.grade }); return s; }
  s.seal.tries += 1;
  if (s.seal.tries >= 3) { s.status = 'won'; s.grade = 'C'; ev(s, { k: 'won', grade: 'C' }); return s; } // 세 번 실패해도 결국 봉인돼요 (등급 C)
  s.status = 'fight'; s.hp = Math.round(s.maxHp * 0.15); s.nextAttack = s.t + 1.5;
  ev(s, { k: 'info', text: '봉인이 풀렸어요! 보스가 다시 일어나요.' });
  return s;
}

/** 손가락이 지나간 길이 봉인 문양의 점들을 차례로 얼마나 지났나 (0~1, 화면 0~1 좌표) */
export function sealAccuracy(pattern, path, radius = 0.12) {
  let i = 0;
  for (const p of path) { if (i < pattern.length && Math.hypot(p.x - pattern[i][0], p.y - pattern[i][1]) < radius) i += 1; }
  return i / pattern.length;
}

/** 결투 등급: 걸린 시간과 받은 피해 */
export function gradeOf(s) {
  if (s.taken <= 15 && s.t <= 100) return 'S';
  if (s.taken <= 40 && s.t <= 150) return 'A';
  if (s.taken <= 70) return 'B';
  return 'C';
}
export const GRADE_COINS = { S: 60, A: 40, B: 25, C: 15 };

/**
 * 손가락이 지나간 점들({x, y, t} 화면 픽셀·밀리초)로 동작을 알아내요.
 * tap: 짧게 톡 · hold: 제자리에서 오래 · circle: 처음 자리로 돌아오는 고리 · slash: 그 밖의 긋기
 */
export function classifyGesture(pts) {
  if (!pts.length) return null;
  const a = pts[0]; const b = pts[pts.length - 1]; const ms = b.t - a.t;
  let len = 0; for (let i = 1; i < pts.length; i += 1) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (len < 18) return ms >= 420 ? { type: 'hold', ms, x: a.x, y: a.y } : { type: 'tap', x: a.x, y: a.y };
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs); const h = Math.max(...ys) - Math.min(...ys);
  const close = Math.hypot(b.x - a.x, b.y - a.y);
  if (pts.length >= 8 && w > 70 && h > 70 && close < Math.max(w, h) * 0.45 && len > (w + h) * 1.4) {
    return { type: 'circle', x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, r: Math.max(w, h) / 2 };
  }
  return { type: 'slash', x1: a.x, y1: a.y, x2: b.x, y2: b.y, len, speed: len / Math.max(16, ms) };
}

/** 결투 결과를 예전 포획 결과 모양으로: 이기면 결계를 다 친 것과 같아요 */
export function duelResult(s, enc) {
  const won = s.status === 'won';
  return { hits: won ? Math.max(0, enc.hits - (enc.preset || 0)) : 0, used: won ? Math.min(enc.throws, enc.hits) : enc.throws, gaveUp: false, duel: true, grade: s.grade || null, won };
}
