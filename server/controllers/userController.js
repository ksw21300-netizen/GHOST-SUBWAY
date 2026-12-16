import User from '../models/User.js';
import Hunter from '../models/Hunter.js';
import { signToken } from '../middleware/auth.js';
import { httpError } from '../middleware/error.js';

const text = (v) => (typeof v === 'string' ? v : '');

export async function register(req, res) {
  const email = text(req.body?.email).toLowerCase().trim();
  const name = text(req.body?.name).normalize('NFC').trim();
  const password = text(req.body?.password);
  const passwordConfirm = req.body?.passwordConfirm;
  // userType 은 받지 않아요: 회원가입은 항상 일반 회원
  if (passwordConfirm !== undefined && passwordConfirm !== password) throw httpError(400, '비밀번호 확인이 일치하지 않아요.');
  if (await User.exists({ email })) throw httpError(409, '이미 가입된 이메일이에요.');
  const user = await User.create({ email, name, password });
  res.status(201).json({ user });
}

export async function login(req, res) {
  const email = text(req.body?.email).toLowerCase().trim();
  const password = text(req.body?.password);
  if (!email || !password) throw httpError(400, '이메일과 비밀번호를 입력해 주세요.');
  const user = await User.findOne({ email }).select('+password');
  // 어느 쪽이 틀렸는지 알려 주지 않아요 (가입된 이메일을 추측하지 못하게)
  if (!user || !(await user.comparePassword(password))) throw httpError(401, '이메일 또는 비밀번호가 올바르지 않아요.');
  res.json({ token: signToken(user._id), user });
}

export async function getMe(req, res) {
  res.json({ user: req.user });
}

export async function updateMe(req, res) {
  const name = req.body?.name;
  if (name !== undefined) {
    req.user.name = text(name).normalize('NFC').trim();
    await req.user.save();
    await Hunter.updateOne({ user: req.user._id }, { $set: { name: req.user.name } }); // 순위표 이름도 같이
  }
  res.json({ user: req.user });
}

export async function listUsers(_req, res) {
  const users = await User.find().sort({ createdAt: -1 }).limit(200);
  res.json({ users });
}
