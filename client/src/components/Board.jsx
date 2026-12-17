import { LINE_COLORS, LINE_SHORT, LINE_NAME, gridPos, getBoard, SIDE_N, GRID_N } from '../game/board.js';
import { ghostImg } from '../lib/route.js';
import { IconExpress, IconBlank, IconSlot, IconBack, IconBells, IconHell, IconHellGo, IconHelper, IconOmen, IconRest, IconStart, IconTrain, IconTrap, Reaper, SealCircle } from './Icons.jsx';
import Puppy, { breedOf } from './Puppy.jsx';
import { jo } from '../lib/josa.js';
import MINI_ROCK from '../assets/minigames/rock.webp';
import MINI_FIST from '../assets/minigames/fist.webp';
import MINI_BOWL from '../assets/minigames/bowl.webp';
import MINI_PAPER from '../assets/minigames/paper.webp';
import F_DDAKJI from '../assets/folk/ddakji_red.webp';
import F_GONGGI from '../assets/folk/gonggi.webp';
import F_JEGI from '../assets/folk/jegi.webp';
import F_TUHO from '../assets/folk/tuho_pot.webp';
import F_BISEOK from '../assets/folk/biseok.webp';
import F_PAENGI from '../assets/folk/paengi.webp';

// 판 크기: 60칸(변마다 14칸)이 되면서 1300 → 1500 으로 조금 커졌어요
export const B = 1500; const CW = 150; const SIDE = (B - 2 * CW) / SIDE_N;
const axis = (k) => (k === 1 ? CW / 2 : k === GRID_N ? B - CW / 2 : CW + (k - 2) * SIDE + SIDE / 2);
export const tileCenter = (i) => { const p = gridPos(i); return { x: axis(p.c), y: axis(p.r) }; };
// 칸 안쪽 가장자리 (지름길 선이 닿는 곳)
const innerEdge = (i) => {
  const p = gridPos(i); const c = tileCenter(i); const e = CW + 6;
  if (p.side === 'top') return { x: c.x, y: e };
  if (p.side === 'bottom') return { x: c.x, y: B - e };
  if (p.side === 'left') return { x: e, y: c.y };
  if (p.side === 'right') return { x: B - e, y: c.y };
  return { x: Math.min(Math.max(c.x, e), B - e), y: Math.min(Math.max(c.y, e), B - e) };
};

function Chords({ shortcuts, active, riding }) {
  return (
    <svg className="chords" viewBox={`0 0 ${B} ${B}`} aria-hidden="true">
      {shortcuts.map((c) => {
        const a = innerEdge(c.a); const b = innerEdge(c.b); const col = LINE_COLORS[c.line];
        const on = active?.line === c.line; const ride = riding?.line === c.line;
        const t = { 3: 0.28, 4: 0.72, 7: 0.3, 9: 0.7 }[c.line] ?? 0.5; const mx = a.x + (b.x - a.x) * t; const my = a.y + (b.y - a.y) * t;
        return (
          <g key={c.line} className={`chord${on ? ' on' : ''}${ride ? ' ride' : ''}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={col} strokeWidth={on || ride ? 18 : 11} strokeLinecap="round" opacity={on || ride ? 1 : 0.75} style={{ filter: `drop-shadow(0 0 10px ${col})` }} />
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="chord-flow" stroke="#fff" strokeWidth="3" strokeDasharray="6 22" strokeLinecap="round" />
            <circle cx={a.x} cy={a.y} r="16" fill="#fff" stroke={col} strokeWidth="7" /><circle cx={b.x} cy={b.y} r="16" fill="#fff" stroke={col} strokeWidth="7" />
            <g transform={`translate(${mx} ${my})`}>
              <rect x="-50" y="-20" width="100" height="40" rx="20" fill={col} stroke="#12061f" strokeWidth="3" />
              <text x="0" y="8" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff" fontFamily="IBM Plex Sans KR, sans-serif">{c.line}호선</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

// 진행 방향을 보여 주는 순환 고리 (흐르는 점선)
function Ring({ dir, color = '#00a84d' }) {
  const i = 142;
  return (
    <svg className="ring2" viewBox={`0 0 ${B} ${B}`} aria-hidden="true">
      <rect x={i} y={i} width={B - 2 * i} height={B - 2 * i} rx="8" fill="none" stroke={color} strokeWidth="7" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
      <rect x={i} y={i} width={B - 2 * i} height={B - 2 * i} rx="8" fill="none" stroke="#dcff8a" strokeWidth="4" strokeDasharray="10 30" className={dir === -1 ? 'flow-ccw' : 'flow-cw'} />
    </svg>
  );
}

const MINI_IMG = { rps: MINI_ROCK, holjjak: MINI_FIST, yabawi: MINI_BOWL, ddakji: F_DDAKJI, gonggi: F_GONGGI, jegi: F_JEGI, mukjjippa: MINI_PAPER, tuho: F_TUHO, biseok: F_BISEOK, paengi: F_PAENGI };
const ICON = { express: IconExpress, slot: IconSlot, blank: IconBlank, trap: IconTrap, back: IconBack, hellgo: IconHellGo, hell: IconHell, helper: IconHelper, shrine: IconBells, lasttrain: IconTrain, omen: IconOmen, rest: IconRest, start: IconStart };

function Tile({ t, here, trail, caught, taken, pick, onPick, boss }) {
  const p = gridPos(t.index);
  const cls = ['tile', `t-${t.type}`, p.side === 'corner' ? 'corner' : `side-${p.side[0]}`];
  if (t.rarity) cls.push(`r-${t.rarity}`);
  if (t.folk) cls.push('folk');
  if (boss) cls.push('boss');
  if (here) cls.push('here'); if (taken) cls.push('taken'); if (trail) cls.push('trail'); if (caught) cls.push('caught'); if (pick) cls.push('pick');
  const Ico = ICON[t.type];
  // 노선 표시: 많으면 셋까지만 (+n)
  const all = t.lines || [];
  const lines = all.slice(0, 3).map((l) => <i key={l} style={{ background: LINE_COLORS[l] }} title={LINE_NAME[l]}>{LINE_SHORT[l]}</i>).concat(all.length > 3 ? [<i key="more" className="more">+{all.length - 3}</i>] : []);
  const label = t.type === 'mini' ? (t.folk ? `${t.name}, 놀이 역` : `${t.name}${t.station ? '역' : ''}, 미니게임 ${t.short}`) : t.type === 'ghost' ? `${t.name}역, ${boss ? '종점 보스 원귀' : '귀신 출몰'}` : t.station ? `${t.name}역, ${t.type === 'omen' ? '점괘' : t.type === 'blank' ? '꽝' : '쉼터'}` : `${t.name}: ${t.desc}`;
  const style = { gridRow: p.r, gridColumn: p.c };
  const inner = t.type === 'mini' ? (
    <>
      <img className="pic mini-pic" src={MINI_IMG[t.game]} alt="" draggable="false" />
      <span className="nm">{t.folk ? t.short : t.name}<small>{t.folk ? '놀이 역' : t.short}</small></span>
      {lines.length > 0 && <span className="lines" style={{ background: 'transparent' }}>{lines}</span>}
    </>
  ) : t.type === 'ghost' ? (
    <>
      <img className="pic" src={ghostImg(t.ghost, true)} alt="" loading="lazy" draggable="false" />
      {boss && <span className="boss-crown" aria-hidden="true">👑 보스</span>}
      <span className="nm">{t.name}</span>
      {lines.length > 0 && <span className="lines">{lines}</span>}
    </>
  ) : (
    <>
      {Ico && <Ico size={42} />}
      <span className="nm">{t.station ? t.name : t.name}<small>{t.station ? (t.type === 'omen' ? '점괘' : t.type === 'blank' ? '꽝' : '쉼터 +1') : t.short}</small></span>
      {lines.length > 0 && <span className="lines" style={{ background: 'transparent' }}>{lines}</span>}
    </>
  );
  if (pick) return <button type="button" className={cls.join(' ') + ' spec-btn'} style={{ ...style, border: 0, padding: 0 }} onClick={() => onPick(t.index)} aria-label={`${jo(label, '으로/로')} 이동`}>{inner}</button>;
  return <div className={cls.join(' ') + (t.type === 'ghost' ? '' : ' spec')} style={style} title={label}>{inner}</div>;
}

export default function Board({ board = getBoard(), bossLive = false, pos, trail = [], caught = {}, transform, origin, tilt, hop, pickable, onPick, dir = 1, reaper, reaperHop, shortcut, riding, rival, rivalHop, taken = {} }) {
  const c = tileCenter(pos);
  const rc = reaper != null ? tileCenter(reaper) : null;
  const ac = rival ? tileCenter(rival.pos) : null;
  return (
    <div className="board" style={{ transform, transformOrigin: origin }}>
      <div className="board-grid">
        {board.tiles.map((t) => (
          <Tile key={t.index} t={t} here={t.index === pos} trail={trail.includes(t.index)} caught={t.ghost && caught[t.ghost]} taken={!!taken[t.index]}
            pick={pickable && t.station && t.index !== pos} onPick={onPick} boss={bossLive && t.boss} />
        ))}
        <div className="board-center" aria-hidden="true">
          <div className="seal-bg"><SealCircle level={3} color="#ffcc00" /></div>
          {board.id === 'all'
            ? <p className="logo">Ghost<br />Subway<small>{dir === -1 ? '내선순환 ↺' : '외선순환 ↻'}</small></p>
            : <p className="logo line-logo" style={{ '--lc': board.color }}><span className="line-badge">{board.short}</span>{board.name}<small>{dir === -1 ? '상행 ↺' : '하행 ↻'}</small></p>}
        </div>
      </div>
      <Ring dir={dir} color={board.color} />
      {board.shortcuts.length > 0 && <Chords shortcuts={board.shortcuts} active={shortcut} riding={riding} />}
      <div className={`pawn${hop ? ` hop-${hop % 2}` : ''}`} style={{ transform: `translate(${c.x - 32}px, ${c.y - 74}px) rotateX(${-tilt}deg)` }}><Puppy breed="pomeranian" color="#ff2e88" label="내 말 (포메라니안)" /></div>
      {ac && <div className={`pawn rival${rivalHop ? ` hop-${rivalHop % 2}` : ''}`} style={{ transform: `translate(${ac.x - 20}px, ${ac.y - 66}px) rotateX(${-tilt}deg) scale(.8)`, '--rc': rival.color }} title={`AI ${rival.name}`}><Puppy breed={breedOf({ id: 'cpu', ai: rival.persona })} color={rival.color} label={`AI ${rival.name}의 말`} /></div>}
      {rc && <div className={`reaper${reaperHop ? ` hop-${reaperHop % 2}` : ''}`} style={{ transform: `translate(${rc.x - 34}px, ${rc.y - 92}px) rotateX(${-tilt}deg)` }}><Reaper /></div>}
    </div>
  );
}
