# Ghost Subway (고스트 서브웨이)

서울 지하철 역마다 깃든 한국 원귀 175종을, AI 퇴마사와 겨루며 AR 카메라로 잡아 모으는 보드게임 웹입니다.

- **노선별 귀신 마블**: 게임 시작을 누르면 서울 지하철 노선표(`#/lines`)가 나와요. 노선(1~9호선, 경의·중앙선, 공항철도, 신분당선 등 17개)이나 전 노선 순환판을 고르면 그 노선의 역으로 만든 60칸 판에서 주사위 두 개로 AI 라이벌과 보물 점수를 다퉈요. 역에 사는 원귀가 칸마다 자리 잡고, 원귀가 모자란 칸은 **꽝**, 판 네 변의 **행운 슬롯**에서는 슬롯머신으로 부적·승차권·도우미·보물 점수를 받아요(저승사자 그림이 둘 이상이면 저승사자가 다가와요). **놀이 역 7칸**에서는 놀이 마당의 전통 놀이로 도깨비와 겨뤄요(엽전 없이, 이기면 부적·퇴마 점수). 원귀가 적은 노선은 이기는 점수도 낮아요(5~12점).
- **마블 장치**: 급행열차 칸(다음 원귀 역까지 한 번에), 환승역 갈아타기(승차권 2장으로 다른 노선 판의 같은 역으로), 종점 보스 원귀(결계 4겹, 잡으면 보물 5점), 노선 정복 배지(노선마다 이긴 기록, 18개 모두 모으면 칭호), 오늘의 임무(날마다 세 가지).
- **실사 보드판**: 마블 판은 자단목 질감과 금테, 가운데는 나전칠기 용·팔괘 문양, 윷판은 궁중 비단, 이무기 사다리는 이무기가 승천하는 밤하늘(`client/src/assets/boards/`, `src/boards.css`). 부적은 실사 부적 그림에 금빛 기운과 반짝이가 돌아요.
- **실사 배경**: 화면마다 힉스필드로 만든 실사 배경(`client/src/assets/scenes/`, `src/scenes.css`): 홈은 오로라 아래 서울, 게임 고르기는 한옥 놀이방, 도감은 고문서 서고, 운세는 무당 신당, 역 안내도·노선 고르기는 지하철 노선 벽, 로그인·회원가입은 자정의 승강장, 내 기록·관리자·테스트는 퇴마 본부, 마블은 지하철 터널, 윷놀이는 등불 축제 궁궐, 사다리는 구름바다.
- **재미 장치**: 연속 포획 콤보(퇴마 점수 1.5배·2배), 보름달 밤(10턴마다 3턴, 전설 원귀 자주 출현), 금부적·번개부적(상점), 도감 세트 칭호(다 모으면 다음 판 부적 +3), AI 강아지 말풍선, 이무기 사다리 친구 대결(한 휴대폰 2~4인), 승천 구슬 칸. 윷놀이 귀신판은 여자 귀신만 자리 잡아요.
- **놀이 마당** (`#/madang`): 딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기(+ 가위바위보·홀짝·야바위) 미션. 도전할 때 엽전 2~5개를 내고(가위바위보·홀짝 2 · 딱지치기·묵찌빠 3 · 야바위·제기차기·투호·비석치기·팽이치기 4 · 공기놀이 5), 성공하면 **퇴마 엽전**을 받아요(놀이마다 하루 5번, 그 뒤로는 무료 연습). 처음 오면 엽전 30개, 엽전이 5개보다 적으면 하루 한 번 도깨비 용돈 10개. 실사 그림은 `client/src/assets/folk/` (힉스필드), 규칙은 `client/src/game/folk.js`.
- **도깨비 오락실** (`#/arcade`, 게임 고르기의 '추가 게임'): 엽전 10·30·50·100을 걸고 실사 슬롯머신을 돌려요. 복주머니 셋 = 잭팟: 누적 잭팟 + 건 엽전 ×30~70 보너스(많이 걸수록 배수가 커져요, 100판 ×70) + 퇴마 도구(100판이면 신칼 3·금줄 2·성수 2). 잭팟이 3,000을 넘으면 대박, 10,000을 넘으면 초대박으로 신칼을 1~2개 더. 도깨비 셋 = ×10 + 금줄. 한 판마다 건 엽전의 20%가 누적 잭팟에 쌓이고, 하루 한 번 10엽전 판은 무료. 어떤 판이든 평균 돌려받는 비율은 90~94%예요 (`client/src/game/arcade.js`). 진짜 돈은 쓰지 않아요.
- **퇴마 상점** (`#/shop`, 마블 판의 상점 창에도): 놋쇠 방울·굵은 소금·붉은 팥·은 십자가·금줄·동도지(복숭아나무 가지)·명두(무당 거울)·성수·쑥향·신칼, 그리고 최고의 부적 **악마의 부적**(1000엽전: 쓰는 순간 오로라와 음악이 흐르고 어떤 귀신이든 그 자리에 얼어붙어요) 11가지를 엽전으로 사서, AR 포획을 시작할 때 3개까지 골라 써요. 결계를 미리 치거나, 귀신 흔들림·빠르기를 줄이거나, 부적이 맞는 범위·던질 수 있는 부적이 늘어요 (`client/src/game/tools.js`, 그림 `client/src/assets/tools/`).
- **역 안내도 노선도**: 공식 노선도처럼 가로·세로·45도로 편 수도권 전철 19개 노선(서해선·김포골드라인 포함, 서울 밖 구간까지). `python3 tools/build_schematic.py` 로 `client/src/data/metro_map.json` 을 다시 만들어요. 보드게임 판은 그대로 서울 안의 역만 써요.
- **실사 말·윷가락**: 마블·윷놀이·사다리의 말과 선수 얼굴이 모두 실사 강아지 피규어, 윷가락도 실사(배·등)예요.
- **원귀 10단계**: 175종 모두 1~10단계(1~3 보통 · 4~6 희귀 · 7~9 전설 · 10 최종 보스). 단계가 오를수록 결계가 늘고, 귀신이 크고 빠르게 흔들리며, 부적이 맞는 범위가 좁아져요. 10단계 **최종 보스 10마리**(염라대왕·시왕·이무기·구미호·지하국대적·불가사리·삼두구미·강철이·삼두일족응·단피몽두)는 결계 5겹·부적 9장, 노선 종점 보스로만 나와요 (`client/src/game/tiers.js`).
- **공개 순위판** (`#/ranking`): 판이 끝나면 '순위판에 올리기'로 기록을 공개하고, 남의 기록에 **도전하기**를 누르면 그 점수를 목표로 새 판이 열려요. 배포한 사이트는 서버(`/api/ranking`), 미리보기는 함께 보는 공유 저장소, 둘 다 없으면 이 기기에 남겨요 (`client/src/lib/ranking.js`).
- **도깨비 노름판 미니게임**: 실사 가위바위보·홀짝·야바위(`client/src/assets/minigames/`, 힉스필드). 노선판마다 역 세 곳, 윷판 세 자리에 있어요. 마블에서 이기면 부적·퇴마 점수, 지면 부적 1장. 윷판에서 이기면 윷 한 번 더 (`client/src/components/MiniGame.jsx`).
- **윷놀이 실사 말**: 받침대 위 강아지 피규어(`client/src/assets/pieces/`, 힉스필드)가 칸마다 깡충 뛰어 건너가요(뛰어오를 때 그림자가 작아지고 내려앉을 때 살짝 눌리며 먼지가 일어요).
- **퇴마 점수와 상점**: 원귀를 잡으면 보통 10 · 희귀 25 · 전설 50 · 보스 100점. 임무를 채워도 받아요. 게임 안 상점에서 승차권 10점 · 부적 15점 · 행운 슬롯 30점 · 도우미 40점으로 써요. 퇴마 점수는 판마다 새로 모아요(이기는 데 쓰는 보물 점수와는 따로예요).
- **윷놀이 귀신판**(큰 판 45자리: 원귀 자리 18곳·놀이 자리 8곳, 한 판 15~20분), **이무기 사다리**(원귀 칸 14곳): 원귀 자리를 판마다 서울 전 노선의 역에서 새로 뽑아요(전설·희귀 비중을 높여 난이도 상승). 성격이 다른 AI 퇴마사(뽀뽀·타니·설이)와 대결.
- **오늘의 운세**: 원귀를 잡으면 그 원귀가 운세 카드를 남겨요. 원귀 175종마다 모두 다른 카드 175장. 좋은 날만 있는 게 아니라 분야마다 '좋음'과 '조심'이 섞여 나오고, 등급은 대길(大吉)부터 흉(凶)까지예요. 카드마다 총운·재물·인연·건강·일·공부운, 원귀의 경고, 아침·낮·밤 운세, 오늘 피할 색·방향·행동, 원귀 궁합, 행운의 색·방향·숫자·시간·물건·음식·역이 있어요. 별점과 행운 정보는 날마다 바뀌어요. `#/fortune` 에서 모아 봐요.
- **보스 결투** (최종 보스 10종 · 대마왕): 보스는 부적을 던지지 않고 손가락으로 싸워요. 보스 체력과 내 기력이 함께 줄고, 보스 체력을 0으로 만든 뒤 봉인 문양을 따라 그리면 포획이에요(S·A·B·C 등급에 따라 엽전 60·40·25·15). 톡톡 치기(부적 연타·콤보), 긋기(베기·피하기), 길게 눌렀다 떼기(기합·방울 충격파), 동그라미(소금 결계), 두 손가락 벌리기(금줄), 휴대폰 흔들기(성수·쑥향), 막기 버튼(떨어지는 순간 누르면 되받아치기), 악마의 부적(10초 얼리기). 보스마다 싸움 방식이 달라요: 대마왕 네 팔 부위 파괴, 구미호 아홉 분신 중 그림자 있는 진짜 찾기, 불가사리 베면 회복, 염라대왕 업경 반사, 이무기 물결 피하기·잠수, 삼두구미 세 머리, 지하국대적 다시 자라는 아홉 머리, 시왕 심판의 인(15번 연타), 강철이 불길 피하기·열기, 삼두일족응 내리꽂기 되받아치기, 단피몽두 어둠 속 등불 (`client/src/game/duel.js`, `client/src/components/BossDuel.jsx`). 일반 원귀(1~9단계)는 그대로 AR 부적 던지기예요. 결투 속 보스는 실사로 움직여요: 5초 반복 실사 영상(숨쉬기·꿈틀거림)에, 공격 직전에는 화면 쪽으로 덮쳐 오며 커지는 공격 준비 그림, 크게 맞으면 맞음 그림, 3단계에서는 광폭 그림으로 바뀌고, 부위가 부서지면 그 자리의 그림 조각이 튀어 떨어져요 (`client/public/ghosts/duel/`, 힉스필드 생성).
- **지옥의 문 · 대마왕** (`#/hell`): 최종 보스 10종을 모두 잡는 순간 "지옥의 문이 열렸다" 알림이 뜨고, 추가 게임에 새 방 **지옥의 문**이 생겨요. 문을 밀고 들어가면 문이 양쪽으로 열리며 대마왕 등장 영상(30초, 1080p, 효과음·음악 포함, 건너뛰기 가능)이 나오고, 불구덩이 속 네 팔의 **대마왕**(11단계)과 보스 결투를 해요. 쓰러뜨리면 대마왕이 재가 되어 어둠에 묻히는 최후 영상(15초, 1080p)이 나오고, 처음이면 엽전 1,000개·신칼 3·악마의 부적 1, 다시 잡으면 엽전 200개. 대마왕은 원귀 175종 도감과 따로라 역 배치·운세 카드에는 영향이 없어요 (`client/src/game/hell.js`, `client/src/pages/Hell.jsx`, 영상 `client/public/hell/demon.mp4`·`ending.mp4`).
- **최종보스 잡기 영상**: 10단계 최종보스 10종(염라대왕·시왕·이무기·구미호·지하국대적·불가사리·삼두구미·강철이·삼두일족응·단피몽두)은 잡으면 15초짜리 실사 공포 영상(효과음 포함)이 나와요. 나머지 원귀는 10초 영상. `tools/videos/make_web_videos.py` 는 이 10개를 덮어쓰지 않아요.
- **퇴마단 영상관**: 메인 페이지에 강아지 퇴마단 영상 4편 (목록을 누르면 소리와 함께 재생). 네 번째는 '폭풍 속 이무기 대결' 아래 **타니 대 괴물 혈투**(15초, `client/public/media/films/tani_vs_monster.mp4`). '퇴마사와 다섯 요괴'는 메인 아래 **퇴치의 순간** 칸에서, '설화대전' 예고편은 맨 위 **예고편 보기**에서 봐요.
- 운세 카드 모음(`#/fortune`)은 그 원귀를 잡아야만 카드가 열려요. 잡기 전에는 이름·그림·내용이 모두 잠겨 있어요.
- **디자인**: 모든 페이지가 하늘색·보라색 오로라 배경.
- **원귀 도감 175종**: 「한국 귀신·요괴·괴물 총람」 기준.
- **서울 지하철 역 안내도**: 1~9호선과 경의·중앙선, 공항철도, 경춘선, 수인·분당선, 신분당선, 우이신설선, 신림선, GTX-A 까지 서울을 지나는 17개 노선 323개 역의 전체 노선도. 역마다 사는 원귀를 볼 수 있어요.
- **회원제**: 회원가입·로그인(자동 로그인), 도감과 포획 기록을 계정에 저장해 다른 기기에서도 이어 하기, 관리자 대시보드. 로그인하지 않아도 게임은 그대로 할 수 있어요.
- **강아지 말**: 보드게임 말은 견종이 다른 강아지 네 마리 (나 = 포메라니안, AI 뽀뽀 = 황금색 포메라니안, 타니 = 블랙탄 포메라니안, 설이 = 말티즈).

구조는 웹사이트 구축 스킬의 **기본형(회원제)** 을 따라요: `server/`(Express 5 + MongoDB: models → controllers → routes) + `client/`(React + Vite).

## Cursor 에서 시작하기

1. 압축을 풀고 Cursor 에서 **File → Open Folder** 로 이 폴더(`ghost-subway`)를 엽니다.
2. Node.js 22 이상을 권해요 (최소 20.19, `node -v` 로 확인). Node 20 은 지원이 끝났어요. `nvm` 을 쓰면 `nvm use`.
3. 터미널(`` Ctrl+` ``)에서:

```bash
npm run setup          # server, client 의존성 설치 (package-lock.json 그대로 npm ci)
cp server/.env.example server/.env   # Windows: copy server\.env.example server\.env
#  server/.env 의 JWT_SECRET 에 무작위 문자열을 넣어요:
#  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm run dev            # 서버 :5000 + 화면 :5173 동시 실행
```

4. 브라우저에서 http://localhost:5173 → 테스트 센터는 http://localhost:5173/#/test

MongoDB 가 필요해요: 내 컴퓨터에 **MongoDB Community**(MongoDB Compass 와 함께 설치하면 편해요)를 깔거나, 처음부터 **MongoDB Atlas**(온라인 무료 DB) 주소를 `server/.env` 의 `MONGODB_ATLAS_URL` 에 넣어요.
MongoDB 없이 회원 기능만 잠깐 시험할 때는 `npm run dev:memory` (서버가 메모리에 저장해서, 끄면 회원·기록이 사라져요).

화면만 볼 때는 `npm run dev:client` (서버 없이도 게임과 도감이 이 기기 저장으로 돌아가요. 로그인만 안 돼요).

**첫 관리자 지정**: 화면에서 회원가입 → `cd server && node scripts/makeAdmin.js 내이메일` → 다시 로그인하면 메뉴에 "관리자"가 보여요.
휴대폰으로 카메라·진동을 시험할 때는 `npm run dev:phone` 후 같은 와이파이에서 `https://<PC IP>:5173` 로 접속.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 서버 + 웹 함께 실행 |
| `npm test` | 화면(게임 규칙·역 안내도 자료·강아지 말·배포 설정) + 서버(회원·권한·도감 저장·순위표·보안·AI 무당) 테스트 |
| `npm run build` | `client/dist` 에 배포용 빌드 (CSP·보안 헤더 파일·서비스 워커 포함) |
| `npm run preview --prefix client` | 빌드 결과를 배포와 같은 보안 헤더로 미리 보기 (http://localhost:4173) |
| `npm run audit` | 의존성 취약점 검사 |

새 패키지를 넣거나 버전을 올릴 때만 `npm install <패키지> --prefix client`(또는 server)을 쓰고, 바뀐 `package-lock.json` 도 함께 커밋해 주세요.

## 배포할 때

1. **웹 주소 넣기**: 배포 서비스의 환경 변수에 `VITE_SITE_URL=https://내주소` (끝에 `/` 없이). 카카오톡·SNS 공유 미리보기 그림이 이 주소로 만들어져요. 없으면 빌드 때 경고가 나와요.
2. **보안 헤더**: Netlify·Cloudflare Pages 는 `dist/_headers`, Vercel 은 `client/vercel.json` 을 자동으로 읽어요. 값은 `client/security-headers.mjs` 한곳에서 고쳐요 (`npm test` 가 둘이 같은지 확인).
3. **DB**: MongoDB Atlas 에서 무료 클러스터를 만들고 주소를 서버 환경 변수 `MONGODB_ATLAS_URL` 에 넣어요.
4. **서버 (Render 또는 Heroku)**: 루트 폴더를 `server`, 시작 명령 `npm start`. 환경 변수: `NODE_ENV=production`, `TRUST_PROXY=1`, `JWT_SECRET`(32자 이상 무작위), `MONGODB_ATLAS_URL`, `CLIENT_URL=https://화면주소`. 배포 뒤 첫 관리자는 Render 셸에서 `node scripts/makeAdmin.js 이메일`.
5. **화면 (Vercel)**: 루트 폴더를 `client`. 화면이 `/api` 를 같은 주소로 부르니, `client/vercel.json` 에 `"rewrites": [{ "source": "/api/(.*)", "destination": "https://내서버주소/api/$1" }]` 를 넣으면 가장 간단해요 (보안 정책을 고칠 필요가 없어요). 대신 `VITE_API_URL=https://내서버주소` 를 쓰면, `client/security-headers.mjs` 와 `vercel.json` 의 `connect-src` 에도 그 주소를 더해 주세요.
6. **카카오톡 미리보기 확인**: 배포 뒤 [카카오 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에 주소를 넣어 보세요. 글자를 바꿨는데 예전 내용이 나오면 거기서 "캐시 초기화"를 눌러요. 단, 같은 그림 주소는 카카오톡이 오래 기억해서, 대표 그림을 바꿀 때는 `client/index.html` 의 `og-image.jpg` 뒤에 `?v=2` 처럼 숫자를 붙여 주소를 바꿔 주세요.
7. **홈 화면 앱(PWA)**: https 주소에서 열면 안드로이드 크롬은 첫 화면의 "홈 화면에 추가" 버튼, 아이폰 사파리는 공유 → 홈 화면에 추가로 설치돼요. 화면 파일은 서비스 워커가 저장해 인터넷이 약해도 열려요 (원귀 그림은 한 번 본 것만).

자세한 보안 점검표: `SECURITY.md`.

Cursor 의 실행/디버그 패널에는 "서버 디버그", "웹 게임 규칙 테스트" 구성이 들어 있어요.

## Cursor AI 와 함께 고치기

`.cursor/rules/` 에 이 프로젝트의 구조·규칙·보안 체크리스트가 들어 있어, Cursor 채팅·Composer 가 자동으로 참고해요.

| 규칙 파일 | 적용 범위 |
|---|---|
| `00-project.mdc` | 항상: 폴더 구조, 문구 톤, 생성물 다루는 법 |
| `10-client.mdc` | `client/**`: React·스타일·카메라·AI 문장·회원 화면 |
| `20-server.mdc` | `server/**`: 5단계 루프(스키마→컨트롤러→라우트→등록→테스트)·권한·비밀값 |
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
├─ client/          화면 (React 19 + Vite)  ← 주로 작업하는 곳
│  ├─ src/api/client.js         서버 호출 (토큰 자동 첨부, 오류 문구)
│  ├─ src/context/AuthContext.jsx  로그인 상태 (자동 로그인, 도감 합치기)
│  ├─ src/pages/                화면 (Home, Play, Yut, Ladder, Dex, Stations, Login, Signup, MyPage, admin/ …)
│  ├─ src/components/           공용 부품 (MetroMap 노선도, Puppy 강아지 말, Status, GhostHero …)
│  ├─ src/game/                 규칙 엔진 + 테스트 (engine·yut·ladder·board 전 노선 순환판·노선별 판·network 전 노선 원귀 뽑기·breeds)
│  ├─ src/data/                 ghosts.json 도감 175종, metro.json 서울 전 노선, fortunes.json 운세 카드 175장·fortunePools.json (생성물)
│  ├─ public/ghosts/            원귀 그림 webp · video/ 원귀 영상 175개
│  ├─ public/media/             홈 영상·trailer.mp4 예고편 (1080p) · films/ 영상관 3편 + 퇴치의 순간 영상
│  ├─ security-headers.mjs      화면 호스팅 보안 헤더 (한곳 관리) · vercel.json
│  └─ pwa/sw.js                 서비스 워커 틀
├─ server/          API (Express 5 + MongoDB)
│  ├─ index.js / app.js         실행 / 앱 (라우트 등록)
│  ├─ models/                   User(회원) · Progress(도감) · Hunter(순위표)
│  ├─ controllers/              user · progress · marble · ai · admin
│  ├─ routes/                   users · progress · marble · ai · admin (주소와 미들웨어만)
│  ├─ middleware/               auth(로그인·관리자) · error(한국어 오류) · security(헤더·속도 제한)
│  ├─ scripts/makeAdmin.js      관리자 지정
│  └─ data/ghosts.json          화면과 같은 도감 (테스트가 같은지 확인)
├─ tools/        데이터 생성 (도감·그림·영상·build_metro.py 역 안내도·fortunes/ 운세 카드)
├─ assets-src/   원본 자료 (총람 PDF, 새 그림, osm/ 지하철 위치 자료)
├─ archive/      예전 어린이판 화면·서버 (실행하지 않음)
├─ SECURITY.md   보안 장치와 배포 전 체크리스트
└─ .cursor/rules Cursor AI 규칙
```

## 환경 변수 (server/.env)

| 이름 | 설명 |
|---|---|
| `JWT_SECRET` | **필수.** 로그인 토큰 비밀키 (32자 이상 무작위). GitHub 에 올리지 마세요 |
| `MONGODB_ATLAS_URL` / `MONGODB_URL` | DB 주소. Atlas 가 있으면 먼저 써요. 둘 다 없으면 `mongodb://127.0.0.1:27017/ghost-subway` |
| `CLIENT_URL` | 화면 주소 (CORS). 여러 개면 쉼표 |
| `JWT_EXPIRES_IN` | 로그인 유지 기간 (기본 7d) |
| `ANTHROPIC_API_KEY` | AI 무당(선택). 비우면 기본 문장 |
| `AI_MODEL`, `AI_PER_MIN`, `AI_DAILY_LIMIT` | AI 모델과 사용량 상한 |
| `CATCH_DAILY_LIMIT` | 순위표: 한 사람이 하루에 올릴 수 있는 포획 기록 수 (기본 300) |
| `NODE_ENV`, `TRUST_PROXY`, `RATE_LIMIT_PER_MIN`, `AUTH_PER_10MIN` | 운영 설정 (프록시 뒤라면 `TRUST_PROXY=1` 필수) |

화면 환경 변수(`client/.env.example`): `VITE_SITE_URL` 배포한 화면 주소 (공유 미리보기용), `VITE_API_URL` 서버를 다른 주소에 둘 때만.

`.env` 를 바꾸면 서버와 화면을 다시 켜야 반영돼요.

## 서버 API

| 주소 | 권한 | 하는 일 |
|---|---|---|
| `POST /api/users/register` | 누구나 | 회원가입 `{ email, name, password, passwordConfirm }` (항상 일반 회원) |
| `POST /api/users/login` | 누구나 | 로그인 → `{ token, user }` |
| `GET·PUT /api/users/me` | 회원 | 내 정보 / 퇴마사 이름 바꾸기 |
| `GET·PUT /api/progress` | 회원 | 내 도감 / 기기 도감과 합치기 (원귀마다 큰 값) |
| `POST /api/marble/hunters` | 손님 | 순위표 출입증(기기 토큰) 받기 |
| `POST /api/marble/catch` | 회원 또는 출입증 | 포획 기록 |
| `GET /api/marble/leaderboard` | 누구나 | 순위표 20위 |
| `GET /api/ranking?game=marble\|yut\|ladder` | 누구나 | 공개 순위판 50위 (게임마다 한 사람에 최고 기록 하나) |
| `POST /api/ranking` | 회원 또는 출입증 | 기록 올리기 `{ game, line, score, caught, finals, win, name }` (점수 상한·하루 60번·10분 10번) |
| `POST /api/ai/narrate` | 누구나 | AI 무당 한마디 (키 없으면 503) |
| `GET /api/admin/stats`, `GET /api/users` | 관리자 | 대시보드 통계, 회원 목록 |

역 위치 자료: © OpenStreetMap contributors, ODbL 1.0 (`assets-src/osm/DATA_LICENSE.md`). 이 자료에서 만든 `client/src/data/metro.json` 도 ODbL 을 따라요.

자세한 게임 규칙과 바뀐 기록: `client/README.md`. 보안: `SECURITY.md`.
