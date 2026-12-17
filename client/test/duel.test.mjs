// 보스 결투: 체력·도구·막기/피하기·보스마다 다른 싸움 방식·봉인 의식·동작 판별
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/game/duel.js';
import { FINAL_BOSSES } from '../src/game/tiers.js';
import { DEMON_CODE } from '../src/game/hell.js';
import { TOOL_KEYS } from '../src/game/tools.js';

const rng = (seed = 7) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const run = (s, sec) => { for (let i = 0; i < sec * 20; i += 1) D.tick(s, 0.05); return s; };
const later = (s, dt = 0.45) => { s.t += dt; }; // 보스는 그대로 두고 시간만 흘려요 (연타 간격)
const body = (s) => { const p = s.parts.find((q) => !q.broken); return p ? { x: p.x + s.pos.x, y: p.y + s.pos.y } : { x: 0.5 + s.pos.x, y: 0.55 + s.pos.y }; };

test('최종 보스 10마리와 대마왕이 모두 결투 보스이고, 도구 11가지가 모두 결투에서 쓰인다', () => {
  assert.deepEqual([...FINAL_BOSSES, DEMON_CODE].sort(), [...D.DUEL_CODES].sort());
  assert.deepEqual([...TOOL_KEYS].sort(), Object.keys(D.DUEL_TOOLS).sort());
  const specials = new Set(D.DUEL_CODES.map((c) => D.DUEL_BOSSES[c].special));
  assert.equal(specials.size, 11, '보스마다 싸움 방식이 달라요');
  for (const c of D.DUEL_CODES) assert.ok(D.DUEL_BOSSES[c].rule.length > 10 && D.STYLE_NAME[D.DUEL_BOSSES[c].special], c);
});

test('톡톡 치기는 연속할수록 세지고, 아무것도 안 하면 보스 공격에 기력이 준다', () => {
  const s = D.newDuel('g118', { rng: rng() });
  s.sp.open = false; s.sp.flip = 999; // 업경은 닫아 둬요
  const hp0 = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); const first = hp0 - s.hp;
  for (let i = 0; i < 20; i += 1) { later(s, 0.12); D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); }
  later(s, 0.12); const before = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.5 });
  // 너무 빠른 연타는 한 번으로 쳐요
  const fast = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); assert.equal(s.hp, fast);
  assert.ok(before - s.hp > first * 1.35, '콤보 배수');
  run(s, 12);
  assert.ok(s.php < 100 && s.taken > 0);
});

test('막기: 떨어지는 순간에 맞춰 누르면 피해 없이 되받아친다, 피하기: 반대편으로 그으면 피한다', () => {
  const s = D.newDuel('g042', { rng: rng(3) });
  s.sp.flip = 999; s.sp.hidden = false;
  while (!s.attack) D.tick(s, 0.05);
  while (s.attack.at - s.t > 0.2) D.tick(s, 0.05);
  const hp = s.hp; D.act(s, { type: 'guard' });
  while (s.attack) D.tick(s, 0.05);
  assert.equal(s.php, 100); assert.ok(s.hp < hp, '되받아치기');
  // 피하기
  while (!s.attack || s.attack.kind !== 'side') { D.tick(s, 0.05); if (s.attack && s.attack.kind !== 'side') s.attack = null; }
  const at = s.attack; const php = s.php; assert.equal(at.dodged, false);
  // 같은 쪽으로 그으면 못 피해요
  D.act(s, { type: 'slash', x1: 0.5, y1: 0.95, x2: at.side === 'L' ? 0.1 : 0.9, y2: 0.98 }); assert.equal(at.dodged, false);
  D.act(s, { type: 'slash', x1: 0.5, y1: 0.95, x2: at.side === 'L' ? 0.9 : 0.1, y2: 0.98 });
  assert.equal(at.dodged, true);
  while (s.attack) D.tick(s, 0.05);
  assert.equal(s.php, php);
});

test('대마왕: 팔이 남아 있으면 몸통 피해는 15%, 네 팔을 다 베면 몸통이 드러난다', () => {
  const s = D.newDuel(DEMON_CODE, { tools: ['sinkal'], rng: rng() });
  assert.equal(s.parts.length, 4);
  const hp0 = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.3 }); assert.ok(hp0 - s.hp < 2);
  for (const p of s.parts) for (let i = 0; i < 30 && !p.broken; i += 1) later(s), D.act(s, { type: 'slash', x1: p.x - 0.15, y1: p.y, x2: p.x + 0.15, y2: p.y, speed: 2 });
  assert.equal(D.partsLeft(s), 0); assert.equal(D.gated(s), false);
  assert.ok(s.ev.some((e) => e.k === 'break' && /몸통이 드러났어요/.test(e.text)));
  later(s); const hp1 = s.hp; s.combo = 0; D.act(s, { type: 'tap', x: 0.5, y: 0.3 }); assert.ok(hp1 - s.hp >= 2);
});

test('보스마다 다른 패턴', () => {
  // 불가사리: 베면 회복
  let s = D.newDuel('g077', { rng: rng() }); s.hp = 500;
  D.act(s, { type: 'slash', x1: 0.2, y1: 0.5, x2: 0.8, y2: 0.5 }); assert.ok(s.hp > 500);
  // 염라대왕: 업경이 열리면 내가 다쳐요, 명두가 있으면 막아요
  s = D.newDuel('g118', { rng: rng() }); s.sp.open = true; s.sp.flip = 999;
  const hp = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); assert.equal(s.hp, hp); assert.ok(s.php < 100);
  s = D.newDuel('g118', { tools: ['mirror'], rng: rng() }); s.sp.open = true; s.sp.flip = 999;
  D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); assert.ok(s.hp < hp); assert.equal(s.php, 100);
  // 구미호: 분신 가짜를 치면 회복, 진짜를 치면 큰 피해
  s = D.newDuel('g018', { rng: rng() }); run(s, 6.2); assert.ok(s.sp.decoys);
  const d = s.sp.decoys; const fake = d.pts.findIndex((_, i) => i !== d.real); s.hp = 600;
  D.act(s, { type: 'tap', x: d.pts[fake].x, y: d.pts[fake].y }); assert.ok(s.hp > 600);
  const r = d.pts[d.real]; D.act(s, { type: 'tap', x: r.x, y: r.y }); assert.ok(s.hp < 600 && !s.sp.decoys);
  // 시왕: 75%에서 심판의 인 → 15번 치면 깨지고 기절
  s = D.newDuel('g103', { rng: rng() }); s.hp = Math.round(s.maxHp * 0.76);
  for (let i = 0; i < 200 && !s.sp.shield; i += 1) { later(s, 0.12); D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); }
  assert.ok(s.sp.shield); for (let i = 0; i < 15; i += 1) D.act(s, { type: 'tap', x: 0.1, y: 0.1 });
  assert.equal(s.sp.shield, null); assert.ok(s.stun > s.t);
  // 이무기: 물속에서는 공격이 안 들어가요
  s = D.newDuel('g130', { rng: rng() }); run(s, 10.2); assert.ok(s.t < s.sp.under);
  const h2 = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); assert.equal(s.hp, h2);
  // 단피몽두: 사라지면 안 들어가고, 길게 누르면 등불로 드러나요
  s = D.newDuel('g042', { rng: rng() }); run(s, 4.2); assert.equal(s.sp.hidden, true);
  const h3 = s.hp; D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); assert.equal(s.hp, h3);
  D.act(s, { type: 'hold', ms: 900, x: 0.5, y: 0.5 }); assert.equal(s.sp.hidden, false); assert.ok(s.hp < h3);
  // 지하국대적: 부순 머리가 9초 뒤 다시 자라요
  s = D.newDuel('g152', { tools: ['sinkal'], rng: rng() }); const p = s.parts[0];
  for (let i = 0; i < 20 && !p.broken; i += 1) later(s), D.act(s, { type: 'slash', x1: p.x - 0.1, y1: p.y, x2: p.x + 0.1, y2: p.y });
  assert.ok(p.broken); run(s, 9.5); assert.equal(p.broken, false);
  // 강철이: 불길을 건드리면 내가 데고, 성수가 불을 꺼요
  s = D.newDuel('g002', { tools: ['holy'], rng: rng() }); run(s, 4.2); const f = s.sp.fires[0];
  D.act(s, { type: 'tap', x: f.x, y: f.y }); assert.ok(s.php < 100);
  D.act(s, { type: 'shake' }); assert.equal(s.sp.fires.length, 0);
  // 삼두일족응: 날아다니며 내리꽂기, 원을 맞춰 치면 되받아쳐요
  s = D.newDuel('g088', { rng: rng(11) });
  for (let i = 0; i < 2000 && !(s.attack && s.attack.kind === 'dive'); i += 1) { D.tick(s, 0.05); if (s.attack && s.attack.kind !== 'dive') s.attack = null; }
  assert.ok(Math.abs(s.pos.x) > 0.001 || Math.abs(s.pos.y) > 0.001, '움직여요');
  const dv = s.attack; while (dv.at - s.t > 0.3) D.tick(s, 0.05);
  const h4 = s.hp; D.act(s, { type: 'tap', x: dv.x, y: dv.y }); assert.equal(s.attack, null); assert.ok(s.hp < h4);
});

test('도구: 방울은 기절, 소금은 원 안 피해, 금줄은 묶기, 쑥향은 회복, 악마의 부적은 얼리고 피해 2배', () => {
  const s = D.newDuel('g130', { tools: ['bell', 'salt', 'geumjul'], rng: rng() }); s.sp.nextDive = 999;
  D.act(s, { type: 'hold', ms: 1600, x: 0.5, y: 0.5 }); assert.ok(s.stun > s.t);
  D.act(s, { type: 'circle', x: 0.5, y: 0.5, r: 0.3 }); const h = s.hp; run(s, 2); assert.ok(s.hp < h);
  D.act(s, { type: 'pinch' }); assert.ok(s.bind > s.t);
  const m = D.newDuel('g018', { tools: ['mugwort', 'devil'], rng: rng() }); m.php = 50;
  D.act(m, { type: 'shake' }); assert.equal(m.php, 75);
  const a = m.hp; m.combo = 0; D.act(m, { type: 'tap', x: 0.5, y: 0.5 }); const plain = a - m.hp;
  D.act(m, { type: 'devil' }); assert.ok(m.freeze > m.t);
  later(m, 0.2); const b = m.hp; m.combo = 0; D.act(m, { type: 'tap', x: 0.5, y: 0.5 }); assert.ok(b - m.hp > plain * 1.8);
  D.act(m, { type: 'devil' }); assert.ok(m.freeze - m.t <= 10, '악마의 부적은 한 번만');
});

test('체력이 0이 되면 봉인 의식, 문양을 따라 그리면 포획하고 등급이 나온다', () => {
  const s = D.newDuel('g118', { rng: rng() }); s.sp.open = false; s.sp.flip = 999; s.hp = 1;
  D.act(s, { type: 'tap', x: 0.5, y: 0.5 }); D.tick(s, 0.05);
  assert.equal(s.status, 'seal');
  const pat = s.seal.pattern;
  const path = pat.flatMap(([x, y]) => [{ x, y }]);
  assert.equal(D.sealAccuracy(pat, path), 1);
  assert.equal(D.sealAccuracy(pat, [{ x: 0, y: 0 }]), 0);
  D.finishSeal(s, 1); assert.equal(s.status, 'won'); assert.ok(['S', 'A', 'B', 'C'].includes(s.grade));
  const r = D.duelResult(s, { hits: 5, preset: 1, throws: 9 }); assert.equal(r.hits + 1, 5); assert.equal(r.won, true);
  // 봉인 실패: 보스가 15% 회복하고 다시 싸워요
  const t = D.newDuel('g130', { rng: rng() }); t.hp = 1; D.act(t, { type: 'tap', x: 0.5, y: 0.5 }); D.tick(t, 0.05);
  D.finishSeal(t, 0.2); assert.equal(t.status, 'fight'); assert.equal(t.hp, Math.round(t.maxHp * 0.15));
});

test('기력이 0이면 패배, 결과는 놓친 것과 같다', () => {
  const s = D.newDuel('g152', { rng: rng() });
  run(s, 200); assert.equal(s.status, 'lost');
  assert.equal(D.duelResult(s, { hits: 5, throws: 9 }).hits, 0);
});

test('터치 동작 판별: 톡·길게·동그라미·긋기', () => {
  assert.equal(D.classifyGesture([{ x: 10, y: 10, t: 0 }, { x: 12, y: 11, t: 120 }]).type, 'tap');
  assert.equal(D.classifyGesture([{ x: 10, y: 10, t: 0 }, { x: 12, y: 11, t: 900 }]).type, 'hold');
  const ring = Array.from({ length: 24 }, (_, i) => ({ x: 200 + 90 * Math.cos(i / 23 * Math.PI * 2), y: 300 + 90 * Math.sin(i / 23 * Math.PI * 2), t: i * 20 }));
  assert.equal(D.classifyGesture(ring).type, 'circle');
  const g = D.classifyGesture([{ x: 10, y: 300, t: 0 }, { x: 150, y: 290, t: 60 }, { x: 320, y: 280, t: 120 }]);
  assert.equal(g.type, 'slash'); assert.ok(g.speed > 2);
});

test('보스 11종 모두 실사 반복 영상과 공격 준비·맞음·광폭 그림이 있다', async () => {
  const { existsSync, statSync } = await import('node:fs');
  for (const c of D.DUEL_CODES) {
    for (const f of [`${c}_idle.mp4`, `${c}_atk.webp`, `${c}_hurt.webp`, `${c}_rage.webp`]) {
      const u = new URL(`../public/ghosts/duel/${f}`, import.meta.url);
      assert.ok(existsSync(u) && statSync(u).size > 10_000, f);
    }
  }
});

test('결투 중에 도구 칸에서 꺼내 쓰기: 세 개까지, 꺼낸 도구는 바로 쓰이고 다시 쓸 수 있어요', () => {
  const s = D.newDuel('g118', { rng: () => 0.5 });
  assert.deepEqual(s.tools, []);
  assert.equal(D.equip(s, 'bell'), true); assert.deepEqual(s.tools, ['bell']);
  assert.equal(D.equip(s, 'bell'), false, '같은 도구는 한 번만');
  const hp0 = s.hp; D.fireTool(s, 'bell');
  assert.ok(s.hp < hp0, '방울 충격파가 피해를 줘요'); assert.ok(s.stun > s.t, '기절');
  assert.ok(D.coolLeft(s, 'bell') > 0);
  D.equip(s, 'mugwort'); s.php = 40; D.fireTool(s, 'mugwort'); assert.equal(s.php, 65);
  assert.equal(D.equip(s, 'devil'), true); D.fireTool(s, 'devil'); assert.ok(s.freeze > s.t); assert.equal(s.devilUsed, true);
  assert.equal(D.equip(s, 'salt'), false, '한 결투에 세 개까지');
  assert.equal(D.canEquip(s, 'salt'), false);
  // 늘 켜지는 도구는 눌러도 아무 일 없이 안내만
  const t = D.newDuel('g118', { rng: () => 0.5 }); D.equip(t, 'peach'); const h1 = t.hp; D.fireTool(t, 'peach'); assert.equal(t.hp, h1);
  assert.ok(t.ev.at(-1).text.includes('동도지'));
});

test('신비의 물약: 작은 병 +25, 큰 병 +50(기력의 절반), 가득하면 마시지 않아요, 상점에서 비싸게', async () => {
  const { POTIONS, POTION_KEYS, TOOLS } = await import('../src/game/tools.js');
  assert.deepEqual(POTION_KEYS, ['potion_s', 'potion_l']);
  assert.equal(POTIONS.potion_s.heal, 25); assert.equal(POTIONS.potion_l.heal, 50);
  const dearestTool = Math.max(...Object.values(TOOLS).filter((t) => !t.best).map((t) => t.cost));
  assert.ok(POTIONS.potion_s.cost > dearestTool * 3 && POTIONS.potion_l.cost > POTIONS.potion_s.cost * 2, '물약은 비싸요');
  assert.ok(POTION_KEYS.every((k) => !(k in TOOLS)), '물약은 도구 3개 칸에 들지 않아요');
  const s = D.newDuel('g118', { rng: () => 0.5 });
  assert.equal(D.drink(s, 25), false, '기력이 가득하면 마시지 않아요');
  s.php = 30; assert.equal(D.drink(s, POTIONS.potion_s.heal), true); assert.equal(s.php, 55);
  assert.equal(D.drink(s, POTIONS.potion_l.heal), true); assert.equal(s.php, 100);
  s.php = 80; D.drink(s, 50); assert.equal(s.php, 100, '최대 기력을 넘지 않아요');
  assert.equal(s.ev.at(-1).k, 'heal-me');
});
