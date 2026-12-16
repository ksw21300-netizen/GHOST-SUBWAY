import mongoose from 'mongoose';

export async function connectDB() {
  // 배포용 Atlas 주소가 있으면 우선 사용, 없으면 로컬 MongoDB 사용 (MONGODB_URI 는 예전 이름)
  const uri =
    process.env.MONGODB_ATLAS_URL ||
    process.env.MONGODB_URL ||
    process.env.MONGODB_URI ||
    'mongodb://127.0.0.1:27017/ghost-subway';
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`[db] MongoDB 연결 완료 (${process.env.MONGODB_ATLAS_URL ? 'Atlas' : '로컬'})`);
  return mongoose.connection;
}
