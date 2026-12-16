import mongoose from 'mongoose';
import { ACHIEVEMENT_MAP, dailyAvailable, publicAchievement } from '../services/progress.js';

const ownedCardSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    count: { type: Number, default: 1 },
    firstAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    nickname: { type: String, required: true, trim: true },
    nicknameKey: { type: String, required: true, unique: true }, // 대소문자·공백 무시용
    pinSalt: { type: String, required: true },
    pinHash: { type: String, required: true },
    token: { type: String, required: true, index: true },
    cards: { type: [ownedCardSchema], default: [] },
    shards: { type: Number, default: 0 }, // 부적 조각 (중복 카드로 모임)
    achievements: { type: [String], default: [] }, // 얻은 칭호 id
    title: { type: String, default: null }, // 이름 옆에 다는 칭호 id
    lastDailyAt: { type: Date, default: null }, // 마지막 출석 선물 받은 때
    // 지하철 귀신 사냥 보드판
    board: {
      line: { type: String, default: null }, // 지금 탄 노선 ('1'~'9')
      pos: { type: Number, default: 0 }, // 노선 안 역 번호
      dir: { type: Number, default: 1 }, // 1: 정방향, -1: 반대 방향
      tickets: { type: Number, default: 10 }, // 승차권 (주사위 한 번에 1장)
      freeRoll: { type: Boolean, default: false }, // 더블·급행열차로 얻은 공짜 굴림
      pending: { type: String, default: null }, // 아직 끝나지 않은 귀신 출몰(세션 id)
      caught: { type: Map, of: String, default: {} }, // 역 → 마지막으로 퇴치한 날짜
      linesCaught: { type: [String], default: [] }, // 귀신을 잡아 본 노선들
      catches: { type: Number, default: 0 } // 퇴치한 횟수
    },
    stats: {
      plays: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      byGame: { type: Map, of: Number, default: {} }, // 게임별 승리 횟수
      dailyCount: { type: Number, default: 0 },
      dailyStreak: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

playerSchema.methods.ownedCodes = function ownedCodes() {
  return new Set(this.cards.map((c) => c.code));
};

playerSchema.methods.toPublic = function toPublic() {
  const title = this.title && ACHIEVEMENT_MAP.get(this.title);
  return {
    id: this._id.toString(),
    nickname: this.nickname,
    title: title ? publicAchievement(title) : null,
    uniqueCards: this.cards.length,
    totalCards: this.cards.reduce((sum, c) => sum + c.count, 0),
    shards: this.shards,
    achievements: this.achievements,
    dailyAvailable: dailyAvailable(this),
    board: {
      line: this.board?.line ?? null,
      pos: this.board?.pos ?? 0,
      dir: this.board?.dir ?? 1,
      tickets: this.board?.tickets ?? 10,
      freeRoll: Boolean(this.board?.freeRoll),
      pending: this.board?.pending ?? null,
      linesCaught: this.board?.linesCaught ?? [],
      catches: this.board?.catches ?? 0
    },
    stats: {
      plays: this.stats.plays,
      wins: this.stats.wins,
      byGame: Object.fromEntries(this.stats.byGame || []),
      dailyCount: this.stats.dailyCount,
      dailyStreak: this.stats.dailyStreak
    }
  };
};

export default mongoose.model('Player', playerSchema);
