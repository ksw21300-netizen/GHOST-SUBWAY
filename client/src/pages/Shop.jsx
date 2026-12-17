import { useState } from 'react';
import { TOOLS, TOOL_KEYS, MAX_TOOLS_PER_HUNT, POTIONS, POTION_KEYS } from '../game/tools.js';
import { TOOL_IMG } from '../lib/toolImages.js';
import { buyTool, useStore } from '../lib/store.js';
import { sfx } from '../lib/sound.js';
import { jo } from '../lib/josa.js';
import './Madang.css';

const NO_TOOLS = {}; // 늘 같은 빈 객체 (useStore 가 매번 새 값으로 착각하지 않게)

/** 퇴마 도구 진열장 (상점 화면과 마블 판의 상점 창에서 같이 써요) */
export function ToolShop({ compact = false }) {
  const coins = useStore((s) => s.coins || 0);
  const tools = useStore((s) => s.tools || NO_TOOLS);
  const [msg, setMsg] = useState(null);
  const buy = (k) => {
    const potion = POTIONS[k]; const item = potion || TOOLS[k];
    try { buyTool(k, item.cost); sfx.good(); setMsg({ text: potion ? `${jo(item.name, '을/를')} 샀어요. 보스 결투에서 기력이 줄면 기력 막대 아래 물약을 눌러 마시세요.` : `${jo(item.name, '을/를')} 샀어요. 원귀를 잡을 때 골라 쓰세요.` }); }
    catch (e) { sfx.wrong(); setMsg({ text: e.message, bad: true }); }
  };
  return (
    <div className={`tool-shop${compact ? ' compact' : ''}`}>
      <div className="md-wallet"><span>내 퇴마 엽전</span><b>🪙 {coins.toLocaleString()}</b><a className="btn btn-ghost" href="#/madang">놀이 마당에서 벌기</a></div>
      {msg && <p className={`md-toast${msg.bad ? ' bad' : ''}`} role="status">{msg.text}</p>}
      <ul className="ts-grid ts-potions" aria-label="신비의 물약 (보스 결투 전용)">
        {POTION_KEYS.map((k) => {
          const t = POTIONS[k]; const n = tools[k] || 0;
          return (
            <li key={k} className={`ts-item potion ${k}`}>
              <span className="ts-pic"><img src={TOOL_IMG[k]} alt="" loading="lazy" />{n > 0 && <i>×{n}</i>}</span>
              <div><b>{t.name}</b><small>{t.desc} 보스 결투 전용 · 도구 3개 칸과 따로 몇 번이든 마셔요.</small></div>
              <button type="button" className="btn btn-hot" disabled={coins < t.cost} onClick={() => buy(k)}>🪙 {t.cost}</button>
            </li>
          );
        })}
      </ul>
      <ul className="ts-grid">
        {[...TOOL_KEYS].sort((a, b) => (TOOLS[b].best ? 1 : 0) - (TOOLS[a].best ? 1 : 0)).map((k) => {
          const t = TOOLS[k]; const n = tools[k] || 0;
          return (
            <li key={k} className={`ts-item${t.best ? ' best' : ''}`}>
              <span className="ts-pic"><img src={TOOL_IMG[k]} alt="" loading="lazy" />{n > 0 && <i>×{n}</i>}</span>
              <div><b>{t.name}</b><small>{t.desc}</small></div>
              <button type="button" className="btn btn-hot" disabled={coins < t.cost} onClick={() => buy(k)}>🪙 {t.cost}</button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function Shop() {
  return (
    <main className="shop-page sec">
      <div className="sec-head"><h2>퇴마<br />상점</h2><p>우리 민속에서 귀신을 쫓는다고 믿어 온 물건들이에요. 원귀를 만나 AR 포획을 시작할 때 <b>{MAX_TOOLS_PER_HUNT}개까지</b> 골라 쓰면 결계가 미리 쳐지거나, 귀신이 덜 흔들리고, 부적이 잘 맞아요. 쓴 도구는 하나씩 없어져요. <b>신비의 물약</b>은 보스 결투에서 줄어든 기력을 다시 채워 줘요.</p></div>
      <ToolShop />
    </main>
  );
}
