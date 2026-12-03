// 테스트에서 같은 결과를 재현할 수 있도록 rng(0~1 사이 수를 돌려주는 함수)를 주입받습니다.
export const defaultRng = Math.random;

export function randInt(n, rng = defaultRng) {
  return Math.floor(rng() * n);
}

export function shuffle(list, rng = defaultRng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = randInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample(list, n, rng = defaultRng) {
  return shuffle(list, rng).slice(0, n);
}

export function weightedPick(items, weightOf, rng = defaultRng) {
  const weights = items.map(weightOf);
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return items[randInt(items.length, rng)];
  let r = rng() * total;
  for (let i = 0; i < items.length; i += 1) {
    r -= weights[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}
