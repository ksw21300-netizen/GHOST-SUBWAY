import { useEffect, useState } from 'react';

// 아주 작은 주소 이동 도우미: #/game/puzzle → ['game', 'puzzle']
export function useHashRoute() {
  const read = () => (window.location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const [parts, setParts] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setParts(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return parts;
}

export function go(path) {
  window.location.hash = path.startsWith('/') ? path : `/${path}`;
}
