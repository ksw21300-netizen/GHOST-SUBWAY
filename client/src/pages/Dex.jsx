import { useMemo, useState } from 'react';
import PLAY from '../data/ghosts.json';
import PENDING from '../data/ghosts_pending.json';

// 게임에 나오는 원귀 + 그림을 기다리는 원귀를 번호순으로
const GHOSTS = [...PLAY, ...PENDING.map((g) => ({ ...g, pending: true }))].sort((a, b) => a.no - b.no);
import GhostCard from '../components/GhostCard.jsx';
import GhostDetail from '../components/GhostDetail.jsx';
import { useStore } from '../lib/store.js';
import { setProgress, SET_BONUS } from '../lib/sets.js';

const FILTERS = [['all', '전체'], ['caught', '잡은 원귀'], ['final', '최종 보스'], ['legend', '전설'], ['rare', '희귀'], ['common', '보통'], ...(PENDING.length ? [['pending', '그림 준비 중']] : [])];
export default function Dex() {
  const dex = useStore((s) => s.dex);
  const [f, setF] = useState('all');
  const [open, setOpen] = useState(null);
  const list = useMemo(() => GHOSTS.filter((g) => f === 'all' || (f === 'caught' ? dex[g.code] : f === 'pending' ? g.pending : f === 'final' ? g.tier === 10 : g.rarity === f)), [f, dex]);
  const n = Object.keys(dex).length;
  const sets = useMemo(() => setProgress(dex), [dex]);
  const titles = sets.filter((x) => x.done);
  return (
    <main className="dex">
      <div className="dex-head">
        <div style={{ display: 'grid', gap: 12 }}>
          <h1>원귀 도감</h1>
          <p style={{ color: 'var(--muted)' }}>{n} / {PLAY.length}종 포획{PENDING.length ? ` · 전체 ${GHOSTS.length}종` : ''}. 잡지 못한 원귀는 어둠에 가려져 있어요.</p>
          <div className="progress" aria-hidden="true"><i style={{ width: `${(n / PLAY.length) * 100}%` }} /></div>
        </div>
        <div className="filters" role="group" aria-label="도감 거르기">
          {FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}
        </div>
      </div>
      <section className="dex-sets" aria-label="도감 세트">
        <h2>도감 세트 <small>같은 무리를 모두 모으면 칭호와 함께 다음 귀신 마블을 부적 +{SET_BONUS}로 시작해요</small></h2>
        {titles.length > 0 && <p className="set-titles">내 칭호: {titles.map((x) => <b key={x.key}>{x.title}</b>)}</p>}
        <ul>
          {sets.map((x) => (
            <li key={x.key} className={x.done ? 'done' : ''}>
              <span><b>{x.name}</b><small>{x.done ? `칭호 「${x.title}」` : `${x.have} / ${x.total}`}</small></span>
              <i className="set-bar"><i style={{ width: `${(x.have / x.total) * 100}%` }} /></i>
            </li>
          ))}
        </ul>
      </section>
      <div className="dex-grid">
        {list.map((g) => <GhostCard key={g.code} g={g} count={dex[g.code] || 0} locked={!g.pending && !dex[g.code]} onOpen={() => (g.pending || dex[g.code]) && setOpen(g)} />)}
      </div>
      {list.length === 0 && <p style={{ color: 'var(--muted)', marginTop: 24 }}>아직 잡은 원귀가 없어요. <a href="#/play">게임을 시작</a>해 첫 원귀를 잡아 보세요.</p>}
      {open && <GhostDetail g={open} count={dex[open.code]} onClose={() => setOpen(null)} />}
    </main>
  );
}
