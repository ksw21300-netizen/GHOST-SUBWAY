import mongoose from 'mongoose';

// 회원의 도감. 원귀 코드별로 잡은 횟수를 모아 두면 다른 기기에서 로그인해도 이어져요.
const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dex: { type: Map, of: Number, default: {} },
    species: { type: Number, default: 0 }, // 잡은 종류 수
    total: { type: Number, default: 0 }, // 잡은 횟수 합
  },
  { timestamps: true }
);

export default mongoose.model('Progress', progressSchema);
