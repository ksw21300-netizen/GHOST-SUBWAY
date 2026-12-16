import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GHOSTS from '../data/ghosts.json';
import GhostDetail from '../components/GhostDetail.jsx';
import { ghostImg, ghostVideo } from '../lib/route.js';
import { localNarration } from '../lib/narrator.js';

// 원귀 영상 점검: 175종의 영상·사진이 실제로 열리는지 이 기기에서 하나씩 확인해요.
// 영상은 앞부분 정보(길이·크기)만 읽어서 데이터를 거의 쓰지 않아요.
const TIMEOUT = 15000;
const CONCURRENCY = 4;

function probeVideo(src) {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata'; v.muted = true;
    const done = (r) => { clearTimeout(t); v.removeAttribute('src'); v.load(); resolve(r); };
    const t = setTimeout(() => done({ ok: false, why: '응답 없음 (15초)' }), TIMEOUT);
    v.onloadedmetadata = () => done({ ok: true, dur: v.duration, w: v.videoWidth, h: v.videoHeight });
    v.onerror = () => done({ ok: false, why: '열리지 않음' });
    v.src = src;
  });
}
function probeImage(src) {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im.naturalWidth > 0);
    im.onerror = () => resolve(false);
    im.src = src;
  });
}

/** 한 원귀 점검: 문제가 있으면 이유 목록 */
async function checkGhost(g) {
  const issues = [];
  const src = ghostVideo(g.code);
  let info = null;
  if (!src) issues.push('영상 없음');
  else {
    info = await probeVideo(src);
    if (!info.ok) issues.push(`영상 ${info.why}`);
    else {
      if (!(info.dur >= 4 && info.dur <= 30)) issues.push(`길이 이상 (${info.dur.toFixed(1)}초)`);
      if (!(info.h > info.w)) issues.push(`세로 영상 아님 (${info.w}×${info.h})`);
    }
  }
  const [big, small] = await Promise.all([probeImage(ghostImg(g.code)), probeImage(ghostImg(g.code, true))]);
  if (!big) issues.push('큰 사진 없음');
  if (!small) issues.push('작은 사진 없음');
  return { issues, dur: info?.dur, size: info?.ok ? `${info.w}×${info.h}` : '' };
}

/** 게임 기본 문장 점검 (조사 자리표시·빈칸·두 칸 띄어쓰기) */
function narrationProblems() {
  const bad = [];
  for (const g of GHOSTS) for (const event of ['appear', 'caught', 'escape']) {
    const t = localNarration({ code: g.code, place: '신촌역', event });
    if (t.length < 10 || /\s{2}|\(가\)|\(를\)|\(으\)로|undefined|null/.test(t)) bad.push(`${g.code} ${event}: ${t}`);
  }
  return bad;
}

export default function VideoCheck() {
  const [res, setRes] = useState({});
  const [running, setRunning] = useState(false);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState(null);
  const run = useRef(0);
  const narr = useMemo(narrationProblems, []);

  const start = useCallback(async () => {
    const id = ++run.current;
    setRes({}); setRunning(true);
    const queue = [...GHOSTS];
    const worker = async () => {
      while (queue.length && run.current === id) {
        const g = queue.shift();
        const r = await checkGhost(g);
        if (run.current === id) setRes((s) => ({ ...s, [g.code]: r }));
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    if (run.current === id) setRunning(false);
  }, []);
  useEffect(() => { start(); return () => { run.current += 1; }; }, [start]);

  const done = Object.keys(res).length;
  const bad = GHOSTS.filter((g) => res[g.code]?.issues.length);
  const list = only ? bad : GHOSTS;
  const total = Object.values(res).reduce((a, r) => a + (r.dur || 0), 0);

  return (
    <main className="dex">
      <div className="dex-head">
        <div style={{ display: 'grid', gap: 10 }}>
          <h1>원귀 영상 점검</h1>
          <p style={{ color: 'var(--muted)', maxWidth: '46em', lineHeight: 1.7 }}>
            원귀 {GHOSTS.length}종의 영상과 사진이 이 기기에서 실제로 열리는지 하나씩 확인해요. 카드를 누르면 도감 창이 열리며 영상이 재생돼요.
          </p>
          <div className="progress" aria-hidden="true"><i style={{ width: `${(done / GHOSTS.length) * 100}%` }} /></div>
        </div>
        <div className="vc-summary" aria-live="polite">
          <span><b>{done}</b> / {GHOSTS.length} 확인</span>
          <span className="ok"><b>{done - bad.length}</b> 정상</span>
          <span className={bad.length ? 'no' : 'ok'}><b>{bad.length}</b> 문제</span>
          <span><b>{Math.round(total / 60)}</b>분 분량</span>
          <span className={narr.length ? 'no' : 'ok'}>기본 문장 {GHOSTS.length * 3}개 {narr.length ? `중 ${narr.length}개 문제` : '이상 없음'}</span>
        </div>
        <div className="filters" role="group" aria-label="점검 결과 거르기">
          <button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>전체</button>
          <button type="button" aria-pressed={only} onClick={() => setOnly(true)}>문제만 ({bad.length})</button>
          <button type="button" onClick={start} disabled={running}>{running ? '검사 중…' : '다시 검사'}</button>
        </div>
      </div>
      {narr.length > 0 && <pre className="vc-narr">{narr.slice(0, 20).join('\n')}</pre>}
      {only && !bad.length && !running && <p style={{ marginTop: 20 }}>문제 있는 원귀가 없어요. 175종 모두 정상이에요.</p>}
      <div className="dex-grid">
        {list.map((g) => {
          const r = res[g.code];
          const st = !r ? 'wait' : r.issues.length ? 'no' : 'ok';
          return (
            <button key={g.code} type="button" className={`gcard vc-card vc-${st}`} onClick={() => setOpen(g)} aria-label={`${g.name} 영상 보기 (${st === 'ok' ? '정상' : st === 'no' ? '문제 있음' : '확인 중'})`}>
              <img src={ghostImg(g.code, true)} alt="" loading="lazy" />
              <span className="vc-badge">{st === 'ok' ? '정상' : st === 'no' ? '문제' : '확인 중'}</span>
              <span className="gc-info">
                <small>{g.code}{r?.dur ? ` · ${r.dur.toFixed(1)}초` : ''}</small>
                <b>{g.name}</b>
                {r?.issues.length > 0 && <small className="vc-why">{r.issues.join(', ')}</small>}
              </span>
            </button>
          );
        })}
      </div>
      {open && <GhostDetail g={open} onClose={() => setOpen(null)} />}
    </main>
  );
}
