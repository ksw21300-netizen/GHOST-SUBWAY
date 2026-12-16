import { useMemo } from 'react';
import { makeFortune, dayLabel } from '../lib/fortune.js';
import { ghostImg } from '../lib/route.js';
import './Fortune.css';

const Stars = ({ n }) => <span className="ft-stars" aria-label={`별 다섯 개 중 ${n}개`}>{'★'.repeat(n)}<i>{'★'.repeat(5 - n)}</i></span>;

/** 운세 카드 본문 (compact: 포획 창 안에 넣을 때 조금 작게) */
export function FortuneCard({ code, compact = false }) {
  const f = useMemo(() => makeFortune(code), [code]);
  if (!f) return null;
  return (
    <article className={`ft-card r-${f.rarity} tone-${f.tone}${compact ? ' compact' : ''}`} aria-label={`${f.name}의 운세 카드: ${f.card}`}>
      <header className="ft-head">
        <img src={ghostImg(code, true)} alt="" />
        <div>
          <p className="ft-kicker">오늘의 운세 · {dayLabel(f.day)} · No.{Number(code.slice(1))}</p>
          <h3>{f.card}</h3>
          <p className="ft-grade"><b className="ft-badge">{f.grade}</b> {f.gradeText} · <span>{f.bok}</span> {f.bokText}</p>
          <p className="ft-bless">{f.blessing}</p>
        </div>
      </header>

      <ul className="ft-rows">
        {f.rows.map((row) => (
          <li key={row.key} className={`is-${row.state}`}>
            <span className="ft-label">{row.label}<Stars n={row.stars} /><em className="ft-state">{row.state === 'bad' ? '조심' : '좋음'}</em></span>
            <span className="ft-text">{row.text}</span>
          </li>
        ))}
      </ul>

      <div className="ft-warn" role="note"><b>⚠ {f.name}의 경고</b><p>{f.caution}</p></div>

      <div className="ft-times" aria-label="시간대 운세">
        {f.times.map((t) => <span key={t.key} className={`is-${t.state}`}><small>{t.label} · {t.state === 'bad' ? '조심' : '좋음'}</small>{t.text}</span>)}
      </div>

      <div className="ft-two">
        <div className="ft-avoid" aria-label="오늘 피할 것">
          <b>오늘 피할 것</b>
          <span><i className="ft-dot" style={{ background: f.avoid.colorHex }} />{f.avoid.color} · {f.avoid.direction} 방향</span>
          {f.avoid.actions.map((x) => <span key={x}>✕ {x}</span>)}
        </div>
        <div className="ft-match" aria-label="오늘의 원귀 궁합">
          <b>오늘의 원귀 궁합</b>
          <span className="good"><img src={ghostImg(f.match.friend.code, true)} alt="" />잘 맞는 원귀 · {f.match.friend.name}</span>
          <span className="bad"><img src={ghostImg(f.match.foe.code, true)} alt="" />멀리할 원귀 · {f.match.foe.name}</span>
        </div>
      </div>

      <div className="ft-lucky" aria-label="오늘의 행운">
        <span><small>행운의 색</small><b><i className="ft-dot" style={{ background: f.lucky.colorHex }} />{f.lucky.color}</b></span>
        <span><small>행운의 숫자</small><b>{f.lucky.number}</b></span>
        <span><small>행운의 방향</small><b>{f.lucky.direction}</b></span>
        <span><small>행운의 시간</small><b>{f.lucky.time}</b></span>
        <span><small>행운의 물건</small><b>{f.lucky.item}</b></span>
        <span><small>행운의 음식</small><b>{f.lucky.food}</b></span>
        <span className="wide"><small>행운의 역</small><b>{f.lucky.station}<em>{f.lucky.stationLines.join('·')}</em></b></span>
      </div>
      <p className="ft-advice">“{f.advice}”</p>
    </article>
  );
}

/** 게임 위에 띄우는 운세 창 (윷놀이·사다리에서 원귀를 잡았을 때) */
export default function FortuneSheet({ code, onClose }) {
  return (
    <div className="modal-back ft-back" role="dialog" aria-modal="true" aria-label="오늘의 운세">
      <div className="ft-sheet">
        <p className="ft-top">포획 성공! 원귀가 오늘의 운세를 남기고 갔어요</p>
        <FortuneCard code={code} />
        <div className="ft-actions">
          <button type="button" className="btn btn-hot" onClick={onClose} autoFocus>판으로 돌아가기</button>
          <a className="btn btn-ghost" href="#/fortune" onClick={onClose}>오늘 받은 운세 모아 보기</a>
        </div>
      </div>
    </div>
  );
}
