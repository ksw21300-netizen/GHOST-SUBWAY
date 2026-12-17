// 원귀 10단계 · 최종 보스 10마리 · 미니게임 · 순위판 점수
import test from 'node:test';
import assert from 'node:assert/strict';
import GHOSTS from '../src/data/ghosts.json' with { type: 'json' };
import { getBoard, LINES } from '../src/game/board.js';
import * as E from '../src/game/engine.js';
import { TIERS, FINAL_BOSSES, tierOf, tierLabel, tierPoints } from '../src/game/tiers.js';
import { rpsResult, holjjakWin, yabawiShuffle, yabawiFinal, yabawiSlots, MINI_PRIZE, AI_MINI_WIN } from '../src/game/minigames.js';
import { MINI_NODES, newYut, resolveMini, HAUNT_NODES } from '../src/game/yut.js';
import { runScore } from '../src/lib/ranking.js';
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('원귀 175종은 모두 1~10단계이고, 등급과 단계가 맞고, 10단계는 딱 10마리', () => {
  const R = { common: [1, 2, 3], rare: [4, 5, 6], legend: [7, 8, 9, 10] };
  for (const g of GHOSTS) assert.ok(R[g.rarity].includes(g.tier), `${g.name} ${g.rarity} ${g.tier}`);
  assert.equal(FINAL_BOSSES.length, 10);
  for (let n = 1; n <= 10; n += 1) assert.ok(GHOSTS.some((g) => g.tier === n), `${n}단계가 비었어요`);
  // 단계가 오를수록 어렵고(결계·흔들림) 점수도 커요
  for (let n = 2; n <= 10; n += 1) {
    assert.ok(TIERS[n].hits >= TIERS[n - 1].hits && TIERS[n].points > TIERS[n - 1].points && TIERS[n].radius <= TIERS[n - 1].radius && TIERS[n].sway >= TIERS[n - 1].sway);
  }
  assert.equal(tierLabel('g118'), '10단계 최종 보스');
  assert.equal(tierPoints(['g118', 'g118']), TIERS[10].points * 2);
});

test('모든 노선판의 종점 보스는 최종 보스, 최종 보스는 떠돌이로 나오지 않는다', () => {
  for (const id of ['all', ...LINES.map((l) => l.id)]) {
    const b = getBoard(id);
    assert.equal(tierOf(b.stats.boss.ghost), 10, id);
    assert.equal(b.wanderers.some((c) => FINAL_BOSSES.includes(c)), false, id);
  }
  const used = new Set(['all', ...LINES.map((l) => l.id)].map((id) => getBoard(id).stats.boss.ghost));
  assert.ok(used.size >= 8, '여러 최종 보스가 고르게 나와요');
});

test('미니게임 역 세 곳: 가위바위보·홀짝·야바위, 이기면 상·지면 부적 1장', () => {
  const b = getBoard('2');
  const minis = b.tiles.filter((t) => t.type === 'mini' && !t.folk);
  assert.deepEqual(minis.map((t) => t.game), ['rps', 'holjjak', 'yabawi']);
  const s = { ...E.newGame({ line: '2' }), talismans: 5 };
  const at = E.land(s, minis[2].index, seq(0.5));
  assert.deepEqual(at.mini, { game: 'yabawi', tile: minis[2].index });
  assert.equal(E.canRoll(at).ok, false);
  const win = E.finishMini(at, { win: true });
  assert.equal(win.mini, null); assert.equal(win.talismans, 5 + MINI_PRIZE.yabawi.win.talismans); assert.equal(win.points, MINI_PRIZE.yabawi.win.points); assert.equal(win.earned, win.points);
  assert.equal(E.finishMini(at, { win: false }).talismans, 4);
  assert.equal(E.finishMini(at, { skip: true }).talismans, 5);
  // AI가 미니게임 칸에 서도 막히지 않아요
  const rv = E.moveRival({ ...s, rival: { ...s.rival, pos: minis[0].index - 2 } }, seq(0, 0, 0.1));
  assert.ok(rv.state.log[0].text.length > 0);
});

test('놀이 역 7칸: 엽전 없이 한 판, 이기면 부적·점수, 지면 부적 1장, AI도 확률로 겨뤄요', () => {
  for (const id of ['all', '2', '8']) {
    const b = getBoard(id); const folk = b.tiles.filter((t) => t.folk);
    assert.equal(folk.length, 7, id);
    assert.equal(new Set(folk.map((t) => t.game)).size, 7, id);
    for (const t of folk) { assert.ok(MINI_PRIZE[t.game] && AI_MINI_WIN[t.game] > 0 && AI_MINI_WIN[t.game] < 1, t.game); assert.ok(t.name.endsWith(' 역')); }
  }
  const b = getBoard('2'); const t = b.tiles.find((x) => x.game === 'gonggi');
  const s = { ...E.newGame({ line: '2' }), talismans: 5, coins: 0 };
  const at = E.land(s, t.index, seq(0.5));
  assert.deepEqual(at.mini, { game: 'gonggi', tile: t.index });
  assert.ok(at.log[0].text.includes('공기놀이'));
  const win = E.finishMini(at, { win: true });
  assert.equal(win.talismans, 5 + MINI_PRIZE.gonggi.win.talismans); assert.equal(win.points, MINI_PRIZE.gonggi.win.points);
  assert.equal(win.coins, at.coins, '판 위 놀이는 엽전을 쓰지 않아요');
  assert.equal(E.finishMini(at, { win: false }).talismans, 4);
  const rv = E.moveRival({ ...s, rival: { ...s.rival, pos: t.index - 2 } }, seq(0, 0, 0.1));
  assert.ok(rv.state.log.some((l) => l.text.includes('공기놀이')));
});

test('가위바위보·홀짝·야바위 규칙', () => {
  assert.equal(rpsResult('rock', 'scissors'), 'win'); assert.equal(rpsResult('rock', 'paper'), 'lose'); assert.equal(rpsResult('paper', 'paper'), 'draw');
  assert.throws(() => rpsResult('gun', 'rock'));
  assert.equal(holjjakWin('odd', 7), true); assert.equal(holjjakWin('even', 7), false); assert.equal(holjjakWin('even', 4), true);
  let r = 3; const rng = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let k = 0; k < 50; k += 1) {
    const sw = yabawiShuffle(8, rng); const start = k % 3;
    assert.ok(sw.every(([i, j]) => i !== j && i >= 0 && j < 3));
    // 그릇이 놓인 자리(화면)와 여의주 자리(규칙)가 같아요
    assert.equal(yabawiSlots(sw)[start], yabawiFinal(start, sw));
    assert.deepEqual([...yabawiSlots(sw)].sort(), [0, 1, 2]);
  }
});

test('윷판 놀이 자리 8곳: 원귀 자리와 겹치지 않고, 이기면 윷 한 번 더', () => {
  assert.equal(Object.keys(MINI_NODES).length, 8);
  assert.deepEqual(Object.values(MINI_NODES).sort(), ['ddakji', 'gonggi', 'holjjak', 'jegi', 'paengi', 'rps', 'tuho', 'yabawi']);
  for (const n of Object.keys(MINI_NODES)) { assert.equal(HAUNT_NODES.includes(n), false); assert.ok(AI_MINI_WIN[MINI_NODES[n]] > 0); }
  assert.ok(resolveMini({ ...newYut({ rng: seq(0.3) }), canThrow: false }, 'o14', true).log[0].text.includes('공기놀이'));
  const g = { ...newYut({ rng: seq(0.3) }), canThrow: false };
  assert.equal(resolveMini(g, 'o3', true).canThrow, true);
  assert.equal(resolveMini(g, 'o3', false).canThrow, false);
});

test('순위판 점수: 마블은 모은 퇴마 점수, 윷·사다리는 단계 점수, 승리 +100 · 최종 보스 +50', () => {
  assert.deepEqual(runScore({ game: 'marble', points: 340, caught: { g043: 2, g118: 1 }, win: true }), { score: 340 + 100 + 50, caught: 3, finals: 1, win: true });
  const y = runScore({ game: 'yut', caught: ['g043', 'g018'], win: false });
  assert.equal(y.score, TIERS[tierOf('g043')].points + TIERS[10].points + 50); assert.equal(y.finals, 1);
  assert.equal(runScore({ game: 'ladder', caught: [], win: false }).score, 0);
});

test('이무기 사다리: 놀이 칸 7곳·행운 슬롯 4곳, 다른 칸과 겹치지 않고 결과대로 움직여요', async () => {
  const L = await import('../src/game/ladder.js');
  const used = new Set([...Object.keys(L.LADDERS), ...Object.values(L.LADDERS), ...Object.keys(L.SERPENTS), ...Object.values(L.SERPENTS), ...L.GHOST_SQ, ...L.ORB_SQ].map(Number));
  assert.equal(Object.keys(L.FOLK_SQ).length, 7); assert.equal(new Set(Object.values(L.FOLK_SQ)).size, 7);
  assert.equal(L.SLOT_SQ.length, 4);
  for (const sq of [...Object.keys(L.FOLK_SQ).map(Number), ...L.SLOT_SQ]) assert.equal(used.has(sq), false, `${sq}칸이 겹쳐요`);
  const at = (pos) => { const g = L.newLadder({ rng: seq(0.3) }); return { ...g, players: g.players.map((p, i) => (i ? p : { ...p, pos })) }; };
  // 12칸에서 3 → 15칸 딱지치기 놀이 칸
  const r = L.roll(at(12), undefined, 3); assert.equal(r.ev.mini, 'ddakji'); assert.equal(r.game.players[0].pos, 15);
  const win = L.resolveMini(r.game, true); assert.equal(win.game.players[0].pos, 15 + L.MINI_WIN_STEPS);
  const lose = L.resolveMini(r.game, false); assert.deepEqual(lose.ev.path, [14, 13]); assert.deepEqual(lose.ev.ladder, [13, 46], '뒤로 밀려도 사다리 칸이면 올라가요');
  assert.equal(L.resolveMini(r.game, false, true).game.players[0].pos, 15);
  // 16칸에서 3 → 19칸 행운 슬롯
  const s = L.roll(at(16), undefined, 3); assert.equal(s.ev.slot, true);
  // 슬롯: 복주머니 셋이면 6칸 앞으로 (릴 확률은 엔진과 같아요), 저승사자 둘이면 뒤로
  let found = { up: false, down: false, again: false };
  for (let k = 1; k < 4000 && !(found.up && found.down && found.again); k += 1) {
    let x = k; const rng = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
    const o = L.spinSlot(s.game, rng);
    if (o.prize.kind === 'pouch') { found.up = true; assert.ok(o.game.players[0].pos > 19 || o.ev.ladder || o.ev.serpent); }
    if (o.prize.kind === 'reaper') { found.down = true; assert.ok(o.ev.from > o.ev.path.at(-1)); }
    if (o.prize.kind === 'talisman') { found.again = true; assert.equal(o.again, true); }
  }
  assert.ok(found.up && found.down && found.again);
});
