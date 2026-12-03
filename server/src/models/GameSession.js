import mongoose from 'mongoose';

// 한 판의 게임. 정답·섞은 순서 같은 비밀 정보는 서버에만 보관합니다.
const gameSessionSchema = new mongoose.Schema({
  player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true, index: true },
  gameType: { type: String, required: true },
  difficulty: { type: String, required: true },
  secret: { type: mongoose.Schema.Types.Mixed, required: true },
  finished: { type: Boolean, default: false },
  won: { type: Boolean, default: false },
  rewardCode: { type: String, default: null },
  // 2시간이 지난 판은 MongoDB가 자동으로 지웁니다 (TTL 인덱스)
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 2 }
});

export default mongoose.model('GameSession', gameSessionSchema);
