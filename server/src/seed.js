// 사용법: npm run seed          (없으면 넣고, 있으면 최신 내용으로 맞춤)
//        npm run seed -- --reset  (카드를 모두 지우고 다시 넣음. 플레이어 기록은 그대로)
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { seedCreatures } from './services/creatureStore.js';

const reset = process.argv.includes('--reset');

connectDB(process.env.MONGODB_URI)
  .then(() => seedCreatures({ reset }))
  .then(() => mongoose.disconnect())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
