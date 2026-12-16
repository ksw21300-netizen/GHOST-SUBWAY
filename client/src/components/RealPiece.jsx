// 실사 말: 받침대 위에 앉은 강아지 피규어 (힉스필드로 만든 그림). 받침대 테두리 빛이 그 플레이어의 색이에요
import POM from '../assets/pieces/pomeranian.webp';
import GOLD from '../assets/pieces/pomGold.webp';
import TAN from '../assets/pieces/pomBlackTan.webp';
import MAL from '../assets/pieces/maltese.webp';

const IMG = { pomeranian: POM, pomGold: GOLD, pomBlackTan: TAN, maltese: MAL };

export default function RealPiece({ breed = 'pomeranian', color = '#ff2e88', label, className = '' }) {
  return (
    <span className={`rpiece ${className}`} style={{ '--pc': color }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <i className="rp-shadow" />
      <i className="rp-ring" />
      <span className="rp-body"><img src={IMG[breed] || POM} alt="" draggable="false" /></span>
    </span>
  );
}
