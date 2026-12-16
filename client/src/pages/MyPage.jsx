import { useState } from 'react';
import { useAuth, syncDex } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';
import { useStore } from '../lib/store.js';
import { go } from '../lib/route.js';
import GHOSTS from '../data/ghosts.json';
import './Auth.css';

const fmt = (d) => (d ? new Date(d).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }) : '아직 없음');

// 내 기록: 퇴마사 이름 바꾸기, 도감 저장 상태, 로그아웃
export default function MyPage() {
  const { user, logout, updateName } = useAuth();
  const dex = useStore((s) => s.dex);
  const syncedAt = useStore((s) => s.syncedAt);
  const [name, setName] = useState(user.name);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const species = Object.keys(dex).length;
  const total = Object.values(dex).reduce((a, n) => a + n, 0);
  const byRarity = (r) => GHOSTS.filter((g) => g.rarity === r && dex[g.code]).length;

  const run = async (f, ok) => { setBusy(true); setMsg(''); try { await f(); setMsg(ok); } catch (err) { setMsg(errorMessage(err)); } finally { setBusy(false); } };
  return (
    <main className="auth">
      <div className="auth-card wide">
        <p className="kicker">내 기록</p>
        <h1>{user.name}</h1>
        <p className="auth-sub">{user.email} · {user.userType === 'admin' ? '관리자' : '퇴치단원'} · 가입 {fmt(user.createdAt)}</p>
        <div className="me-stats">
          <div><b>{species}</b><span>/ {GHOSTS.length}종 잡음</span></div>
          <div><b>{total}</b><span>번 포획</span></div>
          <div><b>{byRarity('legend')}</b><span>전설 원귀</span></div>
          <div><b>{byRarity('rare')}</b><span>희귀 원귀</span></div>
        </div>
        <p className="auth-sub">도감이 계정에 저장된 때: {fmt(syncedAt)}</p>
        <div className="me-row">
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => run(syncDex, '도감을 계정에 저장했어요.')}>지금 도감 저장하기</button>
          <a className="btn btn-ghost" href="#/dex">도감 보기</a>
        </div>
        <form className="me-name" onSubmit={(e) => { e.preventDefault(); run(() => updateName(name), '퇴마사 이름을 바꿨어요.'); }}>
          <label>퇴마사 이름 (순위표에 보여요)<input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} /></label>
          <button type="submit" className="btn btn-hot" disabled={busy || name.trim() === user.name || name.trim().length < 2}>이름 바꾸기</button>
        </form>
        {msg && <p className="auth-note" role="status">{msg}</p>}
        <div className="me-row">
          {user.userType === 'admin' && <a className="btn btn-ghost" href="#/admin">관리자 대시보드</a>}
          <button type="button" className="btn btn-ghost" onClick={() => { logout(); go('/'); }}>로그아웃</button>
        </div>
        <p className="auth-foot">로그아웃해도 이 기기의 도감은 남아 있어요. 다음에 로그인하면 다시 합쳐져요.</p>
      </div>
    </main>
  );
}
