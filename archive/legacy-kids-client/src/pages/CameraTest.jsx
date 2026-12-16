import { useState } from 'react';
import ArCatch from '../components/ArCatch.jsx';
import { Stars } from '../components/Card.jsx';
import CardDetail from '../components/CardDetail.jsx';
import CardReveal from '../components/CardReveal.jsx';
import Modal from '../components/Modal.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import { go } from '../useHashRoute.js';
import { celebrate, vibrateFanfare } from '../utils/celebrate.js';
import { ghostFace } from '../utils/ghostFace.js';
import { sfx } from '../utils/sound.js';
import SAMPLES from './cameraTestSamples.json';

const RULES = {
  common: { hits: 1, seconds: 25, speed: 1 },
  rare: { hits: 2, seconds: 25, speed: 1.35 },
  legend: { hits: 3, seconds: 30, speed: 1.7 }
};
const STATIONS = { common: '시청', rare: '창동', legend: '종로3가' };

/**
 * 부적 카메라 시험장 (#/camera-test)
 * 로그인·서버 없이 휴대폰 카메라, 방향 센서, 팡파르, 축하 장면을 바로 확인하는 곳이에요.
 * 여기서 잡은 귀신은 도감에 들어가지 않아요.
 */
export default function CameraTest() {
  const { meta, player } = usePlayer();
  const [ar, setAr] = useState(null);
  const [reveal, setReveal] = useState(null);
  const [check, setCheck] = useState(null);
  const [detail, setDetail] = useState(null);

  const order = ['common', 'rare', 'legend'];
  const samples = order.map((r) => SAMPLES.find((s) => s.rarity === r));

  const open = (c) => {
    sfx.unlock();
    setAr({
      id: `test-${c.code}`,
      station: STATIONS[c.rarity],
      ghost: { emoji: c.emoji, category: c.category, rarity: c.rarity },
      card: c,
      ...RULES[c.rarity]
    });
  };

  const runChecks = async () => {
    sfx.unlock();
    const secure = window.isSecureContext;
    const hasCam = Boolean(navigator.mediaDevices?.getUserMedia);
    const hasMotion = typeof DeviceOrientationEvent !== 'undefined';
    const vibrate = 'vibrate' in navigator;
    setCheck({ secure, hasCam, hasMotion, vibrate });
  };

  return (
    <div className="camtest">
      <section className="camtest-head">
        <h1>부적 카메라 시험장</h1>
        <p>
          휴대폰 카메라로 귀신을 잡는 장면, 잡았을 때 울리는 팡파르와 축하 장면을 미리 확인하는 곳이에요. 여기서 잡은 귀신은
          도감에 들어가지 않아요.
        </p>
      </section>

      <h2 className="section-title">1. 견본 귀신 잡아 보기</h2>
      <ul className="camtest-list">
        {samples.map((c) => {
          const cat = meta?.categories?.[c.category] || {};
          return (
            <li key={c.code}>
              <button type="button" className={`camtest-ghost rarity-${c.rarity}`} onClick={() => open(c)}>
                <span className="camtest-face" aria-hidden="true">
                  {ghostFace(c)}
                </span>
                <span className="camtest-info">
                  <b>{c.name}</b>
                  <span>
                    <Stars rarity={c.rarity} /> {cat.label}, {RULES[c.rarity].hits}번 맞히기
                  </span>
                </span>
                <span className="camtest-go">잡으러 가기</span>
              </button>
            </li>
          );
        })}
      </ul>

      <h2 className="section-title">2. 축하 장면만 보기</h2>
      <div className="camtest-row">
        {order.map((r) => (
          <button
            key={r}
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              sfx.unlock();
              sfx.fanfare(r);
              vibrateFanfare();
              celebrate({ rarity: r, title: '퇴치 성공!', subtitle: `${{ common: '보통', rare: '희귀', legend: '전설' }[r]} 귀신 축하 장면` });
            }}
          >
            {{ common: '★ 보통', rare: '★★ 희귀', legend: '★★★ 전설' }[r]}
          </button>
        ))}
      </div>
      <p className="camtest-note">소리가 안 나면 휴대폰 옆의 무음 스위치와 음량을 확인하고, 위쪽 🔊 버튼이 켜져 있는지 봐 주세요.</p>

      <h2 className="section-title">3. 내 휴대폰 점검</h2>
      <button type="button" className="btn btn-ghost" onClick={runChecks}>
        점검하기
      </button>
      {check && (
        <ul className="camtest-checks">
          <li className={check.secure ? 'ok' : 'no'}>
            {check.secure ? '✓ 안전한 주소(https)예요' : '✕ https 주소가 아니라서 카메라가 켜지지 않아요. README의 "휴대폰으로 해 보기"를 따라 주세요'}
          </li>
          <li className={check.hasCam ? 'ok' : 'no'}>{check.hasCam ? '✓ 카메라를 쓸 수 있는 브라우저예요' : '✕ 이 브라우저는 카메라를 지원하지 않아요'}</li>
          <li className={check.hasMotion ? 'ok' : 'no'}>
            {check.hasMotion ? '✓ 휴대폰 방향 센서가 있어요' : '△ 방향 센서가 없어요. 화면을 끌어서 둘러보면 돼요'}
          </li>
          <li className={check.vibrate ? 'ok' : 'no'}>{check.vibrate ? '✓ 진동을 쓸 수 있어요' : '△ 진동은 안 돼요 (아이폰은 원래 안 돼요)'}</li>
        </ul>
      )}

      <div className="btn-row">
        <button type="button" className="btn btn-primary" onClick={() => go(player ? '/subway' : '/')}>
          {player ? '진짜 출동하러 가기' : '들어가서 시작하기'}
        </button>
      </div>

      {ar && (
        <ArCatch
          encounter={ar}
          onFinish={async (hits) =>
            hits >= ar.hits
              ? { caught: true, message: '퇴치 성공! (시험장이라 도감에는 들어가지 않아요)' }
              : { caught: false, message: '귀신이 도망갔어요! 다시 해 볼까요?' }
          }
          onClose={(result) => {
            const card = ar.card;
            setAr(null);
            if (result?.caught) setReveal({ card: { ...card, owned: true, count: 1 }, isNew: true });
          }}
        />
      )}
      {reveal && (
        <CardReveal
          reward={reveal}
          onClose={() => setReveal(null)}
          onAgain={() => setReveal(null)}
          againLabel="다시 해 보기"
          onDetail={() => {
            setDetail(reveal.card);
            setReveal(null);
          }}
        />
      )}
      {detail && (
        <Modal onClose={() => setDetail(null)} label={`${detail.name} 이야기`}>
          <CardDetail card={detail} />
        </Modal>
      )}
    </div>
  );
}
