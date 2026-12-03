# 서울 지하철 1~9호선(서울교통공사 운영 서울 구간) 역 목록 → subway.json
# 출처: 서울시 교통정보 '서울지하철 현황'(2025.1.31 기준 구간표), 서울시 미디어허브 노선 기사
import json, random, hashlib, re

LINES = [
 ("1", "1호선", "#0052A4", False, "서울역 시청 종각 종로3가 종로5가 동대문 동묘앞 신설동 제기동 청량리"),
 ("2", "2호선", "#00A84D", True,  "시청 을지로입구 을지로3가 을지로4가 동대문역사문화공원 신당 상왕십리 왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내 종합운동장 삼성 선릉 역삼 강남 교대 서초 방배 사당 낙성대 서울대입구 봉천 신림 신대방 구로디지털단지 대림 신도림 문래 영등포구청 당산 합정 홍대입구 신촌 이대 아현 충정로"),
 ("3", "3호선", "#EF7C1C", False, "지축 구파발 연신내 불광 녹번 홍제 무악재 독립문 경복궁 안국 종로3가 을지로3가 충무로 동대입구 약수 금호 옥수 압구정 신사 잠원 고속터미널 교대 남부터미널 양재 매봉 도곡 대치 학여울 대청 일원 수서 가락시장 경찰병원 오금"),
 ("4", "4호선", "#00A5DE", False, "불암산 상계 노원 창동 쌍문 수유 미아 미아사거리 길음 성신여대입구 한성대입구 혜화 동대문 동대문역사문화공원 충무로 명동 회현 서울역 숙대입구 삼각지 신용산 이촌 동작 이수 사당 남태령"),
 ("5", "5호선", "#996CAC", False, "방화 개화산 김포공항 송정 마곡 발산 우장산 화곡 까치산 신정 목동 오목교 양평 영등포구청 영등포시장 신길 여의도 여의나루 마포 공덕 애오개 충정로 서대문 광화문 종로3가 을지로4가 동대문역사문화공원 청구 신금호 행당 왕십리 마장 답십리 장한평 군자 아차산 광나루 천호 강동 길동 굽은다리 명일 고덕 상일동 강일 미사 하남풍산 하남시청 하남검단산"),
 ("6", "6호선", "#CD7C2F", False, "역촌 불광 독바위 연신내 구산 응암 새절 증산 디지털미디어시티 월드컵경기장 마포구청 망원 합정 상수 광흥창 대흥 공덕 효창공원앞 삼각지 녹사평 이태원 한강진 버티고개 약수 청구 신당 동묘앞 창신 보문 안암 고려대 월곡 상월곡 돌곶이 석계 태릉입구 화랑대 봉화산 신내"),
 ("7", "7호선", "#747F00", False, "장암 도봉산 수락산 마들 노원 중계 하계 공릉 태릉입구 먹골 중화 상봉 면목 사가정 용마산 중곡 군자 어린이대공원 건대입구 뚝섬유원지 청담 강남구청 학동 논현 반포 고속터미널 내방 이수 남성 숭실대입구 상도 장승배기 신대방삼거리 보라매 신풍 대림 남구로 가산디지털단지 철산 광명사거리 천왕 온수"),
 ("8", "8호선", "#E6186C", False, "암사역사공원 암사 천호 강동구청 몽촌토성 잠실 석촌 송파 가락시장 문정 장지 복정 남위례 산성 남한산성입구 단대오거리 신흥 수진 모란"),
 ("9", "9호선", "#BDB092", False, "개화 김포공항 공항시장 신방화 마곡나루 양천향교 가양 증미 등촌 염창 신목동 선유도 당산 국회의사당 여의도 샛강 노량진 노들 흑석 동작 구반포 신반포 고속터미널 사평 신논현 언주 선정릉 삼성중앙 봉은사 종합운동장 삼전 석촌고분 석촌 송파나루 한성백제 올림픽공원 둔촌오륜 중앙보훈병원"),
]
DISPLAY = {("4", "이수"): "총신대입구(이수)"}
EXPECT = {"1": 10, "2": 43, "3": 34, "4": 26, "5": 49, "6": 39, "7": 42, "8": 19, "9": 38}

creatures = [c for c in json.load(open('server/src/data/creatures.json')) if c.get('image')]   # 그림이 있는 원귀만 지도에
byname = {c['name']: c for c in creatures}
rng = random.Random(20261130)

lines = []
station_lines = {}
for lid, name, color, loop, s in LINES:
    names = s.split()
    assert len(names) == EXPECT[lid], (lid, len(names))
    assert len(set(names)) == len(names), lid
    lines.append({"id": lid, "name": name, "color": color, "loop": loop, "stations": names})
    for n in names:
        station_lines.setdefault(n, []).append(lid)

keys = list(station_lines)
terminals = set()
for l in lines:
    if not l['loop']:
        terminals |= {l['stations'][0], l['stations'][-1]}

# 역 이름에 어울리는 무리 (아이들이 '왜 여기 이 귀신이?' 하고 웃을 수 있게)
def theme(n):
    if re.search(r'대입구|대$|고려대|한양대|이대|학여울|숭실', n): return ['modern', 'ghost']
    if re.search(r'나루|유원지|강변|한강|선유도|여의|마포|망원|흑석|노들|샛강|이촌|옥수|압구정|뚝섬|광나루|염창|가양', n): return ['sea', 'dragon', 'snake']
    if re.search(r'산$|산성|고개|봉$|바위|남태령|도봉|수락|불암|구파발|무악재|녹번|홍제', n): return ['tiger', 'fox', 'dark', 'bird']
    if re.search(r'시장|종로|동대문|명동|을지로|광화문|종각', n): return ['dokkaebi', 'plague']
    if re.search(r'병원', n): return ['plague', 'underworld']
    if re.search(r'공원|릉|고분|토성|백제|경복궁|안국|서대문|독립문|응암|역사', n): return ['underworld', 'legend', 'ghost']
    if re.search(r'공항|터미널|역$|디지털', n): return ['modern', 'plague']
    return None

# 역 이름의 유래·동네 이야기에 맞춘 상주 원귀 (2호선은 web/src/game/board.js 와 같게)
FIXED = {
    # 2호선
    '시청': '백발노인', '을지로입구': '고관대면', '을지로3가': '지하국대적', '을지로4가': '대감', '동대문역사문화공원': '강철이',
    '신당': '허주', '왕십리': '노옹화구', '한양대': '콩콩콩 귀신', '뚝섬': '거루', '성수': '도깨비', '건대입구': '이무기',
    '강변': '객귀', '잠실나루': '물귀신', '잠실': '거잠', '종합운동장': '우투리', '삼성': '삼족섬', '선릉': '친족귀',
    '역삼': '청단마', '강남': '손님', '교대': '시왕', '사당': '염라대왕', '낙성대': '백포건호', '서울대입구': '학교괴담의 단골들',
    '봉천': '지귀', '신림': '장화훤요', '신대방': '육덕위', '구로디지털단지': '칠우부인', '대림': '비형랑', '신도림': '저승사자',
    '문래': '불가사리', '영등포구청': '손돌', '당산': '동티', '합정': '자유로 귀신', '홍대입구': '광대귀신', '신촌': '빨간 마스크',
    '이대': '아랑', '아현': '명도·태주',
    # 다른 노선
    '창동': '살쾡이 요괴',             # 『천예록』 서울 창동 김수익 집
    '김포공항': '홍콩할매귀신',         # 비행기 여행 괴담
    '경복궁': '중종 때 궁궐 괴수',       # 궁궐에 나타난 짐승 (『중종실록』)
    '남한산성입구': '착착귀신·훼훼귀신', # 병자호란(1637)에 죽은 이들의 원한
    '신용산': '경강적룡',               # 1618년 용산 나루의 붉은 용
    '애오개': '귀태',                   # 아이 고개
    '노량진': '탄주어',                 # 수산시장, 배를 삼키는 물고기
    '여의나루': '인어',
    '뚝섬유원지': '신지끼',
    '이태원': '이목',                   # 梨泰院: 배나무에 벼락을 대신 맞힌 이무기
    '무악재': '창귀',                   # 호랑이가 많아 무리 지어 넘던 고개
    '남태령': '육발호랑이',             # 여우고개·호랑이 고개
    '구파발': '천마',                   # 파발마의 길
    '마들': '머리 둘 달린 청양',          # 말 들판
    '화랑대': '죽엽군',                 # 육군사관학교, 죽은 왕의 군대
    '태릉입구': '김현감호의 호랑이 처녀', # 신라 화랑 이야기
    '혜화': '장자마리',                 # 대학로 탈놀이·공연
    '몽촌토성': '견상여야록',           # 백제 왕성
    '한성백제': '생초진녀',
    '석촌고분': '사비하대어',
    '올림픽공원': '노구화위남',         # 백제 도읍의 노파
    '송파나루': '경어목야유광',
    '중앙보훈병원': '영산',
    '경찰병원': '상문',
    '가락시장': '금혈어',
    '도봉산': '사풍흑호',
    '불암산': '백두산야차',
    '수락산': '산귀',
    '독바위': '자이',                   # 스스로 옮겨 간 바위
    '대흥': '대인·장인',
    '광화문': '방상시',                 # 궁궐 앞 나례
    '서대문': '신립과 여인의 원혼',
    '종로3가': '구미호',
    '제기동': '무사귀신',               # 선농단 제사터
    '동묘앞': '귀마왕',
    '명동': '족자 속의 미녀',
    '회현': '우렁각시',
    '청량리': '여귀',
    '봉은사': '나찰',
    '선정릉': '야차',
    '양재': '아귀',
    '삼각지': '업구렁이',               # 집을 지키는 재물신
    '화곡': '금돼지',
    '방화': '측신',
    '종로5가': '삿갓 쓴 외다리 귀신',    # 『학산한언』 종묘 근처에서 보았다는 기록
    '불광': '삼두구미',
    '영등포시장': '역귀',
}
for k, v in FIXED.items():
    assert k in station_lines, k
    assert v in byname, v

# 역 종류 정하기: 대부분 귀신, 일부는 부적 상자(이벤트)와 쉼터
kinds = {}
for n in keys:
    if n in FIXED or n in terminals or len(station_lines[n]) > 1:
        kinds[n] = 'ghost'
        continue
    r = int(hashlib.md5(n.encode()).hexdigest(), 16) % 100
    kinds[n] = 'event' if r < 13 else ('rest' if r < 23 else 'ghost')

ghost_keys = [n for n in keys if kinds[n] == 'ghost']
importance = lambda n: (n in FIXED, len(station_lines[n]) > 1 or n in terminals)
assign = dict((k, byname[v]['code']) for k, v in FIXED.items())
used = set(assign.values())
pool = {r: [c for c in creatures if c['rarity'] == r and c['code'] not in used] for r in ('legend', 'rare', 'common')}
for r in pool: rng.shuffle(pool[r])

def pick(n):
    pref = theme(n)
    order = ['legend', 'rare', 'common'] if importance(n)[1] else ['rare', 'common', 'legend']
    for r in order:
        cand = [c for c in pool[r] if not pref or c['category'] in pref]
        if cand:
            c = cand[0]; pool[r].remove(c); return c['code']
    for r in order:
        if pool[r]:
            return pool[r].pop()['code']
    return None

rest = [n for n in ghost_keys if n not in assign]
rest.sort(key=lambda n: (not importance(n)[1], hashlib.md5(n.encode()).hexdigest()))
for n in rest:
    code = pick(n)
    if code: assign[n] = code
# 모든 카드가 한 번씩 나간 뒤 남은 역은 보통·희귀 카드를 한 번 더
left = [n for n in rest if n not in assign]
again = [c for c in creatures if c['rarity'] != 'legend']
for n in left:
    pref = theme(n)
    cand = [c for c in again if not pref or c['category'] in pref] or again
    assign[n] = rng.choice(cand)['code']

missing = [c['name'] for c in creatures if c['code'] not in assign.values()]
stations = {n: {"name": n, "lines": station_lines[n], "kind": kinds[n], **({"ghost": assign[n]} if kinds[n] == 'ghost' else {})} for n in keys}
out = {
  "source": "서울시 '서울지하철 현황'(2025.1.31 기준) 서울교통공사 운영 구간. 4호선 당고개역은 2024.10.31 불암산역으로 이름이 바뀜.",
  "lines": [{**l, "stations": [{"key": n, "label": DISPLAY.get((l['id'], n), n)} for n in l['stations']]} for l in lines],
  "stations": stations,
}
json.dump(out, open('server/src/data/subway.json', 'w'), ensure_ascii=False, indent=1)
import collections
print('역 수(중복 제외):', len(keys), ' 노선별 합:', sum(EXPECT.values()))
print('종류:', collections.Counter(kinds.values()))
print('환승역:', sum(1 for n in keys if len(station_lines[n]) > 1))
print('지도에 없는 카드:', missing)
print('전설 카드 위치:', [(n, next(c['name'] for c in creatures if c['code']==assign[n])) for n in assign if next(c for c in creatures if c['code']==assign[n])['rarity']=='legend'])
