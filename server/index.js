import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import Hunter from './models/Hunter.js';

const PORT = Number(process.env.PORT) || 5000;

async function main() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET 이 없거나 32자보다 짧아요. server/.env 를 확인하세요. (.env.example 참고)');
  }
  await connectDB();
  // 순위표 색인을 지금 스키마에 맞춰요 (예전 색인이 남아 있으면 지워져요)
  await Hunter.syncIndexes().catch((err) => console.warn('[db] 순위표 색인 정리 실패:', err.message));

  // 운영 환경 점검: 프록시 뒤에서 TRUST_PROXY 를 안 켜면 모든 사용자가 같은 IP로 보여 속도 제한이 한꺼번에 걸려요
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.TRUST_PROXY) console.warn('[보안] TRUST_PROXY 가 비어 있어요. Render·Heroku·Nginx 같은 프록시 뒤라면 TRUST_PROXY=1 을 넣어 주세요.');
    if (!process.env.CLIENT_URL) console.warn('[보안] CLIENT_URL 이 비어 있어요. 배포한 화면 주소(https://…)를 넣어 주세요.');
  }

  createApp().listen(PORT, () => console.log(`[server] http://localhost:${PORT} 에서 실행 중`));
}

main().catch((err) => {
  console.error('[server] 시작하지 못했습니다:', err.message);
  process.exit(1);
});
