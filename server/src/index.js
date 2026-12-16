import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { seedCreatures } from './services/creatureStore.js';
import Creature from './models/Creature.js';
import Hunter from './models/Hunter.js';

const PORT = Number(process.env.PORT) || 4000;

async function main() {
  await connectDB(process.env.MONGODB_URI);

  // 처음 실행할 때 카드 데이터가 없으면 자동으로 채웁니다
  if ((await Creature.estimatedDocumentCount()) === 0) await seedCreatures();

  // 순위표 색인을 지금 스키마에 맞춰요 (예전 '별명당 하나' 색인이 남아 있으면 지워져요)
  await Hunter.syncIndexes().catch((err) => console.warn('[db] 순위표 색인 정리 실패:', err.message));

  // 운영 환경 점검: 프록시 뒤에서 TRUST_PROXY 를 안 켜면 모든 사용자가 같은 IP로 보여 속도 제한이 한꺼번에 걸려요
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.TRUST_PROXY) console.warn('[보안] TRUST_PROXY 가 비어 있어요. Render·Fly·Nginx 같은 프록시 뒤라면 TRUST_PROXY=1 을 넣어 주세요. (안 넣으면 모든 사용자가 같은 IP로 보여 한꺼번에 막혀요)');
    if (!process.env.CLIENT_ORIGIN) console.warn('[보안] CLIENT_ORIGIN 이 비어 있어요. 배포한 웹 주소(https://…)를 넣어 주세요.');
  }

  const app = createApp({ clientOrigin: process.env.CLIENT_ORIGIN });
  app.listen(PORT, () => console.log(`[server] http://localhost:${PORT} 에서 실행 중`));
}

main().catch((err) => {
  console.error('[server] 시작하지 못했습니다:', err.message);
  process.exit(1);
});
