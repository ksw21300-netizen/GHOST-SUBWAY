// 윷놀이·사다리 이어하기: 판이 바뀔 때마다 이 기기에 저장하고, 다시 들어오면 그 판부터 이어서 해요.
// 저장본은 각 게임의 검사 함수(isValidYutSave, isValidLadderSave)를 통과할 때만 써요.
import { getState, setState } from './store.js';

const VERSION = 1;

/** 저장본 읽기. 없거나 망가졌으면 null (망가진 저장본은 지워요) */
export function loadSave(kind, isValid) {
  const s = getState()[kind];
  if (!s) return null;
  let ok = false;
  try { ok = s.v === VERSION && isValid(s); } catch { ok = false; }
  if (!ok) { clearSave(kind); return null; }
  return s;
}

/** 저장 (data 가 null 이면 지우기) */
export function writeSave(kind, data) {
  setState((st) => ({ ...st, [kind]: data ? { v: VERSION, at: Date.now(), ...data } : null }));
}
export const clearSave = (kind) => writeSave(kind, null);
