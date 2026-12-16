import Progress from '../models/Progress.js';
import { GHOST_CODES } from '../services/ghosts.js';
import { httpError } from '../middleware/error.js';

export const MAX_COUNT = 9999;

/** 보낸 도감에서 있는 원귀 코드와 0~9999 정수만 남겨요. 형식이 틀리면 null */
export function readDex(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const [code, n] of Object.entries(raw)) {
    if (!GHOST_CODES.has(code)) continue;
    const v = Math.floor(Number(n));
    if (Number.isFinite(v) && v > 0) out[code] = Math.min(v, MAX_COUNT);
  }
  return out;
}

/** 서버 도감과 기기 도감을 합쳐요: 원귀마다 더 큰 횟수를 남겨요 (어느 기기에서 잡았든 사라지지 않게) */
export function mergeDex(a, b) {
  const out = { ...a };
  for (const [code, n] of Object.entries(b)) out[code] = Math.max(out[code] || 0, n);
  return out;
}

const view = (p) => {
  const dex = Object.fromEntries(p?.dex || []);
  return { dex, species: Object.keys(dex).length, total: Object.values(dex).reduce((s, n) => s + n, 0), updatedAt: p?.updatedAt || null };
};

export async function getMyProgress(req, res) {
  const p = await Progress.findOne({ user: req.user._id });
  res.json(view(p));
}

// PUT /api/progress  { dex: { g001: 2, … } } → 합친 결과
export async function syncMyProgress(req, res) {
  const incoming = readDex(req.body?.dex);
  if (!incoming) throw httpError(400, '도감 형식이 올바르지 않아요.');
  const current = await Progress.findOne({ user: req.user._id });
  const merged = mergeDex(Object.fromEntries(current?.dex || []), incoming);
  const { species, total } = view({ dex: Object.entries(merged) });
  const p = await Progress.findOneAndUpdate(
    { user: req.user._id },
    { $set: { dex: merged, species, total } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );
  res.json(view(p));
}
