// 서울 전 노선 순환판 52칸: 17개 노선이 모두 지나는 역 43개 + 특수 칸 9개 (모서리 4 + 변 5)
// 역과 그 역에 사는 원귀는 역 안내도(data/metro.json)와 같아요. 전설 9·희귀 13·보통 17 원귀가 살아서 예전 2호선판보다 어려워요.
import GHOSTS from '../data/ghosts.json';
import METRO from '../data/metro.json';

export const LINE_COLORS = Object.fromEntries(METRO.lines.map((l) => [l.id, l.color]));
export const LINE_SHORT = Object.fromEntries(METRO.lines.map((l) => [l.id, l.short]));
export const LINE_NAME = Object.fromEntries(METRO.lines.map((l) => [l.id, l.name]));

export const GHOST_BY_CODE = Object.fromEntries(GHOSTS.map((g) => [g.code, g]));

// 시계 방향 순서. 서울역에서 출발해 도심 → 동북 → 동남 → 강남 → 서남 → 서북을 돌아와요
const ROUTE = `서울역 시청 종로3가 동대문역사문화공원 신당 왕십리 청량리 회기 신설동 성신여대입구 북한산우이 창동 노원 태릉입구 상봉
군자 건대입구 천호 잠실 석촌 종합운동장 수서 가락시장 선릉 강남 양재 고속터미널 사당 신림 노량진 여의도 신도림 대림 가산디지털단지
김포공항 마곡나루 디지털미디어시티 연신내 홍대입구 합정 공덕 삼각지 이태원`.split(/\s+/);

// 역 이름, 노선, 상주 귀신 코드 또는 omen|rest, 왜 이 역인지
const STATIONS = ROUTE.map((name) => {
  const s = METRO.stations[name];
  if (!s) throw new Error('역 안내도에 없는 역 ' + name);
  const who = s.kind === 'ghost' ? s.ghost : s.kind === 'event' ? 'omen' : 'rest';
  const g = GHOST_BY_CODE[s.ghost];
  return [name, s.lines, who, s.why || (g ? `${name}역에 깃든 원귀. ${g.subtitle || g.what?.split('.')[0] || ''}`.trim() : '')];
});

export const SPECIALS = {
  start: { name: '서브웨이 본부', short: '출발', desc: '지나갈 때마다 승차권 +2', corner: true },
  hell: { name: '저승 대기실', short: '홍살문', desc: '더블이 나오거나 부적 3장을 바쳐야 나와요', corner: true },
  shrine: { name: '만신당', short: '도우미', desc: '무녀가 도우미 카드를 내줘요', corner: true },
  lasttrain: { name: '막차', short: '자정 열차', desc: '다음 턴엔 원하는 역으로 바로 가요', corner: true },
  trap: { name: '선로 함정', short: '함정', desc: '한 턴 쉬어요 (부적 1장으로 해제)' },
  back: { name: '역주행 열차', short: '뒤로', desc: '세 칸 뒤로 밀려나요' },
  hellgo: { name: '지옥행', short: '지옥행', desc: '곧장 저승 대기실로 끌려가요' },
  helper: { name: '떠돌이 퇴마사', short: '도우미', desc: '도우미 카드 한 장' },
};

// 칸 순서 (시계 방향). 숫자 = STATIONS 번호
const SEQ = ['start', 0, 1, 2, 'trap', 3, 4, 5, 6, 7, 8, 9, 10, 'hell', 11, 12, 13, 'back', 14, 15, 16, 17, 18, 'helper', 19, 20,
  'shrine', 21, 22, 23, 24, 'hellgo', 25, 26, 27, 28, 29, 30, 31, 'lasttrain', 32, 33, 34, 35, 'trap', 36, 37, 38, 39, 40, 41, 42];

export const TILES = SEQ.map((s, index) => {
  if (typeof s === 'string') return { index, type: s, ...SPECIALS[s] };
  const [name, lines, who, why] = STATIONS[s];
  if (who === 'omen') return { index, type: 'omen', name, lines, station: true };
  if (who === 'rest') return { index, type: 'rest', name, lines, station: true };
  if (!GHOST_BY_CODE[who]) throw new Error('unknown ghost ' + who);
  return { index, type: 'ghost', name, lines, station: true, ghost: who, why, rarity: GHOST_BY_CODE[who].rarity };
});
export const N = TILES.length; // 52
export const HELL = TILES.findIndex((t) => t.type === 'hell');
export const START = 0;

const fixed = new Set(TILES.filter((t) => t.ghost).map((t) => t.ghost));
export const WANDERERS = GHOSTS.map((g) => g.code).filter((c) => !fixed.has(c)); // 역에 상주하지 않는 떠돌이 귀신

// 14x14 격자 위치 (모서리 포함 변마다 14칸)
export function gridPos(i) {
  const s = 12;
  if (i === 0) return { r: 1, c: 1, side: 'corner' };
  if (i <= s) return { r: 1, c: i + 1, side: 'top' };
  if (i === s + 1) return { r: 1, c: 14, side: 'corner' };
  if (i <= 2 * s + 1) return { r: i - s, c: 14, side: 'right' };
  if (i === 2 * s + 2) return { r: 14, c: 14, side: 'corner' };
  if (i <= 3 * s + 2) return { r: 14, c: 14 - (i - (2 * s + 2)), side: 'bottom' };
  if (i === 3 * s + 3) return { r: 14, c: 1, side: 'corner' };
  return { r: 14 - (i - (3 * s + 3)), c: 1, side: 'left' };
}

// 환승 지름길: 판을 가로지르는 실제 노선 (두 역 모두 그 노선이 지나요)
const idxOf = (name) => TILES.findIndex((t) => t.station && t.name === name);
export const SHORTCUTS = [
  { line: '3', a: idxOf('종로3가'), b: idxOf('고속터미널') },
  { line: '4', a: idxOf('창동'), b: idxOf('사당') },
  { line: '7', a: idxOf('노원'), b: idxOf('가산디지털단지') },
  { line: '9', a: idxOf('석촌'), b: idxOf('김포공항') },
];
export function shortcutAt(i) {
  const s = SHORTCUTS.find((c) => c.a === i || c.b === i);
  return s ? { ...s, to: s.a === i ? s.b : s.a } : null;
}
// 방향을 공짜로 바꿀 수 있는 곳: 다른 노선으로 갈아탈 수 있는 역과 모서리
export const isTransfer = (i) => (TILES[i].lines || []).length > 1 || !!TILES[i].corner;
