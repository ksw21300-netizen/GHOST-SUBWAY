// 놀이 마당 미션 · 퇴마 도구 · 노선도
import test from 'node:test';
import assert from 'node:assert/strict';
import MAP from '../src/data/metro_map.json' with { type: 'json' };
import METRO from '../src/data/metro.json' with { type: 'json' };
import { FOLK, FOLK_KEYS, mukjjippaStep, paengiTick, PAENGI, throwHits, TUHO, BISEOK, zoneChance, DDAKJI_ZONE, jegiCanKick } from '../src/game/folk.js';
import { TOOLS, TOOL_KEYS, combineTools, boostEncounter, MAX_TOOLS_PER_HUNT } from '../src/game/tools.js';
import { rewardFolk, buyTool, spendTools, getState, setState } from '../src/lib/store.js';
import * as E from '../src/game/engine.js';

test('전통 놀이 미션 7가지와 규칙', () => {
  assert.deepEqual(FOLK_KEYS, ['ddakji', 'gonggi', 'jegi', 'mukjjippa', 'tuho', 'biseok', 'paengi']);
  for (const k of FOLK_KEYS) assert.ok(FOLK[k].reward > 0 && FOLK[k].desc.length > 10);
  // 묵찌빠: 첫 판 비기면 다시, 이기면 공격, 공격하는 쪽과 같은 손이면 공격하는 쪽이 이겨요
  assert.deepEqual(mukjjippaStep(null, 'rock', 'rock'), { attacker: null, done: false, winner: null });
  assert.equal(mukjjippaStep(null, 'rock', 'scissors').attacker, 'me');
  assert.equal(mukjjippaStep(null, 'rock', 'paper').attacker, 'them');
  assert.deepEqual(mukjjippaStep('me', 'paper', 'paper'), { attacker: 'me', done: true, winner: 'me' });
  assert.equal(mukjjippaStep('them', 'scissors', 'scissors').winner, 'them');
  assert.equal(mukjjippaStep('me', 'rock', 'paper').attacker, 'them', '공격 중에도 진 손이 나오면 공격이 넘어가요');
  // 팽이: 그냥 두면 멈추고, 마구 치면 넘어져요
  assert.equal(paengiTick(PAENGI.start, 4).stopped, true);
  assert.equal(paengiTick(PAENGI.start, 0.1, 3).fell, true);
  assert.equal(throwHits(0.5, 0.7, TUHO), true); assert.equal(throwHits(0.75, 0.7, TUHO), false); assert.equal(throwHits(0.5, 0.95, BISEOK), false);
  assert.equal(zoneChance(0.8, DDAKJI_ZONE), 1); assert.equal(zoneChance(0.65, DDAKJI_ZONE), 0.4); assert.equal(zoneChance(0.2, DDAKJI_ZONE), 0);
  assert.equal(jegiCanKick(0.8), true); assert.equal(jegiCanKick(0.3), false);
});

test('엽전: 놀이마다 하루 5번까지 받고, 도구를 사고, 쓰면 하나씩 줄어요', () => {
  setState((s) => ({ ...s, coins: 0, tools: {}, folk: null }));
  for (let i = 0; i < 5; i += 1) assert.equal(rewardFolk('jegi', 20), 20);
  assert.equal(rewardFolk('jegi', 20), 0, '여섯 번째는 0');
  assert.equal(rewardFolk('tuho', 20), 20, '다른 놀이는 따로 세요');
  assert.equal(getState().coins, 120);
  assert.throws(() => buyTool('sinkal', 999));
  buyTool('salt', TOOLS.salt.cost); buyTool('salt', TOOLS.salt.cost); buyTool('cross', TOOLS.cross.cost);
  assert.equal(getState().coins, 120 - 25 * 2 - 50); assert.deepEqual(getState().tools, { salt: 2, cross: 1 });
  assert.deepEqual(spendTools(['salt', 'cross', 'bell']), ['salt', 'cross'], '없는 도구는 못 써요');
  assert.deepEqual(getState().tools, { salt: 1, cross: 0 });
});

test('악마의 부적: 1000엽전, 어떤 귀신이든 얼어붙게(흔들림·빠르기 0, 피하지 못함), 바로 눈앞, 범위 1.6배', () => {
  assert.equal(TOOLS.devil.cost, 1000); assert.equal(TOOLS.devil.best, true);
  assert.ok(Object.values(TOOLS).every((t) => t === TOOLS.devil || t.cost < TOOLS.devil.cost), '가장 비싼 부적');
  const fx = combineTools(['devil']);
  assert.equal(fx.sway, 0); assert.equal(fx.speed, 0); assert.equal(fx.freeze, true); assert.equal(fx.reveal, true); assert.ok(Math.abs(fx.radius - 1.6) < 1e-9);
  const boss = E.makeEncounter('g118', 0, { ...E.newGame(), talismans: 12 });
  const b = boostEncounter(boss, ['devil', 'salt']);
  assert.equal(b.fx.freeze, true); assert.ok(b.fx.radius > 2);
});

test('퇴마 도구 11가지: 결계·부적·흔들림·범위에 효과, 결계는 적어도 한 번은 맞혀야', () => {
  assert.equal(TOOL_KEYS.length, 11);
  for (const k of ['bell', 'salt', 'cross', 'geumjul']) assert.ok(TOOLS[k]);
  const fx = combineTools(['bell', 'salt', 'beans', 'mirror']);
  assert.equal(fx.sway, 0.5); assert.ok(Math.abs(fx.radius - 1.4) < 1e-9); assert.equal(fx.throws, 2); assert.equal(fx.reveal, false, `${MAX_TOOLS_PER_HUNT}개까지만 써요`);
  const enc = E.makeEncounter('g118', 0, { ...E.newGame(), talismans: 12 });
  const b = boostEncounter(enc, ['sinkal', 'cross', 'beans']);
  assert.equal(b.preset, 3); assert.equal(b.throws, enc.throws + 2); assert.equal(b.free, 2);
  const small = E.makeEncounter('g043', 0, E.newGame());
  assert.equal(boostEncounter(small, ['sinkal']).preset, small.hits - 1, '결계 1겹 원귀는 미리 쳐 둘 수 없어요');
  // 도구로 미리 친 결계도 포획에 쳐 줘요 (AR 포획 결과 hits 에 미리 친 겹이 들어 있어요)
  const s = { ...E.newGame(), talismans: 12 }; const g = E.land(s, 0, () => 0.5);
  const st = { ...g, encounter: b };
  const done = E.finishEncounter(st, { hits: b.hits, used: 3 });
  assert.ok(done.caught.g118);
});

test('노선도: 수도권 19개 노선, 서울 역은 모두 있고, 서해선·김포골드라인도 이어져 있어요', () => {
  assert.equal(MAP.lines.length, 19);
  for (const n of Object.keys(METRO.stations)) assert.ok(MAP.stations[n], n);
  for (const id of MAP.lines.map((l) => l.id)) assert.ok(MAP.edges.some((e) => e[0] === id), id);
  for (const id of ['seohae', 'gimpo']) assert.ok(MAP.edges.filter((e) => e[0] === id).length >= 8, id);
  assert.ok(Object.values(MAP.stations).filter((s) => s.out).length > 200, '서울 밖 역도 그려요');
  for (const [, a, b] of MAP.edges) assert.ok(MAP.stations[a] && MAP.stations[b]);
  // 가로·세로·45도로만 (꺾이는 곳은 via 로 따로)
  let off = 0; let n = 0;
  for (const [, a, b, via] of MAP.edges) {
    const pts = [MAP.stations[a], via ? { x: via[0], y: via[1] } : null, MAP.stations[b]].filter(Boolean);
    for (let i = 0; i < pts.length - 1; i += 1) {
      const ang = ((Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x) * 180) / Math.PI + 360) % 45;
      off += Math.min(ang, 45 - ang); n += 1;
    }
  }
  assert.ok(off / n < 4, `평균 ${off / n}°`);
});

test('놀이 마당 도전 엽전: 놀이마다 2~5개, 상은 낸 엽전보다 커요. 처음 30개, 모자라면 하루 한 번 용돈', async () => {
  const { playCost, FOLK_KEYS: KEYS, FOLK: F, MINI_COIN, STARTER_COINS, ALLOWANCE } = await import('../src/game/folk.js');
  const { payFolk, grantStarter, claimAllowance, allowanceReady } = await import('../src/lib/store.js');
  for (const k of [...KEYS, ...Object.keys(MINI_COIN)]) {
    const c = playCost(k); assert.ok(c >= 2 && c <= 5, `${k} ${c}`);
    assert.ok((F[k]?.reward ?? MINI_COIN[k]) >= c * 3, `${k}: 상이 도전 엽전의 3배 이상`);
  }
  assert.equal(playCost('gonggi'), 5); assert.equal(playCost('rps'), 2);
  setState((s) => ({ ...s, coins: 4, starterCoins: false, allowanceDay: null }));
  assert.throws(() => payFolk(5)); payFolk(3); assert.equal(getState().coins, 1);
  assert.equal(grantStarter(STARTER_COINS), 30); assert.equal(grantStarter(STARTER_COINS), 0, '한 번만'); assert.equal(getState().coins, 31);
  assert.equal(allowanceReady(getState(), ALLOWANCE.below), false, '엽전이 넉넉하면 용돈 없음');
  setState((s) => ({ ...s, coins: 2 }));
  assert.equal(claimAllowance(ALLOWANCE.coins, ALLOWANCE.below), 10); assert.equal(claimAllowance(ALLOWANCE.coins, ALLOWANCE.below), 0, '하루 한 번');
  assert.equal(getState().coins, 12);
});
