import { useEffect, useRef, useState } from 'react';
import { SLOT_SYMBOLS } from '../game/engine.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import './SlotMachine.css'; // 판 위 슬롯·꽝 칸 모양
import './slot/ghost-slot.css';
import './slot/slot-modal.css';

// 행운 슬롯: 실사 슬롯머신의 레버나 빨간 버튼을 누르면 릴 세 개가 차례로 멈춰요.
// 결과와 상품은 엔진(spinSlot)이 정하고, 기계(slot/ghost-slot.js)는 그 결과에 맞춰 돌기만 해요.
const BASE = `${import.meta.env.BASE_URL}slot/`;
const KEYS = ['talisman', 'ticket', 'dokkaebi', 'pouch', 'reaper']; // slot/symbols.webp 의 그림 순서
const TABLE = [['pouch', '보물 점수', '셋 +3 · 둘 +1'], ['dokkaebi', '도우미 카드', '셋 2장 · 둘 1장'], ['talisman', '부적', '셋 +5 · 둘 +2'], ['ticket', '승차권', '셋 +6 · 둘 +2'], ['reaper', '저승사자', '둘부터 다가와요']];
const muted = () => { try { return localStorage.getItem('ghost-subway-muted') === '1'; } catch { return false; } };
const titleOf = (p) => (p.kind === 'miss' ? '꽝!' : p.kind === 'reaper' ? '앗, 저승사자!' : p.jackpot ? '대박!' : '당첨!');

export default function SlotMachine({ spin, close, table = TABLE, closeLabel = '판으로 돌아가기' }) {
  const [done, setDone] = useState(null);      // { reels, prize }
  const [spinning, setSpinning] = useState(false);
  const [broken, setBroken] = useState(false); // 기계를 못 불러오면 버튼으로 결과만 보여 줘요 (게임이 막히지 않게)
  const box = useRef(null);
  const spinRef = useRef(spin);
  useEffect(() => { spinRef.current = spin; });

  useEffect(() => {
    let api; let off = false; const el = document.createElement('div');
    box.current.append(el);
    import('./slot/ghost-slot.js').then(({ mountGhostSlot }) => {
      if (off) return;
      api = mountGhostSlot(el, {
        base: BASE, width: 'min(300px, 40svh)', sound: !muted(),
        play: () => { setSpinning(true); buzz('dice'); return spinRef.current(); },
        onDone: (r) => {
          const k = r.prize.kind;
          if (k === 'reaper') { sfx.bad(); buzz('bad'); } else if (k === 'miss') sfx.miss(); else buzz(r.prize.jackpot ? 'caught' : 'hit');
          setDone(r);
        },
        onError: () => { if (!off) setBroken(true); },
      });
    }).catch(() => { if (!off) setBroken(true); });
    return () => { off = true; api?.destroy(); el.remove(); };
  }, []);

  const plain = () => { sfx.unlock?.(); sfx.whoosh(); const r = spinRef.current(); setSpinning(true); setDone(r); };
  const p = done?.prize;
  return (
    <div className="modal-body lucky">
      <p className="kicker good">행운 슬롯</p>
      <h2>{done ? titleOf(p) : spinning ? '돌아가는 중…' : '레버를 당겨 보세요'}</h2>
      <div className="lucky-machine" ref={box} hidden={broken} />
      <p className="lucky-result" role="status" aria-live="polite">
        {done ? p.text : '같은 그림 셋이면 대박, 둘이면 상품이에요.'}
        {done && <span className="sr-only"> (나온 그림: {done.reels.map((k) => SLOT_SYMBOLS[k].name).join(', ')})</span>}
      </p>
      {done ? (
        <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={close}>{closeLabel}</button></div>
      ) : (
        <>
          {broken && <div className="modal-actions"><button type="button" className="btn btn-hot btn-big" onClick={plain}>레버 당기기</button></div>}
          <ul className="lucky-table" aria-label="상품표">
            {table.map(([k, name, text]) => (
              <li key={k} className={k === 'reaper' ? 'bad' : undefined}>
                <i aria-hidden="true" style={{ backgroundImage: `url("${BASE}symbols.webp")`, backgroundPosition: `${KEYS.indexOf(k) * 20}% 0` }} />
                <span>{name}<small>{text}</small></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
