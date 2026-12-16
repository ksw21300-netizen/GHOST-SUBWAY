// 오늘의 임무: 날마다 세 가지가 바뀌어요 (한국 시간 기준). 귀신 마블에서 하는 일로 채우고, 다 채우면 퇴마 점수를 받아요.
// 순수 함수만 두고, 저장은 store.js 가 해요.
import { LINES } from '../game/board.js';
import { kstDay } from './fortune.js';

const hash = (s) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 2166136261);

// e: { type: 'catch' | 'slot' | 'express' | 'transfer' | 'blank' | 'win' | 'shop', rarity?, boss?, line? }
const TEMPLATES = [
  { id: 'catch3', goal: 3, reward: 30, text: () => '원귀 3마리 잡기', on: (e) => e.type === 'catch' },
  { id: 'rare1', goal: 1, reward: 30, text: () => '희귀 이상 원귀 1마리 잡기', on: (e) => e.type === 'catch' && e.rarity !== 'common' },
  { id: 'legend1', goal: 1, reward: 60, text: () => '전설 원귀 1마리 잡기', on: (e) => e.type === 'catch' && e.rarity === 'legend' },
  { id: 'boss1', goal: 1, reward: 80, text: () => '종점 보스 원귀 퇴치하기', on: (e) => e.type === 'catch' && e.boss },
  { id: 'slot2', goal: 2, reward: 20, text: () => '행운 슬롯 2번 돌리기', on: (e) => e.type === 'slot' },
  { id: 'express1', goal: 1, reward: 20, text: () => '급행열차 1번 타기', on: (e) => e.type === 'express' },
  { id: 'transfer1', goal: 1, reward: 25, text: () => '환승역에서 다른 노선으로 갈아타기', on: (e) => e.type === 'transfer' },
  { id: 'blank3', goal: 3, reward: 15, text: () => '꽝 칸 3번 밟기 (꽝도 모으면 상이에요)', on: (e) => e.type === 'blank' },
  { id: 'win1', goal: 1, reward: 50, text: () => 'AI 퇴마사와의 대결에서 이기기', on: (e) => e.type === 'win' },
  { id: 'line2', goal: 2, reward: 40, text: (m) => `${m.lineName} 판에서 원귀 2마리 잡기`, on: (e, m) => e.type === 'catch' && e.line === m.line },
];

/** 그날의 임무 세 개 (같은 날이면 누구나 같은 임무) */
export function missionsFor(day = kstDay()) {
  let x = hash(`mission:${day}`) || 1;
  const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const pool = [...TEMPLATES].sort(() => r() - 0.5);
  // 원귀 잡기 임무는 하나만 고르고(너무 비슷하지 않게), 나머지는 다른 종류에서
  const catchy = pool.filter((t) => ['catch3', 'rare1', 'legend1', 'boss1', 'line2'].includes(t.id));
  const other = pool.filter((t) => !catchy.includes(t));
  const pick = [catchy[0], other[0], other[1]];
  const line = LINES[Math.floor(r() * LINES.length)];
  return pick.map((t) => {
    const m = { id: t.id, goal: t.goal, reward: t.reward, line: line.id, lineName: line.name };
    return { ...m, text: t.text(m) };
  });
}
const TEMPLATE = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

/** 저장된 진행 상태를 오늘 것으로 (날이 바뀌면 새로) */
export const todayProgress = (saved, day = kstDay()) => (saved?.day === day ? saved : { day, prog: {}, done: {} });

/** 일 하나를 반영해요: { progress, completed: [임무...] } */
export function applyMission(saved, e, day = kstDay()) {
  const progress = todayProgress(saved, day);
  const prog = { ...progress.prog }; const done = { ...progress.done }; const completed = [];
  for (const m of missionsFor(day)) {
    if (done[m.id] || !TEMPLATE[m.id].on(e, m)) continue;
    prog[m.id] = Math.min(m.goal, (prog[m.id] || 0) + 1);
    if (prog[m.id] >= m.goal) { done[m.id] = true; completed.push(m); }
  }
  return { progress: { day, prog, done }, completed };
}

/** 게임 기록에서 이번에 새로 생긴 일들 (내가 한 일만) */
export function eventsFromLog(prevLog = [], nextLog = [], line) {
  const i = prevLog.length ? nextLog.indexOf(prevLog[0]) : nextLog.length;
  const fresh = (i < 0 ? nextLog.slice(0, 6) : nextLog.slice(0, i)).filter((l) => !l.rival && !l.mission);
  const out = [];
  for (const l of fresh.reverse()) {
    if (l.caught) out.push({ type: 'catch', rarity: l.rarity, boss: !!l.boss, line });
    else if (l.slot) out.push({ type: 'slot' });
    else if (l.express) out.push({ type: 'express' });
    else if (l.transfer) out.push({ type: 'transfer' });
    else if (l.blank) out.push({ type: 'blank' });
  }
  return out;
}
