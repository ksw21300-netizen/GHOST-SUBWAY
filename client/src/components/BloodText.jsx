// 피가 뚝뚝 떨어지는 빨간 큰 글씨. 글자 몇 개 아래로 핏방울이 흘러내려요 (움직임 줄이기 설정이면 멈춰 있어요)
const DRIPS = [0, 2, 4, 6, 7]; // 핏방울이 맺히는 글자 자리 (공백 빼고 센 순서)

export default function BloodText({ text, as: Tag = 'h3', className = '', drips = true }) {
  let k = -1;
  return (
    <Tag className={`blood ${className}`} aria-label={text}>
      {[...text].map((ch, i) => {
        if (ch === ' ') return <span key={i} className="blood-sp" aria-hidden="true"> </span>;
        k += 1;
        const drip = drips && DRIPS.includes(k);
        return (
          <span key={i} className="blood-ch" aria-hidden="true">
            {ch}
            {drip && <i className="blood-drip" style={{ '--d': `${(k * 0.73) % 2.4}s`, '--l': `${22 + ((k * 17) % 26)}px`, '--x': `${30 + ((k * 23) % 40)}%` }} />}
          </span>
        );
      })}
    </Tag>
  );
}
