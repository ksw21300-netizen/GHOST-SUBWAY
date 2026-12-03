import { useState } from 'react';
import { TILES, GHOST_BY_CODE, LINE_COLORS } from '../game/board.js';
import { RLABEL } from '../components/GhostCard.jsx';
import GhostDetail from '../components/GhostDetail.jsx';
import { ghostImg } from '../lib/route.js';
import { useStore } from '../lib/store.js';

// 2호선 43개 역에 어떤 원귀가 왜 사는지 한눈에
export default function Stations() {
  const dex = useStore((s) => s.dex);
  const [open, setOpen] = useState(null);
  const stations = TILES.filter((t) => t.station);
  return (
    <main className="dex stations">
      <div className="dex-head">
        <div style={{ display: 'grid', gap: 12 }}>
          <h1>2호선 역 안내도</h1>
          <p style={{ color: 'var(--muted)', maxWidth: 640 }}>역 이름의 유래와 동네 이야기에 맞춰 원귀를 배치했어요. 원귀가 없는 역은 점괘나 쉼터 칸이고, 그 밖의 원귀는 어느 역에서든 떠돌이로 나타나요.</p>
        </div>
      </div>
      <ol className="st-list">
        {stations.map((t) => {
          const g = t.ghost && GHOST_BY_CODE[t.ghost];
          return (
            <li key={t.index} className={`st-row${g ? ` r-${g.rarity}` : ' st-plain'}`}>
              <span className="st-name">
                <b>{t.name}</b>
                <span className="lines">{['2', ...(t.lines || [])].map((l) => <i key={l} style={{ background: LINE_COLORS[l] }}>{l}</i>)}</span>
              </span>
              {g ? (
                <button type="button" className="st-ghost" onClick={() => setOpen(g)} aria-label={`${g.name} 자세히 보기`}>
                  <img src={ghostImg(g.code, true)} alt="" loading="lazy" />
                  <span><small>{RLABEL[g.rarity]}{dex[g.code] ? ' · 잡음' : ''}</small><b>{g.name}</b><em>{t.why}</em></span>
                </button>
              ) : (
                <span className="st-ghost st-empty"><span><small>{t.type === 'omen' ? '점괘' : '쉼터'}</small><b>{t.type === 'omen' ? '길흉을 점치는 역' : '숨을 돌리는 역 · 승차권 +1'}</b></span></span>
              )}
            </li>
          );
        })}
      </ol>
      {open && <GhostDetail g={open} count={dex[open.code]} onClose={() => setOpen(null)} />}
    </main>
  );
}
