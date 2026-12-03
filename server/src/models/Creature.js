import mongoose from 'mongoose';

// 귀신·요괴 카드 한 장의 정보 (어린이판 탭의 다섯 질문 구성을 그대로 따릅니다)
const creatureSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // c001 ~
    name: { type: String, required: true },
    subtitle: { type: String, default: '' },
    aliases: { type: [String], default: [] },
    category: { type: String, required: true, index: true },
    rarity: { type: String, enum: ['common', 'rare', 'legend'], default: 'common', index: true },
    emoji: { type: String, default: '' },
    what: { type: String, default: '' }, // 어떤 존재일까?
    looks: { type: String, default: '' }, // 어떤 모습일까?
    does: { type: String, default: '' }, // 무슨 일을 할까?
    story: { type: String, default: '' }, // 전해지는 이야기
    tip: { type: String, default: '' } // 알아 두면 좋은 점
  },
  { timestamps: true }
);

export default mongoose.model('Creature', creatureSchema);
