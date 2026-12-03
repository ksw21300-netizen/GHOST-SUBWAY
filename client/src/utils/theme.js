// 낮(노란 바탕)·밤(남색 바탕) 테마. 기본은 낮입니다.
const KEY = 'gwisin-theme';
const COLORS = { day: '#fdecb2', night: '#0b1d3a' };

export function getTheme() {
  try {
    return localStorage.getItem(KEY) === 'night' ? 'night' : 'day';
  } catch {
    return 'day';
  }
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* 저장 못 해도 이번 접속 동안은 적용돼요 */
  }
}
