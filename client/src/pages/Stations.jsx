import { useMemo, useState } from 'react';
import METRO from '../data/metro.json';
import METRO_MAP from '../data/metro_map.json';
import { GHOST_BY_CODE } from '../game/board.js';
import { RLABEL } from '../components/GhostCard.jsx';
import GhostDetail from '../components/GhostDetail.jsx';
import MetroMap from '../components/MetroMap.jsx';
import { ghostImg } from '../lib/route.js';
import { useStore } from '../lib/store.js';
import './Stations.css';

const LINE = Object.fromEntries(METRO.lines.map((l) => [l.id, l]));
const ROUTED = METRO.lines.filter((l) => l.paths.length);
const NAMES = Object.keys(METRO.stations);
const KIND = { event: ['점괘 역', '길흉을 점치는 역이에요'], rest: ['쉼터 역', '숨을 돌리는 역이에요 · 승차권 +1'] };

export function LineBadges({ lines }) {
  return <span className="lb">{lines.map((l) => <i key={l} style={{ background: LINE[l]?.color }} title={LINE[l]?.name}>{LINE[l]?.short}</i>)}</span>;
}

// 서울을 지나는 지하철 전 노선, 역마다 어떤 원귀가 사는지 한눈에
export default function Stations() {
  const dex = useStore((s) => s.dex);
  const [line, setLine] = useState('');
  const [station, setStation] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const s = station && METRO.stations[station];
  const g = s?.ghost && GHOST_BY_CODE[s.ghost];
  const found = useMemo(() => (q.trim() ? NAMES.filter((n) => n.includes(q.trim())).slice(0, 8) : []), [q]);
  const pick = (name) => { setStation(name); setQ(''); };
  const caught = NAMES.filter((n) => METRO.stations[n].ghost && dex[METRO.stations[n].ghost]).length;

  return (
    <main className="dex stations">
      <div className="dex-head">
        <div style={{ display: 'grid', gap: 12 }}>
          <h1>서울 지하철 역 안내도</h1>
          <p className="st-lead">서울을 지나는 {ROUTED.length}개 노선, {NAMES.length}개 역마다 역 이름의 유래와 동네 이야기에 맞춰 원귀를 배치했어요. 귀신 마블은 17개 노선이 모두 지나는 순환판을 달리고, 윷놀이·사다리의 원귀 자리도 전 노선의 역에서 골라요.</p>
        </div>
        <div className="st-stat"><b>{caught}</b><span>/ {NAMES.filter((n) => METRO.stations[n].ghost).length}개 역의 원귀를 잡았어요</span></div>
      </div>

      <div className="st-tools">
        <label className="st-search">
          <span className="sr-only">역 이름 찾기</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="역 이름 찾기 (예: 강남)" enterKeyHint="search" />
          {found.length > 0 && (
            <span className="st-found" role="listbox" aria-label="찾은 역">
              {found.map((n) => <button key={n} type="button" role="option" aria-selected={false} onClick={() => pick(n)}>{n}<LineBadges lines={METRO.stations[n].lines} /></button>)}
            </span>
          )}
        </label>
        <div className="st-chips" role="group" aria-label="노선 고르기">
          <button type="button" aria-pressed={!line} onClick={() => setLine('')}>전체</button>
          {ROUTED.map((l) => <button key={l.id} type="button" aria-pressed={line === l.id} style={{ '--lc': l.color }} onClick={() => setLine(line === l.id ? '' : l.id)}>{l.name}</button>)}
        </div>
      </div>

      <div className="st-main">
        <MetroMap data={METRO_MAP} line={line} station={station} onPick={pick} />
        <aside className="st-card" aria-live="polite">
          {!s && station && METRO_MAP.stations[station] ? (
            <>
              <div className="st-card-head"><small>{METRO_MAP.stations[station].lines.map((l) => LINE[l]?.name || l).join(' · ')}</small><h2>{station}</h2><LineBadges lines={METRO_MAP.stations[station].lines.filter((l) => LINE[l])} /></div>
              <div className="st-ghost st-empty"><span><small>서울 밖 역</small><b>게임 판에는 없는 역이에요</b><em>보드게임은 서울 안의 역만 써요. 이 역에는 원귀가 살지 않아요.</em></span></div>
            </>
          ) : !s ? (
            <div className="st-hint"><b>역을 눌러 보세요</b><p>지도에서 역을 누르거나 이름을 찾으면, 그 역에 사는 원귀와 이야기가 여기 나와요.</p></div>
          ) : (
            <>
              <div className="st-card-head"><small>{s.lines.map((l) => LINE[l]?.name).join(' · ')}</small><h2>{s.label || station}</h2><LineBadges lines={s.lines} /></div>
              {g ? (
                <button type="button" className={`st-ghost r-${g.rarity}`} onClick={() => setOpen(g)} aria-label={`${g.name} 자세히 보기`}>
                  <img src={ghostImg(g.code, true)} alt="" />
                  <span><small>{RLABEL[g.rarity]}{dex[g.code] ? ' · 잡음' : ''}</small><b>{g.name}</b><em>{s.why || g.subtitle || '이 동네를 떠도는 원귀예요.'}</em><u>사진·영상 보기</u></span>
                </button>
              ) : (
                <div className="st-ghost st-empty"><span><small>{KIND[s.kind]?.[0]}</small><b>{KIND[s.kind]?.[1]}</b></span></div>
              )}
            </>
          )}
        </aside>
      </div>

      {line ? (
        <section className="st-line" aria-label={`${LINE[line].name} 역 목록`}>
          <h2 style={{ '--lc': LINE[line].color }}>{LINE[line].name}<small>{new Set(LINE[line].paths.flat()).size}개 역 (서울 구간)</small></h2>
          {LINE[line].paths.map((path, i) => (
            <div key={path.join()} className="st-path">
              {i > 0 && <h3>{path[0]}에서 갈라지는 {path[0] === path[path.length - 1] ? '순환' : '지선'}</h3>}
              <ol className="st-list">
                {path.filter((n, j) => i === 0 || j > 0).filter((n, j, a) => !(i === 0 && line === '2' && j === a.length - 1)).map((n) => {
                  const st = METRO.stations[n]; const gh = st.ghost && GHOST_BY_CODE[st.ghost];
                  return (
                    <li key={n} className={`st-row${gh ? ` r-${gh.rarity}` : ' st-plain'}${n === station ? ' on' : ''}`} style={{ '--lc': LINE[line].color }}>
                      <button type="button" className="st-name" onClick={() => { pick(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><b>{st.label || n}</b><LineBadges lines={st.lines} /></button>
                      {gh ? (
                        <button type="button" className="st-ghost" onClick={() => setOpen(gh)} aria-label={`${gh.name} 자세히 보기`}>
                          <img src={ghostImg(gh.code, true)} alt="" loading="lazy" />
                          <span><small>{RLABEL[gh.rarity]}{dex[gh.code] ? ' · 잡음' : ''}</small><b>{gh.name}</b><em>{st.why || gh.subtitle}</em></span>
                        </button>
                      ) : <span className="st-ghost st-empty"><span><small>{KIND[st.kind]?.[0]}</small><b>{KIND[st.kind]?.[1]}</b></span></span>}
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </section>
      ) : (
        <p className="st-pick">위에서 노선을 고르면 그 노선의 역 목록과 원귀가 순서대로 나와요.</p>
      )}
      {open && <GhostDetail g={open} count={dex[open.code]} onClose={() => setOpen(null)} />}
    </main>
  );
}
