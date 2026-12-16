// 보안 헤더 한곳 관리: vite.config.js(페이지 안 CSP·미리보기 서버·_headers 파일)와 vercel.json 이 모두 이 값을 따라요.
// 바꾸면 `npm test` 가 vercel.json 과 어긋나지 않았는지 확인해 줘요.

/** 콘텐츠 보안 정책(CSP): 이 사이트와 구글 폰트에서 온 것만 실행·표시해요 */
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

/** 페이지 안 <meta> 로 넣는 CSP (meta 로는 frame-ancestors 가 안 먹어서 뺌) */
export const CSP_META = CSP_DIRECTIVES.join('; ');

/** 호스팅 서버가 보내는 CSP: 다른 사이트가 이 게임을 자기 화면에 끼워 넣지 못하게 frame-ancestors 추가 */
export const CSP_HEADER = [...CSP_DIRECTIVES, "frame-ancestors 'none'"].join('; ');

/** 모든 주소에 붙이는 보안 헤더 */
export const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP_HEADER,
  // 1년 동안 https 로만 접속 (https 로 배포한 뒤에만 의미가 있어요)
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  // 카메라·움직임 센서는 이 사이트에서만, 마이크·위치는 아예 안 써요
  'Permissions-Policy': 'camera=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

/** 주소별 캐시 규칙: 이름에 해시가 붙은 파일은 오래, 서비스 워커·앱 정보는 매번 새로 */
export const CACHE_RULES = [
  { source: '/assets/(.*)', netlify: '/assets/*', value: 'public, max-age=31536000, immutable' },
  { source: '/sw.js', netlify: '/sw.js', value: 'no-cache' },
  { source: '/manifest.webmanifest', netlify: '/manifest.webmanifest', value: 'no-cache' },
];

/** Netlify·Cloudflare Pages 용 _headers 파일 내용 */
export function netlifyHeaders() {
  const lines = ['/*', ...Object.entries(SECURITY_HEADERS).map(([k, v]) => `  ${k}: ${v}`)];
  for (const r of CACHE_RULES) lines.push(r.netlify, `  Cache-Control: ${r.value}`);
  return lines.join('\n') + '\n';
}

/** Vercel 용 headers 설정 (client/vercel.json 과 같아야 해요) */
export function vercelHeaders() {
  return [
    { source: '/(.*)', headers: Object.entries(SECURITY_HEADERS).map(([key, value]) => ({ key, value })) },
    ...CACHE_RULES.map((r) => ({ source: r.source, headers: [{ key: 'Cache-Control', value: r.value }] })),
  ];
}
