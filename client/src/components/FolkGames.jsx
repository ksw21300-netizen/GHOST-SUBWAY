// 놀이 마당의 전통 놀이 미션 7가지 (실사 그림: assets/folk, assets/minigames · 힉스필드)
// 각 놀이는 MiniGame 틀 안에서 돌아가고, 끝나면 onEnd(win) 을 불러요.
import { useEffect, useRef, useState } from 'react';
import { DDAKJI_ZONE, GONGGI, JEGI, PAENGI, TUHO, BISEOK, jegiCanKick, mukjjippaStep, paengiTick, throwHits, zoneChance } from '../game/folk.js';
import { RPS, rpsPick } from '../game/minigames.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import RED from '../assets/folk/ddakji_red.webp';
import BLUE from '../assets/folk/ddakji_blue.webp';
import GONG from '../assets/folk/gonggi.webp';
import JEGI_IMG from '../assets/folk/jegi.webp';
import POT from '../assets/folk/tuho_pot.webp';
import ARROW from '../assets/folk/tuho_arrow.webp';
import SLAB from '../assets/folk/biseok.webp';
import PEBBLE from '../assets/folk/pebble.webp';
import TOP from '../assets/folk/paengi.webp';
import ROCK from '../assets/minigames/rock.webp';
import PAPER from '../assets/minigames/paper.webp';
import SCISSORS from '../assets/minigames/scissors.webp';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 0 → 1 → 0 으로 오가는 막대. ref.current 에 지금 값이 있어요 */
// 게이지 한 번 왕복하는 시간(밀리초). 클수록 막대가 느리게 움직여요
const GAUGE_MS = { ddakji: 2000, aim: 2300, power: 1800 };
function useGauge(active, period = 2000) {
  const [v, setV] = useState(0); const ref = useRef(0);
  useEffect(() => {
    if (!active) return undefined;
    let raf; const t0 = performance.now();
    const f = (now) => { const p = ((now - t0) % period) / period; const x = p < 0.5 ? p * 2 : 2 - p * 2; ref.current = x; setV(x); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [active, period]);
  return [v, ref];
}

function Gauge({ v, zone, label, vertical = false }) {
  return (
    <div className={`fg-gauge${vertical ? ' v' : ''}`} aria-label={label}>
      {zone && <i className="fg-zone" style={vertical ? { bottom: `${zone[0] * 100}%`, height: `${(zone[1] - zone[0]) * 100}%` } : { left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }} />}
      <b className="fg-mark" style={vertical ? { bottom: `${v * 100}%` } : { left: `${v * 100}%` }} />
      {label && <small>{label}</small>}
    </div>
  );
}

// ── 딱지치기 ──
export function Ddakji({ alive, setSay, onEnd, locked }) {
  const [tries, setTries] = useState(3); const [busy, setBusy] = useState(false); const [fx, setFx] = useState('');
  const [v, ref] = useGauge(!busy && !locked, GAUGE_MS.ddakji);
  async function slam() {
    if (busy || locked) return;
    setBusy(true); const at = ref.current; sfx.whoosh();
    setFx('slam'); await sleep(260); if (!alive.current) return; sfx.land(); buzz('hit');
    const ok = Math.random() < zoneChance(at, DDAKJI_ZONE);
    if (ok) { setFx('flip'); setSay('어이쿠! 내 딱지가 넘어갔구나!'); await sleep(900); onEnd(true); return; }
    setFx('wobble'); const left = tries - 1; setTries(left);
    setSay(left ? `흥, 꿈쩍도 않는다! ${left}번 남았어.` : '내 딱지는 무겁단다, 히히.');
    await sleep(800); if (!alive.current) return;
    if (!left) { onEnd(false); return; }
    setFx(''); setBusy(false);
  }
  return (
    <div className="fg ddk">
      <img className={`ddk-them fx-${fx}`} src={BLUE} alt="도깨비의 딱지" />
      <img className={`ddk-me fx-${fx}`} src={RED} alt="" />
      <div className="fg-ctrl"><Gauge v={v} zone={DDAKJI_ZONE} label="힘" /><button type="button" className="btn btn-hot" disabled={busy || locked} onClick={slam}>내리치기 ({tries})</button></div>
    </div>
  );
}

// ── 공기놀이 ──
export function Gonggi({ alive, setSay, onEnd, locked }) {
  const [round, setRound] = useState(0); const [phase, setPhase] = useState('ready'); // ready → air → done
  const [floor, setFloor] = useState([0, 1, 2, 3]); const [got, setGot] = useState(0); const [t, setT] = useState(0);
  const st = useRef({ t0: 0, raf: 0, got: 0, done: false });
  const need = GONGGI.rounds[round];
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  function toss() {
    if (phase !== 'ready' || locked) return;
    sfx.whoosh(); setGot(0); st.current = { ...st.current, t0: performance.now(), got: 0, done: false };
    setFloor(Array.from({ length: Math.max(need, 4) }, (_, i) => i)); setPhase('air');
    const f = (now) => {
      const k = (now - st.current.t0) / 1000 / GONGGI.air; setT(Math.min(1, k));
      if (k >= 1.05 && !st.current.done) { st.current.done = true; fail('돌이 떨어졌어요!'); return; }
      if (!st.current.done) st.current.raf = requestAnimationFrame(f);
    };
    st.current.raf = requestAnimationFrame(f);
  }
  function pickStone(i) {
    if (phase !== 'air' || st.current.got >= need) return;
    sfx.tap(); st.current.got += 1; setGot(st.current.got); setFloor((a) => a.filter((x) => x !== i));
  }
  async function fail(why) {
    cancelAnimationFrame(st.current.raf); st.current.done = true; setPhase('done'); sfx.wrong(); setSay(`${why} 공깃돌은 손이 빨라야 하지.`);
    await sleep(700); if (alive.current) onEnd(false);
  }
  async function grab() {
    if (phase !== 'air' || st.current.done) return;
    const k = (performance.now() - st.current.t0) / 1000 / GONGGI.air;
    if (st.current.got < need) { fail(`바닥 돌을 ${need}개 줍지 못했어요.`); return; }
    if (k < 1 - GONGGI.catchWindow) { fail('너무 일찍 받으려 했어요.'); return; }
    cancelAnimationFrame(st.current.raf); st.current.done = true; sfx.match(); buzz('hit');
    if (round + 1 >= GONGGI.rounds.length) { setPhase('done'); setSay('3단까지! 제법이구나.'); await sleep(600); if (alive.current) onEnd(true); return; }
    setSay(`${round + 1}단 통과! 다음은 ${GONGGI.rounds[round + 1]}알 줍기.`); setRound(round + 1); setPhase('ready'); setT(0);
  }
  const y = phase === 'air' ? Math.sin(Math.min(1, t) * Math.PI) : 0; // 던진 돌 높이 (0~1)
  const catchable = phase === 'air' && t >= 1 - GONGGI.catchWindow;
  return (
    <div className="fg gong">
      <p className="fg-step">{round + 1}단 · 바닥 돌 {need}알 줍기 {phase === 'air' ? `(${got}/${need})` : ''}</p>
      <img className="gong-air" src={GONG} alt="" style={{ bottom: `${22 + y * 58}%`, opacity: phase === 'air' ? 1 : 0.35 }} />
      <div className="gong-floor">{floor.map((i) => <button key={i} type="button" className="gong-stone" style={{ '--i': i }} disabled={phase !== 'air'} onClick={() => pickStone(i)} aria-label="공깃돌 줍기"><img src={GONG} alt="" style={{ filter: `hue-rotate(${i * 70}deg)` }} /></button>)}</div>
      <div className="fg-ctrl">
        {phase === 'ready' && <button type="button" className="btn btn-hot" disabled={locked} onClick={toss}>돌 던지기</button>}
        {phase === 'air' && <button type="button" className={`btn ${catchable ? 'btn-hot' : 'btn-ghost'}`} onClick={grab}>받기!</button>}
      </div>
    </div>
  );
}

// ── 제기차기 ──
export function Jegi({ alive, setSay, onEnd, locked }) {
  const [on, setOn] = useState(false); const [count, setCount] = useState(0); const [pos, setPos] = useState({ y: 0.1, x: 0.5, r: 0 });
  const st = useRef({ y: 0.1, vy: 0, x: 0.5, vx: 0, r: 0, last: 0, raf: 0, count: 0, over: false });
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  function start() {
    if (on || locked) return;
    sfx.unlock(); st.current = { y: 0.05, vy: 0, x: 0.5, vx: 0, r: 0, last: performance.now(), raf: 0, count: 0, over: false }; setCount(0); setOn(true);
    const f = (now) => {
      const s = st.current; const dt = Math.min(0.04, (now - s.last) / 1000); s.last = now;
      const g = 1.15 + s.count * 0.07; s.vy += g * dt; s.y += s.vy * dt; s.x += s.vx * dt; s.r += s.vx * 200 * dt;
      if (s.x < 0.15 || s.x > 0.85) s.vx = -s.vx;
      setPos({ y: s.y, x: s.x, r: s.r });
      if (s.y > 1.0 && !s.over) { s.over = true; end(false); return; }
      if (!s.over) s.raf = requestAnimationFrame(f);
    };
    st.current.raf = requestAnimationFrame(f);
  }
  async function end(win) {
    cancelAnimationFrame(st.current.raf); setOn(false);
    if (win) { setSay('열 번! 발재간이 대단하구나.'); sfx.match(); } else { setSay(`${st.current.count}번에서 떨어뜨렸구나. 다시 해 보거라.`); sfx.wrong(); }
    await sleep(500); if (alive.current) onEnd(win);
  }
  function kick() {
    const s = st.current; if (!on || s.over) return;
    if (!jegiCanKick(s.y) || s.vy < 0) { sfx.miss(); return; }
    s.vy = -(1.25 + Math.random() * 0.25 + s.count * 0.04); s.vx = (Math.random() - 0.5) * 0.5; s.count += 1; setCount(s.count); sfx.tap(); buzz('dice');
    if (s.count >= JEGI.need) { s.over = true; end(true); }
  }
  return (
    <div className="fg jegi" onPointerDown={on ? kick : undefined}>
      <i className="jegi-zone" style={{ top: `${JEGI.zone[0] * 100}%`, height: `${(JEGI.zone[1] - JEGI.zone[0]) * 100}%` }} />
      <img className="jegi-img" src={JEGI_IMG} alt="제기" style={{ top: `${Math.min(1, pos.y) * 100}%`, left: `${pos.x * 100}%`, rotate: `${pos.r}deg` }} />
      <b className="jegi-count">{count} / {JEGI.need}</b>
      <div className="fg-ctrl">{on ? <button type="button" className="btn btn-hot" onClick={(e) => { e.stopPropagation(); kick(); }}>차기!</button> : <button type="button" className="btn btn-hot" disabled={locked} onClick={start}>제기 띄우기</button>}</div>
    </div>
  );
}

// ── 묵찌빠 ──
const HAND = { rock: ROCK, paper: PAPER, scissors: SCISSORS };
const MJP = { rock: '묵', scissors: '찌', paper: '빠' };
export function Mukjjippa({ alive, setSay, onEnd, locked }) {
  const [att, setAtt] = useState(null); const [hands, setHands] = useState(null); const [busy, setBusy] = useState(false); const [n, setN] = useState(0);
  async function play(k) {
    if (busy || locked) return;
    setBusy(true); sfx.tap(); setHands(null);
    for (const w of att ? [MJP[k] + '!'] : ['가위!', '바위!', '보!']) { setSay(w); await sleep(320); if (!alive.current) return; }
    const t = rpsPick(); setHands({ me: k, them: t }); sfx.reveal();
    const r = mukjjippaStep(att, k, t); await sleep(650); if (!alive.current) return;
    if (r.done) { setSay(r.winner === 'me' ? `${MJP[t]}! 같은 손이다, 내가 졌다!` : `${MJP[k]}! 걸렸구나, 히히!`); await sleep(500); onEnd(r.winner === 'me'); return; }
    if (n >= 11) { setSay('끝이 안 나는구나! 이번엔 비긴 걸로 하자.'); await sleep(500); onEnd(false); return; }
    setAtt(r.attacker); setN(n + 1);
    setSay(!r.attacker ? '비겼다! 다시 가위바위보.' : r.attacker === 'me' ? '네가 공격이다! 내가 같은 손을 내게 만들어 봐라.' : '내가 공격이다! 같은 손을 내지 마라!');
    setBusy(false);
  }
  return (
    <div className="fg mjp">
      <p className="fg-step">{!att ? '먼저 가위바위보로 공격을 정해요' : att === 'me' ? '⚔️ 내가 공격: 같은 손이 나오면 이겨요' : '🛡️ 도깨비가 공격: 같은 손을 피해요'}</p>
      <div className="mjp-hands">
        <img className="them" src={HAND[hands?.them || 'rock']} alt="" style={{ opacity: hands ? 1 : 0.4 }} />
        <img className="me" src={HAND[hands?.me || 'rock']} alt="" style={{ opacity: hands ? 1 : 0.4 }} />
      </div>
      <div className="rps-pick" role="group" aria-label="낼 손">
        {RPS.map((k) => <button key={k} type="button" disabled={busy || locked} onClick={() => play(k)}><img src={HAND[k]} alt="" /><b>{att ? MJP[k] : { rock: '바위', scissors: '가위', paper: '보' }[k]}</b></button>)}
      </div>
    </div>
  );
}

// ── 투호 · 비석치기: 방향을 멈추고, 힘을 멈춰 던져요 ──
function AimThrow({ alive, setSay, onEnd, locked, rule, total, need, kind }) {
  const [stage, setStage] = useState('aim'); const [aim, setAim] = useState(0.5); const [shots, setShots] = useState([]); const [fly, setFly] = useState(null);
  const [va, ra] = useGauge(stage === 'aim' && !locked, GAUGE_MS.aim); const [vp, rp] = useGauge(stage === 'power' && !locked, GAUGE_MS.power);
  const hits = shots.filter(Boolean).length; const left = total - shots.length;
  async function tap() {
    if (locked) return;
    if (stage === 'aim') { setAim(ra.current); setStage('power'); sfx.tap(); return; }
    if (stage !== 'power') return;
    const p = rp.current; const ok = throwHits(aim, p, rule); setStage('fly'); sfx.whoosh();
    setFly({ aim, p, ok }); await sleep(850); if (!alive.current) return;
    if (ok) { sfx.match(); buzz('hit'); } else sfx.miss();
    const s2 = [...shots, ok]; setShots(s2); setFly(null);
    const h = s2.filter(Boolean).length;
    if (h >= need) { setSay(kind === 'tuho' ? '쏙쏙 들어가는구나! 투호 명인이로다.' : '쿵! 비석이 넘어갔다!'); setStage('done'); await sleep(500); onEnd(true); return; }
    if (total - s2.length < need - h) { setSay(kind === 'tuho' ? '항아리가 멀었구나.' : '비석은 끄떡없다!'); setStage('done'); await sleep(500); onEnd(false); return; }
    setSay(ok ? (kind === 'tuho' ? '들어갔다! 하나 더.' : '맞혔다!') : `${Math.abs(aim - 0.5) > rule.aim ? '방향이' : p < rule.power[0] ? '힘이 모자라' : '너무 세게'} 빗나갔어. 다시!`);
    setStage('aim');
  }
  const target = kind === 'tuho' ? POT : SLAB;
  return (
    <div className={`fg aim ${kind}`}>
      <p className="fg-step">{kind === 'tuho' ? `화살 ${left}개 남음 · 들어간 ${hits}/${need}` : `돌 ${left}번 남음`}</p>
      <img className={`aim-target${fly?.ok && kind === 'biseok' ? ' down' : ''}`} src={target} alt={kind === 'tuho' ? '투호 항아리' : '비석'} />
      {fly && <img className={`aim-shot ${kind}${fly.ok ? ' ok' : ''}`} src={kind === 'tuho' ? ARROW : PEBBLE} alt="" style={{ '--ax': `${(fly.aim - 0.5) * 220}%`, '--py': `${fly.p}` }} />}
      <div className="fg-ctrl col">
        <Gauge v={stage === 'aim' ? va : aim} zone={[0.5 - rule.aim, 0.5 + rule.aim]} label="방향" />
        <Gauge v={stage === 'power' ? vp : 0} zone={rule.power} label="힘" />
        <button type="button" className="btn btn-hot" disabled={locked || stage === 'fly' || stage === 'done'} onClick={tap}>{stage === 'aim' ? '방향 멈추기' : stage === 'power' ? '던지기!' : '…'}</button>
      </div>
    </div>
  );
}
export const Tuho = (p) => <AimThrow {...p} rule={TUHO} total={TUHO.arrows} need={TUHO.need} kind="tuho" />;
export const Biseok = (p) => <AimThrow {...p} rule={BISEOK} total={BISEOK.tries} need={1} kind="biseok" />;

// ── 팽이치기 ──
export function Paengi({ alive, setSay, onEnd, locked }) {
  const [on, setOn] = useState(false); const [e, setE] = useState(PAENGI.start); const [time, setTime] = useState(0); const [rot, setRot] = useState(0);
  const st = useRef({ e: PAENGI.start, whips: 0, t: 0, last: 0, raf: 0, over: false, rot: 0 });
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  function start() {
    if (on || locked) return;
    sfx.unlock(); st.current = { e: PAENGI.start, whips: 0, t: 0, last: performance.now(), raf: 0, over: false, rot: 0 }; setOn(true);
    const f = (now) => {
      const s = st.current; const dt = Math.min(0.05, (now - s.last) / 1000); s.last = now; s.t += dt;
      const r = paengiTick(s.e, dt, s.whips); s.whips = 0; s.e = r.energy; s.rot += s.e * 14 * dt;
      setE(s.e); setTime(s.t); setRot(s.rot);
      if ((r.fell || r.stopped) && !s.over) { s.over = true; end(false, r.fell ? '너무 세게 쳐서 팽이가 튕겨 나갔다!' : '팽이가 멈췄구나.'); return; }
      if (s.t >= PAENGI.seconds && !s.over) { s.over = true; end(true, '10초 내내 씽씽! 팽이 장인이로구나.'); return; }
      if (!s.over) s.raf = requestAnimationFrame(f);
    };
    st.current.raf = requestAnimationFrame(f);
  }
  async function end(win, text) { cancelAnimationFrame(st.current.raf); setOn(false); setSay(text); if (win) sfx.match(); else sfx.wrong(); await sleep(500); if (alive.current) onEnd(win); }
  const whip = () => { if (!on) return; st.current.whips += 1; sfx.whoosh(); buzz('dice'); };
  const wobble = e < 25 ? (25 - e) / 25 : 0;
  return (
    <div className="fg paengi">
      <p className="fg-step">{Math.max(0, PAENGI.seconds - time).toFixed(1)}초 버티기</p>
      <img className="top-img" src={TOP} alt="팽이" style={{ transform: `rotate(${Math.sin(rot / 40) * wobble * 18}deg)`, filter: `blur(${Math.min(1.4, e / 70)}px)` }} />
      <i className="top-swirl" style={{ opacity: Math.min(1, e / 80), animationDuration: `${Math.max(0.15, 1.2 - e / 90)}s` }} />
      <div className="fg-ctrl col"><Gauge v={Math.max(0, Math.min(1, e / PAENGI.max))} zone={[0.2, 0.92]} label="기운" />
        {on ? <button type="button" className="btn btn-hot" onClick={whip}>채찍질!</button> : <button type="button" className="btn btn-hot" disabled={locked} onClick={start}>팽이 돌리기</button>}</div>
    </div>
  );
}
