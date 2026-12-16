import mongoose from 'mongoose';

// 새 웹(고스트 서브웨이)의 포획 기록. 기기마다 받은 퇴마사 토큰 하나에 원귀별 포획 수를 모아요.
// 별명은 겹쳐도 돼요(순위표에 보이는 이름일 뿐). 본인 확인은 토큰 지문(tokenHash)으로 해요.
const hunterSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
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

export default mongoose.model('Hunter', hunterSchema);
