const clip = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const EVENTS = { appear: '원귀가 막 나타난 순간', caught: '부적 결계로 원귀를 막 잡은 순간', escape: '원귀를 놓친 순간' };

/** 게임 장면에 맞춘 한두 문장 이야기를 요청하는 글 */
export function buildNarrationPrompt({ name, place, event, what, looks, does, story }) {
  const system = '너는 한국 귀신 보드게임 "고스트 트레저(Ghost Treasure)"의 무당 이야기꾼이야. 아래 도감 자료만 바탕으로, 성인 플레이어에게 들려줄 한국어 두 문장을 써. 으스스하지만 잔인한 묘사는 하지 말고, 도감에 없는 사실을 지어내지 마. 문장만 출력해.';
  const user = [
    `장면: ${EVENTS[event] || EVENTS.appear}`,
    `장소: ${clip(place, 30)}`,
    `원귀: ${clip(name, 30)}`,
    `정체: ${clip(what, 300)}`,
    `생김새: ${clip(looks, 200)}`,
    `하는 짓: ${clip(does, 200)}`,
    `이야기: ${clip(story, 300)}`,
  ].join('\n');
  return { system, user };
}
export function cleanNarration(t) {
  return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 240);
}
