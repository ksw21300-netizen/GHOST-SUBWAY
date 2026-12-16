import { useEffect, useRef, useState } from 'react';
import { sfx } from '../utils/sound.js';

/**
 * 도깨비불 잡기: 구멍에서 나오는 도깨비불(🔥)을 눌러 잡아요.
 * 마을 사람(🧑‍🌾)을 누르면 1점이 깎여요. 나오는 순서는 서버가 정해 줍니다.
 */
export default function WhackGame({ payload, onFinish }) {
  const { seconds, holes, target, spawns } = payload;
  const [countdown, setCountdown] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [hits, setHits] = useState([]);
  const [pops, setPops] = useState([]); // +1 / -1 표시
  const hitsRef = useRef([]);
  const startAt = useRef(0);
  const done = useRef(false);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;

  // 3, 2, 1 준비
  useEffect(() => {
    if (countdown <= 0) return undefined;
    sfx.tap();
    const t = setTimeout(() => setCountdown((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [countdown]);

  // 게임 시계
  useEffect(() => {
    if (countdown > 0) return undefined;
    startAt.current = performance.now();
    const id = setInterval(() => {
      const ms = performance.now() - startAt.current;
      if (ms >= seconds * 1000) {
        clearInterval(id);
        setElapsed(seconds * 1000);
        if (!done.current) {
          done.current = true;
          finishRef.current({ hits: hitsRef.current });
        }
        return;
      }
      setElapsed(ms);
    }, 50);
    return () => clearInterval(id);
  }, [countdown, seconds]);

  const score = hits.reduce((s, h) => s + (spawns[h].type === 'fire' ? 1 : -1), 0);
  const hitSet = new Set(hits);

  const activeIn = (hole) =>
    spawns.findIndex((s, i) => s.hole === hole && !hitSet.has(i) && elapsed >= s.t && elapsed < s.t + s.stay);

  const whack = (hole) => {
    if (countdown > 0 || done.current) return;
    const idx = activeIn(hole);
    if (idx < 0) return;
    hitsRef.current = [...hitsRef.current, idx];
    setHits(hitsRef.current);
    const good = spawns[idx].type === 'fire';
    if (good) sfx.pop();
    else sfx.bad();
    const id = `${idx}-${Date.now()}`;
    setPops((p) => [...p, { id, hole, text: good ? '+1' : '-1', good }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 600);
  };

  const left = Math.max(0, Math.ceil(seconds - elapsed / 1000));

  return (
    <div className="whack-wrap">
      <div className="game-status">
        <span className={score >= target ? 'good' : ''}>
          점수 {score} / {target}
        </span>
        <span className={left <= 5 ? 'warn' : ''}>남은 시간 {left}초</span>
      </div>
      <div className="timebar">
        <span style={{ width: `${100 - (elapsed / (seconds * 1000)) * 100}%` }} />
      </div>
      <div className="whack" aria-label="도깨비불 잡기 판">
        {Array.from({ length: holes }, (_, hole) => {
          const idx = countdown > 0 ? -1 : activeIn(hole);
          const s = idx >= 0 ? spawns[idx] : null;
          return (
            <button
              key={hole}
              type="button"
              className={`hole ${s ? `up ${s.type}` : ''}`}
              onPointerDown={() => whack(hole)}
              aria-label={s ? (s.type === 'fire' ? '도깨비불!' : '마을 사람') : '빈 구멍'}
            >
              <span className="hole-pit" />
              <span className="hole-thing">{s ? (s.type === 'fire' ? '🔥' : '🧑‍🌾') : ''}</span>
              {pops
                .filter((p) => p.hole === hole)
                .map((p) => (
                  <span key={p.id} className={`pop ${p.good ? 'good' : 'bad'}`}>
                    {p.text}
                  </span>
                ))}
            </button>
          );
        })}
        {countdown > 0 && <div className="countdown">{countdown}</div>}
      </div>
      <p className="game-help">파랗게 타는 도깨비불만 골라 잡아요. 마을 사람은 누르면 안 돼요!</p>
    </div>
  );
}
