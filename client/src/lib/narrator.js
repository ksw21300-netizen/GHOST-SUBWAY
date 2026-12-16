// AI 무당: 서버(/api/ai/narrate)가 Claude로 이야기를 지어 주고, 서버나 키가 없으면 도감 내용으로 기본 문장을 만들어요.
import { GHOST_BY_CODE } from '../game/board.js';
import { jo } from './josa.js';
import { apiUrl } from '../api/client.js';

const first = (t = '') => (String(t || '').split(/(?<=[.!?요다])\s/)[0] || '').trim();
// 여러 칸 중 내용이 있는 첫 칸의 첫 문장 (도감에 빈칸이 많아서, 비어 있으면 다음 칸을 써요)
const pick = (...xs) => first(xs.find((x) => String(x || '').trim()) || '');
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const T = {
  appear: [
    (g, p) => `${p}의 공기가 갑자기 차가워졌어요. ${pick(g.looks, g.what, g.subtitle)}`,
    (g, p) => `${p} 쪽에서 ${g.name}의 기척이 올라와요. ${pick(g.does, g.what, g.story)}`,
    (g, p) => `방울이 저절로 울려요. ${p}에 ${jo(g.name, '이/가')} 깨어났어요. ${pick(g.what, g.story, g.looks)}`,
  ],
  caught: [
    (g) => `${jo(g.name, '이/가')} 부적 속으로 빨려 들어갔어요. ${pick(g.story, g.what)}`,
    (g) => `결계가 닫혔어요. ${g.tip ? first(g.tip) : `${g.name}의 기운이 잠잠해졌어요.`}`,
  ],
  escape: [
    (g) => `${jo(g.name, '이/가')} 어둠 속으로 숨었어요. 다음에는 결계를 더 촘촘히 쳐야 해요.`,
    (g) => (g.does ? `놓쳤어요. ${first(g.does)} 조심하세요.` : `놓쳤어요. ${jo(g.name, '은/는')} 다시 나타날 거예요. 조심하세요.`),
  ],
};
export function localNarration({ code, place = '이곳', event = 'appear' }) {
  const g = GHOST_BY_CODE[code]; if (!g) return '';
  const list = T[event] || T.appear;
  return tidy(list[hash(code + place + event) % list.length](g, place));
}

export async function narrate({ code, place, event }) {
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
    // 원귀 코드만 보내요. 설명은 서버가 자기 도감에서 찾아 써요 (보안: 남이 엉뚱한 글을 Claude에게 쓰게 하지 못하게)
    const r = await fetch(apiUrl('/api/ai/narrate'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({ code, place, event }),
    });
    clearTimeout(tm);
    if (r.ok) { const j = await r.json(); if (j.text) return { text: j.text, by: 'ai' }; }
  } catch { /* 서버 없음 → 기본 문장 */ }
  return { text: localNarration({ code, place, event }), by: 'local' };
}
