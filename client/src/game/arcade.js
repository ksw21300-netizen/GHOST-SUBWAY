// 도깨비 오락실 슬롯머신: 놀이 마당에서 번 퇴마 엽전을 걸고 돌려요 (진짜 돈은 쓰지 않아요).
// 그림은 행운 슬롯과 같은 실사 기계(components/slot)를 써요: 부적·승차권·도깨비·복주머니·저승사자·꽝.
//   복주머니 셋 = 잭팟: 쌓인 누적 잭팟 엽전 + 가장 센 퇴마 도구 '신칼'
//   도깨비 셋 = 대박: 건 엽전 ×10 + 금줄 / 부적 셋 ×5 / 승차권 셋 ×4
//   같은 그림 둘: 복주머니 ×2 · 도깨비 ×1.5 · 부적·승차권 ×1.2 / 저승사자 둘 이상: 꽝
// 한 판마다 건 엽전의 25%가 누적 잭팟에 쌓이고, 잭팟이 터지면 300엽전부터 다시 쌓여요.
// 돌려받는 비율은 평균 약 90%라, 오래 하면 조금씩 잃어요 (놀이 마당 미션으로 버는 게 기본이에요).
export const ARCADE = {
  bets: [10, 30, 50],
  weights: { talisman: 3, ticket: 3, dokkaebi: 2, pouch: 1.5, reaper: 1.3, miss: 2 },
  three: { dokkaebi: 10, talisman: 5, ticket: 4 },
  two: { pouch: 2, dokkaebi: 1.5, talisman: 1.2, ticket: 1.2 },
  seed: 300, feed: 0.25,
  jackpotTool: 'sinkal', bigTool: 'geumjul',
};
export const SYMBOL_NAME = { talisman: '부적', ticket: '승차권', dokkaebi: '도깨비', pouch: '복주머니', reaper: '저승사자', miss: '꽝' };
const KEYS = Object.keys(ARCADE.weights);
const TOTAL = KEYS.reduce((a, k) => a + ARCADE.weights[k], 0);
function reel(rng) { let x = rng() * TOTAL; for (const k of KEYS) { x -= ARCADE.weights[k]; if (x < 0) return k; } return 'miss'; }

/** 세 릴의 결과로 상을 정해요: { kind, jackpot, mult, coins, tools, text } (coins 는 돌려받는 엽전, 잭팟은 pool 을 받아요) */
export function judgeArcade(reels, bet, pool) {
  const n = (k) => reels.filter((x) => x === k).length;
  if (n('reaper') >= 2) return { kind: 'reaper', jackpot: false, mult: 0, coins: 0, tools: [], text: '저승사자가 엽전을 가져갔어요!' };
  if (n('pouch') === 3) return { kind: 'pouch', jackpot: true, mult: 0, coins: pool, tools: [ARCADE.jackpotTool], text: `잭팟! 누적 엽전 ${pool.toLocaleString()}과 가장 센 퇴마 도구 신칼을 받았어요!` };
  for (const k of ['dokkaebi', 'talisman', 'ticket']) {
    if (n(k) === 3) {
      const c = Math.round(bet * ARCADE.three[k]); const tools = k === 'dokkaebi' ? [ARCADE.bigTool] : [];
      return { kind: k, jackpot: k === 'dokkaebi', mult: ARCADE.three[k], coins: c, tools, text: `${SYMBOL_NAME[k]} 셋! 엽전 ${c}${tools.length ? ' + 금줄' : ''}` };
    }
  }
  for (const k of ['pouch', 'dokkaebi', 'talisman', 'ticket']) {
    if (n(k) === 2) { const c = Math.round(bet * ARCADE.two[k]); return { kind: k, jackpot: false, mult: ARCADE.two[k], coins: c, tools: [], text: `${SYMBOL_NAME[k]} 둘! 엽전 ${c}` }; }
  }
  return { kind: 'miss', jackpot: false, mult: 0, coins: 0, tools: [], text: '꽝! 다음 기회에' };
}

/** 한 판: 지갑에서 bet 을 빼고(무료 회전이면 빼지 않아요) 결과를 돌려줘요. 상태는 { coins, pool } */
export function spinArcade({ coins, pool = ARCADE.seed }, bet, { free = false, rng = Math.random } = {}) {
  if (!ARCADE.bets.includes(bet)) throw new Error('걸 수 있는 엽전은 10·30·50이에요');
  if (!free && coins < bet) throw new Error('엽전이 모자라요. 놀이 마당에서 미션을 해 보세요.');
  const reels = [reel(rng), reel(rng), reel(rng)];
  const fed = pool + Math.round(bet * ARCADE.feed);
  const prize = judgeArcade(reels, bet, fed);
  const nextPool = prize.kind === 'pouch' && prize.jackpot ? ARCADE.seed : fed;
  return { reels, prize, coins: coins - (free ? 0 : bet) + prize.coins, pool: nextPool };
}
