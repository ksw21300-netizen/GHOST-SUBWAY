import { readFileSync } from 'node:fs';

// 원귀 도감 (화면의 client/src/data/ghosts.json 과 같은 내용. 테스트가 두 파일이 같은지 확인해요)
export const GHOSTS = JSON.parse(readFileSync(new URL('../data/ghosts.json', import.meta.url), 'utf8'));
export const GHOST_BY_CODE = new Map(GHOSTS.map((g) => [g.code, g]));
export const GHOST_CODES = new Set(GHOST_BY_CODE.keys());
