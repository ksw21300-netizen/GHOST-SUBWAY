import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { Pic, SHEETS } from '../components/MoviePic.jsx';
import { ghostImg } from '../lib/route.js';
import { GROUPS, ALL_VIDEOS } from '../data/videos.js';
import { TIERS, MAX_TIER } from '../game/tiers.js';
import './Videos.css';

// 영상관: 지금까지 만든 영상을 종류별로 모아 보여 줘요. 누르면 큰 창에서 소리와 함께 재생돼요
const PREVIEW = 12; // '전체'에서 원귀·보스는 몇 개만 보여 주고 '모두 보기'로 넘겨요
const thumb = (v) => (v.code ? ghostImg(v.code, true) : v.poster);

function Card({ v, onPlay }) {
  return (
    <li className={`vd-card${v.wide ? ' wide' : ''}`}>
      <button type="button" onClick={onPlay} aria-label={`${v.t} 영상 보기`}>
        <span className="vd-thumb">
          {v.scene && SHEETS ? <Pic scene={v.scene} alt="" /> : <img src={thumb(v)} alt="" loading="lazy" />}
          <span className="vd-play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M7 4 L20 12 L7 20 Z" fill="#fff" /></svg></span>
          {v.len && <i>{v.len}</i>}
        </span>
        <span className="vd-text"><small>{v.tag}</small><b>{v.t}</b></span>
      </button>
    </li>
  );
}

function Player({ list, at, onMove, onClose }) {
  const v = list[at];
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    el.muted = false;
    el.play().catch(() => { el.muted = true; el.play().catch(() => {}); });
  }, [v.key]);
  const many = list.length > 1;
  return (
    <Modal onClose={onClose} label={`${v.t} 영상`} wide>
      <div className="vd-player">
        <video key={v.key} ref={ref} src={v.src} poster={v.scene && SHEETS ? undefined : v.poster} controls playsInline preload="auto" loop={!!v.loop}
          onEnded={() => many && onMove(1)} aria-label={`${v.t} 영상`} />
        <div className="vd-info">
          <small>{v.tag}{v.len ? ` · ${v.len}` : ''}</small>
          <h2>{v.t}</h2>
          {v.d && <p>{v.d}</p>}
          <div className="vd-nav">
            {many && <button type="button" className="btn btn-ghost" onClick={() => onMove(-1)}>◀ 이전</button>}
            {many && <span>{at + 1} / {list.length}</span>}
            {many && <button type="button" className="btn btn-ghost" onClick={() => onMove(1)}>다음 ▶</button>}
            {v.link && <a className="btn btn-ghost" href={v.link} onClick={onClose}>스토리보드 보기</a>}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default function Videos() {
  const [tab, setTab] = useState('all');
  const [tier, setTier] = useState(0); // 원귀 단계 (0 = 전체)
  const [open, setOpen] = useState(null); // { list, at }

  const shown = useMemo(() => GROUPS.filter((g) => tab === 'all' || g.id === tab).map((g) => {
    let items = g.items;
    if (g.id === 'ghosts' && tier) items = items.filter((v) => v.tier === tier);
    const cut = tab === 'all' && items.length > PREVIEW;
    return { ...g, all: items, items: cut ? items.slice(0, PREVIEW) : items, cut };
  }), [tab, tier]);

  const play = (list, at) => setOpen({ list, at });
  const move = useCallback((d) => setOpen((o) => o && { ...o, at: (o.at + d + o.list.length) % o.list.length }), []);
  const close = useCallback(() => setOpen(null), []);
  const pick = (id) => { setTab(id); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <main className="vd-page">
      <header className="vd-hero">
        <p className="vd-kicker">GHOST SUBWAY VIDEOS</p>
        <h1>영상관</h1>
        <p className="vd-lead">지금까지 만든 영상 <b>{ALL_VIDEOS.length}편</b>을 한곳에 모았어요. 누르면 큰 화면에서 소리와 함께 재생되고, 끝나면 다음 영상으로 넘어가요.</p>
        <div className="vd-tabs" role="tablist" aria-label="영상 종류">
          <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => pick('all')}>전체 <small>{ALL_VIDEOS.length}</small></button>
          {GROUPS.map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={tab === g.id} onClick={() => pick(g.id)}>{g.name} <small>{g.items.length}</small></button>
          ))}
        </div>
      </header>

      {shown.map((g) => (
        <section key={g.id} className="vd-sec" aria-labelledby={`vd-${g.id}`}>
          <div className="vd-head">
            <h2 id={`vd-${g.id}`}>{g.title} <small>{g.all.length}편</small></h2>
            <p>{g.lead}</p>
          </div>
          {g.id === 'ghosts' && (
            <div className="vd-tiers" aria-label="원귀 단계">
              <button type="button" aria-pressed={tier === 0} onClick={() => setTier(0)}>모든 단계</button>
              {Array.from({ length: MAX_TIER }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" aria-pressed={tier === n} onClick={() => setTier(n)}>{n}단계 {TIERS[n].name}</button>
              ))}
            </div>
          )}
          {g.all.length ? (
            <ul className="vd-grid">
              {g.items.map((v, i) => <Card key={v.key} v={v} onPlay={() => play(g.all, i)} />)}
            </ul>
          ) : <p className="vd-empty">이 단계에는 아직 영상이 없어요.</p>}
          {g.cut && <button type="button" className="btn btn-ghost vd-more" onClick={() => pick(g.id)}>{g.name} 영상 모두 보기 ({g.all.length}편)</button>}
        </section>
      ))}

      {open && <Player list={open.list} at={open.at} onMove={move} onClose={close} />}
    </main>
  );
}
