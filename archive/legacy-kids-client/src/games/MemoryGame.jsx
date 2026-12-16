import { useEffect, useRef, useState } from 'react';
import CardArt from '../components/CardArt.jsx';
import { sfx } from '../utils/sound.js';

/** 짝 맞추기: 같은 요괴 두 장을 찾아요. 정해진 횟수 안에 모두 찾으면 승리! */
export default function MemoryGame({ payload, onFinish, meta }) {
  const { faces, deck, maxTurns } = payload;
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(() => new Set());
  const [turnCount, setTurnCount] = useState(0);
  const [locked, setLocked] = useState(false);
  const turns = useRef([]);
  const done = useRef(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    setTimeout(() => onFinish({ turns: turns.current }), 600);
  };

  const flip = (i) => {
    if (locked || done.current || matched.has(i) || flipped.includes(i)) return;
    sfx.flip();
    if (flipped.length === 0) return setFlipped([i]);

    const [a] = flipped;
    turns.current.push([a, i]);
    setTurnCount(turns.current.length);
    setFlipped([a, i]);

    if (deck[a] === deck[i]) {
      setTimeout(() => sfx.match(), 120);
      const next = new Set(matched).add(a).add(i);
      setMatched(next);
      setFlipped([]);
      if (next.size === deck.length) finish();
      else if (turns.current.length >= maxTurns) finish();
    } else {
      setLocked(true);
      setTimeout(() => sfx.wrong(), 350);
      timer.current = setTimeout(() => {
        setFlipped([]);
        setLocked(false);
        if (turns.current.length >= maxTurns) finish();
      }, 800);
    }
  };

  const cols = deck.length <= 12 ? 4 : 5;
  const left = maxTurns - turnCount;

  return (
    <div className="memory-wrap">
      <div className="game-status">
        <span>찾은 짝 {matched.size / 2} / {faces.length}</span>
        <span className={left <= 5 ? 'warn' : ''}>남은 기회 {Math.max(left, 0)}번</span>
      </div>
      <div className="memory" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {deck.map((faceIdx, i) => {
          const open = flipped.includes(i) || matched.has(i);
          const face = faces[faceIdx];
          const cat = meta?.categories?.[face.category] || {};
          return (
            <button
              key={i}
              type="button"
              className={`mcard ${open ? 'open' : ''} ${matched.has(i) ? 'matched' : ''}`}
              onClick={() => flip(i)}
              aria-label={open ? face.name : `${i + 1}번 카드`}
            >
              <span className="mcard-inner">
                <span className="mcard-back">?</span>
                <span className="mcard-front">
                  <CardArt emoji={face.emoji || cat.emoji || '❓'} category={face.category} rarity={face.rarity} color={cat.color} />
                  <span className="mcard-name">{face.name}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="game-help">두 장씩 뒤집어 같은 요괴를 찾아요. 이 판에 나온 요괴 중 하나가 카드로 나와요!</p>
    </div>
  );
}
