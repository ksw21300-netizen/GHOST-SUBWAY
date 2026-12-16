import { useEffect, useState } from 'react';
import { IconBack2, IconSound } from './Icons.jsx';
import { isMuted, setMuted } from '../lib/sound.js';
import { GHOST_BY_CODE } from '../game/board.js';
import { ghostImg } from '../lib/route.js';
import GhostHero from './GhostHero.jsx';
import { RLABEL } from './GhostCard.jsx';
import Shaman from './Shaman.jsx';
import { IconCam } from './Icons.jsx';
import Puppy, { breedOf } from './Puppy.jsx';

export function GameTop({ title, children }) {
  const [m, setM] = useState(isMuted());
  return (
    <div className="hud">
      <a className="back" href="#/games" aria-label="게임 고르기로"><IconBack2 size={22} /></a>
      <b className="game-title">{title}</b>
      <span className="sp" />
      {children}
      <button type="button" className="tool" onClick={() => { setMuted(!m); setM(!m); }} aria-label={m ? '소리 켜기' : '소리 끄기'}><IconSound off={m} size={18} /></button>
    </div>
  );
}

/** 새 판 시작: 진행 중인 판이 지워지니 두 번 눌러야 해요 (3초 안에) */
export function NewGameButton({ onConfirm, disabled }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return undefined; const t = setTimeout(() => setAsk(false), 3000); return () => clearTimeout(t); }, [ask]);
  return (
    <button type="button" className="btn btn-ghost btn-small" disabled={disabled} onClick={() => (ask ? (setAsk(false), onConfirm()) : setAsk(true))}>
      {ask ? '한 번 더 누르면 새 판' : '새 판 시작'}
    </button>
  );
}

/** 이어하기 안내 문장을 기록 맨 위에 붙여요 */
export const resumedLog = (g) => ({ ...g, log: [{ text: '지난 판을 이어서 해요.', good: true }, ...g.log] });

/** 원귀 자리에 섰을 때 창 */
export function HauntSheet({ code, place, onHunt, onSkip }) {
  const g = GHOST_BY_CODE[code];
  return (
    <div className="sheet-back fixed">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`${g.name} 출몰`}>
        <GhostHero g={g} src={ghostImg(g.code)} alt={g.name} className={`appear r-${g.rarity}`} />
        <div className={`modal-body r-${g.rarity}`}>
          <p className="kicker bad">{place} · 원귀 출몰</p>
          <span className="rar">{RLABEL[g.rarity]}</span>
          <h2>{g.name}</h2>
          <Shaman code={code} place={place} event="appear" />
          <div className="modal-actions">
            <button type="button" className="btn btn-hot btn-big" onClick={onHunt}><IconCam size={22} /> AR로 잡기</button>
            <button type="button" className="btn btn-ghost" onClick={onSkip}>그냥 지나가기</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 게임이 끝난 뒤 되돌아보기 */
export function Review({ title, lines, players, onAgain, children }) {
  return (
    <div className="sheet-back fixed">
      <div className="sheet" role="dialog" aria-modal="true" aria-label="판 되돌아보기">
        <div className="modal-body">
          <p className="kicker good">판 되돌아보기</p>
          <h2>{title}</h2>
          <div className="review-players">
            {players.map((p) => (
              <div key={p.id} className="review-p" style={{ '--pc': p.color }}>
                <b><Puppy head breed={breedOf(p)} color={p.color} size={30} />{p.name}</b><small>{p.title || '퇴치단원'}</small>
                <span>잡은 원귀 {p.ghosts.length}</span>
                <div className="review-ghosts">{p.ghosts.map((c, i) => <img key={i} src={ghostImg(c, true)} alt={GHOST_BY_CODE[c]?.name} title={GHOST_BY_CODE[c]?.name} />)}</div>
              </div>
            ))}
          </div>
          <ul className="review-lines">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
          {children}
          <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={onAgain}>한 판 더</button><a className="btn btn-ghost" href="#/games">다른 게임</a></div>
        </div>
      </div>
    </div>
  );
}

/** 로그에서 승부가 갈린 순간들을 뽑아 정리 */
export function summarize(log, players) {
  const ev = [...log].reverse();
  const lines = [];
  const caps = ev.filter((e) => e.capture); const gh = ev.filter((e) => e.ghost && e.good);
  const lad = ev.filter((e) => /사다리/.test(e.text)); const ser = ev.filter((e) => /이무기/.test(e.text));
  if (caps.length) lines.push(`잡기 ${caps.length}번. 결정적인 한 수: "${caps[caps.length - 1].text}"`);
  if (gh.length) lines.push(`원귀 포획 ${gh.length}번. 가장 먼저 잡힌 원귀는 ${GHOST_BY_CODE[gh[0].ghost]?.name}.`);
  if (lad.length) lines.push(`승천 사다리 ${lad.length}번, 이무기에게 물림 ${ser.length}번.`);
  const best = [...players].sort((a, b) => b.ghosts.length - a.ghosts.length)[0];
  if (best && best.ghosts.length) lines.push(`도감왕: ${best.name} (${best.ghosts.length}마리)`);
  if (!lines.length) lines.push('조용한 판이었어요. 다음엔 원귀 자리를 노려 보세요.');
  return lines;
}
