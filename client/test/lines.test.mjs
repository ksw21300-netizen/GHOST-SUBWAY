// 노선별 판·꽝·행운 슬롯 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import METRO from '../src/data/metro.json' with { type: 'json' };
import { LINES, getBoard, lineStations, N, HELL, ALL, TILES } from '../src/game/board.js';
import * as E from '../src/game/engine.js';

const seq = (xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('서울 안에 역이 있는 노선마다 60칸 판이 있고, 판 모양은 전 노선판과 같다', () => {
  assert.equal(LINES.length, 17);
  for (const l of LINES) {
    const b = getBoard(l.id);
    assert.equal(b.tiles.length, N);
    assert.equal(b.tiles[HELL].type, 'hell');
    b.tiles.forEach((t, i) => { assert.equal(t.index, i); if (typeof TILES[i].type === 'string' && TILES[i].corner) assert.equal(t.type, TILES[i].type); });
    assert.equal(b.stats.slot, 4, l.id);
    // 원귀 칸은 모두 그 노선의 역이고, 원귀는 겹치지 않는다
    const stations = new Set(lineStations(l.id).map((n) => METRO.stations[n].label || n));
    const ghosts = b.tiles.filter((t) => t.type === 'ghost');
    // 종점을 지키러 온 최종 보스(guest)는 그 역에 사는 원귀가 아니에요
    for (const t of ghosts) { assert.ok(stations.has(t.name), `${l.id} ${t.name}`); if (!t.guest) assert.equal(METRO.stations[t.name]?.ghost ?? t.ghost, t.ghost); }
    assert.equal(new Set(ghosts.map((t) => t.ghost)).size, ghosts.length);
    // 원귀가 모자란 칸은 꽝: 원귀·점괘·쉼터·꽝·슬롯·특수 칸이 정확히 60칸을 채운다
    assert.equal(b.stats.mini, 3, l.id);
    assert.equal(b.stats.folk, 7, l.id); // 놀이 역 7칸은 어느 노선판에나 같은 자리에
    assert.equal(b.stats.ghosts + b.stats.blank + b.stats.slot + b.stats.express + b.stats.mini + b.stats.folk + b.tiles.filter((t) => ['omen', 'rest'].includes(t.type)).length + 10, N);
    assert.ok(b.goal >= 5 && b.goal <= 12);
    assert.equal(b.wanderers.some((c) => ghosts.some((t) => t.ghost === c)), false);
  }
  assert.equal(getBoard('8').stats.blank > 15, true, '역이 적은 노선은 꽝이 많다');
  assert.equal(getBoard('nope').id, ALL);
});

test('노선을 고르면 그 노선 판으로 새 게임이 시작되고, 예전 저장은 전 노선판이다', () => {
  const g = E.newGame({ line: '4' });
  assert.equal(g.line, '4'); assert.equal(g.goal, getBoard('4').goal);
  const old = { ...E.newGame(), line: undefined, goal: undefined };
  const ghostAt = TILES.findIndex((t) => t.type === 'ghost');
  const r = E.land(old, ghostAt, seq([0.99]));
  assert.equal(r.encounter.code, TILES[ghostAt].ghost);
});

test('꽝 칸에서는 아무 일도 없다', () => {
  const b = getBoard('gtx-a'); const i = b.tiles.findIndex((t) => t.type === 'blank');
  const g = E.newGame({ line: 'gtx-a' });
  const r = E.land(g, i, seq([0.1]));
  assert.equal(r.encounter, null); assert.equal(r.tickets, g.tickets); assert.equal(r.talismans, g.talismans);
  assert.match(r.log[0].text, /^꽝!/);
});

test('행운 슬롯: 칸에 서면 슬롯을 돌려야 주사위를 던질 수 있고, 그림에 따라 상품이 나온다', () => {
  const b = getBoard('2'); const i = b.tiles.findIndex((t) => t.type === 'slot');
  const g = E.land(E.newGame({ line: '2' }), i, seq([0.5]));
  assert.equal(g.slot, true); assert.equal(E.canRoll(g).ok, false);
  // 릴 무게 순서: 부적 3, 승차권 3, 도깨비 2, 복주머니 1.5, 저승사자 1.4, 꽝 2.2 (합 13.1)
  const at = (k) => { let x = 0; for (const [name, v] of Object.entries(E.SLOT_SYMBOLS)) { if (name === k) return (x + v.weight / 2) / 13.1; x += v.weight; } return 0; };
  const jack = E.spinSlot(g, seq([at('pouch'), at('pouch'), at('pouch')]));
  assert.deepEqual(jack.reels, ['pouch', 'pouch', 'pouch']);
  assert.equal(jack.prize.jackpot, true); assert.equal(jack.state.bonus, 3); assert.equal(jack.state.slot, false);
  assert.equal(E.myScore(jack.state), 3); assert.equal(E.canRoll(jack.state).ok, true);
  const two = E.spinSlot(g, seq([at('talisman'), at('ticket'), at('talisman')]));
  assert.equal(two.state.talismans, g.talismans + 2);
  const help = E.spinSlot(g, seq([at('dokkaebi'), at('dokkaebi'), at('dokkaebi'), 0.1, 0.1]));
  assert.equal(help.state.helpers.length, 2);
  const miss = E.spinSlot(g, seq([at('talisman'), at('ticket'), at('miss')]));
  assert.equal(miss.prize.kind, 'miss'); assert.equal(miss.state.talismans, g.talismans);
  // 저승사자 둘 이상: 다가오지만 바로 붙잡지는 않는다
  const near = { ...g, reaper: (g.pos + 3) % N };
  const rp = E.spinSlot(near, seq([at('reaper'), at('reaper'), at('reaper')]));
  assert.equal(rp.prize.kind, 'reaper'); assert.equal(E.reaperGap(rp.state).dist, 1); assert.equal(rp.state.hell, 0);
  // 슬롯 보물 점수도 승리 점수에 들어간다
  const win = E.spinSlot({ ...g, bonus: g.goal - 1 }, seq([at('pouch'), at('pouch'), at('ticket')]));
  assert.equal(win.state.over?.winner, 'me');
});

test('여러 노선에서 무작위로 300턴을 돌려도 막히지 않는다', () => {
  for (const id of ['1', '2', '8', 'gtx-a', 'sillim']) {
    let s = E.newGame({ line: id }); let rnd = 7;
    const rng = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    for (let t = 0; t < 300 && !s.over; t += 1) {
      s = E.ensurePlayable(s);
      if (s.encounter) s = E.finishEncounter(s, { hits: rng() < 0.5 ? 3 : 0, used: 1 });
      else if (s.pendingTrap) s = E.resolveTrap(s, false);
      else if (s.slot) s = E.spinSlot(s, rng).state;
      else if (s.mini) s = E.finishMini(s, { win: rng() < 0.5, skip: rng() < 0.2 });
      else if (s.lastTrain) s = E.rideLastTrain(s, getBoard(id).tiles.findIndex((x) => x.station), rng);
      else s = E.takeTurn(s, rng).state;
      assert.ok(s.pos >= 0 && s.pos < N);
    }
  }
});
