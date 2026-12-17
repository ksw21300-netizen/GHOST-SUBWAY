import { useEffect, useRef, useState } from 'react';
import { media } from '../lib/route.js';
import './HomeTheater.css';

// 메인 영상관: 강아지 퇴마단 영상 4편 (퇴마사와 다섯 요괴는 아래 '퇴치의 순간'에 있어요). 목록을 누르면 소리와 함께 바로 재생해요.
export const FILMS = [
  { id: 'dog_fart', t: '슈퍼 방구 똥강아지들', d: '막차 끊긴 지하철 승강장에 원귀 떼가 몰려와요. 퇴마사가 쓰러지자 포메라니안 두 마리가 나서요.', len: '0:58', tag: '지하철 편' },
  { id: 'dog_yokai', t: '슈퍼 포메 대 요괴', d: '빛 기둥을 타고 내려온 두 강아지가 궁궐을 덮친 구미호와 요괴 무리에 맞서요.', len: '0:35', tag: '궁궐 편' },
  { id: 'dog_robot', t: '폭풍 속 이무기 대결', d: '번개 치는 성벽과 빗속 옥상에서 이무기와 맞붙은 강아지들. 마지막엔 놀라운 변신이 기다려요.', len: '0:30', tag: '폭풍 편' },
  { id: 'tani_vs_monster', t: '타니 대 괴물 혈투', d: '안개 낀 돌다리 아래, 블랙탄 포메라니안 타니가 홀로 괴물들과 맞서요. 번개 눈을 번뜩이며 몸을 날리는 15초의 혈투!', len: '0:15', tag: '혈투 편' },
];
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
