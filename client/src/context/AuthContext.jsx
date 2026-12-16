import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, onLoggedOut, setToken } from '../api/client.js';
import { getState, setState } from '../lib/store.js';

// 로그인 상태(user, isAdmin, login, logout). 앱을 열 때 저장된 토큰으로 자동 로그인하고,
// 로그인하면 이 기기의 도감과 계정 도감을 합쳐요 (원귀마다 더 큰 횟수).
const AuthContext = createContext(null);

export async function syncDex() {
  if (!getToken()) return null;
  const merged = await api('PUT', '/api/progress', { dex: getState().dex || {} });
  setState((s) => ({ ...s, dex: { ...s.dex, ...merged.dex }, syncedAt: merged.updatedAt || new Date().toISOString() }));
  return merged;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (!getToken()) return undefined;
    let alive = true;
    api('GET', '/api/users/me')
      .then(({ user: u }) => { if (alive) { setUser(u); syncDex().catch(() => {}); } })
      .catch(() => { /* 서버가 없거나 토큰 만료: 손님으로 계속 */ })
      .finally(() => alive && setReady(true));
    return () => { alive = false; };
  }, []);
  useEffect(() => onLoggedOut(() => setUser(null)), []);

  const login = useCallback(async (email, password, remember) => {
    const { token, user: u } = await api('POST', '/api/users/login', { email, password });
    setToken(token, remember);
    setUser(u);
    setState((s) => ({ ...s, nickname: s.nickname || u.name }));
    await syncDex().catch(() => {});
    return u;
  }, []);
  const register = useCallback((form) => api('POST', '/api/users/register', form), []);
  const logout = useCallback(() => { clearToken(); setUser(null); }, []);
  const updateName = useCallback(async (name) => { const { user: u } = await api('PUT', '/api/users/me', { name }); setUser(u); return u; }, []);

  const value = useMemo(() => ({ user, ready, isAdmin: user?.userType === 'admin', login, register, logout, updateName }), [user, ready, login, register, logout, updateName]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
