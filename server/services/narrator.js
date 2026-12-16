// AI 무당 요청 글 만들기 (순수 함수)
// 보안: 원귀 설명은 웹이 보낸 글을 쓰지 않고, 서버가 가진 도감(creatures)에서 코드로 찾아 써요.
// 그래서 누군가 API 를 직접 불러도 도감에 없는 내용을 Claude 에게 쓰게 할 수 없어요.
const clip = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
export const NARRATION_EVENTS = { appear: '원귀가 막 나타난 순간', caught: '부적 결계로 원귀를 막 잡은 순간', escape: '원귀를 놓친 순간' };
const CODE_RE = /^g\d{3}$/;

/** 장소 이름: 한글·영문·숫자·공백·가운뎃점·괄호만 남기고 20자까지 (역 이름이나 게임 칸 이름만 들어와요) */
export function cleanPlace(place) {
  const p = String(place || '').normalize('NFC').replace(/[^\p{Script=Hangul}A-Za-z0-9 ·()]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  return p || '이곳';
}

/**
 * 웹이 보낸 { code, place, event } 를 검사해요. 올바르지 않으면 null.
 * @param {object} body 요청 본문
 * @param {(code: string) => object | undefined} findCreature 서버 도감에서 코드로 찾는 함수
 */
export function readNarrationRequest(body, findCreature) {
  const { code, place, event } = body || {};
  if (typeof code !== 'string' || !CODE_RE.test(code)) return null;
  const creature = findCreature(code);
  if (!creature) return null;
  return { creature, place: cleanPlace(place), event: Object.hasOwn(NARRATION_EVENTS, event) ? event : 'appear' };
}

/** 게임 장면에 맞춘 한두 문장 이야기를 요청하는 글 */
export function buildNarrationPrompt({ creature, place, event }) {
  const { name, what, looks, does, story } = creature || {};
  const system = '너는 한국 귀신 보드게임 "고스트 서브웨이(Ghost Subway)"의 무당 이야기꾼이야. 아래 도감 자료만 바탕으로, 성인 플레이어에게 들려줄 한국어 두 문장을 써. 으스스하지만 잔인한 묘사는 하지 말고, 도감에 없는 사실을 지어내지 마. 문장만 출력해.';
  const user = [
    `장면: ${NARRATION_EVENTS[event] || NARRATION_EVENTS.appear}`,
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
