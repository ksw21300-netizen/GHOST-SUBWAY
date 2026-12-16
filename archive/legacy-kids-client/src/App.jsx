import { useEffect, useState } from 'react';
import CardReveal from './components/CardReveal.jsx';
import { usePlayer } from './context/PlayerContext.jsx';
import Badges from './pages/Badges.jsx';
import CameraTest from './pages/CameraTest.jsx';
import Collection from './pages/Collection.jsx';
import GamePage from './pages/GamePage.jsx';
import Lobby from './pages/Lobby.jsx';
import Subway from './pages/Subway.jsx';
import Login from './pages/Login.jsx';
import { go, useHashRoute } from './useHashRoute.js';
import { isMuted, onMuteChange, setMuted } from './utils/sound.js';
import { applyTheme, getTheme } from './utils/theme.js';

export default function App() {
  const { player, meta, loading, error, logout, badges } = usePlayer();
  const [route, param] = useHashRoute();
  const [welcome, setWelcome] = useState(null);
  const [muted, setMutedState] = useState(isMuted);
  useEffect(() => onMuteChange(setMutedState), []);
  const [theme, setTheme] = useState(getTheme);
  const toggleTheme = () => {
    const next = theme === 'day' ? 'night' : 'day';
    applyTheme(next);
    setTheme(next);
  };
  const tabs = player && (
    <>
      <button type="button" className={route === 'subway' ? 'on' : ''} onClick={() => go('/subway')}>
        <span className="tab-icon" aria-hidden="true">🚇</span>
        <span>출동</span>
      </button>
      <button type="button" className={!route || route === 'game' ? 'on' : ''} onClick={() => go('/')}>
        <span className="tab-icon" aria-hidden="true">🎯</span>
        <span>훈련소</span>
      </button>
      <button type="button" className={route === 'collection' ? 'on' : ''} onClick={() => go('/collection')}>
        <span className="tab-icon" aria-hidden="true">📖</span>
        <span>
          도감 <b>{player.uniqueCards}</b>
        </span>
      </button>
      <button type="button" className={route === 'badges' ? 'on' : ''} onClick={() => go('/badges')}>
        <span className="tab-icon" aria-hidden="true">🏅</span>
        <span>칭호</span>
      </button>
    </>
  );
  const themeButton = (
    <button
      type="button"
      className="mute"
      onClick={toggleTheme}
      aria-label={theme === 'day' ? '밤 화면으로 바꾸기' : '낮 화면으로 바꾸기'}
      title={theme === 'day' ? '밤 화면으로 바꾸기' : '낮 화면으로 바꾸기'}
    >
      {theme === 'day' ? '🌙' : '☀️'}
    </button>
  );

  if (loading) return <div className="center loading">불을 밝히는 중…</div>;
  if (error && !meta) {
    return (
      <div className="center">
        <p className="error">{error}</p>
        <p>server 폴더에서 <code>npm run dev</code> 로 서버를 먼저 켜 주세요.</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="logo" type="button" onClick={() => go('/')}>
          <span className="seal" aria-hidden="true">
            귀
          </span>
          서울 귀신 퇴치단
        </button>
        {!player && <nav>{themeButton}</nav>}
        {player && (
          <nav>
            <span className="main-tabs">{tabs}</span>
            <button
              type="button"
              className="mute"
              onClick={() => setMuted(!muted)}
              aria-label={muted ? '소리 켜기' : '소리 끄기'}
              title={muted ? '소리 켜기' : '소리 끄기'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
            {themeButton}
            <span className="who">
              {player.title && <span className="who-title">{player.title.icon} {player.title.title}</span>}
              {player.nickname}
            </span>
            <button type="button" className="logout" onClick={logout}>
              나가기
            </button>
          </nav>
        )}
      </header>

      <main>
        {route === 'camera-test' && <CameraTest />}
        {!player && route !== 'camera-test' && <Login onWelcome={setWelcome} />}
        {player && route === 'game' && <GamePage key={param} gameType={param} />}
        {player && route === 'collection' && <Collection openCode={param} />}
        {player && route === 'badges' && <Badges />}
        {player && route === 'subway' && <Subway />}
        {player && !['game', 'collection', 'badges', 'subway', 'camera-test'].includes(route) && <Lobby />}
      </main>

      {player && <nav className="tabbar">{tabs}</nav>}

      <footer className="footer">
        카드 내용은 「한국 귀신·요괴·괴물 총람 (어린이·청소년판)」에서 가져왔어요. 옛이야기 속 존재들이니 무서워하지 마세요!
      </footer>

      <div className="badge-toasts" aria-live="polite">
        {badges.map((b) => (
          <div key={b.key} className="badge-toast">
            <span className="badge-toast-icon">{b.icon}</span>
            <span>
              <small>새 칭호를 얻었어요!</small>
              <b>{b.title}</b>
            </span>
          </div>
        ))}
      </div>

      {welcome && player && (
        <CardReveal
          reward={welcome}
          onClose={() => setWelcome(null)}
          onAgain={() => {
            setWelcome(null);
            go('/');
          }}
          againLabel="게임하러 가기"
          onDetail={() => {
            setWelcome(null);
            go(`/collection/${welcome.card.code}`);
          }}
        />
      )}
    </div>
  );
}
