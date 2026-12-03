import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// 배포용 빌드에만 콘텐츠 보안 정책(CSP)을 넣어요. 개발 서버는 Vite 가 인라인 스크립트를 쓰므로 빼요.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');
const cspPlugin = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
};

// npm run dev:phone → https 로 열려서 휴대폰 카메라·센서를 쓸 수 있어요
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), cspPlugin, ...(mode === 'phone' ? [basicSsl()] : [])],
  server: { port: 5174, proxy: { '/api': 'http://localhost:4000' } },
}));
