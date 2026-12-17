import { useEffect, useState } from 'react';
import MiniGame from '../components/MiniGame.jsx';
import { FOLK, FOLK_KEYS, MINI_COIN, DAILY_FOLK_WINS, ALLOWANCE, STARTER_COINS, playCost } from '../game/folk.js';
import { MINIS } from '../game/minigames.js';
import { allowanceReady, claimAllowance, folkWinsToday, grantStarter, payFolk, rewardFolk, useStore } from '../lib/store.js';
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
  ...FOLK_KEYS.map((k) => ({ key: k, name: FOLK[k].name, desc: FOLK[k].desc, coin: FOLK[k].reward, cost: playCost(k), folk: true })),
  ...Object.keys(MINI_COIN).map((k) => ({ key: k, name: MINIS[k].name, desc: MINIS[k].desc, coin: MINI_COIN[k], cost: playCost(k) })),
];

/** 놀이 마당: 전통 놀이 미션으로 퇴마 엽전을 벌어요 */
export default function Madang() {
  const coins = useStore((s) => s.coins || 0);
  const st = useStore((s) => s);
  const [open, setOpen] = useState(null); const [toast, setToast] = useState(null);
  // 처음 온 퇴마사에게 엽전 30개
  useEffect(() => { const got = grantStarter(STARTER_COINS); if (got) setToast({ text: `처음 오셨군요! 도깨비가 도전 밑천으로 엽전 ${got}개를 줬어요.` }); }, []);
  const allowance = allowanceReady(st, ALLOWANCE.below);
  function start(m) {
    sfx.unlock(); setToast(null);
    const practice = folkWinsToday(st, m.key) >= DAILY_FOLK_WINS; // 오늘 상을 다 받았으면 연습(무료)
    if (!practice) {
      try { payFolk(m.cost); } catch (e) { sfx.wrong(); setToast({ text: `${e.message} ${allowance ? '위의 도깨비 용돈을 받아 보세요.' : '노름판 놀이(🪙2)부터 해 보거나 내일 용돈을 받아요.'}`, bad: true }); return; }
    }
    setOpen({ ...m, practice });
  }
  function done(m, win) {
    setOpen(null);
    if (m.practice) { setToast({ text: win ? `${m.name} 연습 성공! (오늘 상은 다 받았어요)` : `${m.name} 연습 실패`, bad: !win }); return; }
    if (!win) { setToast({ text: `${m.name} 미션 실패! 낸 엽전 ${m.cost}개는 도깨비 차지예요. 다시 도전해 보세요.`, bad: true }); return; }
    const got = rewardFolk(m.key, m.coin, DAILY_FOLK_WINS);
    sfx.good();
    setToast(got ? { text: `${m.name} 성공! 퇴마 엽전 +${got}` } : { text: `${m.name} 성공! 오늘은 이 놀이 상을 다 받았어요 (하루 ${DAILY_FOLK_WINS}번). 다른 놀이를 해 보세요.` });
  }
  return (
    <main className="madang sec">
      <div className="sec-head"><h2>도깨비<br />놀이 마당</h2><p>딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기로 도깨비와 겨뤄요. 미션에 성공하면 <b>퇴마 엽전</b>을 받고, 엽전으로 <a href="#/shop">퇴마 상점</a>에서 방울·소금·금줄 같은 도구를 사서 원귀를 쉽게 잡을 수 있어요.</p></div>
      <div className="md-wallet"><span>내 퇴마 엽전</span><b>🪙 {coins.toLocaleString()}</b>
        {allowance && <button type="button" className="btn btn-hot" onClick={() => { const g = claimAllowance(ALLOWANCE.coins, ALLOWANCE.below); if (g) { sfx.good(); setToast({ text: `도깨비 용돈 엽전 ${g}개를 받았어요! (엽전이 ${ALLOWANCE.below}개보다 적을 때 하루 한 번)` }); } }}>도깨비 용돈 +{ALLOWANCE.coins}</button>}
        <a className="btn btn-ghost" href="#/shop">퇴마 상점 가기</a></div>
      <p className="md-rule">도전할 때 엽전 2~5개를 내요. 성공하면 상으로 더 많이 돌려받고, 실패하면 낸 엽전은 도깨비 차지예요. 오늘 상을 다 받은 놀이는 엽전 없이 연습할 수 있어요.</p>
      {toast && <p className={`md-toast${toast.bad ? ' bad' : ''}`} role="status">{toast.text}</p>}
      <ul className="md-grid">
        {LIST.map((m) => {
          const n = folkWinsToday(st, m.key); const practice = n >= DAILY_FOLK_WINS; const short = !practice && coins < m.cost;
          return (
            <li key={m.key}>
              <button type="button" className={`md-card${short ? ' short' : ''}`} onClick={() => start(m)} aria-label={`${m.name}, ${practice ? '연습 무료' : `도전 엽전 ${m.cost}개`}, 성공하면 엽전 ${m.coin}개`}>
                <span className={`md-cost${practice ? ' free' : ''}`}>{practice ? '연습 무료' : `도전 🪙 ${m.cost}`}</span>
                <span className="md-pic"><img src={IMG[m.key]} alt="" loading="lazy" /></span>
                <b>{m.name}</b><small>{m.desc}</small>
                <span className="md-foot"><i>성공 🪙 +{m.coin}</i><em>오늘 {Math.min(n, DAILY_FOLK_WINS)}/{DAILY_FOLK_WINS}</em></span>
              </button>
            </li>
          );
        })}
      </ul>
      {open && (
        <div className="sheet-back fixed">
          <div className="sheet sheet-mini" role="dialog" aria-modal="true" aria-label={open.name}>
            <MiniGame game={open.key} place={open.practice ? '놀이 마당 · 연습' : `놀이 마당 · 도전 🪙${open.cost}`} prize={open.practice ? { win: '연습이라 상은 없어요', lose: '연습이라 엽전은 그대로예요' } : { win: `퇴마 엽전 +${open.coin}`, lose: `낸 엽전 ${open.cost}개는 도깨비 차지` }} onDone={(win) => done(open, win)} skipLabel={open.practice ? '그만하기' : '그만두기 (낸 엽전은 돌려받지 않아요)'} onSkip={() => { setOpen(null); if (!open.practice) setToast({ text: `${open.name} 도전을 그만뒀어요. 낸 엽전 ${open.cost}개는 돌려받지 못해요.`, bad: true }); }} />
          </div>
        </div>
      )}
    </main>
  );
}
