// 보안 미들웨어 (외부 패키지 없이): 보안 헤더, 요청 속도 제한, MongoDB 연산자 주입 막기

/** 기본 보안 헤더. API만 내보내므로 화면에 끼워 넣기·추측 실행을 모두 막아요. */
export function securityHeaders({ production = process.env.NODE_ENV === 'production' } = {}) {
  return (_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-site',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Cache-Control': 'no-store',
    });
    if (production) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  };
}

/**
 * 고정 창(window) 방식 속도 제한. 메모리에만 두며, 오래된 기록은 스스로 지워요.
 * 여러 서버로 나눠 돌릴 때는 Redis 같은 공용 저장소로 바꾸세요.
 */
export function rateLimit({ windowMs = 60_000, max = 60, key = (req) => req.ip || 'unknown', message = '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.' } = {}) {
  const hits = new Map(); // key → { count, reset }
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, Math.max(windowMs, 10_000));
  sweep.unref?.();
  const mw = (req, res, next) => {
    const now = Date.now();
    const k = key(req);
    let h = hits.get(k);
    if (!h || h.reset <= now) { h = { count: 0, reset: now + windowMs }; hits.set(k, h); }
    h.count += 1;
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - h.count)));
    if (h.count > max) {
      res.set('Retry-After', String(Math.ceil((h.reset - now) / 1000)));
      return res.status(429).json({ message });
    }
    next();
  };
  mw.reset = () => hits.clear();
  return mw;
}

/** 하루 전체 사용량 상한 (AI 비용 보호용). 한국 시간 자정에 초기화. */
export function dailyCap(max, message = '오늘 쓸 수 있는 양을 다 썼어요. 내일 다시 해 주세요.') {
  let day = ''; let used = 0;
  return (_req, res, next) => {
    if (!max) return next();
    const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
    if (today !== day) { day = today; used = 0; }
    if (used >= max) return res.status(429).json({ message });
    used += 1;
    next();
  };
}

/** body·query 의 `$`로 시작하거나 `.`이 든 키를 지워 MongoDB 연산자 주입을 막아요. */
export function stripMongoOperators(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => stripMongoOperators(v, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = stripMongoOperators(v, depth + 1);
  }
  return out;
}
export function sanitizeInput(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = stripMongoOperators(req.body);
  // Express 5 의 req.query 는 읽을 때마다 새로 만드는 값이라, 정리한 값으로 바꿔 끼워요
  const q = req.query;
  if (q && typeof q === 'object') Object.defineProperty(req, 'query', { value: stripMongoOperators(q), writable: true, configurable: true, enumerable: true });
  next();
}
