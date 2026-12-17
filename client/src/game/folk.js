// 놀이 마당: 전통 놀이 미션의 규칙(순수 함수). 화면은 components/FolkGames.jsx.
// 도전할 때마다 엽전 2~5개를 내고(cost), 성공하면 퇴마 엽전을 받아요(reward, 놀이마다 하루 5번까지).
// 오늘 상을 다 받은 놀이는 엽전 없이 연습으로 할 수 있어요.
export const FOLK = {
  ddakji: { cost: 3, name: '딱지치기', reward: 15, desc: '힘 막대가 초록 칸에 왔을 때 내리쳐 상대 딱지를 뒤집어요. 기회 3번.' },
  gonggi: { cost: 5, name: '공기놀이', reward: 25, desc: '돌을 던진 사이 바닥 돌을 줍고, 떨어지는 돌을 받아요. 1단·2단·3단을 넘겨요.' },
  jegi: { cost: 4, name: '제기차기', reward: 20, desc: '제기가 발 높이(노란 띠)에 왔을 때 차 올려요. 10번 연속이면 성공.' },
  mukjjippa: { cost: 3, name: '묵찌빠', reward: 15, desc: '가위바위보로 공격을 정하고, 공격하는 쪽이 같은 손을 내게 만들면 이겨요.' },
  tuho: { cost: 4, name: '투호', reward: 20, desc: '방향과 힘을 맞춰 화살을 항아리에 넣어요. 5개 가운데 3개.' },
  biseok: { cost: 4, name: '비석치기', reward: 20, desc: '돌을 던져 세워 둔 비석을 쓰러뜨려요. 기회 3번.' },
  paengi: { cost: 4, name: '팽이치기', reward: 20, desc: '채찍질로 팽이를 10초 동안 돌려요. 너무 세게 치면 넘어져요.' },
};
export const FOLK_KEYS = Object.keys(FOLK);
export const DAILY_FOLK_WINS = 5;
// 노름판 셋도 놀이 마당에서 할 수 있어요
export const MINI_COIN = { rps: 10, holjjak: 10, yabawi: 20 };
// 노름판 셋의 도전 엽전: 운이 큰 가위바위보·홀짝은 2개, 상이 큰 야바위는 4개
export const MINI_COST = { rps: 2, holjjak: 2, yabawi: 4 };
/** 도전 엽전: 쉽고 상이 작은 놀이는 2~3개, 어렵거나 상이 큰 놀이는 4~5개 */
export const playCost = (key) => FOLK[key]?.cost ?? MINI_COST[key] ?? 3;
// 엽전이 없는 사람을 위해: 처음 오면 30개, 엽전이 5개보다 적으면 하루 한 번 도깨비 용돈 10개
export const STARTER_COINS = 30;
export const ALLOWANCE = { coins: 10, below: 5 };

/** 막대(0~1)가 [a, b] 안이면 1, 가까우면 0.4, 아니면 0 (딱지치기 성공 확률) */
export function zoneChance(v, [a, b], near = 0.08) {
  if (v >= a && v <= b) return 1;
  if (v >= a - near && v <= b + near) return 0.4;
  return 0;
}
export const DDAKJI_ZONE = [0.7, 0.88];

/** 투호·비석치기: 방향(0~1, 0.5가 가운데)과 힘(0~1)이 둘 다 맞아야 들어가요 */
export const TUHO = { aim: 0.11, power: [0.58, 0.8], arrows: 5, need: 3 };
export const BISEOK = { aim: 0.08, power: [0.62, 0.84], tries: 3 };
export const throwHits = (aim, power, rule) => Math.abs(aim - 0.5) <= rule.aim && power >= rule.power[0] && power <= rule.power[1];

/** 묵찌빠 한 수: { attacker, done, winner }  me·them 은 rock|scissors|paper, attacker 는 'me'|'them'|null */
const BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
export function mukjjippaStep(attacker, me, them) {
  if (me === them) {
    if (!attacker) return { attacker: null, done: false, winner: null };      // 첫 가위바위보 비김: 다시
    return { attacker, done: true, winner: attacker };                         // 공격하는 쪽이 같은 손을 내게 했어요
  }
  const next = BEATS[me] === them ? 'me' : 'them';
  return { attacker: next, done: false, winner: null };
}

/** 팽이: 기운이 0 이하면 멈추고, 100 을 넘으면 넘어져요 */
export const PAENGI = { decay: 18, whip: 24, start: 60, max: 100, seconds: 10 };
export function paengiTick(energy, dt, whips = 0) {
  const e = energy - PAENGI.decay * dt + PAENGI.whip * whips;
  return { energy: e, fell: e > PAENGI.max, stopped: e <= 0 };
}

/** 제기: 발 높이 띠 (판 높이 비율) */
export const JEGI = { zone: [0.7, 0.9], need: 10 };
export const jegiCanKick = (y) => y >= JEGI.zone[0] && y <= JEGI.zone[1];

/** 공기: 단계마다 던진 돌이 떠 있는 동안 주워야 하는 돌 수 */
export const GONGGI = { rounds: [1, 2, 4], air: 1.7, catchWindow: 0.3 };
