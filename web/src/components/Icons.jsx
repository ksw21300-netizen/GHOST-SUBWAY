// 선 아이콘 모음 (이모지 대신)
const S = ({ children, size = 24, ...p }) => (
  <svg viewBox="0 0 40 40" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>{children}</svg>
);
export const IconTrap = (p) => <S {...p}><path d="M5 26 A15 15 0 0 1 35 26 Z" /><path d="M8 26 L11 19 L14 26 L17 17 L20 26 L23 17 L26 26 L29 19 L32 26" /><path d="M3 32 H37" /></S>;
export const IconBack = (p) => <S {...p}><path d="M30 14 H14 A8 8 0 0 0 14 30 H28" /><path d="M19 9 L13 14 L19 19" /></S>;
export const IconHellGo = (p) => <S {...p}><path d="M6 8 H34 M8 13 H32" /><path d="M11 13 V36 M29 13 V36" /><path d="M14 22 L20 28 L26 22 M20 28 V16" /></S>;
export const IconHell = (p) => <S {...p}><path d="M4 9 H36 M7 15 H33" /><path d="M10 15 V37 M30 15 V37" /><path d="M13 9 V3 M17 9 V2 M20 9 V1.5 M23 9 V2 M27 9 V3" /></S>;
export const IconHelper = (p) => <S {...p}><circle cx="20" cy="20" r="12" /><circle cx="20" cy="8" r="2.4" /><circle cx="31" cy="15" r="2.4" /><circle cx="29" cy="28" r="2.4" /><circle cx="11" cy="28" r="2.4" /><circle cx="9" cy="15" r="2.4" /></S>;
export const IconBells = (p) => <S {...p}><path d="M20 4 V12 M14 12 H26" /><circle cx="14" cy="18" r="4" /><circle cx="26" cy="18" r="4" /><circle cx="20" cy="25" r="4" /><circle cx="13" cy="31" r="3.5" /><circle cx="27" cy="31" r="3.5" /></S>;
export const IconTrain = (p) => <S {...p}><rect x="9" y="10" width="22" height="22" rx="5" /><path d="M9 21 H31" /><circle cx="15" cy="27" r="1.6" /><circle cx="25" cy="27" r="1.6" /><path d="M13 36 L16 32 M27 36 L24 32" /><path d="M30 3 A5 5 0 1 0 36 9 A4 4 0 0 1 30 3 Z" /></S>;
export const IconOmen = (p) => <S {...p}><circle cx="12" cy="20" r="6" /><rect x="10" y="18" width="4" height="4" /><circle cx="28" cy="13" r="6" /><rect x="26" y="11" width="4" height="4" /><circle cx="26" cy="29" r="6" /><rect x="24" y="27" width="4" height="4" /></S>;
export const IconRest = (p) => <S {...p}><path d="M10 17 H28 V25 A7 7 0 0 1 21 32 H17 A7 7 0 0 1 10 25 Z" /><path d="M28 19 H31 A3.5 3.5 0 0 1 31 26 H28" /><path d="M16 7 Q14 10 16 13 M22 6 Q20 9 22 12" /></S>;
export const IconStart = (p) => <S {...p}><rect x="11" y="3" width="18" height="34" rx="1" /><path d="M15 9 H25 M20 9 V31 M15 17 Q20 21 25 17 M16 25 L24 29" /></S>;
export const IconTicket = (p) => <S {...p}><path d="M5 12 H35 V17 A3 3 0 0 0 35 23 V28 H5 V23 A3 3 0 0 0 5 17 Z" /><path d="M15 12 V28" strokeDasharray="2 3" /></S>;
export const IconDice = (p) => <S {...p}><rect x="6" y="6" width="28" height="28" rx="6" /><circle cx="14" cy="14" r="1.8" fill="currentColor" /><circle cx="20" cy="20" r="1.8" fill="currentColor" /><circle cx="26" cy="26" r="1.8" fill="currentColor" /></S>;
export const IconCam = (p) => <S {...p}><path d="M5 13 H12 L15 8 H25 L28 13 H35 V32 H5 Z" /><circle cx="20" cy="22" r="6" /></S>;
export const IconVibe = (p) => <S {...p}><rect x="13" y="6" width="14" height="28" rx="3" /><path d="M7 14 V26 M33 14 V26 M3 17 V23 M37 17 V23" /></S>;
export const IconBack2 = (p) => <S {...p}><path d="M24 8 L12 20 L24 32" /></S>;
export const IconX = (p) => <S {...p}><path d="M10 10 L30 30 M30 10 L10 30" /></S>;
export const IconSound = ({ off, ...p }) => <S {...p}><path d="M6 16 H12 L20 9 V31 L12 24 H6 Z" />{off ? <path d="M26 15 L34 25 M34 15 L26 25" /> : <path d="M26 14 Q30 20 26 26 M30 10 Q37 20 30 30" />}</S>;
export const IconMap = (p) => <S {...p}><path d="M5 9 L14 6 L26 10 L35 7 V31 L26 34 L14 30 L5 33 Z M14 6 V30 M26 10 V34" /></S>;
export const IconPin = (p) => <S {...p}><path d="M20 37 C12 27 9 21 9 16 A11 11 0 0 1 31 16 C31 21 28 27 20 37 Z" /><circle cx="20" cy="16" r="4" /></S>;

// 부적 (던지는 물건)
export function Talisman({ glow = false, ...p }) {
  return (
    <svg viewBox="0 0 72 112" width="72" height="112" aria-hidden="true" {...p}>
      <rect x="4" y="4" width="64" height="104" rx="3" fill="#ffd84a" stroke="#a31200" strokeWidth="3" />
      <rect x="4" y="4" width="64" height="40" rx="3" fill="#fff2a8" opacity=".55" />
      <rect x="10" y="10" width="52" height="92" fill="none" stroke="#d1240a" strokeWidth="1.5" />
      <g fill="none" stroke="#d1240a" strokeWidth="3.2" strokeLinecap="round">
        <path d="M20 22 H52 M36 16 V30" /><path d="M22 38 Q36 30 50 38 Q36 46 22 38 Z" /><path d="M36 46 V92" />
        <path d="M22 58 L50 58 M24 70 Q36 78 48 70" /><path d="M26 84 L46 94 M46 84 L26 94" />
      </g>
      <circle cx="36" cy="38" r="3" fill="#d1240a" />
      {glow && <rect x="4" y="4" width="64" height="104" rx="3" fill="none" stroke="#fff" strokeWidth="2" opacity=".8" />}
    </svg>
  );
}

// 결계 문양 (맞힐 때마다 겹이 늘어나요)
export function SealCircle({ level = 1, color = '#ffcc00' }) {
  const marks = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 320 320" aria-hidden="true">
      <g className="grow" style={{ filter: `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 24px ${color})` }}>
        <g className="ring" fill="none" stroke={color} strokeWidth="3">
          <circle cx="160" cy="160" r="140" />
          <circle cx="160" cy="160" r="126" strokeDasharray="4 8" />
          {marks.map((a) => (
            <g key={a} transform={`rotate(${a} 160 160)`}>
              <path d="M160 20 L172 40 L148 40 Z" fill={color} fillOpacity=".25" />
              <path d="M152 52 H168 M156 58 H164" />
            </g>
          ))}
        </g>
        {level >= 2 && (
          <g className="ring rev" fill="none" stroke="#ff2e88" strokeWidth="3">
            <path d="M160 46 L259 217 H61 Z" /><path d="M160 274 L61 103 H259 Z" />
            <circle cx="160" cy="160" r="96" />
          </g>
        )}
        {level >= 3 && (
          <g className="ring" fill="none" stroke="#00e7ff" strokeWidth="3">
            <circle cx="160" cy="160" r="66" />
            {marks.map((a) => <path key={a} transform={`rotate(${a + 22.5} 160 160)`} d="M160 94 V70" />)}
          </g>
        )}
      </g>
    </svg>
  );
}

export function Pawn({ color = '#ff2e88' }) {
  return (
    <svg viewBox="0 0 64 86" width="64" height="86" aria-hidden="true">
      <ellipse cx="32" cy="80" rx="22" ry="6" fill="#000" opacity=".45" />
      <path d="M14 78 L22 40 H42 L50 78 Z" fill={color} stroke="#12061f" strokeWidth="3" />
      <path d="M22 50 H42" stroke="#ffcc00" strokeWidth="3" />
      <rect x="27" y="56" width="10" height="16" fill="#ffcc00" stroke="#12061f" strokeWidth="2" />
      <circle cx="32" cy="26" r="13" fill="#fff3d6" stroke="#12061f" strokeWidth="3" />
      <path d="M8 22 H56 M18 22 Q18 6 32 6 Q46 6 46 22" fill="#12061f" stroke="#12061f" strokeWidth="3" />
      <circle cx="27" cy="29" r="2" fill="#12061f" /><circle cx="37" cy="29" r="2" fill="#12061f" />
    </svg>
  );
}

export function Logo({ size = 30 }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <rect x="9" y="2" width="22" height="36" rx="2" fill="#ffcc00" />
      <path d="M14 9 H26 M20 6 V14 M14 18 Q20 13 26 18 Q20 23 14 18 Z M20 23 V34 M14 28 L26 33" stroke="#d1240a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="20" cy="20" r="18" fill="none" stroke="#ff2e88" strokeWidth="1.5" opacity=".8" />
    </svg>
  );
}

// 저승사자 말
export function Reaper() {
  return (
    <svg viewBox="0 0 68 96" width="68" height="96" aria-hidden="true">
      <ellipse cx="34" cy="90" rx="24" ry="6" fill="#000" opacity=".5" />
      <path d="M12 88 L20 40 H48 L56 88 Z" fill="#14101c" stroke="#000" strokeWidth="2" />
      <path d="M34 42 L26 60 M34 42 L42 60" stroke="#e9e4f2" strokeWidth="3" />
      <rect x="22" y="66" width="24" height="12" rx="2" fill="#ffcc00" stroke="#000" strokeWidth="2" />
      <circle cx="34" cy="30" r="12" fill="#e9e4f2" stroke="#000" strokeWidth="2.5" />
      <circle cx="29" cy="30" r="2.4" fill="#ff2e2e" /><circle cx="39" cy="30" r="2.4" fill="#ff2e2e" />
      <path d="M6 18 H62" stroke="#000" strokeWidth="5" strokeLinecap="round" />
      <path d="M22 18 V4 H46 V18" fill="#14101c" stroke="#000" strokeWidth="2.5" />
    </svg>
  );
}
