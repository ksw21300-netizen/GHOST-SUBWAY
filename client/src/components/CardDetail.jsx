import { useEffect, useState } from 'react';
import { usePlayer } from '../context/PlayerContext.jsx';
import { canSpeak, speak, stopSpeaking } from '../utils/speech.js';
import Card, { Stars } from './Card.jsx';

const SECTIONS = [
  ['what', '어떤 존재일까?'],
  ['looks', '어떤 모습일까?'],
  ['does', '무슨 일을 할까?'],
  ['story', '전해지는 이야기'],
  ['tip', '알아 두면 좋은 점']
];

/** 카드 한 장의 자세한 설명 (어린이판 탭의 다섯 질문) */
export default function CardDetail({ card }) {
  const { meta } = usePlayer();
  const cat = meta?.categories?.[card.category] || {};
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => () => stopSpeaking(), []);

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(
      [card.name, ...SECTIONS.filter(([key]) => card[key]).map(([key, label]) => `${label} ${card[key]}`)],
      () => setSpeaking(false)
    );
  };

  return (
    <div className="detail">
      <div className="detail-card">
        <Card card={card} size="lg" showCount={false} />
      </div>
      <div className="detail-text">
        <h2>
          {card.name} {card.subtitle && <small>({card.subtitle})</small>}
        </h2>
        <p className="detail-meta">
          <span className="badge" style={{ '--cat': cat.color }}>
            {cat.emoji} {cat.label}
          </span>
          <Stars rarity={card.rarity} /> {meta?.rarities?.[card.rarity]?.label}
          {card.count > 0 && <span className="detail-count">{card.count}장 가지고 있어요</span>}
        </p>
        {card.aliases?.length > 0 && <p className="aliases">다른 이름: {card.aliases.join(', ')}</p>}
        {canSpeak && (
          <button type="button" className={`btn btn-ghost btn-small listen ${speaking ? 'on' : ''}`} onClick={toggleSpeak}>
            {speaking ? '■ 그만 듣기' : '▶ 이야기 듣기'}
          </button>
        )}
        {SECTIONS.filter(([key]) => card[key]).map(([key, label]) => (
          <section key={key} className="detail-section">
            <h3>{label}</h3>
            <p>{card[key]}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
