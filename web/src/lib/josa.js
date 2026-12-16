// 받침에 맞춰 조사를 골라 붙여요: jo('창귀', '이/가') → '창귀가', jo('강림차사', '을/를') → '강림차사를'
// 한글이 아니면 숫자 읽는 소리로 판단하고(1 일 → 받침 있음), 영어 등은 받침 없음으로 봐요.
const DIGIT_FINAL = { 0: true, 1: true, 2: false, 3: true, 4: false, 5: false, 6: true, 7: true, 8: true, 9: false };
/** 마지막 글자의 받침: 'none' | 'rieul'(ㄹ) | 'other' */
function finalOf(word) {
  const s = String(word ?? '').replace(/[\s)\]」』'"!?.…·]+$/u, '');
  const ch = s.at(-1);
  if (!ch) return 'none';
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) { const f = (c - 0xac00) % 28; return f === 0 ? 'none' : f === 8 ? 'rieul' : 'other'; }
  if (/\d/.test(ch)) return ch === '1' || ch === '7' || ch === '8' ? 'rieul' : DIGIT_FINAL[ch] ? 'other' : 'none';
  return 'none';
}
/** 단어 + 알맞은 조사. pair: '이/가' '을/를' '은/는' '과/와' '으로/로' '이에요/예요' */
export function jo(word, pair) {
  const [withF, withoutF] = pair.split('/');
  const f = finalOf(word);
  if (pair === '으로/로') return `${word}${f === 'other' ? '으로' : '로'}`;
  return `${word}${f === 'none' ? withoutF : withF}`;
}
