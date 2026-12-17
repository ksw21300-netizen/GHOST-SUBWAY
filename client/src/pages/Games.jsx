import { Modes } from './Home.jsx';
import JEGI from '../assets/folk/jegi.webp';
import BELL from '../assets/tools/bell.webp';
import GATE from '../assets/hell/gate.webp';
import { hellOpen } from '../game/hell.js';
import { useStore } from '../lib/store.js';
import './Madang.css';
import './Hell.css';

const SLOT_CAB = `${import.meta.env.BASE_URL}slot/cab.webp`;
// 추가 게임: 엽전을 벌고(놀이 마당), 걸고(오락실), 쓰는(퇴마 상점) 곳
const EXTRAS = [
  { href: '#/madang', tag: '미션', t: '도깨비 놀이 마당', d: '딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기. 성공하면 퇴마 엽전을 받아요.', img: JEGI },
  { href: '#/arcade', tag: '추가 게임', t: '도깨비 오락실', d: '엽전을 걸고 실사 슬롯머신을 돌려요. 복주머니 셋이면 누적 잭팟과 가장 센 도구 신칼!', img: SLOT_CAB },
  { href: '#/shop', tag: '상점', t: '퇴마 상점', d: '방울·소금·금줄·십자가 같은 퇴마 도구를 사서 원귀를 쉽게 잡아요.', img: BELL },
];
// 최종 보스 열 마리를 모두 잡으면 새로 생기는 방
const HELL_ROOM = { href: '#/hell', tag: '새로 열린 방', t: '지옥의 문', d: '최종 보스 열 마리를 모두 쓰러뜨려 열린 문. 불구덩이 안에서 네 팔의 대마왕이 기다려요.', img: GATE, hell: true };
export default function Games() {
  const open = useStore((s) => hellOpen(s.dex));
  const rooms = open ? [HELL_ROOM, ...EXTRAS] : EXTRAS;
  return (
    <main style={{ paddingTop: 70 }}>
      <Modes />
      <section className="sec extras" aria-labelledby="ex-h">
        <div className="sec-head"><h2 id="ex-h">추가<br />게임</h2><p>놀이 마당에서 엽전을 벌고, 오락실에서 잭팟을 노리고, 상점에서 퇴마 도구를 사서 다시 원귀 사냥으로!</p></div>
        <div className="ex-grid">
          {rooms.map((m) => (
            <a key={m.href} className={`ex-card${m.hell ? ' hell-room' : ''}`} href={m.href}>
              <span className="ex-pic"><img src={m.img} alt="" loading="lazy" /></span>
              <span><small>{m.tag}</small><b>{m.t}</b><em>{m.d}</em></span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
