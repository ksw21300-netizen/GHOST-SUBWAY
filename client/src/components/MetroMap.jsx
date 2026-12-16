import { useEffect, useMemo, useRef, useState } from 'react';

// 수도권 전철 노선도 (공식 노선도처럼 가로·세로·45도로 편 모양, data/metro_map.json · tools/build_schematic.py)
// 끌어서 옮기고, 휠·두 손가락·버튼으로 확대해요. 역을 누르면 onPick(역 이름). 서울 밖 역(out)은 조금 흐리게
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MAX_K = 6;
// 역 이름 자리 8곳 (tools/build_schematic.py 의 POS 와 같은 순서)
const LAB = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]];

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
  const kMin = Math.min(1, VH / H);
  const axis = (p, size, view) => (size <= view ? (view - size) / 2 : clamp(p, view - size, 0));
  const fit = (v) => {
    const k = clamp(v.k, kMin, MAX_K);
    return { k, x: axis(v.x, W * k, W), y: axis(v.y, H * k, VH) };
  };
  // 처음 화면: 서울 도심(시청)을 가운데에
  const center = data.stations['시청'] || { x: W / 2, y: H / 2 };
  const home = () => { const k = clamp(Math.max(1.15, 0.7 / ppu), kMin, MAX_K); setView(fit({ k, x: W / 2 - center.x * k, y: VH / 2 - center.y * k })); };
  const whole = () => setView(fit({ k: kMin, x: 0, y: 0 }));
  useEffect(() => { if (!station) home(); }, [VH, ppu]); // eslint-disable-line react-hooks/exhaustive-deps
  // 지도 단위의 점 (cx, cy) 를 기준으로 k 배로
  const zoomAt = (factor, cx = W / 2, cy = VH / 2) => setView((v) => {
    const k = clamp(v.k * factor, kMin, MAX_K); const f = k / v.k;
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
      const k = clamp(g.view.k * (d1 / d0), kMin, MAX_K); const f = k / g.view.k;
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
  const showAll = scale >= 1.05;
  const showTransfer = scale >= 0.55;
  const onLine = (s) => !line || s.lines.includes(line);

  return (
    <div className="mm">
      <div className="mm-box" ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <svg viewBox={`0 0 ${W} ${VH}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label="수도권 전철 노선도">
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {data.edges.map(([l, a, b, via]) => {
              const s1 = data.stations[a]; const s2 = data.stations[b];
              const d = via ? `M${s1.x} ${s1.y}L${via[0]} ${via[1]}L${s2.x} ${s2.y}` : `M${s1.x} ${s1.y}L${s2.x} ${s2.y}`;
              return <path key={`${l}${a}${b}`} d={d} fill="none" stroke={colors[l]} strokeWidth={Math.max(px(1.5), Math.min(px(4), 7))} strokeLinecap="round" strokeLinejoin="round" opacity={!line || l === line ? 1 : 0.13} />;
            })}
            {Object.entries(data.stations).map(([name, s]) => {
              const hub = s.lines.length > 1; const lit = onLine(s); const sel = name === station;
              const label = sel || (lit && (showAll || (hub && showTransfer) || (line && scale >= 0.8)));
              const [dx, dy] = LAB[s.lab ?? 0]; const fs = px(sel ? 14 : 11.5); const r = Math.max(px(1.6), Math.min(px(hub ? 5.5 : 3.8), hub ? 7 : 4.5));
              return (
                <g key={name} data-st={name} className={`mm-st${sel ? ' sel' : ''}${s.out ? ' out' : ''}`} opacity={lit ? (s.out ? 0.8 : 1) : 0.22} transform={`translate(${s.x} ${s.y})`}>
                  <circle r={Math.max(px(14), 11)} fill="transparent" />
                  {sel && <circle className="mm-pulse" r={Math.max(r * 2.4, px(12))} fill="none" stroke="#ffcc00" strokeWidth={px(3)} />}
                  <circle r={r} fill="#fff" stroke={hub ? '#12061f' : colors[s.lines[0]] || '#fff'} strokeWidth={hub ? r * 0.38 : r * 0.55} />
                  {label && <text x={dx * (r + fs * 0.35)} y={dy === 0 ? fs * 0.36 : dy < 0 ? -(r + fs * 0.25) : r + fs * 0.95} textAnchor={dx > 0 ? 'start' : dx < 0 ? 'end' : 'middle'} fontSize={fs} strokeWidth={fs * 0.28}>{s.label || name}</text>}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="mm-tools" aria-label="지도 확대·축소">
        <button type="button" onClick={() => zoomAt(1.5)} aria-label="확대">+</button>
        <button type="button" onClick={() => zoomAt(1 / 1.5)} aria-label="축소">−</button>
        <button type="button" onClick={whole} aria-label="전체 보기">전체</button>
        <button type="button" onClick={home} aria-label="서울 도심">도심</button>
      </div>
      <div className="mm-legend" aria-label="노선 색">{data.lines.map((l) => <span key={l.id} style={{ '--lc': l.color }} className={line && line !== l.id ? 'dim' : ''}><i />{l.name}</span>)}</div>
      <p className="mm-credit">수도권 전철 {data.lines.length}개 노선 · 흐린 역은 서울 밖(게임 판에는 없는 역) · 역 연결 © OpenStreetMap contributors (ODbL) · 끌어서 옮기고, 두 손가락이나 + 버튼으로 확대해요</p>
    </div>
  );
}
