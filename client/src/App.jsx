import { useRoute, go } from './lib/route.js';
import { useAuth } from './context/AuthContext.jsx';
import Top from './components/Top.jsx';
import { Loading } from './components/Status.jsx';
import Home from './pages/Home.jsx';
import Play from './pages/Play.jsx';
import Dex from './pages/Dex.jsx';
import ArTest from './pages/ArTest.jsx';
import Yut from './pages/Yut.jsx';
import Ladder from './pages/Ladder.jsx';
import Games from './pages/Games.jsx';
import TestCenter from './pages/TestCenter.jsx';
import Stations from './pages/Stations.jsx';
import LinePick from './pages/LinePick.jsx';
import VideoCheck from './pages/VideoCheck.jsx';
import FortunePage from './pages/FortunePage.jsx';
import Ranking from './pages/Ranking.jsx';
import Madang from './pages/Madang.jsx';
import Shop from './pages/Shop.jsx';
import Arcade from './pages/Arcade.jsx';
import Hell from './pages/Hell.jsx';
import HellNotice from './components/HellNotice.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import MyPage from './pages/MyPage.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import Story from './pages/Story.jsx';
import Videos from './pages/Videos.jsx';

// 화면 주소 목록 (#/주소). member() 는 로그인이 필요한 화면, admin() 은 관리자 전용
const PAGES = {
  '/': Home, '/dex': Dex, '/ar-test': ArTest, '/games': Games, '/stations': Stations, '/check': VideoCheck, '/fortune': FortunePage, '/lines': LinePick, '/ranking': Ranking, '/madang': Madang, '/shop': Shop, '/arcade': Arcade, '/hell': Hell, '/story': Story, '/videos': Videos,
  '/login': Login, '/signup': Signup,
};
const MEMBER = { '/me': MyPage };
const ADMIN = { '/admin': AdminDashboard, '/test': TestCenter }; // 테스트 화면도 관리자만
const FULLSCREEN = { '/play': Play, '/yut': Yut, '/ladder': Ladder }; // 게임 화면은 위 메뉴 없이

function Guard({ need, path, children }) {
  const { user, ready, isAdmin } = useAuth();
  if (!ready) return <main className="auth"><Loading text="로그인 확인 중…" /></main>;
  if (!user) {
    // 로그아웃하며 다른 화면으로 가는 중이면 그대로 두고, 아니면 로그인 화면으로
    if ((window.location.hash.replace(/^#/, '').split('?')[0] || '/') === path) go(`/login?next=${path}`);
    return null;
  }
  if (need === 'admin' && !isAdmin) return <main className="auth"><div className="auth-card"><h1>관리자 전용</h1><p className="auth-sub">관리자만 볼 수 있는 화면이에요.</p><a className="btn btn-ghost" href="#/">홈으로</a></div></main>;
  return children;
}

// 화면마다 다른 실사 배경 (assets/scenes/, 힉스필드로 만든 그림)
const SCENES = {
  '/': 'home', '/games': 'hall', '/dex': 'dex', '/fortune': 'fortune', '/stations': 'stations', '/lines': 'stations', '/ranking': 'hall', '/madang': 'palace', '/shop': 'office', '/arcade': 'hall', '/hell': 'hell', '/story': 'tunnel', '/videos': 'hall',
  '/login': 'auth', '/signup': 'auth', '/me': 'office', '/admin': 'office', '/test': 'office', '/check': 'office',
  '/ar-test': 'tunnel', '/play': 'tunnel', '/yut': 'palace', '/ladder': 'clouds',
};
const Scene = ({ path }) => <div className={`scene scene-${SCENES[path] || 'home'}${FULLSCREEN[path] ? ' scene-game' : ''}`} aria-hidden="true" />;

export default function App() {
  const route = useRoute();
  const path = route.split('?')[0];
  if (FULLSCREEN[path]) { const P = FULLSCREEN[path]; return <><Scene path={path} /><P /><HellNotice inGame /></>; }
  let page;
  if (MEMBER[path]) { const P = MEMBER[path]; page = <Guard path={path}><P /></Guard>; }
  else if (ADMIN[path]) { const P = ADMIN[path]; page = <Guard need="admin" path={path}><P /></Guard>; }
  else { const P = PAGES[path] || Home; page = <P route={route} />; }
  return (
    <>
      <Scene path={path} />
      <Top route={path} />
      {page}
      {path !== '/hell' && <HellNotice />}
    </>
  );
}
