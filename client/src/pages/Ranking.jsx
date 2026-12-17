import { useEffect, useMemo, useState } from 'react';
import { GHOST_BY_CODE, LINES, LINE_COLORS, LINE_SHORT, getBoard } from '../game/board.js';
import { FINAL_BOSSES, TIERS, tierLabel } from '../game/tiers.js';
import { GAMES, SOURCE_NOTE, loadRanking, setChallenge } from '../lib/ranking.js';
import { startGame, useStore } from '../lib/store.js';
import { hellOpen } from '../game/hell.js';
import { clearSave } from '../lib/saves.js';
import { ghostImg, go } from '../lib/route.js';
import './Ranking.css';

const lineLabel = (id) => (id === 'all' ? '전 노선' : LINES.find((l) => l.id === id)?.short || id);

/** 최종 보스마다 종점 보스로 서는 노선 */
function bossLines() {
  const out = Object.fromEntries(FINAL_BOSSES.map((c) => [c, []]));
  for (const id of ['all', ...LINES.map((l) => l.id)]) { const b = getBoard(id).stats.boss; if (b && out[b.ghost]) out[b.ghost].push(id); }
  return out;
}

export default function Ranking() {
  const [game, setGame] = useState('marble');
  const [data, setData] = useState({ loading: true, rows: [], source: '' });
  const dex = useStore((s) => s.dex);
  const nickname = useStore((s) => s.nickname);
  useEffect(() => {
    let alive = true; setData((d) => ({ ...d, loading: true }));
    loadRanking(game).then((r) => { if (alive) setData({ loading: false, ...r }); }).catch(() => { if (alive) setData({ loading: false, rows: [], source: 'local' }); });
    return () => { alive = false; };
  }, [game]);
  const where = useMemo(bossLines, []);
  const finalsCaught = FINAL_BOSSES.filter((c) => dex[c]).length;

  function challenge(r) {
    setChallenge({ ...r, game });
    if (game === 'marble') { startGame({ line: r.line && r.line !== 'all' && LINES.some((l) => l.id === r.line) ? r.line : 'all' }); go('/play'); return; }
    clearSave(game); go(`/${game}`);
  }

  return (
    <main className="ranking sec">
      <div className="sec-head"><h2>퇴마사<br />순위판</h2><p>판이 끝나면 '순위판에 올리기'로 기록을 공개할 수 있어요. 다른 퇴마사의 기록 옆 <b>도전하기</b>를 누르면 그 점수를 목표로 새 판이 열려요.</p></div>

      <div className="rk-tabs" role="tablist" aria-label="게임 고르기">
        {Object.entries(GAMES).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={game === k} className={game === k ? 'on' : ''} onClick={() => setGame(k)}>{t}</button>)}
      </div>
      <p className="rk-rule">순위 점수: {game === 'marble' ? '그 판에서 모은 퇴마 점수' : '잡은 원귀의 단계 점수 합'} + 승리 100점 + 최종 보스 한 마리마다 50점</p>

      <div className="rk-board">
        {data.loading ? <p className="rk-empty">순위를 불러오는 중…</p> : data.rows.length === 0 ? (
          <p className="rk-empty">아직 올라온 기록이 없어요. 첫 기록의 주인공이 되어 보세요!</p>
        ) : (
          <ol className="rk-list">
            {data.rows.map((r) => (
              <li key={r.id || `${r.rank}-${r.name}`} className={`rk-row${r.rank <= 3 ? ` top top${r.rank}` : ''}${r.mine || (nickname && r.name === nickname && data.source === 'local') ? ' mine' : ''}`}>
                <span className="rk-rank">{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</span>
                <span className="rk-who"><b>{r.name}</b><small>
                  <i className="rk-line" style={{ '--lc': LINE_COLORS[r.line] || '#00a84d' }}>{r.line === 'all' ? '전체' : LINE_SHORT[r.line] || lineLabel(r.line)}</i>
                  원귀 {r.caught ?? 0}마리{r.finals ? ` · 👑 ${r.finals}` : ''}{r.win ? ' · 승리' : ''}</small></span>
                <span className="rk-score">{Number(r.score).toLocaleString()}<small>점</small></span>
                {!r.mine && <button type="button" className="btn btn-ghost rk-go" onClick={() => challenge(r)}>도전하기</button>}
              </li>
            ))}
          </ol>
        )}
        {data.source && <p className="rk-src">{SOURCE_NOTE[data.source]}</p>}
      </div>

      <section className="rk-finals" aria-labelledby="fin-h">
        <div className="rk-fin-head"><h3 id="fin-h">최종 보스 10</h3><p>원귀 175종은 1~10단계로 나뉘어요. 10단계 최종 보스는 결계 {TIERS[10].hits}겹, 부적 {TIERS[10].throws}장까지 던질 수 있고, 빠르게 흔들려 맞히기 어려워요. 노선 종점에서 기다려요. <b>{finalsCaught} / 10</b> 퇴치</p></div>
        <ul className="rk-fin-grid">
          {FINAL_BOSSES.map((c) => {
            const g = GHOST_BY_CODE[c]; const got = !!dex[c];
            return (
              <li key={c} className={got ? 'got' : ''}>
                <img src={ghostImg(c, true)} alt="" loading="lazy" />
                <b>{g.name}</b>
                <small>{got ? `퇴치 ${dex[c]}번` : '아직 못 잡음'} · {where[c].length ? where[c].map(lineLabel).join('·') + ' 종점' : '역에 깃듦'}</small>
              </li>
            );
          })}
        </ul>
        {hellOpen(dex)
          ? <a className="btn btn-hot rk-hell" href="#/hell">🔥 지옥의 문이 열렸어요 — 대마왕에게 가기</a>
          : <p className="rk-hell-hint">열 보스를 모두 퇴치하면 어딘가에서 굳게 닫힌 문이 열린다는 소문이 있어요…</p>}
        <details className="rk-tiers"><summary>원귀 10단계표 보기</summary>
          <table><thead><tr><th>단계</th><th>결계</th><th>부적</th><th>퇴마 점수</th></tr></thead>
            <tbody>{TIERS.slice(1, hellOpen(dex) ? 12 : 11).map((t) => <tr key={t.n}><td>{t.n}단계 {t.name}</td><td>{t.hits}겹</td><td>{t.throws}장</td><td>{t.points}점</td></tr>)}</tbody></table>
          <p>예: {tierLabel('g018')} · {tierLabel('g049')} · {tierLabel('g109')} · {tierLabel('g043')}</p>
        </details>
      </section>
    </main>
  );
}
