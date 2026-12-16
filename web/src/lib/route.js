import { useEffect, useState } from 'react';
import VIDEOS from '../data/ghostVideos.json';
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
// 원귀 영상 (사진을 누르면 재생). 영상이 없는 원귀는 null
const HAS_VIDEO = new Set(VIDEOS.codes);
export const ghostVideo = (code) => (HAS_VIDEO.has(code) ? `ghosts/video/${code}.mp4` : null);
