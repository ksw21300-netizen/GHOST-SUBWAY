import { useEffect, useRef, useState } from 'react';
import * as Y from '../game/yut.js';
import { makeEncounter, newGame } from '../game/engine.js';
import { GHOST_BY_CODE } from '../game/board.js';
import ArHunt from '../components/ArHunt.jsx';
import { banter } from '../lib/banter.js';
import { GameTop, HauntSheet, NewGameButton, Review, resumedLog, summarize } from '../components/GameBits.jsx';
import { clearSave, loadSave, writeSave } from '../lib/saves.js';
import { ghostImg } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import { setState, reportCatch, addFortune } from '../lib/store.js';
import FortuneSheet from '../components/Fortune.jsx';
import Puppy, { BREEDS, breedOf } from '../components/Puppy.jsx';
import RealPiece from '../components/RealPiece.jsx';
import MiniGame from '../components/MiniGame.jsx';
import RankSubmit from '../components/RankSubmit.jsx';
import { runScore } from '../lib/ranking.js';
import { AI_MINI_WIN } from '../game/minigames.js';
import MINI_ROCK from '../assets/minigames/rock.webp';
import YUT_FLAT from '../assets/folk/yut_flat.webp';
import YUT_ROUND from '../assets/folk/yut_round.webp';
import MINI_FIST from '../assets/minigames/fist.webp';
import MINI_BOWL from '../assets/minigames/bowl.webp';

const MINI_IMG = { rps: MINI_ROCK, holjjak: MINI_FIST, yabawi: MINI_BOWL };
const MINI_NAME = { rps: '가위바위보', holjjak: '홀짝', yabawi: '야바위' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NODE_NAME = { o0: '참먹이', o5: '뒷모', o10: '찌모', o15: '날밭', C: '방' };

function Sticks({ t, spin }) {
  return (
    <div className="sticks" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => {
        const flat = t ? (t.sticks.length ? t.sticks[i] : i < (t.value === 5 ? 0 : t.value)) : false;
        return <span key={i} className={`stick real${flat ? ' flat' : ''}${spin ? ' spin' : ''}`} style={{ animationDelay: `${i * 60}ms` }}><img src={flat ? YUT_FLAT : YUT_ROUND} alt="" draggable="false" /></span>;
      })}
    </div>
  );
}

export default function Yut() {
  const [saved] = useState(() => loadSave('yut', Y.isValidYutSave)); // 이어하기
  const [ai, setAi] = useState(saved?.ai ?? null);
  const [g, setG] = useState(saved ? resumedLog(saved.g) : null);
  const [sel, setSel] = useState(0);
  const [anim, setAnim] = useState(null);
  const [mover, setMover] = useState(null); // 판 위를 깡충깡충 건너가는 실사 말
  const [hide, setHide] = useState(null);   // 움직이는 동안 출발 칸의 말은 숨겨요
  const [toss, setToss] = useState(null);
  const [spin, setSpin] = useState(false);
  const [haunt, setHaunt] = useState(saved?.haunt ?? null);
  const [hunt, setHunt] = useState(null);
  const [fortune, setFortune] = useState(null); // 포획하면 보여 줄 오늘의 운세 (원귀 코드)
  const [mini, setMini] = useState(saved?.mini && Y.MINI_NODES[saved.mini] ? saved.mini : null); // 지금 열린 미니게임 자리
  const [busy, setBusy] = useState(false);
  const gRef = useRef(g); gRef.current = g;

  // 판이 바뀔 때마다 저장, 끝나면 지워요
  useEffect(() => {
    if (!g) return;
    if (g.winner) clearSave('yut'); else writeSave('yut', { ai, g, haunt, mini });
  }, [ai, g, haunt, mini]);
  const [bubble, setBubble] = useState(null); // AI 강아지 말풍선
  const bubbleT = useRef(0);
  const talk = (kind) => { const p = gRef.current?.players[1]; const t = p?.ai && banter(p.ai, kind); if (!t) return; clearTimeout(bubbleT.current); setBubble(t); bubbleT.current = setTimeout(() => setBubble(null), 3200); };
  const reset = () => { clearSave('yut'); setG(null); setHaunt(null); setHunt(null); setToss(null); };

  const start = (a) => { setAi(a); setG(Y.newYut({ ai: a })); setSel(0); setHaunt(null); };

  // 말이 한 칸씩 깡충 뛰어 건너가요: 뛰어오를 때 그림자가 작아지고, 내려앉을 때 살짝 눌려요
  async function animate(r, playerIdx, from = null) {
    const p = gRef.current.players[playerIdx]; const color = p.color; const breed = breedOf(p);
    const count = from == null ? 1 : p.pieces.filter((q) => q.node === from).length;
    const at = (n) => { const N = Y.NODES[n]; return { x: 6 + N.x * 88, y: 6 + N.y * 88 }; };
    const steps = r.path.filter((n) => n !== 'HOME');
    if (!steps.length) return;
    setHide({ pi: playerIdx, node: from });
    setMover({ breed, color, count, ...(from ? at(from) : at(steps[0])), hop: -1, phase: from ? 'idle' : 'drop' });
    await sleep(60);
    for (let i = 0; i < steps.length; i += 1) {
      setMover((m) => ({ ...m, ...at(steps[i]), hop: i, phase: 'hop' })); setAnim({ node: steps[i], color });
      await sleep(150); sfx.step(); await sleep(150);
    }
    setMover((m) => m && { ...m, phase: 'land' }); sfx.land(); buzz('dice');
    await sleep(320);
    setMover(null); setAnim(null); setHide(null);
  }

  async function throwIt() {
    if (!g || !g.canThrow || busy) return;
    sfx.unlock(); setSpin(true); sfx.dice(); buzz('dice');
    const r = Y.doThrow(g);
    await sleep(650); setSpin(false); setToss(r.throw);
    setG(r.game); setSel(r.game.pending.length - 1);
    if (r.throw.again) sfx.good();
  }

  async function play(pendingIdx, pieceIdx) {
    if (busy) return;
    setBusy(true);
    const from = gRef.current.players[gRef.current.turn].pieces[pieceIdx].node;
    const r = Y.move(gRef.current, pendingIdx, pieceIdx);
    await animate(r, gRef.current.turn, from);
    let ng = r.game;
    if (r.events.includes('capture')) { buzz('hit'); sfx.seal(2); }
    if (r.events.includes('home')) sfx.good();
    setG(ng); setSel(0);
    if (r.events.includes('haunt') && !r.events.includes('win')) { buzz('appear'); sfx.apparition(); setHaunt({ node: r.end, code: ng.haunts[r.end] }); setBusy(false); return; }
    if (r.events.includes('mini') && !r.events.includes('win')) { buzz('near'); sfx.good(); setMini(r.end); setBusy(false); return; }
    setG(Y.endTurnIfDone(ng)); setBusy(false);
  }

  function afterHaunt(caught) {
    const node = haunt.node; const code = haunt.code; setHaunt(null); setHunt(null);
    talk(caught ? 'myCatch' : 'myMiss');
    if (caught) { setState((s) => ({ ...s, dex: { ...s.dex, [code]: (s.dex[code] || 0) + 1 } })); reportCatch(code, gRef.current.stations?.[node] ? `${gRef.current.stations[node]}역` : `윷판 ${NODE_NAME[node] || node}`); addFortune(code); setFortune(code); }
    const ng = Y.resolveHaunt(gRef.current, node, caught);
    setG(Y.endTurnIfDone(ng));
  }

  // 컴퓨터 차례
  useEffect(() => {
    if (!g || g.winner || g.turn !== 1 || busy || haunt || fortune || mini) return;
    let alive = true;
    (async () => {
      setBusy(true);
      let cur = gRef.current;
      await sleep(600);
      while (alive && cur.canThrow && !cur.winner) {
        setSpin(true); sfx.dice(); await sleep(600); setSpin(false);
        const r = Y.doThrow(cur); cur = r.game; setToss(r.throw); setG(cur); if (r.throw?.again) talk('yut'); await sleep(500);
      }
      while (alive && cur.pending.length && !cur.winner) {
        const c = Y.aiChoose(cur);
        if (!c) break;
        const from = cur.players[1].pieces[c.piece].node;
        const r = Y.move(cur, c.pi, c.piece);
        await animate(r, 1, from);
        cur = r.game;
        if (r.events.includes('capture')) { buzz('bad'); sfx.bad(); talk('capture'); }
        if (r.events.includes('haunt') && !r.events.includes('win')) {
          const code = cur.haunts[r.end]; const ok = Math.random() < Y.aiCatchChance[GHOST_BY_CODE[code].rarity];
          cur = Y.resolveHaunt(cur, r.end, ok); talk(ok ? 'rivalCatch' : 'rivalMiss');
        } else if (r.events.includes('mini') && !r.events.includes('win')) {
          cur = Y.resolveMini(cur, r.end, Math.random() < AI_MINI_WIN[Y.MINI_NODES[r.end]]);
        }
        setG(cur); await sleep(350);
        while (alive && cur.canThrow && !cur.winner) {
          setSpin(true); sfx.dice(); await sleep(600); setSpin(false);
          const t = Y.doThrow(cur); cur = t.game; setToss(t.throw); setG(cur); await sleep(500);
        }
      }
      if (alive) { if (!cur.winner) cur = Y.endTurnIfDone({ ...cur, canThrow: false, pending: [] }); setG(cur); setBusy(false); }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g?.turn, g?.winner, haunt, fortune, mini]);

  if (!g) {
    return (
      <div className="play yut-wrap">
        <GameTop title="윷놀이 귀신판" />
        <div className="picker">
          <h1>상대 퇴마사를 고르세요</h1>
          <p>말 네 개를 먼저 참먹이로 들여보내면 이겨요. 윷·모가 나오거나 상대 말을 잡으면 한 번 더. 원귀가 붙은 자리에 서면 포획전이 벌어져요.</p>
          <div className="picker-grid">
            {Object.entries(Y.PERSONAS).map(([k, p]) => (
              <button key={k} type="button" className="persona" style={{ '--pc': p.color }} onClick={() => start(k)}>
                <b>{p.name}</b><small>{p.title}</small>
                <span>{k === 'aggressive' ? '잡을 수 있으면 무조건 잡아요.' : k === 'careful' ? '잡힐 자리는 피하고 말을 업어서 가요.' : '지름길과 골인만 보고 달려요.'}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const me = g.players[0]; const cpu = g.players[1];
  const myTurn = g.turn === 0 && !g.winner;
  const opts = myTurn && g.pending.length ? Y.options(g, g.pending[Math.min(sel, g.pending.length - 1)]) : [];
  const dests = new Map(opts.map((o) => [o.to, o]));
  const byNode = {};
  g.players.forEach((p, pi) => p.pieces.forEach((q, qi) => { if (q.node && q.node !== 'HOME') (byNode[q.node] ||= []).push({ pi, qi }); }));
  const off = (p) => p.pieces.filter((q) => q.node === null).length;
  const home = (p) => p.pieces.filter((q) => q.node === 'HOME').length;
  const offOpt = opts.find((o) => o.from === null);
  const pick = (o) => play(Math.min(sel, g.pending.length - 1), o.piece);

  return (
    <div className="play yut-wrap">
      <GameTop title="윷놀이 귀신판"><span className="chip" style={{ '--pc': cpu.color }}>상대 <b style={{ color: cpu.color }}>{cpu.name}</b></span></GameTop>
      <div className="yut-main">
        <div className="yut-board" role="group" aria-label="윷판">
          <svg viewBox="0 0 100 100" className="yut-lines" aria-hidden="true">
            {Y.EDGES.map(([a, b]) => { const A = Y.NODES[a]; const B = Y.NODES[b]; return <line key={a + b} x1={6 + A.x * 88} y1={6 + A.y * 88} x2={6 + B.x * 88} y2={6 + B.y * 88} />; })}
          </svg>
          {Object.entries(Y.NODES).map(([id, n]) => {
            const d = dests.get(id); const hc = g.haunts[id];
            return (
              <div key={id} className={`ynode${n.corner ? ' corner' : ''}${d ? ' dest' : ''}${anim?.node === id ? ' anim' : ''}`} style={{ left: `${6 + n.x * 88}%`, top: `${6 + n.y * 88}%`, '--ac': anim?.color }}>
                {hc && <img src={ghostImg(hc, true)} alt={`${GHOST_BY_CODE[hc].name} 출몰 자리`} className={`yghost r-${GHOST_BY_CODE[hc].rarity}`} />}
                {!hc && Y.MINI_NODES[id] && <><img src={MINI_IMG[Y.MINI_NODES[id]]} alt={`${MINI_NAME[Y.MINI_NODES[id]]} 자리`} className="ymini" /><small className="ylabel ymini-l">{MINI_NAME[Y.MINI_NODES[id]]}</small></>}
                {(NODE_NAME[id] || (hc && g.stations?.[id])) && <small className={`ylabel${hc && g.stations?.[id] ? ' yst' : ''}`}>{[NODE_NAME[id], hc && g.stations?.[id]].filter(Boolean).join(' · ')}</small>}
                {(byNode[id] || []).length > 0 && (() => {
                  const list = byNode[id]; const pi = list[0].pi; const p = g.players[pi];
                  const o = pi === 0 ? opts.find((x) => x.from === id) : null;
                  return (
                    <button type="button" className={`ypiece${o ? ' can' : ''}${hide && hide.pi === pi && hide.node === id ? ' gone' : ''}`} style={{ '--pc': p.color }} disabled={!o || busy} onClick={() => o && pick(o)} aria-label={`${p.name}의 말 ${list.length}개${o ? `, ${Y.THROWS[g.pending[sel]]}로 옮기기` : ''}`}>
                      <RealPiece breed={breedOf(p)} color={p.color} />{list.length > 1 && <i className="ycount">×{list.length}</i>}
                    </button>
                  );
                })()}
              </div>
            );
          })}
          {mover && (
            <span className={`ymover ph-${mover.phase}`} style={{ left: `${mover.x}%`, top: `${mover.y}%` }} aria-hidden="true">
              <RealPiece key={mover.hop} breed={mover.breed} color={mover.color} className={mover.phase === 'hop' ? 'hopping' : mover.phase === 'land' ? 'landing' : mover.phase === 'drop' ? 'dropping' : ''} />
              {mover.count > 1 && <i className="ycount" style={{ '--pc': mover.color }}>×{mover.count}</i>}
              {mover.phase === 'land' && <i className="ydust" />}
            </span>
          )}
        </div>
        <aside className="yut-side">
          <div className="toss"><Sticks t={toss} spin={spin} />{toss && !spin && <p className="toss-name">{toss.name}{toss.again ? '! 한 번 더' : ''}</p>}</div>
          {myTurn && g.pending.length > 0 && (
            <div className="pending" role="group" aria-label="움직일 결과">
              {g.pending.map((v, i) => <button key={i} type="button" aria-pressed={i === Math.min(sel, g.pending.length - 1)} onClick={() => setSel(i)}>{Y.THROWS[v]}</button>)}
            </div>
          )}
          {myTurn && g.pending.length > 0 && offOpt && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => pick(offOpt)}>새 말 놓기 ({off(me)}개 대기)</button>}
          {myTurn && g.pending.length > 0 && opts.length === 0 && <button type="button" className="btn btn-ghost" onClick={() => setG(Y.endTurnIfDone({ ...g, pending: [] }))}>옮길 말이 없어요 · 넘기기</button>}
          <button type="button" className="btn btn-hot btn-big" onClick={throwIt} disabled={!myTurn || !g.canThrow || busy}>{g.turn === 1 ? `${cpu.name}의 차례…` : g.canThrow ? '윷 던지기' : '말을 옮기세요'}</button>
          {[me, cpu].map((p, i) => (
            <div key={p.id} className={`yplayer${g.turn === i ? ' on' : ''}`} style={{ '--pc': p.color }}>
              <b><Puppy head breed={breedOf(p)} color={p.color} size={30} />{p.name}</b><small>{p.title || '퇴치단원'} · {BREEDS[breedOf(p)].name} 말</small>
              <span>대기 {off(p)} · 골인 {home(p)} · 원귀 {p.ghosts.length}</span>
              {i === 1 && bubble && <p className="say-bubble" role="status">{bubble}</p>}
            </div>
          ))}
          {!g.winner && <NewGameButton onConfirm={reset} disabled={busy} />}
          <div className="log" aria-live="polite">{g.log.slice(0, 6).map((l, i) => <p key={i} className={l.good ? 'good' : l.good === false ? 'bad' : ''}>{l.text}</p>)}</div>
        </aside>
      </div>
      {haunt && !hunt && <HauntSheet code={haunt.code} place={g.stations?.[haunt.node] ? `윷판 ${g.stations[haunt.node]}역` : `윷판 ${NODE_NAME[haunt.node] || '자리'}`} onHunt={() => setHunt(makeEncounter(haunt.code, 0, { ...newGame(), talismans: 12 }))} onSkip={() => afterHaunt(false)} />}
      {hunt && <ArHunt encounter={hunt} onDone={(r) => afterHaunt(r.hits >= hunt.hits)} />}
      {fortune && <FortuneSheet code={fortune} onClose={() => setFortune(null)} />}
      {mini && (
        <div className="sheet-back fixed"><div className="sheet sheet-mini" role="dialog" aria-modal="true">
          <MiniGame game={Y.MINI_NODES[mini]} place="윷판" prize={{ win: '윷 한 번 더 던지기', lose: '그대로 차례가 넘어가요' }}
            onDone={(win) => { const node = mini; setMini(null); talk(win ? 'myCatch' : 'myMiss'); setG(Y.endTurnIfDone(Y.resolveMini(gRef.current, node, win))); }} />
        </div></div>
      )}
      {g.winner && <Review title={g.winner === 'me' ? '승리! 말 네 개가 모두 들어왔어요' : `${cpu.name}의 승리`} players={g.players} lines={summarize(g.log, g.players)} onAgain={() => start(ai)}><RankSubmit game="yut" run={runScore({ game: 'yut', caught: me.ghosts, win: g.winner === 'me' })} /></Review>}
    </div>
  );
}
