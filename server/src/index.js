import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { seedCreatures } from './services/creatureStore.js';
import Creature from './models/Creature.js';

const PORT = Number(process.env.PORT) || 4000;

async function main() {
  await connectDB(process.env.MONGODB_URI);

  // 처음 실행할 때 카드 데이터가 없으면 자동으로 채웁니다
  if ((await Creature.estimatedDocumentCount()) === 0) await seedCreatures();

  const app = createApp({ clientOrigin: process.env.CLIENT_ORIGIN });
  app.listen(PORT, () => console.log(`[server] http://localhost:${PORT} 에서 실행 중`));
}

main().catch((err) => {
  console.error('[server] 시작하지 못했습니다:', err.message);
  process.exit(1);
});
