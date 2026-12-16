import { apiUrl } from '../api/client.js';
import { useEffect, useState } from 'react';
import GHOSTS from '../data/ghosts.json';
import { canVibrate, buzz } from '../lib/haptics.js';
import { sfx } from '../lib/sound.js';
import { localNarration } from '../lib/narrator.js';
import { useInstall } from '../lib/install.js';
import InstallButton from '../components/InstallButton.jsx';

// 테스트 센터: 이 기기에서 되는 것과 각 화면 바로가기
export default function TestCenter() {
  const [checks, setChecks] = useState([]);
  const [api, setApi] = useState('확인 중…');
  const inst = useInstall();
  useEffect(() => {
    const c = [
      ['보안 연결(https)', window.isSecureContext, '카메라·센서는 https나 localhost에서만 켜져요'],
      ['카메라 API', !!navigator.mediaDevices?.getUserMedia, '없으면 AR이 연습 화면으로 바뀌어요'],
      ['진동', canVibrate, '아이폰 사파리는 진동 대신 화면 흔들림'],
      ['기울기 센서', 'DeviceOrientationEvent' in window, '없으면 손가락으로 끌어 둘러봐요'],
      ['소리(Web Audio)', !!(window.AudioContext || window.webkitAudioContext), '버튼을 한 번 누른 뒤부터 소리가 나요'],
    ];
    setChecks(c);
    fetch(apiUrl('/api/health')).then((r) => setApi(r.ok ? '연결됨: 포획 기록이 서버에 저장돼요' : '서버 응답 없음: 이 기기에만 저장돼요')).catch(() => setApi('서버 없음: 이 기기에만 저장돼요'));
  }, []);
  const links = [
    ['#/', '메인 페이지', '영상, 출몰 원귀, 퇴치 영상, 게임 고르기'],
    ['#/lines', '노선 고르기', '노선표에서 노선을 골라 그 노선 판으로 귀신 마블 시작 (원귀·꽝·행운 슬롯)'],
    ['#/play', '귀신 마블', 'AI 라이벌과 보물 점수 대결, 저승사자 추격, 행운 슬롯, AR 포획'],
    ['#/yut', '윷놀이 귀신판', 'AI 퇴마사와 윷놀이, 원귀 자리 포획전'],
    ['#/ladder', '이무기 사다리', 'AI 1~3명과 100칸 승천 경주'],
    ['#/ar-test', 'AR 시험장', '카메라·진동·부적 던지기만 바로'],
    ['#/dex', '원귀 도감', `원귀 ${GHOSTS.length}종, 잡은 것만 열려요`],
    ['#/stations', '서울 지하철 역 안내도', '17개 노선 323개 역 전체 노선도와 역마다 사는 원귀'],
    ['#/fortune', '오늘의 운세', '원귀 175종이 남기는 운세 카드 175장 모음'],
    ['#/check', '원귀 영상 점검', `${GHOSTS.length}종 영상·사진 자동 검사, 누르면 재생`],
  ];
  const sample = GHOSTS.find((g) => g.catalogName === '창귀');
  return (
    <main className="dex">
      <div className="dex-head"><div style={{ display: 'grid', gap: 10 }}><h1>테스트 센터</h1><p style={{ color: 'var(--muted)', maxWidth: '44em', lineHeight: 1.7 }}>이 기기에서 어떤 기능이 켜지는지 확인하고, 화면마다 바로 들어가 볼 수 있어요.</p></div></div>
      <div className="tc-grid">
        <section className="tc-card">
          <h2>이 기기 점검</h2>
          <ul className="tc-checks">{checks.map(([k, ok, note]) => <li key={k}><b className={ok ? 'ok' : 'no'}>{ok ? '가능' : '불가'}</b><span>{k}<small>{note}</small></span></li>)}<li><b className={inst.installed || inst.show ? 'ok' : 'no'}>{inst.installed ? '설치됨' : inst.show ? '가능' : '불가'}</b><span>홈 화면 앱<small>{inst.installed ? '지금 앱으로 열려 있어요' : '배포 주소(https)에서 안드로이드 크롬·아이폰 사파리로 열면 설치할 수 있어요'}</small></span></li><li><b className="ok">서버</b><span>{api}</span></li></ul>
          <div className="modal-actions"><InstallButton /><button type="button" className="btn btn-hot" onClick={() => { sfx.unlock(); sfx.fanfare('legend'); buzz('caught'); }}>팡파르·진동 시험</button><button type="button" className="btn btn-ghost" onClick={() => { sfx.unlock(); sfx.apparition(); buzz('appear'); }}>출몰 진동 시험</button></div>
        </section>
        <section className="tc-card">
          <h2>화면 바로가기</h2>
          <ul className="tc-links">{links.map(([h, t, d]) => <li key={h}><a href={h}>{t}</a><small>{d}</small></li>)}</ul>
        </section>
        <section className="tc-card">
          <h2>AI 무당 기본 문장 예시</h2>
          {sample && <p style={{ lineHeight: 1.7 }}>{localNarration({ code: sample.code, place: '홍대입구역', event: 'appear' })}</p>}
          <small style={{ color: 'var(--muted)' }}>서버에 ANTHROPIC_API_KEY를 넣으면 이 자리에 Claude가 지은 문장이 나와요.</small>
        </section>
      </div>
    </main>
  );
}
