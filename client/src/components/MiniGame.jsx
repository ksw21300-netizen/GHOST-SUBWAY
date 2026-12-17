import { useEffect, useRef, useState } from 'react';
import { MINIS, RPS, RPS_NAME, rpsPick, rpsResult, holjjakRoll, holjjakWin, isOdd, yabawiShuffle, yabawiSlots } from '../game/minigames.js';
import { ghostImg } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import ROCK from '../assets/minigames/rock.webp';
import PAPER from '../assets/minigames/paper.webp';
import SCISSORS from '../assets/minigames/scissors.webp';
import FIST from '../assets/minigames/fist.webp';
import STONE from '../assets/minigames/stone.webp';
import BOWL from '../assets/minigames/bowl.webp';
import BEAD from '../assets/minigames/bead.webp';
import { FOLK } from '../game/folk.js';
import { Ddakji, Gonggi, Jegi, Mukjjippa, Tuho, Biseok, Paengi } from './FolkGames.jsx';
import './MiniGame.css';

const FOLK_VIEW = { ddakji: Ddakji, gonggi: Gonggi, jegi: Jegi, mukjjippa: Mukjjippa, tuho: Tuho, biseok: Biseok, paengi: Paengi };

const HAND = { rock: ROCK, paper: PAPER, scissors: SCISSORS };
const DEALER = 'g049'; // 노름판을 차린 도깨비
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 도깨비 노름판 미니게임. 끝나면 onDone(win) 을 불러요.
 * game: 'rps' | 'holjjak' | 'yabawi', prize: { win, lose } 상 문구, place: 어디서 열렸는지
 */
export default function MiniGame({ game, prize, place, onDone, onSkip, skipLabel = '그냥 지나가기' }) {
  const [result, setResult] = useState(null); // null | 'win' | 'lose'
  const [say, setSay] = useState(GREET[game]);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const end = (win) => {
    if (!alive.current) return;
    setResult(win ? 'win' : 'lose'); setSay(win ? '허허, 내가 졌구먼. 옜다, 가져가거라!' : '히히, 내가 이겼다! 부적 한 장은 내 거야.');
    if (win) { sfx.win(); buzz('caught'); } else { sfx.lose(); buzz('miss'); }
  };
  const m = MINIS[game] || FOLK[game]; const Folk = FOLK_VIEW[game];
  return (
    <div className={`mini mini-${game}`}>
      <div className="mini-head">
        <img className="mini-dealer" src={ghostImg(DEALER, true)} alt="" />
        <div><p className="kicker good">{place} · {Folk ? '도깨비 놀이 마당' : '도깨비 노름판'}</p><h2>{m.name}</h2><p className="mini-say">“{say}”</p></div>
      </div>
      <div className="mini-table">
        {game === 'rps' && <Rps alive={alive} setSay={setSay} onEnd={end} locked={!!result} />}
        {game === 'holjjak' && <Holjjak alive={alive} setSay={setSay} onEnd={end} locked={!!result} />}
        {game === 'yabawi' && <Yabawi alive={alive} setSay={setSay} onEnd={end} locked={!!result} />}
        {Folk && <Folk alive={alive} setSay={setSay} onEnd={end} locked={!!result} />}
      </div>
      {result ? (
        <div className={`mini-result ${result}`}>
          <b>{result === 'win' ? '이겼어요!' : '졌어요'}</b><span>{result === 'win' ? prize.win : prize.lose}</span>
          <button type="button" className="btn btn-hot" onClick={() => onDone(result === 'win')}>확인</button>
        </div>
      ) : (
        <p className="mini-rule">{m.desc} 이기면 <b>{prize.win}</b>, 지면 <b>{prize.lose}</b>.{onSkip && <> <button type="button" className="linkish" onClick={onSkip}>{skipLabel}</button></>}</p>
      )}
    </div>
  );
}

const GREET = {
  rps: '이 도깨비랑 가위바위보 한 판 붙어 보겠느냐?',
  holjjak: '내 주먹 속 바둑돌, 홀이냐 짝이냐?',
  yabawi: '여의주가 든 그릇을 찾으면 큰 상을 주마. 눈 크게 떠라!',
  ddakji: '내 왕딱지를 뒤집어 보거라. 어림없지!',
  gonggi: '공깃돌 다섯 알, 손이 눈보다 빨라야 한다.',
  jegi: '제기를 열 번 차 올리면 엽전을 주마.',
  mukjjippa: '묵찌빠 한 판! 공격이 되면 같은 손을 내게 만들어라.',
  tuho: '항아리에 화살 세 개를 넣어 보거라.',
  biseok: '저 비석을 넘어뜨리면 네가 이긴 거다.',
  paengi: '팽이를 10초 동안 돌려 보거라. 살살, 꾸준히!',
};

function Rps({ alive, setSay, onEnd, locked }) {
  const [phase, setPhase] = useState('pick'); // pick → shake → show
  const [mine, setMine] = useState(null); const [theirs, setTheirs] = useState(null); const [call, setCall] = useState('');
  async function play(k) {
    if (phase !== 'pick' || locked) return;
    sfx.unlock(); setMine(k); setTheirs(null); setPhase('shake');
    for (const w of ['가위!', '바위!', '보!']) { setCall(w); sfx.tap(); buzz('dice'); await sleep(430); if (!alive.current) return; }
    const t = rpsPick(); setTheirs(t); setPhase('show'); sfx.reveal();
    const r = rpsResult(k, t);
    if (r === 'draw') { setSay(`비겼다! ${RPS_NAME[t]}끼리구먼. 다시 한 번!`); setCall('비겼어요!'); await sleep(1300); if (!alive.current) return; setPhase('pick'); setCall(''); setMine(null); return; }
    setCall(r === 'win' ? '이겼다!' : '졌다…');
    await sleep(500); onEnd(r === 'win');
  }
  const shaking = phase === 'shake';
  return (
    <div className="rps">
      <div className={`rps-hand them${shaking ? ' shaking' : ''}`}><img src={HAND[theirs || 'rock']} alt={theirs ? `도깨비: ${RPS_NAME[theirs]}` : '도깨비의 손'} /></div>
      <div className="rps-call" aria-live="polite">{call}</div>
      {phase === 'pick' ? (
        <div className="rps-pick" role="group" aria-label="낼 손 고르기">
          {RPS.map((k) => <button key={k} type="button" disabled={locked} onClick={() => play(k)}><img src={HAND[k]} alt="" /><b>{RPS_NAME[k]}</b></button>)}
        </div>
      ) : (
        <div className={`rps-hand me${shaking ? ' shaking' : ''}`}><img src={HAND[shaking ? 'rock' : mine]} alt={`나: ${RPS_NAME[mine]}`} /></div>
      )}
    </div>
  );
}

// 바둑돌을 손바닥 위에 흩어 놓을 자리 (겹치지 않게 미리 정해 둔 9곳)
const SPOTS = [[50, 50], [32, 40], [68, 42], [40, 66], [62, 66], [24, 60], [76, 62], [50, 28], [50, 78]];
function Holjjak({ alive, setSay, onEnd, locked }) {
  const [n, setN] = useState(null); const [guess, setGuess] = useState(null); const [open, setOpen] = useState(false);
  async function play(g) {
    if (guess || locked) return;
    sfx.unlock(); setGuess(g); const k = holjjakRoll();
    setSay(g === 'odd' ? '홀이라… 어디 보자!' : '짝이라… 어디 보자!'); sfx.shake(); buzz('near');
    await sleep(1100); if (!alive.current) return;
    setN(k); setOpen(true); sfx.reveal();
    await sleep(900); if (!alive.current) return;
    setSay(`바둑돌 ${k}개, ${isOdd(k) ? '홀' : '짝'}이로구나!`);
    await sleep(500); onEnd(holjjakWin(g, k));
  }
  return (
    <div className="hol">
      <div className={`hol-fist${guess && !open ? ' shaking' : ''}${open ? ' opened' : ''}`}><img src={FIST} alt="바둑돌을 쥔 도깨비 주먹" /></div>
      <div className={`hol-stones${open ? ' on' : ''}`} aria-label={open ? `바둑돌 ${n}개` : undefined}>
        {open && SPOTS.slice(0, n).map(([x, y], i) => <img key={i} src={STONE} alt="" style={{ left: `${x}%`, top: `${y}%`, '--d': `${i * 70}ms`, '--r': `${(i * 47) % 360}deg` }} />)}
        {open && <b className="hol-count">{n}개 · {isOdd(n) ? '홀' : '짝'}</b>}
      </div>
      {!guess && (
        <div className="hol-pick" role="group" aria-label="홀짝 고르기">
          <button type="button" disabled={locked} onClick={() => play('odd')}><b>홀</b><small>1·3·5·7·9개</small></button>
          <button type="button" disabled={locked} onClick={() => play('even')}><b>짝</b><small>2·4·6·8개</small></button>
        </div>
      )}
    </div>
  );
}

function Yabawi({ alive, setSay, onEnd, locked }) {
  const [phase, setPhase] = useState('ready'); // ready → peek → shuffle → pick → reveal
  const [start] = useState(() => Math.floor(Math.random() * 3));
  const [swaps] = useState(() => yabawiShuffle(8));
  const [step, setStep] = useState(0); const [speed, setSpeed] = useState(420);
  const [picked, setPicked] = useState(null);
  const slots = yabawiSlots(swaps, step); // 그릇 id → 지금 자리
  const beadCup = start; // 여의주는 처음 자리의 그릇 안에 있어요
  async function begin() {
    if (phase !== 'ready') return;
    sfx.unlock(); setPhase('peek'); setSay('여의주는 여기 있다. 잘 봐 둬라!'); sfx.reveal();
    await sleep(1400); if (!alive.current) return;
    setPhase('shuffle'); setSay('자, 섞는다!');
    for (let i = 1; i <= swaps.length; i += 1) {
      const ms = Math.max(200, 460 - i * 32); setSpeed(ms); setStep(i); sfx.whoosh();
      await sleep(ms + 60); if (!alive.current) return;
    }
    setPhase('pick'); setSay('어느 그릇이냐? 하나만 골라라.');
  }
  async function choose(cup) {
    if (phase !== 'pick' || locked) return;
    setPicked(cup); setPhase('reveal'); sfx.flip();
    await sleep(900); if (!alive.current) return;
    const win = cup === beadCup;
    if (!win) setSay(`땡! 여의주는 ${['왼쪽', '가운데', '오른쪽'][slots[beadCup]]} 그릇이었지.`);
    await sleep(500); onEnd(win);
  }
  const lifted = (cup) => phase === 'peek' ? cup === beadCup : phase === 'reveal' && (cup === picked || cup === beadCup);
  return (
    <div className="yab">
      <div className="yab-row" style={{ '--sp': `${speed}ms` }}>
        {[0, 1, 2].map((cup) => (
          <button key={cup} type="button" className={`yab-cup${lifted(cup) ? ' up' : ''}${phase === 'pick' ? ' can' : ''}${picked === cup ? ' chosen' : ''}`}
            style={{ left: `${slots[cup] * 33.33 + 16.66}%` }} disabled={phase !== 'pick' || locked} onClick={() => choose(cup)}
            aria-label={`${['왼쪽', '가운데', '오른쪽'][slots[cup]]} 그릇`}>
            {cup === beadCup && <img className="yab-bead" src={BEAD} alt="" />}
            <img className="yab-bowl" src={BOWL} alt="" />
          </button>
        ))}
      </div>
      {phase === 'ready' && <button type="button" className="btn btn-hot yab-go" onClick={begin}>판 열기</button>}
      {phase === 'shuffle' && <p className="yab-note">눈을 떼지 마세요… {step}/{swaps.length}</p>}
    </div>
  );
}

