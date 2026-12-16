import { useEffect, useRef, useState } from 'react';
import { ghostVideo } from '../lib/route.js';

// 원귀 큰 그림: 영상이 있는 원귀는 그림을 누르면 그 자리에서 영상이 재생돼요.
// autoPlay 이면 창이 열리자마자 재생 (사진을 눌러 연 창이라 소리도 함께 나올 수 있어요).
export default function GhostHero({ g, src, alt, className = '', autoPlay = false, children }) {
  const video = ghostVideo(g.code);
  const [playing, setPlaying] = useState(Boolean(video && autoPlay));
  const [muted, setMuted] = useState(false);
  const [ended, setEnded] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!playing || !ref.current) return;
    const v = ref.current;
    setEnded(false);
    v.muted = false;
    v.play().catch(() => {
      // 브라우저가 소리 있는 자동 재생을 막으면 소리 없이 재생하고 "소리 켜기" 버튼을 보여 줘요
      v.muted = true; setMuted(true);
      v.play().catch(() => setPlaying(false));
    });
  }, [playing]);

  if (!video || !playing) {
    return (
      <div className={`ghost-hero ${className}`}>
        {video ? (
          <button type="button" className="hero-play" onClick={() => setPlaying(true)} aria-label={`${g.name} 영상 보기`}>
            <img src={src} alt={alt} />
            <span className="hero-play-badge" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
              영상 보기
            </span>
          </button>
        ) : <img src={src} alt={alt} />}
        {children}
      </div>
    );
  }

  return (
    <div className={`ghost-hero playing ${className}`}>
      <video
        ref={ref}
        src={video}
        poster={src}
        controls
        playsInline
        preload="auto"
        aria-label={`${g.name} 영상`}
        onEnded={() => setEnded(true)}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
      />
      <div className="hero-video-bar">
        {muted && <button type="button" onClick={() => { const v = ref.current; if (v) { v.muted = false; v.play().catch(() => {}); } }}>소리 켜기</button>}
        {ended && <button type="button" onClick={() => { const v = ref.current; if (v) { v.currentTime = 0; v.play().catch(() => {}); setEnded(false); } }}>다시 보기</button>}
        <button type="button" onClick={() => { ref.current?.pause(); setPlaying(false); }}>사진으로</button>
      </div>
    </div>
  );
}
