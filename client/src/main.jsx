import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles.css';
import './boards.css'; // 실사 보드판·부적
import './scenes.css'; // 화면마다 실사 배경
import { registerServiceWorker } from './lib/install.js';
registerServiceWorker();
createRoot(document.getElementById('root')).render(<StrictMode><AuthProvider><App /></AuthProvider></StrictMode>);
