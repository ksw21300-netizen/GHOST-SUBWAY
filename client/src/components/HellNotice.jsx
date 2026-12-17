import { useEffect } from 'react';
import { hellOpen } from '../game/hell.js';
import { markHellNotice, useStore } from '../lib/store.js';
import { go } from '../lib/route.js';
import { sfx } from '../lib/sound.js';
import GATE from '../assets/hell/gate.webp';
import '../pages/Hell.css';

// 최종 보스 열 마리를 다 잡는 순간, 어느 화면에서든 한 번 "지옥의 문이 열렸다" 알림을 띄워요.
// 게임 판(마블·윷놀이·사다리) 한가운데서는 판이 끝나 메뉴 화면으로 나왔을 때 떠요.
export default function HellNotice({ inGame = false }) {
  const show = useStore((s) => hellOpen(s.dex) && !s.hell?.notice);
  const visible = show && !inGame;
  useEffect(() => { if (visible) sfx.hellgate(); }, [visible]);
  if (!visible) return null;
  return (
    <div className="hell-notice" role="dialog" aria-modal="true" aria-labelledby="hn-h">
      <div className="hell-notice-box">
        <img src={GATE} alt="" />
        <div className="hell-panel">
          <p className="kicker bad">최종 보스 10 / 10 퇴치</p>
          <h1 id="hn-h">지옥의 문이 열렸다</h1>
          <p>열 보스가 모두 쓰러지자 땅이 갈라지며 새 방 <b>지옥의 문</b>이 생겼어요. 문 너머에서 대마왕이 기다립니다.</p>
          <div className="dm-btns">
            <button type="button" className="btn btn-hot btn-big" onClick={() => { markHellNotice(); go('/hell'); }}>지옥의 문으로 가기</button>
            <button type="button" className="btn btn-ghost" onClick={markHellNotice}>나중에 (추가 게임에 방이 생겨요)</button>
          </div>
        </div>
      </div>
    </div>
  );
}
