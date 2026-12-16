import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanName } from '../src/services/marble.js';

test('별명 정리', () => {
  assert.equal(cleanName('  밤의<b>퇴마사</b>  '), '밤의b퇴마사/b');
  assert.equal(cleanName(''), '익명 퇴마사');
  assert.equal(cleanName('가'.repeat(40)).length, 20);
});

import { HUNTER_TOKEN_RE, catchAllowance, hashHunterToken, kstDay, newHunterToken, readCatchRequest } from '../src/services/marble.js';

test('퇴마사 토큰: 형식이 맞고, 서버에는 지문만 남는다', () => {
  const t = newHunterToken();
  assert.match(t, HUNTER_TOKEN_RE);
  assert.notEqual(newHunterToken(), t);
  const h = hashHunterToken(t);
  assert.equal(h.length, 64);
  assert.ok(!h.includes(t));
  assert.equal(hashHunterToken(t), h);
});

test('포획 기록 하루 상한: 날짜가 바뀌면 다시 센다', () => {
  const today = kstDay(Date.UTC(2026, 11, 12, 10));
  assert.equal(today, '2026-12-12');
  assert.equal(kstDay(Date.UTC(2026, 11, 12, 15, 30)), '2026-12-13'); // 한국 시간 자정 지나면 다음 날
  assert.deepEqual(catchAllowance({ dayKey: today, dayCount: 2 }, today, 3), { ok: true, used: 2, next: 3 });
  assert.equal(catchAllowance({ dayKey: today, dayCount: 3 }, today, 3).ok, false);
  assert.equal(catchAllowance({ dayKey: '2026-12-11', dayCount: 3 }, today, 3).ok, true);
  assert.equal(catchAllowance(null, today, 3).ok, true);
});

test('포획 기록 요청 검사', () => {
  const known = new Set(['g001']);
  assert.deepEqual(readCatchRequest({ code: 'g001', station: '신촌<b>' }, known), { code: 'g001', station: '신촌b' });
  assert.equal(readCatchRequest({ code: 'g999' }, known), null);
  assert.equal(readCatchRequest({ code: { $gt: '' } }, known), null);
  assert.equal(readCatchRequest({ code: 'g001', station: { a: 1 } }, known).station, '');
});
