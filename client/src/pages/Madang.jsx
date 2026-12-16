import { useState } from 'react';
import MiniGame from '../components/MiniGame.jsx';
import { FOLK, FOLK_KEYS, MINI_COIN, DAILY_FOLK_WINS } from '../game/folk.js';
import { MINIS } from '../game/minigames.js';
import { folkWinsToday, rewardFolk, useStore } from '../lib/store.js';
import { sfx } from '../lib/sound.js';
import RED from '../assets/folk/ddakji_red.webp';
import GONG from '../assets/folk/gonggi.webp';
import JEGI from '../assets/folk/jegi.webp';
import POT from '../assets/folk/tuho_pot.webp';
import SLAB from '../assets/folk/biseok.webp';
import TOP from '../assets/folk/paengi.webp';
import PAPER from '../assets/minigames/paper.webp';
import ROCK from '../assets/minigames/rock.webp';
import FIST from '../assets/minigames/fist.webp';
import BOWL from '../assets/minigames/bowl.webp';
import './Madang.css';

const IMG = { ddakji: RED, gonggi: GONG, jegi: JEGI, mukjjippa: PAPER, tuho: POT, biseok: SLAB, paengi: TOP, rps: ROCK, holjjak: FIST, yabawi: BOWL };
const LIST = [
  ...FOLK_KEYS.map((k) => ({ key: k, name: FOLK[k].name, desc: FOLK[k].desc, coin: FOLK[k].reward, folk: true })),
  ...Object.keys(MINI_COIN).map((k) => ({ key: k, name: MINIS[k].name, desc: MINIS[k].desc, coin: MINI_COIN[k] })),
];

/** 놀이 마당: 전통 놀이 미션으로 퇴마 엽전을 벌어요 */
export default function Madang() {
  const coins = useStore((s) => s.coins || 0);
  const st = useStore((s) => s);
  const [open, setOpen] = useState(null); const [toast, setToast] = useState(null);
  function done(m, win) {
    setOpen(null);
    if (!win) { setToast({ text: `${m.name} 미션 실패! 다시 도전해 보세요.`, bad: true }); return; }
    const got = rewardFolk(m.key, m.coin, DAILY_FOLK_WINS);
    sfx.good();
    setToast(got ? { text: `${m.name} 성공! 퇴마 엽전 +${got}` } : { text: `${m.name} 성공! 오늘은 이 놀이 상을 다 받았어요 (하루 ${DAILY_FOLK_WINS}번). 다른 놀이를 해 보세요.` });
  }
  return (
    <main className="madang sec">
      <div className="sec-head"><h2>도깨비<br />놀이 마당</h2><p>딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기로 도깨비와 겨뤄요. 미션에 성공하면 <b>퇴마 엽전</b>을 받고, 엽전으로 <a href="#/shop">퇴마 상점</a>에서 방울·소금·금줄 같은 도구를 사서 원귀를 쉽게 잡을 수 있어요.</p></div>
      <div className="md-wallet"><span>내 퇴마 엽전</span><b>🪙 {coins.toLocaleString()}</b><a className="btn btn-hot" href="#/shop">퇴마 상점 가기</a></div>
      {toast && <p className={`md-toast${toast.bad ? ' bad' : ''}`} role="status">{toast.text}</p>}
      <ul className="md-grid">
        {LIST.map((m) => {
          const n = folkWinsToday(st, m.key);
          return (
            <li key={m.key}>
              <button type="button" className="md-card" onClick={() => { sfx.unlock(); setToast(null); setOpen(m); }}>
                <span className="md-pic"><img src={IMG[m.key]} alt="" loading="lazy" /></span>
                <b>{m.name}</b><small>{m.desc}</small>
                <span className="md-foot"><i>성공 🪙 +{m.coin}</i><em>오늘 {Math.min(n, DAILY_FOLK_WINS)}/{DAILY_FOLK_WINS}</em></span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && (
        <div className="sheet-back fixed" onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <div className="sheet sheet-mini" role="dialog" aria-modal="true" aria-label={open.name}>
            <MiniGame game={open.key} place="놀이 마당" prize={{ win: `퇴마 엽전 +${open.coin}`, lose: '엽전은 그대로, 다시 도전할 수 있어요' }} onDone={(win) => done(open, win)} onSkip={() => setOpen(null)} />
          </div>
        </div>
      )}
    </main>
  );
}
