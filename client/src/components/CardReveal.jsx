import { useEffect, useRef, useState } from 'react';
import { usePlayer } from '../context/PlayerContext.jsx';
import Card from './Card.jsx';
import Modal from './Modal.jsx';
import { josa } from '../utils/josa.js';
import { sfx } from '../utils/sound.js';

const RARITY_TEXT = {
  common: '카드를 얻었어요!',
  rare: '희귀 카드가 나왔어요!',
  legend: '와! 전설 카드예요!'
};

/** 게임에서 이기면 카드 뒷면이 흔들리다 뒤집히며 요괴가 나타납니다 */
export default function CardReveal({ reward, achievements, onClose, onAgain, onDetail, againLabel = '한 판 더!' }) {
  const { meta, celebrate } = usePlayer();
  const shown = useRef(false);
  const [phase, setPhase] = useState('shake'); // shake → flip → done
  const { card, isNew, shardsGained } = reward;

  useEffect(() => {
    sfx.shake();
    const t0 = setTimeout(() => (card.rarity === 'legend' ? sfx.legend() : sfx.reveal()), 900);
    const t1 = setTimeout(() => setPhase('flip'), 900);
    const t2 = setTimeout(() => {
      setPhase('done');
      shown.current = true;
    }, 1600);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [card.rarity]);

  // 새 칭호는 카드를 다 보고 창을 닫을 때 알려 줍니다 (카드를 가리지 않도록)
  useEffect(
    () => () => {
      if (shown.current) celebrate(achievements);
    },
    [achievements, celebrate]
  );

  return (
    <Modal onClose={phase === 'done' ? onClose : undefined} label="새 카드">
      <div className={`reveal reveal-${card.rarity}`}>
        {card.rarity === 'legend' && phase !== 'shake' && <Confetti />}
        <div className={`flipper ${phase !== 'shake' ? 'flipped' : 'shaking'}`}>
          <div className="flip-face flip-back">
            <span className="talisman-seal">귀</span>
            <span className="talisman-text">귀신 요괴 카드</span>
          </div>
          <div className="flip-face flip-front">
            <Card card={card} size="lg" showCount={false} />
          </div>
        </div>
        <div className={`reveal-text ${phase === 'done' ? 'show' : ''}`}>
          <h2>{RARITY_TEXT[card.rarity]}</h2>
          <p>
            {isNew ? (
              <>
                <span className="new-badge">NEW</span> 도감에 <b>{josa(card.name, '이', '가')}</b> 새로 들어왔어요.
              </>
            ) : (
              <>
                <b>{card.name}</b> 카드가 또 나왔어요. 이제 {card.count}장이에요.
                {shardsGained > 0 && (
                  <span className="shard-gain">
                    <br />
                    대신 부적 조각 <b>{shardsGained}개</b>를 받았어요!
                  </span>
                )}
              </>
            )}
          </p>
          <p className="reveal-cat">
            {meta?.categories?.[card.category]?.emoji} {meta?.categories?.[card.category]?.label}
          </p>
          <div className="btn-row">
            <button className="btn btn-ghost" onClick={onDetail} type="button">
              이야기 읽기
            </button>
            <button className="btn btn-primary" onClick={onAgain} type="button">
              {againLabel}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 36 }, (_, i) => i);
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            animationDelay: `${(i % 9) * 0.08}s`,
            background: ['#ffd54a', '#ff6b6b', '#7c5cff', '#38bdf8', '#10b981'][i % 5]
          }}
        />
      ))}
    </div>
  );
}
