// 영상관(#/videos): 모은 영상마다 파일과 첫 화면 그림이 있고, 이름이 겹치지 않아요
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { GROUPS, ALL_VIDEOS, FILMS } from '../src/data/videos.js';
import { SCENE_VIDEOS } from '../src/data/movie.js';

const has = (p) => existsSync(new URL(`../public/${p}`, import.meta.url));

test('영상관의 모든 영상 파일과 첫 화면 그림이 있어요', () => {
  for (const v of ALL_VIDEOS) {
    assert.ok(has(v.src), v.src);
    assert.ok(has(v.poster), v.poster);
    if (v.code) assert.ok(has(`ghosts/${v.code}_s.webp`), v.code);
  }
});

test('영상 이름(key)이 겹치지 않고, 종류마다 영상이 하나 이상 있어요', () => {
  assert.equal(new Set(ALL_VIDEOS.map((v) => v.key)).size, ALL_VIDEOS.length);
  for (const g of GROUPS) assert.ok(g.items.length > 0, g.id);
});

test('완성한 영화 장면과 홈 화면 단편이 모두 영상관에 들어가요', () => {
  const movie = GROUPS.find((g) => g.id === 'movie').items;
  assert.equal(movie.length, Object.keys(SCENE_VIDEOS).length);
  const films = GROUPS.find((g) => g.id === 'films').items.map((v) => v.key);
  for (const f of FILMS) assert.ok(films.includes(f.id), f.id);
  assert.equal(GROUPS.find((g) => g.id === 'ghosts').items.length, 175);
});
