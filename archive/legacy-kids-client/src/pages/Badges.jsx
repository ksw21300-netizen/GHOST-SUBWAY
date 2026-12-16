import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { usePlayer } from '../context/PlayerContext.jsx';
import { sfx } from '../utils/sound.js';

/** 칭호 모음: 얻은 칭호를 누르면 이름 옆에 달 수 있어요 */
export default function Badges() {
  const { player, setPlayer } = usePlayer();
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .achievements()
      .then((r) => setList(r.achievements))
      .catch((err) => setError(err.message));
  }, [player.achievements.length]);

  const wear = async (id) => {
    try {
      sfx.tap();
      const next = player.title?.id === id ? null : id;
      const r = await api.setTitle(next);
      setPlayer(r.player);
    } catch (err) {
      setError(err.message);
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!list) return <p className="loading">칭호를 꺼내는 중…</p>;

  const got = list.filter((a) => a.unlocked).length;
  const groups = [
    ['게임과 수집', list.filter((a) => !a.id.startsWith('set_'))],
    ['무리 완성', list.filter((a) => a.id.startsWith('set_'))]
  ];

  return (
    <div className="badges-page">
      <h1>나의 칭호</h1>
      <p className="badges-lead">
        <b>{got}</b> / {list.length}개 얻음. 얻은 칭호를 누르면 별명 옆에 달 수 있어요.
      </p>
      {groups.map(([label, items]) => (
        <section key={label}>
          <h2 className="section-title">{label}</h2>
          <ul className="badge-grid">
            {items.map((a) => {
              const wearing = player.title?.id === a.id;
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    className={`badge-item ${a.unlocked ? 'unlocked' : 'locked'} ${wearing ? 'wearing' : ''}`}
                    disabled={!a.unlocked}
                    onClick={() => wear(a.id)}
                    aria-pressed={wearing}
                  >
                    <span className="badge-icon" aria-hidden="true">
                      {a.unlocked ? a.icon : '🔒'}
                    </span>
                    <b>{a.title}</b>
                    <span>{a.desc}</span>
                    {wearing && <span className="badge-wearing">달고 있어요</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
