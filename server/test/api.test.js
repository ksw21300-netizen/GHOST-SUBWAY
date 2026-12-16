// 회원·도감·순위표·관리자 API 확인 (DB 대신 메모리):  npm test
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { installFakeDb } from './fakeDb.js';
import User from '../models/User.js';

process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-1234';
process.env.AUTH_PER_10MIN = '1000';
const db = installFakeDb();
const { createApp } = await import('../app.js');
const { readDex, mergeDex } = await import('../controllers/progressController.js');

let server; let base;
before(() => { server = createApp({}).listen(0); base = `http://127.0.0.1:${server.address().port}`; });
after(() => server.close());

const call = async (method, path, body, token, headers = {}) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const signup = (email, name = '밤의 퇴마사', password = 'password123') => call('POST', '/api/users/register', { email, name, password, passwordConfirm: password });
const login = async (email, password = 'password123') => (await call('POST', '/api/users/login', { email, password })).body.token;

test('화면과 서버의 원귀 도감이 같다', () => {
  const a = readFileSync(new URL('../data/ghosts.json', import.meta.url), 'utf8');
  const b = readFileSync(new URL('../../client/src/data/ghosts.json', import.meta.url), 'utf8');
  assert.equal(JSON.parse(a).length, 175);
  assert.deepEqual(JSON.parse(a), JSON.parse(b));
});

test('회원가입: 일반 회원으로만 가입되고 비밀번호는 응답·저장에 원문이 없다', async () => {
  db.reset();
  const r = await call('POST', '/api/users/register', { email: 'A@Test.kr ', name: '밤의 퇴마사', password: 'password123', userType: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.email, 'a@test.kr');
  assert.equal(r.body.user.userType, 'customer');
  assert.equal(r.body.user.password, undefined);
  assert.notEqual(db.rows(User)[0].password, 'password123');
});

test('회원가입 검사: 중복 409, 짧은 비밀번호·확인 불일치·잘못된 이메일 400 (한국어)', async () => {
  db.reset();
  await signup('a@test.kr');
  assert.equal((await signup('a@test.kr')).status, 409);
  const short = await signup('b@test.kr', '퇴마사', '123');
  assert.equal(short.status, 400); assert.match(short.body.message, /8자 이상/);
  const mismatch = await call('POST', '/api/users/register', { email: 'c@test.kr', name: '퇴마사', password: 'password123', passwordConfirm: 'other' });
  assert.equal(mismatch.status, 400);
  assert.equal((await signup('not-email', '퇴마사')).status, 400);
  assert.equal((await signup('d@test.kr', '<b>')).status, 400);
});

test('로그인: 틀리면 같은 메시지 401, 맞으면 토큰 → /me', async () => {
  db.reset();
  await signup('a@test.kr');
  const wrongPw = await call('POST', '/api/users/login', { email: 'a@test.kr', password: 'nope-nope' });
  const noUser = await call('POST', '/api/users/login', { email: 'x@test.kr', password: 'nope-nope' });
  assert.equal(wrongPw.status, 401); assert.equal(noUser.status, 401);
  assert.equal(wrongPw.body.message, noUser.body.message);
  assert.equal((await call('POST', '/api/users/login', { email: { $gt: '' }, password: 'x' })).status, 400);
  const token = await login('a@test.kr');
  const me = await call('GET', '/api/users/me', undefined, token);
  assert.equal(me.status, 200); assert.equal(me.body.user.name, '밤의 퇴마사');
  assert.equal((await call('GET', '/api/users/me')).status, 401);
  assert.equal((await call('GET', '/api/users/me', undefined, 'abc.def.ghi')).status, 401);
});

test('관리자 API: 일반 회원 403, 관리자 200', async () => {
  db.reset();
  await signup('a@test.kr'); await signup('boss@test.kr', '관리인');
  const user = await login('a@test.kr');
  assert.equal((await call('GET', '/api/admin/stats', undefined, user)).status, 403);
  assert.equal((await call('GET', '/api/users', undefined, user)).status, 403);
  assert.equal((await call('GET', '/api/admin/stats')).status, 401);
  db.rows(User).find((u) => u.email === 'boss@test.kr').userType = 'admin'; // makeAdmin.js 가 하는 일
  const boss = await login('boss@test.kr');
  const stats = await call('GET', '/api/admin/stats', undefined, boss);
  assert.equal(stats.status, 200);
  assert.equal(stats.body.userCount, 2);
  assert.equal(stats.body.recentUsers[0].password, undefined);
  assert.equal((await call('GET', '/api/users', undefined, boss)).body.users.length, 2);
});

test('도감 저장: 기기 도감과 서버 도감을 원귀마다 큰 값으로 합친다', async () => {
  db.reset();
  await signup('a@test.kr');
  const t = await login('a@test.kr');
  assert.equal((await call('PUT', '/api/progress', { dex: { g001: 2 } })).status, 401);
  const first = await call('PUT', '/api/progress', { dex: { g001: 2, g002: 1, g999: 5, g003: -1, g004: 'x' } }, t);
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.dex, { g001: 2, g002: 1 });
  const second = await call('PUT', '/api/progress', { dex: { g001: 1, g005: 3 } }, t);
  assert.deepEqual(second.body.dex, { g001: 2, g002: 1, g005: 3 });
  assert.equal(second.body.species, 3); assert.equal(second.body.total, 6);
  assert.deepEqual((await call('GET', '/api/progress', undefined, t)).body.dex, second.body.dex);
  assert.equal((await call('PUT', '/api/progress', { dex: [1, 2] }, t)).status, 400);
});

test('도감 검사 함수', () => {
  assert.deepEqual(readDex({ g001: 3.7, g002: 1e9, __proto__: { g003: 1 } }), { g001: 3, g002: 9999 });
  assert.equal(readDex(null), null);
  assert.deepEqual(mergeDex({ g001: 1 }, { g001: 3, g002: 1 }), { g001: 3, g002: 1 });
});

test('순위표: 손님은 토큰으로, 회원은 계정으로 기록한다', async () => {
  db.reset();
  assert.equal((await call('POST', '/api/marble/catch', { code: 'g001' })).status, 401);
  const guest = await call('POST', '/api/marble/hunters', { name: '손님<b>' });
  assert.equal(guest.status, 201); assert.equal(guest.body.name, '손님b');
  const g = await call('POST', '/api/marble/catch', { code: 'g001', station: '신촌' }, undefined, { 'x-hunter-token': guest.body.token });
  assert.equal(g.status, 200); assert.equal(g.body.total, 1);
  assert.equal((await call('POST', '/api/marble/catch', { code: 'g999' }, undefined, { 'x-hunter-token': guest.body.token })).status, 400);
  await signup('a@test.kr', '회원 퇴마사');
  const t = await login('a@test.kr');
  await call('POST', '/api/marble/catch', { code: 'g002', station: '강남' }, t);
  const m = await call('POST', '/api/marble/catch', { code: 'g003', station: '강남' }, t);
  assert.equal(m.status, 200); assert.equal(m.body.name, '회원 퇴마사'); assert.equal(m.body.species, 2);
  const board = await call('GET', '/api/marble/leaderboard');
  assert.equal(board.body.hunters.length, 2);
  assert.equal(board.body.hunters.find((h) => h.member).name, '회원 퇴마사');
  assert.ok(board.body.hunters.every((h) => !('user' in h) && !('tokenHash' in h)));
});

test('없는 주소 404, AI 키 없으면 503', async () => {
  assert.equal((await call('GET', '/api/nope')).status, 404);
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await call('POST', '/api/ai/narrate', { code: 'g001' })).status, 503);
});

test('공개 순위판: 출입증이 있어야 올리고, 최고 기록만 남고, 꾸민 점수는 막는다', async () => {
  db.reset();
  const hunter = async (name) => (await call('POST', '/api/marble/hunters', { name })).body.token;
  const a = await hunter('달빛'); const b = await hunter('새벽');
  const send = (token, body) => call('POST', '/api/ranking', { game: 'marble', line: '2', caught: 5, finals: 1, win: true, ...body }, undefined, { 'x-hunter-token': token });
  assert.equal((await call('POST', '/api/ranking', { game: 'marble', score: 10 })).status, 401);
  assert.equal((await send(a, { score: 999999 })).status, 400, '상한을 넘는 점수');
  assert.equal((await send(a, { score: 10, finals: 9, caught: 2 })).status, 400, '잡은 수보다 많은 보스');
  assert.equal((await send(a, { score: 10, game: 'poker' })).status, 400);
  const r1 = await send(a, { score: 300 });
  assert.equal(r1.status, 201); assert.equal(r1.body.rank, 1); assert.equal(r1.body.best, 300);
  const r2 = await send(a, { score: 120, name: '<b>달빛</b>' });
  assert.equal(r2.status, 200); assert.equal(r2.body.improved, false); assert.equal(r2.body.best, 300);
  const r3 = await send(b, { score: 500, line: 'gtx-a' });
  assert.equal(r3.body.rank, 1);
  const list = await call('GET', '/api/ranking?game=marble');
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.rows.map((x) => [x.name, x.score]), [['새벽', 500], ['b달빛/b', 300]]);
  assert.equal(list.body.rows[0].line, 'gtx-a');
  assert.equal((await call('GET', '/api/ranking?game=yut')).body.rows.length, 0);
});
