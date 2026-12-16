import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../../api/client.js';
import { Empty, ErrorBox, Loading } from '../../components/Status.jsx';
import '../Auth.css';

const fmt = (d) => new Date(d).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });

// 관리자 대시보드: 회원 수, 오늘 가입, 순위표 기록, 많이 잡힌 원귀, 최근 가입 회원
export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => { setError(''); setData(null); api('GET', '/api/admin/stats').then(setData).catch((e) => setError(errorMessage(e))); }, []);
  useEffect(load, [load]);
  return (
    <main className="auth">
      <div className="auth-card wide">
        <p className="kicker">관리자</p>
        <h1>대시보드</h1>
        {error ? <ErrorBox message={error} onRetry={load} /> : !data ? <Loading /> : (
          <>
            <div className="me-stats">
              <div><b>{data.userCount}</b><span>전체 회원</span></div>
              <div><b>{data.todayUsers}</b><span>오늘 가입</span></div>
              <div><b>{data.hunterCount}</b><span>순위표 퇴마사</span></div>
              <div><b>{data.totalCatches}</b><span>전체 포획</span></div>
            </div>
            <h2 className="ad-h">많이 잡힌 원귀</h2>
            {data.topGhosts.length ? <ol className="ad-list">{data.topGhosts.map((g) => <li key={g.code}><b>{g.name}</b><span>{g.count}번</span></li>)}</ol> : <Empty text="아직 포획 기록이 없어요." />}
            <h2 className="ad-h">최근 가입 회원</h2>
            {data.recentUsers.length ? (
              <ol className="ad-list">{data.recentUsers.map((u) => <li key={u._id}><b>{u.name}</b><span>{u.email}{u.userType === 'admin' ? ' · 관리자' : ''}</span><small>{fmt(u.createdAt)}</small></li>)}</ol>
            ) : <Empty text="아직 가입한 회원이 없어요." />}
            <button type="button" className="btn btn-ghost btn-small" onClick={load}>새로 고침</button>
          </>
        )}
      </div>
    </main>
  );
}
