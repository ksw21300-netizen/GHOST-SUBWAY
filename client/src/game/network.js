// 전 노선 원귀 뽑기: 윷놀이·사다리의 원귀 자리를 서울 모든 노선의 역에서 골라요.
// 노선을 돌아가며 고르니 한 판에 여러 노선의 역이 섞이고, 전설·희귀 몫을 정해 난이도를 맞춰요.
import METRO from '../data/metro.json';
import GHOSTS from '../data/ghosts.json';

const RARITY = Object.fromEntries(GHOSTS.map((g) => [g.code, g.rarity]));
export const GHOST_STATIONS = Object.entries(METRO.stations)
  .filter(([, s]) => s.kind === 'ghost' && RARITY[s.ghost])
  .map(([name, s]) => ({ name, lines: s.lines, code: s.ghost, rarity: RARITY[s.ghost] }));
export const STATION_NAMES = new Set(Object.keys(METRO.stations));
const ROUTED = METRO.lines.filter((l) => l.paths.length).map((l) => l.id);
// 여자 귀신 (그림과 설화를 보고 골랐어요). 윷놀이 귀신판은 이 원귀들만 자리 잡아요
export const FEMALE_GHOSTS = new Set('g008 g011 g018 g025 g029 g036 g041 g060 g062 g066 g068 g076 g080 g084 g095 g096 g097 g098 g102 g104 g105 g106 g109 g110 g114 g116 g120 g121 g132 g133 g134 g135 g139 g146 g151 g161 g162 g174 g175'.split(' '));

/** 전 노선에서 원귀가 사는 역 n개. 원귀와 역이 겹치지 않고, 노선을 고루 섞어요 */
export function pickStations(n, rng = Math.random, { legend = 0, rare = 0, only = null } = {}) {
  const pool = GHOST_STATIONS.filter((x) => !only || only.has(x.code)).sort(() => rng() - 0.5);
  const lines = [...ROUTED].sort(() => rng() - 0.5);
  const out = []; const usedCode = new Set(); const usedName = new Set();
  const want = (r) => (r === 'legend' ? legend : r === 'rare' ? rare : n - legend - rare);
  const count = (r) => out.filter((x) => x.rarity === r).length;
  let li = 0; let guard = 0;
  while (out.length < n && guard < 5000) {
    guard += 1;
    const line = lines[li % lines.length]; li += 1;
    const need = ['legend', 'rare', 'common'].find((r) => count(r) < want(r));
    const s = pool.find((x) => !usedCode.has(x.code) && !usedName.has(x.name) && x.rarity === need && (guard > 400 || x.lines.includes(line)));
    if (!s) continue;
    out.push(s); usedCode.add(s.code); usedName.add(s.name);
  }
  return out;
}
