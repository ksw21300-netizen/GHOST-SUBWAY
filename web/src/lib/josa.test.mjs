import test from 'node:test';
import assert from 'node:assert/strict';
import { jo } from './josa.js';
test('받침에 맞는 조사', () => {
  assert.equal(jo('창귀', '이/가'), '창귀가');
  assert.equal(jo('일점청화', '이/가'), '일점청화가');
  assert.equal(jo('구미호', '을/를'), '구미호를');
  assert.equal(jo('강철이', '을/를'), '강철이를');
  assert.equal(jo('불개', '은/는'), '불개는');
  assert.equal(jo('금돼지', '과/와'), '금돼지와');
  assert.equal(jo('아귀', '이/가'), '아귀가');
  assert.equal(jo('물귀신', '이/가'), '물귀신이');
  assert.equal(jo('물귀신', '을/를'), '물귀신을');
  assert.equal(jo('신촌', '으로/로'), '신촌으로');
  assert.equal(jo('을지로입구', '으로/로'), '을지로입구로');
  assert.equal(jo('홍대입구역', '으로/로'), '홍대입구역으로');
  assert.equal(jo('서울', '으로/로'), '서울로');
  assert.equal(jo('사당', '으로/로'), '사당으로');
  assert.equal(jo('장화·홍련', '이/가'), '장화·홍련이');
  assert.equal(jo('100', '으로/로'), '100으로');
  assert.equal(jo('AI', '이/가'), 'AI가');
});

import { localNarration } from './narrator.js';
import GHOSTS from '../data/ghosts.json' with { type: 'json' };
test('기본 문장: 빈칸·두 칸 띄어쓰기·조사 자리표시가 없다', () => {
  for (const g of GHOSTS) for (const event of ['appear', 'caught', 'escape']) for (const place of ['신촌역', '윷판 모']) {
    const t = localNarration({ code: g.code, place, event });
    assert.ok(t.length > 10, `${g.code} ${event}`);
    assert.ok(!/\s{2}/.test(t) && !/\(가\)|\(를\)/.test(t), `${g.code} ${event}: ${t}`);
  }
});
