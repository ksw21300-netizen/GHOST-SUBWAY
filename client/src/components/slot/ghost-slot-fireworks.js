/* 당첨 축하 폭죽과 색종이: 화면 전체에 겹쳐 그리며, 클릭은 방해하지 않습니다 */
const HUES = [[255, 196, 74], [255, 92, 86], [94, 222, 255], [190, 128, 255], [255, 128, 208], [140, 255, 170]];
const PAPER = ['#ffc83d', '#ff5c56', '#35c8ff', '#9b6bff', '#ff80d0', '#fff4dc'];
const FR = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];

/** 반환값: { start(단계 1~3), stop(), destroy() }  onBurst(크기) 는 폭죽이 터지는 순간 불립니다 */
export function makeFireworks(machine, onBurst) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;display:none';
  const glow = document.createElement('canvas'); glow.width = glow.height = 128; const q = glow.getContext('2d'), G = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(0.2, 'rgba(255,240,205,.5)'); G.addColorStop(1, 'rgba(255,220,160,0)'); q.fillStyle = G; q.fillRect(0, 0, 128, 128);
  let W = 0, H = 0, raf = 0, on = false, last = 0, time = 0, dusk = 0, level = 1, pace = 16, light = 1, plan = [], rockets = [], sparks = [], flash = [], paper = [], box;
  const size = () => { const d = light < 1 ? 1 : Math.min(1.5, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); box = machine.getBoundingClientRect(); };

  function burst(x, y, s) {
    const type = pick(['peony', 'peony', 'ring', 'willow', 'double']), c = pick(HUES), c2 = pick(HUES), n = Math.round((type === 'ring' ? 64 : 135) * (0.6 + s * 0.5) * light), v = Math.min(W, H) * 0.72 * s + 110;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, u = type === 'ring' ? FR(0.94, 1) : Math.sqrt(1 - Math.random() ** 2) * FR(0.86, 1.04), k = type === 'double' && i % 3 === 0 ? 0.48 : 1, will = type === 'willow';
      sparks.push({ x, y, vx: Math.cos(a) * v * u * k, vy: Math.sin(a) * v * u * k, life: 0, max: will ? FR(2, 2.9) : FR(1.2, 2), c: will ? HUES[0] : k < 1 ? c2 : c, drag: will ? 2.1 : 2.7, w: FR(1.8, 3.3), tw: Math.random() < 0.4 });
    }
    flash.push({ x, y, t: 0, s: v * 0.85 }); onBurst?.(s, (x / W) * 2 - 1);
  }
  function launch(s) {
    const cx = box.left + box.width / 2, side = Math.random() < 0.5 ? -1 : 1, spread = Math.max(box.width * 0.55, Math.min(W * 0.42, 460)), x = Math.max(24, Math.min(W - 24, cx + side * FR(0.35, 1) * spread)), ty = Math.max(50, Math.min(H * 0.5, FR(box.top - 30, box.top + box.height * 0.42)));
    rockets.push({ x0: x + FR(-40, 40), x1: x, y0: H + 10, y1: ty, t: 0, d: FR(0.42, 0.62), s });
  }
  function toss(n) { for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; paper.push({ x: box.left + box.width / 2 + side * box.width * 0.42, y: box.top + box.height * 0.1, vx: side * FR(-60, 230), vy: FR(-620, -220), a: FR(0, 6), va: FR(-9, 9), f: FR(0, 6), vf: FR(7, 15), w: FR(5, 9), h: FR(8, 14), c: pick(PAPER), life: 0 }); } }

  function frame(now) {
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016); last = now; time += dt; pace += (dt * 1000 - pace) * 0.06; if (light === 1 && pace > 23 && time > 0.5) { light = 0.5; size(); }   // 느린 기기에서는 불꽃 수를 줄입니다
    if (document.hidden) { raf = requestAnimationFrame(frame); return; }
    while (plan.length && plan[0].at <= time) { const p = plan.shift(); if (p.paper) toss(p.paper); else launch(p.s); }
    const alive = plan.length || rockets.length || sparks.length || paper.length; dusk += ((plan.length || sparks.length ? [0, 0.42, 0.62, 0.7][level] : 0) - dusk) * Math.min(1, dt * 4);
    g.clearRect(0, 0, W, H); box = machine.getBoundingClientRect();
    if (dusk > 0.01) { const cx = box.left + box.width / 2, cy = box.top + box.height / 2; g.save(); g.translate(cx, cy); g.scale(1, (box.height * 0.62) / (box.width * 0.66)); const r = box.width * 0.66, D = g.createRadialGradient(0, 0, r * 0.82, 0, 0, r * 1.7); D.addColorStop(0, 'rgba(16,5,44,0)'); D.addColorStop(1, `rgba(16,5,44,${dusk})`); g.fillStyle = D; g.fillRect(-W * 2, -H * 2, W * 4, H * 4); g.restore(); }
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    rockets = rockets.filter((p) => { p.t += dt / p.d; const e = (t) => { const k = 1 - (1 - Math.min(1, t)) ** 2; return [p.x0 + (p.x1 - p.x0) * k, p.y0 + (p.y1 - p.y0) * k]; }, [x, y] = e(p.t), [a, b] = e(Math.max(0, p.t - 0.16)), L = g.createLinearGradient(x, y, a, b); L.addColorStop(0, 'rgba(255,236,190,.95)'); L.addColorStop(1, 'rgba(255,150,70,0)'); g.strokeStyle = L; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); if (p.t >= 1) { burst(p.x1, p.y1, p.s); return false; } return true; });
    flash = flash.filter((f) => { f.t += dt * 1.6; if (f.t >= 1) return false; g.globalAlpha = (1 - f.t) ** 3 * 0.75; g.drawImage(glow, f.x - f.s, f.y - f.s, f.s * 2, f.s * 2); g.globalAlpha = 1; return true; });
    sparks = sparks.filter((p) => { p.life += dt; if (p.life >= p.max) return false; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + 95 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const t = p.life / p.max, a = (1 - t ** 2.2) * (p.tw && t > 0.45 ? (Math.random() < 0.5 ? 0.25 : 1) : 1), hot = Math.max(0, 1 - t * 4.5), [r, gr, b] = p.c, w = (v) => Math.round(v + (255 - v) * hot); g.strokeStyle = `rgba(${w(r)},${w(gr)},${w(b)},${a})`; g.lineWidth = p.w * (1 - t * 0.5); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.12, p.y - p.vy * 0.12 - 0.1); g.stroke(); return true; });
    g.globalCompositeOperation = 'source-over';
    paper = paper.filter((p) => { p.life += dt; const k = Math.exp(-1.9 * dt); p.vx *= k; p.vy = p.vy * k + 430 * dt; p.x += (p.vx + Math.sin(p.f) * 26) * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt; if (p.y > H + 20 || p.life > 6) return false; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.f)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); return true; });
    if (alive || dusk > 0.02) raf = requestAnimationFrame(frame); else halt();
  }
  const halt = () => { on = false; cancelAnimationFrame(raf); rockets = []; sparks = []; flash = []; paper = []; plan = []; dusk = 0; cv.style.display = 'none'; };
  window.addEventListener('resize', size);
  return {
    start(lv) {
      if (!cv.isConnected) document.body.append(cv); level = lv; size(); cv.style.display = 'block'; time = 0; const n = [0, 9, 26, 46][lv], len = [0, 1.7, 4.6, 8][lv];
      plan = [{ at: 0, paper: [0, 50, 130, 170][lv] }]; for (let i = 0; i < n; i++) plan.push({ at: i < 2 ? i * 0.12 : (i / n) * len + FR(0, 0.15), s: FR(0.5, [0, 0.75, 1, 1.1][lv]) });
      if (lv > 1) plan.push({ at: len * 0.5, paper: 110 }); plan.sort((a, b) => a.at - b.at); if (!on) { on = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    stop() { plan = []; rockets = []; sparks.forEach((p) => { p.max = Math.min(p.max, p.life + 0.25); }); },
    destroy() { halt(); window.removeEventListener('resize', size); cv.remove(); },
  };
}
