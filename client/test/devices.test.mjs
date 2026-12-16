// 급행열차·종점 보스·퇴마 점수·상점·환승·오늘의 임무 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { getBoard, LINES, N } from '../src/game/board.js';
import * as E from '../src/game/engine.js';
import { TIERS, tierOf } from '../src/game/tiers.js';
import { missionsFor, applyMission, eventsFromLog, todayProgress } from '../src/lib/missions.js';

const seq = (xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('노선 판마다 급행열차 2칸과 종점 보스 1마리, 환승역은 판에서 빠지지 않는다', () => {
  for (const l of LINES) {
    const b = getBoard(l.id);
    assert.equal(b.stats.express, 2, l.id);
    assert.equal(b.tiles.filter((t) => t.boss).length, 1, l.id);
    assert.equal(b.tiles.find((t) => t.boss).type, 'ghost');
  }
  assert.equal(getBoard('all').tiles.find((t) => t.boss).rarity, 'legend');
  // 2호선(서울 안 51역)은 37칸만 쓰지만 환승역은 모두 남아요
  const two = getBoard('2'); assert.ok(two.tiles.some((t) => t.name === '신도림') && two.tiles.some((t) => t.name === '교대'));
});

test('급행열차: 진행 방향의 다음 원귀 역까지 달려가 원귀를 만난다', () => {
  const b = getBoard('2'); const i = b.tiles.findIndex((t) => t.type === 'express');
  const g = E.newGame({ line: '2' });
  const r = E.land(g, i, seq([0.99]));
  let j = (i + 1) % N; while (b.tiles[j].type !== 'ghost') j = (j + 1) % N;
  assert.equal(r.pos, j); assert.ok(r.encounter);
  assert.ok(r.log.some((l) => l.express));
  const back = E.land({ ...g, dir: -1 }, i, seq([0.99]));
  let k = (i - 1 + N) % N; while (b.tiles[k].type !== 'ghost') k = (k - 1 + N) % N;
  assert.equal(back.pos, k);
});

test('종점 보스: 10단계 최종 보스, 결계 5겹, 잡으면 보물 5점·퇴마 점수 150+50, 보스 보너스는 한 번만', () => {
  const b = getBoard('8'); const i = b.tiles.findIndex((t) => t.boss);
  assert.equal(tierOf(b.tiles[i].ghost), 10);
  const g = E.land({ ...E.newGame({ line: '8' }), talismans: 12 }, i, seq([0.01]));
  assert.equal(g.encounter.boss, true); assert.equal(g.encounter.hits, 5); assert.equal(g.encounter.throws, 9); assert.equal(g.encounter.code, b.tiles[i].ghost);
  const won = E.finishEncounter(g, { hits: 5, used: 5 });
  assert.equal(E.myScore(won), 5); assert.equal(won.points, 200); assert.equal(won.bosses['8'], 'me');
  const again = E.land({ ...won, encounter: null }, i, seq([0.99]));
  assert.equal(again.encounter.boss, false); assert.equal(again.encounter.hits, TIERS[10].hits);
  assert.equal(E.finishEncounter({ ...again, combo: 0 }, { hits: 5, used: 5 }).points - won.points, TIERS[10].points, '두 번째부터는 보너스 없이');
});

test('원귀를 잡으면 10단계에 따라 퇴마 점수와 결계가 늘어요', () => {
  const b = getBoard('2');
  for (const r of ['common', 'rare', 'legend']) {
    const i = b.tiles.findIndex((t) => t.type === 'ghost' && t.rarity === r && !t.boss);
    const g = E.land(E.newGame({ line: '2' }), i, seq([0.99]));
    const T = TIERS[tierOf(b.tiles[i].ghost)];
    assert.equal(g.encounter.hits, T.hits); assert.equal(g.encounter.tier, T.n);
    const w = E.finishEncounter(g, { hits: 5, used: 1 });
    assert.equal(w.points, T.points, r);
    assert.equal(E.finishEncounter(g, { hits: 0, used: 1 }).points, 0);
  }
});

test('상점: 퇴마 점수로 승차권·부적·슬롯·도우미를 사고, 모자라면 못 산다', () => {
  const g = { ...E.newGame({ line: '2' }), points: 100 };
  const t = E.buy(g, 'ticket'); assert.equal(t.tickets, g.tickets + 1); assert.equal(t.points, 90);
  const f = E.buy(g, 'talisman'); assert.equal(f.talismans, g.talismans + 1); assert.equal(f.points, 85);
  const s = E.buy(g, 'slot'); assert.equal(s.slot, true); assert.equal(s.points, 70); assert.equal(E.canRoll(s).ok, false);
  assert.throws(() => E.buy(s, 'slot'));
  const h = E.buy(g, 'helper', seq([0.1])); assert.equal(h.helpers.length, 1); assert.equal(h.points, 60);
  assert.throws(() => E.buy({ ...g, points: 5 }, 'ticket'), /모자라요/);
});

test('환승역에서 다른 노선 판의 같은 역으로 갈아탄다 (승차권 2장)', () => {
  const b = getBoard('2'); const i = b.tiles.findIndex((t) => t.name === '신도림');
  const g = { ...E.newGame({ line: '2' }), pos: i };
  const opts = E.transferOptions(g);
  assert.ok(opts.some((o) => o.line === '1'));
  const n = E.transfer(g, '1');
  assert.equal(n.line, '1'); assert.equal(getBoard('1').tiles[n.pos].name, '신도림'); assert.equal(n.tickets, g.tickets - 2);
  assert.equal(n.goal, g.goal);
  assert.throws(() => E.transfer({ ...g, tickets: 1 }, '1'));
  assert.deepEqual(E.transferOptions({ ...g, pos: 0 }), []); // 본부는 역이 아니에요
  // 전 노선판에서도 노선 판으로 갈아탈 수 있어요
  const a = getBoard('all'); const k = a.tiles.findIndex((t) => t.name === '종로3가');
  assert.ok(E.transferOptions({ ...E.newGame(), pos: k }).length >= 2);
});

test('오늘의 임무: 날마다 세 개, 채우면 한 번만 보상', () => {
  const day = '2026-12-16';
  const list = missionsFor(day);
  assert.equal(list.length, 3); assert.equal(new Set(list.map((m) => m.id)).size, 3);
  assert.deepEqual(missionsFor(day), list);
  assert.ok(['2026-12-17', '2026-12-18', '2026-12-19'].some((d) => JSON.stringify(missionsFor(d)) !== JSON.stringify(list)));
  // 어떤 임무든 그 임무에 맞는 일을 goal 번 하면 끝나요
  const ev = { catch3: { type: 'catch', rarity: 'common' }, rare1: { type: 'catch', rarity: 'rare' }, legend1: { type: 'catch', rarity: 'legend' }, boss1: { type: 'catch', rarity: 'common', boss: true }, slot2: { type: 'slot' }, express1: { type: 'express' }, transfer1: { type: 'transfer' }, blank3: { type: 'blank' }, win1: { type: 'win' } };
  for (const d of ['2026-12-16', '2026-12-20', '2027-01-03']) {
    for (const m of missionsFor(d)) {
      const e = m.id === 'line2' ? { type: 'catch', rarity: 'common', line: m.line } : ev[m.id];
      let p = todayProgress(null, d); let got = [];
      for (let i = 0; i < m.goal + 2; i += 1) { const r = applyMission(p, e, d); p = r.progress; got = got.concat(r.completed.filter((x) => x.id === m.id)); }
      assert.equal(got.length, 1, `${d} ${m.id}`); assert.equal(p.done[m.id], true);
    }
  }
  assert.equal(todayProgress({ day: '2020-01-01', prog: { a: 1 }, done: {} }, day).prog.a, undefined);
});

test('게임 기록에서 내가 한 일만 임무로 센다', () => {
  const a = { text: 'old' };
  const next = [{ text: 'AI', rival: true, rivalCatch: true }, { text: '포획', caught: true, rarity: 'rare', boss: false }, { text: '꽝', blank: true }, a];
  assert.deepEqual(eventsFromLog([a], next, '2').map((e) => e.type), ['blank', 'catch']);
  assert.equal(eventsFromLog([a], next, '2')[1].line, '2');
});

test('상점·환승을 섞어 여러 노선에서 400턴을 돌려도 막히지 않는다', () => {
  for (const id of ['all', '2', '8', 'gtx-a', 'ui-sinseol']) {
    let s = E.newGame({ line: id }); let rnd = 11;
    const rng = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
    for (let t = 0; t < 400 && !s.over; t += 1) {
      s = E.ensurePlayable(s);
      if (s.encounter) s = E.finishEncounter(s, { hits: rng() < 0.6 ? 4 : 0, used: 1 });
      else if (s.pendingTrap) s = E.resolveTrap(s, false);
      else if (s.slot) s = E.spinSlot(s, rng).state;
      else if (s.mini) s = E.finishMini(s, { win: rng() < 0.5 });
      else if (s.lastTrain) s = E.rideLastTrain(s, getBoard(s.line).tiles.findIndex((x) => x.station), rng);
      else if (s.points >= 30 && rng() < 0.2) s = E.buy(s, ['ticket', 'talisman', 'slot', 'helper'][Math.floor(rng() * 4)], rng);
      else if (E.transferOptions(s).length && s.tickets > 3 && rng() < 0.3) s = E.transfer(s, E.transferOptions(s)[0].line);
      else s = E.takeTurn(s, rng).state;
      assert.ok(s.pos >= 0 && s.pos < N); assert.ok(s.points >= 0);
      assert.ok(getBoard(s.line).tiles[s.pos]);
    }
  }
});
