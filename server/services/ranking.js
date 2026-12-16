import { GAMES } from '../models/Record.js';

// 한 판에서 나올 수 있는 점수 상한. 이보다 크면 꾸민 기록으로 보고 받지 않아요.
// (마블: 원귀 40마리 × 최종 보스 150점 × 콤보 2배를 넉넉히 넘는 값)
export const MAX_SCORE = 20000;
export const MAX_CAUGHT = 200;
export const DAILY_SUBMIT_CAP = Number(process.env.RANK_DAILY_LIMIT) || 60;
const LINE_RE = /^[a-z0-9-]{1,16}$/;
const int = (v, max) => { const n = Number(v); return Number.isInteger(n) && n >= 0 && n <= max ? n : null; };

/** 순위판 기록 요청 검사. 틀리면 null */
export function readRecord(body) {
  const b = body || {};
  if (!GAMES.includes(b.game)) return null;
  const score = int(b.score, MAX_SCORE); const caught = int(b.caught ?? 0, MAX_CAUGHT); const finals = int(b.finals ?? 0, 10);
  if (score == null || caught == null || finals == null) return null;
  if (finals > caught) return null;
  const line = typeof b.line === 'string' && LINE_RE.test(b.line) ? b.line : 'all';
  return { game: b.game, score, caught, finals, line, win: b.win === true };
}
