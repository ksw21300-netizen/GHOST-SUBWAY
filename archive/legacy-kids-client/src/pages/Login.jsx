import { useState } from 'react';
import { usePlayer } from '../context/PlayerContext.jsx';

export default function Login({ onWelcome }) {
  const { login, meta } = usePlayer();
  const [nickname, setNickname] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await login(nickname, pin);
      if (res.welcomeCard) onWelcome?.({ card: { ...res.welcomeCard, owned: true, count: 1 }, isNew: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login-hero" aria-hidden="true">
        <span className="hero-card">🦊</span>
        <span className="hero-card">👻</span>
        <span className="hero-card">🐉</span>
      </div>
      <h1>서울 귀신 퇴치단</h1>
      <p className="login-lead">
        서울 지하철역에 숨은 옛이야기 속 귀신을 찾아 부적 카메라로 퇴치하고 카드를 모아요.
        <br />
        {meta?.total || ''}장을 모두 모아 도감을 완성해 보세요!
      </p>
      <form className="login-form" onSubmit={submit}>
        <label>
          별명
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            placeholder="예: 도깨비대장"
            autoComplete="nickname"
            required
          />
        </label>
        <label>
          비밀번호 (숫자 4자리)
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            inputMode="numeric"
            type="password"
            placeholder="••••"
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-big" disabled={busy} type="submit">
          {busy ? '들어가는 중…' : '시작하기'}
        </button>
        <p className="login-note">
          처음 쓰는 별명이면 새로 만들어지고, 첫 카드 한 장을 선물로 받아요.
          <br />
          진짜 이름이나 전화번호는 쓰지 마세요.
        </p>
        <a className="login-test" href="#/camera-test">
          먼저 부적 카메라 시험장에서 연습해 보기
        </a>
      </form>
    </div>
  );
}
