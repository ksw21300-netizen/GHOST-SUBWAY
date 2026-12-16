import test from 'node:test';
import assert from 'node:assert/strict';
import { BREEDS, breedOf } from '../src/game/breeds.js';

test('강아지 말: 나는 포메라니안, AI 는 성격마다 다른 견종', () => {
  assert.equal(breedOf({ id: 'me', ai: null }), 'pomeranian');
  assert.equal(breedOf({ id: 'cpu', ai: 'aggressive' }), 'shiba');
  assert.equal(breedOf({ id: 'cpu', ai: 'careful' }), 'bichon');
  assert.equal(breedOf({ id: 'cpu', ai: 'rush' }), 'corgi');
  assert.equal(new Set(Object.keys(BREEDS)).size, 4);
});
