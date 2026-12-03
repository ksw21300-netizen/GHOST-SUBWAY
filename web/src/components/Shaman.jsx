import { useEffect, useState } from 'react';
import { narrate } from '../lib/narrator.js';
// 원귀를 만나거나 잡을 때 AI 무당의 한마디
export default function Shaman({ code, place, event = 'appear' }) {
  const [say, setSay] = useState(null);
  useEffect(() => { let on = true; setSay(null); narrate({ code, place, event }).then((r) => on && setSay(r)); return () => { on = false; }; }, [code, place, event]);
  return (
    <div className="shaman" aria-live="polite">
      <span className="shaman-tag">AI 무당{say?.by === 'local' ? ' · 기본 문장' : ''}</span>
      <p>{say ? say.text : '방울 소리에 귀를 기울이는 중…'}</p>
    </div>
  );
}
