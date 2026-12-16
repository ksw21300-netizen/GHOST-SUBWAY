// 배포 설정 확인: 보안 헤더가 한곳(security-headers.mjs)과 vercel.json 에서 같은지, 서비스 워커 틀·앱 정보가 맞는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CSP_HEADER, CSP_META, SECURITY_HEADERS, netlifyHeaders, vercelHeaders } from '../security-headers.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('vercel.json 보안 헤더가 security-headers.mjs 와 같다', () => {
  assert.deepEqual(JSON.parse(read('../vercel.json')).headers, vercelHeaders());
});

test('보안 헤더 핵심 값', () => {
  assert.ok(CSP_HEADER.includes("frame-ancestors 'none'"));
  assert.ok(!CSP_META.includes('frame-ancestors')); // meta 에서는 무시돼서 넣지 않아요
  assert.ok(!CSP_HEADER.includes("'unsafe-eval'"));
  assert.ok(/script-src 'self'(;|$)/.test(CSP_HEADER));
  assert.match(SECURITY_HEADERS['Permissions-Policy'], /camera=\(self\)/);
  assert.ok(netlifyHeaders().startsWith('/*\n'));
});

test('서비스 워커 틀: 빌드가 채울 줄이 있고 /api 는 저장하지 않는다', () => {
  const sw = read('../pwa/sw.js');
  assert.ok(sw.includes("const VERSION = '__VERSION__';"));
  assert.ok(sw.includes('const PRECACHE = __PRECACHE__;'));
  assert.ok(sw.includes("url.pathname.includes('/api/')"));
});

test('앱 정보(manifest): 이름·아이콘·시작 주소', () => {
  const m = JSON.parse(read('../public/manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, './');
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  assert.ok(m.icons.some((i) => i.sizes === '192x192'));
  for (const i of m.icons) readFileSync(new URL(`../public/${i.src}`, import.meta.url)); // 파일이 실제로 있어야 해요
});
