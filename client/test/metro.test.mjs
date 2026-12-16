// 역 안내도 자료(src/data/metro.json) 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import METRO from '../src/data/metro.json' with { type: 'json' };
import GHOSTS from '../src/data/ghosts.json' with { type: 'json' };
import { TILES } from '../src/game/board.js';

const ST = METRO.stations;

test('서울 전 노선: 1~9호선과 광역·경전철이 모두 있다', () => {
  const ids = METRO.lines.filter((l) => l.paths.length).map((l) => l.id);
  for (const id of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'gyeongui', 'arex', 'gyeongchun', 'suin', 'shinbundang', 'ui-sinseol', 'sillim', 'gtx-a']) assert.ok(ids.includes(id), id);
  assert.ok(Object.keys(ST).length >= 300);
  assert.ok(METRO.attribution.includes('OpenStreetMap'));
});

test('연결선과 노선 목록이 모두 있는 역을 가리킨다', () => {
  for (const [l, a, b] of METRO.edges) { assert.ok(ST[a] && ST[b], `${l} ${a}-${b}`); assert.ok(ST[a].lines.includes(l) && ST[b].lines.includes(l), `${l} ${a}-${b}`); }
  for (const l of METRO.lines) for (const p of l.paths) for (const n of p) assert.ok(ST[n], `${l.id} ${n}`);
  const [W, H] = METRO.size;
  for (const [n, s] of Object.entries(ST)) assert.ok(s.x >= 0 && s.x <= W && s.y >= 0 && s.y <= H, n);
});

test('원귀 175종이 모두 어느 역엔가 산다', () => {
  const placed = new Set(Object.values(ST).map((s) => s.ghost).filter(Boolean));
  for (const g of GHOSTS) assert.ok(placed.has(g.code), g.name);
  for (const s of Object.values(ST)) if (s.kind === 'ghost') assert.ok(GHOSTS.some((g) => g.code === s.ghost));
});

test('보드게임 전 노선 순환판: 역·원귀가 역 안내도와 같고, 서울 17개 노선이 모두 지난다', () => {
  const board = TILES.filter((t) => t.station);
  assert.equal(board.length, 43);
  for (const t of board) {
    assert.ok(ST[t.name], t.name);
    assert.deepEqual(t.lines, ST[t.name].lines, t.name);
    if (t.type === 'ghost') assert.equal(ST[t.name].ghost, t.ghost, t.name);
    else assert.equal(ST[t.name].kind, t.type === 'omen' ? 'event' : 'rest', t.name);
  }
  const lines = new Set(board.flatMap((t) => t.lines));
  for (const l of METRO.lines.filter((x) => x.paths.length)) assert.ok(lines.has(l.id), l.name);
});

test('2호선 역의 원귀 배치는 예전 2호선 보드와 같다', () => {
  const loop = METRO.lines.find((l) => l.id === '2').paths[0];
  assert.equal(loop.length, 44); // 시청 → … → 충정로 → 시청
  assert.equal(ST['신촌'].ghost, GHOSTS.find((g) => g.catalogName === '빨간 마스크').code);
  assert.equal(ST['상왕십리'].kind, 'event');
});

test('이름 바뀐 역·같은 이름 다른 역을 바로잡았다', () => {
  assert.ok(ST['서울역'] && !ST['서울']);
  assert.ok(ST['자양'] && !ST['뚝섬유원지']);
  assert.deepEqual(ST['신촌'].lines, ['2']);
  assert.ok(ST['신촌(경의선)'].lines.includes('gyeongui'));
  assert.ok(!ST['양평'].lines.includes('gyeongui'));
  assert.ok(ST['이수'].lines.includes('4') && ST['이수'].lines.includes('7'));
});
