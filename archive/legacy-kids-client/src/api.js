const BASE = import.meta.env?.VITE_API_URL || '';
const TOKEN_KEY = 'gwisin-token';

// 브라우저 저장소를 못 쓰는 환경에서도 멈추지 않도록 감쌉니다
export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* 저장 못 해도 이번 접속 동안은 계속 쓸 수 있어요 */
    }
  }
};

let memoryToken = tokenStore.get();
export function setToken(token) {
  memoryToken = token;
  tokenStore.set(token);
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (memoryToken) headers['x-player-token'] = memoryToken;
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw Object.assign(new Error('서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.'), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || '문제가 생겼어요.'), { status: res.status });
  return data;
}

export const api = {
  hasToken: () => Boolean(memoryToken),
  meta: () => request('/meta'),
  login: (nickname, pin) => request('/players/login', { method: 'POST', body: { nickname, pin } }),
  me: () => request('/players/me'),
  leaderboard: () => request('/players/leaderboard'),
  collection: () => request('/collection'),
  card: (code) => request(`/creatures/${code}`),
  startGame: (gameType, difficulty) => request('/games/start', { method: 'POST', body: { gameType, difficulty } }),
  finishGame: (sessionId, submission) =>
    request(`/games/${sessionId}/finish`, { method: 'POST', body: { submission } }),
  daily: () => request('/players/daily', { method: 'POST' }),
  exchange: (category) => request('/players/exchange', { method: 'POST', body: { category } }),
  achievements: () => request('/players/achievements'),
  setTitle: (id) => request('/players/title', { method: 'POST', body: { id } }),
  subwayMap: () => request('/subway/map'),
  boardLine: (line) => request('/subway/board', { method: 'POST', body: { line } }),
  roll: () => request('/subway/roll', { method: 'POST' }),
  finishCatch: (id, hits) => request(`/subway/encounters/${id}/finish`, { method: 'POST', body: { hits } })
};
