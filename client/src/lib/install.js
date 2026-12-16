// 홈 화면 앱(PWA) 설치 도우미
// - 안드로이드 크롬·엣지: 브라우저가 주는 설치 창(beforeinstallprompt)을 붙잡아 두었다가 버튼을 누르면 띄워요.
// - 아이폰·아이패드 사파리: 설치 창이 없어서 "공유 → 홈 화면에 추가" 안내를 보여 줘요.
import { useSyncExternalStore } from 'react';

let deferred = null; // 브라우저가 준 설치 창
const subs = new Set();
const emit = () => subs.forEach((f) => f());

const isStandalone = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIos = () => typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; emit(); });
  window.addEventListener('appinstalled', () => { deferred = null; emit(); });
}

let snap = null;
function getSnapshot() {
  const next = { installed: isStandalone(), canPrompt: !!deferred, ios: isIos() };
  if (!snap || snap.installed !== next.installed || snap.canPrompt !== next.canPrompt || snap.ios !== next.ios) snap = next;
  return snap;
}

/** { installed, canPrompt, ios, show } — show 가 true 일 때만 설치 버튼을 보여 주세요 */
export function useInstall() {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getSnapshot, getSnapshot);
  return { ...s, show: !s.installed && (s.canPrompt || s.ios) };
}

/** 설치 창 띄우기. 띄웠으면 true, 아이폰처럼 창이 없으면 false (안내를 보여 주세요) */
export async function promptInstall() {
  if (!deferred) return false;
  const e = deferred; deferred = null; emit();
  e.prompt();
  try { await e.userChoice; } catch { /* 닫아도 괜찮아요 */ }
  return true;
}

/** 배포용 빌드에서만 서비스 워커(오프라인 저장)를 켜요. 개발 서버에서는 예전 파일이 남지 않게 끕니다. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* 안 돼도 게임은 그대로 돼요 */ }); });
}
