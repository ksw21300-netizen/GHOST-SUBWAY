import { useEffect, useState } from 'react';
import { api } from '../api.js';
import CardReveal from '../components/CardReveal.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import { go } from '../useHashRoute.js';

export const GAME_ICONS = { puzzle: '🧩', memory: '🃏', quiz: '❓', shadow: '👤', whack: '🔥' };

export default function Lobby() {
  const { player, setPlayer, meta } = usePlayer();
  const [top, setTop] = useState([]);
  const [gift, setGift] = useState(null);
  const [busy, setBusy] = useState(false);
  const [giftError, setGiftError] = useState('');

  const openGift = async () => {
    setBusy(true);
    try {
      const r = await api.daily();
      setPlayer(r.player);
      setGift({ reward: r.reward, achievements: r.achievements });
    } catch (err) {
      setGiftError(err.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    api
      .leaderboard()
      .then((r) => setTop(r.top))
      .catch(() => setTop([]));
  }, []);

  const total = meta?.total || 0;
  const pct = total ? Math.round((player.uniqueCards / total) * 100) : 0;

  return (
    <div className="lobby">
      {player.dailyAvailable && (
        <section className="daily">
          <span className="daily-talisman" aria-hidden="true">
            귀
          </span>
          <div className="daily-text">
            <b>오늘의 부적 선물이 도착했어요</b>
            <span>
              하루에 한 번, 카드 한 장을 그냥 드려요.
              {player.stats.dailyStreak > 0 && ` 지금까지 ${player.stats.dailyStreak}일 연속으로 왔어요.`}
            </span>
          </div>
          <button className="btn btn-primary" type="button" onClick={openGift} disabled={busy}>
            선물 열기
          </button>
        </section>
      )}

      {giftError && <p className="error">{giftError}</p>}

      <button type="button" className="sortie" onClick={() => go('/subway')}>
        <span className="sortie-lines" aria-hidden="true">
          {['#0052A4', '#00A84D', '#EF7C1C', '#00A5DE', '#996CAC', '#CD7C2F', '#747F00', '#E6186C', '#BDB092'].map((c, i) => (
            <span key={c} style={{ background: c }}>
              {i + 1}
            </span>
          ))}
        </span>
        <span className="sortie-text">
          <b>지하철 귀신 사냥 출동</b>
          <span>주사위를 굴려 서울 지하철을 달리고, 역에 나타난 귀신을 부적 카메라로 퇴치해요.</span>
        </span>
        <span className="sortie-tickets">
          🎫 <b>{player.board.tickets}</b>
        </span>
      </button>

      <section className="progress-panel">
        <h1>
          {player.title && <span className="lobby-title">{player.title.icon} {player.title.title}</span>}
          {player.nickname}의 도감
        </h1>
        <dl className="stats">
          <div>
            <dt>모은 카드</dt>
            <dd>
              <b>{player.uniqueCards}</b> / {total}
            </dd>
          </div>
          <div>
            <dt>이긴 판</dt>
            <dd>
              <b>{player.stats.wins}</b>
            </dd>
          </div>
          <div>
            <dt>부적 조각</dt>
            <dd>
              <b>{player.shards}</b>
            </dd>
          </div>
        </dl>
        <div className="progress" aria-label={`도감 ${pct}% 완성`}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <button className="btn btn-ghost" type="button" onClick={() => go('/collection')}>
          도감 펼치기
        </button>
      </section>

      <h2 className="section-title">훈련소</h2>
      <p className="section-lead">퇴치 실력을 기르는 게임이에요. 이기면 카드 한 장과 지하철 승차권 2장을 받아요.</p>
      <ul className="game-list">
        {Object.entries(meta.games).map(([key, g]) => (
          <li key={key}>
            <button type="button" className={`game-row game-${key}`} onClick={() => go(`/game/${key}`)}>
              <span className="game-icon" aria-hidden="true">
                {GAME_ICONS[key]}
              </span>
              <span className="game-text">
                <b>{g.label}</b>
                <span>{g.description}</span>
              </span>
              <span className="game-wins">
                {player.stats.byGame?.[key] ? `${player.stats.byGame[key]}번 이김` : '아직 안 해 봤어요'}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <section className="odds">
        <h3>어떤 카드가 나올까?</h3>
        <p>
          <b>쉬움</b>은 보통 카드가 많이, <b>어려움</b>은 ★★★ 전설 카드가 더 자주 나와요. 아직 없는 카드가 더 잘 나오니 걱정 마세요!
          이미 가진 카드가 또 나오면 <b>부적 조각</b>이 생겨요. 조각 5개를 모으면 도감에서 원하는 무리의 새 카드로 바꿀 수 있어요.
        </p>
      </section>

      {top.length > 0 && (
        <section className="leaderboard">
          <h3>카드 수집왕</h3>
          <ol>
            {top.map((t, i) => (
              <li key={t.nickname} className={t.nickname === player.nickname ? 'me' : ''}>
                <span>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`}</span>
                {t.title && <span className="lb-title">{t.title.icon}</span>} {t.nickname} <b>{t.uniqueCards}장</b>
              </li>
            ))}
          </ol>
        </section>
      )}

      {gift && (
        <CardReveal
          reward={gift.reward}
          achievements={gift.achievements}
          onClose={() => setGift(null)}
          onAgain={() => setGift(null)}
          againLabel="좋아요!"
          onDetail={() => {
            setGift(null);
            go(`/collection/${gift.reward.card.code}`);
          }}
        />
      )}
    </div>
  );
}
