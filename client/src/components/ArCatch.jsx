import { useCallback, useEffect, useRef, useState } from 'react';
import { usePlayer } from '../context/PlayerContext.jsx';
import { sfx } from '../utils/sound.js';
import { Stars } from './Card.jsx';
import { ghostFace } from '../utils/ghostFace.js';
import { celebrate, vibrateFanfare } from '../utils/celebrate.js';

/*
 * AR 부적 카메라
 * - 휴대폰 뒤쪽 카메라 화면 위에 귀신이 떠다닙니다.
 * - 휴대폰을 돌리면(자이로 센서) 귀신이 그 자리에 있는 것처럼 화면 안에서 움직여요.
 *   센서가 없으면 화면을 손가락으로 끌어서 둘러볼 수 있어요.
 * - 가운데 조준원 안에 귀신이 들어왔을 때 '찰칵!'을 누르면 맞아요.
 * - 등급만큼 맞히면 퇴치 성공. 마지막 장면은 '퇴치 사진'으로 저장할 수 있어요.
 */

const FOV = 60; // 화면 너비가 몇 도를 보여 주는지
const angleDiff = (a, b) => ((a - b + 540) % 360) - 180;

export default function ArCatch({ encounter, onFinish, onClose }) {
  const { meta } = usePlayer();
  const cat = meta?.categories?.[encounter.ghost.category] || {};
  const emoji = ghostFace(encounter.ghost);

  const [phase, setPhase] = useState('intro'); // intro → hunt → sending → done
  const [cameraOk, setCameraOk] = useState(null);
  const [hits, setHits] = useState(0);
  const [left, setLeft] = useState(encounter.seconds);
  const [flash, setFlash] = useState(false);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [result, setResult] = useState(null);

  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const ghostRef = useRef(null);
  const streamRef = useRef(null);
  const view = useRef({ yaw: 0, pitch: 0, a0: null, b0: null, sensor: false });
  const ghost = useRef({ yaw: 0, pitch: 0, baseYaw: 18, basePitch: 6, x: 0, y: 0, hurt: 0 });
  const hitsRef = useRef(0);
  const doneRef = useRef(false);

  const stopCamera = () => streamRef.current?.getTracks().forEach((t) => t.stop());
  useEffect(() => stopCamera, []);

  /* ---------- 시작: 카메라와 센서 켜기 (버튼을 눌러야 허락 창이 떠요) ---------- */
  const start = async () => {
    sfx.unlock(); // 이 버튼을 누를 때 소리를 깨워 둬야 나중에 팡파르가 울려요
    sfx.tap();
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        await DeviceOrientationEvent.requestPermission().catch(() => 'denied');
      }
    } catch {
      /* 센서 없이도 할 수 있어요 */
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      setCameraOk(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraOk(false);
    }
    const r = (n) => (Math.random() * 2 - 1) * n;
    // 처음엔 조준원 근처에서 흔들리다 지나가도록 (휴대폰을 안 움직여도 기회가 와요)
    ghost.current.baseYaw = r(14);
    ghost.current.basePitch = r(6);
    setPhase('hunt');
  };

  /* ---------- 휴대폰 방향 센서 ---------- */
  useEffect(() => {
    if (phase !== 'hunt') return undefined;
    const onOrient = (e) => {
      if (e.alpha == null || e.beta == null) return;
      const v = view.current;
      if (v.a0 == null) {
        v.a0 = e.alpha;
        v.b0 = e.beta;
      }
      v.sensor = true;
      v.yaw = -angleDiff(e.alpha, v.a0);
      v.pitch = e.beta - v.b0;
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [phase]);

  /* ---------- 손가락으로 끌어서 둘러보기 ---------- */
  const drag = useRef(null);
  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    if (!drag.current || !stageRef.current) return;
    const ppd = stageRef.current.clientWidth / FOV;
    view.current.yaw -= (e.clientX - drag.current.x) / ppd;
    view.current.pitch += (e.clientY - drag.current.y) / ppd;
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  /* ---------- 귀신 움직임 (매 프레임) ---------- */
  useEffect(() => {
    if (phase !== 'hunt') return undefined;
    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const t = (now - t0) / 1000;
      const g = ghost.current;
      const sp = encounter.speed;
      g.yaw = g.baseYaw + Math.sin(t * 0.8 * sp) * 18 + Math.sin(t * 2.1 * sp) * 3;
      g.pitch = g.basePitch + Math.cos(t * 1.1 * sp) * 9;
      const stage = stageRef.current;
      if (stage && ghostRef.current) {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        const ppd = w / FOV;
        g.x = w / 2 + angleDiff(g.yaw, view.current.yaw) * ppd;
        g.y = h / 2 - (g.pitch - view.current.pitch) * ppd;
        const shake = g.hurt > now ? Math.sin(now / 20) * 8 : 0;
        ghostRef.current.style.transform = `translate(${g.x - 60 + shake}px, ${g.y - 60}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, encounter.speed]);

  /* ---------- 마무리 ---------- */
  const finish = useCallback(
    async (finalHits, shot) => {
      if (doneRef.current) return;
      doneRef.current = true;
      setPhase('sending');
      stopCamera();
      try {
        const r = await onFinish(finalHits);
        setResult(r);
        if (r.caught && shot) setPhoto(shot);
        if (!r.caught) sfx.lose();
      } catch (err) {
        setResult({ caught: false, message: err.message });
      }
      setPhase('done');
    },
    [onFinish]
  );

  /* ---------- 제한 시간 ---------- */
  useEffect(() => {
    if (phase !== 'hunt') return undefined;
    const started = Date.now();
    const id = setInterval(() => {
      const remain = Math.max(0, encounter.seconds - Math.floor((Date.now() - started) / 1000));
      setLeft(remain);
      if (remain === 0) {
        clearInterval(id);
        finish(hitsRef.current, null);
      }
    }, 250);
    return () => clearInterval(id);
  }, [phase, encounter.seconds, finish]);

  /* ---------- 퇴치 사진 만들기 ---------- */
  const takePhoto = () => {
    const stage = stageRef.current;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const canvas = document.createElement('canvas');
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const video = videoRef.current;
    if (cameraOk && video?.videoWidth) {
      const vr = video.videoWidth / video.videoHeight;
      const sr = w / h;
      let sw = video.videoWidth;
      let sh = video.videoHeight;
      if (vr > sr) sw = sh * sr;
      else sh = sw / sr;
      ctx.drawImage(video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh, 0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0b1d3a');
      grad.addColorStop(1, '#2b5bb8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    const g = ghost.current;
    ctx.font = '110px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#9fe3ff';
    ctx.shadowBlur = 30;
    ctx.fillText(emoji, g.x, g.y);
    ctx.shadowBlur = 0;
    // 부적 테두리와 글씨
    ctx.strokeStyle = '#f2c230';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = 'rgba(11,29,58,0.75)';
    ctx.fillRect(0, h - 56, w, 56);
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'left';
    const date = new Date().toLocaleDateString('ko-KR');
    ctx.fillText(`서울 귀신 퇴치단   ${encounter.station}역   ${date}`, 18, h - 28);
    return canvas.toDataURL('image/jpeg', 0.88);
  };

  /* ---------- 찰칵! ---------- */
  const shoot = () => {
    if (phase !== 'hunt' || doneRef.current) return;
    setFlash(true);
    setTimeout(() => setFlash(false), 140);
    const stage = stageRef.current;
    const g = ghost.current;
    const dx = g.x - stage.clientWidth / 2;
    const dy = g.y - stage.clientHeight / 2;
    const inside = Math.hypot(dx, dy) < Math.min(stage.clientWidth, stage.clientHeight) * 0.17;

    if (!inside) {
      sfx.wrong();
      setNote('빗나갔어요! 귀신을 동그라미 안에 넣고 찍어요');
      return;
    }
    hitsRef.current += 1;
    setHits(hitsRef.current);
    navigator.vibrate?.(80);
    if (hitsRef.current >= encounter.hits) {
      setNote('잡았다!');
      const shot = takePhoto();
      // 잡은 순간: 팡파르 + 진동 + 화면 가득 축하 폭죽
      sfx.fanfare(encounter.ghost.rarity);
      vibrateFanfare();
      celebrate({
        rarity: encounter.ghost.rarity,
        title: '퇴치 성공!',
        subtitle: `${encounter.station}역 귀신을 부적에 담았어요`
      });
      finish(hitsRef.current, shot);
      return;
    }
    sfx.pop();
    setNote('명중! 귀신이 도망가요. 다시 찾아요!');
    g.hurt = performance.now() + 500;
    // 맞은 귀신은 다른 곳으로 휙 도망가요
    const side = Math.random() < 0.5 ? -1 : 1;
    g.baseYaw = view.current.yaw + side * (10 + Math.random() * 6);
    g.basePitch = view.current.pitch + (Math.random() * 2 - 1) * 6;
  };

  return (
    <div className="ar" role="dialog" aria-modal="true" aria-label="부적 카메라">
      <div
        className={`ar-stage ${cameraOk === false ? 'no-camera' : ''}`}
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <video ref={videoRef} className="ar-video" playsInline muted autoPlay />
        {phase === 'hunt' && (
          <span className={`ar-ghost rarity-${encounter.ghost.rarity}`} ref={ghostRef} aria-hidden="true">
            {emoji}
          </span>
        )}
        {phase === 'hunt' && <span className="ar-reticle" aria-hidden="true" />}
        {flash && <span className="ar-flash" aria-hidden="true" />}
      </div>

      <div className="ar-top">
        <button type="button" className="ar-flee" onClick={() => (phase === 'hunt' ? finish(hitsRef.current, null) : onClose())}>
          {phase === 'hunt' ? '도망가기' : '닫기'}
        </button>
        <div className="ar-title">
          <b>{encounter.station}역 귀신 출몰!</b>
          <span>
            <Stars rarity={encounter.ghost.rarity} /> {cat.label}
          </span>
        </div>
        {phase === 'hunt' && <span className={`ar-time ${left <= 5 ? 'warn' : ''}`}>{left}초</span>}
      </div>

      {phase === 'hunt' && (
        <div className="ar-bottom">
          <div className="ar-hits" aria-label={`${encounter.hits}번 중 ${hits}번 맞힘`}>
            {Array.from({ length: encounter.hits }, (_, i) => (
              <span key={i} className={i < hits ? 'on' : ''} />
            ))}
          </div>
          <p className="ar-note">{note || (cameraOk === false ? '카메라를 쓸 수 없어서 밤하늘에서 찾아요. 화면을 끌어 둘러보세요' : '휴대폰을 움직여 귀신을 동그라미 안에 넣어요')}</p>
          <button type="button" className="ar-shutter" onClick={shoot} aria-label="찰칵, 부적 카메라로 찍기">
            <span>찰칵</span>
          </button>
        </div>
      )}

      {phase === 'intro' && (
        <div className="ar-panel">
          <div className="ar-intro-ghost" aria-hidden="true">
            {emoji}
          </div>
          <h2>{encounter.station}역에 귀신이 나타났어요!</h2>
          <ol className="ar-steps">
            <li>부적 카메라를 켜고 휴대폰을 천천히 둘러봐요.</li>
            <li>귀신이 가운데 동그라미에 들어오면 찰칵!</li>
            <li>
              {encounter.hits}번 맞히면 퇴치 성공. 제한 시간은 {encounter.seconds}초예요.
            </li>
          </ol>
          <button type="button" className="btn btn-primary btn-big" onClick={start}>
            부적 카메라 켜기
          </button>
          <p className="ar-small">카메라 허락 창이 뜨면 '허용'을 눌러 주세요. 찍은 화면은 이 기기에만 남아요.</p>
        </div>
      )}

      {phase === 'sending' && <div className="ar-panel">퇴치 결과를 확인하고 있어요…</div>}

      {phase === 'done' && result && (
        <div className="ar-panel">
          {photo ? (
            <>
              <img className="ar-photo" src={photo} alt={`${encounter.station}역 퇴치 사진`} />
              <h2>퇴치 성공!</h2>
              <div className="btn-row">
                <a className="btn btn-ghost" href={photo} download={`퇴치사진-${encounter.station}역.jpg`}>
                  사진 저장
                </a>
                <button type="button" className="btn btn-primary" onClick={() => onClose(result)}>
                  카드 확인하기
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="ar-intro-ghost" aria-hidden="true">
                💨
              </div>
              <h2>{result.caught ? '퇴치 성공!' : '귀신이 도망갔어요'}</h2>
              <p>{result.message}</p>
              <button type="button" className="btn btn-primary" onClick={() => onClose(result)}>
                {result.caught ? '카드 확인하기' : '노선도로 돌아가기'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
