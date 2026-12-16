import { useState } from 'react';
import { tierLabel } from '../game/tiers.js';
import Modal from './Modal.jsx';
import { ghostImg } from '../lib/route.js';
import GhostHero from './GhostHero.jsx';
import { RLABEL } from './GhostCard.jsx';
import { TILES } from '../game/board.js';
export default function GhostDetail({ g, count, onClose }) {
  const [alt, setAlt] = useState(false);
  const at = TILES.find((t) => t.ghost === g.code);
  const src = alt ? `ghosts/${g.code}_b.webp` : ghostImg(g.code);
  return (
    <Modal onClose={onClose} label={g.name}>
      <GhostHero g={g} src={src} alt={`${g.name} 그림${alt ? ' (두 번째)' : ''}`} className={`r-${g.rarity}`} autoPlay>
        {g.alt && (
          <div className="art-switch" role="group" aria-label="그림 고르기">
            <button type="button" aria-pressed={!alt} onClick={() => setAlt(false)}>그림 1</button>
            <button type="button" aria-pressed={alt} onClick={() => setAlt(true)}>그림 2</button>
          </div>
        )}
      </GhostHero>
      <div className={`modal-body r-${g.rarity}`}>
        <span className="rar">No.{String(g.no).padStart(3, '0')} · {RLABEL[g.rarity]} · {tierLabel(g)}{count ? ` · ${count}번 잡음` : ''}</span>
        <h2>{g.name}</h2>
        {g.subtitle && <p style={{ color: 'var(--muted)' }}>{g.subtitle}</p>}
        {g.pending
          ? <p className="station-why">맞는 그림이 아직 없어 게임에는 나오지 않아요. 새 그림이 들어오면 바로 출몰해요.</p>
          : at
            ? <p className="station-why"><b>{at.name}역 상주</b>{at.why && <span>{at.why}</span>}</p>
            : <p className="station-why"><b>떠돌이 원귀</b><span>어느 역에서든 불쑥 나타나요.</span></p>}
        <div className="lore">
          {[['정체', g.what], ['생김새', g.looks], ['하는 짓', g.does], ['전해지는 이야기', g.story], ['알아 두기', g.tip]].filter(([, v]) => v).map(([k, v]) => (
            <div key={k}><h4>{k}</h4><p>{v}</p></div>
          ))}
        </div>
        {(g.source || g.unconfirmed || g.imageGuess) && (
          <p className="lore-src">
            {g.source && <>출전: {g.source}</>}
            {g.unconfirmed && <><br />원문 설명을 아직 확인하지 못해 아는 내용만 적었어요.</>}
            {g.imageGuess && <><br />그림은 내용에 맞춰 고른 추정 그림이에요.</>}
          </p>
        )}
      </div>
    </Modal>
  );
}
