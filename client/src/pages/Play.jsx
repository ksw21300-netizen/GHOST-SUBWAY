import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Board, { B, tileCenter } from '../components/Board.jsx';
import Dice3D from '../components/Dice3D.jsx';
import ArHunt from '../components/ArHunt.jsx';
import { isDuelBoss } from '../game/duel.js';
import { IconBack2, IconMap, IconSound, IconCam, TalismanMini } from '../components/Icons.jsx';
import { GHOST_BY_CODE, HELL, LINE_COLORS, LINES, boardOf, getBoard } from '../game/board.js';
import SlotMachine from '../components/SlotMachine.jsx';
import { go } from '../lib/route.js';
import * as E from '../game/engine.js';
import { useStore, setGame as saveGame, startGame, reportCatch, addFortune, recordMissions, addBadge } from '../lib/store.js';
import { applyMission, eventsFromLog, missionsFor, todayProgress } from '../lib/missions.js';
import { banter } from '../lib/banter.js';
import { FortuneCard } from '../components/Fortune.jsx';
import { sfx, isMuted, setMuted } from '../lib/sound.js';
import { buzz, canVibrate } from '../lib/haptics.js';
import { ghostImg } from '../lib/route.js';
import Shaman from '../components/Shaman.jsx';
import { PERSONAS } from '../game/yut.js';
import Puppy, { BREEDS, breedOf } from '../components/Puppy.jsx';
import MiniGame from '../components/MiniGame.jsx';
import RankSubmit from '../components/RankSubmit.jsx';
import { ToolShop } from './Shop.jsx';
import { prizeText } from '../game/minigames.js';
import { TIERS, tierLabel } from '../game/tiers.js';
import { runScore } from '../lib/ranking.js';

const TILT = 50;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function useSize(ref, ready) {
  const [s, setS] = useState({ w: 360, h: 600 });
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => setS({ w: el.clientWidth, h: el.clientHeight });
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, [ref, ready]);
  return s;
}

export default function Play() {
  const game = useStore((s) => s.game);
  const missions = useStore((s) => s.missions);
  const badges = useStore((s) => s.badges);
  // 판이 없으면 노선부터 골라요
  useEffect(() => { if (!game) go('/lines'); }, [game]);
  const stageRef = useRef(null);
  const { w, h } = useSize(stageRef, !!game);
  const [view, setView] = useState('follow');
  const [shown, setShown] = useState(game?.pos ?? 0);     // 말이 보이는 칸 (애니메이션용)
  const [trail, setTrail] = useState([]);
  const [hop, setHop] = useState(0);
  const [busy, setBusy] = useState(false);
  const [dice, setDice] = useState([0, 0]);
  const [spinKey, setSpinKey] = useState(0);
  const [diceShown, setDiceShown] = useState(false);
  const [sheet, setSheet] = useState(null);               // { kind, ... }
  const [hunt, setHunt] = useState(null);
  const [msg, setMsg] = useState(null);
  const [say, setSay] = useState(null); // AI 강아지 말풍선
  const sayTimer = useRef(0);
  const talk = (kind) => { const g = gameRef.current; const t = g?.rival && banter(g.rival.persona, kind); if (!t) return; clearTimeout(sayTimer.current); setSay({ text: t, key: Date.now() }); sayTimer.current = setTimeout(() => setSay(null), 3200); };
  const [muted, setMut] = useState(isMuted());
  const [reaperShown, setReaperShown] = useState(game?.reaper ?? 26);
  const [reaperHop, setReaperHop] = useState(0);
  const [riding, setRiding] = useState(null);
  const [rivalShown, setRivalShown] = useState(game?.rival?.pos ?? E.RIVAL.start);
  const [rivalHop, setRivalHop] = useState(0);
  const [picked, setPicked] = useState(false);
  const gameRef = useRef(game); gameRef.current = game;

  // 게임 상태 저장: 이번에 새로 생긴 일로 오늘의 임무를 채우고, 끝난 임무의 퇴마 점수를 바로 더해요
  function setGame(next, extra = []) {
    const prev = gameRef.current;
    const evs = [...eventsFromLog(prev?.log, next.log, next.line), ...extra];
    let out = next;
    const done = evs.length ? recordMissions(evs, applyMission) : [];
    if (done.length) {
      const pts = done.reduce((a, m) => a + m.reward, 0);
      out = { ...next, points: (next.points || 0) + pts, earned: (next.earned || 0) + pts, log: [{ text: `오늘의 임무 완료: ${done.map((m) => m.text).join(', ')} · 퇴마 점수 +${pts}`, good: true, mission: true }, ...next.log].slice(0, 30) };
      setTimeout(() => setMsg({ text: `오늘의 임무 완료! ${done[0].text} · 퇴마 점수 +${pts}`, good: true }), 50);
    }
    gameRef.current = out;
    saveGame(out);
    return out;
  }

  useEffect(() => { if (game && !busy) { setShown(game.pos); setReaperShown(game.reaper ?? 26); if (game.rival) setRivalShown(game.rival.pos); } }, [game, busy]);
  // 새 판: AI 라이벌 고르기
  useEffect(() => { if (game && game.rival && !game.picked && game.turn === 0 && !game.log.length && !picked && !sheet) setSheet({ kind: 'rival' }); }, [game, picked, sheet]);
  // 대결이 끝나면 결과 창 (이기면 노선 정복 배지)
  useEffect(() => {
    const g = gameRef.current;
    if (g?.over && !g.badged) {
      if (g.over.winner === 'me') addBadge(g.line || 'all', g.over);
      setGame({ ...g, badged: true }, g.over.winner === 'me' ? [{ type: 'win' }] : []);
    }
    if (game?.over && !busy && !hunt && !sheet) setSheet({ kind: 'over' });
  }, [game?.over, busy, hunt, sheet]);
  // 이어하기: 진행 중이던 칸 처리
  useEffect(() => {
    if (!game || busy || sheet || hunt) return;
    if (game.encounter) openEncounter(game.encounter, false);
    else if (game.pendingTrap) setSheet({ kind: 'trap' });
    else if (game.slot) setSheet({ kind: 'slot' });
    else if (game.mini) setSheet({ kind: 'mini' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.encounter, game?.pendingTrap, game?.slot, game?.mini]);

  const onHuntDone = useCallback(({ hits, used }) => {
    const g0 = gameRef.current; const enc = g0.encounter; setHunt(null);
    const next = E.finishEncounter(g0, { hits, used });
    setGame(next);
    const ok = enc && next.caught[enc.code] > (g0.caught[enc.code] || 0);
    if (ok) { reportCatch(enc.code, boardOf(g0).tiles[enc.tile].name); addFortune(enc.code); setSheet({ kind: 'caught', code: enc.code }); talk('myCatch'); }
    else { setSheet({ kind: 'info', title: '놓쳤어요', text: next.log[0].text, bad: true }); talk('myMiss'); }
  }, []);

  if (!game) return null;
  const board = boardOf(game); const TILES = board.tiles;

  // 카메라: 따라가기(기울인 시점) / 전체 보기
  let transform; let origin;
  if (view === 'follow') {
    const c = tileCenter(shown); const sc = Math.max(.72, Math.min(1.15, w / 520));
    origin = `${c.x}px ${c.y}px`;
    transform = `translate3d(${w / 2 - c.x}px, ${h * .56 - c.y}px, 0) rotateX(${TILT}deg) scale(${sc})`;
  } else {
    const sc = Math.min(w, h * 1.25) / B * .94;
    origin = `${B / 2}px ${B / 2}px`;
    transform = `translate3d(${w / 2 - B / 2}px, ${h * .47 - B / 2}px, 0) rotateX(28deg) scale(${sc})`;
  }
  const tilt = view === 'follow' ? TILT : 28;

  function openEncounter(enc, fresh = true) {
    if (fresh) { buzz('appear'); sfx.apparition(); }
    setSheet({ kind: 'ghost', enc });
  }

  async function walk(path, finalPos, express = false) {
    setTrail([]);
    for (let i = 0; i < path.length; i += 1) {
      setShown(path[i]); setHop((x) => x + 1); setTrail((tr) => [...tr, path[i]]); sfx.step();
      await sleep(240);
    }
    if (finalPos !== path[path.length - 1]) {
      await sleep(250);
      if (express) { setMsg({ text: '급행열차 탑승! 다음 원귀 역까지 달려요', good: true }); sfx.whoosh(); buzz('dice'); setHop((x) => x + 1); setShown(finalPos); await sleep(700); }
      else { setShown(finalPos); sfx.bad(); await sleep(400); }
    }
    sfx.land();
  }

  const night = () => new Date().getHours() < 4;

  async function walkReaper(p) {
    for (const i of p) { setReaperShown(i); setReaperHop((x) => x + 1); await sleep(150); }
  }
  async function walkRival(p) {
    for (const i of p) { setRivalShown(i); setRivalHop((x) => x + 1); await sleep(110); }
  }

  // 이동이 끝난 뒤: 저승사자 차례, 그리고 칸 결과 창
  async function afterMove(r, g0) {
    const rp = r.reaper || {};
    if (rp.path?.length) { await sleep(250); await walkReaper(rp.path); }
    const rv = r.rival || {};
    if (rv.path?.length) { await sleep(200); await walkRival(rv.path); }
    setDiceShown(false);
    setGame(r.state); setBusy(false); setRiding(null);
    // 내 칸 결과 (AI 라이벌·저승사자 기록은 따로 알려요)
    const last = r.state.log.find((l) => !l.rival && !l.reaper) || r.state.log[0];
    if (rp.caught) { buzz('bad'); sfx.apparition(); setSheet({ kind: 'info', title: '저승사자', text: '저승사자에게 붙잡혔다. 저승 대기실로 끌려간다.', bad: true }); return; }
    if (rp.repelled) { buzz('hit'); sfx.seal(2); setMsg({ text: `저승사자를 부적 ${E.RULES.repelCost}장으로 쫓아냈어요`, bad: true }); }
    else if (rv.event?.rivalCatch) { buzz('near'); setMsg({ text: rv.event.text, bad: true }); }
    if (rv.event?.rivalCatch) talk('rivalCatch');
    else if (rv.event && /놓쳤어요/.test(rv.event.text)) talk('rivalMiss');
    else if (rv.event && /보물 1점을 땄어요/.test(rv.event.text)) talk('slotWin');
    if ((r.state.moon || 0) > (g0.moon || 0)) { setMsg({ text: '🌕 보름달이 떴어요! 3턴 동안 전설 원귀가 자주 나타나요', good: true }); talk('moon'); }
    if (r.state.over && !r.state.encounter) return;
    const gap = E.reaperGap(r.state).dist;
    if (!rp.repelled && gap <= 6 && r.state.hell === 0) { buzz('near'); setMsg({ text: `저승사자가 ${gap}칸 뒤까지 쫓아왔어요!`, bad: true }); }
    if (r.state.encounter) openEncounter(r.state.encounter);
    else if (r.state.pendingTrap) { buzz('bad'); sfx.bad(); setSheet({ kind: 'trap' }); }
    else if (r.state.slot) { buzz('near'); sfx.good(); setSheet({ kind: 'slot' }); }
    else if (r.state.mini) { buzz('near'); sfx.good(); setSheet({ kind: 'mini' }); }
    else if (r.state.lastTrain) setSheet({ kind: 'lasttrain' });
    else if (r.toHell || (r.state.hell > 0 && r.state.pos === HELL && g0.hell === 0)) { buzz('bad'); sfx.bad(); setSheet({ kind: 'info', title: '저승 대기실', text: last.text, bad: true }); }
    else if (last && r.path?.length) { if (last.good) sfx.good(); else if (last.good === false) sfx.bad(); setSheet({ kind: 'info', title: TILES[r.state.pos].name, text: last.text, bad: last.good === false, good: last.good }); }
    if (r.again && !r.state.encounter) setMsg({ text: '더블! 한 번 더 던지세요', good: true });
  }

  async function roll() {
    const g0 = E.ensurePlayable(gameRef.current);
    if (g0 !== gameRef.current) setGame(g0);
    const chk = E.canRoll(g0);
    if (!chk.ok) { setMsg({ text: chk.why, bad: true }); return; }
    sfx.unlock(); setBusy(true); setSheet(null); setMsg(null);
    const r = E.takeTurn(g0, Math.random, undefined, { night: night() });
    setDice(r.dice); setSpinKey((k) => k + 1); setDiceShown(true); sfx.dice(); buzz('dice');
    await sleep(1250);
    const express = eventsFromLog(g0.log, r.state.log).some((e) => e.type === 'express');
    if (r.path.length) await walk(r.path, r.toHell ? r.path[r.path.length - 1] : (r.reaper?.caught ? r.path[r.path.length - 1] : r.state.pos), express);
    await sleep(300); setDiceShown(false);
    await afterMove(r, g0);
  }

  async function shortcut() {
    const g0 = gameRef.current;
    const sc = E.canShortcut(g0); if (!sc) return;
    sfx.unlock(); setBusy(true); setSheet(null); setMsg(null);
    const r = E.rideShortcut(g0, Math.random, { night: night() });
    setRiding(sc); setView('all'); sfx.whoosh(); buzz('dice');
    await sleep(700);
    setShown(sc.to); setHop((x) => x + 1);
    await sleep(900); sfx.land(); setView('follow');
    await sleep(500);
    await afterMove({ ...r, path: [sc.to] }, g0);
  }

  function turnTo(d) {
    try { setGame(E.setDirection(gameRef.current, d)); sfx.tap(); setMsg(null); } catch (err) { setMsg({ text: err.message, bad: true }); }
  }

  const tile = TILES[game.pos];
  const inHell = game.hell > 0;
  const gap = E.reaperGap({ ...game, reaper: reaperShown }).dist;
  const sc = !busy && !hunt && E.canRoll(game).ok ? E.canShortcut(game) : null;
  const freeTurn = board.isTransfer(game.pos);
  const caughtCount = Object.keys(game.caught).length;
  const P = game.rival ? PERSONAS[game.rival.persona] : null;
  const myPts = E.myScore(game); const aiPts = E.rivalScore(game); const goal = E.goalOf(game);
  const transfers = !busy && !hunt ? E.transferOptions(game) : [];
  const bossLive = !!board.stats.boss && !(game.bosses || {})[game.line || 'all'];
  const newMatch = (persona) => { startGame({ persona, line: game.line, picked: true }); setPicked(true); setSheet(null); setMsg(null); setView('follow'); };

  return (
    <div className="play">
      <div className="hud">
        <a className="back" href="#/" aria-label="홈으로"><IconBack2 size={22} /></a>
        <a className="chip line-chip" href="#/lines" style={{ '--lc': board.color }} title="다른 노선 고르기"><i>{board.short}</i>{board.name}</a>
        <span className="chip t">승차권 <b>{game.tickets}</b></span>
        <span className="chip f"><TalismanMini />부적 <b>{game.talismans}</b></span>
        <span className="chip g">포획 <b>{caughtCount}</b></span>
        <button type="button" className="chip pts" onClick={() => setSheet({ kind: 'shop' })} title="퇴마 점수로 상점에서 승차권·부적·슬롯을 사요">퇴마 점수 <b>{game.points || 0}</b></button>
        {P && <span className="chip vs" style={{ '--pc': P.color }} title={`보물 점수 ${goal}점을 먼저 모으면 이겨요`}>나 <b>{myPts}</b> : <b>{aiPts}</b> AI {P.name} <small>/ {goal}</small></span>}
        {game.helpers.length > 0 && <span className="chip">도우미 <b>{game.helpers.length}</b></span>}
        {(game.combo || 0) >= 2 && <span className="chip combo" title="연달아 잡으면 퇴마 점수가 늘어요">{game.combo}연속 콤보 <b>×{E.comboMult(game.combo)}</b></span>}
        {(game.moon || 0) > 0 && <span className="chip moon" title="보름달 밤: 전설 원귀가 자주 나와요">🌕 보름달 <b>{game.moon}턴</b></span>}
        {(game.charms?.gold || 0) > 0 && <span className="chip charm">금부적 <b>{game.charms.gold}</b></span>}
        {(game.charms?.thunder || 0) > 0 && <span className="chip charm">번개부적 <b>{game.charms.thunder}</b></span>}
        <span className={`chip${gap <= 6 && !inHell ? ' danger' : gap <= 12 ? ' warn' : ''}`} title="저승사자까지 거리">저승사자 <b>{inHell ? '대기' : `${gap}칸`}</b></span>
        <span className="sp" />
        <button type="button" className="tool" onClick={() => setView((v) => (v === 'follow' ? 'all' : 'follow'))} aria-pressed={view === 'all'}><IconMap size={18} /> {view === 'follow' ? '전체 보기' : '내 말 보기'}</button>
        <button type="button" className="tool" onClick={() => { setMuted(!muted); setMut(!muted); }} aria-label={muted ? '소리 켜기' : '소리 끄기'}><IconSound off={muted} size={18} /></button>
        <button type="button" className="tool" onClick={() => setSheet({ kind: 'shop' })} disabled={busy || !!hunt}>상점</button>
        <button type="button" className="tool" onClick={() => setSheet({ kind: 'missions' })}>임무</button>
        <button type="button" className="tool" onClick={() => setSheet({ kind: 'log' })}>기록</button>
      </div>

      <div className={`stage${(game.moon || 0) > 0 ? ' moon-night' : ''}`} ref={stageRef}>
        {say && game.rival && P && (
          <div key={say.key} className="rival-say" style={{ '--pc': P.color }} role="status">
            <Puppy head breed={breedOf({ id: 'cpu', ai: game.rival.persona })} color={P.color} size={40} />
            <p><b>{P.name}</b>{say.text}</p>
          </div>
        )}
        <Board board={board} bossLive={bossLive} pos={shown} trail={trail} caught={game.caught} transform={transform} origin={origin} tilt={tilt} hop={hop}
          dir={game.dir || 1} reaper={reaperShown} reaperHop={reaperHop} shortcut={sc} riding={riding}
          rival={P ? { pos: rivalShown, color: P.color, name: P.name, persona: game.rival.persona } : null} rivalHop={rivalHop} taken={game.taken || {}}
          pickable={sheet?.kind === 'lasttrain-pick'} onPick={(i) => { const n = E.rideLastTrain(gameRef.current, i); setGame(n); setSheet(null); setView('follow'); if (n.encounter) openEncounter(n.encounter); else if (n.mini) setSheet({ kind: 'mini' }); else if (n.slot) setSheet({ kind: 'slot' }); else if (n.log[0]) setSheet({ kind: 'info', title: TILES[i].name, text: n.log[0].text, good: n.log[0].good }); }} />
        {diceShown && <Dice3D dice={dice} spinKey={spinKey} showSum={!busy || true} />}

        {sheet?.kind === 'lasttrain-pick' && <p className="ar-hint" style={{ position: 'absolute', bottom: 16, zIndex: 9 }}>막차: 반짝이는 역 중에서 갈 곳을 누르세요</p>}
      </div>

      <div className="ctl">
        <p className={`msg${msg?.good ? ' good' : ''}${msg?.bad ? ' bad' : ''}`} role="status">
          {msg?.text || (inHell ? `저승 대기실: 더블이 나오면 탈출 (${game.hell}턴 남음)` : game.skip ? '함정에 묶여 이번 턴은 쉬어요' : `지금 ${tile.name}${tile.station ? '역' : ''} · ${freeTurn ? '여기선 방향을 공짜로 바꿀 수 있어요' : '방향을 바꾸면 승차권 1장'}`)}
        </p>
        <div className="dirbar" role="group" aria-label={`진행 방향${freeTurn ? ' (여기선 공짜로 바꿀 수 있어요)' : ' (바꾸면 승차권 1장)'}`}>
          <button type="button" aria-pressed={(game.dir || 1) === 1} disabled={busy || !!hunt} onClick={() => turnTo(1)}>↻ {board.id === 'all' ? '외선' : '하행'}</button>
          <button type="button" aria-pressed={game.dir === -1} disabled={busy || !!hunt} onClick={() => turnTo(-1)}>↺ {board.id === 'all' ? '내선' : '상행'}</button>
        </div>
        {transfers.length > 0 && <button type="button" className="btn btn-line" style={{ '--lc': transfers[0].color }} onClick={() => setSheet({ kind: 'transfer' })}>환승역: {transfers.map((o) => o.short).join('·')} 갈아타기 (승차권 {E.RULES.transferCost})</button>}
        {sc && <button type="button" className="btn btn-line" style={{ '--lc': LINE_COLORS[sc.line] }} onClick={shortcut}>{sc.line}호선 지름길 → {TILES[sc.to].name} (승차권 1)</button>}
        {inHell && <button type="button" className="btn btn-ghost" onClick={() => { try { setGame(E.payBail(gameRef.current)); setMsg({ text: '저승에서 나왔어요', good: true }); } catch (err) { setMsg({ text: err.message, bad: true }); } }}>{game.helpers.includes('baksu') ? '박수무당 부르기' : '부적 3장 바치기'}</button>}
        <button type="button" className="btn btn-hot btn-big" onClick={roll} disabled={busy || !!hunt || game.lastTrain} style={{ minWidth: 220 }}>
          {busy ? '이동 중…' : inHell ? '더블에 도전' : game.skip ? '한 턴 쉬기' : '주사위 던지기'}
        </button>
        {game.lastTrain && !sheet && <button type="button" className="btn btn-ghost" onClick={() => { setView('all'); setSheet({ kind: 'lasttrain-pick' }); }}>막차 행선지 고르기</button>}
      </div>

        {sheet && sheet.kind !== 'lasttrain-pick' && (
          <div className="sheet-back fixed" onClick={(e) => { if (e.target === e.currentTarget && ['info', 'log'].includes(sheet.kind)) setSheet(null); }}>
            <div className={`sheet sheet-${sheet.kind}`} role="dialog" aria-modal="true">
              <SheetBody sheet={sheet} game={game} board={board} missions={missions} badges={badges} close={() => { if (sheet.kind === 'rival') { setPicked(true); setGame({ ...gameRef.current, picked: true }); } setSheet(null); }} newMatch={newMatch}
                hunt={(enc) => { setSheet(null); setHunt(enc); }}
                skip={() => { setGame(E.skipEncounter(gameRef.current)); setSheet(null); }}
                trap={(use) => { try { setGame(E.resolveTrap(gameRef.current, use)); setSheet(null); } catch (err) { setMsg({ text: err.message, bad: true }); } }}
                lastTrain={() => { setView('all'); setSheet({ kind: 'lasttrain-pick' }); }}
                spin={() => { const r = E.spinSlot(gameRef.current); setGame(r.state); return r; }}
                mini={(res) => { const n = setGame(E.finishMini(gameRef.current, res)); setSheet(null); if (!res.skip) setMsg({ text: n.log[0].text, good: res.win, bad: !res.win }); }}
                buy={(k) => { try { const n = setGame(E.buy(gameRef.current, k)); sfx.good(); if (k === 'slot') setSheet({ kind: 'slot' }); return n; } catch (err) { setMsg({ text: err.message, bad: true }); return null; } }}
                transfer={(line) => { try { const n = setGame(E.transfer(gameRef.current, line)); sfx.whoosh(); buzz('dice'); setSheet(null); setView('follow'); setShown(n.pos); setMsg({ text: n.log[0].text, good: true }); } catch (err) { setMsg({ text: err.message, bad: true }); } }} />
            </div>
          </div>
        )}
      {hunt && <ArHunt encounter={hunt} onDone={onHuntDone} />}
    </div>
  );
}

function SheetBody({ sheet, game, board, missions, badges, close, hunt, skip, trap, lastTrain, newMatch, spin, buy, transfer, mini }) {
  if (sheet.kind === 'mini' && game.mini) {
    const k = game.mini.game; const t = board.tiles[game.mini.tile];
    return <MiniGame game={k} place={`${t.name}${t.station ? '역' : ''}`} prize={{ win: prizeText(k, true), lose: prizeText(k, false) }} onDone={(win) => mini({ win })} onSkip={() => mini({ skip: true })} />;
  }
  const TILES = board.tiles;
  if (sheet.kind === 'rival') {
    return (
      <div className="modal-body">
        <p className="kicker good">AI 대결</p>
        <h2>누구와 보물을 다툴까요?</h2>
        <p style={{ color: '#e7dcff', lineHeight: 1.7 }}>{game.setBonus ? `도감 세트 보너스로 부적 +${game.setBonus}장을 더 받았어요. ` : ''}AI 퇴마사도 같은 {board.name} 판을 돌며 원귀를 잡아요. 보통 1점, 희귀 2점, 전설 3점, 행운 슬롯의 복주머니도 점수예요. 보물 점수 {E.goalOf(game)}점을 먼저 모으면 이겨요. AI가 잡아 간 역에는 한동안 떠돌이 원귀만 나와요.</p>
        <div className="persona-row">
          {Object.entries(PERSONAS).map(([k, p]) => (
            <button key={k} type="button" className="persona" style={{ '--pc': p.color }} aria-pressed={game.rival?.persona === k} onClick={() => newMatch(k)}>
              <Puppy breed={breedOf({ id: 'cpu', ai: k })} color={p.color} size={56} /><b>{p.name}</b><small>{p.title} · {BREEDS[breedOf({ id: 'cpu', ai: k })].name}</small>
              <span>{k === 'aggressive' ? '포획 확률이 높아요' : k === 'careful' ? '차분하게 꾸준히 잡아요' : '한 칸씩 더 빨리 달려요'}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (sheet.kind === 'over') {
    const o = game.over; const P = PERSONAS[game.rival.persona];
    const mine = Object.keys(game.caught); const theirs = Object.keys(game.rival.caught);
    return (
      <div className="modal-body">
        <p className={`kicker ${o.winner === 'me' ? 'good' : 'bad'}`}>대결 결과</p>
        <h2>{o.winner === 'me' ? '보물 사냥 승리!' : `AI ${P.name}에게 졌어요`}</h2>
        {o.winner === 'me' && (
          <p className="badge-won" style={{ '--lc': board.color }}><i>{board.short}</i><span><b>{board.name} 정복 배지</b>를 받았어요 · 정복한 노선 {Object.keys(badges || {}).filter((k) => k === 'all' || LINES.some((l) => l.id === k)).length} / {LINES.length + 1}</span></p>
        )}
        <div className="review-players">
          <div className="review-p" style={{ '--pc': '#ff2e88' }}><b>나</b><small>보물 {o.me}점</small><span>원귀 {mine.length}종</span>
            <div className="review-ghosts">{mine.map((c) => <img key={c} src={ghostImg(c, true)} alt={GHOST_BY_CODE[c]?.name} title={GHOST_BY_CODE[c]?.name} />)}</div></div>
          <div className="review-p" style={{ '--pc': P.color }}><b>AI {P.name}</b><small>보물 {o.ai}점</small><span>원귀 {theirs.length}종</span>
            <div className="review-ghosts">{theirs.map((c) => <img key={c} src={ghostImg(c, true)} alt={GHOST_BY_CODE[c]?.name} title={GHOST_BY_CODE[c]?.name} />)}</div></div>
        </div>
        <p style={{ color: 'var(--muted)', marginTop: 10 }}>잡은 원귀는 모두 도감에 남았어요. {game.turn}턴 동안 겨뤘어요.</p>
        <RankSubmit game="marble" line={game.line || 'all'} run={runScore({ game: 'marble', points: game.earned ?? game.points, caught: game.caught, win: o.winner === 'me' })} />
        <div className="modal-actions">
          <button type="button" className="btn btn-hot" onClick={() => newMatch(game.rival.persona)}>같은 상대와 한 판 더</button>
          <button type="button" className="btn btn-ghost" onClick={() => newMatch(Object.keys(PERSONAS)[(Object.keys(PERSONAS).indexOf(game.rival.persona) + 1) % 3])}>다른 AI와 겨루기</button>
          <a className="btn btn-ghost" href="#/lines">다른 노선 고르기</a>
          <a className="btn btn-ghost" href="#/dex">도감 보기</a>
        </div>
      </div>
    );
  }
  if (sheet.kind === 'ghost') {
    const e = sheet.enc; const g = GHOST_BY_CODE[e.code]; const t = TILES[e.tile];
    const wander = t.ghost !== e.code;
    return (
      <>
        <div className={`ghost-hero appear r-${g.rarity}`}><img src={ghostImg(g.code)} alt={g.name} /></div>
        <div className={`modal-body r-${g.rarity}`}>
          <p className="kicker bad">{t.name}{t.station ? '역' : ''} · {e.boss ? '👑 종점 보스 원귀' : game.log[0]?.moonLegend ? '🌕 보름달의 전설 원귀' : wander ? '떠돌이 원귀 출몰' : '상주 원귀 출몰'}</p>
          {(e.gold || e.thunder) && <p className="charm-note">{e.gold ? '📜 금부적이 결계 한 겹을 먼저 쳤어요. ' : ''}{e.thunder ? '⚡ 번개부적으로 부적을 한 장 더 던질 수 있어요.' : ''}</p>}
          <span className="rar">{e.boss ? `👑 최종 보스 · ${tierLabel(g)}` : tierLabel(g)} · {isDuelBoss(e.code) ? '⚔️ 보스 결투 (손가락으로 싸워요)' : `결계 ${e.hits}겹 · 부적 ${e.throws}장`}{e.boss ? ` · 잡으면 보물 ${E.RULES.boss.treasure}점 · 퇴마 점수 +${TIERS[10].points + E.RULES.boss.points}` : ` · 퇴마 점수 +${TIERS[e.tier || 1].points}`}</span>
          <h2>{g.name}</h2>
          <Shaman code={g.code} place={`${t.name}${t.station ? '역' : ''}`} event="appear" />
          {!canVibrate && <p style={{ fontSize: '.85rem', color: 'var(--muted)' }}>이 기기는 진동을 지원하지 않아 화면 흔들림으로 알려요.</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-hot btn-big" onClick={() => hunt(e)}>{isDuelBoss(e.code) ? <>⚔️ 결투하기</> : <><IconCam size={22} /> AR로 잡기</>}</button>
            <button type="button" className="btn btn-ghost" onClick={skip}>그냥 보내기</button>
          </div>
        </div>
      </>
    );
  }
  if (sheet.kind === 'caught') {
    const g = GHOST_BY_CODE[sheet.code];
    return (
      <>
        <div className={`ghost-hero r-${g.rarity}`}><img src={ghostImg(g.code)} alt={g.name} /></div>
        <div className={`modal-body r-${g.rarity}`}>
          <p className="kicker good">포획 성공 · 도감에 기록됨</p>
          <h2>{g.name}</h2>
          <Shaman code={g.code} place="결계 안" event="caught" />
          <p className="ft-top">원귀가 오늘의 운세를 남기고 갔어요</p>
          <FortuneCard code={g.code} compact />
          <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={close}>판으로 돌아가기</button><a className="btn btn-ghost" href="#/fortune">오늘 받은 운세</a></div>
        </div>
      </>
    );
  }
  if (sheet.kind === 'slot') return <SlotMachine spin={spin} close={close} />;
  if (sheet.kind === 'shop') {
    const pts = game.points || 0;
    return (
      <div className="modal-body shop">
        <p className="kicker good">퇴마 상점</p>
        <h2>퇴마 점수 {pts}점</h2>
        <p style={{ color: '#e7dcff', lineHeight: 1.7 }}>원귀를 잡으면 10단계 등급에 따라 퇴마 점수를 받아요. 1단계 {TIERS[1].points}점부터 9단계 {TIERS[9].points}점, 최종 보스 {TIERS[10].points}점(종점 보스면 +{E.RULES.boss.points}). 오늘의 임무와 미니게임으로도 받아요.</p>
        <ul className="shop-list">
          {Object.entries(E.SHOP).map(([k, it]) => {
            const lock = pts < it.cost || (k === 'slot' && (game.slot || game.encounter || game.pendingTrap)) || !!game.over;
            return (
              <li key={k}>
                <span className="shop-ico" aria-hidden="true">{{ ticket: '🎫', talisman: '🧧', slot: '🎰', helper: '👹', gold: '📜', thunder: '⚡' }[k]}</span>
                <span><b>{it.name}</b><small>{{ ticket: '주사위를 한 번 더 던질 수 있어요', talisman: '포획·함정·저승사자에 써요', slot: '바로 슬롯머신을 돌려요', helper: '무녀·스님·도깨비·박수무당 중 하나', gold: '다음 포획 때 결계 한 겹을 먼저 쳐요 (결계 2겹 이상일 때)', thunder: '다음 포획 때 부적을 한 장 더 던져요' }[k]}</small></span>
                <button type="button" className="btn btn-hot" disabled={lock} onClick={() => buy(k)}>{it.cost}점</button>
              </li>
            );
          })}
        </ul>
        <h3 className="shop-tools-h">퇴마 도구 <small>놀이 마당에서 번 엽전으로 사요 · 원귀를 잡을 때 골라 써요</small></h3>
        <ToolShop compact />
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={close}>닫기</button></div>
      </div>
    );
  }
  if (sheet.kind === 'missions') {
    const list = missionsFor(); const pr = todayProgress(missions);
    return (
      <div className="modal-body">
        <p className="kicker good">오늘의 임무</p>
        <h2>날마다 바뀌는 임무 세 가지</h2>
        <ul className="mission-list">
          {list.map((m) => {
            const n = pr.prog[m.id] || 0; const ok = !!pr.done[m.id];
            return (
              <li key={m.id} className={ok ? 'done' : ''}>
                <span className="mi-check" aria-hidden="true">{ok ? '✓' : ''}</span>
                <span><b>{m.text}</b><small>{ok ? '완료! 보상을 받았어요' : `${n} / ${m.goal}`} · 퇴마 점수 +{m.reward}</small></span>
                <i className="mi-bar"><i style={{ width: `${(n / m.goal) * 100}%` }} /></i>
              </li>
            );
          })}
        </ul>
        <p style={{ color: 'var(--muted-l, #c9b6ef)', fontSize: '.88rem' }}>한국 시간 자정에 새 임무로 바뀌어요.</p>
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={close}>닫기</button></div>
      </div>
    );
  }
  if (sheet.kind === 'transfer') {
    const opts = E.transferOptions(game); const t = TILES[game.pos];
    return (
      <div className="modal-body">
        <p className="kicker good">환승역 · {t.name}</p>
        <h2>어느 노선으로 갈아탈까요?</h2>
        <p style={{ color: '#e7dcff', lineHeight: 1.7 }}>승차권 {E.RULES.transferCost}장을 내면 그 노선 판의 {t.name}역으로 옮겨 가요. 잡은 원귀와 점수, 부적은 그대로예요. AI 퇴마사와 저승사자도 같은 자리에서 따라와요.</p>
        <div className="persona-row">
          {opts.map((o) => {
            const b = getBoard(o.line);
            return (
              <button key={o.line} type="button" className="persona tr-opt" style={{ '--pc': o.color }} onClick={() => transfer(o.line)} disabled={game.tickets < E.RULES.transferCost}>
                <i className="tr-badge" style={{ background: o.color }}>{o.short}</i><b>{o.name}</b><small>원귀 {b.stats.ghosts} · 꽝 {b.stats.blank}</small>
                <span>{b.stats.boss ? `종점 보스 ${b.stats.boss.name}역` : ''}</span>
              </button>
            );
          })}
        </div>
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={close}>그대로 있기</button></div>
      </div>
    );
  }
  if (sheet.kind === 'trap') {
    return (
      <div className="modal-body">
        <p className="kicker bad">선로 함정</p>
        <h2>발목이 붙잡혔다</h2>
        <p style={{ color: '#e7dcff', lineHeight: 1.7 }}>부적 한 장을 태우면 바로 풀려요. 아니면 다음 턴을 쉬어야 해요.</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-hot" onClick={() => trap(true)} disabled={game.talismans < 1}>부적 태우고 풀기 ({game.talismans}장)</button>
          <button type="button" className="btn btn-ghost" onClick={() => trap(false)}>한 턴 쉬기</button>
        </div>
      </div>
    );
  }
  if (sheet.kind === 'lasttrain') {
    return (
      <div className="modal-body">
        <p className="kicker good">막차</p>
        <h2>자정 열차에 올라탔다</h2>
        <p style={{ color: '#e7dcff', lineHeight: 1.7 }}>주사위 대신 판의 아무 역으로나 곧장 갈 수 있어요. 본부를 지나치면 승차권도 받아요.</p>
        <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={lastTrain}>판에서 역 고르기</button></div>
      </div>
    );
  }
  if (sheet.kind === 'log') {
    return (
      <div className="modal-body">
        <h2>대결 기록</h2>
        {game.helpers.length > 0 && <div className="helpers">{game.helpers.map((k, i) => <span key={i} className="helper-chip"><b>{E.HELPERS[k].name}</b> {E.HELPERS[k].desc}</span>)}</div>}
        <div className="log">{game.log.length ? game.log.map((l, i) => <p key={i} className={l.good ? 'good' : l.good === false ? 'bad' : ''}>{l.text}</p>) : <p>아직 기록이 없어요. 주사위를 던져 보세요.</p>}</div>
        <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={close}>닫기</button><button type="button" className="btn btn-ghost" onClick={() => { if (window.confirm('지금 판을 접고 새로 시작할까요? 도감 기록은 남아요.')) { startGame({ persona: game.rival?.persona, line: game.line }); close(); } }}>새 판 시작</button></div>
      </div>
    );
  }
  return (
    <div className="modal-body">
      <p className={`kicker${sheet.bad ? ' bad' : sheet.good ? ' good' : ''}`}>{sheet.title}</p>
      <h2 style={{ fontSize: '1.6rem', lineHeight: 1.35 }}>{sheet.text}</h2>
      <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={close}>확인</button></div>
    </div>
  );
}
