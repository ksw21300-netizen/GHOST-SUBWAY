import crypto from 'node:crypto';
import Player from '../models/Player.js';
import { httpError } from './games.js';

export function normalizeNickname(nickname = '') {
  if (typeof nickname !== 'string') return '';
  return nickname.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function hashPin(pin, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return { salt, hash };
}

export function verifyPin(pin, salt, hash) {
  const check = crypto.scryptSync(String(pin), salt, 32);
  const stored = Buffer.from(hash, 'hex');
  return stored.length === check.length && crypto.timingSafeEqual(stored, check);
}

export function newToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function validateLogin({ nickname, pin }) {
  const name = normalizeNickname(nickname);
  if (name.length < 2 || name.length > 12) throw httpError(400, '별명은 2~12글자로 지어 주세요.');
  if (!/^\d{4}$/.test(String(pin ?? ''))) throw httpError(400, '비밀번호는 숫자 4자리예요.');
  return { name, key: name.toLowerCase(), pin: String(pin) };
}

/** 요청 헤더의 x-player-token 으로 플레이어를 찾습니다. */
export async function requirePlayer(req, _res, next) {
  try {
    const token = req.get('x-player-token');
    if (!token || !/^[a-f0-9]{48}$/.test(token)) throw httpError(401, '먼저 별명으로 들어와 주세요.');
    const player = await Player.findOne({ token });
    if (!player) throw httpError(401, '다시 들어와 주세요.');
    req.player = player;
    next();
  } catch (err) {
    next(err);
  }
}
