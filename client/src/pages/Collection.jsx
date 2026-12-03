import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import Card from '../components/Card.jsx';
import CardReveal from '../components/CardReveal.jsx';
import CardDetail from '../components/CardDetail.jsx';
import Modal from '../components/Modal.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import { go } from '../useHashRoute.js';

export default function Collection({ openCode }) {
  const { meta, player, setPlayer } = usePlayer();
  const [exchangeCat, setExchangeCat] = useState('');
  const [reward, setReward] = useState(null);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [toast, setToast] = useState('');

  const load = () =>
    api
      .collection()
      .then(setData)
      .catch((err) => setError(err.message));
  useEffect(() => {
    load();
  }, []);

  const exchange = async () => {
    setBusy(true);
    try {
      const r = await api.exchange(exchangeCat || undefined);
      setPlayer(r.player);
      setReward({ reward: r.reward, achievements: r.achievements });
      load();
    } catch (err) {
      setToast(err.message);
      setTimeout(() => setToast(''), 2200);
    } finally {
      setBusy(false);
    }
  };

  const byCategory = useMemo(() => {
    const counts = {};
    (data?.cards || []).forEach((c) => {
      counts[c.category] ??= { owned: 0, total: 0 };
      counts[c.category].total += 1;
      if (c.owned) counts[c.category].owned += 1;
    });
    return counts;
  }, [data]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="loading">도감을 펼치는 중…</p>;

  const shown = data.cards.filter((c) => (filter === 'all' || c.category === filter) && (!onlyOwned || c.owned));
  const opened = openCode ? data.cards.find((c) => c.code === openCode && c.owned) : null;
  const pct = Math.round((data.owned / data.total) * 100);

  const clickCard = (c) => {
    if (c.owned) go(`/collection/${c.code}`);
    else {
      setToast('아직 못 만난 요괴예요. 게임에서 이기면 만날 수 있어요!');
      setTimeout(() => setToast(''), 1800);
    }
  };

  return (
    <div className="collection">
      <div className="collection-head">
        <h1>나의 도감</h1>
        <p>
          <b>{data.owned}</b> / {data.total}장 모음 ({pct}%)
        </p>
        <div className="progress">
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>

      <section className={`exchange ${player.shards >= 5 ? 'ready' : ''}`}>
        <div className="shard-count" aria-label={`부적 조각 ${player.shards}개`}>
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={i < Math.min(player.shards, 5) ? 'on' : ''} />
          ))}
          <b>{player.shards}</b>
        </div>
        <div className="exchange-text">
          <b>부적 조각 바꾸기</b>
          <span>
            {player.shards >= 5
              ? '조각 5개로 고른 무리에서 아직 없는 카드를 한 장 뽑아요.'
              : `조각 ${5 - player.shards}개만 더 모으면 원하는 무리의 새 카드를 뽑을 수 있어요. 같은 카드가 또 나오면 조각이 생겨요.`}
          </span>
        </div>
        <div className="exchange-actions">
          <select value={exchangeCat} onChange={(e) => setExchangeCat(e.target.value)} aria-label="뽑을 무리">
            <option value="">아무 무리나</option>
            {Object.entries(meta.categories).map(([key, c]) => {
              const full = byCategory[key] && byCategory[key].owned === byCategory[key].total;
              return (
                <option key={key} value={key} disabled={full}>
                  {c.emoji} {c.label}
                  {full ? ' (다 모음)' : ''}
                </option>
              );
            })}
          </select>
          <button className="btn btn-primary" type="button" disabled={player.shards < 5 || busy} onClick={exchange}>
            바꾸기
          </button>
        </div>
      </section>

      <div className="filters" role="tablist" aria-label="분류">
        <button type="button" className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
          전체
        </button>
        {Object.entries(meta.categories).map(([key, c]) => (
          <button
            key={key}
            type="button"
            className={filter === key ? 'on' : ''}
            style={{ '--cat': c.color }}
            onClick={() => setFilter(key)}
          >
            {c.emoji} {c.label}{' '}
            <small>
              {byCategory[key]?.owned || 0}/{byCategory[key]?.total || 0}
            </small>
          </button>
        ))}
      </div>
      <label className="only-owned">
        <input type="checkbox" checked={onlyOwned} onChange={(e) => setOnlyOwned(e.target.checked)} /> 모은 카드만 보기
      </label>

      <div className="card-grid">
        {shown.map((c) => (
          <Card key={c.code} card={c} size="sm" onClick={() => clickCard(c)} />
        ))}
        {shown.length === 0 && <p className="empty">아직 이 무리의 카드가 없어요.</p>}
      </div>

      {toast && <div className="toast">{toast}</div>}
      {reward && (
        <CardReveal
          reward={reward.reward}
          achievements={reward.achievements}
          onClose={() => setReward(null)}
          onAgain={() => setReward(null)}
          againLabel="좋아요!"
          onDetail={() => {
            setReward(null);
            go(`/collection/${reward.reward.card.code}`);
          }}
        />
      )}
      {opened && (
        <Modal onClose={() => go('/collection')} label={`${opened.name} 이야기`}>
          <CardDetail card={opened} />
        </Modal>
      )}
    </div>
  );
}
