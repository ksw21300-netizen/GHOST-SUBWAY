# Ghost Treasure (고스트 트레저)

서울 지하철 역마다 깃든 한국 원귀 175종을, AI 퇴마사와 겨루며 AR 카메라로 잡아 모으는 보드게임 웹입니다.

- **2호선 귀신 마블**: 주사위 두 개로 52칸을 돌며 AI 라이벌과 보물 점수 12점 먼저 모으기. 역에 내리면 진동과 함께 원귀가 나타나고, 부적을 던져 결계로 잡아요.
- **윷놀이 귀신판**, **이무기 사다리**: 성격이 다른 AI 퇴마사(무영·서하·두억)와 대결.
- **원귀 도감 175종**: 「한국 귀신·요괴·괴물 총람」 기준. **역 안내도**: 역 이름의 유래에 맞춘 원귀 배치.

## Cursor 에서 시작하기

1. 압축을 풀고 Cursor 에서 **File → Open Folder** 로 이 폴더(`ghost-treasure`)를 엽니다.
2. Node.js 20 이상이 필요해요 (`node -v`). `nvm` 을 쓰면 `nvm use`.
3. 터미널(`` Ctrl+` ``)에서:

```bash
npm run setup          # server, web 의존성 설치
cp server/.env.example server/.env   # 필요하면 값 채우기 (Windows: copy)
npm run dev            # 서버 :4000 + 웹 :5174 동시 실행
```

4. 브라우저에서 http://localhost:5174 → 테스트 센터는 http://localhost:5174/#/test

웹만 볼 때는 `npm run dev:web` (서버·MongoDB 없이도 게임과 도감이 이 기기 저장으로 돌아가요).
휴대폰으로 카메라·진동을 시험할 때는 `npm run dev:phone` 후 같은 와이파이에서 `https://<PC IP>:5174` 로 접속.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 서버 + 웹 함께 실행 |
| `npm test` | 게임 규칙(웹 24개) + 서버(보안 포함) 테스트 |
| `npm run build` | `web/dist` 에 배포용 빌드 (CSP 포함) |
| `npm run audit` | 의존성 취약점 검사 |

Cursor 의 실행/디버그 패널에는 "서버 디버그", "웹 게임 규칙 테스트" 구성이 들어 있어요.

## Cursor AI 와 함께 고치기

`.cursor/rules/` 에 이 프로젝트의 구조·규칙·보안 체크리스트가 들어 있어, Cursor 채팅·Composer 가 자동으로 참고해요.

| 규칙 파일 | 적용 범위 |
|---|---|
| `00-project.mdc` | 항상: 폴더 구조, 문구 톤, 생성물 다루는 법 |
| `10-web.mdc` | `web/**`: React·스타일·카메라·AI 문장 |
| `20-server.mdc` | `server/**`: API 작성·입력 검사·비밀값 |
| `30-data.mdc` | 도감·그림·지하철 배치 생성 |
| `40-security.mdc` | 항상: 변경마다 보안 체크 |

`.cursorignore` 는 큰 그림·영상과 `.env` 를 AI 색인에서 빼요.

요청 예시:
- "board.js 에서 신촌역 원귀를 바꾸고 이유 문장도 새로 써 줘. 테스트도 돌려 줘."
- "2호선 마블의 AI 라이벌 목표 점수를 15점으로 올리고 engine.test.mjs 를 고쳐 줘."
- "server 에 새 엔드포인트를 만들 때 40-security 규칙대로 검토해 줘."

## 폴더

```
ghost-treasure/
├─ web/          새 프론트엔드 (React 19 + Vite)  ← 주로 작업하는 곳
│  ├─ src/game/  규칙 엔진 + 테스트 (engine·yut·ladder·board)
│  ├─ src/pages/ 화면 (Home, Play, Yut, Ladder, Dex, Stations, TestCenter …)
│  ├─ src/data/ghosts.json      도감 175종 (생성물)
│  ├─ public/ghosts/            원귀 그림 webp
│  └─ IMAGE_MAPPING.md          그림 대응표
├─ server/       Express + MongoDB API, AI 무당, 보안 미들웨어
├─ tools/        데이터 생성 (도감·그림·1~9호선 지도)
├─ assets-src/   원본 자료 (총람 PDF, 새 그림 7종). 원본 175장은 img175/ 에 직접 넣기
├─ client/       예전 어린이판 (유지만)
├─ SECURITY.md   보안 장치와 배포 전 체크리스트
└─ .cursor/rules Cursor AI 규칙
```

## 환경 변수 (server/.env)

| 이름 | 설명 |
|---|---|
| `MONGODB_URI` | MongoDB 주소 (없으면 서버가 켜지지 않아요. 웹 단독 실행은 가능) |
| `CLIENT_ORIGIN` | 웹 주소 (CORS). 여러 개면 쉼표 |
| `ANTHROPIC_API_KEY` | AI 무당(선택). 비우면 기본 문장 |
| `AI_MODEL`, `AI_PER_MIN`, `AI_DAILY_LIMIT` | AI 모델과 사용량 상한 |
| `NODE_ENV`, `TRUST_PROXY`, `RATE_LIMIT_PER_MIN` | 운영 설정 |

자세한 게임 규칙과 바뀐 기록: `web/README.md`. 보안: `SECURITY.md`.
