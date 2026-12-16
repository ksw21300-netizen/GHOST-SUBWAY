import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';
import { go } from '../lib/route.js';
import './Auth.css';

export default function Signup() {
  const { user, register, login } = useAuth();
  const [form, setForm] = useState({ email: '', name: '', password: '', passwordConfirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (user) { go('/me'); return null; }

  const check = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return '이메일 형식이 올바르지 않아요.';
    if (form.name.trim().length < 2 || form.name.trim().length > 20) return '퇴마사 이름은 2~20자로 정해 주세요.';
    if (form.password.length < 8) return '비밀번호는 8자 이상이어야 해요.';
    if (form.password !== form.passwordConfirm) return '비밀번호 확인이 일치하지 않아요.';
    return '';
  };
  const submit = async (e) => {
    e.preventDefault();
    const msg = check(); setError(msg); if (msg) return;
    setBusy(true);
    try {
      await register(form);
      await login(form.email, form.password, true); // 가입하면 바로 로그인
      go('/me');
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <main className="auth">
      <form className="auth-card" onSubmit={submit} noValidate>
        <p className="kicker">퇴치단 입단</p>
        <h1>회원가입</h1>
        <p className="auth-sub">이메일, 퇴마사 이름, 비밀번호만 받아요. 이 기기에 모아 둔 도감은 가입하면 계정으로 옮겨져요.</p>
        <label>이메일<input type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></label>
        <label>퇴마사 이름 <small>(순위표에 보여요, 2~20자)</small><input autoComplete="nickname" maxLength={20} value={form.name} onChange={set('name')} required /></label>
        <label>비밀번호 <small>(8자 이상)</small><input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required /></label>
        <label>비밀번호 확인<input type="password" autoComplete="new-password" value={form.passwordConfirm} onChange={set('passwordConfirm')} required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-hot btn-big" disabled={busy}>{busy ? '가입하는 중…' : '가입하고 시작하기'}</button>
        <p className="auth-foot">이미 가입했어요? <a href="#/login">로그인</a></p>
      </form>
    </main>
  );
}
