import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanName } from '../src/services/marble.js';

test('별명 정리', () => {
  assert.equal(cleanName('  밤의<b>퇴마사</b>  '), '밤의b퇴마사/b');
  assert.equal(cleanName(''), '익명 퇴마사');
  assert.equal(cleanName('가'.repeat(40)).length, 20);
});
