// MongoDB 없이 회원 기능을 시험하는 연습용 서버:  npm run dev:memory
// 회원·도감·순위표가 메모리에만 저장돼서, 서버를 끄면 모두 사라져요. 실제 운영에는 쓰지 마세요.
import 'dotenv/config';
import crypto from 'node:crypto';
import { installFakeDb } from '../test/fakeDb.js';

if (process.env.NODE_ENV === 'production') {
  console.error('[memory] 운영 환경(NODE_ENV=production)에서는 쓸 수 없어요.');
  process.exit(1);
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex'); // 켤 때마다 새로
installFakeDb();
const { createApp } = await import('../app.js');
const { default: User } = await import('../models/User.js');
// 관리자 화면을 시험할 수 있게 관리자 계정을 하나 만들어 둬요 (비밀번호는 켤 때마다 새로)
const adminPassword = crypto.randomBytes(6).toString('hex');
await User.create({ email: 'admin@ghost-subway.test', name: '연습 관리자', password: adminPassword, userType: 'admin' });
const PORT = Number(process.env.PORT) || 5000;
createApp().listen(PORT, () => console.log(`[memory] 연습용 서버 http://localhost:${PORT} (MongoDB 없음, 끄면 기록이 사라져요)\n[memory] 연습 관리자: admin@ghost-subway.test / ${adminPassword}`));
