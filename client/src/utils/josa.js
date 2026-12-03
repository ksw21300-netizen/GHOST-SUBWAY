// 받침에 따라 '이/가', '을/를', '은/는' 을 골라 붙입니다
export function josa(word = '', withBatchim, withoutBatchim) {
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${word}${withBatchim}(${withoutBatchim})`;
  const hasBatchim = (last - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? withBatchim : withoutBatchim}`;
}
