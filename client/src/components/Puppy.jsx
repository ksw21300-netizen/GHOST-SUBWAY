// 보드게임 말: 견종이 다른 강아지 네 마리. 목에 두른 목도리 색이 그 플레이어의 색이에요.
//   나 = 포메라니안, 공격형(무영) = 시바견, 신중형(서하) = 비숑, 돌격형(두억) = 웰시코기

import { BREEDS } from '../game/breeds.js';

export { BREEDS, breedOf } from '../game/breeds.js';

// 동글동글한 털 테두리 (원 둘레에 작은 혹 n개)
function fluffPath(cx, cy, r, n, bump) {
  let d = '';
  for (let i = 0; i <= n; i += 1) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * r; const y = cy + Math.sin(a) * r;
    if (i === 0) { d += `M${x.toFixed(1)} ${y.toFixed(1)}`; continue; }
    const m = a - Math.PI / n;
    const qx = cx + Math.cos(m) * (r + bump); const qy = cy + Math.sin(m) * (r + bump);
    d += ` Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
}

const INK = '#3b2212';

function Ears({ b }) {
  if (b.ear === 'point') return (<g stroke={INK} strokeWidth="1.6" strokeLinejoin="round"><path d="M17 17 L20 4 L28 12 Z" fill={b.fur} /><path d="M47 17 L44 4 L36 12 Z" fill={b.fur} /><path d="M20 14 L21 8 L25 12 Z M44 14 L43 8 L39 12 Z" fill="#f7b8b0" stroke="none" /></g>);
  if (b.ear === 'tri') return (<g stroke={INK} strokeWidth="1.6" strokeLinejoin="round"><path d="M15 19 L17 3 L29 12 Z" fill={b.fur} /><path d="M49 19 L47 3 L35 12 Z" fill={b.fur} /><path d="M18 15 L19 8 L25 12 Z M46 15 L45 8 L39 12 Z" fill="#fff0e0" stroke="none" /></g>);
  if (b.ear === 'big') return (<g stroke={INK} strokeWidth="1.6" strokeLinejoin="round"><path d="M14 20 L12 -1 L30 11 Z" fill={b.fur} /><path d="M50 20 L52 -1 L34 11 Z" fill={b.fur} /><path d="M17 16 L16 5 L26 11 Z M47 16 L48 5 L38 11 Z" fill="#f7b8b0" stroke="none" /></g>);
  return (<g stroke={b.dark} strokeWidth="1.4"><ellipse cx="14" cy="26" rx="6" ry="9" fill={b.fur} transform="rotate(18 14 26)" /><ellipse cx="50" cy="26" rx="6" ry="9" fill={b.fur} transform="rotate(-18 50 26)" /></g>);
}

/**
 * 강아지 말. head=true 면 얼굴만 (작은 칸용).
 * color: 목도리 색(플레이어 색). label: 화면 낭독기용 이름(없으면 그림으로만)
 */
export default function Puppy({ breed = 'pomeranian', color = '#ff2e88', size = 64, head = false, label }) {
  const b = BREEDS[breed] || BREEDS.pomeranian;
  const vb = head ? '4 -2 56 50' : '0 -2 64 76';
  const h = head ? size * (50 / 56) : size * (76 / 64);
  const outline = b.cloud ? b.dark : INK;
  return (
    <svg viewBox={vb} width={size} height={h} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} className="puppy">
      {!head && (
        <g>
          <ellipse cx="32" cy="70" rx="19" ry="4" fill="#000" opacity=".35" />
          {/* 꼬리 */}
          {b.curl
            ? <path d="M47 55 Q60 50 56 40 Q52 34 47 40 Q52 42 50 47" fill={b.fur} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            : b.fluff
              ? <path d={fluffPath(50, 50, 6.5, 9, 2.2)} fill={b.fur} stroke={outline} strokeWidth="1.4" />
              : <ellipse cx="49" cy="58" rx="5" ry="3.4" fill={b.fur} stroke={INK} strokeWidth="1.6" />}
          {/* 몸 */}
          {b.fluff
            ? <path d={fluffPath(32, 55, 13.5, 12, 2.4)} fill={b.fur} stroke={outline} strokeWidth="1.6" />
            : <ellipse cx="32" cy="56" rx="14" ry="13" fill={b.fur} stroke={INK} strokeWidth="1.6" />}
          <ellipse cx="32" cy="58" rx="7.5" ry="9" fill={b.light} />
          {/* 앞발 */}
          <ellipse cx="25.5" cy="67" rx="4.6" ry="3.3" fill={b.light} stroke={outline} strokeWidth="1.4" />
          <ellipse cx="38.5" cy="67" rx="4.6" ry="3.3" fill={b.light} stroke={outline} strokeWidth="1.4" />
          {/* 목도리 */}
          <path d="M19 41 Q32 49 45 41 L46 45 Q32 54 18 45 Z" fill={color} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="32" cy="50" r="3" fill="#ffcc00" stroke={INK} strokeWidth="1.2" />
        </g>
      )}
      <Ears b={b} />
      {/* 머리 */}
      {b.fluff
        ? <path d={fluffPath(32, 26, 17, 16, b.cloud ? 3.4 : 2.6)} fill={b.fur} stroke={outline} strokeWidth="1.6" />
        : <circle cx="32" cy="26" r="17" fill={b.fur} stroke={INK} strokeWidth="1.6" />}
      {breed === 'shiba' && <path d="M17 30 Q20 42 32 43 Q44 42 47 30 Q40 34 32 31 Q24 34 17 30 Z" fill={b.light} />}
      {breed === 'corgi' && <path d="M32 11 Q29 20 26 30 Q32 33 38 30 Q35 20 32 11 Z" fill={b.light} />}
      {breed === 'pomeranian' && <ellipse cx="32" cy="34" rx="11" ry="8" fill={b.light} />}
      {/* 주둥이·코·입 */}
      <ellipse cx="32" cy="33.5" rx="7" ry="5.2" fill={b.light} stroke={b.cloud ? b.dark : 'none'} strokeWidth=".8" />
      <ellipse cx="32" cy="30.8" rx="2.7" ry="2" fill="#2a1a12" />
      <path d="M28.6 34.4 Q30.4 36.6 32 34.6 Q33.6 36.6 35.4 34.4" fill="none" stroke="#2a1a12" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M30.4 35.8 Q32 39.6 33.6 35.8 Z" fill="#ff7b8f" />
      {/* 눈 */}
      <g fill="#1d120c">
        <ellipse cx="24.5" cy="25.5" rx="3.1" ry="3.5" /><ellipse cx="39.5" cy="25.5" rx="3.1" ry="3.5" />
      </g>
      <circle cx="25.6" cy="24.2" r="1.15" fill="#fff" /><circle cx="40.6" cy="24.2" r="1.15" fill="#fff" />
      <circle cx="23.6" cy="26.8" r=".55" fill="#fff" /><circle cx="38.6" cy="26.8" r=".55" fill="#fff" />
      {/* 볼 */}
      <ellipse cx="19.5" cy="31" rx="3.2" ry="2" fill="#ff8fa3" opacity=".55" />
      <ellipse cx="44.5" cy="31" rx="3.2" ry="2" fill="#ff8fa3" opacity=".55" />
      {head && <path d="M20 41 Q32 47 44 41" fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" />}
    </svg>
  );
}
