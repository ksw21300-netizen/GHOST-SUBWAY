import Record, { GAMES } from '../models/Record.js';
import Hunter from '../models/Hunter.js';
import { httpError } from '../middleware/error.js';
import { cleanName, kstDay } from '../services/marble.js';
import { DAILY_SUBMIT_CAP, readRecord } from '../services/ranking.js';

const view = (r, i) => ({ id: String(r._id), rank: i + 1, name: r.name, score: r.score, line: r.line, caught: r.caught, finals: r.finals, win: r.win, plays: r.plays, at: r.bestAt });

// GET /api/ranking?game=marble  → 상위 50명
export async function listRanking(req, res) {
  const game = GAMES.includes(req.query.game) ? req.query.game : 'marble';
  const rows = await Record.find({ game, score: { $gt: 0 } }).sort({ score: -1, bestAt: 1 }).limit(50).lean();
  rows.sort((a, b) => b.score - a.score);
  res.json({ game, rows: rows.map(view) });
}

// POST /api/ranking  { game, line, score, caught, finals, win, name } → 내 최고 기록과 순위
export async function submitRecord(req, res) {
  const rec = readRecord(req.body);
  if (!rec) throw httpError(400, '기록 형식이 올바르지 않아요.');
  const name = req.body?.name ? cleanName(req.body.name) : req.hunter.name;
  const today = kstDay();
  let r = await Record.findOne({ hunter: req.hunter._id, game: rec.game });
  const used = r?.dayKey === today ? r.dayCount || 0 : 0;
  if (used >= DAILY_SUBMIT_CAP) throw httpError(429, '오늘 올릴 수 있는 기록을 다 채웠어요. 내일 다시 도전해 주세요.');
  const better = !r || rec.score > (r.score || 0);
  const set = { name, dayKey: today, dayCount: used + 1, ...(better ? { score: rec.score, line: rec.line, caught: rec.caught, finals: rec.finals, win: rec.win, bestAt: new Date() } : {}) };
  r = await Record.findOneAndUpdate({ hunter: req.hunter._id, game: rec.game }, { $set: set, $inc: { plays: 1 }, $setOnInsert: { hunter: req.hunter._id, game: rec.game } }, { upsert: true, returnDocument: 'after' });
  if (name !== req.hunter.name) await Hunter.updateOne({ _id: req.hunter._id }, { $set: { name } });
  const above = await Record.countDocuments({ game: rec.game, score: { $gt: r.score } });
  res.status(better ? 201 : 200).json({ improved: better, best: r.score, rank: above + 1, record: view(r, above) });
}
