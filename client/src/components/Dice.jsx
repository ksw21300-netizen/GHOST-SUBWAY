// 주사위 한 개: 1~6의 점을 그립니다. rolling 이면 데굴데굴 구르는 모습
const PIPS = {
  1: [5],
  2: [1, 9],
  3: [1, 5, 9],
  4: [1, 3, 7, 9],
  5: [1, 3, 5, 7, 9],
  6: [1, 3, 4, 6, 7, 9]
};

export default function Dice({ value = 1, rolling = false }) {
  return (
    <span className={`die ${rolling ? 'rolling' : ''}`} aria-label={rolling ? '주사위 굴리는 중' : `주사위 ${value}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={PIPS[value]?.includes(i + 1) ? 'pip' : 'pip-empty'} />
      ))}
    </span>
  );
}
