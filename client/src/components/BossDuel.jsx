import { useEffect, useRef, useState } from 'react';
import { GHOST_BY_CODE } from '../game/board.js';
import { DEMON, DEMON_CODE } from '../game/hell.js';
import * as D from '../game/duel.js';
import { TOOLS, TOOL_KEYS, MAX_TOOLS_PER_HUNT, POTIONS } from '../game/tools.js';
import { TOOL_IMG } from '../lib/toolImages.js';
import { addCoins, spendTools, useStore } from '../lib/store.js';
import ToolKit from './ToolKit.jsx';
import { ghostImg } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import { celebrate } from '../lib/celebrate.js';
import { tierLabel } from '../game/tiers.js';
import { IconX } from './Icons.jsx';
import { jo } from '../lib/josa.js';
import HELL_BG from '../assets/scenes/hell.webp';
import './BossDuel.css';

const NO_TOOLS = {};
// 결투용 실사 자료 (힉스필드): 5초 반복 영상과 공격 준비·맞음·광폭 동작 그림
const duelMedia = (code) => ({ idle: `ghosts/duel/${code}_idle.mp4`, atk: `ghosts/duel/${code}_atk.webp`, hurt: `ghosts/duel/${code}_hurt.webp`, rage: `ghosts/duel/${code}_rage.webp` });
const BOX_AR = 720 / 964;
const PHASE_NAME = ['', '1단계', '2단계 · 분노', '3단계 · 광폭'];
const GUIDE = [
  ['톡톡 치기', '부적 연타 · 빨리 칠수록 콤보'],
  ['긋기', '베기 · 공격 예고의 반대쪽으로 그으면 피하기'],
  ['길게 눌렀다 떼기', '기합(방울이 있으면 충격파 + 기절)'],
  ['막기 버튼', '공격이 떨어지는 순간 누르면 되받아치기'],
];

/** 화면에 그릴 것만 뽑아요 (렌더링은 이 값만 봐요) */
function snapOf(s) {
  const sp = s.sp;
  return {
    t: s.t, status: s.status, phase: s.phase, hp: s.hp, maxHp: s.maxHp, php: s.php, pmax: s.pmax, combo: s.combo,
    parts: s.parts.map((p) => ({ ...p })), pos: { ...s.pos }, weak: s.weak && { ...s.weak },
    attack: s.attack && { ...s.attack, left: s.attack.at - s.t, total: s.attack.at - s.attack.warn },
    zones: s.zones.map((z) => ({ ...z })), stun: s.t < s.stun, bind: s.t < s.bind, freeze: s.t < s.freeze, freezeLeft: D.remaining(s, s.freeze), burn: s.t < s.burn,
    guardLeft: Math.max(0, s.guardReady - s.t), cool: Object.fromEntries(s.tools.map((k) => [k, D.coolLeft(s, k)])), devilUsed: s.devilUsed,
    gated: D.gated(s), decoys: sp.decoys && { real: sp.decoys.real, pts: sp.decoys.pts.map((p) => ({ ...p })) },
    mirror: s.cfg.special === 'mirror' && sp.open && s.t >= s.freeze, under: s.cfg.special === 'wave' && s.t < sp.under,
    hidden: s.cfg.special === 'fade' && sp.hidden, lit: s.cfg.special === 'fade' && s.t < sp.lit,
    shield: sp.shield && { ...sp.shield, left: sp.shield.until - s.t }, fires: (sp.fires || []).map((f) => ({ ...f })),
    seal: s.seal, grade: s.grade,
  };
}

export default function BossDuel({ encounter, onDone }) {
  const code = encounter.code;
  const g = code === DEMON_CODE ? DEMON : GHOST_BY_CODE[code];
  const cfg = D.DUEL_BOSSES[code];
  const owned = useStore((s) => s.tools || NO_TOOLS);
  const [pick, setPick] = useState([]);
  const [stage, setStage] = useState('intro'); // intro → fight → over
  const [snap, setSnap] = useState(null);
  const [hint, setHint] = useState('');
  const [pops, setPops] = useState([]);
  const [flash, setFlash] = useState('');
  const [result, setResult] = useState(null);
  const S = useRef(null); const arena = useRef(null); const box = useRef(null); const cv = useRef(null);
  const pointers = useRef(new Map()); const trail = useRef([]); const pinch = useRef(null); const sealPath = useRef([]);
  const [charge, setCharge] = useState(null); const [sealDraw, setSealDraw] = useState([]);
  const [shards, setShards] = useState([]);
  const hurtAt = useRef(-9); const [hurt, setHurt] = useState(false);
  const vid = useRef(null);
  // 악마의 부적으로 얼어붙으면 영상도 멈춰요
  const frozenNow = !!snap?.freeze;
  useEffect(() => { const el = vid.current; if (!el) return; if (frozenNow) el.pause(); else el.play?.().catch(() => {}); }, [frozenNow]);
  const M = duelMedia(code);
  // 동작 그림은 미리 불러 둬요 (바꿔 끼울 때 깜빡이지 않게)
  useEffect(() => { [M.atk, M.hurt, M.rage].forEach((src) => { const im = new Image(); im.src = src; }); }, [M.atk, M.hurt, M.rage]);

  // 부위가 부서지면 그 자리의 그림 조각이 튀어 떨어져요
  function burst(part) {
    const b = box.current; if (!b || !part) return;
    const W = b.clientWidth; const H = b.clientHeight; const s0 = S.current;
    const cx = (part.x + s0.pos.x) * W; const cy = (part.y + s0.pos.y) * H; const R = part.r * W;
    const list = Array.from({ length: 12 }, (_, i) => {
      const w = R * (0.35 + Math.random() * 0.45); const a = (i / 12) * Math.PI * 2 + Math.random() * 0.5;
      const sx = cx + Math.cos(a) * R * 0.4 - w / 2; const sy = cy + Math.sin(a) * R * 0.4 - w / 2;
      return { id: Math.random(), x: sx, y: sy, w, bx: -sx, by: -sy, W, H,
        dx: Math.cos(a) * (60 + Math.random() * 90), dy: 160 + Math.random() * 220, rot: (Math.random() - 0.5) * 720,
        clip: ['polygon(50% 0, 100% 60%, 30% 100%)', 'polygon(0 20%, 90% 0, 70% 100%, 10% 80%)', 'polygon(10% 0, 100% 30%, 60% 100%, 0 70%)'][i % 3] };
    });
    setShards((a) => [...a, ...list]);
    setTimeout(() => setShards((a) => a.filter((x) => !list.includes(x))), 1400);
  }

  function start() {
    sfx.unlock();
    try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {}); } catch { /* 흔들기 대신 버튼을 써요 */ }
    const used = pick.length ? spendTools(pick) : [];
    S.current = D.newDuel(code, { tools: used, preset: encounter.preset || 0 });
    setSnap(snapOf(S.current)); setStage('fight'); setHint(cfg.rule);
    buzz('appear'); if (code === DEMON_CODE) sfx.roar(); else sfx.apparition();
    setHint(used.length ? `${cfg.rule} · 도구는 기력 막대 아래 도구 줄에서 눌러 써요.` : `${cfg.rule} · 퇴마 상점에서 산 도구는 기력 막대 아래 도구 줄에서 꺼내 써요.`);
  }

  // 화면 좌표 → 보스 그림 상자 좌표(0~1)
  const toBox = (x, y) => { const r = box.current.getBoundingClientRect(); return { x: (x - r.left) / r.width, y: (y - r.top) / r.height, w: r.width }; };

  function pop(text, x, y, cls = '') {
    const id = Math.random();
    setPops((a) => [...a.slice(-14), { id, text, x, y, cls }]);
    setTimeout(() => setPops((a) => a.filter((p) => p.id !== id)), 900);
  }

  // 엔진이 알려 준 일을 소리·진동·숫자로
  function drain() {
    const s = S.current; if (!s) return;
    const list = s.ev.splice(0);
    for (const e of list) {
      switch (e.k) {
        case 'dmg': {
          if (e.x != null) pop(`${e.n}`, e.x, e.y, e.crit ? 'crit' : ''); sfx.duel.hit(e.crit); if (e.crit) buzz('hit');
          const now = performance.now();
          if (now - hurtAt.current > 650 && (e.crit || e.n >= 12)) { hurtAt.current = now; setHurt(true); setTimeout(() => setHurt(false), 260); }
          break;
        }
        case 'crit': setHint('약점 명중! 3배'); break;
        case 'ouch': sfx.duel.ouch(); buzz('bad'); setFlash('ouch'); setTimeout(() => setFlash(''), 380); pop(`-${e.n}`, 0.5, 1.02, 'me'); break;
        case 'warn': sfx.duel.warn(); break;
        case 'parry': sfx.duel.parry(); buzz('caught'); setFlash('parry'); setTimeout(() => setFlash(''), 420); setHint(e.text); break;
        case 'guard': case 'dodge': case 'dodged': setHint(e.text || '피했어요!'); if (e.k === 'dodge') sfx.whoosh(); break;
        case 'break': sfx.duel.break(); buzz('hit'); setHint(e.text); if (e.part) burst(S.current.parts.find((p) => p.id === e.part)); break;
        case 'heal': sfx.duel.heal(); setHint(e.text || ''); break;
        case 'heal-me': sfx.duel.heal(); setHint(e.text); pop(`+${e.n}`, 0.5, 1.02, 'heal'); break;
        case 'blocked': case 'reflect': sfx.duel.blocked(); setHint(e.text); break;
        case 'phase': setHint(e.n === 2 ? `${jo(g.name, '이/가')} 분노했어요! 공격이 빨라져요.` : `${jo(g.name, '이/가')} 광폭해졌어요! 조심하세요.`); sfx.roar(); buzz('appear'); break;
        case 'devil': sfx.aurora(); setFlash('aurora'); setTimeout(() => setFlash(''), 5200); setHint(e.text); break;
        case 'bell': sfx.seal(3); setHint(e.text); break;
        case 'salt': case 'bind': case 'holy': case 'lantern': case 'info': case 'regrow': setHint(e.text); if (e.k === 'regrow') sfx.duel.blocked(); break;
        case 'stamp': sfx.tap(); break;
        case 'seal': sfx.legend(); setHint('봉인 의식! 빛나는 점을 1번부터 차례로 이어 그리세요.'); break;
        case 'lost': sfx.lose(); break;
        default: break;
      }
    }
  }

  // 매 프레임
  useEffect(() => {
    if (stage !== 'fight') return undefined;
    let raf; let last = performance.now(); let frame = 0;
    const loop = (now) => {
      const s = S.current; if (!s) return;
      D.tick(s, (now - last) / 1000); last = now;
      drain();
      frame += 1; if (frame % 2 === 0) setSnap(snapOf(s));
      drawTrail(now);
      if (s.status === 'won' || s.status === 'lost') { setSnap(snapOf(s)); finish(s); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // 휴대폰 흔들기 (성수·쑥향)
    let lastShake = 0;
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
      const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      if (m > 24 && performance.now() - lastShake > 1200 && S.current) { lastShake = performance.now(); D.act(S.current, { type: 'shake' }); }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('devicemotion', onMotion); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  function finish(s) {
    setStage('over');
    if (s.status === 'won') {
      const coins = D.GRADE_COINS[s.grade] || 0; addCoins(coins);
      setResult({ won: true, grade: s.grade, coins, time: Math.round(s.t), combo: s.maxCombo, taken: s.taken });
      sfx.fanfare('legend'); buzz('caught');
      celebrate({ rarity: 'legend', title: `${s.grade} 등급 퇴치!`, subtitle: `${tierLabel(g)} ${g.name}` });
    } else setResult({ won: false, time: Math.round(s.t), dealt: Math.round(s.dealt), max: s.maxHp });
  }
  const leave = () => { const s = S.current; onDone(s ? D.duelResult(s, encounter) : { hits: 0, used: 0, gaveUp: true }); };

  function drawTrail(now) {
    const c = cv.current; if (!c) return;
    const w = c.clientWidth; const h = c.clientHeight;
    if (c.width !== w * 2) { c.width = w * 2; c.height = h * 2; }
    const ctx = c.getContext('2d'); ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, w, h);
    trail.current = trail.current.filter((p) => now - p.t < 260);
    const pts = trail.current; if (pts.length < 2) return;
    const r = c.getBoundingClientRect();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i += 1) {
      const k = 1 - (now - pts[i].t) / 260;
      ctx.strokeStyle = `rgba(255,${200 + 55 * k | 0},150,${k})`; ctx.lineWidth = 3 + 9 * k;
      ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 16 * k;
      ctx.beginPath(); ctx.moveTo(pts[i - 1].x - r.left, pts[i - 1].y - r.top); ctx.lineTo(pts[i].x - r.left, pts[i].y - r.top); ctx.stroke();
    }
  }

  // ─── 터치 ───
  const down = (e) => {
    const s = S.current; if (!s || stage !== 'fight') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, [{ x: e.clientX, y: e.clientY, t: performance.now() }]);
    if (s.status === 'seal') { sealPath.current = [toBox2(e)]; setSealDraw([toBox2(e)]); return; }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()].map((l) => l[l.length - 1]);
      pinch.current = { d0: Math.hypot(a.x - b.x, a.y - b.y), done: false };
    }
    setCharge({ x: e.clientX, y: e.clientY, t0: performance.now() });
  };
  const toBox2 = (e) => { const r = arena.current.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
  const move = (e) => {
    const list = pointers.current.get(e.pointerId); if (!list) return;
    const p = { x: e.clientX, y: e.clientY, t: performance.now() }; list.push(p);
    const s = S.current;
    if (s?.status === 'seal') { sealPath.current.push(toBox2(e)); setSealDraw([...sealPath.current]); return; }
    if (Math.hypot(p.x - list[0].x, p.y - list[0].y) > 18) { setCharge(null); trail.current.push(p); }
    if (pointers.current.size === 2 && pinch.current && !pinch.current.done) {
      const [a, b] = [...pointers.current.values()].map((l) => l[l.length - 1]);
      if (Math.hypot(a.x - b.x, a.y - b.y) - pinch.current.d0 > 60) { pinch.current.done = true; D.act(s, { type: 'pinch' }); trail.current = []; }
    }
  };
  const up = (e) => {
    const list = pointers.current.get(e.pointerId); pointers.current.delete(e.pointerId); setCharge(null);
    const s = S.current; if (!list || !s) return;
    if (s.status === 'seal') {
      const acc = D.sealAccuracy(s.seal.pattern, sealPath.current, 0.1);
      setSealDraw([]); D.finishSeal(s, acc); drain();
      if (s.status === 'won') { setSnap(snapOf(s)); finish(s); } else setSnap(snapOf(s));
      return;
    }
    if (pinch.current) { if (pointers.current.size === 0) pinch.current = null; return; } // 두 손가락 동작 중이면 하나하나는 무시
    list.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    const gst = D.classifyGesture(list); if (!gst) return;
    if (gst.type === 'tap') { const b = toBox(gst.x, gst.y); D.act(s, { type: 'tap', x: b.x, y: b.y }); }
    else if (gst.type === 'hold') { const b = toBox(gst.x, gst.y); D.act(s, { type: 'hold', ms: gst.ms, x: b.x, y: b.y }); }
    else if (gst.type === 'circle') { const b = toBox(gst.x, gst.y); D.act(s, { type: 'circle', x: b.x, y: b.y, r: gst.r / b.w }); }
    else {
      const a = toBox(gst.x1, gst.y1); const b = toBox(gst.x2, gst.y2);
      D.act(s, { type: 'slash', x1: a.x, y1: a.y, x2: b.x, y2: b.y, speed: gst.speed }); sfx.duel.slash();
    }
    drain();
  };

  const btn = (type) => (e) => { e.stopPropagation(); const s = S.current; if (!s) return; D.act(s, { type }); drain(); };
  // 왼쪽 아래 도구 칸: 결투 중에 가방에서 꺼내 쓰기 (꺼내면 하나 줄고, 누르는 도구는 꺼내는 순간 바로 한 번 써요)
  const takeTool = (k) => {
    const s0 = S.current; if (!s0 || !D.canEquip(s0, k)) return;
    const got = spendTools([k]); if (!got.length) return;
    D.equip(s0, k); sfx.seal(1); buzz('near');
    if (D.BUTTON_TOOLS.has(k)) D.fireTool(s0, k);
    if (k === 'devil') sfx.aurora?.();
    drain();
  };
  // 신비의 물약: 기력이 가득하면 아껴 두고, 아니면 하나 마셔요
  const drinkPotion = (k) => {
    const s0 = S.current; if (!s0 || s0.status !== 'fight') return;
    if (s0.php >= s0.pmax) { D.drink(s0, POTIONS[k].heal); drain(); return; }
    const got = spendTools([k]); if (!got.length) return;
    D.drink(s0, POTIONS[k].heal); sfx.good(); buzz('near'); drain();
  };
  const fireKitTool = (k) => { const s0 = S.current; if (!s0) return; D.fireTool(s0, k); drain(); };

  // ─── 그리기 ───
  if (stage === 'intro') {
    return (
      <div className="duel" role="dialog" aria-modal="true" aria-label={`${g.name} 결투`} style={{ '--bg': `url(${code === DEMON_CODE ? HELL_BG : ghostImg(code)})` }}>
        <div className="duel-intro">
          <img className="di-pic" src={ghostImg(code)} alt="" />
          <p className="kicker bad">보스 결투 · {tierLabel(g)} · {D.STYLE_NAME[cfg.special]}</p>
          <h2>{g.name}</h2>
          <p className="di-rule">⚔️ {cfg.rule}</p>
          <ul className="di-guide">{GUIDE.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul>
          {TOOL_KEYS.some((k) => owned[k] > 0) ? (
            <div className="ar-tools" role="group" aria-label={`들고 갈 도구 (${MAX_TOOLS_PER_HUNT}개까지)`}>
              <p>들고 갈 도구 <small>{MAX_TOOLS_PER_HUNT}개까지 · 하나씩 없어지고, 결투 내내 쓸 수 있어요. 결투 중에도 기력 막대 아래 도구 줄에서 꺼낼 수 있어요</small></p>
              <div className="ar-tool-row">
                {TOOL_KEYS.filter((k) => owned[k] > 0).map((k) => {
                  const on = pick.includes(k);
                  return (
                    <button key={k} type="button" className={`ar-tool${on ? ' on' : ''}${TOOLS[k].best ? ' best' : ''}`} aria-pressed={on} title={D.DUEL_TOOLS[k].does}
                      onClick={() => setPick((p) => (on ? p.filter((x) => x !== k) : p.length < MAX_TOOLS_PER_HUNT ? [...p, k] : p))}>
                      <img src={TOOL_IMG[k]} alt="" /><b>{TOOLS[k].name}</b><small>×{owned[k]}</small>
                    </button>
                  );
                })}
              </div>
              {pick.length > 0 && <ul className="di-picked">{pick.map((k) => <li key={k}><b>{D.DUEL_TOOLS[k].gesture}</b> {D.DUEL_TOOLS[k].does}</li>)}</ul>}
            </div>
          ) : <p className="ar-tool-tip">퇴마 상점의 도구를 들고 오면 방울 충격파·소금 결계·금줄 묶기 같은 기술을 쓸 수 있어요.</p>}
          <div className="di-btns">
            <button type="button" className="btn btn-hot btn-big" onClick={start}>결투 시작</button>
            <button type="button" className="btn btn-ghost" onClick={() => onDone({ hits: 0, used: 0, gaveUp: true })}>물러나기</button>
          </div>
        </div>
      </div>
    );
  }

  const v = snap; if (!v) return null;
  const s = S.current;
  const a = v.attack;
  const imgStyle = { transform: `translate(${v.pos.x * 100}%, ${v.pos.y * 100}%)` };
  // 동작 그림: 공격 직전 → 공격 준비, 크게 맞은 순간 → 맞음, 3단계 → 광폭 (그 밖에는 움직이는 영상)
  const lunge = !!(a && (a.kind === 'side' || a.kind === 'full') && !a.dodged && !v.stun && !v.bind && !v.freeze);
  const pose = lunge || a?.kind === 'dive' ? 'atk' : hurt ? 'hurt' : v.phase === 3 ? 'rage' : null;
  return (
    <div className={`duel fighting ph${v.phase}${flash ? ` fx-${flash}` : ''}${v.freeze ? ' frozen' : ''}`} role="dialog" aria-modal="true" aria-label={`${g.name} 결투`}
      style={{ '--bg': `url(${code === DEMON_CODE ? HELL_BG : ghostImg(code)})` }}>
      <div className="duel-top">
        <button type="button" className="x" aria-label="결투 그만두기" onClick={() => onDone({ hits: 0, used: encounter.throws, gaveUp: true })}><IconX size={20} /></button>
        <div className="dt-name"><b>{g.name}</b><small>{PHASE_NAME[v.phase]}{v.gated ? ` · 부위 ${v.parts.filter((p) => !p.broken).length}/${v.parts.length}` : ''}</small></div>
        <div className="hpbar boss" role="meter" aria-label="보스 체력" aria-valuenow={Math.round(v.hp)} aria-valuemax={v.maxHp}>
          <i style={{ width: `${(v.hp / v.maxHp) * 100}%` }} /><span>{Math.ceil(v.hp)} / {v.maxHp}</span>
          <em style={{ left: '60%' }} /><em style={{ left: '30%' }} />
        </div>
      </div>
      {hint && <p className="duel-hint" role="status">{hint}</p>}

      <div className="duel-arena" ref={arena} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="duel-box" ref={box} style={{ '--ar': BOX_AR }}>
          {v.decoys ? v.decoys.pts.map((p, i) => p.alive && (
            <div key={i} className={`decoy${i === v.decoys.real ? ' real' : ''}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} aria-hidden="true">
              {i === v.decoys.real && <i className="decoy-shadow" />}
              <img src={ghostImg(code)} alt="" draggable="false" />
            </div>
          )) : (
            <div className={`boss-stage${v.hidden && !v.lit ? ' hidden' : ''}${v.under ? ' under' : ''}${v.stun ? ' stun' : ''}${v.burn ? ' burn' : ''}${lunge ? ' lunge' : ''}${hurt ? ' hurt' : ''}`}
              style={{ ...imgStyle, '--k': lunge ? Math.max(0, a.left / a.total) : 1 }} role="img" aria-label={g.name}>
              <video ref={vid} className="boss-img boss-vid" src={M.idle} poster={ghostImg(code)} autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
              {['atk', 'hurt', 'rage'].map((k) => <img key={k} className={`boss-img boss-pose${pose === k ? ' on' : ''}`} src={M[k]} alt="" draggable="false" />)}
            </div>
          )}
          {shards.map((d) => (
            <i key={d.id} className="shard" aria-hidden="true" style={{ left: d.x, top: d.y, width: d.w, height: d.w, clipPath: d.clip, backgroundImage: `url(${ghostImg(code)})`, backgroundSize: `${d.W}px ${d.H}px`, backgroundPosition: `${d.bx}px ${d.by}px`, '--dx': `${d.dx}px`, '--dy': `${d.dy}px`, '--rot': `${d.rot}deg` }} />
          ))}
          {v.mirror && <div className="mirror-glow" aria-hidden="true"><span>업경</span></div>}
          {v.bind && <div className="rope" aria-hidden="true" />}
          {v.stun && <div className="stars" aria-hidden="true">✦ 기절 ✦</div>}
          {v.lit && <div className="lantern" aria-hidden="true" />}
          {v.parts.map((p) => (
            <div key={p.id} className={`part${p.broken ? ' broken' : ''}`} style={{ left: `${(p.x + v.pos.x) * 100}%`, top: `${(p.y + v.pos.y) * 100}%`, width: `${p.r * 200}%`, '--hp': p.hp / p.max }} aria-hidden="true">
              {!p.broken && <i />}
            </div>
          ))}
          {v.weak && <div className="weak" style={{ left: `${(v.weak.x + v.pos.x) * 100}%`, top: `${(v.weak.y + v.pos.y) * 100}%` }} aria-hidden="true" />}
          {v.zones.map((z, i) => <div key={i} className="salt-zone" style={{ left: `${z.x * 100}%`, top: `${z.y * 100}%`, width: `${z.r * 200}%` }} aria-hidden="true" />)}
          {v.fires.map((f, i) => <div key={i} className="fire-zone" style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.r * 200}%` }} aria-hidden="true" />)}
          {a?.kind === 'dive' && <div className="dive" style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, '--k': Math.max(0, a.left / a.total) }} aria-hidden="true" />}
          {pops.map((p) => <span key={p.id} className={`pop ${p.cls}`} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>{p.text}</span>)}
        </div>
        {a?.kind === 'side' && !a.dodged && <div className={`tele side ${a.side}`} style={{ '--k': Math.max(0, a.left / a.total) }} aria-hidden="true"><b>{a.side === 'L' ? '오른쪽으로 그어 피하기 →' : '← 왼쪽으로 그어 피하기'}</b></div>}
        {a?.kind === 'full' && <div className="tele full" style={{ '--k': Math.max(0, a.left / a.total) }} aria-hidden="true"><b>막기!</b></div>}
        {v.shield && <div className="judge-seal" aria-hidden="true"><b>{v.shield.got} / {v.shield.need}</b><small>{v.shield.left.toFixed(1)}초 · 톡톡!</small></div>}
        {v.combo >= 5 && <div className="combo" aria-hidden="true">{v.combo} 콤보</div>}
        {charge && <div className="charge" style={{ left: charge.x - (arena.current?.getBoundingClientRect().left || 0), top: charge.y - (arena.current?.getBoundingClientRect().top || 0) }} aria-hidden="true" />}
        <canvas ref={cv} className="trail" aria-hidden="true" />
        {v.status === 'seal' && (
          <svg className="seal-pad" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="봉인 문양 따라 그리기">
            <polyline points={v.seal.pattern.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')} className="sp-guide" />
            {sealDraw.length > 1 && <polyline points={sealDraw.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')} className="sp-ink" />}
            {v.seal.pattern.map(([x, y], i) => <g key={i}><circle cx={x * 100} cy={y * 100} r="4.2" className="sp-dot" /><text x={x * 100} y={y * 100 + 1.6}>{i + 1}</text></g>)}
          </svg>
        )}
      </div>

      <div className="duel-bottom">
        <div className="hpbar me" role="meter" aria-label="내 기력" aria-valuenow={v.php} aria-valuemax={v.pmax}><i style={{ width: `${(v.php / v.pmax) * 100}%` }} /><span>기력 {Math.ceil(v.php)}</span></div>
        <ToolKit row potions full={v.php >= v.pmax} onDrink={drinkPotion} owned={owned} active={s.tools} cool={v.cool} max={D.MAX_DUEL_TOOLS} tapUse={D.BUTTON_TOOLS} spent={v.devilUsed ? new Set(['devil']) : null}
          note={{ beans: '톡톡 1.6배', cross: '막기 강화', peach: '공격 1.2배', mirror: '피해 반사', sinkal: '베기 1.6배', devil: v.devilUsed ? '다 썼어요' : '켜짐' }}
          onTake={takeTool} onUse={fireKitTool} />
        <button type="button" className={`guard${v.guardLeft > 0 ? ' cooling' : ''}${s.tools.includes('cross') ? ' cross' : ''}`} onPointerDown={btn('guard')} disabled={v.guardLeft > 0} aria-label="막기">
          {s.tools.includes('cross') ? '✚' : '🛡'}<small>막기</small>
        </button>
      </div>

      {stage === 'over' && result && (
        <div className="duel-over">
          {result.won ? (
            <>
              <p className="kicker good">봉인 성공</p>
              <h2 className={`grade g${result.grade}`}>{result.grade}</h2>
              <p>{g.name} 퇴치! {result.time}초 · 최고 {result.combo} 콤보 · 받은 피해 {result.taken}</p>
              <p className="dm-prize">등급 보상 엽전 +{result.coins}</p>
            </>
          ) : (
            <>
              <p className="kicker bad">기력이 다했어요</p>
              <h2>{g.name}에게 졌어요</h2>
              <p>보스 체력을 {Math.round((result.dealt / result.max) * 100)}%까지 깎았어요. 막기 타이밍과 도구를 바꿔 다시 도전해 보세요.</p>
            </>
          )}
          <button type="button" className="btn btn-hot btn-big" onClick={leave}>{result.won ? '계속' : '돌아가기'}</button>
        </div>
      )}
    </div>
  );
}
