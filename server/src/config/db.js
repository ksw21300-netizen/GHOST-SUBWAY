import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) throw new Error('MONGODB_URI 가 설정되지 않았습니다. server/.env 파일을 확인하세요.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] MongoDB 연결 완료');
  return mongoose.connection;
}
