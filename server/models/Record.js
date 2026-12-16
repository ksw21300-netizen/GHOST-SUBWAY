import mongoose from 'mongoose';

// 공개 순위판: 퇴마사(Hunter) 한 명이 게임마다 가장 좋은 기록 하나를 남겨요.
// 기록은 본인이 '순위판에 올리기'를 눌렀을 때만 올라가요.
export const GAMES = ['marble', 'yut', 'ladder'];
const recordSchema = new mongoose.Schema(
  {
    hunter: { type: mongoose.Schema.Types.ObjectId, ref: 'Hunter', required: true },
    game: { type: String, enum: GAMES, required: true },
    name: { type: String, required: true, maxlength: 20 },
    score: { type: Number, default: 0, min: 0 },
    line: { type: String, default: 'all', maxlength: 16 },
    caught: { type: Number, default: 0, min: 0 },
    finals: { type: Number, default: 0, min: 0 },
    win: { type: Boolean, default: false },
    plays: { type: Number, default: 0 },
    bestAt: { type: Date },
    dayKey: { type: String, default: '' },
    dayCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);
recordSchema.index({ hunter: 1, game: 1 }, { unique: true });
recordSchema.index({ game: 1, score: -1 });
export default mongoose.model('Record', recordSchema);
