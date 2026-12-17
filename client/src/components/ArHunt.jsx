import { useCallback, useEffect, useRef, useState } from 'react';
import { GHOST_BY_CODE } from '../game/board.js';
import { ghostImg } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import { celebrate } from '../lib/celebrate.js';
import { IconX, SealCircle, Talisman, TalismanMini } from './Icons.jsx';
import { jo } from '../lib/josa.js';
import { TIERS, tierOf, tierLabel } from '../game/tiers.js';
import { TOOLS, TOOL_KEYS, MAX_TOOLS_PER_HUNT, boostEncounter } from '../game/tools.js';
import { TOOL_IMG } from '../lib/toolImages.js';
import { spendTools, useStore } from '../lib/store.js';
import ToolKit from './ToolKit.jsx';
import { DEMON, DEMON_CODE } from '../game/hell.js';
import { isDuelBoss } from '../game/duel.js';
import BossDuel from './BossDuel.jsx';

const NO_TOOLS = {}; // 늘 같은 빈 객체 (useStore 가 매번 새 값으로 착각하지 않게)

const FOV = 62;              // 가로 시야각(도)
const COLOR = { common: '#00e7ff', rare: '#ff2e88', legend: '#ffcc00' };
const wrap = (a) => ((a + 540) % 360) - 180;

/**
 * AR 포획. 카메라 위에 귀신을 띄우고, 화면 아래 부적을 귀신 쪽으로 밀어 던져 맞혀요.
 * 맞힐 때마다 결계가 한 겹씩 쳐지고, 필요한 만큼 맞히면 결계가 닫히며 포획.
 */
export default function ArHunt({ encounter, onDone }) {
  // 최종 보스 10마리와 대마왕은 부적 던지기 대신 손가락으로 싸우는 보스 결투
  if (isDuelBoss(encounter.code)) return <BossDuel encounter={encounter} onDone={onDone} />;
  return <ArCapture encounter={encounter} onDone={onDone} />;
}

function ArCapture({ encounter: base, onDone }) {
  const g = base.code === DEMON_CODE ? DEMON : GHOST_BY_CODE[base.code];
  // 퇴마 도구: 시작 전에 골라 쓰면 결계·부적·흔들림이 달라져요
  const owned = useStore((s) => s.tools || NO_TOOLS);
  const [pick, setPick] = useState([]);
  const [encounter, setEncounter] = useState(base);
  const tfx = encounter.fx || { sway: 1, speed: 1, radius: 1 };
  const need = encounter.hits - (encounter.preset || 0);
  // 단계가 높을수록 귀신이 크고 빠르게 흔들리고, 부적이 맞는 범위가 좁아요
  const T0 = TIERS[encounter.boss ? 10 : encounter.tier || tierOf(g)];
  const T = { ...T0, sway: T0.sway * tfx.sway, speed: T0.speed * tfx.speed, radius: T0.radius * tfx.radius };
  // 매 프레임 함수가 늘 지금 값을 보도록 (도구를 쓰면 값이 바뀌어요)
  const B = useRef({}); B.current = { need, T, throws: encounter.throws, preset: encounter.preset || 0, free: encounter.free || 0, freeze: !!tfx.freeze };
  const [phase, setPhase] = useState('intro');       // intro → search → fight → won | lost
  const [cam, setCam] = useState(null);              // true | false | null
  const [hits, setHits] = useState(0);
  const [used, setUsed] = useState(0);
  const [hint, setHint] = useState('');
  const [fx, setFx] = useState([]);                  // 불타는 부적 효과
  const [flash, setFlash] = useState(false);
  const [aurora, setAurora] = useState(false); // 악마의 부적을 쓰는 순간의 오로라
  const [hitAnim, setHitAnim] = useState(false);
  const [dragging, setDragging] = useState(false);

  const root = useRef(null); const video = useRef(null); const spirit = useRef(null); const seal = useRef(null);
  const arrow = useRef(null); const flyEl = useRef(null); const talEl = useRef(null);
  const S = useRef({ vy: 0, vp: 0, gy: 28, gp: 4, sensor: false, base: null, t0: performance.now(), fly: null, x: -999, y: -999, seen: false, drag: null, throwStart: null });
  const live = useRef({ hits: 0, used: 0, phase: 'intro' });
  live.current.phase = phase;

  // 카메라
  const startCam = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.current.srcObject = stream; await video.current.play().catch(() => {});
      setCam(true);
    } catch { setCam(false); }
  }, []);
  useEffect(() => () => { video.current?.srcObject?.getTracks?.().forEach((t) => t.stop()); }, []);

  // 기울기 센서 (아이폰은 권한 요청 필요)
  useEffect(() => {
    const on = (e) => {
      if (e.alpha == null || e.beta == null) return;
      const s = S.current; s.sensor = true;
      const yaw = -e.alpha; const pitch = e.beta - 90;
      if (s.base == null) { s.base = yaw; s.gy = yaw + (Math.random() < .5 ? -1 : 1) * (24 + Math.random() * 12); }
      s.vy = s.vy + wrap(yaw - s.vy) * 0.25; s.vp = s.vp + (pitch - s.vp) * 0.25;
    };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, []);

  const begin = async () => {
    sfx.unlock();
    try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch { /* 거부해도 손가락으로 둘러볼 수 있어요 */ }
    startCam();
    buzz('near');
    const used = pick.length ? spendTools(pick) : [];
    if (used.length) {
      const e2 = boostEncounter(base, used); setEncounter(e2);
      if (e2.fx.reveal) { S.current.gy = S.current.vy; S.current.gp = S.current.vp + 4; } // 명두: 귀신이 바로 눈앞에
      if (used.includes('devil')) { setAurora(true); sfx.aurora(); buzz('caught'); setTimeout(() => setAurora(false), 5400); } else sfx.seal(1);
    }
    setPhase('search');
    setHint(used.includes('devil') ? '악마의 부적이 깨어났어요! 오로라 속에서 귀신이 꼼짝 못 하게 얼어붙었어요.' : used.length ? `${jo(used.map((k) => TOOLS[k].name).join('·'), '을/를')} 썼어요! 천천히 둘러보세요.` : '휴대폰을 들고 천천히 둘러보세요. 화면 가장자리 화살표가 귀신 쪽이에요.');
  };

  // 왼쪽 아래 도구 칸: 귀신을 찾는 중이나 싸우는 중에도 상점에서 산 도구를 꺼내 써요
  const takeTool = (k) => {
    const have = encounter.tools || [];
    if (have.includes(k) || have.length >= MAX_TOOLS_PER_HUNT) return;
    const got = spendTools([k]); if (!got.length) return;
    const e2 = boostEncounter(base, [...have, k]); setEncounter(e2);
    if (TOOLS[k].fx.reveal) { S.current.gy = S.current.vy; S.current.gp = S.current.vp + 4; }
    if (k === 'devil') { setAurora(true); sfx.aurora(); buzz('caught'); setTimeout(() => setAurora(false), 5400); } else { sfx.seal(1); buzz('near'); }
    setHint(k === 'devil' ? '악마의 부적이 깨어났어요! 귀신이 그 자리에 얼어붙었어요.' : `${jo(TOOLS[k].name, '을/를')} 썼어요! ${TOOLS[k].desc.split('.').slice(1, 2).join('').trim() || TOOLS[k].desc.split('.')[0]}`);
  };

  // 매 프레임: 귀신·결계 위치, 날아가는 부적
  useEffect(() => {
    let raf;
    const tick = (now) => {
      const s = S.current; const el = root.current; if (!el) return;
      const W = el.clientWidth; const H = el.clientHeight; const t = (now - s.t0) / 1000;
      const TT = B.current.T; const k = TT.speed; const wobY = (Math.sin(t * .7 * k) * 5 + Math.sin(t * 1.9 * k) * 2) * TT.sway; const wobP = Math.sin(t * 1.1 * k) * 3 * TT.sway;
      const dx = wrap(s.gy + wobY - s.vy); const dp = s.gp + wobP - s.vp;
      const fovV = FOV * H / W;
      const x = W / 2 + (dx / FOV) * W; const y = H * .42 - (dp / fovV) * H;
      s.x = x; s.y = y;
      const scale = Math.min(1.25, Math.max(.7, W / 420));
      const tr = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      if (spirit.current) spirit.current.style.transform = tr;
      if (seal.current) seal.current.style.transform = tr;
      const inView = Math.abs(dx) < FOV / 2 - 4 && y > 40 && y < H - 120;
      if (arrow.current) {
        const show = !inView && live.current.phase !== 'won' && live.current.phase !== 'intro';
        arrow.current.style.display = show ? 'grid' : 'none';
        if (show) {
          const ax = Math.max(40, Math.min(W - 40, x)); const ay = Math.max(110, Math.min(H - 200, y));
          const ang = Math.atan2(y - ay, x - ax) * 180 / Math.PI;
          arrow.current.style.transform = `translate(${ax}px, ${ay}px) rotate(${ang}deg)`;
        }
      }
      if (inView && !s.seen && live.current.phase === 'search') {
        s.seen = true; setPhase('fight'); buzz('appear'); sfx.apparition();
        setHint(B.current.freeze ? <><b>{g.name}</b>{jo(g.name, '이/가').slice(g.name.length)} 악마의 부적에 얼어붙어 꼼짝 못 해요! 부적을 휙 밀어 던지세요.</> : <><b>{g.name}</b> 발견! 아래 부적을 귀신 쪽으로 휙 밀어 던지세요.</>);
      }
      // 날아가는 부적
      const f = s.fly;
      if (f && flyEl.current) {
        const k = Math.min(1, (now - f.start) / f.dur); const e = 1 - (1 - k) * (1 - k);
        const bx = (1 - e) * (1 - e) * f.sx + 2 * (1 - e) * e * f.cx + e * e * f.tx;
        const by = (1 - e) * (1 - e) * f.sy + 2 * (1 - e) * e * f.cy + e * e * f.ty;
        flyEl.current.style.transform = `translate3d(${bx}px, ${by}px, 0) rotate(${f.spin * e}deg) scale(${1 - .62 * e})`;
        flyEl.current.style.display = 'block';
        if (k >= 1) { s.fly = null; flyEl.current.style.display = 'none'; land(f.tx, f.ty, scale); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (result, delay) => setTimeout(() => onDone(result), delay);

  function land(tx, ty, scale) {
    const s = S.current; const L = live.current;
    const R = 120 * scale * B.current.T.radius; const { need, preset, throws, free } = B.current;
    const d = Math.hypot(tx - s.x, ty - (s.y - 20 * scale));
    const used2 = L.used + 1; L.used = used2; setUsed(used2);
    if (d < R && L.phase === 'fight') {
      const h = L.hits + 1; L.hits = h; setHits(h);
      sfx.seal(h); buzz('hit'); setHitAnim(true); setTimeout(() => setHitAnim(false), 450);
      if (!B.current.freeze) s.gy += (Math.random() < .5 ? -1 : 1) * 5; // 얼어붙은 귀신은 피하지 못해요
      if (h >= need) {
        L.phase = 'won'; setPhase('won'); setHint('결계가 닫힙니다…');
        setTimeout(() => { setFlash(true); sfx.fanfare(g.rarity); buzz('caught'); celebrate({ rarity: g.rarity, title: '포획!', subtitle: `${tierLabel(g)} ${g.name}` }); }, 1100);
        finish({ hits: h + preset, used: Math.max(0, used2 - free) }, 3600);
      } else setHint(`명중! 결계 ${h + preset}겹. 한 번 더!`);
    } else {
      setFx((a) => [...a, { id: Math.random(), x: tx, y: ty }]); setTimeout(() => setFx((a) => a.slice(1)), 700);
      sfx.miss(); buzz('miss');
      if (!B.current.freeze) s.gy += (Math.random() < .5 ? -1 : 1) * (8 + Math.random() * 8);
      if (used2 >= throws && L.hits < need) {
        L.phase = 'lost'; setPhase('lost'); setHint(`${jo(g.name, '이/가')} 어둠 속으로 사라졌어요.`); sfx.lose();
        finish({ hits: L.hits + preset, used: Math.max(0, used2 - free) }, 2200);
      } else setHint(B.current.freeze ? '빗나갔어요! 귀신은 얼어붙어 그대로예요. 다시 던지세요.' : '빗나갔어요! 귀신이 자리를 옮겼어요.');
    }
  }

  // 부적 끌어 던지기
  const tDown = (e) => {
    if (phase !== 'fight' || S.current.fly) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    S.current.throwStart = { x: e.clientX, y: e.clientY, t: performance.now(), pts: [{ x: e.clientX, y: e.clientY, t: performance.now() }] };
    e.stopPropagation(); setDragging(true); sfx.unlock();
  };
  const tMove = (e) => {
    const st = S.current.throwStart; if (!st) return;
    e.stopPropagation();
    st.pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (st.pts.length > 6) st.pts.shift();
    if (talEl.current) talEl.current.style.transform = `translate(${(e.clientX - st.x) * .5}px, ${Math.min(0, e.clientY - st.y) * .5}px) rotate(${(e.clientX - st.x) * .1}deg)`;
  };
  const tUp = (e) => {
    e.stopPropagation();
    const st = S.current.throwStart; S.current.throwStart = null; setDragging(false);
    if (talEl.current) talEl.current.style.transform = '';
    if (!st) return;
    const dx = e.clientX - st.x; const dy = e.clientY - st.y;
    if (dy > -30 || live.current.used >= B.current.throws) { if (dy > -30) setHint('위쪽으로 휙 밀어 던져야 해요.'); return; }
    const first = st.pts[0]; const dt = Math.max(16, performance.now() - first.t);
    const vx = (e.clientX - first.x) / dt; const vy = (e.clientY - first.y) / dt; const sp = Math.hypot(vx, vy);
    const el = root.current; const W = el.clientWidth; const H = el.clientHeight;
    const r = talEl.current.getBoundingClientRect(); const rr = el.getBoundingClientRect();
    const sx = r.left + r.width / 2 - rr.left; const sy = r.top + r.height / 2 - rr.top;
    const ux = (sp > .05 ? vx : dx) ; const uy = (sp > .05 ? vy : dy); const n = Math.hypot(ux, uy) || 1;
    const L = Math.max(180, Math.min(H * .95, (sp > .05 ? sp * 560 : Math.hypot(dx, dy) * 2.6)));
    let tx = sx + ux / n * L; let ty = sy + uy / n * L;
    tx = Math.max(10, Math.min(W - 10, tx)); ty = Math.max(60, ty);
    S.current.fly = { start: performance.now(), dur: 430, sx, sy, tx, ty, cx: (sx + tx) / 2, cy: Math.min(sy, ty) - 70, spin: (dx > 0 ? 1 : -1) * 540 };
    sfx.whoosh();
  };

  // 손가락으로 둘러보기 (센서 없을 때)
  const bgDown = (e) => { if (S.current.sensor) return; S.current.drag = { x: e.clientX, y: e.clientY, vy: S.current.vy, vp: S.current.vp }; };
  const bgMove = (e) => { const d = S.current.drag; if (!d) return; const W = root.current.clientWidth; S.current.vy = d.vy - (e.clientX - d.x) / W * FOV; S.current.vp = Math.max(-30, Math.min(30, d.vp + (e.clientY - d.y) / W * FOV)); };
  const bgUp = () => { S.current.drag = null; };

  const left = encounter.throws - used;
  const color = COLOR[g.rarity];
  return (
    <div className="ar" ref={root} onPointerDown={bgDown} onPointerMove={bgMove} onPointerUp={bgUp} onPointerCancel={bgUp} role="dialog" aria-modal="true" aria-label={`${g.name} 포획`}>
      <video ref={video} className="cam" playsInline muted style={{ display: cam ? 'block' : 'none' }} />
      {!cam && <div className="fake-cam" aria-hidden="true" />}
      <div className="scan" aria-hidden="true" />
      <div ref={spirit} className={`spirit r-${g.rarity}${cam ? '' : ' cam-off'}${hitAnim ? ' hit' : ''}${phase === 'won' ? ' bound' : ''}${phase === 'lost' ? ' fled' : ''}${tfx.freeze ? ' frozen' : ''}`} style={{ visibility: phase === 'intro' ? 'hidden' : 'visible' }}>
        <div className="aura" /><img src={ghostImg(g.code)} alt={g.name} draggable="false" />
        {tfx.freeze && <><i className="frost" aria-hidden="true" /><img className="frozen-seal" src={TOOL_IMG.devil} alt="" aria-hidden="true" /></>}
      </div>
      {aurora && (
        <div className="aurora-burst" aria-hidden="true">
          <i className="ab1" /><i className="ab2" /><i className="ab3" /><i className="ab4" />
          <img src={TOOL_IMG.devil} alt="" className="ab-tal" />
          <b className="ab-text">악마의 부적</b>
          {Array.from({ length: 24 }, (_, i) => <s key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i % 8) * 0.18}s`, '--h': `${(i * 47) % 360}deg` }} />)}
        </div>
      )}
      {hits + (encounter.preset || 0) > 0 && (
        <div ref={seal} className={`seal${phase === 'won' ? ' closing' : ''}`}><SealCircle level={hits + (encounter.preset || 0)} color={color} /></div>
      )}
      <div ref={arrow} className="arrow-hint" aria-hidden="true" style={{ display: 'none' }}><svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 12 H19 M13 6 L19 12 L13 18" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" /></svg></div>
      {fx.map((b) => <span key={b.id} className="burn" style={{ left: b.x, top: b.y }} />)}
      <div ref={flyEl} className="flying" style={{ display: 'none' }}><Talisman glow /></div>
      {flash && <div className="flash" />}

      <div className="ar-top">
        <button type="button" className="x" aria-label="포획 그만두기" onClick={() => onDone({ hits: live.current.hits + (encounter.preset || 0), used: Math.max(0, live.current.used - (encounter.free || 0)), gaveUp: true })}><IconX size={20} /></button>
        <div className="who"><b>{g.name}</b><small>{encounter.boss ? '👑 최종 보스 · ' : encounter.demon ? '🔥 지옥의 주인 · ' : ''}{tierLabel(g)} · 결계 {need + (encounter.preset || 0)}겹 필요</small></div>
        <div className="pips" aria-label={`결계 ${hits + (encounter.preset || 0)}겹 / ${encounter.hits}겹`}>{Array.from({ length: encounter.hits }, (_, i) => <i key={i} className={i < hits + (encounter.preset || 0) ? 'on' : ''} />)}</div>
      </div>

      {phase === 'intro' ? (
        <div className="modal-back" style={{ position: 'absolute' }}>
          <div className="modal" style={{ width: 'min(420px, 100%)' }}>
            <div className="modal-body" style={{ textAlign: 'center', justifyItems: 'center' }}>
              <p className="kicker bad">원귀의 기척</p>
              <h2>{g.name}</h2>
              <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>카메라와 움직임 센서를 켜고 주변을 둘러보세요. 귀신이 시야에 들어오면 휴대폰이 떨려요. 부적 {encounter.throws}장, 결계 {encounter.hits}겹이 필요해요.{encounter.dokkaebi ? ' 도깨비 친구가 결계 한 겹을 먼저 쳐 뒀어요.' : ''}{encounter.gold ? ' 금부적이 결계 한 겹을 먼저 쳐 뒀어요.' : ''}{encounter.mudang ? ' 무녀 덕분에 부적이 2장 더 있어요.' : ''}{encounter.thunder ? ' 번개부적 덕분에 부적이 1장 더 있어요.' : ''}</p>
              {TOOL_KEYS.some((k) => owned[k] > 0) ? (
                <div className="ar-tools" role="group" aria-label={`퇴마 도구 고르기 (${MAX_TOOLS_PER_HUNT}개까지)`}>
                  <p>퇴마 도구 쓰기 <small>{MAX_TOOLS_PER_HUNT}개까지 · 쓰면 하나씩 없어져요. 찾는 중에도 부적 위 도구 줄에서 꺼낼 수 있어요</small></p>
                  <div className="ar-tool-row">
                    {TOOL_KEYS.filter((k) => owned[k] > 0).map((k) => {
                      const on = pick.includes(k);
                      return (
                        <button key={k} type="button" className={`ar-tool${on ? ' on' : ''}${TOOLS[k].best ? ' best' : ''}`} aria-pressed={on} title={TOOLS[k].desc}
                          onClick={() => setPick((p) => (on ? p.filter((x) => x !== k) : p.length < MAX_TOOLS_PER_HUNT ? [...p, k] : p))}>
                          <img src={TOOL_IMG[k]} alt="" /><b>{TOOLS[k].name}</b><small>×{owned[k]}</small>
                        </button>
                      );
                    })}
                  </div>
                  {pick.length > 0 && <p className="ar-tool-fx">{pick.map((k) => TOOLS[k].desc.split('.')[0]).join(' · ')}</p>}
                </div>
              ) : <p className="ar-tool-tip">놀이 마당에서 엽전을 벌어 <a href="#/shop">퇴마 상점</a>에서 방울·소금·금줄 같은 도구를 사면 더 쉽게 잡을 수 있어요.</p>}
              <button type="button" className="btn btn-hot btn-big" onClick={begin}>카메라 켜고 찾기</button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {hint && <p className="ar-hint" role="status">{hint}</p>}
          {cam === false && <p className="ar-hint" style={{ bottom: 'auto', top: 76, fontSize: '.85rem' }}>카메라를 쓸 수 없어 연습 화면으로 진행해요. 화면을 끌어 둘러보세요.</p>}
          {phase === 'fight' && !dragging && <div className="swipe-guide" aria-hidden="true" />}
          <button type="button" ref={talEl} className={`talisman${phase === 'fight' && !dragging ? ' ready' : ''}${dragging ? ' dragging' : ''}`}
            aria-label="부적 던지기: 위로 밀어 올리세요" disabled={phase !== 'fight' || left <= 0}
            onPointerDown={tDown} onPointerMove={tMove} onPointerUp={tUp} onPointerCancel={tUp}
            style={{ visibility: left > 0 && phase !== 'won' ? 'visible' : 'hidden' }}>
            <Talisman />
          </button>
          <div className="ar-side"><span className="chip f"><TalismanMini />부적 <b>{Math.max(0, left)}</b></span></div>
          {(phase === 'search' || phase === 'fight') && <ToolKit row owned={owned} active={encounter.tools || []} max={MAX_TOOLS_PER_HUNT} onTake={takeTool} />}
        </>
      )}
    </div>
  );
}
