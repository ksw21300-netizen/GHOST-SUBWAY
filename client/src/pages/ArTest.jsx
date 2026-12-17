import { useState } from 'react';
import GHOSTS from '../data/ghosts.json';
import ArHunt from '../components/ArHunt.jsx';
import { makeEncounter, newGame } from '../game/engine.js';
import { ghostImg } from '../lib/route.js';
import { DUEL_CODES, DUEL_BOSSES, STYLE_NAME } from '../game/duel.js';
import { DEMON_CODE, DEMON } from '../game/hell.js';
// 대마왕은 시험장에서 싸울 수 없어요: 최종 보스 10마리를 모두 잡아 지옥의 문을 열어야 만나요
function DemonLocked({ duel = false }) {
  return (
    <div className="gcard r-legend gcard-locked" role="img" aria-label={`${DEMON.name}: 잠겨 있어요. 최종 보스 10마리를 모두 잡으면 지옥의 문에서 만나요`}>
      <img src={ghostImg(DEMON_CODE, true)} alt="" />
      <span className="gc-lock" aria-hidden="true">🔒</span>
      <span className="gc-info"><small>{duel ? '지옥의 주인' : '전설 · 11단계'}</small><b>{DEMON.name} {duel ? '결투' : '잡기'}</b><em>지옥의 문이 열려야 만나요</em></span>
    </div>
  );
}

// 카메라·진동·부적 던지기만 따로 시험하는 곳
export default function ArTest() {
  const [enc, setEnc] = useState(null);
  const [last, setLast] = useState('');
  const picks = ['달걀귀신', '창귀', '염라대왕'].map((n) => GHOSTS.find((g) => g.catalogName === n));
  return (
    <main className="dex">
      <div className="dex-head"><div style={{ display: 'grid', gap: 10 }}><h1>AR 시험장</h1><p style={{ color: 'var(--muted)', maxWidth: '40em', lineHeight: 1.7 }}>보드판 없이 바로 포획만 해 볼 수 있어요. 휴대폰에서는 https 주소로 열어야 카메라가 켜져요. 보통은 결계 1겹, 희귀는 2겹, 전설은 3겹이 필요해요.</p>{last && <p role="status" style={{ color: '#5a12d6' }}>{last}</p>}</div></div>
      <div className="dex-grid">
        {picks.map((g) => (
          <button key={g.code} type="button" className={`gcard r-${g.rarity}`} onClick={() => setEnc(makeEncounter(g.code, 0, { ...newGame(), talismans: 9 }))}>
            <img src={ghostImg(g.code, true)} alt="" /><span className="gc-info"><small>{g.rarity === 'legend' ? '전설' : g.rarity === 'rare' ? '희귀' : '보통'}</small><b>{g.name} 잡기</b></span>
          </button>
        ))}
        <DemonLocked />
      </div>
      <div className="dex-head" style={{ marginTop: 24 }}><div style={{ display: 'grid', gap: 10 }}><h2>보스 결투 시험장</h2><p style={{ color: 'var(--muted)', maxWidth: '40em', lineHeight: 1.7 }}>최종 보스 10마리와 대마왕은 손가락으로 싸워요. 보스마다 싸움 방식이 달라요.</p></div></div>
      <div className="dex-grid">
        {DUEL_CODES.map((c) => (c === DEMON_CODE ? <DemonLocked key={c} duel /> : (
          <button key={c} type="button" className="gcard r-legend" onClick={() => setEnc(makeEncounter(c, 0, { ...newGame(), talismans: 9 }))}>
            <img src={ghostImg(c, true)} alt="" /><span className="gc-info"><small>{STYLE_NAME[DUEL_BOSSES[c].special]}</small><b>{DUEL_BOSSES[c].name} 결투</b></span>
          </button>
        )))}
      </div>
      {enc && <ArHunt encounter={enc} onDone={(r) => { setEnc(null); setLast(`결과: 결계 ${r.hits}겹 / 부적 ${r.used}장 사용${r.gaveUp ? ' (그만둠)' : ''}`); }} />}
    </main>
  );
}
