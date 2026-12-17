import { useEffect, useRef, useState } from 'react';
import ArHunt from '../components/ArHunt.jsx';
import { GHOST_BY_CODE } from '../game/board.js';
import { FINAL_BOSSES } from '../game/tiers.js';
import { TOOLS } from '../game/tools.js';
import { DEMON, DEMON_TIER, DEMON_REWARD, hellOpen, hellProgress, makeDemonEncounter } from '../game/hell.js';
import { defeatDemon, enterHell, useStore } from '../lib/store.js';
import { ghostImg } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import { buzz } from '../lib/haptics.js';
import GATE from '../assets/hell/gate.webp';
import './Hell.css';

// 입장 영상: 지옥문이 열리면 대마왕이 불구덩이에서 솟아올라요 (30초)
// 엔딩 영상: 대마왕을 무찌르면 쓰러져 재가 되고 어둠에 묻혀요 (15초)
const FILMS = {
  intro: { src: 'hell/demon.mp4', poster: 'hell/demon.jpg', label: '대마왕 등장 영상' },
  ending: { src: 'hell/ending.mp4', poster: 'hell/ending.jpg', label: '대마왕 최후 영상' },
};
const toolText = (t) => Object.entries(t || {}).map(([k, n]) => `${TOOLS[k]?.name || k} ${n}개`).join(' · ');

/** 대마왕 영상 (소리와 함께). 브라우저가 소리 있는 자동 재생을 막으면 소리 없이 틀고 '소리 켜기'를 보여 줘요 */
function DemonFilm({ kind = 'intro', onClose, closeLabel = '닫기', autoClose = false, children }) {
  const f = FILMS[kind];
  const ref = useRef(null);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    v.muted = false;
    v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(() => {}); });
  }, []);
  return (
    <div className={`hell-film ${kind}`} role="dialog" aria-modal="true" aria-label={f.label}>
      <div className="hell-film-box">
        <video ref={ref} src={f.src} poster={f.poster} controls playsInline preload="auto" onVolumeChange={(e) => setMuted(e.currentTarget.muted)} onEnded={autoClose ? onClose : undefined} />
        <div className="hell-film-bar">
          {muted && <button type="button" className="btn btn-hot" onClick={() => { const v = ref.current; if (v) { v.muted = false; v.play().catch(() => {}); } }}>소리 켜기</button>}
          <button type="button" className="btn btn-ghost" onClick={onClose}>{closeLabel}</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function Hell() {
  const dex = useStore((s) => s.dex);
  const hell = useStore((s) => s.hell) || {};
  const open = hellOpen(dex);
  const done = hellProgress(dex);
  // gate: 닫힌 문 → opening: 문이 열리는 중 → (입장 영상) → inside: 불구덩이 안 (대마왕 결투)
  const [stage, setStage] = useState('gate');
  const [hunt, setHunt] = useState(null);
  const [film, setFilm] = useState(null); // null | 'intro' | 'ending'
  const [prize, setPrize] = useState(null);
  const [note, setNote] = useState('');

  function openGate() {
    if (!open || stage !== 'gate') return;
    sfx.unlock(); sfx.hellgate(); buzz('caught');
    setStage('opening');
    // 문이 다 열리면 대마왕 등장 영상(30초)이 나오고, 끝나거나 건너뛰면 불구덩이 안으로
    setTimeout(() => { setStage('inside'); enterHell(); setFilm('intro'); }, 3200);
  }

  function huntDone(r) {
    const enc = hunt; setHunt(null);
    if (!r.gaveUp && r.hits >= enc.hits) {
      setPrize(defeatDemon(DEMON_REWARD)); setNote(''); setFilm('ending');
    } else {
      sfx.roar();
      setNote(r.gaveUp ? '대마왕 앞에서 물러났어요. 도구를 갖춰 다시 도전하세요.' : `결계 ${r.hits}겹… 대마왕이 결계를 찢고 불길 속으로 물러났어요. 악마의 부적과 신칼을 챙겨 다시 도전하세요.`);
    }
  }

  if (!open) {
    return (
      <main className="hell sec">
        <div className="hell-gate sealed" style={{ '--gate': `url(${GATE})` }}>
          <div className="hg-door l" /><div className="hg-door r" />
          <div className="hg-chains" aria-hidden="true" />
        </div>
        <div className="hell-panel">
          <p className="kicker bad">봉인된 문</p>
          <h1>지옥의 문</h1>
          <p>최종 보스 열 마리를 모두 퇴치해야 이 문이 열려요. 문 너머 불구덩이에서 마지막 적이 기다립니다.</p>
          <p className="hell-count"><b>{done}</b> / {FINAL_BOSSES.length} 퇴치</p>
          <ul className="hell-bosses">
            {FINAL_BOSSES.map((c) => <li key={c} className={dex[c] ? 'got' : ''}><img src={ghostImg(c, true)} alt="" loading="lazy" /><small>{GHOST_BY_CODE[c].name}</small></li>)}
          </ul>
          <a className="btn btn-ghost" href="#/ranking">최종 보스가 있는 종점 보기</a>
        </div>
      </main>
    );
  }

  return (
    <main className={`hell sec stage-${stage}`}>
      {stage !== 'inside' && (
        <div className={`hell-gate${stage === 'opening' ? ' opening' : ''}`} style={{ '--gate': `url(${GATE})` }}>
          <div className="hg-light" aria-hidden="true" />
          <div className="hg-door l" /><div className="hg-door r" />
        </div>
      )}
      {stage === 'gate' && (
        <div className="hell-panel center">
          <p className="kicker bad">최종 보스 열 마리 퇴치!</p>
          <h1>지옥의 문이 열렸다</h1>
          <p>문 너머에서 땅을 울리는 괴성이 들려요. 들어가면 지옥 불구덩이의 주인, 대마왕과 마주칩니다.</p>
          <button type="button" className="btn btn-hot btn-big" onClick={openGate}>문을 밀고 들어가기</button>
        </div>
      )}

      {stage === 'inside' && (
        <section className="hell-inside" aria-labelledby="dm-h">
          <div className="hell-embers" aria-hidden="true" />
          <div className="dm-pic"><img src={ghostImg(DEMON.code)} alt="네 개의 팔과 수많은 뿔을 가진 대마왕" /></div>
          <div className="hell-panel">
            <p className="kicker bad">11단계 · {DEMON.subtitle}</p>
            <h1 id="dm-h">대마왕</h1>
            <p>{DEMON.looks}</p>
            <p>{DEMON.does}</p>
            <ul className="dm-rule">
              <li>결계 <b>{DEMON_TIER.hits}겹</b></li><li>부적 <b>{DEMON_TIER.throws}장</b></li><li>흔들림 <b>×{DEMON_TIER.sway}</b></li><li>퇴마 점수 <b>{DEMON_TIER.points.toLocaleString()}</b></li>
            </ul>
            <p className="dm-tip">💡 {DEMON.tip}</p>
            <p className="dm-prize">{hell.wins ? `다시 쓰러뜨리면 엽전 ${DEMON_REWARD.again.coins}개` : `처음 쓰러뜨리면 엽전 ${DEMON_REWARD.first.coins.toLocaleString()}개 + ${toolText(DEMON_REWARD.first.tools)}`}{hell.wins ? ` · 지금까지 ${hell.wins}번 퇴치` : ''}</p>
            {note && <p className="md-toast bad" role="status">{note}</p>}
            <div className="dm-btns">
              <button type="button" className="btn btn-hot btn-big" onClick={() => { sfx.unlock(); setNote(''); setHunt(makeDemonEncounter()); }}>대마왕과 싸우기</button>
              <button type="button" className="btn btn-ghost" onClick={() => { setPrize(null); setFilm('intro'); }}>등장 영상 다시 보기</button>
              {hell.wins > 0 && <button type="button" className="btn btn-ghost" onClick={() => { setPrize(null); setFilm('ending'); }}>최후 영상 다시 보기</button>}
              <a className="btn btn-ghost" href="#/shop">퇴마 상점</a>
            </div>
          </div>
        </section>
      )}

      {hunt && <ArHunt encounter={hunt} onDone={huntDone} />}
      {film && (
        <DemonFilm key={film} kind={film} autoClose={film === 'intro'} closeLabel={film === 'intro' && !prize ? '건너뛰고 싸우러 가기' : '닫기'} onClose={() => { setFilm(null); if (film === 'intro') sfx.roar(); }}>
          {prize && film === 'ending' && (
            <div className="hell-won" role="status">
              <b>{prize.first ? '대마왕 첫 퇴치! 지옥이 고요해졌어요.' : '대마왕을 다시 쓰러뜨렸어요!'}</b>
              <span>엽전 +{prize.coins.toLocaleString()}{toolText(prize.tools) ? ` · ${toolText(prize.tools)}` : ''}</span>
            </div>
          )}
        </DemonFilm>
      )}
    </main>
  );
}
