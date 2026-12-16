// 이야기 읽어 주기: 브라우저에 들어 있는 음성 합성(한국어)을 씁니다
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

function koreanVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'ko-KR') || voices.find((v) => v.lang?.startsWith('ko'));
}

/** 글 여러 덩어리를 차례로 읽습니다. 끝나면 onEnd 를 부릅니다. */
export function speak(parts, onEnd) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const voice = koreanVoice();
  const list = parts.filter(Boolean);
  list.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text.replace(/[『』「」]/g, ''));
    u.lang = 'ko-KR';
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.pitch = 1.05;
    if (i === list.length - 1) {
      u.onend = () => onEnd?.();
      u.onerror = () => onEnd?.();
    }
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel();
}
