# 서울 전 노선 역 안내도 자료 만들기 → client/src/data/metro.json
#   python3 tools/build_metro.py
#
# 역 위치·노선 연결: assets-src/osm/subway-osm.json
#   © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright)
#   이 자료에서 뽑아 만든 metro.json 도 ODbL 을 따라요 (assets-src/osm/DATA_LICENSE.md).
# 역마다 사는 원귀: 예전 1~9호선 배치(archive/legacy-kids-server/subway.json)와 2호선 보드(client/src/game/board.js)를 그대로 잇고,
#   새로 들어온 역(광역·경전철과 1호선 서울 구간 등)은 역 이름에 어울리는 무리에서 골라요.
import hashlib, json, math, re, random, collections

ROOT = __file__.rsplit('/tools/', 1)[0]
osm = json.load(open(f'{ROOT}/assets-src/osm/subway-osm.json'))
old = json.load(open(f'{ROOT}/archive/legacy-kids-server/subway.json'))
ghosts = json.load(open(f'{ROOT}/client/src/data/ghosts.json'))
G = {g['code']: g for g in ghosts}
BYNAME = {g['catalogName']: g['code'] for g in ghosts}

# 노선: id, 이름, 짧은 표시, 공식 색
LINES = [
    ('1', '1호선', '1', '#0052A4'), ('2', '2호선', '2', '#00A84D'), ('3', '3호선', '3', '#EF7C1C'),
    ('4', '4호선', '4', '#00A5DE'), ('5', '5호선', '5', '#996CAC'), ('6', '6호선', '6', '#CD7C2F'),
    ('7', '7호선', '7', '#747F00'), ('8', '8호선', '8', '#E6186C'), ('9', '9호선', '9', '#BDB092'),
    ('gyeongui', '경의·중앙선', '경의', '#77C4A3'), ('arex', '공항철도', '공항', '#0090D2'),
    ('gyeongchun', '경춘선', '경춘', '#0C8E72'), ('suin', '수인·분당선', '수인', '#FABE00'),
    ('shinbundang', '신분당선', '신분', '#D4003B'), ('ui-sinseol', '우이신설선', '우이', '#B0CE18'),
    ('sillim', '신림선', '신림', '#6789CA'), ('gtx-a', 'GTX-A', 'GTX', '#9A6292'),
    ('seohae', '서해선', '서해', '#8FC31F'), ('gimpo', '김포골드라인', '김포', '#A17800'),
]
LINE_IDS = [l[0] for l in LINES]

# ── 자료 손질 ──
RENAME = {'서울': '서울역', '총신대입구': '이수'}          # 서울역 / 4호선 총신대입구 = 7호선 이수 (같은 환승역)
DISPLAY = {'이수': '총신대입구(이수)'}
OLD_RENAME = {'뚝섬유원지': '자양'}                         # 2025년 7호선 뚝섬유원지 → 자양(뚝섬한강공원)
FIX_POS = {'양평': (37.5257, 126.8859)}                     # 이름이 같은 경의·중앙선 양평(양평군)과 섞여 있어 5호선 양평 자리로
DROP_LINE = {('양평', 'gyeongui'), ('신촌', 'gyeongui')}     # 이름만 같은 다른 역
SPLIT = {('신촌', 'gyeongui'): ('신촌(경의선)', 37.5598, 126.9425)}  # 경의선 신촌역은 2호선 신촌역과 따로 있는 역이에요

# 서울시 밖이라 빼는 역 (서울교통공사가 운영해 예전 자료에 있던 역은 남겨요)
OUTSIDE = set('''원종 부천시청 신중동 춘의 부천종합운동장 까치울 중동 부천 소사 역곡 소새울 시흥대야 신천 광명 석수 관악
정부과천청사 과천 선바위 대공원 경마공원 야탑 태평 가천대 장자호수공원 구리 도농 동구릉 다산 사릉 갈매 퇴계원 별내 별내별가람
망월사 삼송 원흥 원당 야당 탄현 일산 풍산 백마 주엽 화정 정발산 곡산 마두 백석 대곡 강매 능곡 한국항공대 행신 고촌'''.split())

stations = {}
for s in osm['stations']:
    name = RENAME.get(s['ko'], s['ko'])
    lat, lon = FIX_POS.get(name, (s['lat'], s['lon']))
    lines = [l for l in s['lines'] if l in LINE_IDS and (name, l) not in DROP_LINE]
    if name in stations:  # 합쳐진 환승역
        st = stations[name]
        st['lines'] = sorted(set(st['lines']) | set(lines), key=LINE_IDS.index)
        continue
    stations[name] = {'name': name, 'lat': lat, 'lon': lon, 'lines': sorted(set(lines), key=LINE_IDS.index), 'en': s.get('en', '')}

for (orig, l), (nm, la, lo) in SPLIT.items():
    stations[nm] = {'name': nm, 'lat': la, 'lon': lo, 'lines': [l], 'en': ''}

old_keys = {OLD_RENAME.get(k, k) for k in old['stations']}
center = (37.5665, 126.978)
dist = lambda s: math.hypot((s['lat'] - center[0]) * 111, (s['lon'] - center[1]) * 88)
in_box = lambda s: 37.41 < s['lat'] < 37.72 and 126.76 < s['lon'] < 127.19
keep = {n for n, s in stations.items() if s['lines'] and ((in_box(s) and n not in OUTSIDE) or n in old_keys)}
missing_old = old_keys - keep
assert not missing_old, missing_old

# 연결선: 두 역이 모두 지도에 있을 때만, 급행(몇 역 건너뛰는 선)은 빼요
edges = set()
for e in osm['edges']:
    if e.get('express'):
        continue
    a, b, l = RENAME.get(e['from'], e['from']), RENAME.get(e['to'], e['to']), e['line']
    a = SPLIT.get((a, l), (a,))[0]; b = SPLIT.get((b, l), (b,))[0]
    if l not in LINE_IDS or (a, l) in DROP_LINE or (b, l) in DROP_LINE:
        continue
    if a in keep and b in keep and a != b:
        edges.add((l, *sorted((a, b))))
# 지도 자료에 섞인 '한 역 건너뛰는 선'(삼각형의 긴 변)을 지워요: 구로–개봉, 서울숲–강남구청, 삼양–솔샘 같은 것
def far(a, b):
    return math.hypot(stations[a]['lat'] - stations[b]['lat'], (stations[a]['lon'] - stations[b]['lon']) * 0.79)
for l, a, b in sorted(edges):
    if (l, a, b) not in edges:
        continue
    for c in keep:
        if c not in (a, b) and (l, *sorted((a, c))) in edges and (l, *sorted((c, b))) in edges:
            tri = [(l, *sorted(p)) for p in ((a, b), (a, c), (c, b))]
            edges.discard(max(tri, key=lambda e: far(e[1], e[2])))
            break
for n in keep:  # 실제로 연결된 노선만 역의 노선으로 (한 역뿐인 노선은 환승 표시로만 남겨요)
    stations[n]['lines'] = [l for l in stations[n]['lines'] if any(e[0] == l and n in e[1:] for e in edges) or l in ('seohae', 'gimpo', 'gtx-a')]

# ── 노선별 역 순서: 연결선을 따라 걸으며 갈래(지선)마다 나눠요 ──
MAIN = {'1': ('도봉산', '온수'), '6': ('응암', '신내'), 'gyeongui': ('양원', '수색')}

def paths_of(line):
    adj = collections.defaultdict(set)
    for l, a, b in edges:
        if l == line:
            adj[a].add(b); adj[b].add(a)
    if not adj:
        return []
    def farthest(src, allowed):
        prev = {src: None}; q = [src]
        for x in q:
            for y in sorted(adj[x]):
                if y in allowed and y not in prev:
                    prev[y] = x; q.append(y)
        end = q[-1]; path = []
        while end is not None:
            path.append(end); end = prev[end]
        return path
    left = set(adj); out = []
    if line in MAIN:  # 본선 양 끝을 정해 둔 노선
        a, b = MAIN[line]
        path = farthest(a, left)  # a 에서 퍼져 나간 길 중에서
        prev = {a: None}; q = [a]
        for x in q:
            for y in sorted(adj[x]):
                if y not in prev:
                    prev[y] = x; q.append(y)
        path, cur = [], b
        while cur is not None:
            path.append(cur); cur = prev[cur]
        out.append(path[::-1]); left -= set(path)
    while left:
        # 남은 덩어리에서 가장 긴 길을 한 줄로
        start = min(left, key=lambda n: (len(adj[n] & left) != 1, stations[n]['lon']))
        far = farthest(start, left)[0]
        path = farthest(far, left)[::-1]
        if path and stations[path[0]]['lat'] < stations[path[-1]]['lat'] and line not in ('2',):
            path = path[::-1]  # 대체로 북쪽(또는 서쪽)에서 시작
        if out:  # 지선이면 본선과 만나는 역을 앞에 붙여 보여 줘요
            joint = next((y for y in sorted(adj[path[0]]) if y not in left), None) or next((y for y in sorted(adj[path[-1]]) if y not in left), None)
            if joint and joint in adj[path[-1]] and joint not in adj[path[0]]:
                path = path[::-1]
            if joint:
                path = [joint] + path
            tail = next((y for y in sorted(adj[path[-1]]) if y not in left and y != path[0]), None) or (path[0] if path[0] in adj[path[-1]] and len(path) > 2 else None)
            if tail:
                path = path + [tail]  # 고리 모양 지선(6호선 응암순환)은 양 끝을 모두 이어요
        if line == '6' and path[0] == path[-1]:
            path = path[::-1]  # 응암순환은 응암→역촌→불광→독바위→연신내→구산→응암 한 방향
        out.append(path)
        left -= set(path)
    return out

line_paths = {l: paths_of(l) for l in LINE_IDS}
# 2호선 본선은 순환선: 시청부터 시계 방향(보드와 같은 순서)
BOARD = '시청 을지로입구 을지로3가 을지로4가 동대문역사문화공원 신당 상왕십리 왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내 종합운동장 삼성 선릉 역삼 강남 교대 서초 방배 사당 낙성대 서울대입구 봉천 신림 신대방 구로디지털단지 대림 신도림 문래 영등포구청 당산 합정 홍대입구 신촌 이대 아현 충정로'.split()
assert all(('2', *sorted((a, b))) in edges for a, b in zip(BOARD, BOARD[1:] + BOARD[:1])), '2호선 순환 연결 확인'
adj2 = collections.defaultdict(set)
for l, x, y in edges:
    if l == '2':
        adj2[x].add(y); adj2[y].add(x)
rest2, seen2 = [], set(BOARD)
for joint in BOARD:  # 순환선에서 갈라지는 지선(성수지선·신정지선)
    for first in sorted(adj2[joint] - seen2):
        path, cur = [joint, first], first
        seen2.add(first)
        while True:
            nxt = sorted(adj2[cur] - seen2)
            if not nxt:
                break
            cur = nxt[0]; seen2.add(cur); path.append(cur)
        rest2.append(path)
line_paths['2'] = [BOARD + ['시청']] + rest2

# ── 원귀 배치 ──
ghost_of, kind_of, why_of = {}, {}, {}
for k, v in old['stations'].items():
    n = OLD_RENAME.get(k, k)
    kind_of[n] = v['kind']
    if v.get('ghost'):
        ghost_of[n] = v['ghost']

# 2호선 역은 예전 2호선 보드의 배치와 설명을 그대로
# (예전 2호선 보드의 배치를 tools/line2_board.json 에 그대로 남겨 두었어요. 지금 보드는 전 노선 순환판이에요)
for row in json.load(open(f'{ROOT}/tools/line2_board.json', encoding='utf8')):
    name, who, why = row['name'], row['who'], row['why']
    if who in ('omen', 'rest'):  # 보드의 점괘 칸·쉼터 칸
        kind_of[name] = 'event' if who == 'omen' else 'rest'
        ghost_of.pop(name, None)
        continue
    ghost_of[name] = BYNAME[who]
    kind_of[name] = 'ghost'
    if why:
        why_of[name] = why

# 다른 노선 역의 유래 (tools/build_subway.py 에서 정한 배치의 이유)
WHY = {
    '창동': '『천예록』에 서울 창동 김수익의 집에 나타났다고 적힌 요괴예요.',
    '김포공항': '비행기를 타고 바다를 건너왔다는 괴담 속 할머니.',
    '경복궁': '『중종실록』에 궁궐에 나타났다고 기록된 짐승.',
    '남한산성입구': '병자호란(1637) 때 산성에서 죽은 이들의 원한.',
    '신용산': '1618년 용산 나루에 붉은 용이 나타났다는 기록.',
    '애오개': '아이 무덤이 많아 "아이 고개"라 불린 고개.',
    '노량진': '수산시장 아래, 배를 통째로 삼킨다는 물고기.',
    '이태원': '배나무(梨)에 벼락을 대신 맞게 한 이무기 이야기.',
    '무악재': '호랑이가 많아 사람들이 무리 지어 넘던 고개.',
    '남태령': '여우고개·호랑이 고개라 불리던 험한 길.',
    '구파발': '파발마가 달리던 길에 나타나는 하늘의 말.',
    '마들': '말을 풀어 기르던 들판(마들)에 사는 머리 둘 달린 양.',
    '화랑대': '육군사관학교 자리, 죽은 왕을 지키는 대나무 잎 군대.',
    '태릉입구': '신라 화랑 김현을 사랑한 호랑이 처녀.',
    '혜화': '대학로 공연과 탈놀이의 광대.',
    '몽촌토성': '백제 왕성 자리에 남은 옛 기록 속 요괴.',
    '독바위': '스스로 걸어서 자리를 옮겼다는 바위.',
    '광화문': '궁궐 앞에서 귀신을 쫓던 나례 의식의 방상시.',
    '제기동': '임금이 농사 제사를 지내던 선농단 터.',
    '삼각지': '집과 재물을 지키는 구렁이.',
    '종로5가': '『학산한언』에 종묘 근처에서 보았다고 적힌 외다리 귀신.',
}
why_of.update({k: v for k, v in WHY.items() if k in keep})

# 새로 들어온 역: 이름에 어울리는 무리에서, 아직 덜 나온 원귀부터
def theme(n):
    if re.search(r'대입구|대$|대학|고려대|한양대|이대|숭실|외대|광운대|서울대', n): return ['modern', 'ghost']
    if re.search(r'나루|유원지|강변|한강|선유도|여의|마포|망원|흑석|노들|샛강|이촌|옥수|압구정|뚝섬|광나루|염창|가양|호수|천$|물', n): return ['sea', 'dragon', 'snake']
    if re.search(r'산$|산성|고개|봉$|바위|남태령|도봉|수락|불암|구파발|무악재|녹번|홍제|우이|숲|묘지|계곡|청계', n): return ['tiger', 'fox', 'dark', 'bird']
    if re.search(r'시장|종로|동대문|명동|을지로|광화문|종각|사거리', n): return ['dokkaebi', 'plague']
    if re.search(r'병원', n): return ['plague', 'underworld']
    if re.search(r'공원|릉|고분|토성|백제|궁|서대문|독립문|역사|사$|사당|향교', n): return ['underworld', 'legend', 'ghost']
    if re.search(r'공항|터미널|역$|디지털|단지|타운|청사|시청|구청', n): return ['modern', 'plague']
    return None

uses = collections.Counter(ghost_of.values())
new = sorted(n for n in keep if n not in kind_of)
for n in new:
    r = int(hashlib.md5(n.encode()).hexdigest(), 16) % 100
    if len(stations[n]['lines']) < 2 and r < 12:
        kind_of[n] = 'event'; continue
    if len(stations[n]['lines']) < 2 and r < 22:
        kind_of[n] = 'rest'; continue
    pref = theme(n)
    homeless = [g for g in ghosts if g['code'] not in set(ghost_of.values())]  # 보드 정리로 집을 잃은 원귀부터
    if homeless:
        g = next((g for g in homeless if not pref or g['category'] in pref), homeless[0])
        ghost_of[n] = g['code']; uses[g['code']] += 1; kind_of[n] = 'ghost'
        continue
    cand = [g for g in ghosts if g['rarity'] != 'legend' and (not pref or g['category'] in pref)] or [g for g in ghosts if g['rarity'] != 'legend']
    cand.sort(key=lambda g: (uses[g['code']], hashlib.md5((n + g['code']).encode()).hexdigest()))
    ghost_of[n] = cand[0]['code']; uses[cand[0]['code']] += 1; kind_of[n] = 'ghost'

# ── 화면 좌표 (위도·경도 → 그림 좌표, 서울 위도에서 가로 비율 보정) ──
K = 2600
lat0 = max(stations[n]['lat'] for n in keep) + 0.012
lon0 = min(stations[n]['lon'] for n in keep) - 0.016
cosr = math.cos(math.radians(37.55))
xy = {n: (round((stations[n]['lon'] - lon0) * cosr * K, 1), round((lat0 - stations[n]['lat']) * K, 1)) for n in keep}
W = round(max(x for x, _ in xy.values()) + 0.016 * cosr * K)
H = round(max(y for _, y in xy.values()) + 0.012 * K)

out = {
    'attribution': '역 위치·노선 연결 © OpenStreetMap contributors (ODbL 1.0). 원귀 배치는 고스트 서브웨이.',
    'size': [W, H],
    'lines': [{'id': i, 'name': nm, 'short': sh, 'color': c, 'paths': line_paths[i]} for i, nm, sh, c in LINES if line_paths[i] or i in ('seohae', 'gimpo')],
    'edges': sorted([list(e) for e in edges]),
    'stations': {n: {
        'x': xy[n][0], 'y': xy[n][1], 'lines': stations[n]['lines'],
        **({'label': DISPLAY[n]} if n in DISPLAY else {}),
        'kind': kind_of[n],
        **({'ghost': ghost_of[n]} if kind_of[n] == 'ghost' else {}),
        **({'why': why_of[n]} if n in why_of and kind_of[n] == 'ghost' else {}),
    } for n in sorted(keep)},
}
json.dump(out, open(f'{ROOT}/client/src/data/metro.json', 'w'), ensure_ascii=False, separators=(',', ':'))

placed = collections.Counter(v['ghost'] for v in out['stations'].values() if 'ghost' in v)
print('역', len(keep), '연결선', len(edges), '그림 크기', W, H)
print('노선별 역 수', {l['short']: len({n for p in l['paths'] for n in p}) for l in out['lines']})
print('종류', collections.Counter(v['kind'] for v in out['stations'].values()))
print('지도에 없는 원귀', [G[c]['name'] for c in G if c not in placed])
print('새 역', len(new))
