import { useMemo, useState } from 'react';
import METRO from '../data/metro.json';
import METRO_MAP from '../data/metro_map.json';
import MetroMap from '../components/MetroMap.jsx';
import { LINES, ALL, getBoard } from '../game/board.js';
import { useStore, startGame } from '../lib/store.js';
import { go, ghostImg } from '../lib/route.js';
import { jo } from '../lib/josa.js';
import { missionsFor, todayProgress } from '../lib/missions.js';
import './Stations.css';
import './LinePick.css';

// 게임 시작 → 노선 고르기: 노선표에서 노선을 고르면 그 노선의 역으로 만든 판에서 귀신 마블을 시작해요.
const CHOICES = [ALL, ...LINES.map((l) => l.id)];

function tags(b) {
  const out = [];
  if (b.stats.legend >= 5) out.push(['전설 많음', 'gold']);
  if (b.stats.blank >= 20) out.push(['꽝 많음', 'gray']);
  else if (b.stats.ghosts >= 30) out.push(['원귀 많음', 'hot']);
  if (b.id === ALL) out.push(['지름길 4개', 'cyan']);
  return out;
}

export default function LinePick() {
  const game = useStore((s) => s.game);
  const badges = useStore((s) => s.badges) || {};
  const missions = todayProgress(useStore((s) => s.missions));
  const won = CHOICES.filter((id) => badges[id]).length;
  const cur = game ? getBoard(game.line) : null;
  const [sel, setSel] = useState(cur?.id || '2');
  const b = getBoard(sel);
  const preview = useMemo(() => b.tiles.filter((t) => t.type === 'ghost').sort((x, y) => ({ legend: 0, rare: 1, common: 2 }[x.rarity] - { legend: 0, rare: 1, common: 2 }[y.rarity])).slice(0, 8), [b]);

  const pickStation = (name) => {
    const s = METRO.stations[name]; if (!s) return;
    if (sel !== ALL && s.lines.includes(sel)) return;
    const l = s.lines.find((x) => LINES.some((y) => y.id === x));
    if (l) setSel(l);
  };
  const start = () => {
    if (game && game.turn > 0 && !game.over && !window.confirm(`진행 중인 ${cur.name} 판을 접고 ${b.name} 판을 새로 시작할까요? 도감 기록은 그대로 남아요.`)) return;
    startGame({ line: b.id, persona: game?.rival?.persona });
    go('/play');
  };

  return (
    <main className="dex lines-page">
      <div className="dex-head">
        <div style={{ display: 'grid', gap: 12 }}>
          <h1>노선 고르기</h1>
          <p className="lp-lead">어느 노선에서 퇴마를 시작할까요? 노선표에서 노선이나 역을 누르면 그 노선의 역으로 판이 만들어져요. 역에 사는 원귀가 칸마다 자리 잡고, 원귀가 모자란 칸은 <b>꽝</b>, 판 네 변에는 <b>행운 슬롯</b>이 하나씩 있어요.</p>
        </div>
        {game && !game.over && game.turn > 0 && (
          <div className="lp-continue">
            <span><i style={{ background: cur.color }}>{cur.short}</i>{cur.name} 판 진행 중 · {game.turn}턴</span>
            <a className="btn btn-ghost" href="#/play">이어 하기</a>
          </div>
        )}
      </div>

      <div className="lp-wrap">
        <section className="lp-map" aria-label="서울 지하철 노선표">
          <MetroMap data={METRO_MAP} line={sel === ALL ? '' : sel} station="" onPick={pickStation} />
        </section>

        <section className="lp-side" aria-label="노선 목록">
          <div className="lp-badges">
            <b>노선 정복 배지 {won} / {CHOICES.length}</b>
            <span>{won >= CHOICES.length ? '🏆 서울 지하철 대퇴마사' : won >= 9 ? '노선의 절반을 지킨 퇴마사' : won ? 'AI 퇴마사를 이기면 그 노선의 배지(★)를 받아요' : '노선 판에서 AI 퇴마사를 이기면 배지(★)를 받아요. 모두 모으면 칭호가 생겨요'}</span>
            <i className="lp-meter"><i style={{ width: `${(won / CHOICES.length) * 100}%` }} /></i>
          </div>
          <div className="lp-chips" role="radiogroup" aria-label="노선">
            {CHOICES.map((id) => {
              const x = getBoard(id);
              return (
                <button key={id} type="button" role="radio" aria-checked={sel === id} className={`lp-chip${sel === id ? ' on' : ''}`} style={{ '--lc': x.color }} onClick={() => setSel(id)}>
                  <i>{x.short}</i><span>{x.name}</span>{badges[id] && <b className="lp-won" title={`${badges[id].wins}번 정복`}>★</b>}
                </button>
              );
            })}
          </div>

          <article className="lp-card" style={{ '--lc': b.color }}>
            <header>
              <i className="lp-badge">{b.short}</i>
              <div><h2>{b.name}</h2><p>{b.id === ALL ? '서울 17개 노선이 모두 지나는 역 43곳을 도는 순환판' : `서울 안 ${b.stats.stations}개 역으로 만든 판`}</p></div>
            </header>
            <div className="lp-tags">{tags(b).map(([t, c]) => <span key={t} className={`lp-tag ${c}`}>{t}</span>)}</div>
            <dl className="lp-stats">
              <div><dt>원귀 칸</dt><dd>{b.stats.ghosts}</dd></div>
              <div><dt>전설·희귀</dt><dd>{b.stats.legend}·{b.stats.rare}</dd></div>
              <div><dt>꽝</dt><dd>{b.stats.blank}</dd></div>
              <div><dt>행운 슬롯</dt><dd>{b.stats.slot}</dd></div>
              <div><dt>급행열차</dt><dd>{b.stats.express}</dd></div>
              <div className="wide3"><dt>종점 보스</dt><dd>{b.stats.boss ? `👑 ${b.stats.boss.name}역` : '없음'}</dd></div>
              <div className="wide"><dt>이기는 점수</dt><dd>보물 {b.goal}점{badges[b.id] ? ` · ★ ${badges[b.id].wins}번 정복` : ''}</dd></div>
            </dl>
            <div className="lp-ghosts" aria-label="이 노선의 원귀">
              {preview.map((t) => <span key={t.index} className={`r-${t.rarity}`} title={`${t.name}역`}><img src={ghostImg(t.ghost, true)} alt="" loading="lazy" /><small>{t.name}</small></span>)}
            </div>
            <button type="button" className="btn btn-hot btn-big lp-go" onClick={start}>{jo(b.name, '으로/로')} 출발</button>
          </article>

          <div className="lp-missions">
            <h3>오늘의 임무</h3>
            <ul>
              {missionsFor().map((m) => (
                <li key={m.id} className={missions.done[m.id] ? 'done' : ''}>
                  <span>{missions.done[m.id] ? '✓' : '·'}</span><b>{m.text}</b><small>{missions.prog[m.id] || 0}/{m.goal} · +{m.reward}점</small>
                </li>
              ))}
            </ul>
            <p>임무를 채우면 퇴마 점수를 받아요. 퇴마 점수로 게임 안 상점에서 승차권·부적·슬롯머신을 살 수 있어요.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
