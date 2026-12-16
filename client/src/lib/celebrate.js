/*
 * 퇴치 축하 장면: 화면 전체에 빛살 → 폭죽 → 색종이 비 → '퇴치 성공!' 글씨.
 * React와 상관없이 쓸 수 있도록 순수 자바스크립트로 만들었습니다.
 *   const stop = celebrate({ rarity: 'legend', title: '퇴치 성공!', subtitle: '구미호' });
 *   stop() 하면 바로 끝나요 (안 불러도 몇 초 뒤 스스로 사라져요).
 */

const COLORS = ['#ffcc00', '#ff2e88', '#00e7ff', '#ffffff', '#9b5cff', '#ff5a1f', '#3dffa8'];

export function celebrate({ rarity = 'common', title = '퇴치 성공!', subtitle = '' } = {}) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const power = { common: 1, rare: 1.5, legend: 2.2 }[rarity] || 1;
  const duration = reduced ? 1600 : 3200 + power * 900;

  const root = document.createElement('div');
  root.className = 'celebrate';
  root.setAttribute('aria-live', 'polite');
  root.innerHTML = `
    <canvas class="celebrate-canvas"></canvas>
    <div class="celebrate-text">
      <b>${escapeHtml(title)}</b>
      ${subtitle ? `<span>${escapeHtml(subtitle)}</span>` : ''}
    </div>`;
  document.body.appendChild(root);

  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = 0;
  let H = 0;
  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const rand = (a, b) => a + Math.random() * (b - a);
  const rockets = [];
  const sparks = [];
  const confetti = [];

  const launch = (x) =>
    rockets.push({ x: x ?? rand(W * 0.15, W * 0.85), y: H + 10, vx: rand(-1, 1), vy: rand(-13, -10) * (H / 800 + 0.4), color: pick(COLORS) });

  const explode = (r) => {
    const n = Math.round(46 * power);
    const ring = Math.random() < 0.4;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const sp = ring ? 5.5 : rand(1.5, 7);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rand(0.012, 0.022), color: Math.random() < 0.3 ? '#ffffff' : r.color });
    }
  };

  const rain = (count) => {
    for (let i = 0; i < count; i += 1) {
      confetti.push({
        x: rand(0, W),
        y: rand(-H * 0.6, -10),
        vy: rand(2, 5),
        vx: rand(-1.2, 1.2),
        rot: rand(0, Math.PI),
        vr: rand(-0.2, 0.2),
        w: rand(6, 11),
        h: rand(10, 18),
        color: pick(COLORS),
        talisman: Math.random() < 0.12 // 가끔 작은 부적이 섞여 내려와요
      });
    }
  };

  // 장면 순서: 0초 빛살 + 첫 폭죽, 이어서 연달아 폭죽, 색종이 비
  const timers = [];
  if (!reduced) {
    const shots = Math.round(5 * power);
    for (let i = 0; i < shots; i += 1) timers.push(setTimeout(() => launch(), 120 + i * (700 / power)));
    timers.push(setTimeout(() => launch(W / 2), 60));
    rain(Math.round(110 * power));
  }

  const start = performance.now();
  let raf = 0;
  let stopped = false;

  const frame = (now) => {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);

    // 가운데에서 퍼지는 노란 빛살
    const rayAlpha = Math.max(0, 1 - t / (duration * 0.8)) * 0.55;
    if (rayAlpha > 0) {
      ctx.save();
      ctx.translate(W / 2, H * 0.42);
      ctx.rotate(t / 2400);
      const R = Math.max(W, H);
      for (let i = 0; i < 16; i += 1) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(R, -R * 0.07);
        ctx.lineTo(R, R * 0.07);
        ctx.closePath();
        ctx.fillStyle = `rgba(242,194,48,${i % 2 ? rayAlpha : rayAlpha * 0.45})`;
        ctx.fill();
      }
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.min(W, H) * 0.45);
      glow.addColorStop(0, `rgba(255,244,201,${rayAlpha * 1.4})`);
      glow.addColorStop(1, 'rgba(255,244,201,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      ctx.restore();
    }

    // 폭죽
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.22;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
      ctx.fill();
      if (r.vy >= -1) {
        explode(r);
        rockets.splice(i, 1);
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.97;
      s.vy = s.vy * 0.97 + 0.06;
      s.life -= s.decay;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    // 색종이
    const fade = Math.min(1, Math.max(0, (duration - t) / 600));
    for (const c of confetti) {
      c.x += c.vx + Math.sin((t + c.y) / 300) * 0.6;
      c.y += c.vy;
      c.rot += c.vr;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      if (c.talisman) {
        ctx.fillStyle = '#f3dc86';
        ctx.fillRect(-7, -11, 14, 22);
        ctx.strokeStyle = '#172b52';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5, -9, 10, 18);
      } else {
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * Math.abs(Math.cos(c.rot * 2)));
      }
      ctx.restore();
    }

    if (t < duration && !stopped) raf = requestAnimationFrame(frame);
    else stop();
  };
  raf = requestAnimationFrame(frame);

  function stop() {
    if (stopped && !root.isConnected) return;
    stopped = true;
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    window.removeEventListener('resize', resize);
    root.classList.add('out');
    setTimeout(() => root.remove(), 400);
  }
  return stop;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** 휴대폰 진동: 따다다-당! (진동을 지원하는 안드로이드 휴대폰에서만) */
export function vibrateFanfare() {
  try {
    navigator.vibrate?.([90, 60, 90, 60, 90, 120, 420]);
  } catch {
    /* 진동이 없어도 괜찮아요 */
  }
}
