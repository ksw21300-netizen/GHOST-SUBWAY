// 원귀 영상 확인: 목록(ghostVideos.json)·영상 파일·도감 코드가 서로 맞는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const { codes } = read('../src/data/ghostVideos.json');
const ghosts = new Set(read('../src/data/ghosts.json').map((g) => g.code));
const dir = new URL('../public/ghosts/video/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.mp4'));

test('영상 목록의 코드는 모두 도감에 있고 겹치지 않는다', () => {
  assert.equal(new Set(codes).size, codes.length);
  for (const c of codes) assert.ok(ghosts.has(c), `${c} 는 도감에 없어요`);
});

test('목록과 영상 파일이 하나씩 맞고, 빈 파일이 없다', () => {
  assert.deepEqual(files.map((f) => f.replace('.mp4', '')).sort(), [...codes].sort());
  for (const f of files) assert.ok(statSync(new URL(f, dir)).size > 50_000, `${f} 가 너무 작아요`);
});
