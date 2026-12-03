import { useEffect, useState } from 'react';
export function useRoute() {
  const get = () => (window.location.hash.replace(/^#/, '') || '/');
  const [r, setR] = useState(get);
  useEffect(() => {
    const f = () => { setR(get()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}
export const go = (p) => { window.location.hash = p; };
// 상대 경로라서 어느 주소에 올려도 그림·영상이 열려요
export const ghostImg = (code, small = false) => `ghosts/${code}${small ? '_s' : ''}.webp`;
export const media = (f) => `media/${f}`;
