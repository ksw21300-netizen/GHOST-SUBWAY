import test from 'node:test';
import assert from 'node:assert/strict';
import { BREEDS, breedOf } from '../src/game/breeds.js';
import { PERSONAS } from '../src/game/yut.js';

test('강아지 말: 나는 포메라니안, AI 는 뽀뽀(황금색 포메)·타니(블랙탄 포메)·설이(말티즈)', () => {
  assert.equal(breedOf({ id: 'me', ai: null }), 'pomeranian');
  assert.equal(breedOf({ id: 'cpu', ai: 'aggressive' }), 'pomGold');
  assert.equal(breedOf({ id: 'cpu', ai: 'careful' }), 'pomBlackTan');
  assert.equal(breedOf({ id: 'cpu', ai: 'rush' }), 'maltese');
  assert.deepEqual(Object.values(PERSONAS).map((p) => p.name), ['뽀뽀', '타니', '설이']);
  assert.equal(BREEDS.pomGold.name, '황금색 포메라니안');
  assert.equal(BREEDS.pomBlackTan.name, '블랙탄 포메라니안');
  assert.equal(BREEDS.maltese.name, '말티즈');
  assert.equal(new Set(Object.keys(BREEDS)).size, 4);
});
