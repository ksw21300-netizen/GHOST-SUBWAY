/* 고스트 서브웨이 실사 슬롯머신
   보드게임의 행운 슬롯 칸은 play 를 넘겨서 써요: 결과는 게임 엔진(spinSlot)이 정하고, 기계는 그 결과에 맞춰 돌기만 해요.
   play 를 넘기지 않으면 코인으로 즐기는 독립형 슬롯이 돼요. */

import { SOUNDS } from './ghost-slot-sounds.js';
import { makeFireworks } from './ghost-slot-fireworks.js';

const SYMBOLS = {                      // 그림: [이름, 한 줄 배팅의 몇 배를 받는지]
  D: ['도깨비 탈', 500], B: ['금방망이', 60], P: ['여우 탈', 25], C: ['복주머니', 14],
  F: ['엽전', 8], G: ['무당 방울', 6], S: ['부적', 5],
};
const SHEET = 'DBPCFGSM';              // symbols.webp 안의 그림 순서 (M = 막차)
// 릴(돌아가는 띠) 3개의 그림 순서. 많이 들어 있는 그림일수록 자주 나옵니다.
const STRIPS = ['GCSDPCGSBGCFSBPMFCGFSBDGSPMSFPCF', 'PGFSDCBPSCPGFSMBFCGSDFCPFGSCMBGS', 'CSBPSDFBGMPGCFGSDCSPFCSGCPGBFSMF'];
const LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
// 게임 모드의 그림판(public/slot/symbols.webp) 순서. 글자는 그림 대신 그대로 그려요
const FACES = { talisman: 0, ticket: 1, dokkaebi: 2, pouch: 3, reaper: 4, miss: '꽝' }, COIN_AT = 5, FACE_COUNT = 6;
const GAME_STRIPS = [[0, 1, 2, 5, 3, 4], [1, 3, 0, 4, 2, 5], [2, 0, 5, 1, 4, 3]].map((o) => [...o, o[3], o[1], o[4], o[0], o[5], o[2], ...o].map((i) => Object.keys(FACES)[i]));
const BETS = [1, 2, 5, 10, 20, 50, 100];   // 한 줄 배팅 (총 배팅 = 값 × 5줄)
const FREE = 8, FREE_X = 2;                // 막차 셋: 무료 회전 수와 당첨 배수
const SPEED = 27;                          // 릴 속도: 1초에 지나가는 그림 수
const PARTY = [0, 2200, 5200, 9000];       // 자동 회전 때 축하를 보여 주는 시간(1000분의 1초). 직접 누르면 바로 다음 판
const STOPS = [1.45, 2.0, 2.6];            // 릴이 차례로 멈추는 시각(초)

const fmt = (n) => n.toLocaleString('ko-KR');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (r, i) => { const s = STRIPS[r], n = s.length; return s[((i % n) + n) % n]; };
function rnd(n) { const a = new Uint32Array(1), m = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; }

/** 멈춘 위치 3개로 당첨을 계산합니다. 서버에서 그대로 가져다 쓸 수 있습니다. */
export function judge(stops) {
  const grid = stops.map((p, r) => [at(r, p), at(r, p + 1), at(r, p + 2)]), wins = []; let x = 0;
  LINES.forEach((l, n) => {
    const t = l.map((y, r) => grid[r][y]), b = t.find((c) => c !== 'D') || 'D';
    if (b !== 'M' && t.every((c) => c === b || c === 'D')) { x += SYMBOLS[b][1]; wins.push({ n, b, v: SYMBOLS[b][1] }); }
  });
  return { grid, wins, x, train: grid.every((c) => c.includes('M')) };
}

export function mountGhostSlot(root, options = {}) {
  const o = { base: './assets/', assets: null, width: 320, refill: 10000, saveKey: 'ghost-slot-v1', onChange() {}, onResult() {},
    requestStops: async () => STRIPS.map((s) => rnd(s.length)), ...options };
  const game = !!o.play, strips = game ? GAME_STRIPS : STRIPS, faceCount = game ? FACE_COUNT : SHEET.length;
  const at = (r, i) => { const s = strips[r], n = s.length; return s[((i % n) + n) % n]; };
  const face = (k) => (game ? FACES[k] : SHEET.indexOf(k));
  const url = (f) => o.assets?.[f] ?? o.base + f;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const S = { coins: 10000, bi: 3, free: 0, freeWin: 0, stops: [2, 4, 5], snd: o.sound !== false };
  if (o.saveKey && !game) try { const v = JSON.parse(localStorage.getItem(o.saveKey)); if (v && Number.isFinite(v.coins) && v.coins >= 0 && BETS[v.bi] && v.stops?.length === 3) Object.assign(S, v); } catch { /* 저장값이 없으면 처음부터 */ }
  if (options.coins !== undefined) S.coins = options.coins;   // 게임의 코인을 쓰는 경우
  const save = () => { if (o.saveKey && !game) try { localStorage.setItem(o.saveKey, JSON.stringify(S)); } catch { /* 저장 불가 환경 */ } };

  root.classList.add('gs'); root.classList.toggle('gs-game', game); root.style.setProperty('--gs-w', typeof o.width === 'number' ? `${o.width}px` : o.width);
  root.innerHTML = `<div class="gs-m">
    <canvas class="gs-reels" role="img" aria-label="릴 화면"></canvas><img class="gs-cab" alt="" src="${url('cab.webp')}"><span class="gs-neon l"></span><span class="gs-neon r"></span>
    <div class="gs-led" role="status"></div><div class="gs-cheer" hidden></div><div class="gs-tray"></div><img class="gs-btn" alt="" src="${url('btn.webp')}"><span class="gs-glow"></span>
    <div class="gs-arm"><img class="gs-rod" alt="" src="${url('rod.webp')}"><img class="gs-hub" alt="" src="${url('hub.webp')}"><img class="gs-knob" alt="" src="${url('knob.webp')}"></div>
    <button type="button" class="gs-hit" aria-label="돌리기"></button><button type="button" class="gs-pull" aria-label="레버 당기기"></button></div>
    <div class="gs-hud"><div class="gs-row"><div><small>코인</small><b class="gs-coin"></b></div><div class="gs-bet"><button type="button" class="gs-less" aria-label="배팅 줄이기">−</button><span><small>배팅</small><b class="gs-tot"></b></span><button type="button" class="gs-more" aria-label="배팅 늘리기">+</button></div></div>
    <div class="gs-opt"><button type="button" class="gs-auto"></button><button type="button" class="gs-info">당첨표</button><button type="button" class="gs-snd"></button><button type="button" class="gs-fill" hidden>무료 충전</button></div></div>
    <section class="gs-pay" aria-label="당첨표" hidden></section>`;
  const $ = (c) => root.querySelector('.gs-' + c), cv = $('reels'), g = cv.getContext('2d');
  const led = (t) => { $('led').textContent = t; };
  let busy = false, auto = 0, turn = 0, shown = S.coins, dead = false, sheet = null, raf = 0;
  const total = () => BETS[S.bi] * LINES.length;

  /* ── 소리 ── */
  const FX = ['spin', 'lever', 'stop0', 'stop1', 'stop2', 'win', 'big', 'train', 'fan1', 'fan2', 'cheer', 'boom'], buf = {}; let ac, out, loops = [];
  const AC = window.AudioContext || window.webkitAudioContext, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const bytes = (n) => Uint8Array.from(atob(SOUNDS[n]), (c) => c.charCodeAt(0)).buffer;
  // 구형 브라우저까지 고려해 두 가지 방식의 완료 신호를 모두 받습니다
  const decode = (ctx, n) => new Promise((ok, no) => { const p = ctx.decodeAudioData(bytes(n), ok, no); p?.then?.(ok, no); }).then((b) => { buf[n] = b; });
  if (OAC) { const pre = new OAC(1, 1, 44100); FX.forEach((n) => decode(pre, n).catch(() => {})); }
  function wake() { if (!AC) return; if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 지원하지 않는 기기 */ } ac = new AC(); FX.forEach((n) => { if (!buf[n]) decode(ac, n).catch(() => {}); }); const c = ac.createDynamicsCompressor(); out = ac.createGain(); out.connect(c).connect(ac.destination); } out.gain.value = S.snd ? 1 : 0; if (ac.state !== 'running') ac.resume().catch(() => {}); }
  function node(n, vol, pan = 0) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf[n]; v.gain.value = vol; s.connect(v); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(out); } else v.connect(out); return { s, v }; }
  function play(n, vol = 0.8, rate = 1, pan = 0) { if (!ac || !buf[n]) return; const { s } = node(n, vol, pan); s.playbackRate.value = rate; s.start(); }
  /* 축하 소리: 다음 판을 돌리면 자연스럽게 줄어들도록 따로 모아 둡니다 */
  let party = [];
  function cheer(n, vol, delay = 0, rate = 1, pan = 0) { if (!ac || !buf[n]) return; const k = node(n, vol, pan); k.s.playbackRate.value = rate; k.s.start(ac.currentTime + delay); party.push(k); k.s.onended = () => { party = party.filter((x) => x !== k); }; }
  function hush() { party.forEach((k) => { const t = ac.currentTime; k.v.gain.setTargetAtTime(0, t, 0.06); try { k.s.stop(t + 0.4); } catch { /* 이미 멈춤 */ } }); party = []; }
  const sky = o.fireworks === false ? null : makeFireworks($('m'), (s, x) => cheer('boom', 0.2 + s * 0.28, 0, 1.25 - s * 0.4 + Math.random() * 0.15, x * 0.6));
  /** 단계 1: 당첨, 2: 대박(배팅의 5배 이상), 3: 초대박(배팅의 25배 이상) */
  function celebrate(lv) {
    root.classList.add('win'); const b = $('cheer'); b.textContent = ['', '당첨!', '대박!', '초대박!'][lv]; b.hidden = false;
    if (!calm.matches) { sky?.start(lv); b.animate([{ transform: 'scale(.2) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.25) rotate(3deg)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
    if (lv === 1) { cheer('fan1', 0.85); cheer('win', 0.45, 0.15); cheer('cheer', 0.22, 0.9); }
    else { cheer('fan2', 0.95); cheer('cheer', 0.5, 0.25); cheer('big', 0.4, 0.3); if (lv === 3) { cheer('fan1', 0.95, 5.5); cheer('cheer', 0.6, 4.6); cheer('big', 0.45, 5.2); } }
  }

  function startLoops() { stopLoops(); if (!ac || !buf.spin) return;
    loops = [0, 1, 2].map((r) => { const k = node('spin', 0, (r - 1) * 0.35), LOOP = 2.58; k.s.loop = true; k.s.loopStart = 0.25; k.s.loopEnd = 0.25 + LOOP; k.s.playbackRate.value = 0.5; k.s.start(0, 0.3 + r * 0.71); return k; }); }
  const loopSpeed = (r, v) => { const k = loops[r]; if (!k) return; const f = Math.min(1.1, v / SPEED), t = ac.currentTime; k.s.playbackRate.setTargetAtTime(0.5 + 1.15 * f + r * 0.04, t, 0.02); k.v.gain.setTargetAtTime(f < 0.03 ? 0 : 0.12 + 0.26 * f, t, 0.015); };
  function stopLoops() { loops.forEach((k) => { try { k.s.stop(); } catch { /* 이미 멈춤 */ } }); loops = []; }

  /* ── 원통 릴 그리기: 그림을 원통에 감긴 것처럼 휘고, 빠를수록 세로로 번지게 합니다 ── */
  let W = 0, H = 0, rw = 0, gap = 0, cell = 0, R = 0, tex = [], shade = null; const pos = [...S.stops], vel = [0, 0, 0]; let hot = null;
  function build() {
    const d = Math.max(1.5, Math.min(2.5, window.devicePixelRatio || 1)), w = Math.round(cv.offsetWidth * d), h = Math.round(cv.offsetHeight * d); if (!w || !sheet || (w === W && h === H)) return;
    W = cv.width = w; H = cv.height = h; gap = Math.round(W * 0.016); rw = Math.floor((W - gap * 4) / 3); R = H / 2 / Math.sin(0.95); cell = Math.round(2 * 0.95 * R / 3.3);
    tex = strips.map((s, r) => {
      const n = s.length, sharp = document.createElement('canvas'); sharp.width = rw; sharp.height = cell * n; const c = sharp.getContext('2d');
      c.fillStyle = '#fbf3df'; c.fillRect(0, 0, rw, sharp.height);
      c.fillStyle = '#7b55d6'; c.fillRect(rw * 0.025, 0, rw * 0.018, sharp.height); c.fillRect(rw * 0.957, 0, rw * 0.018, sharp.height);
      c.imageSmoothingQuality = 'high'; const z = Math.min(rw * 0.9, cell * 0.93);
      for (let i = 0; i < n; i++) { c.shadowColor = '#3a1d0c88'; c.shadowBlur = z * 0.05; c.shadowOffsetX = z * 0.02; c.shadowOffsetY = z * 0.035; const k = face(at(r, i)); if (typeof k === 'string') { c.shadowColor = 'transparent'; c.fillStyle = '#7d7590'; c.font = `${z * 0.62}px "Song Myung", "Noto Serif KR", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, rw / 2, i * cell + cell * 0.53); } else c.drawImage(sheet, k * 160, 0, 160, 160, (rw - z) / 2, i * cell + (cell - z) / 2, z, z); }
      const blur = [0.2, 0.55].map((L) => { const q = document.createElement('canvas'); q.width = rw; q.height = sharp.height; const k = q.getContext('2d'), N = Math.max(12, Math.round((L * cell) / 2.5));
        for (let i = 0; i < N; i++) { k.globalAlpha = 1 / (i + 1); const y = (i / (N - 1) - 0.5) * L * cell; k.drawImage(sharp, 0, y); k.drawImage(sharp, 0, y + (y > 0 ? -1 : 1) * sharp.height); } return q; });
      return [sharp, ...blur];
    });
    shade = document.createElement('canvas'); shade.width = W; shade.height = H; const c = shade.getContext('2d');
    let G = c.createLinearGradient(0, 0, 0, H); [[0, 0.9], [0.06, 0.66], [0.2, 0.26], [0.38, 0.03], [0.5, 0], [0.64, 0.05], [0.82, 0.34], [0.95, 0.74], [1, 0.92]].forEach(([p, a]) => G.addColorStop(p, `rgba(22,8,40,${a})`)); c.fillStyle = G; c.fillRect(0, 0, W, H);
    for (let r = 0; r < 3; r++) { const x = gap + r * (rw + gap); G = c.createLinearGradient(x, 0, x + rw, 0); [[0, 0.5], [0.07, 0.08], [0.5, 0], [0.93, 0.1], [1, 0.55]].forEach(([p, a]) => G.addColorStop(p, `rgba(22,8,40,${a})`)); c.fillStyle = G; c.fillRect(x, 0, rw, H); }
    G = c.createLinearGradient(0, H * 0.24, 0, H * 0.5); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(0.5, 'rgba(255,255,255,.2)'); G.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = G; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(190,232,255,.07)'; c.beginPath(); c.moveTo(W * 0.08, 0); c.lineTo(W * 0.42, 0); c.lineTo(W * 0.12, H); c.lineTo(-W * 0.2, H); c.fill();
  }
  const rowY = (k) => H / 2 + R * Math.sin((k * cell) / R);          // k: 가운데 줄에서 몇 칸 떨어졌는지
  function draw(t = 0) {
    if (!tex.length) return; g.globalAlpha = 1; g.fillStyle = '#12081d'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 3; r++) {
      const v = Math.abs(vel[r]) / 60, T = tex[r][v < 0.07 ? 0 : v < 0.26 ? 1 : 2], n = T.height, x = gap + r * (rw + gap), st = v < 0.07 ? 1 : 2, mid = (pos[r] + 1.5) * cell;
      for (let y = 0; y < H; y += st) {
        const a = Math.asin((y + st / 2 - H / 2) / R), hh = st / Math.cos(a); let sy = (mid + a * R - hh / 2) % n; if (sy < 0) sy += n; if (sy + hh > n) sy = n - hh;
        g.drawImage(T, 0, sy, rw, hh, x, y, rw, st);
      }
    }
    if (hot) {
      const p = 0.5 + 0.5 * Math.sin(t / 130);
      for (let r = 0; r < 3; r++) for (let y = 0; y < 3; y++) { const a = y === 0 ? 0 : rowY(y - 1.5), b = y === 2 ? H : rowY(y - 0.5), x = gap + r * (rw + gap);
        if (hot.cells.has(r * 3 + y)) { g.globalCompositeOperation = 'lighter'; g.fillStyle = hot.bad ? `rgba(70,120,255,${0.08 + p * 0.2})` : `rgba(255,196,90,${0.1 + p * 0.2})`; } else g.fillStyle = 'rgba(20,6,40,.62)'; g.fillRect(x, a, rw, b - a); g.globalCompositeOperation = 'source-over'; }
      hot.lines.forEach((n) => { const l = LINES[n], X = (r) => gap + r * (rw + gap) + rw / 2, Y = (r) => rowY(l[r] - 1), s = Y(1) - Y(0); g.beginPath(); g.moveTo(0, Y(0) - s * 0.4); [0, 1, 2].forEach((r) => g.lineTo(X(r), Y(r))); g.lineTo(W, Y(2) + (Y(2) - Y(1)) * 0.4); g.lineJoin = 'round'; g.shadowColor = '#22d3ff'; g.shadowBlur = H * 0.04; g.strokeStyle = `rgba(150,240,255,${0.55 + p * 0.4})`; g.lineWidth = H * 0.013; g.stroke(); g.shadowBlur = 0; });
    }
    g.drawImage(shade, 0, 0);
  }
  function pulse(t) { if (dead || !hot) return; draw(t); if (!calm.matches) raf = requestAnimationFrame(pulse); }
  const cool = () => { hot = null; cancelAnimationFrame(raf); root.classList.remove('win'); $('tray').innerHTML = ''; $('cheer').hidden = true; hush(); sky?.stop(); draw(); };

  /* ── 레버와 본체 움직임 ── */
  let arm = 0;
  function setArm(a) { arm = a; const c = Math.cos(a), f = 1 + 0.14 * Math.sin(a), w = $('arm').clientWidth, L = w * 3.974; $('rod').style.transform = `scale(1,${c * L / (w * 320 / 110)})`; $('knob').style.transform = `translateY(${-c * L + w * 0.654}px) scale(${f},${c < 0 ? -f : f})`; }
  const tween = (ms, f) => new Promise((done) => { if (calm.matches) { f(1); done(); return; } const t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)); f(k); if (k < 1 && !dead) requestAnimationFrame(step); else done(); })(t0); });
  const pull = async () => { await tween(230, (k) => setArm(2.15 * k * k * (3 - 2 * k))); };
  const back = () => tween(520, (k) => setArm(2.15 * Math.exp(-6 * k) * Math.cos(k * 9) * (1 - k)));
  const jolt = (p) => { if (!calm.matches) $('m').animate([{ transform: 'none' }, { transform: `translate(${p * 0.4}px,${p}px)` }, { transform: `translate(${-p * 0.3}px,${-p * 0.5}px)` }, { transform: `translateY(${p * 0.2}px)` }, { transform: 'none' }], { duration: 170 }); };

  /* ── 회전: 살짝 뒤로 튕김 → 급가속 → 고속 → 급정지 후 덜컹 ── */
  function roll(to, late) {
    if (calm.matches) { to.forEach((p, r) => { pos[r] = p; vel[r] = 0; }); draw(); play('stop2', 0.6); return wait(250); }
    const ka = 0.1, ta = 0.3, td = 0.17, e = 0.4, back0 = 0.24, over = 0.17;
    const J = to.map((p, r) => { const T = STOPS[r] + (r === 2 ? late : 0), n = strips[r].length, from = pos[r], k = ta / 2 + (T - ka - ta - td) + td * (1 + e) / 2; let D = (((from - p) % n) + n) % n; while ((D + n / 2 + over + back0) / k < SPEED) D += n; return { T, D, from, v: (D + over + back0) / k, done: false }; });
    const trav = (j, t) => {
      if (t <= ka) return -back0 * Math.sin((t / ka) * Math.PI / 2);
      if (t <= ka + ta) return -back0 + j.v * (t - ka) ** 2 / (2 * ta);
      if (t <= j.T - td) return -back0 + j.v * (ta / 2 + t - ka - ta);
      if (t <= j.T) { const q = t - (j.T - td); return j.D + over - (j.v * td * (1 + e) / 2 - (j.v * q - j.v * (1 - e) * q * q / (2 * td))); }
      const q = t - j.T; return j.D + (q > 0.4 ? 0 : over * Math.exp(-13 * q) * Math.cos(q * 34));
    };
    startLoops();
    return new Promise((done) => { const t0 = performance.now(); let last = 0; (function step(now) {
      if (dead) { stopLoops(); return; } const t = Math.max(0, (now - t0) / 1000), dt = Math.max(0.001, t - last);
      J.forEach((j, r) => { const s = trav(j, t); vel[r] = t >= j.T ? 0 : (s - trav(j, Math.max(0, t - Math.min(dt, 0.02)))) / Math.min(dt, 0.02); pos[r] = j.from - s;
        if (!j.done) loopSpeed(r, Math.abs(vel[r])); if (t >= j.T && !j.done) { j.done = true; loopSpeed(r, 0); play('stop' + r, 0.95, 1 - r * 0.03, (r - 1) * 0.35); jolt(2 + r * 0.6); if (r === 1 && late) led(game ? '하나만 더…!' : '막차가 오고 있습니다…'); } });
      last = t; draw(now); if (t < J[2].T + 0.42) requestAnimationFrame(step); else { to.forEach((p, r) => { pos[r] = p; vel[r] = 0; }); stopLoops(); draw(now); done(); }
    })(t0); });
  }
  function drop(n) { const b = $('tray'); for (let i = 0; i < n; i++) { const c = document.createElement('i'), x = 4 + Math.random() * 78, y = 30 + Math.random() * 30; c.style.cssText = `background-size:${faceCount * 100}% 100%;background-position:${(game ? COIN_AT : SHEET.indexOf('F')) / (faceCount - 1) * 100}% 0;left:${x}%;top:${y}%;background-image:url("${url('symbols.webp')}");transform:rotate(${Math.random() * 360}deg) scaleY(.62)`; b.append(c); if (!calm.matches) c.animate([{ transform: `translateY(-420%) rotate(${Math.random() * 900}deg)`, opacity: 1, easing: 'ease-in' }, { transform: `translateY(0) rotate(40deg) scaleY(.62)`, offset: 0.7 }, { transform: `translateY(-35%) rotate(20deg) scaleY(.7)`, offset: 0.84 }, {}], { duration: 420, delay: i * (n > 12 ? 70 : 90), fill: 'backwards' }); } }
  async function count(to) { const a = shown; await tween(Math.min(1100, 350 + (to - a)), (k) => { shown = Math.round(a + (to - a) * k); $('coin').textContent = fmt(shown); }); shown = to; }

  function paint() {
    $('coin').textContent = fmt(shown); $('tot').textContent = S.free ? '무료' : fmt(total()); const lock = busy || auto > 0 || S.free > 0;
    $('less').disabled = lock || S.bi === 0; $('more').disabled = lock || S.bi === BETS.length - 1; $('hit').disabled = $('pull').disabled = busy;
    $('auto').textContent = auto ? `멈추기 ${auto}` : '자동 10회'; $('auto').disabled = !auto && lock; $('snd').textContent = S.snd ? '소리 켜짐' : '소리 꺼짐'; $('snd').setAttribute('aria-pressed', S.snd);
    $('fill').hidden = !o.refill || busy || S.free > 0 || S.coins >= total(); $('info').hidden = !$('fill').hidden; root.classList.toggle('busy', busy);
  }
  async function spin() {
    if (busy || dead || !tex.length) return; turn++; wake(); cool(); const free = S.free > 0, cost = total();
    if (!free && S.coins < cost) { auto = 0; led('코인이 부족합니다'); paint(); return; }
    busy = true; paint(); let stops; const pulled = pull(); play('lever', 0.8);
    try { [stops] = await Promise.all([o.requestStops({ bet: free ? 0 : cost, free }), pulled]); } catch { await pulled; back(); busy = false; auto = 0; led('연결에 실패했습니다'); paint(); return; }
    if (dead) return; let lv = 0; const J = judge(stops), pay = J.x * BETS[S.bi] * (free ? FREE_X : 1), bonus = !free && J.train;
    // 결과를 먼저 저장하므로 도중에 새로고침해도 코인이 어긋나지 않습니다
    if (free) { S.free--; S.freeWin += pay; } else { S.coins -= cost; if (auto) auto--; }
    shown = S.coins; S.coins += pay; S.stops = stops; if (bonus) { S.free = FREE; S.freeWin = 0; } save();
    $('coin').textContent = fmt(shown); led(free ? `무료 ${S.free}회 남음, 당첨 ${FREE_X}배` : '행운을 빕니다'); if (auto) $('auto').textContent = `멈추기 ${auto}`;
    back(); root.classList.add('spin'); const late = !free && J.grid[0].includes('M') && J.grid[1].includes('M') ? 1.2 : 0; await roll(stops, late); root.classList.remove('spin'); if (dead) return;
    if (J.wins.length) {
      hot = { lines: J.wins.map((w) => w.n), cells: new Set(J.wins.flatMap((w) => LINES[w.n].map((y, r) => r * 3 + y))) }; const times = pay / cost, top = J.wins.reduce((a, b) => (b.v > a.v ? b : a));
      lv = times >= 25 ? 3 : times >= 5 ? 2 : 1; raf = requestAnimationFrame(pulse); led(lv > 1 ? `${lv > 2 ? '초대박' : '대박'}! ${fmt(pay)} 코인` : `${SYMBOLS[top.b][0]} ${fmt(pay)} 코인`);
      celebrate(lv); drop([0, 7, 22, 30][lv]); await count(S.coins);
    } else if (!bonus) led(free ? '다음 회전으로 갑니다' : '아쉽습니다, 한 번 더!');
    if (bonus) { await wait(lv ? PARTY[lv] : 100); cancelAnimationFrame(raf); hot = { lines: [], cells: new Set(J.grid.map((c, r) => r * 3 + c.indexOf('M'))) }; raf = requestAnimationFrame(pulse); led(`막차 도착! 무료 ${FREE}회`); celebrate(1); $('cheer').textContent = '막차 도착!'; cheer('train', 0.9, 0.2); await wait(3000); }
    if (free && !S.free) { await wait(lv ? PARTY[lv] : 500); led(`무료 회전 합계 ${fmt(S.freeWin)}`); if (auto) await wait(1500); }
    if (dead) return; busy = false; paint(); o.onChange(S.coins); o.onResult({ stops, win: pay, bet: free ? 0 : cost, coins: S.coins, freeLeft: S.free });
    if (S.free || auto) { const n = ++turn; await wait(lv && !(free && !S.free) ? PARTY[lv] : 350); if (n !== turn) return; if ((S.free || auto) && !busy && !dead) spin(); }
  }

  /* 게임 모드: 칸에 한 번 설 때마다 한 번만 돌아요 (repeat 를 켜면 오락실처럼 몇 번이고 돌려요) */
  let played = false;
  async function spinGame() {
    if ((played && !o.repeat) || busy || dead || !tex.length) return;
    if (o.canPlay && !o.canPlay()) return;
    if (o.repeat) { cancelAnimationFrame(raf); hot = null; root.classList.remove('dread'); }
    played = busy = true; wake(); cool(); root.classList.add('busy'); $('hit').disabled = $('pull').disabled = true;
    const res = o.play(), kind = res.prize.kind, stops = res.reels.map((k, r) => { const c = strips[r].flatMap((x, i) => (x === k ? [i - 1] : [])); return c[rnd(c.length)]; });
    const pulled = pull(); play('lever', 0.8); led('행운을 빌어요'); await pulled; if (dead) return; back(); root.classList.add('spin');
    await roll(stops, res.reels[0] === res.reels[1] && res.reels[0] !== 'miss' ? 1.1 : 0); root.classList.remove('spin'); if (dead) return; busy = false;
    if (kind === 'miss') led('꽝! 다음 기회에');
    else {
      const all = res.reels.every((k) => k === kind); hot = { lines: all ? [0] : [], cells: new Set(res.reels.flatMap((k, r) => (k === kind ? [r * 3 + 1] : []))), bad: kind === 'reaper' }; raf = requestAnimationFrame(pulse); if (calm.matches) draw(0);
      if (kind === 'reaper') { root.classList.add('dread'); led('저승사자가 다가와요'); cheer('train', 0.7, 0, 0.6); cheer('lever', 0.5, 0.15, 0.5); }
      else { led(res.prize.jackpot ? '대박이에요!' : '당첨이에요!'); celebrate(res.prize.jackpot ? 2 : 1); drop(res.prize.jackpot ? 22 : 7); }
    }
    if (o.repeat) { root.classList.remove('busy'); $('hit').disabled = $('pull').disabled = false; }
    o.onDone?.(res);
  }

  function info() {
    const ic = (c) => `<i style="background-image:url('${url('symbols.webp')}');background-position:${SHEET.indexOf(c) / 7 * 100}% 0"></i>`, q = odds();
    $('pay').innerHTML = `<header>당첨표<button type="button" aria-label="닫기">×</button></header>${Object.entries(SYMBOLS).map(([c, [n, v]]) => `<div>${ic(c)}<span>${n}${c === 'D' ? ', 막차를 뺀 모든 그림을 대신함' : ''}</span><b>${fmt(v * BETS[S.bi])}</b></div>`).join('')}<div>${ic('M')}<span>막차, 릴마다 하나씩 셋</span><b>무료 ${FREE}회</b></div><p>가로 세 줄과 대각선 두 줄에서 같은 그림 셋이 맞으면 당첨입니다. 무료 회전의 당첨은 ${FREE_X}배입니다.</p><p>이론 환급률 ${q.rtp}%, 당첨 확률 ${q.hit}%</p><p>가상 코인 전용이며 현금이나 상품으로 바꿀 수 없습니다.</p>`;
    $('pay').hidden = false; $('pay').querySelector('button').onclick = close; $('pay').querySelector('button').focus();
  }
  const close = () => { $('pay').hidden = true; $('info').focus(); };
  root.onkeydown = (e) => { if (e.key === 'Escape' && !$('pay').hidden) close(); };
  $('hit').onclick = $('pull').onclick = game ? spinGame : spin; $('info').onclick = info;
  $('less').onclick = () => { S.bi--; cool(); save(); paint(); }; $('more').onclick = () => { S.bi++; cool(); save(); paint(); };
  $('auto').onclick = () => { if (auto) { auto = 0; paint(); } else { auto = 10; paint(); spin(); } };
  $('snd').onclick = () => { S.snd = !S.snd; wake(); save(); $('snd').textContent = S.snd ? '소리 켜짐' : '소리 꺼짐'; $('snd').setAttribute('aria-pressed', S.snd); if (S.snd) play('win', 0.9); };
  $('fill').onclick = () => { S.coins = shown = o.refill; save(); led(`${fmt(o.refill)} 코인 충전`); paint(); o.onChange(S.coins); };
  const hide = () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); }; document.addEventListener('visibilitychange', hide);
  const ro = new ResizeObserver(() => { build(); draw(); setArm(arm); }); ro.observe(root);
  const im = new Image(); im.onload = () => { if (dead) return; sheet = im; build(); draw(); o.onReady?.(); }; im.onerror = () => o.onError?.(); im.src = url('symbols.webp');
  led(game ? '레버를 당겨 보세요' : S.free ? `무료 ${S.free}회 남음` : '막차 셋이면 무료 회전'); paint(); setArm(0);

  return { spin: game ? spinGame : spin, getCoins: () => S.coins, setCoins(n) { S.coins = n; if (!busy) { shown = n; paint(); } save(); }, setWidth(w) { root.style.setProperty('--gs-w', `${w}px`); },
    destroy() { if (busy) o.onChange(S.coins); sky?.destroy(); dead = true; auto = 0; stopLoops(); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', hide); ac?.close().catch(() => {}); root.innerHTML = ''; root.classList.remove('gs', 'gs-game', 'dread', 'spin', 'win', 'busy'); } };
}

let cache;
/** 모든 경우의 수를 계산한 이론 환급률과 당첨 확률(%) */
export function odds() {
  if (cache) return cache; let sum = 0, hit = 0, tr = 0, n = 0; const [a, b, c] = STRIPS.map((s) => s.length);
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) { const r = judge([i, j, k]); n++; sum += r.x; if (r.x) hit++; if (r.train) tr++; }
  cache = { rtp: ((sum / n / LINES.length) * (1 + (tr / n) * FREE * FREE_X) * 100).toFixed(1), hit: ((hit / n) * 100).toFixed(1) }; return cache;
}
