import mongoose from 'mongoose';

// 순위표용 포획 기록. 손님은 기기마다 받은 퇴마사 토큰(지문 tokenHash)으로, 회원은 계정(user)으로 본인을 확인해요.
// 이름은 겹쳐도 돼요(순위표에 보이는 이름일 뿐).
const hunterSchema = new mongoose.Schema(
  {
    tokenHash: { type: String },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, maxlength: 20 },
    catches: { type: Map, of: Number, default: {} },
    species: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    lastStation: { type: String, default: '' },
    dayKey: { type: String, default: '' }, // 하루 상한을 세는 날짜 (한국 시간)
    dayCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);
hunterSchema.index({ species: -1, total: -1 });
// 토큰 하나·회원 한 명에 기록 하나 (값이 있는 것끼리만 겹치지 않게)
hunterSchema.index({ tokenHash: 1 }, { unique: true, partialFilterExpression: { tokenHash: { $type: 'string' } } });
hunterSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } });

export default mongoose.model('Hunter', hunterSchema);
