// 고스트 서브웨이 서비스 워커 (오프라인 저장)
// 이 파일은 틀이에요. `npm run build` 때 vite.config.js 가 __VERSION__ 과 __PRECACHE__ 를 채워 dist/sw.js 로 내보내요.
// - 화면 파일(index.html, JS·CSS, 아이콘)은 설치할 때 미리 저장 → 인터넷이 끊겨도 열려요.
// - 원귀 그림은 한 번 본 것만 저장해요 (전부 미리 받으면 13MB라서).
// - /api(서버)와 영상(mp4)은 저장하지 않고 늘 인터넷으로 받아요.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const SHELL = `gs-shell-${VERSION}`;
const RUNTIME = 'gs-runtime-v1';
const RUNTIME_MAX = 400; // 원귀 그림 등 저장 개수 상한

const scoped = (p) => new URL(p, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE.map(scoped))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('gs-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - RUNTIME_MAX; i += 1) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 구글 폰트 등 다른 사이트는 브라우저에 맡겨요
  if (url.pathname.includes('/api/') || url.pathname.endsWith('.mp4') || req.headers.has('range')) return;

  // 화면 이동: 인터넷 먼저, 끊기면 저장해 둔 index.html
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(async () => (await caches.match(scoped('./index.html'))) || Response.error()));
    return;
  }

  // 그 밖의 파일: 저장본 먼저, 없으면 받아서 저장
  event.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') {
      const c = await caches.open(RUNTIME);
      c.put(req, res.clone()).then(() => trim(c));
    }
    return res;
  })());
});
