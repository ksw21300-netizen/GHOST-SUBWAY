import { ghostImg } from '../lib/route.js';
import { tierLabel } from '../game/tiers.js';
export const RLABEL = { common: '보통', rare: '희귀', legend: '전설' };
export default function GhostCard({ g, count = 0, locked = false, onOpen }) {
  return (
    <button type="button" className={`gcard r-${g.rarity}${locked ? ' locked' : ''}`} onClick={onOpen} aria-label={locked ? `아직 못 잡은 ${RLABEL[g.rarity]} 귀신` : `${g.name} 자세히 보기`}>
      <img src={ghostImg(g.code, true)} alt="" loading="lazy" />
      {locked && <span className="q" aria-hidden="true">?</span>}
      {count > 0 && <span className="cnt">×{count}</span>}
      <span className="gc-info"><small>{locked ? RLABEL[g.rarity] : tierLabel(g)}{g.pending ? ' · 그림 준비 중' : ''}</small><b>{locked ? '미확인 원귀' : g.name}</b></span>
    </button>
  );
}
