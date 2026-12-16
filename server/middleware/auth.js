import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError } from './error.js';

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw httpError(500, 'JWT_SECRET 환경변수가 없거나 너무 짧아요.');
  return s;
};

export function signToken(userId) {
  return jwt.sign({ id: String(userId) }, secret(), { expiresIn: process.env.JWT_EXPIRES_IN || '7d', algorithm: 'HS256' });
}

async function userFromHeader(req) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return null;
  let payload;
  try {
    payload = jwt.verify(token, secret(), { algorithms: ['HS256'] });
  } catch {
    throw httpError(401, '로그인이 만료되었어요. 다시 로그인해 주세요.');
  }
  const user = await User.findById(payload.id);
  if (!user) throw httpError(401, '회원 정보를 찾을 수 없어요. 다시 로그인해 주세요.');
  return user;
}

// 로그인 확인: Authorization: Bearer <토큰>
export async function authenticate(req, _res, next) {
  try {
    const user = await userFromHeader(req);
    if (!user) throw httpError(401, '로그인이 필요해요.');
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// 로그인했으면 req.user 를 채우고, 안 했으면 그냥 지나가요 (손님도 쓸 수 있는 기능용)
export async function optionalAuth(req, _res, next) {
  try {
    req.user = await userFromHeader(req);
    next();
  } catch (err) {
    next(err);
  }
}

// 관리자 확인 (authenticate 다음에 사용)
export function requireAdmin(req, _res, next) {
  if (req.user?.userType !== 'admin') return next(httpError(403, '관리자만 사용할 수 있어요.'));
  next();
}
