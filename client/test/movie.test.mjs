// 영화 기획(스토리보드) 자료 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MOVIE, CAST, RULES, GAGS, ACTS, SEQS, SCENES, TOTAL_SEC, CLIPS, CUT_SEC, SCENE_VIDEOS } from '../src/data/movie.js';

test('영화 스토리보드: 40장면, 정확히 30분, 15초 컷 120개', () => {
  assert.equal(SCENES.length, 40);
  assert.deepEqual(SCENES.map((s) => s.n), Array.from({ length: 40 }, (_, i) => i + 1));
  assert.equal(TOTAL_SEC, 30 * 60); assert.equal(CLIPS, 120); assert.equal(CUT_SEC, 15);
  assert.ok(SCENES.every((s) => s.sec === s.shots.length * CUT_SEC && s.shots.length >= 2 && s.shots.length <= 4));
  assert.equal(SCENES.reduce((a, s) => a + s.shots.length, 0), 120);
  assert.ok(MOVIE.title && MOVIE.logline);
});
test('장면마다 줄거리·컷·포인트가 있고, 막과 시퀀스가 순서대로예요', () => {
  let act = 1; let seq = 1;
  for (const s of SCENES) {
    assert.ok(s.title && s.place && s.story.length > 40, `장면 ${s.n}`);
    assert.ok(s.gag, `장면 ${s.n} 포인트`);
    assert.ok(s.lines.every((l) => l.length === 2 && l[0] && l[1]));
    assert.ok(s.act >= act && s.seq >= seq, `장면 ${s.n} 순서`); act = s.act; seq = s.seq;
    assert.ok(SEQS[s.seq] && ACTS.some((a) => a.n === s.act));
  }
  assert.equal(ACTS.length, 4); assert.equal(Object.keys(SEQS).length, 8);
  for (const a of ACTS) assert.equal(SCENES.filter((s) => s.act === a.n).length, 10);
  assert.ok(RULES.length >= 5 && GAGS.length >= 5);
});
test('장면 그림과 인물 그림 파일이 모두 있어요', () => {
  for (const s of SCENES) assert.ok(existsSync(new URL(`../public/movie/${s.img}.webp`, import.meta.url)), s.img);
  for (const c of CAST) assert.ok(existsSync(new URL(`../public/movie/${c.img}.webp`, import.meta.url)), c.img);
  assert.ok(CAST.some((c) => c.name === '뽀뽀') && CAST.some((c) => c.name === '타니') && CAST.some((c) => c.name === '상우기'));
  assert.ok(RULES.some(([t]) => t === '황금똥'), '황금똥을 그대로 보여 주는 규칙');
});

test('완성 영상이 있는 장면은 영상 파일과 표지 그림이 함께 있어요', () => {
  for (const [n, name] of Object.entries(SCENE_VIDEOS)) {
    assert.ok(SCENES.some(s => s.n === Number(n)), `장면 ${n}`);
    assert.ok(existsSync(new URL(`../public/movie/${name}.mp4`, import.meta.url)), `${name}.mp4`);
    assert.ok(existsSync(new URL(`../public/movie/${name}.jpg`, import.meta.url)), `${name}.jpg`);
  }
});
