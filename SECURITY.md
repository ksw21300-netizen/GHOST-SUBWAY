# 보안 안내 (Ghost Subway)

## 넣어 둔 보호 장치

| 영역 | 내용 | 위치 |
|---|---|---|
| 보안 헤더 (API) | nosniff, 화면 끼워 넣기 금지(X-Frame-Options DENY), Referrer 숨김, API 응답 캐시 금지, 운영 모드에서 HSTS, `x-powered-by` 제거 | `server/src/middleware/security.js`, `server/src/app.js` |
| 보안 헤더 (웹 호스팅) | CSP + `frame-ancestors 'none'`(다른 사이트가 게임을 끼워 넣지 못함), HSTS, nosniff, Permissions-Policy(카메라·움직임 센서는 이 사이트만, 마이크·위치는 차단), COOP. 한 파일에서 관리하고 Netlify·Cloudflare Pages(`dist/_headers` 자동 생성)와 Vercel(`web/vercel.json`)에 같은 값을 써요 | `web/security-headers.mjs`, `web/vercel.json`, `web/vite.config.js` |
| 속도 제한 | API 전체 IP당 1분 120번, 로그인 IP당 10분 20번 + 별명별 5번 실패 시 5분 잠금 | `app.js`, `routes/players.js` |
| 순위표 보호 | 기기마다 퇴마사 토큰(출입증)을 받아야 포획 기록을 올릴 수 있어요. 서버에는 토큰의 SHA-256 지문만 저장. 등록은 IP당 10분 5번, 기록은 IP당 1분 30번 + 토큰당 1분 20번 + 토큰당 하루 `CATCH_DAILY_LIMIT`(기본 300)번. 숫자는 `$inc` 로 한 번에 올려 동시 요청에도 빠지지 않아요 | `routes/marble.js`, `services/marble.js`, `models/Hunter.js` |
| AI 비용 보호 | AI 무당은 원귀 **코드만** 받고, 설명은 서버 도감에서 찾아 써요(남이 엉뚱한 글을 Claude 에게 쓰게 할 수 없음). 장소 이름은 20자·글자 제한. IP당 1분 20번, 서버 전체 하루 `AI_DAILY_LIMIT`(기본 2000)번, 잘못된 요청은 하루 상한을 깎지 않음, 8초 타임아웃 | `routes/ai.js`, `services/narrator.js` |
| 입력 검사 | body·query 의 `$`·`.`·`__proto__` 키 제거(MongoDB 연산자 주입·프로토타입 오염 방지), JSON 20KB 제한, 깨진 JSON·너무 큰 요청은 한국어 고정 문구로 응답(내부 메시지 노출 없음), 별명·토큰 형식 검사 | `middleware/security.js`, `services/auth.js`, `app.js` |
| CORS | `CLIENT_ORIGIN` 에 적은 주소만, GET·POST 와 필요한 헤더(`Content-Type`, `x-player-token`, `x-hunter-token`)만 | `app.js` |
| 비밀번호 | 4자리 PIN 을 scrypt + 소금으로 저장, 비교는 timingSafeEqual | `services/auth.js` |
| 웹 XSS | `dangerouslySetInnerHTML` 없음(축하 화면은 escapeHtml), 배포 빌드에 CSP 메타 태그 | `web/src/lib/celebrate.js`, `web/vite.config.js` |
| 이어하기 저장 | 윷놀이·사다리 저장본은 형식 검사를 통과할 때만 불러오고, 망가졌으면 지워요 | `web/src/game/yut.js`, `ladder.js`, `web/src/lib/saves.js` |
| 서비스 워커 | 같은 사이트 파일만 저장, `/api` 와 영상은 저장하지 않음 | `web/pwa/sw.js` |
| 의존성 | mongoose 9 (MongoDB 드라이버 7) 로 올려 심각 등급 취약점 해소. `package-lock.json` 으로 버전 고정, 설치는 `npm ci` | `server/package.json`, 각 `package-lock.json` |
| 비밀값 | API 키는 서버 `.env` 에만. `.gitignore` 가 `.env*` 을 막고, `.cursorignore` 가 AI 색인에서도 뺌 | 루트 |
| 운영 점검 | `NODE_ENV=production` 인데 `TRUST_PROXY`·`CLIENT_ORIGIN` 이 비어 있으면 서버가 켜질 때 경고 | `server/src/index.js` |

확인: `npm test` (서버 보안·순위표·AI 무당 검사, 웹 배포 설정 검사 포함), `npm run audit`.

## 배포 전에 꼭 할 일

1. `npm run audit` 로 의존성 취약점 다시 확인.
2. 서버 `.env`: `NODE_ENV=production`, 프록시(Render·Fly·Railway·Nginx 등) 뒤라면 **`TRUST_PROXY=1`**, `CLIENT_ORIGIN` 은 실제 웹 주소만.
   - `TRUST_PROXY` 를 빠뜨리면 모든 사용자가 프록시 IP 하나로 보여, 속도 제한이 모두에게 한꺼번에 걸려요.
3. MongoDB 는 비밀번호가 있는 계정 + IP 허용 목록(Atlas)으로. 기본 주소(`127.0.0.1`) 그대로 외부에 열지 않기.
4. HTTPS 로만 서비스 (카메라·센서·홈 화면 앱도 https 에서만 동작).
5. `ANTHROPIC_API_KEY` 는 Anthropic 콘솔에서 사용 한도(월 예산)를 따로 걸어 두기.
6. 웹 호스팅이 Netlify·Cloudflare Pages·Vercel 이 아니라면(Nginx·S3+CDN 등) `web/security-headers.mjs` 의 값을 그 서버 응답 헤더로 직접 넣기.
7. 웹은 `/api` 를 같은 주소로 불러요. 서버를 다른 주소에 둔다면 호스팅의 rewrite(프록시) 설정으로 `/api/*` 를 서버로 넘겨 주세요. (CSP 가 다른 주소로의 요청을 막아요)

## 알려진 한계

- 속도 제한·실패 잠금·하루 상한(AI)은 서버 메모리에 있어, 서버를 여러 대 돌리면 Redis 같은 공용 저장소로 바꿔야 해요.
- 4자리 PIN 은 가볍게 쓰는 용도예요. 결제·개인정보를 붙인다면 이메일/소셜 로그인과 더 긴 비밀번호로 바꾸세요.
- 순위표 토큰은 "남의 이름으로 기록 올리기"와 대량 조작은 막지만, 본인 기기에서 요청을 직접 만들어 보내는 것까지 막지는 못해요. 순위에 상품을 걸려면 포획 판정을 서버에서 하도록 바꿔야 해요.
- 예전 어린이판 `client/` 는 새 보안 규칙을 따로 점검하지 않았어요. 배포하지 않는다면 지워도 돼요.

## 취약점 알리기

문제를 발견하면 공개 이슈 대신 관리자에게 직접 알려 주세요.
