import test from 'node:test';
import assert from 'node:assert/strict';
import { TILES, N, HELL, gridPos, WANDERERS, GHOST_BY_CODE } from './board.js';
import * as E from './engine.js';
import { FINAL_BOSSES } from './tiers.js';
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('보드 60칸, 역 43개, 놀이 역 7칸', () => {
  assert.equal(N, 60);
  assert.deepEqual(TILES.filter((t) => t.folk).map((t) => t.game), ['ddakji', 'gonggi', 'jegi', 'mukjjippa', 'tuho', 'biseok', 'paengi']);
  assert.deepEqual([0, 15, 30, 45].map((i) => TILES[i].type), ['start', 'hell', 'shrine', 'lasttrain']);
  assert.equal(TILES.filter((t) => t.station).length, 43);
  assert.equal(TILES[HELL].type, 'hell');
  // 떠돌이 = 역에 살지 않는 원귀 (최종 보스는 떠돌지 않아요)
  assert.equal(WANDERERS.length, Object.keys(GHOST_BY_CODE).length - new Set([...TILES.filter((t) => t.ghost).map((t) => t.ghost), ...FINAL_BOSSES]).size);
  const seen = new Set(TILES.map((_, i) => { const p = gridPos(i); return p.r + ',' + p.c; }));
  assert.equal(seen.size, 60);
});
test('주사위 이동과 귀신 출몰', () => {
  const s = E.newGame();
  const r = E.takeTurn(s, seq(0.9), [1, 2]);       // 3칸 → 을지로3가(ghost)
  assert.equal(r.state.pos, 3);
  assert.equal(r.state.tickets, 9);
  assert.ok(r.state.encounter);
  assert.equal(r.state.encounter.code, TILES[3].ghost);
});
test('함정: 부적으로 풀기 / 한 턴 쉬기', () => {
  const s = E.newGame();
  const r = E.takeTurn(s, seq(0.9), [2, 2]);       // 4 → 선로 함정
  assert.equal(TILES[4].type, 'trap');
  assert.ok(r.state.pendingTrap);
  assert.equal(r.again, false);
  const a = E.resolveTrap(r.state, true);
  assert.equal(a.talismans, 4);
  const b = E.resolveTrap(r.state, false);
  assert.equal(b.skip, 1);
  const c = E.takeTurn(b, seq(0.9), [3, 4]);
  assert.equal(c.state.pos, 4);
});
test('지옥행과 탈출', () => {
  let s = { ...E.newGame(), pos: 33 };
  const r = E.takeTurn(s, seq(0.9), [1, 2]);       // 36 → 지옥행
  assert.equal(TILES[36].type, 'hellgo');
  assert.equal(r.state.pos, HELL);
  assert.equal(r.state.hell, 3);
  const r2 = E.takeTurn(r.state, seq(0.9), [1, 2]);
  assert.equal(r2.state.hell, 2);
  assert.equal(r2.state.pos, HELL);
  const out = E.payBail(r2.state);
  assert.equal(out.hell, 0);
  assert.equal(out.talismans, 2);
});
test('본부 통과 보너스', () => {
  const s = { ...E.newGame(), pos: 58 };
  const r = E.takeTurn(s, seq(0.9), [1, 2]);       // 58 → 1
  assert.equal(r.state.pos, 1);
  assert.equal(r.state.laps, 1);
  assert.equal(r.state.tickets, 10 - 1 + 2);
});
test('역주행은 세 칸 뒤 칸의 효과를 받음', () => {
  const s = { ...E.newGame(), pos: 16 };
  const r = E.takeTurn(s, seq(0.9), [1, 2]);       // 19 back → 16
  assert.equal(TILES[19].type, 'back');
  assert.equal(r.state.pos, 16);
  assert.ok(r.state.encounter);
});
test('포획 성공과 실패', () => {
  const s = E.takeTurn(E.newGame(), seq(0.9), [1, 2]).state;
  const need = s.encounter.hits;
  const ok = E.finishEncounter(s, { hits: need, used: need });
  assert.equal(ok.caught[s.encounter.code], 1);
  assert.equal(ok.encounter, null);
  const no = E.finishEncounter(s, { hits: 0, used: 2 });
  assert.equal(Object.keys(no.caught).length, 0);
  assert.equal(no.talismans, 3);
});
test('더블 세 번이면 저승', () => {
  let s = E.newGame();
  let r = E.takeTurn(s, seq(0.9), [5, 5]);  // 10 → 한양대 (omen) 
  r = E.takeTurn({ ...r.state, encounter: null, mini: null }, seq(0.9), [6, 6]);
  r = E.takeTurn({ ...r.state, encounter: null, pendingTrap: false, lastTrain: false, mini: null, slot: false }, seq(0.9), [1, 1]);
  assert.equal(r.toHell, true);
  assert.equal(r.state.pos, HELL);
});
test('막차로 원하는 역 이동', () => {
  const s = { ...E.newGame(), pos: 36, lastTrain: true };
  assert.equal(E.canRoll(s).ok, false);
  const r = E.rideLastTrain(s, 18, seq(0.9));
  assert.equal(r.pos, 18);
  assert.equal(r.laps, 1);
});

import { SHORTCUTS, shortcutAt, START } from './board.js';
test('내선(반시계)으로 이동하고 본부를 지나면 보너스', () => {
  let s = { ...E.newGame(), pos: 3 };          // 종로3가: 1·3·5호선 환승역 → 공짜
  s = E.setDirection(s, -1);
  assert.equal(s.dir, -1);
  assert.equal(s.tickets, 10);
  const r = E.takeTurn(s, seq(0.9), [2, 2]); // 3 → 59
  assert.equal(r.state.pos, 59);
  assert.equal(r.state.laps, 1);
  const paid = E.setDirection({ ...E.newGame(), pos: 4 }, -1); // 선로 함정 칸: 환승역 아님 → 승차권 1장
  assert.equal(paid.tickets, 9);
  assert.throws(() => E.setDirection({ ...E.newGame(), pos: 4, tickets: 1 }, -1));
});
test('역주행은 진행 방향의 반대로 세 칸', () => {
  const s = { ...E.newGame(), pos: 22, dir: -1, reaper: 52 };
  const r = E.takeTurn(s, seq(0.9), [1, 2]); // 22 → 19(역주행) → 22
  assert.equal(r.state.pos, 22);
});
test('저승사자: 거리, 추격, 물리치기, 붙잡힘', () => {
  const s = { ...E.newGame(), pos: 10, reaper: 5 };
  assert.deepEqual(E.reaperGap(s), { dist: 5, dir: 1 });
  assert.deepEqual(E.reaperGap({ ...s, reaper: 15 }), { dist: 5, dir: -1 });
  const far = E.moveReaper({ ...s, reaper: 40 }, seq(0));   // 1 + 1 = 2칸, 가까운 쪽(시계 방향)으로
  assert.equal(far.state.reaper, 42);
  const rep = E.moveReaper(s, seq(0.9));                     // 7칸 ≥ 5 → 따라잡음, 부적 5장 → 물리침
  assert.ok(rep.repelled);
  assert.equal(rep.state.talismans, 3);
  assert.equal(rep.state.reaper, (10 + N / 2) % N);
  const caught = E.moveReaper({ ...s, talismans: 1 }, seq(0.9));
  assert.ok(caught.caught);
  assert.equal(caught.state.pos, HELL);
  assert.equal(caught.state.hell, 3);
  const inHell = E.moveReaper({ ...s, hell: 2 }, seq(0.9));
  assert.equal(inHell.path.length, 0);
  const night = E.moveReaper({ ...s, reaper: 40 }, seq(0), { night: true });
  assert.equal(night.state.reaper, 43);
});
test('환승 지름길', () => {
  assert.equal(SHORTCUTS.length, 4);
  SHORTCUTS.forEach((c) => { assert.ok(c.a > 0 && c.b > 0); assert.equal(shortcutAt(c.a).to, c.b); });
  const at = SHORTCUTS[0].a;
  const s = { ...E.newGame(), pos: at, reaper: (at + N / 2) % N };
  assert.ok(E.canShortcut(s));
  assert.equal(E.canShortcut({ ...s, pos: START }), null);
  const tunnel = E.rideShortcut(s, seq(0.1));                 // 0.1 < 0.35 → 터널 원귀
  assert.equal(tunnel.state.pos, SHORTCUTS[0].b);
  assert.ok(tunnel.state.encounter);
  assert.equal(tunnel.state.tickets, 9);
  const quiet = E.rideShortcut(s, seq(0.9));
  assert.equal(quiet.state.pos, SHORTCUTS[0].b);
});

// ── AI 라이벌 ──
test('AI 라이벌이 원귀 역에서 잡으면 그 역은 떠돌이만 나온다', () => {
  const ghostIdx = TILES.findIndex((t, i) => i > E.RIVAL.start + 1 && t.type === 'ghost');
  const steps = ghostIdx - E.RIVAL.start;
  const a = Math.min(6, steps - 1); const b = steps - a;
  // 주사위 a, b → 포획 판정 0 (성공)
  const rng = seq((a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01, 0);
  const r = E.moveRival(E.newGame({ persona: 'careful' }), rng);
  assert.equal(r.state.rival.pos, ghostIdx);
  assert.ok(r.state.taken[ghostIdx] > 0);
  assert.equal(E.score(r.state.rival.caught) > 0, true);
  const landed = E.land({ ...r.state, pos: ghostIdx - 1 }, ghostIdx, () => 0.5);
  assert.notEqual(landed.encounter.code, TILES[ghostIdx].ghost);
});
test('보물 점수가 목표에 먼저 닿으면 대결이 끝난다', () => {
  const legend = Object.values(GHOST_BY_CODE).filter((g) => g.rarity === 'legend').slice(0, 4).map((g) => g.code);
  const s = { ...E.newGame(), caught: Object.fromEntries(legend.map((c) => [c, 1])) };
  const over = E.checkOver(s);
  assert.equal(over.over.winner, 'me');
  assert.equal(E.canRoll(over).ok, false);
});
test('전 노선 순환판: 상주 원귀 39종은 모두 그림이 있고 이 역에 있는 이유가 적혀 있다', () => {
  const st = TILES.filter((t) => t.type === 'ghost');
  assert.equal(st.length, 39);
  const rar = (r) => st.filter((t) => t.rarity === r).length;
  assert.ok(rar('legend') >= 8 && rar('rare') >= 12, '전설·희귀가 많아 2호선판보다 어려워요');
  for (const t of st) { assert.ok(GHOST_BY_CODE[t.ghost], t.name); assert.ok(t.why && t.why.length > 8, t.name); }
  assert.equal(new Set(st.map((t) => t.ghost)).size, st.length);
});
