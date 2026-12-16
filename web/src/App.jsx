import { useRoute } from './lib/route.js';
import Top from './components/Top.jsx';
import Home from './pages/Home.jsx';
import Play from './pages/Play.jsx';
import Dex from './pages/Dex.jsx';
import ArTest from './pages/ArTest.jsx';
import Yut from './pages/Yut.jsx';
import Ladder from './pages/Ladder.jsx';
import Games from './pages/Games.jsx';
import TestCenter from './pages/TestCenter.jsx';
import Stations from './pages/Stations.jsx';
import VideoCheck from './pages/VideoCheck.jsx';
export default function App() {
  const r = useRoute();
  if (r === '/play') return <Play />;
  if (r === '/yut') return <Yut />;
  if (r === '/ladder') return <Ladder />;
  return (
    <>
      <Top route={r} />
      {r === '/dex' ? <Dex /> : r === '/ar-test' ? <ArTest /> : r === '/games' ? <Games /> : r === '/test' ? <TestCenter /> : r === '/stations' ? <Stations /> : r === '/check' ? <VideoCheck /> : <Home />}
    </>
  );
}
