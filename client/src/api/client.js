// 서버 API 공통 설정: 서버 주소, 로그인 토큰 자동 첨부, 401이면 토큰 삭제, 오류 문구 꺼내기
// 서버 주소: 같은 주소(/api)로 부르면 개발 중엔 Vite 가, 배포 땐 Vercel rewrites 가 서버로 넘겨 줘요.
//   서버를 다른 주소에 따로 두면 client/.env 에 VITE_API_URL=https://내서버주소 를 넣어요.
const BASE = String(import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
const TOKEN_KEY = 'ghost-subway-token';

// 자동 로그인을 켜면 localStorage(브라우저를 닫아도 유지), 끄면 sessionStorage(창을 닫으면 로그아웃)
const stores = () => { try { return [window.localStorage, window.sessionStorage]; } catch { return []; } };
export function getToken() {
  for (const s of stores()) { try { const t = s.getItem(TOKEN_KEY); if (t) return t; } catch { /* 저장 공간 없음 */ } }
  return '';
}
export function setToken(token, remember = true) {
  clearToken();
  try { (remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token); } catch { /* 저장 공간 없음 */ }
}
export function clearToken() {
  for (const s of stores()) { try { s.removeItem(TOKEN_KEY); } catch { /* 저장 공간 없음 */ } }
}

const listeners = new Set();
/** 토큰이 만료되어 로그아웃됐을 때 알림 받기 */
export const onLoggedOut = (f) => { listeners.add(f); return () => listeners.delete(f); };

/** api('GET', '/api/users/me') → 서버가 보낸 JSON. 실패하면 Error(err.status, err.message) */
export async function api(method, path, body, { headers = {}, timeout = 10000 } = {}) {
  const token = getToken();
  let r;
  try {
    r = await fetch(BASE + path, {
      method,
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw Object.assign(new Error('서버에 연결할 수 없어요. 서버가 켜져 있는지 확인해 주세요.'), { status: 0 });
  }
  let data = null;
  try { data = await r.json(); } catch { /* 본문 없음 */ }
  if (!r.ok) {
    if (r.status === 401 && token) { clearToken(); listeners.forEach((f) => f()); }
    throw Object.assign(new Error(data?.message || `요청을 처리하지 못했어요. (${r.status})`), { status: r.status });
  }
  return data;
}
export const apiUrl = (path) => BASE + path;

/** 화면에 보여 줄 오류 문구 */
export const errorMessage = (err) => err?.message || '알 수 없는 오류가 났어요.';
