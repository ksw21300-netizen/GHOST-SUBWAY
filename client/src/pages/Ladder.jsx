import { useEffect, useRef, useState } from 'react';
import * as L from '../game/ladder.js';
import { PERSONAS, aiCatchChance } from '../game/yut.js';
import { makeEncounter, newGame } from '../game/engine.js';
import { GHOST_BY_CODE } from '../game/board.js';
import ArHunt from '../components/ArHunt.jsx';
import Dice3D from '../components/Dice3D.jsx';
import { banter } from '../lib/banter.js';
import { GameTop, HauntSheet, NewGameButton, Review, resumedLog, summarize } from '../components/GameBits.jsx';
import { clearSave, loadSave, writeSave } from '../lib/saves.js';
import { ghostImg } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import { setState, reportCatch, addFortune } from '../lib/store.js';
import FortuneSheet from '../components/Fortune.jsx';
import Puppy, { BREEDS, breedOf } from '../components/Puppy.jsx';
import RankSubmit from '../components/RankSubmit.jsx';
import { runScore } from '../lib/ranking.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const center = (n) => { if (n <= 0) return { x: -5, y: 95 }; const c = L.cell(n); return { x: c.col * 10 + 5, y: c.row * 10 + 5 }; };

function Overlay() {
  return (
    <svg viewBox="0 0 100 100" className="lad-svg" aria-hidden="true">
      {Object.entries(L.LADDERS).map(([a, b]) => {
        const A = center(+a); const B = center(b); const dx = B.x - A.x; const dy = B.y - A.y; const len = Math.hypot(dx, dy); const nx = -dy / len * 1.6; const ny = dx / len * 1.6;
        const rungs = Math.floor(len / 4);
        return (
          <g key={a} className="ladder">
            <line x1={A.x + nx} y1={A.y + ny} x2={B.x + nx} y2={B.y + ny} /><line x1={A.x - nx} y1={A.y - ny} x2={B.x - nx} y2={B.y - ny} />
            {Array.from({ length: rungs }, (_, i) => { const t = (i + 1) / (rungs + 1); return <line key={i} x1={A.x + dx * t + nx} y1={A.y + dy * t + ny} x2={A.x + dx * t - nx} y2={A.y + dy * t - ny} />; })}
          </g>
        );
      })}
      {Object.entries(L.SERPENTS).map(([a, b]) => {
        const A = center(+a); const B = center(b); const mx = (A.x + B.x) / 2; const w = (+a % 2 ? 9 : -9);
        const d = `M ${A.x} ${A.y} C ${mx + w} ${A.y + (B.y - A.y) * 0.25}, ${mx - w} ${A.y + (B.y - A.y) * 0.75}, ${B.x} ${B.y}`;
        return (
          <g key={a} className="serpent">
            <path d={d} className="s-body" /><path d={d} className="s-belly" />
            <circle cx={A.x} cy={A.y} r="2.6" className="s-head" /><circle cx={A.x - 0.8} cy={A.y - 0.6} r=".55" fill="#ffcc00" /><circle cx={A.x + 0.8} cy={A.y - 0.6} r=".55" fill="#ffcc00" />
          </g>
        );
      })}
    </svg>
  );
}

export default function Ladder() {
  const [saved] = useState(() => loadSave('ladder', L.isValidLadderSave)); // 이어하기
  const [cfg, setCfg] = useState(saved?.cfg ?? null);
  const [g, setG] = useState(saved ? resumedLog(saved.g) : null);
  const [shown, setShown] = useState(saved ? saved.g.players.map((p) => p.pos) : []);
  const [dice, setDice] = useState([0, 0]); const [spinKey, setSpinKey] = useState(0); const [diceOn, setDiceOn] = useState(false);
  const [busy, setBusy] = useState(!!saved?.haunt); // 원귀 포획 중에 나갔으면 그 창부터 다시
  const [haunt, setHaunt] = useState(saved?.haunt ?? null); const [hunt, setHunt] = useState(null);
  const [fortune, setFortune] = useState(null); // 포획하면 보여 줄 오늘의 운세 (원귀 코드)
  const gRef = useRef(g); gRef.current = g;
  const [bubble, setBubble] = useState(null); // AI 강아지 말풍선 { id, text }
  const bubbleT = useRef(0);
  const talk = (p, kind) => { const t = p?.ai && banter(p.ai, kind); if (!t) return; clearTimeout(bubbleT.current); setBubble({ id: p.id, text: t }); bubbleT.current = setTimeout(() => setBubble(null), 3200); };
  const human = (gg, i = gg?.turn) => !!gg && !gg.players[i].ai;

  // 판이 바뀔 때마다 저장, 끝나면 지워요
  useEffect(() => {
    if (!g) return;
    if (g.winner) clearSave('ladder'); else writeSave('ladder', { cfg, g, haunt });
  }, [cfg, g, haunt]);
  const reset = () => { clearSave('ladder'); setG(null); setHaunt(null); setHunt(null); setBusy(false); };

  const start = (ais) => { const ng = L.newLadder({ ais }); setCfg(ais); setG(ng); setShown(ng.players.map(() => 0)); };

  async function moveVisual(pi, ev) {
    for (const n of ev.path || []) { setShown((s) => s.map((v, i) => (i === pi ? n : v))); sfx.step(); await sleep(190); }
    if (ev.ladder) { sfx.good(); buzz('hit'); await sleep(250); setShown((s) => s.map((v, i) => (i === pi ? ev.ladder[1] : v))); await sleep(600); }
    if (ev.blocked || ev.orb) { sfx.good(); buzz('hit'); }
    if (ev.serpent) { sfx.bad(); buzz('bad'); await sleep(250); setShown((s) => s.map((v, i) => (i === pi ? ev.serpent[1] : v))); await sleep(600); }
    setShown((s) => s.map((v, i) => (i === pi ? ev.to : v)));
  }

  async function turnFor(pi) {
    const cur = gRef.current; const r = L.roll(cur);
    setDice([r.ev.roll, r.ev.roll]); setSpinKey((k) => k + 1); setDiceOn(true); sfx.dice(); buzz('dice');
    await sleep(1150); setDiceOn(false);
    await moveVisual(pi, r.ev);
    let ng = r.game;
    if (r.ev.ghost && !r.ev.win) {
      if (human(cur, pi)) { setG(ng); buzz('appear'); sfx.apparition(); setHaunt({ code: r.ev.ghost, sq: r.ev.to }); return 'wait'; }
      const ok = Math.random() < aiCatchChance[GHOST_BY_CODE[r.ev.ghost].rarity];
      const rr = L.resolveGhost(ng, ok); ng = rr.game; if (rr.ev) await moveVisual(pi, { path: [], ...rr.ev });
      talk(cur.players[pi], ok ? 'rivalCatch' : 'rivalMiss');
    } else if (!human(cur, pi)) talk(cur.players[pi], r.ev.ladder ? 'ladder' : r.ev.serpent ? 'serpent' : '');
    setG(L.nextTurn(ng));
    return 'next';
  }

  async function myRoll() { if (busy || !g || !human(g) || g.winner) return; sfx.unlock(); setBusy(true); const s = await turnFor(g.turn); if (s !== 'wait') setBusy(false); }

  async function afterHaunt(caught) {
    const { code } = haunt; setHaunt(null); setHunt(null);
    if (caught) { setState((s) => ({ ...s, dex: { ...s.dex, [code]: (s.dex[code] || 0) + 1 } })); reportCatch(code, gRef.current.stations?.[haunt.sq] ? `${gRef.current.stations[haunt.sq]}역` : '이무기 사다리'); addFortune(code); setFortune(code); }
    const rr = L.resolveGhost(gRef.current, caught);
    if (rr.ev) await moveVisual(gRef.current.turn, { path: [], ...rr.ev });
    const ai = gRef.current.players.find((p) => p.ai); if (ai) talk(ai, caught ? 'myCatch' : 'myMiss');
    setG(L.nextTurn(rr.game)); setBusy(false);
  }

  useEffect(() => {
    if (!g || g.winner || human(g) || haunt || fortune) return;
    let alive = true;
    (async () => { setBusy(true); await sleep(700); if (alive) { await turnFor(gRef.current.turn); setBusy(false); } })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g?.turn, g?.round, g?.winner, fortune]);

  if (!g) {
    return (
      <div className="play">
        <GameTop title="이무기 사다리" />
        <div className="picker">
          <h1>몇 명과 겨룰까요?</h1>
          <p>주사위를 굴려 100칸 꼭대기로 승천하면 이겨요. 승천 사다리를 밟으면 쭉 오르고, 이무기 머리를 밟으면 꼬리까지 미끄러져요. 원귀 칸에서 원귀를 잡으면 3칸 더 앞으로.</p>
          <div className="picker-grid">
            {[['careful'], ['aggressive', 'rush'], ['aggressive', 'careful', 'rush']].map((ais) => (
              <button key={ais.length} type="button" className="persona" style={{ '--pc': PERSONAS[ais[0]].color }} onClick={() => start(ais)}>
                <b>{ais.length + 1}인 대결</b><small>AI {ais.length}명</small><span>{ais.map((a) => PERSONAS[a].name).join(', ')}</span>
              </button>
            ))}
          </div>
          <h2 className="picker-h2">친구와 대결 <small>한 휴대폰을 번갈아 잡고 굴려요</small></h2>
          <div className="picker-grid">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" className="persona" style={{ '--pc': L.FRIEND_COLORS[n - 1] }} onClick={() => start(Array(n).fill('friend'))}>
                <b>친구 {n + 1}인</b><small>나 + 친구 {n}명</small><span>원귀도 각자 AR로 잡아요</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const myTurn = human(g) && !g.winner;
  const cur = g.players[g.turn];
  return (
    <div className="play">
      <GameTop title="이무기 사다리">{g.players.slice(1).map((p) => <span key={p.id} className="chip"><b style={{ color: p.color }}>{p.name}</b></span>)}</GameTop>
      <div className="lad-main">
        <div className="lad-board" role="grid" aria-label="이무기 사다리 판">
          {Array.from({ length: 100 }, (_, k) => {
            const n = 100 - k; const c = L.cell(n); const gc = g.ghosts[n];
            return (
              <div key={n} className={`lcell${(c.row + c.col) % 2 ? ' alt' : ''}${L.LADDERS[n] ? ' up' : ''}${L.SERPENTS[n] ? ' down' : ''}${L.ORB_SQ.includes(n) ? ' orb' : ''}`} style={{ gridRow: c.row + 1, gridColumn: c.col + 1 }} title={L.ORB_SQ.includes(n) ? '승천 구슬: 다음 이무기 한 번을 막아 줘요' : undefined}>
                {L.ORB_SQ.includes(n) && <i className="orb-gem" aria-label="승천 구슬 칸" />}
                {gc && <img src={ghostImg(gc, true)} alt={`${GHOST_BY_CODE[gc].name} 칸${g.stations?.[n] ? ` (${g.stations[n]}역)` : ''}`} title={g.stations?.[n] ? `${g.stations[n]}역 · ${GHOST_BY_CODE[gc].name}` : GHOST_BY_CODE[gc].name} className={`r-${GHOST_BY_CODE[gc].rarity}`} />}
                <span>{n}</span>
              </div>
            );
          })}
          <Overlay />
          {g.players.map((p, i) => { const c = center(shown[i] ?? 0); return <span key={p.id} className="ltoken" style={{ left: `${c.x + (i - 1.5) * 1.6}%`, top: `${c.y + (i % 2 ? 1.5 : -1.5)}%`, '--pc': p.color }} title={`${p.name} (${BREEDS[breedOf(p)].name})`}><Puppy head breed={breedOf(p)} color={p.color} size={40} /></span>; })}
          {diceOn && <Dice3D dice={dice} spinKey={spinKey} showSum={false} />}
        </div>
        <aside className="yut-side">
          <button type="button" className="btn btn-hot btn-big" onClick={myRoll} disabled={!myTurn || busy}>{myTurn ? (cur.id === 'me' ? '주사위 굴리기' : `${cur.name} 차례 · 주사위 굴리기`) : `${cur.name}의 차례…`}</button>
          {g.players.map((p, i) => (
            <div key={p.id} className={`yplayer${g.turn === i ? ' on' : ''}`} style={{ '--pc': p.color }}>
              <b><Puppy head breed={breedOf(p)} color={p.color} size={30} />{p.name}</b><small>{p.title || '퇴치단원'} · {BREEDS[breedOf(p)].name} 말</small><span>{p.pos}칸 · 원귀 {p.ghosts.length}{p.orb ? ' · 🔮 승천 구슬' : ''}</span>
              {bubble?.id === p.id && <p className="say-bubble" role="status">{bubble.text}</p>}
            </div>
          ))}
          {!g.winner && <NewGameButton onConfirm={reset} disabled={busy} />}
          <div className="log" aria-live="polite">{g.log.slice(0, 7).map((l, i) => <p key={i} className={l.good ? 'good' : l.good === false ? 'bad' : ''}>{l.text}</p>)}</div>
        </aside>
      </div>
      {haunt && !hunt && <HauntSheet code={haunt.code} place={g.stations?.[haunt.sq] ? `사다리 ${haunt.sq}칸 · ${g.stations[haunt.sq]}역` : `사다리 ${haunt.sq}칸`} onHunt={() => setHunt(makeEncounter(haunt.code, 0, { ...newGame(), talismans: 12 }))} onSkip={() => afterHaunt(false)} />}
      {hunt && <ArHunt encounter={hunt} onDone={(r) => afterHaunt(r.hits >= hunt.hits)} />}
      {fortune && <FortuneSheet code={fortune} onClose={() => setFortune(null)} />}
      {g.winner && <Review title={g.winner === 'me' ? '승천! 100칸에 가장 먼저 올랐어요' : `${g.players.find((p) => p.id === g.winner).name}의 승천`} players={g.players} lines={summarize(g.log, g.players)} onAgain={() => start(cfg)}><RankSubmit game="ladder" run={runScore({ game: 'ladder', caught: g.players[0].ghosts, win: g.winner === g.players[0].id })} /></Review>}
    </div>
  );
}
