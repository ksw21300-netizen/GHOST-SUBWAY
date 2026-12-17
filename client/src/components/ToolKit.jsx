// 귀신과 싸우는 동안 왼쪽 아래에 늘 떠 있는 퇴마 도구 칸.
// 퇴마 상점에서 산 도구가 모두 보이고, 누르면 하나를 꺼내 써요(가방에서 하나 줄어요).
// 한 번의 포획·결투에 꺼낼 수 있는 도구는 max 개까지예요.
import { useState } from 'react';
import { TOOLS, TOOL_KEYS, POTIONS, POTION_KEYS } from '../game/tools.js';
import { TOOL_IMG } from '../lib/toolImages.js';
import './ToolKit.css';

/**
 * owned: 가방에 남은 개수 { bell: 2, ... }
 * active: 이번 싸움에 꺼낸 도구 키 목록
 * cool: 다시 쓰기까지 남은 초 { bell: 3.2 }
 * tapUse: 꺼낸 뒤에도 눌러서 쓸 수 있는 도구 (Set). 없으면 꺼내는 순간 한 번 쓰고 끝
 * onTake(k): 새 도구 꺼내기 · onUse(k): 꺼낸 도구 다시 쓰기
 */
export default function ToolKit({ owned, active = [], cool = {}, max = 3, tapUse = null, spent = null, onTake, onUse, label = '퇴마 도구', note = {}, row = false, potions = false, onDrink, full = false }) {
  const [open, setOpen] = useState(true);
  const shown = row || open;
  const keys = TOOL_KEYS.filter((k) => active.includes(k) || (owned[k] || 0) > 0);
  const maxed = active.length >= max;
  const pots = potions ? POTION_KEYS.filter((k) => (owned[k] || 0) > 0) : [];
  return (
    <div className={`toolkit${row ? ' row' : ''}${shown ? ' open' : ''}`} role="group" aria-label={`${label} (${active.length}/${max})`} onPointerDown={(e) => e.stopPropagation()}>
      {row ? (
        <span className="tk-head" aria-hidden="true"><span>🧰</span><b>{active.length}/{max}</b></span>
      ) : (
        <button type="button" className="tk-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span>🧰 {label}</span><b>{active.length}/{max}</b><i aria-hidden="true">{open ? '▾' : '▴'}</i>
        </button>
      )}
      {shown && (keys.length || pots.length ? (
        <div className="tk-list">
          {pots.map((k) => (
            <button key={k} type="button" className={`tk-tool tk-potion ${k}`} disabled={full}
              onClick={(e) => { e.stopPropagation(); onDrink?.(k); }}
              title={POTIONS[k].desc} aria-label={`${POTIONS[k].name}, ${owned[k]}개 남음, 마시면 기력 +${POTIONS[k].heal}${full ? ', 기력이 가득해요' : ''}`}>
              <img src={TOOL_IMG[k]} alt="" draggable="false" />
              <span className="tk-name">{POTIONS[k].short}</span>
              <small className="tk-state">+{POTIONS[k].heal} ×{owned[k]}</small>
            </button>
          ))}
          {keys.map((k) => {
            const on = active.includes(k); const left = owned[k] || 0; const cd = on ? cool[k] || 0 : 0;
            const canTap = on && tapUse?.has(k) && !spent?.has(k);
            const disabled = on ? !canTap || cd > 0 : maxed || left <= 0;
            const state = on ? (canTap ? (cd > 0 ? `${Math.ceil(cd)}초` : '누르면 사용') : note[k] || '켜짐') : maxed ? '가득' : `×${left}`;
            return (
              <button key={k} type="button" className={`tk-tool${on ? ' on' : ''}${TOOLS[k].best ? ' best' : ''}${cd > 0 ? ' cooling' : ''}`} disabled={disabled}
                onClick={(e) => { e.stopPropagation(); if (on) onUse?.(k); else onTake?.(k); }}
                title={TOOLS[k].desc} aria-label={`${TOOLS[k].name}, ${on ? '사용 중' : `${left}개 남음`}${state ? `, ${state}` : ''}`}>
                <img src={TOOL_IMG[k]} alt="" draggable="false" />
                <span className="tk-name">{TOOLS[k].name}</span>
                <small className="tk-state">{state}</small>
                {cd > 0 && <em className="tk-cd" style={{ '--p': Math.min(1, cd / 14) }} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      ) : <p className="tk-empty">퇴마 상점에서 산 도구가 여기에 나와요.</p>)}
    </div>
  );
}
