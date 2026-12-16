import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { CSP_META, SECURITY_HEADERS, netlifyHeaders } from './security-headers.mjs';

// ── 배포 주소: 카카오톡·SNS 미리보기는 그림 주소가 https://… 로 시작해야 보여요 ──
// client/.env.production (또는 배포 서비스의 환경 변수)에 VITE_SITE_URL=https://내주소 를 넣어 주세요.
function readSiteUrl(raw) {
  const v = String(raw || '').trim().replace(/\/+$/, '');
  if (!v) return '';
  if (!/^https:\/\/[^\s"'<>]+$/.test(v) && !/^http:\/\/localhost(:\d+)?$/.test(v)) throw new Error(`VITE_SITE_URL 은 https:// 로 시작하는 주소여야 해요: ${v}`);
  return v;
}

/** 공유 미리보기 태그의 __SITE_URL__ 을 배포 주소로 바꿔요. 주소가 없으면 상대 경로로 두고 경고해요. */
function siteMeta(siteUrl) {
  let logger;
  return {
    name: 'site-meta',
    configResolved(cfg) { logger = cfg.logger; if (cfg.command === 'build' && !siteUrl) logger.warn('\n[공유 미리보기] VITE_SITE_URL 이 없어요. 배포 주소를 넣어야 카카오톡에 대표 그림이 나와요. (client/.env.example 참고)\n'); },
    transformIndexHtml(html) {
      if (siteUrl) return html.replaceAll('__SITE_URL__', siteUrl);
      // 주소를 모르면: 대표 주소(canonical, og:url)는 빼고, 그림은 상대 경로로
      return html.replace(/\s*<link rel="canonical"[^>]*__SITE_URL__[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*__SITE_URL__[^>]*>/, '').replaceAll('__SITE_URL__', '.');
    },
  };
}

// 배포용 빌드에만 콘텐츠 보안 정책(CSP)을 페이지 안에 넣어요. 개발 서버는 Vite 가 인라인 스크립트를 쓰므로 빼요.
// 서버를 다른 주소(VITE_API_URL)에 두면 그 주소로의 요청만 추가로 허락해요.
function readApiOrigin(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  const u = new URL(v);
  if (u.protocol !== 'https:' && u.hostname !== 'localhost') throw new Error(`VITE_API_URL 은 https:// 주소여야 해요: ${v}`);
  return u.origin;
}
const cspMeta = (apiOrigin) => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: (html) => {
    const csp = apiOrigin ? CSP_META.replace("connect-src 'self'", `connect-src 'self' ${apiOrigin}`) : CSP_META;
    return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer" content="no-referrer" />`);
  },
});

// Netlify·Cloudflare Pages 가 읽는 보안 헤더 파일(dist/_headers)을 만들어요. Vercel 은 client/vercel.json 을 읽어요.
const hostingHeaders = {
  name: 'hosting-headers',
  apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: '_headers', source: netlifyHeaders() }); },
};

// 서비스 워커(오프라인 저장): pwa/sw.js 틀에 이번 빌드 파일 목록과 버전을 채워 dist/sw.js 로 내보내요.
const PUBLIC_PRECACHE = ['manifest.webmanifest', 'favicon.svg', 'apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const serviceWorker = {
  name: 'service-worker',
  apply: 'build',
  enforce: 'post',
  generateBundle(_opts, bundle) {
    const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== '_headers' && f !== 'sw.js');
    if (!files.includes('index.html')) files.push('index.html');
    const precache = [...new Set([...files, ...PUBLIC_PRECACHE])].sort().map((f) => `./${f}`);
    const h = createHash('sha256');
    for (const f of files.sort()) { const o = bundle[f]; h.update(f); h.update(o ? (o.type === 'chunk' ? o.code : String(o.source)) : ''); }
    const version = h.digest('hex').slice(0, 12);
    const template = readFileSync(new URL('./pwa/sw.js', import.meta.url), 'utf8');
    const vLine = "const VERSION = '__VERSION__';"; const pLine = 'const PRECACHE = __PRECACHE__;';
    if (!template.includes(vLine) || !template.includes(pLine)) throw new Error('pwa/sw.js 틀에서 VERSION·PRECACHE 줄을 찾지 못했어요.');
    const source = template.replace(vLine, `const VERSION = ${JSON.stringify(version)};`).replace(pLine, `const PRECACHE = ${JSON.stringify(precache)};`);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source });
  },
};

// npm run dev:phone → https 로 열려서 휴대폰 카메라·센서를 쓸 수 있어요
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const siteUrl = readSiteUrl(env.VITE_SITE_URL);
  const apiOrigin = readApiOrigin(env.VITE_API_URL);
  const { 'Strict-Transport-Security': _hsts, ...previewHeaders } = SECURITY_HEADERS; // 로컬 미리보기는 http 라서 HSTS 제외
  return {
    base: './',
    plugins: [react(), siteMeta(siteUrl), cspMeta(apiOrigin), hostingHeaders, serviceWorker, ...(mode === 'phone' ? [basicSsl()] : [])],
    // 스킬 기본 주소: 화면 5173, 서버 5000 (/api 요청은 서버로 넘겨요)
    server: { port: 5173, proxy: { '/api': 'http://localhost:5000' } },
    // npm run preview: 배포와 같은 보안 헤더로 미리 확인
    preview: { port: 4173, headers: previewHeaders, proxy: { '/api': 'http://localhost:5000' } },
  };
});
