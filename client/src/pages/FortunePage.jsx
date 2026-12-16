import { useState } from 'react';
import { useStore } from '../lib/store.js';
import { CARD_COUNT, dayLabel, kstDay } from '../lib/fortune.js';
import { FortuneCard } from '../components/Fortune.jsx';
import Modal from '../components/Modal.jsx';
import CARDS from '../data/fortunes.json';
import { GHOST_BY_CODE } from '../game/board.js';
import { ghostImg } from '../lib/route.js';
import '../components/Fortune.css';

// 오늘의 운세: 오늘 잡은 원귀가 남긴 운세 카드 + 175장 운세 카드 모음
// 카드 내용은 그 원귀를 잡아야만 열려요. 잡지 않은 원귀의 카드는 이름도 내용도 보이지 않아요.
export default function FortunePage() {
  const dex = useStore((s) => s.dex);
  const fortunes = useStore((s) => s.fortunes);
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState('');
  const today = kstDay();
  const list = fortunes?.day === today ? fortunes.list : [];
  const opened = CARDS.filter((c) => dex[c.code]).length;
  return (
    <main className="dex fortune-page">
      <div className="dex-head">
        <div style={{ display: 'grid', gap: 12 }}>
          <h1>오늘의 운세</h1>
          <p className="ft-lead">마블·윷놀이·사다리에서 원귀를 잡아야 그 원귀의 운세 카드가 열려요. 원귀 {CARD_COUNT}종마다 모두 다른 카드이고, 좋은 날과 조심할 날이 섞여 나와요. 별점과 원귀의 경고, 행운의 색·숫자·방향·역은 날마다 바뀌어요.</p>
        </div>
        <div className="st-stat"><b>{opened}</b><span>/ {CARD_COUNT}장 운세 카드를 모았어요</span></div>
      </div>

      <h2 className="ft-h2">{dayLabel(today)}에 받은 운세 {list.length ? `${list.length}장` : ''}</h2>
      {list.length ? (
        <div className="ft-today">{[...list].reverse().map((code) => <FortuneCard key={code} code={code} />)}</div>
      ) : (
        <div className="ft-empty"><p>오늘은 아직 받은 운세가 없어요. 게임에서 원귀를 잡으면 운세 카드가 열려요.</p><a className="btn btn-hot" href="#/games">게임 하러 가기</a></div>
      )}

      <div className="ft-bar">
        <h2 className="ft-h2">운세 카드 모음</h2>
        <p className="ft-lock-note">🔒 잠긴 카드는 그 원귀를 잡으면 열려요</p>
        {opened > 0 && <input className="ft-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="모은 카드에서 찾기" aria-label="모은 운세 카드 찾기" />}
      </div>
      <ul className="ft-grid">
        {CARDS.filter((c) => !q.trim() || (dex[c.code] && `${GHOST_BY_CODE[c.code].name} ${c.card} ${c.message}`.includes(q.trim()))).map((c) => {
          const g = GHOST_BY_CODE[c.code]; const on = !!dex[c.code];
          return (
            <li key={c.code}>
              <button type="button" className={`ft-mini r-${g.rarity}${on ? '' : ' locked'}`} disabled={!on} onClick={() => setOpen(c.code)} aria-label={on ? `${g.name}의 ${c.card} 보기` : '아직 잠긴 운세 카드'} title={on ? c.message : undefined}>
                {on ? <img src={ghostImg(c.code, true)} alt="" loading="lazy" /> : <span className="ft-lock" aria-hidden="true">🔒</span>}
                <span><small>No.{Number(c.code.slice(1))} · {on ? g.name : '???'}</small><b>{on ? c.card : '잠긴 카드'}</b>{on && <em>{c.message}</em>}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && dex[open] && <Modal onClose={() => setOpen(null)} label="운세 카드"><div className="modal-body"><FortuneCard code={open} /></div></Modal>}
    </main>
  );
}
