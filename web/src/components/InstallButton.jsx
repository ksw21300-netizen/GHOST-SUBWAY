import { useState } from 'react';
import Modal from './Modal.jsx';
import { promptInstall, useInstall } from '../lib/install.js';

// "홈 화면에 추가" 버튼: 설치할 수 있는 기기에서만 보여요 (이미 앱으로 열었으면 숨겨요)
export default function InstallButton({ className = 'btn btn-ghost' }) {
  const { show, ios } = useInstall();
  const [guide, setGuide] = useState(false);
  if (!show && !guide) return null;
  const onClick = async () => { if (!(await promptInstall())) setGuide(true); };
  return (
    <>
      {show && <button type="button" className={className} onClick={onClick}>홈 화면에 추가</button>}
      {guide && (
        <Modal label="홈 화면에 추가하는 방법" onClose={() => setGuide(false)}>
          <h2 style={{ marginTop: 0 }}>홈 화면에 추가하기</h2>
          {ios ? (
            <ol style={{ lineHeight: 1.9, paddingLeft: '1.2em' }}>
              <li>사파리 아래쪽(아이패드는 위쪽)의 <b>공유</b> 버튼(네모에서 화살표가 올라오는 모양)을 눌러요.</li>
              <li>목록을 내려 <b>홈 화면에 추가</b>를 눌러요.</li>
              <li>오른쪽 위 <b>추가</b>를 누르면 홈 화면에 고스트 서브웨이 아이콘이 생겨요.</li>
            </ol>
          ) : (
            <p style={{ lineHeight: 1.8 }}>브라우저 메뉴(⋮)에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 눌러 주세요.</p>
          )}
          <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>홈 화면 아이콘으로 열면 주소창 없이 전체 화면으로 열리고, 한 번 연 화면은 인터넷이 약해도 열려요.</p>
          <div className="modal-actions"><button type="button" className="btn btn-hot" onClick={() => setGuide(false)}>확인</button></div>
        </Modal>
      )}
    </>
  );
}
