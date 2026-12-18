# Ghost Subway (고스트 서브웨이) · 화면 (client/)

> 12월 18일 (34): 휴대폰에서 글자 크기를 크게 설정하면 메뉴 버튼(☰)이 화면 오른쪽 밖으로 밀려 메뉴를 열 수 없던 문제를 고쳤어요. 휴대폰에서는 로고 글자와 '게임 시작'이 화면 너비에 맞춰 줄고 메뉴 버튼은 줄지 않아요. 아주 좁은 화면(340px 이하)에서는 '게임 시작'이 메뉴 안으로 들어가고, 메뉴가 길면 메뉴 안을 밀어서 볼 수 있어요. 홈 화면 첫 글자가 넘쳐 화면이 옆으로 넓어지던 것도 막았어요(`styles.css`, `Top.jsx`).
>
> 12월 17일 (33): 영화 시험 장면으로 장면 9 「금단의 비밀」(컷 24~27, 15초×4 = 1분)을 영상으로 만들었어요. 뽀뽀·타니는 실제 강아지 사진을 본떠 그렸고, 한글 자막을 화면에 넣었어요. 파일은 `public/movie/scene09.mp4`(표지 `scene09.jpg`), 영화 페이지 장면 9 카드 아래에서 재생돼요. 영상이 있는 장면은 `src/data/movie.js`의 `SCENE_VIDEOS`에 적어요. 장면 9 그림(`s09.webp`)도 실제 강아지 모습으로 바꿨어요. 컷 26은 타니가 황금똥을 핥지 않고 한입에 통째로 삼키도록 다시 만들었고, 이 규칙을 `RULES`의 황금똥 설명에도 적었어요.
>
> 12월 17일 (32): 영화의 저승사자 얼굴을 사용자가 준 얼굴 그림으로 바꿨어요(인물 그림 `cast_reaper.webp`, 장면 19 `s19.webp`). 영상으로 만들 때도 같은 얼굴 그림을 참고 그림으로 넣어요.
>
> 12월 17일 (31): 영화 스토리보드 확정본. 퇴마사 이름 「강우기」, 황금똥을 그대로 보여 주는 그림(장면 9·31·38)과 규칙, **정확히 30분 · 15초 컷 120개**(장면마다 컷 2~4개, `data/movie.js` 의 `CUT_SEC`, 장면 길이는 컷 수로 계산). 화면에 컷 번호(1~120)와 시각, 확정한 것·더하면 좋은 것(제안)을 넣었어요.
>
> 12월 17일 (30): 위 메뉴에 **영화**(`#/story`, `pages/Story.jsx`·`Story.css`). 장편 기획 「뽀뽀와 타니: 막차의 수호견」의 줄거리·등장인물·세계관 규칙·웃음 장치·3막 8시퀀스 구조와 **스토리보드 40장면**(약 39분 30초, 15초 컷 158개). 자료는 `data/movie.js`, 장면 그림은 `public/movie/s01~s40.webp`·인물 그림 `cast_*.webp`(힉스필드, 기존 영상의 뽀뽀·타니·퇴마사 모습을 참고 그림으로 넣어 맞춤). 영상은 스토리보드 확인 뒤에 만들어요. 시험 `test/movie.test.mjs`. 파일 개수가 제한된 미리보기는 `VITE_MOVIE_SHEETS=1` 로 빌드해 모음 그림 5장(`tools/movie/make_sheets.py`)을 써요.
>
> 12월 17일 (29): 메인 페이지의 흘러내리는 피 효과를 모두 지웠어요(붉은 글씨·큰 글씨는 그대로, `BloodText` 의 `drips={false}`). 위 메뉴의 '테스트'는 관리자에게만 보이고, `#/test` 화면도 관리자 전용(`App.jsx` 의 `ADMIN`). 왼쪽 위 로고는 실사 부적 그림(`assets/boards/talisman.webp`) + 큰 대문자 'GHOST SUBWAY', 아래 한글은 지웠어요.
>
> 12월 17일 (28): **이무기 사다리에 놀이 칸 7곳·행운 슬롯 칸 4곳**(`game/ladder.js` 의 `FOLK_SQ`·`SLOT_SQ`·`LADDER_SLOT_PRIZES`·`shift`·`resolveMini`·`spinSlot`, `engine.rollReels`). 놀이는 이기면 3칸 앞·지면 2칸 뒤, 슬롯은 복주머니·승차권 앞으로, 도깨비 승천 구슬, 부적 한 번 더, 저승사자 뒤로. AI도 확률로 겨뤄요. 슬롯머신은 `SlotMachine` 의 `table`·`closeLabel` 로 사다리용 상품표를 보여 줘요. 오늘의 운세 화면 위쪽 설명 글과 '모았어요' 칸은 지웠어요.
>
> 12월 17일 (27): 메인 페이지 글씨를 핏빛으로(`pages/HomeBlood.css`, `<main className="home-blood">`): 모든 글씨 붉은색, 제목은 피 그러데이션, 글씨는 전보다 크게. 예고편 아래 '175종 원귀 · 보드게임 3종' 글씨는 지웠어요.
>
> 12월 17일 (26): **신비의 물약** 2가지(`game/tools.js` 의 `POTIONS`: 작은 병 🪙300 기력 +25, 큰 병 🪙800 기력 +50). 상점 맨 위에 진열(`pages/Shop.jsx`), 보스 결투의 도구 줄 맨 앞에서 눌러 마셔요(`components/ToolKit.jsx` 의 `potions`, `components/BossDuel.jsx` 의 `drinkPotion`, `game/duel.js` 의 `drink`). 도구 3개 칸과 따로이고, 기력이 가득하면 눌리지 않아요. 그림 `assets/tools/potion_s.webp`·`potion_l.webp`(힉스필드).
>
> 12월 17일 (25): 퇴마 도구 칸을 가로 한 줄로(`ToolKit` 의 `row`). 보스 결투는 기력 막대 바로 아래 작게(기력 막대는 조금 위로), 일반 원귀 AR 포획은 부적 바로 위. AR 시험장의 '보스 결투 시험장'은 지웠어요(염라대왕 옆 잠긴 대마왕 카드는 그대로).
>
> 12월 17일 (24): 싸우는 중 **퇴마 도구 칸**(`components/ToolKit.jsx`·`ToolKit.css`). 상점에서 산 도구가 모두 보이고, 누르면 하나를 꺼내 써요(한 번에 3개까지). AR 포획(`components/ArHunt.jsx` 의 `takeTool`: 찾는 중·싸우는 중)과 보스 결투(`components/BossDuel.jsx` 의 `takeTool`, `game/duel.js` 의 `equip`·`fireTool`·`BUTTON_TOOLS`: 방울·소금·금줄·성수·쑥향·악마의 부적은 눌러서 바로 쓰고 다시 쓸 수 있어요) 모두. AR 시험장(`pages/ArTest.jsx`)에 염라대왕 옆으로 잠긴 대마왕 카드(흐리게, 누를 수 없음, `DemonLocked`).
>
> 12월 17일 (23): **마블 60칸**(변마다 14칸, `game/board.js` 의 `SEQ`·`gridPos`, 판 그림 1500px)에 **놀이 역 7칸**(딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기, `folkTile`, `type: 'mini'`·`folk: true`)이 따로따로 들어갔어요. 판 위 놀이는 엽전을 쓰지 않고 이기면 부적·퇴마 점수, 지면 부적 1장(`game/minigames.js` 의 `MINI_PRIZE`), AI 라이벌은 `AI_MINI_WIN` 확률로 겨뤄요. **윷놀이 큰 판 45자리**(`game/yut.js`: 바깥 32 + 대각선 12 + 방, 모서리 o8·o16·o24): 원귀 자리 18곳, 놀이 자리 8곳(`MINI_NODES`), 판 확대·끌어 보기(`pages/Yut.jsx` 의 `yut-zoom`, 확대하면 움직이는 말을 따라가요). 예전 기본판 윷 저장은 `size` 로 걸러 새 판으로 시작해요.
>
> 12월 17일 (22): 퇴마단 영상관 목록 네 번째에 '타니 대 괴물 혈투'(15초) (`components/HomeTheater.jsx` 의 `FILMS`, 영상 `public/media/films/tani_vs_monster.mp4`). `pages/Home.jsx` 의 영상 칸은 `FilmSection` 으로 묶었어요.
>
> 12월 17일 (21): 지옥문이 열리면 대마왕 등장 영상(30초, `public/hell/demon.mp4`, 건너뛰기 가능)이 나오고, 대마왕을 무찌르면 최후 영상(15초, `public/hell/ending.mp4`: 봉인 부적 → 균열 → 재 → 어둠)이 나와요 (`pages/Hell.jsx` 의 `FILMS`).
>
> 12월 17일 (20): 결투 보스 실사 연출. `public/ghosts/duel/{코드}_idle.mp4`(5초 반복 영상, 시작·끝 장면이 같아 끊김 없음)·`_atk.webp`·`_hurt.webp`·`_rage.webp`(동작 그림). `components/BossDuel.jsx` 의 `boss-stage`(영상 위에 동작 그림 겹치기), `lunge`(공격 직전 확대), `burst`(부위 조각).
>
> 12월 17일 (19): 보스 결투. `game/duel.js`(결투 엔진: 체력·기력·터치 동작 판별·도구·공격 예고와 막기/피하기·보스 11종 패턴·봉인 의식·등급), `components/BossDuel.jsx`·`BossDuel.css`(결투 화면), `components/ArHunt.jsx` 는 결투 보스면 `BossDuel` 로 넘겨요. `lib/sound.js` 의 `sfx.duel`, `lib/store.js` 의 `addCoins`. AR 시험장에 보스 결투 시험장. 시험 `test/duel.test.mjs`.
>
> 12월 17일 (18): 지옥의 문과 대마왕. `game/hell.js`(대마왕 자료·열림 조건·상), `game/tiers.js` 의 11단계, `pages/Hell.jsx`·`Hell.css`(문 열림 연출·불구덩이·30초 영상), `components/HellNotice.jsx`(10번째 보스를 잡으면 한 번 뜨는 알림), `lib/store.js` 의 `markHellNotice`·`enterHell`·`defeatDemon`, `lib/sound.js` 의 `sfx.hellgate`·`sfx.roar`. 그림 `public/ghosts/dmk.webp`, `assets/hell/gate.webp`, `assets/scenes/hell.webp`. 시험 `test/hell.test.mjs`.
>
> 12월 17일 (17): 최종보스 10종(10단계) 잡기 영상을 15초 실사 공포 영상으로 새로 만들었어요(힉스필드 Seedance 2.5, 무서운 효과음 포함). `public/ghosts/video/` 의 g002·g018·g042·g077·g087·g088·g103·g118·g130·g152. `tools/videos/make_web_videos.py` 를 다시 돌려도 이 10개는 덮어쓰지 않아요(`BOSS_KEEP`).
>
> 12월 17일 (16): 악마의 부적(`game/tools.js` 의 `devil`, 그림 `assets/tools/devil.webp`), 쓰는 순간의 오로라(`.aurora-burst`)와 음악(`lib/sound.js` 의 `sfx.aurora`), 얼어붙은 귀신(`.spirit.frozen`).
>
> 12월 17일 (15): 오락실 100엽전 판, 건 엽전에 따라 커지는 잭팟 보너스·도구, 대박·초대박 잭팟, 잭팟 보상 미리보기(`game/arcade.js`, `pages/Arcade.jsx`).
>
> 12월 17일 (14): 놀이 마당 도전 엽전(`game/folk.js` 의 `cost`·`playCost`, `lib/store.js` 의 `payFolk`·`grantStarter`·`claimAllowance`).
>
> 12월 17일 (13): 도깨비 오락실(`pages/Arcade.jsx`, `game/arcade.js`, 슬롯 기계 `repeat`·`canPlay` 옵션), 게임 고르기에 추가 게임 칸(`pages/Games.jsx`). 시험 `test/arcade.test.mjs`.
>
> 12월 17일 (12): 놀이 마당(`pages/Madang.jsx`, `components/FolkGames.jsx`, `game/folk.js`)과 퇴마 엽전, 퇴마 상점(`pages/Shop.jsx`, `game/tools.js`)과 AR 포획 도구 효과(`components/ArHunt.jsx`), 공식 노선도 모양 역 안내도(`data/metro_map.json`, `components/MetroMap.jsx`), 실사 말(`components/Puppy.jsx`)·실사 윷가락, 저장된 윷·사다리 판의 AI 이름(두억 → 설이) 고침. 시험 `test/folk.test.mjs`.
>
> 12월 16일 (11): 원귀 10단계(`game/tiers.js`, `ghosts.json` 의 `tier`)와 최종 보스 10마리(노선 종점 보스), 공개 순위판(`pages/Ranking.jsx`, `lib/ranking.js`, 서버 `routes/ranking.js`)과 도전하기, 실사 미니게임 가위바위보·홀짝·야바위(`game/minigames.js`, `components/MiniGame.jsx`)를 노선판 역 세 곳과 윷판 세 자리에 배치. 시험 `test/tiers.test.mjs`.
>
> 12월 16일 (10): 윷놀이 실사 말(`components/RealPiece.jsx`, `Yut.jsx` 의 `animate`), 게임 고르기 윷놀이 사진은 구미호, 마블 상점·임무·기록 창에 실사 배경(`.sheet-shop/-missions/-log`), 메인 운세 소개는 피가 떨어지는 '미래를 보는 창'(`components/BloodText.jsx`).
>
> 12월 16일 (9): 화면마다 실사 배경(`App.jsx` 의 `SCENES`, `src/scenes.css`). 재미 장치: 콤보(`engine.comboMult`), 보름달(`MOON`), 금부적·번개부적(`SHOP.gold/thunder`, `game.charms`), 도감 세트(`lib/sets.js`), 말풍선(`lib/banter.js`), 사다리 친구 대결(`cfg` 에 'friend')·승천 구슬(`ORB_SQ`). 윷판은 여자 귀신만(`network.FEMALE_GHOSTS`). 메인 보드판 미리 보기는 실제 `Board` 컴포넌트.
>
> 12월 16일 (8): 실사 보드판(`src/boards.css`, `src/assets/boards/` 그림 5장: 마블 가운데 나전칠기·자단목·부적·윷판 비단·이무기 밤하늘). 부적은 `Icons.jsx` 의 `Talisman`(실사 그림 + 금빛 기운). 사다리 판은 높이를 따로 정해(--lb) 아래 버튼을 덮지 않게 고쳤어요.
>
> 12월 16일 (7): 급행열차(`express` 칸), 환승 갈아타기(`engine.transfer`), 종점 보스(`tile.boss`, `RULES.boss`), 퇴마 점수(`game.points`, `RULES.points`)와 상점(`engine.buy`, `SHOP`), 오늘의 임무(`lib/missions.js`, store `missions`), 노선 정복 배지(store `badges`)를 넣었어요. Play 의 `setGame` 은 게임 기록에서 새 일을 찾아 임무를 채우고 보상을 더해요.
>
> 12월 16일 (6): **노선 고르기**(`pages/LinePick.jsx`, `#/lines`)를 넣었어요. 게임 시작 → 노선표 → 노선을 고르면 `getBoard(노선)`(`game/board.js`)이 그 노선의 역으로 판을 만들어요(지금은 60칸). 원귀가 모자란 칸은 꽝(`blank`), 4칸은 행운 슬롯(`slot`, `engine.spinSlot`, `components/SlotMachine.jsx`). 게임 상태에 `line`·`goal`·`bonus`·`slot` 이 생겼고, 예전 저장은 전 노선판으로 이어져요.
>
> 12월 16일 (5): 예고편 보기를 '설화대전' 예고편(`media/trailer.mp4`)으로 바꾸고, 퇴치의 순간에는 '퇴마사와 다섯 요괴'를 넣었어요(영상관은 3편). 운세 카드는 원귀를 잡아야만 열려요(미리 보기 없앰).
>
> 12월 16일 (4): 원귀를 잡으면 **오늘의 운세** 카드가 열려요 (원귀 175종마다 다른 카드, `lib/fortune.js`, `data/fortunes.json`, `#/fortune`). 마블은 **서울 17개 노선이 모두 지나는 순환판**으로 바꾸고(`game/board.js` 가 `data/metro.json` 에서 만들어요), 윷놀이(원귀 자리 7→12)·사다리(9→14)는 판마다 전 노선의 역에서 원귀를 뽑아요(`game/network.js`). 전설·희귀 비중을 높여 더 어려워졌어요. 모든 페이지를 하늘색·보라색 오로라 배경으로 바꾸고, 메인에 **퇴마단 영상관**(영상 4편, `components/HomeTheater.jsx`)을 넣었어요.

> 12월 16일 (3): 웹사이트 구축 스킬 기본형(회원제)으로 재구성. 폴더를 `server/`(models·controllers·routes) + `client/` 로 정리하고 예전 어린이판은 `archive/` 로 옮겼어요. 회원가입·로그인(자동 로그인)·내 기록·관리자 대시보드를 넣고, 로그인하면 도감이 계정에 저장돼요(`api/client.js`, `context/AuthContext.jsx`). 역 안내도를 서울을 지나는 17개 노선 323개 역의 전체 노선도로 다시 만들었어요(`pages/Stations.jsx`, `components/MetroMap.jsx`, `data/metro.json`). 보드게임 말을 견종이 다른 강아지 네 마리로 바꿨어요(`components/Puppy.jsx`). 홈 영상을 1080p 로 다시 만들고, 글씨의 색 번짐·깜빡임과 영상 위 색 안개를 걷어 또렷하게 했어요.

> 12월 16일 (2): 영상 없던 7종과 틀린 영상 3종(구미호·이수약우·인두조수)을 새로 만들어 175종 모두 영상이 있어요. 게임 문장의 '이(가)·을(를)' 을 받침에 맞게 고쳤어요(`lib/josa.js`).
> 12월 16일: 원귀 영상 168개. 사진을 누르면 상세 창에서 바로 영상이 재생돼요 (`components/GhostHero.jsx`, 목록 `data/ghostVideos.json`, 파일 `public/ghosts/video/`). 대응 원칙과 점검 결과는 `docs/영상_점검표.md`.
> 12월 12일 (2): 배포 준비. 카카오톡·SNS 공유 미리보기(og 태그·대표 그림), 홈 화면 앱(PWA: 앱 정보·아이콘·서비스 워커·설치 버튼), 윷놀이·사다리 이어하기(새로고침해도 그 판부터, "새 판 시작"은 두 번 눌러야), 웹 호스팅 보안 헤더(`security-headers.mjs` → `_headers`·`vercel.json`), AI 무당은 원귀 코드만 보내기, 순위표 출입증(토큰).
> 12월 12일: 서비스 이름을 **Ghost Subway(고스트 서브웨이)**로 바꿨어요. 로고, 첫 화면, 보드 가운데, 출발 칸(서브웨이 본부), 페이지 제목, AI 무당 문장을 바꿨어요. 배포 전이라 저장 공간 이름도 `ghost-subway-save-v1`(소리 설정 `ghost-subway-muted`)로 바꿨어요. 예전 이름으로 저장된 시험 기록은 이어지지 않아요.

> 12월 3일 2차 판: Ghost Treasure. 도감 175종 모두 그림 있음, 역 이름에 맞춘 원귀 배치, 모든 게임 AI 대결, 테스트 센터(`#/test`), 역 안내도(`#/stations`).

성인용으로 새로 만든 프론트엔드입니다. 예전 어린이용 화면은 `archive/legacy-kids-client/` 에 보관만 해요.

- **메인**: 귀신 그림 8장으로 만든 움직이는 영상(가로/세로 두 벌) + 네온 색 덧칠 + 떠오르는 불티·혼불 + 흐르는 글귀. 그 아래 레퍼런스 영상처럼 "오늘 밤 출몰 원귀" 줄(그림이 스크롤에 따라 천천히 움직임), 게임 방법, 돌아가는 보드판, 도감 띠.
- **게임 시작**: 고른 노선의 60칸 보드판이 3D로 기울어져 펼쳐지고, 카메라가 내 말을 따라가요. `전체 보기`로 판 전체를 볼 수 있어요.
- **주사위 두 개** (3D로 굴러감). 더블이면 한 번 더, 더블 세 번이면 저승.
- **역에 내리면** 원귀가 깨어나며 휴대폰이 `두근-두근-쿵` 진동 + 낮은 울림 소리. AR 화면에서도 귀신이 시야에 들어오는 순간 한 번 더 진동.
- **AR 포획**: 카메라 위에 귀신이 떠 있고, 휴대폰을 돌리면(기울기 센서) 따라 움직여요. 화면 아래 부적을 귀신 쪽으로 **위로 휙 밀어 던지면** 날아가 맞고, 맞힐 때마다 결계가 한 겹씩(보통 1, 희귀 2, 전설 3) 쳐져요. 결계가 다 닫히면 귀신이 빨려 들어가며 팡파르 + 축하 화면.
- **도감**: 60종. 잡은 원귀만 그림과 이야기가 열려요.
- **시험장**: `#/ar-test` 에서 판 없이 포획만 시험해요.


## 12월 3일 (2차) 바뀐 점

- **서비스 이름**: 영어 이름 Ghost Treasure, 한글 표기 고스트 트레저. 로고, 첫 화면, 보드 가운데, 페이지 제목을 바꿨어요.
- **도감 175종**: 받은 175장을 한 장씩 확인해 그림 내용 기준으로 연결했어요. 코드는 파일 번호 그대로 `g001`~`g175`.
  - 맞는 그림이 없던 7종(금돼지, 물귀신, 삼두구미, 삿갓 쓴 외다리 귀신, 손님, 업구렁이, 측신)은 새로 받은 그림으로 채워 175종 모두 게임에 나와요. 강남역 → 손님, 잠실나루역 → 물귀신으로 배치했어요.
  - 같은 존재를 그린 여분 그림 6장은 도감의 "그림 2"로 넣었어요.
  - 내용은 첨부 PDF 「한국 귀신·요괴·괴물 총람」 기준으로 새로 쓰고, 출전을 상세 창 아래에 적었어요.
  - 자세한 표: `IMAGE_MAPPING.md`, 원본 이름 고치기: `python3 ../tools/rename_images.py <원본> <새 폴더>`.
- **역 배치**: 2호선 43개 역 중 37개 역에 역 이름의 유래·동네 이야기에 맞는 상주 원귀를 두고, 이유를 상세 창과 `#/stations`(역 안내도)에 보여 줘요. 예: 잠실(蠶室, 누에 치던 곳) → 거잠, 문래(철공소) → 불가사리, 당산(당산나무) → 동티, 아현(애오개) → 명도·태주.
  서버의 1~9호선 지도(`tools/build_subway.py`)도 같은 기준으로 다시 만들었어요.
- **AI 대결**: 모든 게임이 AI와 겨뤄요. 2호선 마블에 AI 라이벌(뽀뽀·타니·설이)을 넣었어요. 같은 판을 돌며 원귀를 잡고, 보물 점수(보통 1·희귀 2·전설 3) 12점을 먼저 모으면 이겨요. AI가 잡아 간 역은 6턴 동안 떠돌이 원귀만 나와요.
- 저장 공간 이름을 `ghost-treasure-save-v2`로 바꿔, 예전 코드(c001~)로 저장된 판과 섞이지 않게 했어요.

## 화면
| 주소 | 화면 |
|---|---|
| `#/` | 메인: 움직이는 영상 → 오늘 밤 출몰 원귀 → **퇴치의 순간(퇴마사와 다섯 요괴)** → 게임 고르기 → 퇴치 방법 → AI 소개 → 보드판 → 도감 띠 |
| `#/games` | 게임 고르기 |
| `#/lines` | 노선 고르기: 노선표에서 노선을 골라 마블 시작 |
| `#/play` | 귀신 마블 (고른 노선 판, 주사위 2개, 저승사자, 행운 슬롯, 전 노선판은 환승 지름길, AR 포획) |
| `#/yut` | 윷놀이 귀신판: 말 4개, 모서리·방 지름길, 잡기·업기, 윷·모 한 번 더, 원귀 자리 7곳(방은 전설), 컴퓨터 퇴마사 3종 |
| `#/ladder` | 이무기 사다리: 100칸, 승천 사다리 7개, 이무기 8마리, 원귀 칸 9곳(잡으면 3칸 앞으로), 컴퓨터 1~3명 |
| `#/ar-test` | AR 시험장 |
| `#/dex` | 원귀 도감 (175종) |
| `#/stations` | 2호선 역 안내도: 역마다 어떤 원귀가 왜 사는지 |
| `#/test` | 테스트 센터: 이 기기에서 카메라·진동·센서·서버가 되는지 점검, 화면 바로가기 |

## AI
- **컴퓨터 퇴마사**(`src/game/yut.js`의 `PERSONAS`): 공격형 뽀뽀(잡기 우선, 황금색 포메라니안), 신중형 타니(위험 회피·업기, 블랙탄 포메라니안), 돌격형 설이(지름길·골인, 말티즈). 윷놀이는 수를 점수로 비교해 고르고, 포획은 등급별 확률로 처리해요.
- **AI 무당**: 원귀를 만나거나 잡을 때 한마디. 서버에 `ANTHROPIC_API_KEY`가 있으면 `POST /api/ai/narrate`가 Claude(기본 `claude-haiku-5-5`)로 도감 내용만 바탕으로 두 문장을 지어요. 키나 서버가 없으면 도감 문장을 엮은 기본 문장을 쓰고 "기본 문장"이라고 표시해요.
- **판 되돌아보기**: 게임이 끝나면 잡기·포획·사다리 기록에서 승부처를 뽑아 보여 줘요.

## 보드 칸 (60칸, 시계 방향, 변마다 14칸)
| 칸 | 개수 | 효과 |
|---|---|---|
| 원귀 출몰역 | 37 | 상주 원귀 (25% 확률로 떠돌이 원귀) |
| 점괘 | 4 | 길·흉 점괘 6가지 중 하나 |
| 쉼터 | 2 | 승차권 +1 |
| 퇴치단 본부(출발) | 1 | 지날 때마다 승차권 +2 |
| 선로 함정 | 2 | 부적 1장으로 풀거나 한 턴 쉼 |
| 역주행 열차 | 1 | 세 칸 뒤로, 그 칸 효과도 받음 |
| 지옥행 | 1 | 저승 대기실로 직행 |
| 저승 대기실 | 1 | 3턴 갇힘. 더블 또는 부적 3장 또는 박수무당으로 탈출 |
| 떠돌이 퇴마사 / 만신당 | 2 | 도우미 카드 (무녀·스님·도깨비 친구·박수무당) |
| 막차 | 1 | 다음 턴 원하는 역으로 |
| 놀이 역 | 7 | 딱지치기·공기놀이·제기차기·묵찌빠·투호·비석치기·팽이치기 한 판 (이기면 부적·퇴마 점수, 지면 부적 1장) |

### 판을 쫄깃하게 만드는 세 가지
- **방향 고르기 (외선 ↻ / 내선 ↺)**: 주사위를 던지기 전에 방향을 골라요. 환승역과 모서리에서는 공짜, 다른 역에서는 승차권 1장. 역주행 칸은 지금 방향의 반대로 세 칸 밀어내요.
- **저승사자 추격**: 판 반대편에서 출발해 매 턴 `주사위 1개 + 1`칸씩 가까운 쪽으로 쫓아와요(자정~새벽 4시는 +1). 따라잡히면 부적 2장을 태워 판 반대편으로 쫓아내고, 부적이 모자라면 저승 대기실로 끌려가요. 화면 위 칩에 거리가 보이고 6칸 안으로 들어오면 빨갛게 깜빡이며 진동해요. 저승에 갇혀 있는 동안은 쉬어요.
- **환승 지름길**: 실제 노선대로 3호선(을지로3가↔교대), 4호선(동대문역사문화공원↔사당), 7호선(건대입구↔대림), 9호선(종합운동장↔당산)이 판 가운데를 가로질러요. 그 역에 서 있으면 주사위 대신 승차권 1장으로 건너갈 수 있고, 35% 확률로 터널 속 떠돌이 원귀를 만나요.

규칙 숫자는 `src/game/engine.js`의 `RULES`에서 바꿀 수 있어요.

## 실행
```bash
cd server && npm install && npm run dev        # API (5000) — 없어도 게임은 돌아가요
cd web && npm install && npm run dev            # http://localhost:5173
cd web && npm run dev:phone                     # 휴대폰용 https (같은 와이파이에서 https://<PC IP>:5173)
cd web && npm test                              # 게임 규칙 테스트
```
- 휴대폰 카메라·센서는 **https**에서만 켜져요. `dev:phone`의 인증서 경고는 "고급 → 계속"으로 넘어가면 돼요.
- 진동은 안드로이드 크롬에서 울려요. 아이폰 사파리는 진동 API가 없어 화면이 흔들리는 것으로 대신해요.
- 진행 상황은 휴대폰(localStorage)에 저장되고, 서버가 켜져 있으면 포획 기록을 `POST /api/marble/catch`로 보내요. 순위는 `GET /api/marble/leaderboard`.

## 그림·영상
- 귀신 그림: `public/ghosts/` (원본 PNG 140MB → webp 6MB). 파일 이름과 그림이 어긋난 문제는 `IMAGE_MAPPING.md` 참고.
- 메인 영상: `public/media/hero.mp4`(가로), `hero_m.mp4`(세로). 귀신 그림에 천천히 다가가며 흘러가는 화면, 색 보정·필름 입자·전환 효과를 넣어 ffmpeg로 만들었어요.
