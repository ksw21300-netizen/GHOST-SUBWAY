import { useEffect, useMemo, useRef, useState } from 'react';

// 서울 전 노선 지도: 끌어서 옮기고, 휠·두 손가락·버튼으로 확대해요. 역을 누르면 onPick(역 이름)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MAX_K = 9;

export default function MetroMap({ data, line, station, onPick }) {
  const [W, H] = data.size;
  const box = useRef(null);
  const [ppu, setPpu] = useState(0.5); // 화면 px / 지도 단위 (지도 폭에 따라)
  const [VH, setVH] = useState(H); // 보이는 칸의 높이 (지도 단위). 휴대폰은 칸이 더 길쭉해요
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const colors = useMemo(() => Object.fromEntries(data.lines.map((l) => [l.id, l.color])), [data]);

  useEffect(() => {
    const el = box.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect(); const p = r.width / W;
      setPpu(p); setVH(Math.max(1, r.height / p));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [W]);

  // 지도가 칸 밖으로 너무 나가지 않게 (칸보다 작으면 가운데 쪽에 머물게)
  const fit = (v) => {
    const k = clamp(v.k, 1, MAX_K);
    const y = H * k <= VH ? clamp(v.y, 0, VH - H * k) : clamp(v.y, VH - H * k, 0);
    return { k, x: clamp(v.x, W - W * k, 0), y };
  };
  const home = () => setView({ k: 1, x: 0, y: Math.max(0, (VH - H) / 2) });
  useEffect(() => { if (!station) home(); }, [VH]); // eslint-disable-line react-hooks/exhaustive-deps
  // 지도 단위의 점 (cx, cy) 를 기준으로 k 배로
  const zoomAt = (factor, cx = W / 2, cy = VH / 2) => setView((v) => {
    const k = clamp(v.k * factor, 1, MAX_K); const f = k / v.k;
    return fit({ k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f });
  });
  const toMap = (e) => { const r = box.current.getBoundingClientRect(); return [(e.clientX - r.left) / ppu, (e.clientY - r.top) / ppu]; };

  // 고른 역으로 화면을 옮겨요
  useEffect(() => {
    const s = station && data.stations[station]; if (!s) return;
    setView((v) => { const k = Math.max(v.k, 3.2); return fit({ k, x: W / 2 - s.x * k, y: VH / 2 - s.y * k }); });
  }, [station]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = box.current; if (!el) return undefined;
    const wheel = (e) => { e.preventDefault(); const [cx, cy] = toMap(e); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, cx, cy); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });

  const down = (e) => {
    box.current.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    const pts = [...pointers.current.values()];
    gesture.current = { start: pts.map((p) => [...p]), view, moved: false, target: e.target.closest('[data-st]')?.dataset.st };
  };
  const move = (e) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    const g = gesture.current; const pts = [...pointers.current.values()];
    if (pts.length === 1 && g.start.length === 1) {
      const dx = pts[0][0] - g.start[0][0]; const dy = pts[0][1] - g.start[0][1];
      if (Math.hypot(dx, dy) > 6) g.moved = true;
      if (g.moved) setView(fit({ ...g.view, x: g.view.x + dx / ppu, y: g.view.y + dy / ppu }));
    } else if (pts.length >= 2 && g.start.length >= 2) {
      g.moved = true;
      const d0 = Math.hypot(g.start[0][0] - g.start[1][0], g.start[0][1] - g.start[1][1]);
      const d1 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      const r = box.current.getBoundingClientRect();
      const cx = ((pts[0][0] + pts[1][0]) / 2 - r.left) / ppu; const cy = ((pts[0][1] + pts[1][1]) / 2 - r.top) / ppu;
      const k = clamp(g.view.k * (d1 / d0), 1, MAX_K); const f = k / g.view.k;
      setView(fit({ k, x: cx - (cx - g.view.x) * f, y: cy - (cy - g.view.y) * f }));
    } else {
      gesture.current = { start: pts.map((p) => [...p]), view, moved: true };
    }
  };
  const up = (e) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (g && !g.moved && g.target && pointers.current.size === 0) onPick(g.target);
    if (pointers.current.size === 0) gesture.current = null;
  };

  const scale = ppu * view.k; // 화면 px / 지도 단위
  const px = (n) => n / scale; // 화면에서 n px 로 보이는 지도 길이
  const showAll = scale >= 1.7;
  const showTransfer = scale >= 0.95;
  const onLine = (s) => !line || s.lines.includes(line);

  return (
    <div className="mm">
      <div className="mm-box" ref={box} style={{ aspectRatio: `${W} / ${H}` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg viewBox={`0 0 ${W} ${VH}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label="서울 지하철 전체 노선도">
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {data.edges.map(([l, a, b]) => {
              const s1 = data.stations[a]; const s2 = data.stations[b];
              return <line key={`${l}${a}${b}`} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y} stroke={colors[l]} strokeWidth={px(4)} strokeLinecap="round" opacity={!line || l === line ? 1 : 0.12} />;
            })}
            {Object.entries(data.stations).map(([name, s]) => {
              const hub = s.lines.length > 1; const lit = onLine(s); const sel = name === station;
              const label = sel || (lit && (showAll || (hub && showTransfer) || (line && scale >= 0.8)));
              return (
                <g key={name} data-st={name} className={`mm-st${sel ? ' sel' : ''}`} opacity={lit ? 1 : 0.25} transform={`translate(${s.x} ${s.y})`}>
                  <circle r={px(14)} fill="transparent" />
                  {sel && <circle className="mm-pulse" r={px(13)} fill="none" stroke="#ffcc00" strokeWidth={px(3)} />}
                  <circle r={px(hub ? 5.5 : 3.6)} fill={hub ? '#fff' : colors[s.lines[0]] || '#fff'} stroke={hub ? '#12061f' : '#fff'} strokeWidth={px(hub ? 2 : 1.2)} />
                  {label && <text x={px(8)} y={px(4)} fontSize={px(sel ? 14 : 11.5)} strokeWidth={px(3)}>{s.label || name}</text>}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="mm-tools" aria-label="지도 확대·축소">
        <button type="button" onClick={() => zoomAt(1.5)} aria-label="확대">+</button>
        <button type="button" onClick={() => zoomAt(1 / 1.5)} aria-label="축소">−</button>
        <button type="button" onClick={home} aria-label="전체 보기">전체</button>
      </div>
      <p className="mm-credit">역 위치 © OpenStreetMap contributors (ODbL) · 끌어서 옮기고, 두 손가락이나 + 버튼으로 확대해요</p>
    </div>
  );
}
