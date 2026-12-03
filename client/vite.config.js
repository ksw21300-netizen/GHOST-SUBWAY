import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// 개발 중에는 /api 요청을 Express 서버(4000번)로 넘깁니다.
// 휴대폰으로 시험할 때는 `npm run dev:phone` 을 씁니다.
//   - 같은 와이파이의 휴대폰에서 접속할 수 있게 열고(--host)
//   - 카메라는 https 에서만 켜지므로 임시 인증서로 https 를 켭니다.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'phone' ? [basicSsl()] : [])],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000'
    }
  }
}));
