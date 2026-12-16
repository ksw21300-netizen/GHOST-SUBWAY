// 재미 장치 확인 (콤보·보름달·금부적·번개부적·도감 세트·말풍선·승천 구슬·친구 대결·윷판 여자 귀신):  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import GHOSTS from '../src/data/ghosts.json' with { type: 'json' };
import { getBoard, GHOST_BY_CODE } from '../src/game/board.js';
import * as E from '../src/game/engine.js';
import { TIERS, tierOf } from '../src/game/tiers.js';
import * as L from '../src/game/ladder.js';
import { newYut, PERSONAS } from '../src/game/yut.js';
import { FEMALE_GHOSTS } from '../src/game/network.js';
import { setProgress, setBonusOf, SET_BONUS } from '../src/lib/sets.js';
import { banter } from '../src/lib/banter.js';
import { breedOf } from '../src/game/breeds.js';

const seq = (xs) => { let i = 0; return () => xs[i++ % xs.length]; };
const ghostAt = (b, r) => b.tiles.findIndex((t) => t.type === 'ghost' && t.rarity === r && !t.boss);

test('콤보: 연달아 잡으면 퇴마 점수 1.5배·2배, 놓치면 끊긴다', () => {
  const b = getBoard('2'); const i = ghostAt(b, 'common');
  let s = E.newGame({ line: '2' });
  const catchOne = (st) => E.finishEncounter(E.land({ ...st, encounter: null }, i, seq([0.99])), { hits: 3, used: 1 });
  const p = TIERS[tierOf(b.tiles[i].ghost)].points;
  s = catchOne(s); assert.equal(s.points, p); assert.equal(s.combo, 1);
  s = catchOne(s); assert.equal(s.points, p + Math.round(p * 1.5)); assert.equal(s.combo, 2);
  s = catchOne(s); assert.equal(s.points, p + Math.round(p * 1.5) + p * 2); assert.match(s.log[0].text, /3연속 콤보 ×2/);
  assert.equal(s.earned, s.points, '모은 퇴마 점수는 따로 쌓여요 (순위판용)');
  s = E.finishEncounter(E.land(s, i, seq([0.99])), { hits: 0, used: 1 }); assert.equal(s.combo, 0);
  assert.equal(E.skipEncounter({ ...E.land(s, i, seq([0.99])), combo: 2 }).combo, 0);
});

test('보름달 밤: 10턴마다 3턴, 그동안 원귀 칸에 전설 원귀가 나올 수 있다', () => {
  let s = { ...E.newGame({ line: '2', rival: false }), turn: 9 };
  const r = E.takeTurn(s, seq([0.5]), [1, 2]);
  assert.equal(r.state.moon, E.MOON.turns); assert.ok(r.state.log.some((l) => l.moon));
  s = { ...E.newGame({ line: '2' }), moon: 2 };
  const i = ghostAt(getBoard('2'), 'common');
  const m = E.land(s, i, seq([0.1, 0.5]));
  assert.equal(GHOST_BY_CODE[m.encounter.code].rarity, 'legend'); assert.ok(m.log[0].moonLegend);
  const n = E.land({ ...s, moon: 0 }, i, seq([0.99]));
  assert.equal(n.encounter.code, getBoard('2').tiles[i].ghost);
});

test('금부적은 결계 한 겹을 먼저, 번개부적은 부적 한 장 더. 쓰면 사라진다', () => {
  const b = getBoard('2'); const i = ghostAt(b, 'legend');
  let s = { ...E.newGame({ line: '2' }), points: 100 };
  s = E.buy(E.buy(s, 'gold'), 'thunder'); assert.deepEqual(s.charms, { gold: 1, thunder: 1 }); assert.equal(s.points, 40);
  const g = E.land(s, i, seq([0.99]));
  assert.equal(g.encounter.gold, true); assert.equal(g.encounter.preset, 1); assert.equal(g.encounter.thunder, true);
  const plain = E.land(E.newGame({ line: '2' }), i, seq([0.99]));
  assert.equal(g.encounter.throws, plain.encounter.throws + 1);
  const done = E.finishEncounter(g, { hits: 5, used: 3 });
  assert.deepEqual(done.charms, { gold: 0, thunder: 0 }); assert.ok(done.caught[g.encounter.code]);
  // 보통 원귀(결계 1겹)에는 금부적을 아껴 둬요
  const c = E.land(s, ghostAt(b, 'common'), seq([0.99])); assert.equal(c.encounter.gold, false);
});

test('도감 세트: 같은 무리를 다 모으면 칭호와 다음 판 부적 +3', () => {
  const tigers = GHOSTS.filter((g) => g.category === 'tiger').map((g) => g.code);
  assert.equal(setBonusOf({}), 0);
  const dex = Object.fromEntries(tigers.map((c) => [c, 1]));
  assert.equal(setProgress(dex).find((x) => x.key === 'tiger').done, true);
  assert.equal(setBonusOf(dex), SET_BONUS);
  const g = E.newGame({ setBonus: SET_BONUS }); assert.equal(g.talismans, E.RULES.talismans + 3);
  assert.equal(setProgress({}).length, new Set(GHOSTS.map((x) => x.category)).size);
});

test('AI 강아지 말풍선: 세 마리 모두 상황마다 한마디가 있다', () => {
  for (const k of Object.keys(PERSONAS)) for (const kind of ['rivalCatch', 'rivalMiss', 'myCatch', 'myMiss', 'moon', 'ladder', 'serpent', 'capture', 'yut']) assert.ok(banter(k, kind, () => 0), `${k} ${kind}`);
  assert.equal(banter('aggressive', '없는일'), null);
});

test('승천 구슬: 얻으면 다음 이무기 한 번을 막고 사라진다', () => {
  let g = L.newLadder({ ais: ['careful'] });
  g = { ...g, players: g.players.map((p, i) => (i === 0 ? { ...p, pos: L.ORB_SQ[0] - 2 } : p)) };
  const a = L.roll(g, null, 2); assert.equal(a.ev.orb, true); assert.equal(a.game.players[0].orb, true);
  const head = Number(Object.keys(L.SERPENTS)[0]);
  const g2 = { ...a.game, players: a.game.players.map((p, i) => (i === 0 ? { ...p, pos: head - 3 } : p)) };
  const b = L.roll(g2, null, 3); assert.equal(b.ev.blocked, true); assert.equal(b.game.players[0].pos, head); assert.equal(b.game.players[0].orb, false);
  const c = L.roll({ ...g2, players: g2.players.map((p, i) => (i === 0 ? { ...p, orb: false } : p)) }, null, 3);
  assert.equal(c.game.players[0].pos, L.SERPENTS[head]);
  for (const n of L.ORB_SQ) assert.ok(!L.LADDERS[n] && !L.SERPENTS[n] && !L.GHOST_SQ.includes(n));
});

test('친구와 대결: 사람 친구 1~3명, 저장 검사도 통과한다', () => {
  const g = L.newLadder({ ais: ['friend', 'friend', 'friend'] });
  assert.equal(g.players.length, 4); assert.ok(g.players.every((p) => !p.ai));
  assert.deepEqual(g.players.slice(1).map((p) => p.name), ['친구 1', '친구 2', '친구 3']);
  assert.deepEqual(g.players.slice(1).map(breedOf), ['pomGold', 'pomBlackTan', 'maltese']);
  assert.equal(L.isValidLadderSave({ cfg: ['friend', 'friend', 'friend'], g }), true);
  const mixed = L.newLadder({ ais: ['friend', 'rush'] });
  assert.equal(mixed.players[2].ai, 'rush'); assert.equal(L.isValidLadderSave({ cfg: ['friend', 'rush'], g: mixed }), true);
});

test('윷놀이 귀신판에는 여자 귀신만 자리 잡는다', () => {
  for (let k = 0; k < 20; k += 1) {
    const g = newYut({ rng: seq([Math.random()]) });
    for (const code of Object.values(g.haunts)) assert.ok(FEMALE_GHOSTS.has(code), code);
    assert.equal(GHOST_BY_CODE[g.haunts.C].rarity, 'legend');
  }
});
