import { useEffect, useRef, useState } from 'react';
import { media } from '../lib/route.js';
import { FILMS } from '../data/videos.js';
import './HomeTheater.css';

// 메인 영상관: 강아지 퇴마단 영상 4편 (퇴마사와 다섯 요괴는 아래 '퇴치의 순간'에 있어요). 목록을 누르면 소리와 함께 바로 재생해요.
const src = (f) => media(`films/${f.id}.mp4`);
const poster = (f) => media(`films/${f.id}.jpg`);

export default function HomeTheater() {
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const video = useRef(null);
  const f = FILMS[cur];

  // 목록에서 고르면 그 영상을 소리와 함께 재생 (누른 뒤라 소리 재생이 허락돼요)
  const play = (i) => { setCur(i); setPlaying(true); };
  useEffect(() => {
    const v = video.current; if (!v || !playing) return;
    v.muted = false; v.currentTime = 0;
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  }, [cur, playing]);
  const next = () => setCur((i) => (i + 1) % FILMS.length);

  return (
    <section className="sec theater" id="theater" aria-label="퇴마단 영상관">
      <div className="sec-head">
        <h2>퇴마단<br /><span className="accent">영상관</span></h2>
        <p>강아지 퇴마단이 서울의 밤을 지켜요. 목록을 누르면 소리와 함께 바로 재생돼요.</p>
      </div>
      <div className="th-wrap">
        <div className="th-stage">
          {playing ? (
            <video key={f.id} ref={video} className="th-video" src={src(f)} poster={poster(f)} controls playsInline preload="auto" onEnded={next} />
          ) : (
            <button type="button" className="th-cover" onClick={() => play(cur)} aria-label={`${f.t} 재생`}>
              <img src={poster(f)} alt="" />
              <span className="th-big-play" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24"><path d="M7 4 L20 12 L7 20 Z" fill="#fff" /></svg></span>
            </button>
          )}
          <div className="th-caption"><small>{f.tag} · {f.len}</small><b>{f.t}</b><p>{f.d}</p></div>
        </div>
        <ol className="th-list">
          {FILMS.map((x, i) => (
            <li key={x.id}>
              <button type="button" className={`th-item${i === cur ? ' on' : ''}`} onClick={() => play(i)} aria-current={i === cur ? 'true' : undefined}>
                <span className="th-thumb"><img src={poster(x)} alt="" loading="lazy" /><i>{x.len}</i></span>
                <span className="th-text"><small>{x.tag}</small><b>{x.t}</b></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
