import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from './yut.js';
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('지름길: 모서리에 멈추면 대각선, 방에서는 집으로', () => {
  assert.equal(Y.walk(null, null, 5).end, 'o5');
  assert.equal(Y.walk('o5', null, 2).end, 'a2');
  assert.equal(Y.walk('o5', null, 3).end, 'C');
  assert.equal(Y.walk('C', 'A', 3).end, 'HOME');          // 방에 멈췄다면 b3 → b4 → 집
  assert.equal(Y.walk('a2', 'A', 3).end, 'a4');           // 지나가면 A 방향으로 계속
  assert.equal(Y.walk('o10', null, 5).end, 'b4');
  assert.equal(Y.walk('o10', null, 6).end, 'HOME');
  assert.equal(Y.walk('o4', null, 3).end, 'o7');          // 모서리를 지나치면 바깥으로
  assert.equal(Y.walk('o18', null, 3).end, 'HOME');
});
test('윷 던지기 확률 표', () => {
  assert.equal(Y.throwYut(seq(0.9)).value, 5);           // 배 0개 → 모
  assert.equal(Y.throwYut(seq(0.1)).value, 4);           // 배 4개 → 윷
  assert.equal(Y.throwYut(seq(0.1, 0.9, 0.9, 0.9)).value, 1);
});
test('잡기, 업기, 한 번 더', () => {
  let g = Y.newYut({ rng: seq(0.3) });
  g = { ...g, players: g.players.map((p, i) => ({ ...p, pieces: p.pieces.map((q, j) => (i === 1 && j === 0 ? { node: 'o3', route: null } : q)) })) };
  g = Y.doThrow(g, undefined, 3).game;                    // 걸
  assert.equal(g.canThrow, false);
  const r = Y.move(g, 0, 0);
  assert.ok(r.events.includes('capture'));
  assert.equal(r.game.players[1].pieces[0].node, null);
  assert.equal(r.game.canThrow, true);
  let g2 = Y.doThrow(r.game, undefined, 3).game;
  const ops = Y.options(g2, 3);
  assert.equal(ops.length, 2);                            // 판 위의 말 1개 + 새 말
  const r2 = Y.move(g2, 0, 1);                            // 새 말로 o3 → 업기
  assert.ok(r2.events.includes('stack'));
});
test('모두 들어오면 승리', () => {
  let g = Y.newYut({ rng: seq(0.3) });
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pieces: [{ node: 'o19', route: null }, { node: 'HOME' }, { node: 'HOME' }, { node: 'HOME' }] } : p)) };
  g = Y.doThrow(g, undefined, 1).game;
  const r = Y.move(g, 0, 0);
  assert.equal(r.game.winner, 'me');
});
test('컴퓨터는 잡기를 고른다', () => {
  let g = Y.newYut({ rng: seq(0.3) });
  g = { ...g, turn: 1, players: g.players.map((p, i) => ({ ...p, pieces: p.pieces.map((q, j) => (i === 0 && j === 0 ? { node: 'o2', route: null } : (i === 1 && j === 0 ? { node: 'o1', route: null } : q))) })) };
  g = Y.doThrow(g, undefined, 1).game;
  const c = Y.aiChoose(g);
  assert.equal(c.piece, 0);
});

test('이어하기 저장 검사', () => {
  const g = Y.newYut({ ai: 'careful', rng: seq(0.3, 0.7) });
  assert.equal(Y.isValidYutSave({ ai: 'careful', g, haunt: null }), true);
  const node = Object.keys(g.haunts)[0];
  assert.equal(Y.isValidYutSave({ ai: 'careful', g, haunt: { node, code: g.haunts[node] } }), true);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g, haunt: { node, code: 'g000' } }), false);
  assert.equal(Y.isValidYutSave({ ai: 'nobody', g }), false);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g: { ...g, winner: 'me' } }), false);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g: { ...g, turn: 5 } }), false);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g: { ...g, pending: [9] } }), false);
  const bad = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pieces: [{ node: 'zz', route: null }, ...p.pieces.slice(1)] } : p)) };
  assert.equal(Y.isValidYutSave({ ai: 'careful', g: bad }), false);
  assert.equal(Y.isValidYutSave(JSON.parse(JSON.stringify({ ai: 'careful', g }))), true); // 저장(JSON) 뒤에도 그대로
  assert.equal(Y.isValidYutSave(null), false);
});
