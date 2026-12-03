import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { PlayerProvider } from './context/PlayerContext.jsx';
import './styles.css';
import { applyTheme, getTheme } from './utils/theme.js';

// 화면이 깜빡이지 않도록 그리기 전에 테마부터 정합니다
applyTheme(getTheme());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PlayerProvider>
      <App />
    </PlayerProvider>
  </StrictMode>
);
