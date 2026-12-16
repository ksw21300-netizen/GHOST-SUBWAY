import { useEffect, useRef } from 'react';
// 히어로 위에 떠오르는 불티와 혼불 (캔버스)
export default function Embers({ density = 70 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; const ctx = c.getContext('2d');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let W, H, raf; const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => { W = c.offsetWidth; H = c.offsetHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); window.addEventListener('resize', resize);
    const cols = ['255,46,136', '0,231,255', '255,204,0', '255,90,31', '190,150,255'];
    const mk = (y) => ({ x: Math.random() * W, y: y ?? H + Math.random() * H * .3, r: Math.random() * 2.2 + .4, vy: -(Math.random() * .6 + .2), vx: (Math.random() - .5) * .3, t: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)], orb: Math.random() < .06 });
    const ps = Array.from({ length: density }, () => mk(Math.random() * H));
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of ps) {
        p.t += .02; p.x += p.vx + Math.sin(p.t) * .3; p.y += p.vy * (p.orb ? .5 : 1);
        if (p.y < -20) Object.assign(p, mk());
        const a = Math.min(1, (H - p.y) / (H * .3)) * (0.5 + Math.sin(p.t * 3) * .3);
        const r = p.orb ? p.r * 7 : p.r;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
        g.addColorStop(0, `rgba(${p.c},${a})`); g.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduced) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [density]);
  return <canvas ref={ref} className="embers" aria-hidden="true" style={{ width: '100%', height: '100%' }} />;
}
