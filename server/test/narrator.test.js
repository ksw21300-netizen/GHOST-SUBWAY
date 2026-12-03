import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNarrationPrompt, cleanNarration } from '../src/services/narrator.js';
test('AI 무당 요청 글', () => {
  const p = buildNarrationPrompt({ name: '창귀', place: '홍대입구역', event: 'caught', what: 'x'.repeat(1000) });
  assert.ok(p.user.includes('부적 결계'));
  assert.ok(p.user.length < 1400);
  assert.equal(cleanNarration('  두 문장.\n\n 끝.  '), '두 문장. 끝.');
});
