import { readFileSync } from 'node:fs';
import { defaultRng, randInt, weightedPick } from './random.js';
import { dayKey } from './progress.js';

/*
 * 지하철 귀신 사냥 보드게임 규칙 (DB와 상관없는 순수 함수)
 * - 주사위 두 개를 굴린 합만큼 지금 노선을 따라 이동합니다.
 * - 같은 숫자가 나오면(더블) 한 번 더 굴릴 수 있어요 (승차권 안 씀).
 * - 끝 역에 닿으면 방향을 바꿔 되돌아가고, 2호선은 한 바퀴 돕니다.
 * - 도착한 역이 귀신 역이면 귀신이 출몰하고, 부적 상자·쉼터 역도 있어요.
 */

export const MAP = JSON.parse(readFileSync(new URL('../data/subway.json', import.meta.url), 'utf8'));
export const LINE_MAP = new Map(MAP.lines.map((l) => [l.id, l]));

export const TICKETS = { start: 10, max: 30, perRoll: 1, dailyBonus: 5, gameWinBonus: 2, restBonus: 1, terminalBonus: 1 };

// 귀신 등급별 퇴치 규칙: 부적 카메라로 몇 번 찍어야 하는지, 제한 시간
export const ENCOUNTER_RULES = {
  common: { hits: 1, seconds: 25, speed: 1 },
  rare: { hits: 2, seconds: 25, speed: 1.35 },
  legend: { hits: 3, seconds: 30, speed: 1.7 }
};

export function stationOf(key) {
  return MAP.stations[key];
}

export function rollDice(rng = defaultRng) {
  return [randInt(6, rng) + 1, randInt(6, rng) + 1];
}

/** 지금 자리에서 steps 칸 이동. 지나간 역 번호를 path 로 돌려줍니다. */
export function move(line, pos, dir, steps) {
  const n = line.stations.length;
  const path = [];
  let bounced = false;
  for (let i = 0; i < steps; i += 1) {
    if (line.loop) {
      pos = (pos + dir + n) % n;
    } else {
      if (pos + dir < 0 || pos + dir >= n) {
        dir = -dir; // 종점에 닿으면 되돌아가요
        bounced = true;
      }
      pos += dir;
    }
    path.push(pos);
  }
  return { pos, dir, path, bounced };
}

const getCaught = (board, key) => (board.caught?.get ? board.caught.get(key) : board.caught?.[key]);
export function setCaught(board, key, value) {
  if (board.caught?.set) board.caught.set(key, value);
  else board.caught = { ...(board.caught || {}), [key]: value };
}

export function caughtToday(board, key, now = new Date()) {
  return getCaught(board, key) === dayKey(now);
}

/** 같은 노선에서 가장 가까운 환승역 (지금 역 제외) */
export function nearestTransfer(line, pos) {
  const n = line.stations.length;
  for (let d = 1; d < n; d += 1) {
    for (const p of [pos + d, pos - d]) {
      const idx = line.loop ? (p + n) % n : p;
      if (idx < 0 || idx >= n) continue;
      if (stationOf(line.stations[idx].key).lines.length > 1) return idx;
    }
  }
  return pos;
}

/** 같은 노선에서 아직 없는 전설·희귀 귀신이 있는 가장 가까운 역 (부적 상자 힌트) */
export function treasureHint(line, pos, owned, creatureMap) {
  const n = line.stations.length;
  let best = null;
  line.stations.forEach((s, idx) => {
    const st = stationOf(s.key);
    const c = st.ghost && creatureMap.get(st.ghost);
    if (!c || owned.has(c.code) || c.rarity === 'common') return;
    const dist = line.loop ? Math.min(Math.abs(idx - pos), n - Math.abs(idx - pos)) : Math.abs(idx - pos);
    const score = (c.rarity === 'legend' ? 0 : 1000) + dist; // 전설 먼저, 그다음 가까운 곳
    if (dist > 0 && (!best || score < best.score)) {
      best = { idx, dist, score, rarity: c.rarity, station: s.label, category: c.category };
    }
  });
  if (!best) return null;
  const { score: _score, ...hint } = best; // 점수는 고를 때만 쓰고 돌려주지 않아요
  return hint;
}

export const EVENTS = [
  { id: 'tickets', weight: 3, icon: '🎫', text: '바닥에서 승차권 2장을 주웠어요!' },
  { id: 'shards', weight: 3, icon: '🪄', text: '부적 조각 2개를 발견했어요!' },
  { id: 'extraRoll', weight: 2, icon: '🚄', text: '급행열차를 탔어요! 주사위를 한 번 더 굴려요.' },
  { id: 'reverse', weight: 1, icon: '🔄', text: '반대 방향 열차로 갈아탔어요.' },
  { id: 'warp', weight: 2, icon: '🌀', text: '비밀 통로를 찾았어요! 가장 가까운 환승역으로 순간이동!' },
  { id: 'hint', weight: 2, icon: '🗺️', text: '역무원 할아버지가 귀한 귀신이 나오는 역을 알려 주셨어요.' }
];

const addTickets = (board, n) => {
  board.tickets = Math.min(TICKETS.max, (board.tickets || 0) + n);
};

/**
 * 도착한 역에서 무슨 일이 생기는지 정합니다.
 * 반환값의 encounter 가 있으면 서버가 포획 판(세션)을 만들어야 합니다.
 */
export function resolveLanding({ board, player, line, creatureMap, owned, now = new Date() }, rng = defaultRng) {
  const key = line.stations[board.pos].key;
  const st = stationOf(key);
  const events = [];

  if (st.kind === 'event') {
    const ev = weightedPick(EVENTS, (e) => e.weight, rng);
    const result = { type: 'event', id: ev.id, icon: ev.icon, text: ev.text };
    if (ev.id === 'tickets') addTickets(board, 2);
    if (ev.id === 'shards') player.shards = (player.shards || 0) + 2;
    if (ev.id === 'extraRoll') board.freeRoll = true;
    if (ev.id === 'reverse') board.dir = -board.dir;
    if (ev.id === 'hint') {
      const hint = treasureHint(line, board.pos, owned, creatureMap);
      result.hint = hint;
      if (!hint) result.text = '역무원 할아버지가 "이 노선의 귀한 귀신은 벌써 다 잡았구나!" 하고 웃으셨어요.';
    }
    events.push(result);
    if (ev.id === 'warp') {
      board.pos = nearestTransfer(line, board.pos);
      result.warpTo = board.pos;
      // 순간이동한 역에서 다시 한 번 무슨 일이 생기는지 봅니다 (환승역은 늘 귀신 역)
      const next = resolveLanding({ board, player, line, creatureMap, owned, now }, rng);
      return { events: [...events, ...next.events], encounter: next.encounter };
    }
    return { events };
  }

  if (st.kind === 'rest') {
    addTickets(board, TICKETS.restBonus);
    events.push({ type: 'rest', icon: '☕', text: '역 안 쉼터에서 쉬었어요. 승차권 1장을 받았어요.' });
    return { events };
  }

  if (caughtToday(board, key, now)) {
    events.push({ type: 'calm', icon: '🌙', text: '오늘은 이미 이 역의 귀신을 퇴치했어요. 내일 다시 나타날 거예요.' });
    return { events };
  }

  const creature = creatureMap.get(st.ghost);
  return { events, encounter: { stationKey: key, code: creature.code, rarity: creature.rarity } };
}

/** 주사위 굴리기 한 번 (승차권 계산 포함). board 를 직접 바꿉니다. */
export function takeTurn({ board, player, creatureMap, owned, now = new Date() }, rng = defaultRng) {
  const line = LINE_MAP.get(board.line);
  if (!line) throw Object.assign(new Error('먼저 탈 노선을 골라 주세요.'), { status: 400 });

  const free = board.freeRoll;
  if (!free) {
    if ((board.tickets || 0) < TICKETS.perRoll) {
      throw Object.assign(new Error('승차권이 없어요. 훈련소 게임에서 이기거나 내일 출석 선물을 받으면 생겨요!'), { status: 400 });
    }
    board.tickets -= TICKETS.perRoll;
  }
  board.freeRoll = false;

  const dice = rollDice(rng);
  const doubles = dice[0] === dice[1];
  const moved = move(line, board.pos, board.dir, dice[0] + dice[1]);
  board.pos = moved.pos;
  board.dir = moved.dir;

  const events = [];
  if (moved.bounced) {
    addTickets(board, TICKETS.terminalBonus);
    events.push({ type: 'terminal', icon: '🔚', text: '종점에 닿아서 반대 방향으로 돌아왔어요. 승차권 1장 보너스!' });
  }
  if (doubles) {
    board.freeRoll = true;
    events.push({ type: 'doubles', icon: '🎲', text: `${dice[0]} 더블! 이번 일을 마치면 한 번 더 굴릴 수 있어요.` });
  }

  const landing = resolveLanding({ board, player, line, creatureMap, owned, now }, rng);
  return { dice, doubles, free, path: moved.path, events: [...events, ...landing.events], encounter: landing.encounter };
}

/** 포획 결과 판정: 정해진 횟수만큼 맞혀야 하고, 너무 빠르면 무효 */
export function judgeCatch(secret, { hits } = {}, elapsedMs = Infinity) {
  const rule = ENCOUNTER_RULES[secret.rarity];
  const n = Number(hits);
  if (!Number.isInteger(n) || n < 0) return { caught: false, message: '기록이 이상해요.' };
  if (n < rule.hits) return { caught: false, message: '귀신이 도망갔어요! 다음에 다시 도전해요.' };
  if (elapsedMs < rule.hits * 800) return { caught: false, message: '너무 빨리 끝났어요. 다시 도전해 볼까요?' };
  return { caught: true, message: '퇴치 성공! 귀신을 부적 카드에 담았어요.' };
}

/** 화면에 보낼 지도. 이미 모은 귀신만 이름·그림을 보여 줍니다. */
export function publicMap(owned, board, creatureMap, now = new Date()) {
  return {
    lines: MAP.lines.map((l) => ({
      id: l.id,
      name: l.name,
      color: l.color,
      loop: l.loop,
      stations: l.stations.map((s) => {
        const st = stationOf(s.key);
        const c = st.ghost && creatureMap.get(st.ghost);
        const ghost = c
          ? {
              category: c.category,
              rarity: c.rarity,
              owned: owned.has(c.code),
              ...(owned.has(c.code) ? { code: c.code, name: c.name, emoji: c.emoji } : {})
            }
          : null;
        return {
          key: s.key,
          label: s.label,
          kind: st.kind,
          transfers: st.lines.filter((id) => id !== l.id),
          ghost,
          caughtToday: caughtToday(board, s.key, now)
        };
      })
    }))
  };
}
