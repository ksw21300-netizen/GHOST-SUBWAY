// 효과음: 소리 파일 없이 브라우저(Web Audio)로 직접 만듭니다
const KEY = 'ghost-subway-muted';
let ctx = null;
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();
const listeners = new Set();

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    /* 저장 못 해도 괜찮아요 */
  }
  listeners.forEach((fn) => fn(muted));
}

export function onMuteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio() {
  if (muted) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, { dur = 0.12, type = 'sine', gain = 0.12, at = 0, slide = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const notes = (list, step = 0.1, opts = {}) => list.forEach((f, i) => tone(f, { ...opts, at: i * step }));

// 잡음(심벌·작은북)
function noise({ at = 0, dur = 0.2, gain = 0.2, freq = 6000, q = 0.7, type = 'highpass' } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  const len = Math.ceil(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// 금관악기 같은 소리: 톱니파 두 개를 살짝 어긋나게 + 부드럽게 깎기
function brass(freq, { at = 0, dur = 0.3, gain = 0.07 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(gain, t + 0.04);
  out.gain.setValueAtTime(gain, t + dur * 0.7);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(900, t);
  lp.frequency.linearRampToValueAtTime(3200, t + 0.08);
  lp.connect(out).connect(ac.destination);
  [-6, 6].forEach((detune) => {
    const o = ac.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = freq;
    o.detune.value = detune;
    const vib = ac.createOscillator();
    const vibGain = ac.createGain();
    vib.frequency.value = 5.5;
    vibGain.gain.value = dur > 0.5 ? 4 : 0;
    vib.connect(vibGain).connect(o.detune);
    o.connect(lp);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.05);
    vib.stop(t + dur + 0.05);
  });
}

/** 퇴치 팡파르: 작은북 → 따-따-따-따단! → 심벌 → 반짝 */
function fanfare(rarity = 'common') {
  if (!audio()) return;
  for (let i = 0; i < 10; i += 1) noise({ at: i * 0.045, dur: 0.05, gain: 0.04 + i * 0.012, freq: 2500, type: 'bandpass', q: 0.8 });
  const G4 = 392;
  const C5 = 523.25;
  const E5 = 659.25;
  const G5 = 783.99;
  const C6 = 1046.5;
  [0.5, 0.64, 0.78].forEach((at) => brass(G4, { at, dur: 0.12 }));
  brass(C5, { at: 0.92, dur: 0.22 });
  [C5, E5, G5, 261.63].forEach((f) => brass(f, { at: 1.16, dur: 1.25, gain: 0.06 }));
  noise({ at: 1.16, dur: 1.4, gain: 0.12, freq: 5000 });
  // 마지막에 반짝
  [C6, 1318.5, 1568, 2093].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.25, gain: 0.07, at: 2.0 + i * 0.07 }));
  if (rarity === 'legend') {
    [E5, G5, C6].forEach((f) => brass(f, { at: 2.4, dur: 1.1, gain: 0.05 }));
    noise({ at: 2.4, dur: 1.2, gain: 0.1, freq: 6000 });
  }
}


// ── 퇴치단 전용 소리 ──
function drone({ at = 0, dur = 1.6, freq = 55, gain = 0.09 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(gain, t + 0.25);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  lp.connect(out).connect(ac.destination);
  [1, 1.5, 2.01].forEach((m, i) => {
    const o = ac.createOscillator();
    o.type = i ? 'sine' : 'sawtooth';
    o.frequency.setValueAtTime(freq * m, t);
    o.frequency.linearRampToValueAtTime(freq * m * 0.94, t + dur);
    o.connect(lp);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}
function bell(freq, { at = 0, dur = 1.4, gain = 0.08 } = {}) {
  [1, 2.76, 5.4].forEach((m, i) => tone(freq * m, { at, dur: dur / (i + 1), type: 'sine', gain: gain / (i + 1) }));
}

// 느리게 차오르는 화음 (악마의 부적 오로라 음악)
function pad(freq, { at = 0, dur = 2, gain = 0.04, type = 'triangle', detune = 7 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + at;
  for (const d of [-detune, 0, detune]) {
    const osc = ac.createOscillator(); const g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.detune.setValueAtTime(d, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.05);
  }
}

/** 악마의 부적: 오로라가 피어오르며 흐르는 5초짜리 신비로운 음악 (직접 만든 화음) */
function aurora() {
  // 화음 진행: Am → F → C → G 위로 반짝이는 아르페지오
  const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 261.6, 329.6], [196, 246.9, 293.7]];
  chords.forEach((c, i) => c.forEach((f) => pad(f, { at: i * 1.1, dur: 1.9, gain: 0.035 })));
  pad(55, { at: 0, dur: 5, gain: 0.05, type: 'sine', detune: 3 });
  const arp = [880, 1047, 1319, 1760, 1319, 1047, 1175, 1397, 1760, 2093, 1760, 1397, 1568, 1976, 2349, 2637];
  arp.forEach((f, i) => bell(f, { at: 0.15 + i * 0.27, dur: 1.1, gain: 0.025 }));
  noise({ at: 0, dur: 2.6, gain: 0.05, freq: 5200, type: 'bandpass', q: 0.3 });
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: 4.2 + i * 0.06, dur: 0.9, type: 'triangle', gain: 0.05 }));
}

/** 지옥의 문: 땅이 울리며 거대한 쇠문이 끼익 열리는 4초짜리 소리 (직접 만든 소리) */
function hellgate() {
  pad(36.7, { at: 0, dur: 4.2, gain: 0.09, type: 'sawtooth', detune: 8 });
  pad(55, { at: 0.3, dur: 3.8, gain: 0.06, type: 'sine', detune: 4 });
  for (let i = 0; i < 6; i += 1) noise({ at: i * 0.5, dur: 0.6, gain: 0.07 + i * 0.012, freq: 140, type: 'lowpass', q: 0.8 });
  // 녹슨 경첩이 끼익
  tone(310, { at: 1.1, dur: 1.6, type: 'sawtooth', gain: 0.025, slide: 0.55 });
  tone(470, { at: 1.4, dur: 1.2, type: 'square', gain: 0.012, slide: 0.7 });
  // 문이 열리며 불길이 확
  noise({ at: 2.6, dur: 1.6, gain: 0.16, freq: 900, type: 'bandpass', q: 0.4 });
  [146.8, 174.6, 207.7].forEach((f) => brass(f, { at: 2.8, dur: 1.4, gain: 0.05 }));
}
/** 대마왕의 괴성 */
function roar() {
  tone(120, { dur: 1.4, type: 'sawtooth', gain: 0.09, slide: 0.45 });
  tone(183, { dur: 1.2, type: 'sawtooth', gain: 0.05, slide: 0.5 });
  noise({ dur: 1.3, gain: 0.14, freq: 500, type: 'bandpass', q: 0.5 });
}

// ─── 보스 결투 ───
const duel = {
  slash: () => { noise({ dur: 0.18, gain: 0.14, freq: 2600, type: 'bandpass', q: 0.8 }); tone(900, { dur: 0.12, type: 'sawtooth', gain: 0.03, slide: 0.4 }); },
  hit: (crit) => { tone(crit ? 220 : 160, { dur: 0.12, type: 'square', gain: crit ? 0.08 : 0.05, slide: 0.5 }); noise({ dur: 0.08, gain: 0.08, freq: 700, type: 'lowpass' }); if (crit) bell(880, { gain: 0.05, dur: 0.6 }); },
  blocked: () => tone(600, { dur: 0.08, type: 'triangle', gain: 0.05, slide: 0.7 }),
  warn: () => { tone(330, { dur: 0.16, type: 'square', gain: 0.04 }); tone(330, { at: 0.2, dur: 0.16, type: 'square', gain: 0.04 }); },
  ouch: () => { tone(110, { dur: 0.35, type: 'sawtooth', gain: 0.09, slide: 0.5 }); noise({ dur: 0.3, gain: 0.12, freq: 400, type: 'lowpass' }); },
  parry: () => { bell(1175, { gain: 0.09, dur: 0.9 }); tone(1568, { at: 0.05, dur: 0.3, type: 'triangle', gain: 0.05 }); },
  break: () => { noise({ dur: 0.5, gain: 0.18, freq: 300, type: 'lowpass' }); tone(70, { dur: 0.5, type: 'sawtooth', gain: 0.08, slide: 0.5 }); },
  heal: () => notes([392, 523], 0.08, { type: 'sine', gain: 0.04 }),
};

export const sfx = {
  aurora,
  hellgate,
  roar,
  duel,
  dice: () => { for (let i = 0; i < 9; i += 1) noise({ at: i * 0.07 + Math.random() * 0.03, dur: 0.05, gain: 0.12, freq: 1800 + Math.random() * 1500, type: 'bandpass', q: 3 }); },
  step: () => tone(520 + Math.random() * 80, { dur: 0.06, type: 'triangle', gain: 0.06 }),
  land: () => { tone(180, { dur: 0.25, type: 'sine', gain: 0.12, slide: 0.6 }); noise({ dur: 0.12, gain: 0.05, freq: 900, type: 'lowpass' }); },
  apparition: () => { drone({ dur: 2.2 }); noise({ at: 0.2, dur: 1.6, gain: 0.05, freq: 3200, type: 'bandpass', q: 0.4 }); tone(1480, { at: 0.6, dur: 0.9, type: 'sine', gain: 0.02, slide: 0.7 }); },
  whoosh: () => noise({ dur: 0.35, gain: 0.16, freq: 1200, type: 'bandpass', q: 0.6 }),
  seal: (n = 1) => { bell(392 * (1 + n * 0.25), { gain: 0.09 }); noise({ dur: 0.3, gain: 0.08, freq: 6000 }); },
  miss: () => { tone(300, { dur: 0.25, type: 'sawtooth', gain: 0.04, slide: 0.5 }); noise({ dur: 0.25, gain: 0.05, freq: 600, type: 'lowpass' }); },
  bad: () => drone({ dur: 1.0, freq: 46, gain: 0.08 }),
  good: () => notes([659, 880, 1175], 0.08, { type: 'triangle', dur: 0.2 }),
  bell: () => bell(523, { gain: 0.07 }),

  tap: () => tone(660, { dur: 0.05, type: 'triangle', gain: 0.08 }),
  flip: () => tone(420, { dur: 0.09, type: 'triangle', slide: 1.6, gain: 0.08 }),
  match: () => notes([784, 1047], 0.08, { type: 'triangle' }),
  wrong: () => tone(220, { dur: 0.18, type: 'sawtooth', gain: 0.05, slide: 0.8 }),
  pop: () => tone(880, { dur: 0.08, type: 'square', gain: 0.05, slide: 1.5 }),
  reveal: () => notes([523, 659, 784], 0.07, { type: 'triangle' }),
  win: () => notes([523, 659, 784, 1047], 0.11, { type: 'triangle', dur: 0.18 }),
  lose: () => notes([392, 330, 262], 0.15, { type: 'sine', dur: 0.22 }),
  legend: () => notes([523, 659, 784, 1047, 1319, 1568], 0.08, { type: 'triangle', dur: 0.25, gain: 0.1 }),
  badge: () => notes([988, 1319], 0.09, { type: 'sine', dur: 0.2 }),
  shake: () => tone(140, { dur: 0.5, type: 'sawtooth', gain: 0.03, slide: 1.4 }),
  fanfare,
  /** 소리가 막힌 브라우저를 위해, 버튼을 누를 때 한 번 불러 두면 이후 소리가 잘 나요 */
  unlock: () => audio()
};
