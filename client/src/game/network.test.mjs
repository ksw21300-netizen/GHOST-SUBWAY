// 전 노선 원귀 뽑기·윷판·사다리 난이도 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickStations, GHOST_STATIONS } from './network.js';
import * as Y from './yut.js';
import * as L from './ladder.js';
import GHOSTS from '../data/ghosts.json' with { type: 'json' };

const R = Object.fromEntries(GHOSTS.map((g) => [g.code, g.rarity]));
const seeded = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

test('역 뽑기: 등급 몫을 채우고, 원귀·역이 겹치지 않고, 여러 노선이 섞인다', () => {
  for (let k = 1; k <= 20; k += 1) {
    const p = pickStations(12, seeded(k), { legend: 3, rare: 4 });
    assert.equal(p.length, 12);
    assert.equal(p.filter((x) => x.rarity === 'legend').length, 3);
    assert.equal(p.filter((x) => x.rarity === 'rare').length, 4);
    assert.equal(new Set(p.map((x) => x.code)).size, 12);
    assert.equal(new Set(p.map((x) => x.name)).size, 12);
    assert.ok(new Set(p.flatMap((x) => x.lines)).size >= 6, '한 판에 여러 노선');
  }
  assert.ok(GHOST_STATIONS.length > 250);
});

test('윷판(큰 판): 원귀 자리 18곳, 가운데는 전설, 자리마다 역 이름', () => {
  const g = Y.newYut({ ai: 'careful', rng: seeded(7) });
  assert.equal(Object.keys(g.haunts).length, 18);
  assert.equal(new Set(Object.values(g.haunts)).size, 18);
  assert.equal(R[g.haunts.C], 'legend');
  assert.equal(Object.values(g.haunts).filter((c) => R[c] === 'legend').length, 4);
  assert.equal(Object.values(g.haunts).filter((c) => R[c] === 'rare').length, 6);
  for (const n of Object.keys(g.haunts)) assert.ok(g.stations[n], n);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g, haunt: null }), true);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g: { ...g, stations: { C: '없는역' } }, haunt: null }), false);
  assert.equal(Y.isValidYutSave({ ai: 'careful', g: { ...g, size: undefined }, haunt: null }), false, '예전 기본판 저장은 버려요');
});

test('사다리: 원귀 칸 14곳, 전설은 높은 칸에, 칸마다 역 이름', () => {
  const g = L.newLadder({ ais: ['careful'], rng: seeded(3) });
  assert.equal(Object.keys(g.ghosts).length, 14);
  const legendSq = Object.entries(g.ghosts).filter(([, c]) => R[c] === 'legend').map(([sq]) => Number(sq));
  assert.equal(legendSq.length, 3);
  assert.ok(legendSq.every((sq) => sq >= 79));
  for (const sq of L.GHOST_SQ) { assert.ok(g.stations[sq]); assert.ok(!L.LADDERS[sq] && !L.SERPENTS[sq]); }
  assert.equal(L.isValidLadderSave({ cfg: ['careful'], g, haunt: null }), true);
});
