# Ghost Subway (고스트 서브웨이)

서울 지하철 역마다 깃든 한국 원귀 175종을, AI 퇴마사와 겨루며 AR 카메라로 잡아 모으는 보드게임 웹입니다.

- **2호선 귀신 마블**: 주사위 두 개로 52칸을 돌며 AI 라이벌과 보물 점수 12점 먼저 모으기. 역에 내리면 진동과 함께 원귀가 나타나고, 부적을 던져 결계로 잡아요.
- **윷놀이 귀신판**, **이무기 사다리**: 성격이 다른 AI 퇴마사(무영·서하·두억)와 대결.
- **원귀 도감 175종**: 「한국 귀신·요괴·괴물 총람」 기준. **역 안내도**: 역 이름의 유래에 맞춘 원귀 배치.

## Cursor 에서 시작하기

1. 압축을 풀고 Cursor 에서 **File → Open Folder** 로 이 폴더(`ghost-subway`)를 엽니다.
2. Node.js 22 이상을 권해요 (최소 20.19, `node -v` 로 확인). Node 20 은 지원이 끝났어요. `nvm` 을 쓰면 `nvm use`.
3. 터미널(`` Ctrl+` ``)에서:

```bash
npm run setup          # server, web 의존성 설치 (package-lock.json 그대로 npm ci)
cp server/.env.example server/.env   # 필요하면 값 채우기 (Windows: copy)
npm run dev            # 서버 :4000 + 웹 :5174 동시 실행
```

4. 브라우저에서 http://localhost:5174 → 테스트 센터는 http://localhost:5174/#/test

웹만 볼 때는 `npm run dev:web` (서버·MongoDB 없이도 게임과 도감이 이 기기 저장으로 돌아가요).
휴대폰으로 카메라·진동을 시험할 때는 `npm run dev:phone` 후 같은 와이파이에서 `https://<PC IP>:5174` 로 접속.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 서버 + 웹 함께 실행 |
| `npm test` | 웹(게임 규칙·이어하기·배포 설정) + 서버(보안·순위표·AI 무당) 테스트 |
| `npm run build` | `web/dist` 에 배포용 빌드 (CSP·보안 헤더 파일·서비스 워커 포함) |
| `npm run preview --prefix web` | 빌드 결과를 배포와 같은 보안 헤더로 미리 보기 (http://localhost:4173) |
| `npm run audit` | 의존성 취약점 검사 |

새 패키지를 넣거나 버전을 올릴 때만 `npm install <패키지> --prefix web`(또는 server)을 쓰고, 바뀐 `package-lock.json` 도 함께 커밋해 주세요.

## 배포할 때

1. **웹 주소 넣기**: 배포 서비스의 환경 변수에 `VITE_SITE_URL=https://내주소` (끝에 `/` 없이). 카카오톡·SNS 공유 미리보기 그림이 이 주소로 만들어져요. 없으면 빌드 때 경고가 나와요.
2. **보안 헤더**: Netlify·Cloudflare Pages 는 `dist/_headers`, Vercel 은 `web/vercel.json` 을 자동으로 읽어요. 값은 `web/security-headers.mjs` 한곳에서 고쳐요 (`npm test` 가 둘이 같은지 확인).
3. **서버**: `server/.env` 에 `NODE_ENV=production`, `TRUST_PROXY=1`(프록시 뒤라면), `CLIENT_ORIGIN=https://내주소`. 웹이 `/api` 를 같은 주소로 부르니, 서버가 다른 주소라면 호스팅의 rewrite 로 `/api/*` 를 서버로 넘겨 주세요.
4. **카카오톡 미리보기 확인**: 배포 뒤 [카카오 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에 주소를 넣어 보세요. 글자를 바꿨는데 예전 내용이 나오면 거기서 "캐시 초기화"를 눌러요. 단, 같은 그림 주소는 카카오톡이 오래 기억해서, 대표 그림을 바꿀 때는 `web/index.html` 의 `og-image.jpg` 뒤에 `?v=2` 처럼 숫자를 붙여 주소를 바꿔 주세요.
5. **홈 화면 앱(PWA)**: https 주소에서 열면 안드로이드 크롬은 첫 화면의 "홈 화면에 추가" 버튼, 아이폰 사파리는 공유 → 홈 화면에 추가로 설치돼요. 화면 파일은 서비스 워커가 저장해 인터넷이 약해도 열려요 (원귀 그림은 한 번 본 것만).

자세한 보안 점검표: `SECURITY.md`.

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
ghost-subway/
├─ web/          새 프론트엔드 (React 19 + Vite)  ← 주로 작업하는 곳
│  ├─ security-headers.mjs      웹 호스팅 보안 헤더 (한곳 관리) · vercel.json
│  ├─ pwa/sw.js                 서비스 워커 틀 (빌드 때 dist/sw.js 로)
│  ├─ public/manifest.webmanifest, icons/, og-image.jpg   홈 화면 앱 · 공유 미리보기
│  ├─ public/ghosts/video/      원귀 영상 175개 (사진을 누르면 재생, docs/영상_점검표.md)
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
| `CATCH_DAILY_LIMIT` | 순위표: 기기 하나가 하루에 올릴 수 있는 포획 기록 수 (기본 300) |
| `NODE_ENV`, `TRUST_PROXY`, `RATE_LIMIT_PER_MIN` | 운영 설정 (프록시 뒤라면 `TRUST_PROXY=1` 필수) |

웹 환경 변수(`web/.env.example`): `VITE_SITE_URL` 배포한 웹 주소 (공유 미리보기용).

자세한 게임 규칙과 바뀐 기록: `web/README.md`. 보안: `SECURITY.md`.
