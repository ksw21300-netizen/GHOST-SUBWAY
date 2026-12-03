# 보안 안내 (Ghost Treasure)

## 이번에 넣은 보호 장치

| 영역 | 내용 | 위치 |
|---|---|---|
| 보안 헤더 | nosniff, 화면 끼워 넣기 금지(X-Frame-Options DENY), Referrer 숨김, API 응답 캐시 금지, 운영 모드에서 HSTS, `x-powered-by` 제거 | `server/src/middleware/security.js`, `server/src/app.js` |
| 속도 제한 | API 전체 IP당 1분 120번, 로그인 IP당 10분 20번 + 별명별 5번 실패 시 5분 잠금, 포획 기록 IP당 1분 30번 | 같은 곳, `routes/players.js`, `routes/marble.js` |
| AI 비용 보호 | AI 무당 IP당 1분 20번, 서버 전체 하루 `AI_DAILY_LIMIT`(기본 2000)번, 8초 타임아웃, 입력 길이 자르기 | `routes/ai.js`, `services/narrator.js` |
| 입력 검사 | body·query 의 `$`·`.`·`__proto__` 키 제거(MongoDB 연산자 주입·프로토타입 오염 방지), JSON 20KB 제한, 별명·토큰 형식 검사, 포획 코드는 문자열이고 도감에 있어야 함 | `middleware/security.js`, `services/auth.js` |
| CORS | `CLIENT_ORIGIN` 에 적은 주소만, GET·POST 와 필요한 헤더만 | `app.js` |
| 비밀번호 | 4자리 PIN 을 scrypt + 소금으로 저장, 비교는 timingSafeEqual | `services/auth.js` |
| 웹 XSS | `dangerouslySetInnerHTML` 제거(AR 안내문), 축하 화면은 escapeHtml, 배포 빌드에 CSP 메타 태그 | `web/src/components/ArHunt.jsx`, `web/vite.config.js` |
| 비밀값 | API 키는 서버 `.env` 에만. `.gitignore` 가 `.env*` 을 막고, `.cursorignore` 가 AI 색인에서도 뺌 | 루트 |

확인: `npm test` (서버 `test/security.test.js` 포함).

## 배포 전에 꼭 할 일

1. `npm run audit` 로 의존성 취약점 확인 (이 작업 환경은 인터넷이 막혀 있어 돌리지 못했어요).
2. 서버 `.env`: `NODE_ENV=production`, 프록시 뒤라면 `TRUST_PROXY=1`, `CLIENT_ORIGIN` 은 실제 도메인만.
3. MongoDB 는 비밀번호가 있는 계정 + IP 허용 목록(Atlas)으로. 기본 주소(`127.0.0.1`) 그대로 외부에 열지 않기.
4. HTTPS 로만 서비스 (카메라·센서도 https 에서만 동작).
5. `ANTHROPIC_API_KEY` 는 Anthropic 콘솔에서 사용 한도(월 예산)를 따로 걸어 두기.
6. 정적 웹을 Nginx·CDN 으로 낼 때는 CSP·HSTS 를 응답 헤더로도 넣기 (메타 태그보다 강함).

## 알려진 한계

- 속도 제한·실패 잠금은 서버 메모리에 있어, 서버를 여러 대 돌리면 Redis 같은 공용 저장소로 바꿔야 해요.
- 4자리 PIN 은 가볍게 쓰는 용도예요. 결제·개인정보를 붙인다면 이메일/소셜 로그인과 더 긴 비밀번호로 바꾸세요.
- 포획 기록은 클라이언트가 보내는 값이라 조작할 수 있어요. 순위에 상품을 걸려면 서버에서 판을 판정하도록 바꿔야 해요.
- 예전 어린이판 `client/` 는 새 보안 규칙을 따로 점검하지 않았어요. 배포하지 않는다면 지워도 돼요.

## 취약점 알리기

문제를 발견하면 공개 이슈 대신 관리자에게 직접 알려 주세요.
