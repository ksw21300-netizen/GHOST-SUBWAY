// 영화 기획(스토리보드) 자료 확인:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MOVIE, CAST, RULES, GAGS, ACTS, SEQS, SCENES, TOTAL_SEC, CLIPS } from '../src/data/movie.js';

test('영화 스토리보드: 40장면, 30분 이상, 15초 컷으로 나누어 떨어져요', () => {
  assert.equal(SCENES.length, 40);
  assert.deepEqual(SCENES.map((s) => s.n), Array.from({ length: 40 }, (_, i) => i + 1));
  assert.ok(TOTAL_SEC >= 30 * 60, `전체 ${TOTAL_SEC}초`);
  assert.ok(SCENES.every((s) => s.sec % 15 === 0 && s.sec >= 30));
  assert.equal(CLIPS, TOTAL_SEC / 15); assert.ok(Number.isInteger(CLIPS));
  assert.ok(MOVIE.title && MOVIE.logline);
});
test('장면마다 줄거리·컷 3개·포인트가 있고, 막과 시퀀스가 순서대로예요', () => {
  let act = 1; let seq = 1;
  for (const s of SCENES) {
    assert.ok(s.title && s.place && s.story.length > 40, `장면 ${s.n}`);
    assert.equal(s.shots.length, 3, `장면 ${s.n} 컷`);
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
  assert.ok(CAST.some((c) => c.name === '뽀뽀') && CAST.some((c) => c.name === '타니'));
});
