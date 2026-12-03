import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './ladder.js';
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
test('지그재그 칸 위치', () => {
  assert.deepEqual(L.cell(1), { row: 9, col: 0 });
  assert.deepEqual(L.cell(10), { row: 9, col: 9 });
  assert.deepEqual(L.cell(11), { row: 8, col: 9 });
  assert.deepEqual(L.cell(100), { row: 0, col: 0 });
});
test('사다리, 이무기, 넘치면 되돌아오기', () => {
  let g = L.newLadder({ rng: seq(0.5) });
  let r = L.roll(g, undefined, 4); assert.equal(r.ev.to, 25); assert.ok(r.ev.ladder);
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pos: 22 } : p)) };
  r = L.roll(g, undefined, 5); assert.equal(r.ev.to, 5); assert.ok(r.ev.serpent);
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pos: 97 } : p)) };
  r = L.roll(g, undefined, 5); assert.equal(r.ev.to, 98);
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pos: 96 } : p)) };
  r = L.roll(g, undefined, 4); assert.equal(r.game.winner, 'me');
});
test('원귀를 잡으면 3칸 앞으로', () => {
  let g = L.newLadder({ rng: seq(0.5) });
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pos: 9 } : p)) };
  const r = L.resolveGhost(g, true);
  assert.equal(r.game.players[0].pos, 12);
  assert.equal(r.game.players[0].ghosts.length, 1);
  assert.equal(r.game.ghosts[9], undefined);
});
