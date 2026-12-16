import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';
import { go } from '../lib/route.js';
import './Auth.css';

// 로그인한 뒤 돌아갈 곳 (#/login?next=/me). 이 사이트 안 주소만 받아요.
export const nextOf = (route) => { const n = new URLSearchParams(route.split('?')[1] || '').get('next') || '/me'; return /^\/[a-z-/]*$/.test(n) ? n : '/me'; };

export default function Login({ route }) {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (user) return <main className="auth"><div className="auth-card"><h1>이미 로그인했어요</h1><p className="auth-sub">{user.name}님, 반가워요.</p><a className="btn btn-hot" href="#/me">내 기록 보기</a></div></main>;

  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.email.trim() || !form.password) return setError('이메일과 비밀번호를 입력해 주세요.');
    setBusy(true);
    try { await login(form.email, form.password, form.remember); go(nextOf(route)); } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === 'remember' ? e.target.checked : e.target.value }));
  return (
    <main className="auth">
      <form className="auth-card" onSubmit={submit} noValidate>
        <p className="kicker">퇴치단 출입</p>
        <h1>로그인</h1>
        <p className="auth-sub">로그인하면 도감과 포획 기록이 계정에 저장되어 다른 기기에서도 이어져요. 로그인하지 않아도 게임은 그대로 할 수 있어요.</p>
        <label>이메일<input type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></label>
        <label>비밀번호<input type="password" autoComplete="current-password" value={form.password} onChange={set('password')} required /></label>
        <label className="auth-check"><input type="checkbox" checked={form.remember} onChange={set('remember')} />자동 로그인 (이 기기에서 계속 로그인)</label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-hot btn-big" disabled={busy}>{busy ? '확인 중…' : '로그인'}</button>
        <p className="auth-foot">처음이에요? <a href="#/signup">회원가입</a></p>
      </form>
    </main>
  );
}
