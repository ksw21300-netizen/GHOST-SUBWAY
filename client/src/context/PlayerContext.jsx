import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setToken } from '../api.js';
import { sfx } from '../utils/sound.js';

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const [player, setPlayer] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const m = await api.meta();
        if (!alive) return;
        setMeta(m);
        if (api.hasToken()) {
          try {
            const { player: p } = await api.me();
            if (alive) setPlayer(p);
          } catch (err) {
            if (err.status === 401) setToken(null);
            else throw err;
          }
        }
      } catch (err) {
        if (alive) setError(err.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (nickname, pin) => {
    const res = await api.login(nickname, pin);
    setToken(res.token);
    setPlayer(res.player);
    return res;
  }, []);

  // 새로 얻은 칭호를 화면 위쪽에 잠깐 띄웁니다
  const [badges, setBadges] = useState([]);
  const celebrate = useCallback((list) => {
    if (!list?.length) return;
    setTimeout(() => sfx.badge(), 300);
    const stamped = list.map((a, i) => ({ ...a, key: `${a.id}-${Date.now()}-${i}` }));
    setBadges((b) => [...b, ...stamped]);
    setTimeout(() => setBadges((b) => b.filter((x) => !stamped.some((s) => s.key === x.key))), 5000);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setPlayer(null);
  }, []);

  const value = useMemo(
    () => ({ player, setPlayer, meta, loading, error, login, logout, badges, celebrate }),
    [player, meta, loading, error, login, logout, badges, celebrate]
  );
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  return useContext(PlayerContext);
}
