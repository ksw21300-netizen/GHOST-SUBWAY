import crypto from 'node:crypto';

// 별명 정리: 제어문자·꺾쇠를 빼고 20자로 자릅니다
export function cleanName(raw) {
  const name = String(raw || '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
  return name || '익명 퇴마사';
}

// ── 순위표 보안: 기기마다 퇴마사 토큰(출입증)을 받아야 포획 기록을 올릴 수 있어요 ──
// 서버에는 토큰 원문 대신 SHA-256 지문만 저장해서, DB가 새어도 토큰을 다시 만들 수 없어요.
export const HUNTER_TOKEN_RE = /^[a-f0-9]{48}$/;
export const newHunterToken = () => crypto.randomBytes(24).toString('hex');
export const hashHunterToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

/** 한 퇴마사가 하루에 올릴 수 있는 포획 수 (정상 플레이는 수십 번이면 충분) */
export const DAILY_CATCH_CAP = Number(process.env.CATCH_DAILY_LIMIT) || 300;

/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export const kstDay = (now = Date.now()) => new Date(now + 9 * 3600_000).toISOString().slice(0, 10);

/** 오늘 더 올릴 수 있는지: 날짜가 바뀌었으면 0부터 다시 세요 */
export function catchAllowance(hunter, today = kstDay(), cap = DAILY_CATCH_CAP) {
  const used = hunter?.dayKey === today ? hunter.dayCount || 0 : 0;
  return { ok: used < cap, used, next: used + 1 };
}

/** 포획 기록 요청 검사: 도감에 있는 코드인지, 역 이름은 20자까지 */
export function readCatchRequest(body, knownCodes) {
  const { code, station } = body || {};
  if (typeof code !== 'string' || !knownCodes.has(code)) return null;
  return { code, station: String(typeof station === 'string' ? station : '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 20) };
}
