// 2호선 순환 52칸 보드: 역 43개 + 특수 칸 9개 (모서리 4 + 변 5)
import GHOSTS from '../data/ghosts.json';

export const LINE_COLORS = { 1: '#0052A4', 2: '#00A84D', 3: '#EF7C1C', 4: '#00A5DE', 5: '#996CAC', 6: '#CD7C2F', 7: '#747F00', 8: '#E6186C', 9: '#BDB092' };

export const GHOST_BY_CODE = Object.fromEntries(GHOSTS.map((g) => [g.code, g]));
const CODE = Object.fromEntries(GHOSTS.map((g) => [g.catalogName, g.code]));

// 역 이름, 환승 노선, 상주 귀신(도감 이름) 또는 omen|rest, 왜 이 역인지
const STATIONS = [
  ['시청', ['1'], '백발노인', '관아에 나타나면 고을 수령이 죽는다는 흰 머리 노인. 오늘날의 관아는 시청이에요.'],
  ['을지로입구', [], '고관대면', '높은 관리의 관을 쓴 도깨비. 관청과 은행이 늘어선 거리에 서 있어요.'],
  ['을지로3가', ['3'], '지하국대적', '을지로 지하상가 아래 더 깊은 곳, 땅속 나라의 괴물.'],
  ['을지로4가', ['5'], '대감', '방산시장 상인들이 모시던 욕심 많은 재물신.'],
  ['동대문역사문화공원', ['4', '5'], '강철이', '옛 동대문운동장의 뜨거운 함성 아래 잠든, 용이 되지 못한 불의 요괴.'],
  ['신당', ['6'], '허주', '무당집(神堂)이 모여 있던 동네. 가짜 신 행세를 하는 잡귀가 남았어요.'],
  ['상왕십리', [], 'omen'],
  ['왕십리', ['5'], '노옹화구', '무학대사에게 "십 리를 더 가라(往十里)"고 일러 준 신비한 노인의 전설.'],
  ['한양대', [], '콩콩콩 귀신', '시험 기간 학교 옥상, 전교 1등의 원혼이 머리를 찧는 소리.'],
  ['뚝섬', [], '거루', '옛 뚝섬 경마장 자리. 남의 나라 명마 100필을 이끌고 돌아온 고구려 신마.'],
  ['성수', [], '도깨비', '공장 골목에서 오래 쓴 연장이 밤마다 도깨비로 변해요.'],
  ['건대입구', ['7'], '이무기', '캠퍼스 호수 깊은 곳에서 승천할 날을 기다리는 큰 뱀.'],
  ['구의', [], 'rest'],
  ['강변', [], '객귀', '동서울터미널 앞, 객지에서 죽어 떠도는 나그네 귀신.'],
  ['잠실나루', [], '물귀신', '한강 나루. 물에 빠진 넋이 대신할 사람을 끌어당겨요.'],
  ['잠실', ['8'], '거잠', '조선 때 누에를 치던 잠실(蠶室). 소만 하게 자란 누에의 우두머리.'],
  ['잠실새내', [], 'omen'],
  ['종합운동장', ['9'], '우투리', '올림픽 경기장에 날개 돋친 아기 장수가 나타났어요.'],
  ['삼성', [], '삼족섬', '돈이 모이는 거리, 재물을 부르는 세 발 금두꺼비.'],
  ['선릉', [], '친족귀', '성종의 능. 『성종실록』(1486)에 왕에게 보고된 귀신이에요.'],
  ['역삼', [], '청단마', '역참(驛)이 있던 자리, 청단역의 신마가 달려요.'],
  ['강남', [], '손님', '"강남"에서 손님처럼 찾아온다는 마마신. 그래서 이름도 손님이에요.'],
  ['교대', ['3'], '시왕', '시험이 끝나지 않는 동네. 열 번 심판하는 저승의 왕들.'],
  ['서초', [], 'omen'],
  ['방배', [], 'rest'],
  ['사당', ['4'], '염라대왕', '조상을 모시는 사당(祠堂). 저승의 왕이 넋을 맞이해요.'],
  ['낙성대', [], '백포건호', '별이 떨어져 강감찬이 태어난 곳. 강감찬이 한양에서 쫓아낸 노승 호랑이.'],
  ['서울대입구', [], '학교괴담의 단골들', '밤이 되면 움직이는 동상과 인체 모형.'],
  ['봉천', [], '지귀', '불기운이 세다는 관악산 아래, 사모의 불길에 타 버린 화귀.'],
  ['신림', [], '장화훤요', '숲(林)의 동네, 하늘에 닿는 고목 요괴.'],
  ['신대방', [], '육덕위', '보라매공원 하늘, 호랑이 눈을 쪼는 거대한 수리.'],
  ['구로디지털단지', [], '칠우부인', '봉제 공장이 모였던 구로공단. 바느질 도구들이 말다툼을 해요.'],
  ['대림', ['7'], '비형랑', '7호선 갈아타는 곳. 하룻밤에 귀신 다리를 놓은 비형.'],
  ['신도림', ['1'], '저승사자', '하루 수십만 명이 갈아타는 역. 넋을 데려갈 사자가 기다려요.'],
  ['문래', [], '불가사리', '문래동 철공소 골목. 쇠를 먹고 자라는 괴수.'],
  ['영등포구청', ['5'], '손돌', '바람의 포구. 억울하게 죽어 바람신이 된 뱃사공.'],
  ['당산', ['9'], '동티', '당산(堂山)나무를 함부로 건드리면 동티가 나요.'],
  ['합정', ['6'], '자유로 귀신', '자유로로 이어지는 강변 밤길.'],
  ['홍대입구', [], '광대귀신', '거리 공연이 끝난 뒤에도 남아 있는 광대의 넋.'],
  ['신촌', [], '빨간 마스크', '번화가 뒷골목에서 "나 예뻐?" 하고 묻는 여자.'],
  ['이대', [], '아랑', '억울함을 풀어 줄 사람을 기다리는 처녀 원혼.'],
  ['아현', [], '명도·태주', '아이 무덤이 많아 "애오개(아이 고개)"라 불린 고개.'],
  ['충정로', ['5'], 'omen'],
];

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
  const code = CODE[who];
  if (!code) throw new Error('unknown ghost ' + who);
  return { index, type: 'ghost', name, lines, station: true, ghost: code, why, rarity: GHOST_BY_CODE[code].rarity };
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

// 환승 지름길: 2호선 고리를 가로지르는 실제 노선
const idxOf = (name) => TILES.findIndex((t) => t.station && t.name === name);
export const SHORTCUTS = [
  { line: '3', a: idxOf('을지로3가'), b: idxOf('교대') },
  { line: '4', a: idxOf('동대문역사문화공원'), b: idxOf('사당') },
  { line: '7', a: idxOf('건대입구'), b: idxOf('대림') },
  { line: '9', a: idxOf('종합운동장'), b: idxOf('당산') },
];
export function shortcutAt(i) {
  const s = SHORTCUTS.find((c) => c.a === i || c.b === i);
  return s ? { ...s, to: s.a === i ? s.b : s.a } : null;
}
// 방향을 공짜로 바꿀 수 있는 곳: 다른 노선으로 갈아탈 수 있는 역과 모서리
export const isTransfer = (i) => (TILES[i].lines || []).length > 0 || !!TILES[i].corner;
