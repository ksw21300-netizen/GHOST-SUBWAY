import { usePlayer } from '../context/PlayerContext.jsx';
import CardArt, { artProps } from './CardArt.jsx';

export function Stars({ rarity }) {
  const n = { common: 1, rare: 2, legend: 3 }[rarity] || 1;
  return (
    <span className={`stars stars-${rarity}`} aria-label={`${n}성`}>
      {'★'.repeat(n)}
      <span className="stars-empty">{'★'.repeat(3 - n)}</span>
    </span>
  );
}

/** 도감·보상에 쓰는 카드 한 장. 아직 없는 카드는 ??? 로 보여 줍니다 */
export default function Card({ card, size = 'md', onClick, showCount = true }) {
  const { meta } = usePlayer();
  const cat = meta?.categories?.[card.category] || {};
  const rarityLabel = meta?.rarities?.[card.rarity]?.label || '';
  const Tag = onClick ? 'button' : 'div';

  if (!card.owned) {
    return (
      <Tag className={`card card-${size} card-locked`} onClick={onClick} type={onClick ? 'button' : undefined}>
        <div className="card-locked-art">
          <span className="silhouette">{cat.emoji || '❓'}</span>
          <span className="qmark">?</span>
        </div>
        <div className="card-body">
          <div className="card-name">???</div>
          <div className="card-sub">{cat.label}</div>
        </div>
      </Tag>
    );
  }

  return (
    <Tag
      className={`card card-${size} rarity-${card.rarity}`}
      style={{ '--cat': cat.color }}
      onClick={onClick}
      type={onClick ? 'button' : undefined}
      aria-label={onClick ? `${card.name} 카드 보기` : undefined}
    >
      <div className="card-top">
        <span className="card-cat">{cat.label}</span>
        <Stars rarity={card.rarity} />
      </div>
      <CardArt className="card-art" title={card.name} {...artProps(card, meta)} />
      <div className="card-body">
        <div className="card-name">{card.name}</div>
        {card.subtitle && size !== 'sm' && <div className="card-sub">{card.subtitle}</div>}
        {size === 'sm' && <div className="card-sub">{rarityLabel}</div>}
      </div>
      {showCount && card.count > 1 && <span className="card-count">×{card.count}</span>}
    </Tag>
  );
}
