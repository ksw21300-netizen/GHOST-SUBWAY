// 보안 미들웨어 확인:  npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rateLimit, stripMongoOperators, dailyCap } from '../src/middleware/security.js';

const fakeRes = () => { const r = { headers: {}, statusCode: 200, body: null }; r.set = (k, v) => { if (typeof k === 'object') Object.assign(r.headers, k); else r.headers[k] = v; return r; }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };

test('MongoDB 연산자·프로토타입 키를 지운다', () => {
  const out = stripMongoOperators({ name: 'a', code: { $ne: null }, 'a.b': 1, nested: [{ $where: 'x', ok: 1 }], ['__proto__']: { polluted: 1 } });
  assert.deepEqual(out, { name: 'a', code: {}, nested: [{ ok: 1 }] });
  assert.equal({}.polluted, undefined);
});

test('속도 제한: 한도를 넘으면 429', () => {
  const mw = rateLimit({ windowMs: 60_000, max: 2 });
  const req = { ip: '1.2.3.4' };
  let passed = 0;
  for (let i = 0; i < 3; i += 1) { const res = fakeRes(); mw(req, res, () => { passed += 1; }); if (i === 2) assert.equal(res.statusCode, 429); }
  assert.equal(passed, 2);
});

test('하루 상한', () => {
  const mw = dailyCap(1); let n = 0;
  mw({}, fakeRes(), () => { n += 1; }); const res = fakeRes(); mw({}, res, () => { n += 1; });
  assert.equal(n, 1); assert.equal(res.statusCode, 429);
});

// express·cors 가 설치돼 있을 때만 (npm install 뒤) 실제 서버로 확인해요
const appModule = await import('../src/app.js').catch(() => null);
test('보안 헤더가 붙고 x-powered-by 가 없다', { skip: !appModule && 'npm install 뒤에 실행돼요' }, async () => {
  const app = appModule.createApp({});
  const server = app.listen(0); const { port } = server.address();
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
    assert.equal(r.headers.get('x-powered-by'), null);
    const bad = await fetch(`http://127.0.0.1:${port}/api/health`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"a":' });
    assert.equal(bad.status, 404);
  } finally { server.close(); }
});
