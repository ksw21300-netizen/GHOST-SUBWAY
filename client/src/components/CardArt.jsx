import { useId } from 'react';

// 같은 요괴는 언제나 같은 그림이 나오도록, 글자로 만든 씨앗으로 난수를 만듭니다
function seededRandom(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export const SCENE = 300; // 그림은 300×300 정사각형

/**
 * 밤하늘 배경에 요괴 그림(이모지)을 올린 카드 그림.
 * viewBox 를 바꾸면 그림의 일부만 보여 줄 수 있어 그림 퍼즐 조각으로도 씁니다.
 */
export default function CardArt({ emoji, category, rarity = 'common', color = '#2B5BB8', categoryEmoji = '', viewBox, className, title }) {
  const uid = useId().replace(/:/g, '');
  const rand = seededRandom(`${emoji}${category}`);
  const stars = Array.from({ length: 16 }, () => ({
    x: rand() * SCENE,
    y: rand() * SCENE * 0.55,
    r: 0.8 + rand() * 1.8,
    o: 0.4 + rand() * 0.6
  }));
  const moonX = 40 + rand() * 220;
  const hill = 205 + rand() * 25;
  const treeX = rand() < 0.5 ? 30 + rand() * 40 : 230 + rand() * 40;

  return (
    <svg
      className={className}
      viewBox={viewBox || `0 0 ${SCENE} ${SCENE}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title || '요괴 그림'}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B1D3A" />
          <stop offset="100%" stopColor={color} stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={`glow${uid}`}>
          <stop offset="0%" stopColor="#FFF4C9" stopOpacity="0.9" />
          <stop offset="45%" stopColor={color} stopOpacity="0.55" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={SCENE} height={SCENE} fill={`url(#sky${uid})`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
      ))}
      <circle cx={moonX} cy={52} r={24} fill="#FFE58A" opacity="0.95" />
      <circle cx={moonX + 10} cy={46} r={21} fill="#0B1D3A" opacity="0.4" />

      {rarity === 'legend' &&
        Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x={SCENE / 2 - 3}
            y={20}
            width={6}
            height={130}
            fill="#F2C230"
            opacity="0.3"
            transform={`rotate(${i * 30} ${SCENE / 2} ${SCENE / 2 + 10})`}
          />
        ))}

      <path d={`M0 ${hill} Q 80 ${hill - 40} 150 ${hill} T ${SCENE} ${hill - 10} V ${SCENE} H 0 Z`} fill="#0E2142" opacity="0.92" />
      <path d={`M0 ${hill + 30} Q 110 ${hill} 190 ${hill + 25} T ${SCENE} ${hill + 20} V ${SCENE} H 0 Z`} fill="#081631" />
      <path d={`M${treeX} ${hill + 25} l -18 0 l 18 -50 l 18 50 Z M${treeX} ${hill + 5} l -14 0 l 14 -40 l 14 40 Z`} fill="#081631" />

      <circle cx={SCENE / 2} cy={SCENE / 2 + 10} r={95} fill={`url(#glow${uid})`} />
      {rarity !== 'common' && (
        <circle
          cx={SCENE / 2}
          cy={SCENE / 2 + 10}
          r={88}
          fill="none"
          stroke={rarity === 'legend' ? '#F2C230' : '#BFD3F5'}
          strokeWidth="4"
          strokeDasharray="10 8"
          opacity="0.8"
        />
      )}
      <text x={SCENE / 2} y={SCENE / 2 + 12} fontSize="120" textAnchor="middle" dominantBaseline="central">
        {emoji}
      </text>
      {categoryEmoji && (
        <>
          <text x={20} y={SCENE - 18} fontSize="26" dominantBaseline="central" opacity="0.9">
            {categoryEmoji}
          </text>
          <text x={SCENE - 46} y={SCENE - 18} fontSize="26" dominantBaseline="central" opacity="0.9">
            {categoryEmoji}
          </text>
        </>
      )}
    </svg>
  );
}

/** 카드 정보와 meta 에서 그림에 필요한 값을 꺼냅니다 */
export function artProps(card, meta) {
  const cat = meta?.categories?.[card.category] || {};
  return {
    emoji: card.emoji || cat.emoji || '❓',
    category: card.category,
    rarity: card.rarity,
    color: cat.color,
    categoryEmoji: cat.emoji
  };
}
