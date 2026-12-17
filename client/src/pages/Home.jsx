import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import InstallButton from '../components/InstallButton.jsx';
import HomeTheater from '../components/HomeTheater.jsx';
import GHOSTS from '../data/ghosts.json';
import { TILES, getBoard } from '../game/board.js';
import Board, { B } from '../components/Board.jsx';
import Embers from '../components/Embers.jsx';
import BloodText from '../components/BloodText.jsx';
import GhostCard, { RLABEL } from '../components/GhostCard.jsx';
import GhostDetail from '../components/GhostDetail.jsx';
import Modal from '../components/Modal.jsx';
import { IconDice, IconPin, IconVibe, Talisman } from '../components/Icons.jsx';
import { ghostImg, media, go } from '../lib/route.js';
import { useStore } from '../lib/store.js';

const FEATURED = ['강림차사', '창귀', '백화륜', '자유로 귀신', '대영차', '염라대왕'];

function useVertical() {
  const [v, setV] = useState(() => window.innerWidth < window.innerHeight);
  useEffect(() => { const f = () => setV(window.innerWidth < window.innerHeight); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return v;
}

function Hero({ onTrailer }) {
  const vertical = useVertical();
  const titleRef = useRef(null);
  useEffect(() => {
    const el = titleRef.current; if (!el) return;
    // 글씨가 흐려지지 않게 움직임을 정수 px 로만 (소수점 이동은 글씨를 뭉개요)
    const f = (e) => { const x = Math.round((e.clientX / window.innerWidth - .5) * 10); const y = Math.round((e.clientY / window.innerHeight - .5) * 6); el.style.transform = `translate(${x}px, ${y}px)`; };
    window.addEventListener('pointermove', f); return () => window.removeEventListener('pointermove', f);
  }, []);
  const src = vertical ? media('hero_m.mp4') : media('hero.mp4');
  return (
    <section className="hero" aria-label="Ghost Subway 소개">
      <video key={src} className="hero-video" src={src} poster={media(vertical ? 'hero_m_poster.jpg' : 'hero_poster.jpg')} autoPlay muted loop playsInline aria-hidden="true" />
      <div className="hero-tint" />
      <Embers />
      <div className="hero-inner">
        <p className="hero-kicker">고스트 서브웨이 · 서울 지하철 귀신 사냥</p>
        <h1 className="hero-title" ref={titleRef}>Ghost Subway<span>전 노선, 자정 이후</span></h1>
        <p className="hero-lead">막차가 끊긴 뒤 서울 지하철에는 다른 승객이 탄다. 주사위를 던져 역에 내리고, 휴대폰이 떨리면 고개를 들어라. 부적을 던져 결계를 쳐라.</p>
        <div className="hero-cta">
          <button type="button" className="btn btn-hot btn-big" onClick={() => go('/lines')}>게임 시작</button>
          <a className="btn btn-ghost btn-big" href="#cast" onClick={(e) => { e.preventDefault(); document.getElementById('cast')?.scrollIntoView({ behavior: 'smooth' }); }}>출몰 귀신 보기</a>
          <InstallButton className="btn btn-ghost btn-install" />
        </div>
      </div>
      <button type="button" className="trailer" onClick={onTrailer}>
        <span className="trailer-thumb"><img src={media('trailer_poster.jpg')} alt="" /><span className="trailer-play"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 L20 12 L7 20 Z" fill="#fff" /></svg></span></span>
        <p>예고편 보기</p><small>{GHOSTS.length}종 원귀 · 보드게임 3종</small>
      </button>
      <div className="scroll-cue" aria-hidden="true" />
      <div className="marquee" aria-hidden="true"><div>막차가 끊긴 뒤, 지하철에는 다른 승객이 탄다 <b>✦</b> 휴대폰이 떨리면 고개를 들어라 <b>✦</b> 부적을 던져 결계를 쳐라 <b>✦</b> 서울 17개 노선, 마흔세 개의 역 <b>✦</b></div></div>
    </section>
  );
}

function Cast({ onOpen }) {
  const rows = FEATURED.map((n) => GHOSTS.find((g) => g.catalogName === n)).filter(Boolean);
  const listRef = useRef(null);
  useEffect(() => {
    const f = () => listRef.current?.querySelectorAll('.cast-pic').forEach((el) => {
      const r = el.getBoundingClientRect(); const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      el.style.setProperty('--py', `${Math.max(-10, Math.min(10, -p * 14)).toFixed(1)}%`);
    });
    f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f);
  }, []);
  return (
    <section className="sec cast" id="cast">
      <div className="sec-head"><h2>오늘 밤<br /><span className="glow-m">출몰</span> 원귀</h2><p>역마다 상주하는 원귀가 있고, 어느 역에서든 불쑥 나타나는 떠돌이도 있어요. 사진을 누르면 전해지는 이야기를 볼 수 있어요.</p></div>
      <div className="cast-list" ref={listRef}>
        {rows.map((g) => {
          const at = TILES.find((t) => t.ghost === g.code);
          return (
            <article key={g.code} className={`cast-row r-${g.rarity}`}>
              <button type="button" className="cast-pic" onClick={() => onOpen(g)} aria-label={`${g.name} 이야기 보기`} style={{ padding: 0, border: 0 }}><img src={ghostImg(g.code)} alt="" loading="lazy" /></button>
              <div className="cast-text">
                {at && <span className="where"><IconPin size={16} /> {at.name}역</span>}
                <span className="rar">{RLABEL[g.rarity]}</span>
                <h3>{g.name}</h3>
                <p>{g.what}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** 화면에 보이면 소리 없이 저절로 재생되는 큰 영상 칸 (소리 켜기 버튼) */
function FilmSection({ id, file, title, desc, meta, label, className = '' }) {
  const ref = useRef(null);
  const [sound, setSound] = useState(false);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.35 });
    io.observe(v); return () => io.disconnect();
  }, []);
  return (
    <section className={`sec film ${className}`} aria-labelledby={id}>
      <div className="sec-head"><h2 id={id}>{title}</h2><p>{desc}</p></div>
      <div className="film-frame">
        <video ref={ref} src={media(`films/${file}.mp4`)} poster={media(`films/${file}.jpg`)} muted={!sound} loop playsInline preload="metadata" aria-label={label} />
        <div className="film-bar">
          <button type="button" className="btn btn-ghost" onClick={() => { setSound((x) => !x); ref.current?.play().catch(() => {}); }} aria-pressed={sound}>{sound ? '소리 끄기' : '소리 켜고 보기'}</button>
          <span>{meta}</span>
        </div>
      </div>
    </section>
  );
}

const Film = () => (
  <FilmSection id="film-h" file="exorcist_five" label="퇴마사와 다섯 요괴 영상" meta="1분 19초 · 퇴마사와 다섯 요괴"
    title={<>퇴치의<br /><span className="glow-m">순간</span></>}
    desc="원귀가 깨어나면 휴대폰이 떨리고, 부적을 던지는 순간 결계가 터져요. 비 내리는 한옥 골목과 깊은 숲에서 퇴마사가 부적과 칼로 다섯 요괴를 차례로 물리쳐요." />
);

// 퇴마단 영상관 바로 아래: 블랙탄 포메 타니의 15초 혈투
const TaniFilm = () => (
  <FilmSection id="tani-h" file="tani_vs_monster" className="tani" label="타니 대 괴물 혈투 영상" meta="15초 · 퇴마단 타니 대 괴물 혈투"
    title={<>타니 대<br /><span className="accent">괴물 혈투</span></>}
    desc="안개 낀 돌다리 아래, 퇴마단의 블랙탄 포메라니안 타니가 홀로 괴물들과 맞서요. 번개 눈을 번뜩이며 몸을 날리는 15초의 혈투!" />
);

const MODES = [
  { href: '#/lines', tag: '대표 게임', t: '노선별 귀신 마블', d: '노선표에서 노선을 골라 그 노선의 역 52칸 판을 돌며 AI 퇴마사와 원귀(보물)를 먼저 모으는 대결이에요. 원귀가 모자란 칸은 꽝, 행운 슬롯에서는 슬롯머신을 돌려요. 역에 내리면 진동과 함께 원귀가 깨어나고, AR 카메라로 부적을 던져 잡아요. 저승사자가 뒤를 쫓고, 전 노선 순환판에서는 환승 지름길로 판을 가로질러요.', code: '강림차사', c: 'var(--magenta)' },
  { href: '#/yut', tag: '전통 보드게임', t: '윷놀이 귀신판', d: '윷가락 네 개를 던져 말 네 개를 먼저 들여보내면 이겨요. 구미호·아랑·처녀귀신 같은 여자 귀신이 붙은 자리에 서면 포획전이 벌어지고, 성격이 다른 AI 퇴마사가 상대로 나와요.', code: '구미호', c: 'var(--gold)' },
  { href: '#/ladder', tag: '파티 게임', t: '이무기 사다리', d: '100칸 판에서 승천 사다리를 타고 오르고, 이무기에게 물리면 미끄러져요. AI 퇴마사 1~3명과 겨루며, 원귀 칸에서는 잡을수록 앞으로 더 갈 수 있어요.', code: '교룡', c: 'var(--cyan)' },
  { href: '#/ar-test', tag: '바로 체험', t: 'AR 포획 시험장', d: '판 없이 카메라·진동·부적 던지기만 바로 해 봐요. 휴대폰에서 https 주소로 열면 진짜 카메라가 켜져요.', code: '홍콩할매귀신', c: 'var(--jade)' },
];
export function Modes() {
  return (
    <section className="sec modes" id="modes" aria-labelledby="modes-h">
      <div className="sec-head"><h2 id="modes-h">게임<br />고르기</h2><p>같은 원귀 도감을 공유하는 보드게임 세 가지와 시험장이에요. 어느 게임에서 잡아도 도감에 함께 쌓여요.</p></div>
      <div className="mode-grid">
        {MODES.map((m) => {
          const g = GHOSTS.find((x) => x.catalogName === m.code || x.name === m.code);
          return (
            <a key={m.href} className="mode" href={m.href} style={{ '--mc': m.c }}>
              {g && <img src={ghostImg(g.code)} alt="" loading="lazy" />}
              <span className="mode-body"><small>{m.tag}</small><b>{m.t}</b><span>{m.d}</span><i>플레이</i></span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function AiSec() {
  return (
    <section className="sec ai" aria-labelledby="ai-h">
      <div className="sec-head"><h2 id="ai-h">AI가 함께<br />노는 판</h2><p>판마다 상대와 이야기꾼이 달라져요. 서버에 Claude API 키를 넣으면 AI 무당이 그 자리에서 이야기를 지어 들려줘요.</p></div>
      <div className="ai-grid">
        <div className="ai-card"><h3>AI 무당</h3><p>원귀를 만나거나 잡을 때, 그 역과 그 원귀에 맞춘 한마디를 들려줘요. 서버에 키가 없으면 도감 내용을 엮은 기본 문장으로 들려줘요.</p></div>
        <div className="ai-card"><h3>AI 퇴마사</h3><p>모든 게임은 AI와 겨뤄요. 귀신 마블에서는 보물 점수 경쟁, 윷놀이와 사다리에서는 말 싸움을 벌여요. 잡기를 노리는 공격형, 안전하게 가는 신중형, 무작정 달리는 돌격형이 있어요.</p></div>
        <div className="ai-card"><h3>판 되돌아보기</h3><p>게임이 끝나면 누가 어디서 무엇을 잡았는지, 승부가 갈린 순간을 짧게 정리해 줘요.</p></div>
      </div>
    </section>
  );
}

const STEPS = [
  { c: 'var(--magenta)', t: '게임 시작', d: '버튼을 누르면 서울 지하철 노선표가 나와요. 노선을 고르면 그 노선의 역으로 52칸 판이 펼쳐져요. 승차권 10장, 부적 5장을 들고 서브웨이 본부에서 출발해요.', i: <IconDice size={54} /> },
  { c: 'var(--cyan)', t: '주사위 두 개', d: '나온 눈의 합만큼 역을 지나요. 같은 눈이 나오면 한 번 더. 함정, 역주행, 지옥행, 도우미 칸을 조심하세요.', i: <IconDice size={54} /> },
  { c: 'var(--gold)', t: '진동이 울리면', d: '역에 내리면 원귀가 깨어나요. 휴대폰이 두근두근 떨리면 카메라를 들고 주변을 둘러보세요.', i: <IconVibe size={54} /> },
  { c: 'var(--fire)', t: '부적을 던져라', d: '화면 아래 부적을 귀신 쪽으로 휙 밀어 던지세요. 맞히면 결계가 쳐지고, 결계가 닫히면 포획!', i: <svg viewBox="0 0 72 112" width="40" height="54" aria-hidden="true"><rect x="6" y="6" width="60" height="100" rx="3" fill="none" stroke="currentColor" strokeWidth="5" /><path d="M20 24 H52 M36 16 V100 M22 60 H50" stroke="currentColor" strokeWidth="5" /></svg> },
];

// 메인의 보드판 미리 보기: 게임과 똑같은 실사 보드판(2호선 판)을 비스듬히 눕혀 보여 줘요
function MiniBoard() {
  const ref = useRef(null);
  const [box, setBox] = useState({ w: 600, h: 520 });
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const f = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  const sc = (Math.min(box.w, box.h * 1.25) / B) * 0.92;
  return (
    <div className="preview-board3d" ref={ref} aria-hidden="true">
      <Board board={getBoard('2')} bossLive pos={0} dir={1} reaper={26} tilt={26}
        transform={`translate3d(${box.w / 2 - B / 2}px, ${box.h / 2 - B / 2}px, 0) rotateX(26deg) scale(${sc})`} origin={`${B / 2}px ${B / 2}px`} />
    </div>
  );
}

export default function Home() {
  const [trailer, setTrailer] = useState(false);
  const [open, setOpen] = useState(null);
  const dex = useStore((s) => s.dex);
  const caught = Object.keys(dex).length;
  const strip = useMemo(() => [...GHOSTS].sort((a, b) => ({ legend: 0, rare: 1, common: 2 }[a.rarity] - { legend: 0, rare: 1, common: 2 }[b.rarity])), []);
  return (
    <main>
      <Hero onTrailer={() => setTrailer(true)} />
      <HomeTheater />
      <TaniFilm />
      <Cast onOpen={setOpen} />
      <Film />
      <Modes />
      <section className="sec fortune-teaser">
        <div className="sec-head"><h2>잡으면 열리는<br /><span className="accent">오늘의 운세</span></h2><BloodText text="미래를 보는 창" className="blood-xl" /></div>
        <a className="btn btn-hot btn-big" href="#/fortune">운세 카드 모음 보기</a>
      </section>
      <section className="sec how">
        <div className="sec-head"><h2>퇴치는<br />이렇게</h2><p>보드게임처럼 움직이고, 현실의 역에서 카메라로 잡아요. 진동은 안드로이드 휴대폰에서 울리고, 아이폰은 화면이 흔들려요.</p></div>
        <div className="steps">{STEPS.map((s) => <div key={s.t} className="step" style={{ '--sc': s.c }}>{s.i}<h3>{s.t}</h3><p>{s.d}</p></div>)}</div>
      </section>
      <AiSec />
      <section className="sec preview">
        <div className="sec-head"><h2>전 노선<br /><span className="accent">52칸</span> 순환판</h2><p>서울역에서 시작해 17개 노선이 모두 지나는 역 43개와 특수 칸 9개를 한 바퀴. 전설 원귀 9종이 숨어 있어 예전 2호선판보다 어려워요. 본부를 지날 때마다 승차권 2장.</p></div>
        <div className="preview-stage"><MiniBoard /></div>
      </section>
      <section className="sec" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <div className="sec-head" style={{ paddingInline: 'clamp(16px, 4vw, 48px)' }}><h2>원귀 도감</h2><p>지금까지 {caught} / {GHOSTS.length}종을 잡았어요. 잡지 못한 원귀는 어둠에 가려져 있어요.</p></div>
        <div className="strip">{strip.map((g) => <GhostCard key={g.code} g={g} count={dex[g.code] || 0} locked={!dex[g.code]} onOpen={() => dex[g.code] ? setOpen(g) : go('/play')} />)}</div>
      </section>
      <footer className="footer">
        <Talisman style={{ filter: 'drop-shadow(0 0 20px #ffcc00)' }} />
        <h2>출동 준비 됐나요?</h2>
        <button type="button" className="btn btn-hot btn-big" onClick={() => go('/lines')}>노선 골라 출동</button>
        <small>귀신 이야기는 한국 민담과 전설을 바탕으로 했어요. 실제 역에서 게임을 할 때는 승강장 안전선 안쪽에서, 주변을 살피며 플레이하세요.</small>
      </footer>
      {trailer && <Modal onClose={() => setTrailer(false)} label="예고편" wide><video src={media('trailer.mp4')} poster={media('trailer_poster.jpg')} autoPlay controls playsInline style={{ width: '100%', display: 'block' }} aria-label="설화대전 예고편" /></Modal>}
      {open && <GhostDetail g={open} count={dex[open.code]} onClose={() => setOpen(null)} />}
    </main>
  );
}
