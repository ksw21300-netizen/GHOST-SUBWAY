// AI 무당: 서버(/api/ai/narrate)가 Claude로 이야기를 지어 주고, 서버나 키가 없으면 도감 내용으로 기본 문장을 만들어요.
import { GHOST_BY_CODE } from '../game/board.js';

const first = (t = '') => (t.split(/(?<=[.!?요다])\s/)[0] || t).trim();
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const T = {
  appear: [
    (g, p) => `${p}의 공기가 갑자기 차가워졌어요. ${first(g.looks)}`,
    (g, p) => `${p} 쪽에서 ${g.name}의 기척이 올라와요. ${first(g.does)}`,
    (g, p) => `방울이 저절로 울려요. ${p}에 ${g.name}이(가) 깨어났어요. ${first(g.what)}`,
  ],
  caught: [
    (g) => `${g.name}이(가) 부적 속으로 빨려 들어갔어요. ${first(g.story || g.what)}`,
    (g) => `결계가 닫혔어요. ${g.tip ? first(g.tip) : `${g.name}의 기운이 잠잠해졌어요.`}`,
  ],
  escape: [
    (g) => `${g.name}이(가) 어둠 속으로 숨었어요. 다음에는 결계를 더 촘촘히 쳐야 해요.`,
    (g) => `놓쳤어요. ${first(g.does)} 조심하세요.`,
  ],
};
export function localNarration({ code, place = '이곳', event = 'appear' }) {
  const g = GHOST_BY_CODE[code]; if (!g) return '';
  const list = T[event] || T.appear;
  return list[hash(code + place + event) % list.length](g, place);
}

export async function narrate({ code, place, event }) {
  const g = GHOST_BY_CODE[code];
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('/api/ai/narrate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({ code, name: g?.name, place, event, what: g?.what, looks: g?.looks, does: g?.does, story: g?.story }),
    });
    clearTimeout(tm);
    if (r.ok) { const j = await r.json(); if (j.text) return { text: j.text, by: 'ai' }; }
  } catch { /* 서버 없음 → 기본 문장 */ }
  return { text: localNarration({ code, place, event }), by: 'local' };
}
