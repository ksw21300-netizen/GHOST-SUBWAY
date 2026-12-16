// 사용법: node scripts/makeAdmin.js 이메일   (먼저 그 이메일로 회원가입해 두세요)
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const email = process.argv[2];
if (!email) {
  console.error('사용법: node scripts/makeAdmin.js 이메일');
  process.exit(1);
}
await connectDB();
const user = await User.findOneAndUpdate({ email: email.toLowerCase().trim() }, { userType: 'admin' }, { returnDocument: 'after' });
console.log(user ? `관리자로 지정했습니다: ${user.email} (다시 로그인하면 관리자 메뉴가 보여요)` : `회원을 찾을 수 없습니다: ${email}`);
await mongoose.disconnect();
process.exit(user ? 0 : 1);
