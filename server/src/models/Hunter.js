import mongoose from 'mongoose';

// 새 웹(서울 귀신 퇴치단 성인판)의 포획 기록. 별명 하나에 원귀별 포획 수를 모아요.
const hunterSchema = new mongoose.Schema(
  {
    nameKey: { type: String, required: true, unique: true },
    name: { type: String, required: true, maxlength: 20 },
    catches: { type: Map, of: Number, default: {} },
    species: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    lastStation: { type: String, default: '' }
  },
  { timestamps: true }
);
hunterSchema.index({ species: -1, total: -1 });

export default mongoose.model('Hunter', hunterSchema);
