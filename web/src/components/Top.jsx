import { useEffect, useState } from 'react';
import { Logo } from './Icons.jsx';
export default function Top({ route }) {
  const [solid, setSolid] = useState(false);
  useEffect(() => { const f = () => setSolid(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  return (
    <header className={`top${solid || route !== '/' ? ' solid' : ''}`}>
      <a className="brand" href="#/" aria-label="Ghost Treasure 홈"><Logo /><span>Ghost Treasure<small>고스트 트레저</small></span></a>
      <nav className="nav" aria-label="주 메뉴">
        <a className="hide-m" href="#/" aria-current={route === '/' ? 'page' : undefined}>홈</a>
        <a href="#/games" aria-current={route === '/games' ? 'page' : undefined}>게임</a>
        <a href="#/dex" aria-current={route === '/dex' ? 'page' : undefined}>도감</a>
        <a className="hide-m" href="#/stations" aria-current={route === '/stations' ? 'page' : undefined}>역 안내도</a>
        <a className="hide-m" href="#/test" aria-current={route === '/test' ? 'page' : undefined}>테스트</a>
        <a className="btn btn-hot" href="#/games">게임 시작</a>
      </nav>
    </header>
  );
}
