import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import ArCatch from '../components/ArCatch.jsx';
import { Stars } from '../components/Card.jsx';
import CardReveal from '../components/CardReveal.jsx';
import Dice from '../components/Dice.jsx';
import Modal from '../components/Modal.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import { go } from '../useHashRoute.js';
import { sfx } from '../utils/sound.js';
import { ghostFace } from '../utils/ghostFace.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const KIND_ICON = { event: '🎁', rest: '☕' };

/**
 * 지하철 귀신 사냥: 주사위를 굴려 노선을 따라 이동하고, 도착한 역에서 귀신을 퇴치해요.
 */
export default function Subway() {
  const { player, setPlayer, meta } = usePlayer();
  const [map, setMap] = useState(null);
  const [error, setError] = useState('');
  const [tokenPos, setTokenPos] = useState(player.board.pos);
  const [dice, setDice] = useState([1, 1]);
  const [rolling, setRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(null); // { events, encounter, dice }
  const [ar, setAr] = useState(null);
  const [reveal, setReveal] = useState(null);
  const rows = useRef([]);

  const load = async () => {
    try {
      const m = await api.subwayMap();
      setMap(m);
      setPlayer(m.player);
      setTokenPos(m.player.board.pos);
      if (m.pending) setSheet({ events: [], encounter: m.pending, resumed: true });
    } catch (err) {
      setError(err.message);
    }
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const board = player.board;
  const line = map?.lines.find((l) => l.id === board.line);

  // 지금 역이 화면 가운데 오도록
  useEffect(() => {
    rows.current[tokenPos]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [tokenPos, line?.id]);

  const lineStats = useMemo(() => {
    if (!map) return {};
    return Object.fromEntries(
      map.lines.map((l) => {
        const ghosts = l.stations.filter((s) => s.ghost);
        return [l.id, { ghosts: ghosts.length, owned: ghosts.filter((s) => s.ghost.owned).length }];
      })
    );
  }, [map]);

  if (error) return <p className="error">{error}</p>;
  if (!map) return <p className="loading">노선도를 펼치는 중…</p>;

  /* ---------- 노선 고르기 / 환승 ---------- */
  const boardLine = async (id) => {
    setBusy(true);
    try {
      sfx.reveal();
      const r = await api.boardLine(id);
      setPlayer(r.player);
      setTokenPos(r.player.board.pos);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!line) {
    return (
      <div className="subway">
        <section className="squad-hero">
          <span className="seal seal-big" aria-hidden="true">
            귀
          </span>
          <div>
            <h1>서울 귀신 퇴치단 출동!</h1>
            <p>
              서울 지하철역마다 옛이야기 속 귀신이 숨어 있어요. 주사위를 굴려 노선을 따라 이동하고, 도착한 역에서 부적
              카메라로 귀신을 찍어 퇴치하세요. 퇴치한 귀신은 카드가 돼요.
            </p>
          </div>
        </section>
        <h2 className="section-title">어느 노선으로 출동할까요?</h2>
        <ul className="line-grid">
          {map.lines.map((l) => (
            <li key={l.id}>
              <button type="button" className="line-card" style={{ '--lc': l.color }} onClick={() => boardLine(l.id)} disabled={busy}>
                <span className="line-badge">{l.id}</span>
                <span className="line-info">
                  <b>{l.name}</b>
                  <span>{l.loop ? '서울을 한 바퀴 도는 순환선' : `${l.stations[0].label} ↔ ${l.stations[l.stations.length - 1].label}`}</span>
                  <span>
                    역 {l.stations.length}개, 퇴치 {lineStats[l.id].owned}/{lineStats[l.id].ghosts}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const here = line.stations[tokenPos] || line.stations[board.pos];
  const n = line.stations.length;
  const nextIdx = line.loop ? (board.pos + board.dir + n) % n : Math.min(n - 1, Math.max(0, board.pos + board.dir));
  const heading = line.loop ? `${line.stations[nextIdx].label} 방면` : `${line.stations[board.dir > 0 ? n - 1 : 0].label} 방면`;

  /* ---------- 주사위 굴리기 ---------- */
  const roll = async () => {
    if (busy) return;
    setBusy(true);
    setRolling(true);
    sfx.shake();
    try {
      const [r] = await Promise.all([api.roll(), wait(750)]);
      setRolling(false);
      setDice(r.dice);
      sfx.tap();
      await wait(350);
      for (const idx of r.path) {
        setTokenPos(idx);
        sfx.flip();
        await wait(190);
      }
      if (r.player.board.pos !== r.path[r.path.length - 1]) {
        await wait(250);
        sfx.reveal();
        setTokenPos(r.player.board.pos); // 순간이동
      }
      setPlayer(r.player);
      if (r.encounter) setTimeout(() => sfx.legend(), 150);
      setSheet({ events: r.events, encounter: r.encounter, dice: r.dice });
    } catch (err) {
      setRolling(false);
      if (err.status === 409) load();
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const closeSheet = () => setSheet(null);

  const finishCatch = async (hits) => {
    const r = await api.finishCatch(ar.id, hits);
    setPlayer(r.player);
    return r;
  };

  const closeAr = async (result) => {
    setAr(null);
    setSheet(null);
    if (result?.caught && result.reward) setReveal({ reward: result.reward, achievements: result.achievements });
    load();
  };

  const canRoll = board.freeRoll || board.tickets > 0;
  const transfers = (map.lines.find((l) => l.id === board.line)?.stations[board.pos]?.transfers || []).map((id) =>
    map.lines.find((l) => l.id === id)
  );

  return (
    <div className="subway" style={{ '--lc': line.color }}>
      <header className="ride-bar">
        <span className="line-badge">{line.id}</span>
        <div className="ride-where">
          <b>{line.stations[board.pos].label}역</b>
          <span>{heading}</span>
        </div>
        <div className="tickets" title="주사위 한 번에 승차권 1장">
          <span aria-hidden="true">🎫</span>
          <b>{board.tickets}</b>
          <small>/ {map.tickets.max}</small>
        </div>
      </header>

      <ol className="route" aria-label={`${line.name} 노선도`}>
        {line.stations.map((s, i) => {
          const isHere = i === tokenPos;
          const cat = s.ghost ? meta.categories[s.ghost.category] : null;
          return (
            <li
              key={s.key}
              ref={(el) => {
                rows.current[i] = el;
              }}
              className={`stop ${isHere ? 'here' : ''} ${s.transfers.length ? 'transfer' : ''}`}
            >
              <span className="stop-rail" aria-hidden="true">
                <span className="stop-dot" />
                {isHere && <span className="token">🚋</span>}
              </span>
              <span className="stop-name">
                {s.label}
                {s.transfers.length > 0 && (
                  <span className="stop-transfers">
                    {s.transfers.map((id) => {
                      const tl = map.lines.find((l) => l.id === id);
                      return (
                        <span key={id} className="mini-line" style={{ background: tl.color }} aria-label={`${tl.name} 환승`}>
                          {id}
                        </span>
                      );
                    })}
                  </span>
                )}
              </span>
              <span className="stop-mark">
                {s.ghost ? (
                  <span
                    className={`ghost-mark ${s.ghost.owned ? 'owned' : ''} ${s.caughtToday ? 'done' : ''} rarity-${s.ghost.rarity}`}
                    title={s.ghost.owned ? s.ghost.name : `${cat?.label} 귀신 (아직 못 만남)`}
                  >
                    <span className="ghost-face">{s.ghost.owned ? ghostFace(s.ghost) : ghostFace({ category: s.ghost.category })}</span>
                    {s.ghost.rarity !== 'common' && <span className="ghost-stars">{s.ghost.rarity === 'legend' ? '★★★' : '★★'}</span>}
                    {s.caughtToday && <span className="ghost-check">✓</span>}
                  </span>
                ) : (
                  <span className="kind-mark" title={s.kind === 'event' ? '부적 상자' : '쉼터'}>
                    {KIND_ICON[s.kind]}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="dock">
        {transfers.length > 0 && !busy && (
          <div className="transfer-row">
            <span>환승역이에요!</span>
            {transfers.map((tl) => (
              <button key={tl.id} type="button" className="transfer-btn" style={{ '--t': tl.color }} onClick={() => boardLine(tl.id)}>
                {tl.name}으로 갈아타기
              </button>
            ))}
          </div>
        )}
        <div className="dock-main">
          <div className="dice-pair">
            <Dice value={dice[0]} rolling={rolling} />
            <Dice value={dice[1]} rolling={rolling} />
          </div>
          <button type="button" className="btn btn-primary roll-btn" onClick={roll} disabled={busy || !canRoll}>
            {board.freeRoll ? '한 번 더 굴리기 (공짜)' : canRoll ? '주사위 굴리기' : '승차권이 없어요'}
          </button>
        </div>
        {!canRoll && (
          <p className="dock-help">
            승차권은 <button type="button" className="link" onClick={() => go('/')}>훈련소 게임</button>에서 이기면 2장, 매일 출석 선물로 5장 생겨요.
          </p>
        )}
      </div>

      {sheet && (
        <Modal onClose={sheet.encounter ? undefined : closeSheet} label="도착한 역">
          <div className="arrive">
            {sheet.dice && (
              <p className="arrive-dice">
                🎲 {sheet.dice[0]} + {sheet.dice[1]} = {sheet.dice[0] + sheet.dice[1]}칸 이동
              </p>
            )}
            <h2>{line.stations[board.pos].label}역 도착</h2>
            {sheet.events.map((e, i) => (
              <p key={i} className="arrive-event">
                <span aria-hidden="true">{e.icon}</span> {e.text}
                {e.hint && (
                  <b className="hint">
                    {' '}
                    {e.hint.station}역({e.hint.dist}정거장)에 {e.hint.rarity === 'legend' ? '★★★ 전설' : '★★ 희귀'} 귀신이 있대요!
                  </b>
                )}
              </p>
            ))}
            {sheet.encounter ? (
              <div className="encounter">
                <span className="encounter-shadow" aria-hidden="true">
                  {ghostFace(sheet.encounter.ghost)}
                </span>
                <p className="encounter-title">
                  <b>귀신 출몰!</b> <Stars rarity={sheet.encounter.ghost.rarity} />
                </p>
                <p className="encounter-sub">
                  {meta.categories[sheet.encounter.ghost.category]?.label} 무리의 그림자가 보여요. 부적 카메라로 {sheet.encounter.hits}번 찍으면 퇴치!
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-big"
                  onClick={() => {
                    setAr(sheet.encounter);
                    setSheet(null);
                  }}
                >
                  부적 카메라 켜기
                </button>
              </div>
            ) : (
              <div className="btn-row">
                <button type="button" className="btn btn-primary" onClick={closeSheet}>
                  {board.freeRoll ? '좋아요, 한 번 더!' : '확인'}
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}

      {ar && <ArCatch encounter={ar} onFinish={finishCatch} onClose={closeAr} />}

      {reveal && (
        <CardReveal
          reward={reveal.reward}
          achievements={reveal.achievements}
          onClose={() => setReveal(null)}
          onAgain={() => setReveal(null)}
          againLabel="계속 출동!"
          onDetail={() => {
            setReveal(null);
            go(`/collection/${reveal.reward.card.code}`);
          }}
        />
      )}
    </div>
  );
}
