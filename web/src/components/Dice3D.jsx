import { useEffect, useState } from 'react';
// 눈 n이 앞을 보게 하는 회전값
const FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
function Face({ n }) {
  return <div className={`face f${n}`}>{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ display: 'grid', placeItems: 'center' }}>{PIPS[n].includes(i + 1) ? <i /> : null}</span>)}</div>;
}
function Die({ value, spinKey }) {
  const [rot, setRot] = useState([-20, 25]);
  useEffect(() => {
    if (!value) return;
    const [x, y] = FACE[value];
    const turns = 2 + Math.floor(Math.random() * 2);
    setRot(([px, py]) => [Math.ceil(px / 360) * 360 + 360 * turns + x, Math.ceil(py / 360) * 360 + 360 * turns + y]);
  }, [value, spinKey]);
  return (
    <div className="die3" style={{ transform: `rotateX(${rot[0]}deg) rotateY(${rot[1]}deg)` }}>
      {[1, 2, 3, 4, 5, 6].map((n) => <Face key={n} n={n} />)}
    </div>
  );
}
export default function Dice3D({ dice, spinKey, showSum }) {
  return (
    <div className="dice-layer" aria-live="polite">
      <div>
        <div className="dice-pair"><Die value={dice[0]} spinKey={spinKey} /><Die value={dice[1]} spinKey={spinKey} /></div>
        {showSum && <p className="dice-sum">{dice[0] + dice[1]}{dice[0] === dice[1] && <small>더블! 한 번 더</small>}</p>}
      </div>
    </div>
  );
}
