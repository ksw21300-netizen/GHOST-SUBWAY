import { useEffect, useRef, useState } from 'react';
import { SLOT_SYMBOLS } from '../game/engine.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import './SlotMachine.css';

// 행운 슬롯: 레버를 당기면 릴 세 개가 차례로 멈춰요. 결과는 엔진(spinSlot)이 정하고, 화면은 그 결과에 맞춰 돌기만 해요.
export const SLOT_FACE = { talisman: '🧧', ticket: '🎫', dokkaebi: '👹', pouch: '💰', reaper: '💀', miss: '꽝' };
const KEYS = Object.keys(SLOT_SYMBOLS);
const STRIP = 18; // 멈추기 전에 지나가는 그림 수
const STOP_MS = [1100, 1650, 2200];
const reduce = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Reel({ result, spinning, delay, index }) {
  // 지나가는 그림: 무작위 그림 몇 개 + 마지막에 결과
  const [strip, setStrip] = useState(() => [KEYS[index % KEYS.length]]);
  useEffect(() => {
    if (!result) return;
    setStrip([...Array.from({ length: STRIP }, (_, i) => KEYS[(i * 7 + index * 3) % KEYS.length]), result]);
  }, [result, index]);
  const run = spinning && strip.length > 1;
  return (
    <div className="sl-window" aria-hidden="true">
      <div className={`sl-strip${run ? ' run' : ''}`} style={{ '--n': strip.length - 1, '--ms': `${delay}ms` }}>
        {strip.map((k, i) => <span key={i} className={`sl-sym s-${k}`}>{SLOT_FACE[k]}</span>)}
      </div>
    </div>
  );
}

export default function SlotMachine({ spin, close }) {
  const [res, setRes] = useState(null);   // { reels, prize }
  const [stopped, setStopped] = useState(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const pull = () => {
    if (res) return;
    sfx.unlock?.(); sfx.whoosh(); buzz('dice');
    const r = spin();
    setRes(r);
    const fast = reduce();
    STOP_MS.forEach((ms, i) => {
      timers.current.push(setTimeout(() => {
        setStopped(i + 1); sfx.tap();
        if (i === 2) {
          const k = r.prize.kind;
          if (k === 'reaper') { sfx.bad(); buzz('bad'); } else if (k === 'miss') sfx.miss(); else { sfx.good(); buzz(r.prize.jackpot ? 'caught' : 'hit'); }
        }
      }, fast ? 80 * (i + 1) : ms));
    });
  };

  const done = stopped >= 3;
  const p = res?.prize;
  const tone = !done ? '' : p.kind === 'reaper' ? 'bad' : p.kind === 'miss' ? 'miss' : p.jackpot ? 'jackpot' : 'win';
  return (
    <div className="modal-body sl">
      <p className="kicker good">행운 슬롯</p>
      <h2>{done ? (p.jackpot && p.kind !== 'reaper' ? '대박!' : p.kind === 'miss' ? '꽝!' : p.kind === 'reaper' ? '앗, 저승사자!' : '당첨!') : '레버를 당겨 보세요'}</h2>
      <div className={`sl-cabinet ${tone}`}>
        <div className="sl-lights" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
        <div className="sl-reels">
          {[0, 1, 2].map((i) => <Reel key={i} index={i} result={res?.reels[i]} spinning={!!res} delay={reduce() ? 80 * (i + 1) : STOP_MS[i]} />)}
        </div>
        <div className="sl-line" aria-hidden="true" />
      </div>
      <p className="sl-result" role="status" aria-live="polite">
        {done ? p.text : res ? '돌아가는 중…' : '같은 그림 셋이면 대박, 둘이면 상품이에요.'}
        {done && <span className="sr-only"> (나온 그림: {res.reels.map((k) => SLOT_SYMBOLS[k].name).join(', ')})</span>}
      </p>
      <ul className="sl-table" aria-label="상품표">
        <li><b>{SLOT_FACE.pouch}</b> 복주머니 <small>셋 보물 +3 · 둘 +1</small></li>
        <li><b>{SLOT_FACE.dokkaebi}</b> 도깨비 <small>셋 도우미 2장 · 둘 1장</small></li>
        <li><b>{SLOT_FACE.talisman}</b> 부적 <small>셋 +5 · 둘 +2</small></li>
        <li><b>{SLOT_FACE.ticket}</b> 승차권 <small>셋 +6 · 둘 +2</small></li>
        <li className="bad"><b>{SLOT_FACE.reaper}</b> 저승사자 <small>둘 이상이면 다가와요</small></li>
      </ul>
      <div className="modal-actions">
        {!res && <button type="button" className="btn btn-hot btn-big" onClick={pull}>레버 당기기</button>}
        {done && <button type="button" className="btn btn-hot" onClick={close}>판으로 돌아가기</button>}
      </div>
    </div>
  );
}
