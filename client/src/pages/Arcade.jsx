import { useEffect, useRef, useState } from 'react';
import { ARCADE, SYMBOL_NAME, spinArcade } from '../game/arcade.js';
import { TOOLS } from '../game/tools.js';
import { TOOL_IMG } from '../lib/toolImages.js';
import { applyArcade, freeSpinReady, getState, useStore } from '../lib/store.js';
import { celebrate } from '../lib/celebrate.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import '../components/slot/ghost-slot.css';
import '../components/slot/slot-modal.css';
import './Madang.css';

const BASE = `${import.meta.env.BASE_URL}slot/`;
const FACE = ['talisman', 'ticket', 'dokkaebi', 'pouch', 'reaper']; // slot/symbols.webp 의 그림 순서
const TABLE = [
  ['pouch', '복주머니 셋 = 잭팟', '누적 잭팟 + 건 엽전 ×30~70 보너스 + 퇴마 도구 (많이 걸수록 더 많이)'],
  ['dokkaebi', '도깨비 셋', `×${ARCADE.three.dokkaebi} + 금줄 (100판은 2개)`],
  ['talisman', '부적 셋', `×${ARCADE.three.talisman}`],
  ['ticket', '승차권 셋', `×${ARCADE.three.ticket}`],
  ['pouch', '복주머니 둘', `×${ARCADE.two.pouch}`],
  ['dokkaebi', '도깨비 둘', `×${ARCADE.two.dokkaebi}`],
  ['talisman', '부적·승차권 둘', `×${ARCADE.two.talisman}`],
  ['reaper', '저승사자 둘', '꽝'],
];
const muted = () => { try { return localStorage.getItem('ghost-subway-muted') === '1'; } catch { return false; } };

/** 도깨비 오락실: 퇴마 엽전을 걸고 돌리는 슬롯머신 */
export default function Arcade() {
  const coins = useStore((s) => s.coins || 0);
  const arcade = useStore((s) => s.arcade || null);
  const free = useStore(freeSpinReady);
  const [bet, setBet] = useState(ARCADE.bets[0]);
  const [last, setLast] = useState(null); const [win, setWin] = useState(null); const [broken, setBroken] = useState(false); const [busy, setBusy] = useState(false);
  const box = useRef(null); const cfg = useRef({ bet, free });
  cfg.current = { bet, free };
  const pool = arcade?.pool ?? ARCADE.seed;
  const can = free || coins >= bet;
  // 지금 잭팟이 터지면 받는 것 (고른 판 기준)
  const nextBet = free ? ARCADE.freeBet : bet;
  const preview = { coins: pool + Math.round(nextBet * ARCADE.feed) + nextBet * (ARCADE.jackpotBonus[nextBet] || 30), tools: ARCADE.jackpotTools[nextBet] || ['sinkal'] };
  const toolText = (list) => Object.entries(list.reduce((a, k) => ({ ...a, [k]: (a[k] || 0) + 1 }), {})).map(([k, n]) => `${TOOLS[k].name}${n > 1 ? ` ${n}개` : ''}`).join(' · ');

  // 한 판: 엽전을 먼저 빼고(무료 회전은 빼지 않아요) 결과를 바로 저장해요. 기계는 그 결과에 맞춰 돌기만 해요
  const play = () => {
    const { bet: b, free: f } = cfg.current; const s = getState();
    const r = spinArcade({ coins: s.coins || 0, pool: s.arcade?.pool ?? ARCADE.seed }, b, { free: f });
    applyArcade(r, { free: f });
    setBusy(true); setLast(null); setWin(null);
    return { reels: r.reels, prize: { ...r.prize, result: r } };
  };
  const playRef = useRef(play); playRef.current = play;
  const finish = (res) => {
    const p = res.prize; setBusy(false); setLast(p);
    if (p.kind === 'reaper') { sfx.bad(); buzz('bad'); } else if (!p.coins) sfx.miss();
    else { buzz(p.jackpot ? 'caught' : 'hit'); if (p.jackpot) { setWin(p); celebrate({ rarity: 'legend', title: p.grade ? `${p.grade}!` : '대박!', subtitle: p.text }); } }
  };
  const finishRef = useRef(finish); finishRef.current = finish;

  useEffect(() => {
    let api; let off = false; const el = document.createElement('div'); box.current.append(el);
    import('../components/slot/ghost-slot.js').then(({ mountGhostSlot }) => {
      if (off) return;
      api = mountGhostSlot(el, { base: BASE, width: 'min(340px, 46svh)', sound: !muted(), repeat: true, canPlay: () => { const s = getState(); return freeSpinReady(s) || (s.coins || 0) >= cfg.current.bet; }, play: () => playRef.current(), onDone: (r) => finishRef.current(r), onError: () => { if (!off) setBroken(true); } });
    }).catch(() => { if (!off) setBroken(true); });
    return () => { off = true; api?.destroy(); el.remove(); };
  }, []);
  const plain = () => { sfx.unlock?.(); sfx.whoosh(); const r = play(); setTimeout(() => finish(r), 600); };

  return (
    <main className="arcade sec">
      <div className="sec-head"><h2>도깨비<br />오락실</h2><p>놀이 마당에서 번 <b>퇴마 엽전</b>을 걸고 실사 슬롯머신을 돌려요. <b>복주머니 셋</b>이 나오면 잭팟! 쌓여 있던 누적 잭팟에 건 엽전만큼 커지는 보너스까지 받고, 가장 센 퇴마 도구 <b>신칼</b>(결계 두 겹을 먼저 쳐 줘요)도 받아요. 🪙100 판에서 터지면 보상이 가장 커요. 진짜 돈은 쓰지 않아요.</p></div>
      <div className="ac-top">
        <div className="md-wallet"><span>내 퇴마 엽전</span><b>🪙 {coins.toLocaleString()}</b><a className="btn btn-ghost" href="#/madang">놀이 마당에서 벌기</a></div>
        <div className="ac-pool" aria-live="polite"><small>누적 잭팟</small><b>🪙 {pool.toLocaleString()}</b><span>한 판마다 건 엽전의 {Math.round(ARCADE.feed * 100)}%가 쌓여요</span></div>
      </div>
      <div className="ac-main">
        <div className="ac-machine">
          <div className="lucky-machine" ref={box} hidden={broken} />
          {!can && !busy && <div className="ac-block" role="note"><b>엽전이 모자라요</b><span>놀이 마당에서 미션을 하고 오세요.</span><a className="btn btn-hot" href="#/madang">놀이 마당</a></div>}
          {broken && <button type="button" className="btn btn-hot btn-big" disabled={!can || busy} onClick={plain}>레버 당기기</button>}
        </div>
        <aside className="ac-side">
          <div className="ac-bets" role="group" aria-label="걸 엽전">
            <p>한 판에 걸 엽전 {free && <em className="ac-free">오늘 무료 1판!</em>}</p>
            {ARCADE.bets.map((b) => <button key={b} type="button" className={b === bet ? 'on' : ''} aria-pressed={b === bet} disabled={busy} onClick={() => setBet(b)}>🪙 {b}</button>)}
            <small>{free ? `다음 판은 공짜예요 (🪙 ${ARCADE.freeBet} 판으로 돌아가요). 레버나 빨간 버튼을 누르세요.` : `레버나 빨간 버튼을 누르면 🪙 ${bet}을 내고 돌아가요.`}</small>
            <p className="ac-preview">지금 잭팟이 터지면 <b>🪙 {preview.coins.toLocaleString()}</b> + {toolText(preview.tools)}{preview.coins >= 3000 ? ` + 신칼 ${preview.coins >= 10000 ? 2 : 1}개 더 (${preview.coins >= 10000 ? '초대박' : '대박'} 잭팟)` : ''}</p>
          </div>
          {last && <p className={`ac-last${last.coins ? ' good' : ' bad'}`} role="status">{last.text}</p>}
          <ul className="ac-table" aria-label="상품표">
            {TABLE.map(([k, name, text], i) => (
              <li key={i} className={k === 'reaper' ? 'bad' : i === 0 ? 'jack' : undefined}>
                <i aria-hidden="true" style={{ backgroundImage: `url("${BASE}symbols.webp")`, backgroundPosition: `${FACE.indexOf(k) * 20}% 0` }} />
                <span>{name}<small>{text}</small></span>
              </li>
            ))}
          </ul>
          <p className="ac-stat">돌린 판 {arcade?.spins || 0} · 잭팟 {arcade?.jackpots || 0}번 · 한 판 최고 🪙 {(arcade?.best || 0).toLocaleString()}</p>
          <p className="ac-note">많이 걸수록 잭팟 보너스 배수가 커져요(10판 ×30 · 30판 ×40 · 50판 ×50 · 100판 ×70). 그래도 평균으로 보면 건 엽전의 90~94%를 돌려받아서, 오래 하면 조금씩 잃어요. 엽전은 놀이 마당 미션으로 버는 게 기본이에요.</p>
        </aside>
      </div>
      {win && (
        <div className="sheet-back fixed" onClick={(e) => { if (e.target === e.currentTarget) setWin(null); }}>
          <div className="sheet ac-win" role="dialog" aria-modal="true" aria-label={win.grade || '대박'}>
            <div className="modal-body">
              <p className="kicker good">{win.grade ? `🎉 ${win.grade} 🎉` : '대박!'}</p>
              <h2>🪙 {win.coins.toLocaleString()} 엽전</h2>
              {win.grade && <p className="ac-win-sum">누적 잭팟 {win.pool.toLocaleString()} + 보너스 {win.bonus.toLocaleString()} (🪙{win.result.bet} 판 ×{ARCADE.jackpotBonus[win.result.bet]})</p>}
              {Object.entries(win.tools.reduce((a, k) => ({ ...a, [k]: (a[k] || 0) + 1 }), {})).map(([t, n]) => <div key={t} className="ac-tool"><img src={TOOL_IMG[t]} alt="" /><span><b>{TOOLS[t].name}{n > 1 ? ` ×${n}` : ''}</b> 받았어요!<small>{TOOLS[t].desc}</small></span></div>)}
              <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={() => setWin(null)}>좋아요!</button><a className="btn btn-ghost" href="#/shop">내 퇴마 도구 보기</a></div>
            </div>
          </div>
        </div>
      )}
      <p className="sr-only">{last ? `나온 그림: ${last.result?.reels?.map((k) => SYMBOL_NAME[k]).join(', ')}` : ''}</p>
    </main>
  );
}
