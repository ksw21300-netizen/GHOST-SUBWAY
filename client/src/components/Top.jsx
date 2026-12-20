import { useEffect, useRef, useState } from 'react';
import TALISMAN_IMG from '../assets/boards/talisman.webp';
import { useAuth } from '../context/AuthContext.jsx';
import { go } from '../lib/route.js';

const LINKS = [['/', '홈'], ['/games', '게임'], ['/dex', '도감'], ['/fortune', '운세'], ['/story', '영화'], ['/videos', '영상'], ['/madang', '놀이 마당'], ['/arcade', '오락실'], ['/shop', '상점'], ['/ranking', '순위판'], ['/stations', '역 안내도'], ['/test', '테스트', 'admin']];

export default function Top({ route }) {
  const { user, isAdmin, logout } = useAuth();
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false); // 휴대폰 메뉴
  const [mine, setMine] = useState(false); // OOO님 메뉴
  const mineRef = useRef(null);
  useEffect(() => { const f = () => setSolid(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => { setMenu(false); setMine(false); }, [route]);
  useEffect(() => {
    if (!mine) return undefined;
    const close = (e) => { if (!mineRef.current?.contains(e.target)) setMine(false); };
    const esc = (e) => e.key === 'Escape' && setMine(false);
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [mine]);
  const cur = (p) => (route === p ? 'page' : undefined);
  return (
    <header className={`top${solid || route !== '/' ? ' solid' : ''}${menu ? ' open' : ''}`}>
      <a className="brand" href="#/" aria-label="Ghost Subway 홈"><img className="brand-tal" src={TALISMAN_IMG} alt="" draggable="false" /><span>GHOST SUBWAY</span></a>
      <nav className="nav" aria-label="주 메뉴">
        <span className="nav-links" id="nav-links">
          <a className="nav-m nav-start" href="#/lines">게임 시작</a>
          {LINKS.filter(([, , only]) => !only || isAdmin).map(([p, t]) => <a key={p} href={`#${p}`} aria-current={cur(p)}>{t}</a>)}
          {!user && <a className="nav-m" href="#/login" aria-current={cur('/login')}>로그인</a>}
          {user && <a className="nav-m" href="#/me" aria-current={cur('/me')}>내 기록</a>}
          {isAdmin && <a className="nav-m" href="#/admin" aria-current={cur('/admin')}>관리자</a>}
          {user && <button type="button" className="nav-m nav-out" onClick={() => { logout(); go('/'); }}>로그아웃</button>}
        </span>
        {user ? (
          <span className="me-menu nav-d" ref={mineRef}>
            <button type="button" className="me-btn" aria-expanded={mine} aria-haspopup="menu" onClick={() => setMine((v) => !v)}>{user.name}님<span aria-hidden="true"> ▾</span></button>
            {mine && (
              <span className="me-drop" role="menu">
                <a role="menuitem" href="#/me">내 기록</a>
                {isAdmin && <a role="menuitem" href="#/admin">관리자 대시보드</a>}
                <button role="menuitem" type="button" onClick={() => { logout(); go('/'); }}>로그아웃</button>
              </span>
            )}
          </span>
        ) : <a className="nav-d nav-login" href="#/login" aria-current={cur('/login')}>로그인</a>}
        <a className="btn btn-hot" href="#/lines">게임 시작</a>
        <button type="button" className="nav-burger" aria-expanded={menu} aria-controls="nav-links" aria-label={menu ? '메뉴 닫기' : '메뉴 열기'} onClick={() => setMenu((v) => !v)}>
          <span aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
