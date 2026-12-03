// 지하철 보드게임 규칙 확인:  npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LINE_MAP, MAP, judgeCatch, move, nearestTransfer, publicMap, resolveLanding, takeTurn } from '../src/services/subway.js';
import { dayKey } from '../src/services/progress.js';

const creatures = JSON.parse(readFileSync(new URL('../src/data/creatures.json', import.meta.url), 'utf8'));
const creatureMap = new Map(creatures.map((c) => [c.code, c]));
const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const newBoard = (line = '3') => ({ line, pos: 0, dir: 1, tickets: 10, freeRoll: false, caught: {}, linesCaught: [], catches: 0 });

test('노선 데이터: 역 수가 맞고, 모든 카드가 어딘가에 나온다', () => {
  const counts = Object.fromEntries(MAP.lines.map((l) => [l.id, l.stations.length]));
  assert.deepEqual(counts, { 1: 10, 2: 43, 3: 34, 4: 26, 5: 49, 6: 39, 7: 42, 8: 19, 9: 38 });
  const placed = new Set(Object.values(MAP.stations).map((s) => s.ghost).filter(Boolean));
  creatures.filter((c) => c.image).forEach((c) => assert.ok(placed.has(c.code), `${c.name} 이(가) 지도에 없음`));
  assert.deepEqual(MAP.stations['고속터미널'].lines.sort(), ['3', '7', '9']);
  assert.equal(MAP.stations['창동'].ghost, creatures.find((c) => c.name === '살쾡이 요괴').code);
});

test('이동: 끝 역에서 되돌아가고, 2호선은 한 바퀴 돈다', () => {
  const l1 = LINE_MAP.get('1'); // 10개 역
  const r = move(l1, 8, 1, 4); // 8→9(청량리)→ 되돌아 8→7→6
  assert.deepEqual(r.path, [9, 8, 7, 6]);
  assert.equal(r.dir, -1);
  assert.equal(r.bounced, true);
  const l2 = LINE_MAP.get('2');
  const loop = move(l2, 41, 1, 3);
  assert.deepEqual(loop.path, [42, 0, 1]);
  assert.equal(loop.bounced, false);
});

test('순간이동은 가장 가까운 환승역으로', () => {
  const l4 = LINE_MAP.get('4');
  const idx = nearestTransfer(l4, 1); // 상계 → 노원(7호선 환승)
  assert.equal(l4.stations[idx].key, '노원');
});

test('주사위: 승차권을 쓰고, 더블이면 공짜 굴림이 생긴다', () => {
  for (let seed = 1; seed < 200; seed += 1) {
    const board = newBoard();
    const player = { shards: 0 };
    const t = takeTurn({ board, player, creatureMap, owned: new Set() }, seeded(seed));
    assert.equal(board.tickets >= 9 - 0, true);
    assert.equal(t.path.length, t.dice[0] + t.dice[1]);
    if (t.doubles) assert.equal(board.freeRoll, true);
  }
  const empty = newBoard();
  empty.tickets = 0;
  assert.throws(() => takeTurn({ board: empty, player: {}, creatureMap, owned: new Set() }), /승차권/);
});

test('귀신 역: 오늘 이미 잡았으면 출몰하지 않는다', () => {
  const line = LINE_MAP.get('4');
  const board = newBoard('4');
  board.pos = line.stations.findIndex((s) => s.key === '창동');
  const first = resolveLanding({ board, player: {}, line, creatureMap, owned: new Set() });
  assert.equal(first.encounter.stationKey, '창동');
  board.caught = { 창동: dayKey() };
  const again = resolveLanding({ board, player: {}, line, creatureMap, owned: new Set() });
  assert.equal(again.encounter, undefined);
  assert.equal(again.events[0].type, 'calm');
});

test('포획 판정: 등급만큼 맞혀야 잡힌다', () => {
  assert.equal(judgeCatch({ rarity: 'legend' }, { hits: 3 }, 10_000).caught, true);
  assert.equal(judgeCatch({ rarity: 'legend' }, { hits: 2 }, 10_000).caught, false);
  assert.equal(judgeCatch({ rarity: 'common' }, { hits: 1 }, 100).caught, false, '너무 빠르면 무효');
});

test('지도: 아직 없는 귀신은 이름이 비밀', () => {
  const m = publicMap(new Set(), newBoard(), creatureMap);
  const s = m.lines[3].stations.find((x) => x.key === '창동');
  assert.equal(s.ghost.name, undefined);
  const owned = new Set([MAP.stations['창동'].ghost]);
  assert.equal(publicMap(owned, newBoard(), creatureMap).lines[3].stations.find((x) => x.key === '창동').ghost.name, '살쾡이 요괴');
});
