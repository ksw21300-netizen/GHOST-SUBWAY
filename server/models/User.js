import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// 회원. 게임에 필요한 것만 받아요: 이메일, 퇴마사 이름(별명), 비밀번호. 주소·전화번호는 받지 않아요.
const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, '이메일을 입력해 주세요.'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [100, '이메일이 너무 길어요.'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, '이메일 형식이 올바르지 않아요.'],
    },
    name: {
      type: String,
      required: [true, '퇴마사 이름을 입력해 주세요.'],
      trim: true,
      minlength: [2, '퇴마사 이름은 2자 이상이어야 해요.'],
      maxlength: [20, '퇴마사 이름은 20자까지예요.'],
      match: [/^[^<>\u0000-\u001f]+$/, '퇴마사 이름에 쓸 수 없는 글자가 있어요.'],
    },
    password: {
      type: String,
      required: [true, '비밀번호를 입력해 주세요.'],
      minlength: [8, '비밀번호는 8자 이상이어야 해요.'],
      maxlength: [72, '비밀번호는 72자까지예요.'], // bcrypt 는 72바이트까지만 읽어요
      select: false,
    },
    // 회원가입은 항상 일반 회원. 관리자는 scripts/makeAdmin.js 로만 지정해요.
    userType: { type: String, enum: ['customer', 'admin'], default: 'customer', required: true },
  },
  { timestamps: true }
);

// Mongoose 9: pre 훅은 next() 없이 async 함수로 작성
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(String(plain), this.password);
};

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
