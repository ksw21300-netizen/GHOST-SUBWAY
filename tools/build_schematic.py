# 공식 노선도 모양의 역 안내도 자료 만들기 → client/src/data/metro_map.json
#   python3 tools/build_schematic.py
#
# 서울을 지나는 수도권 전철 19개 노선의 모든 역(서울 밖 구간 포함)을, 실제 위치에서 출발해
# 노선이 가로·세로·45도로만 꺾이도록(공식 노선도처럼) 조금씩 펴 나가요.
#   1) 서울 도심은 넓히고 먼 곳은 좁혀요 (역이 몰린 도심을 읽기 쉽게)
#   2) 역과 역 사이를 같은 길이, 8방향 가운데 가까운 방향으로 맞춰요
#   3) 가까이 붙은 역은 밀어 내고, 실제 위치를 살짝 따라가 노선이 뒤집히지 않게 해요
#   4) 역 이름은 겹치지 않는 쪽(8곳 가운데)에 놓아요
# 역 위치·노선 연결: assets-src/osm/subway-osm.json © OpenStreetMap contributors, ODbL 1.0
import json, math
import numpy as np

ROOT = __file__.rsplit('/tools/', 1)[0]
osm = json.load(open(f'{ROOT}/assets-src/osm/subway-osm.json'))
metro = json.load(open(f'{ROOT}/client/src/data/metro.json'))
LINES = [l for l in metro['lines']]
IDS = [l['id'] for l in LINES]
RENAME = {'서울': '서울역', '총신대입구': '이수'}
DROP_LINE = {('양평', 'gyeongui'), ('신촌', 'gyeongui')}
SPLIT = {('신촌', 'gyeongui'): ('신촌(경의선)', 37.5598, 126.9425)}
FIX_POS = {'양평': (37.5257, 126.8859)}

# ── 역과 연결 ──
st = {}
for s in osm['stations']:
    n = RENAME.get(s['ko'], s['ko'])
    ls = [l for l in s['lines'] if l in IDS and (n, l) not in DROP_LINE]
    if not ls and not any((n, l) in SPLIT for l in s['lines']): continue
    lat, lon = FIX_POS.get(n, (s['lat'], s['lon']))
    if n in st: st[n]['lines'] = sorted(set(st[n]['lines']) | set(ls), key=IDS.index)
    elif ls: st[n] = {'lat': lat, 'lon': lon, 'lines': sorted(set(ls), key=IDS.index)}
for (o, l), (n, la, lo) in SPLIT.items():
    st[n] = {'lat': la, 'lon': lo, 'lines': [l]}
# 양평은 5호선(서울)·경의중앙선(양평군) 두 역이 이름이 같아요 → 경의중앙선 쪽을 따로
yp = next(s for s in osm['stations'] if s['ko'] == '양평' and 'gyeongui' in s['lines'])
st['양평(경의중앙)'] = {'lat': yp['lat'], 'lon': yp['lon'], 'lines': ['gyeongui']}
st['양평']['lines'] = [l for l in st['양평']['lines'] if l != 'gyeongui']

edges = set()
for e in osm['edges']:
    if e['express'] or e['line'] not in IDS: continue
    l = e['line']; a = RENAME.get(e['from'], e['from']); b = RENAME.get(e['to'], e['to'])
    a = SPLIT.get((a, l), (a,))[0]; b = SPLIT.get((b, l), (b,))[0]
    if l == 'gyeongui': a = '양평(경의중앙)' if a == '양평' else a; b = '양평(경의중앙)' if b == '양평' else b
    if a == b or a not in st or b not in st or l not in st[a]['lines'] or l not in st[b]['lines']: continue
    edges.add((l,) + tuple(sorted((a, b))))
edges = sorted(edges)
names = sorted(st)
idx = {n: i for i, n in enumerate(names)}
N = len(names)
print('역', N, '연결', len(edges))

# ── 1) 투영과 도심 넓히기 ──
lat0, lon0 = 37.5565, 126.99
geo = np.array([[(st[n]['lon'] - lon0) * 88.4, -(st[n]['lat'] - lat0) * 111.0] for n in names])  # km
r = np.linalg.norm(geo, axis=1, keepdims=True) + 1e-9
R0 = 8.0
G0 = geo / r * (R0 * (r / R0) ** 0.5)

# ── 2) 큰 역(환승역·끝역·갈림길)만 먼저 펴요. 그 사이 역들은 나중에 고르게 늘어놓아요 ──
adj = {i: {} for i in range(N)}
for l, a, b in edges:
    i, j = idx[a], idx[b]; adj[i].setdefault(j, set()).add(l); adj[j].setdefault(i, set()).add(l)
key = [i for i in range(N) if len(adj[i]) != 2 or len(st[names[i]]['lines']) > 1]
iskey = set(key)
chains = []; seen = set()
for u in key:
    for w in adj[u]:
        path = [u, w]; prev, cur = u, w
        while cur not in iskey:
            nxt = [x for x in adj[cur] if x != prev]
            if not nxt: break
            prev, cur = cur, nxt[0]; path.append(cur)
        sig = tuple(path) if path[0] < path[-1] else tuple(reversed(path))
        if sig in seen: continue
        seen.add(sig); chains.append(list(sig))
K = sorted(iskey | {c[-1] for c in chains} | {c[0] for c in chains})
kidx = {n: i for i, n in enumerate(K)}
P0 = G0[K].copy(); P = P0.copy(); NK = len(K)
C = np.array([[kidx[c[0]], kidx[c[-1]]] for c in chains])
CL = np.array([len(c) - 1 for c in chains], dtype=float)
SP = 1.0
TL = SP * (1.2 + CL ** 0.72)  # 역이 많은 구간일수록 길게, 먼 교외 구간은 조금 줄여요
DIRS = np.array([[math.cos(k * math.pi / 4), math.sin(k * math.pi / 4)] for k in range(8)])
print('큰 역', NK, '구간', len(chains))

def relax(P, w_oct, w_anchor, w_rep, dmin=2.1):
    v = P[C[:, 1]] - P[C[:, 0]]
    k = np.round(np.arctan2(v[:, 1], v[:, 0]) / (math.pi / 4)).astype(int) % 8
    corr = (DIRS[k] * TL[:, None] - v) * 0.5 * w_oct
    D = np.zeros_like(P); cnt = np.zeros(NK)
    np.add.at(D, C[:, 0], -corr); np.add.at(D, C[:, 1], corr); np.add.at(cnt, C[:, 0], 1); np.add.at(cnt, C[:, 1], 1)
    P = P + D / np.maximum(1, cnt)[:, None] + (P0 - P) * w_anchor
    if w_rep:
        d = P[:, None, :] - P[None, :, :]; dist = np.linalg.norm(d, axis=2) + np.eye(NK) * 99
        m = dist < dmin
        P = P + np.where(m[..., None], d / dist[..., None] * (dmin - dist)[..., None] * w_rep, 0).sum(axis=1)
    return P

for it in range(3000):
    P = relax(P, 0.35, 0.02 if it < 800 else 0.004, 0.2)
for it in range(1500):
    P = relax(P, 0.9, 0.0005, 0.1 if it % 4 == 0 else 0)

# ── 3) 구간마다 8방향 두 토막 길(대각선 + 곧은 길)로 잇고, 사이 역을 고르게 놓아요 ──
xy = np.zeros((N, 2)); via = {}
for i, n in enumerate(K): xy[n] = P[i]
for c in chains:
    a, b = xy[c[0]], xy[c[-1]]; d = b - a
    ax, ay = abs(d[0]), abs(d[1]); sx, sy = np.sign(d[0]) or 1, np.sign(d[1]) or 1
    if ax >= ay: diag = np.array([sx * ay, sy * ay]); straight = np.array([d[0] - sx * ay, 0])
    else: diag = np.array([sx * ax, sy * ax]); straight = np.array([0, d[1] - sy * ax])
    # 두 갈래 가운데 실제 노선 중간에 더 가까운 쪽으로 꺾어요
    mid = G0[c[len(c) // 2]] if len(c) > 2 else (a + b) / 2
    o1 = a + diag; o2 = a + straight
    bend = o1 if np.linalg.norm(o1 - mid) <= np.linalg.norm(o2 - mid) else o2
    pts = [a, bend, b] if np.linalg.norm(bend - a) > 1e-6 and np.linalg.norm(bend - b) > 1e-6 else [a, b]
    seglen = [np.linalg.norm(pts[k + 1] - pts[k]) for k in range(len(pts) - 1)]; total = sum(seglen) or 1
    m = len(c) - 1
    for k in range(1, m):
        t = total * k / m; acc = 0
        for q, L in enumerate(seglen):
            if t <= acc + L: xy[c[k]] = pts[q] + (pts[q + 1] - pts[q]) * ((t - acc) / L); break
            acc += L
    # 꺾이는 곳을 지나는 연결에는 꺾인 점을 같이 적어요
    if len(pts) == 3:
        tb = seglen[0]
        for k in range(m):
            t0, t1 = total * k / m, total * (k + 1) / m
            if t0 < tb - 1e-6 < t1: via[tuple(sorted((names[c[k]], names[c[k + 1]])))] = bend

v = np.array([xy[idx[b]] - xy[idx[a]] for _, a, b in edges])
ang = np.degrees(np.arctan2(v[:, 1], v[:, 0])) % 45; off = np.minimum(ang, 45 - ang)
print('구간 이음 8방향에서 벗어난 각도: 평균 %.2f°' % off.mean())

U = 34.0
xy = xy * U
for k in via: via[k] = via[k] * U
mn = xy.min(axis=0) - 70
xy -= mn
for k in via: via[k] = via[k] - mn
W, H = (xy.max(axis=0) + 70).round().astype(int)
E = np.array([[idx[a], idx[b]] for _, a, b in edges])

# ── 4) 역 이름 자리: 8곳 가운데 다른 이름·역·선과 덜 겹치는 곳 ──
FS = 11.0
def text_w(s): return sum(FS * (0.98 if ord(c) > 0x3000 else 0.6) for c in s)
POS = [(1, 0), (-1, 0), (0, -1), (0, 1), (1, -1), (-1, -1), (1, 1), (-1, 1)]
boxes = []
seg = np.array([[xy[a], xy[b]] for a, b in E])
def seg_hits(bx):
    x0, y0, x1, y1 = bx
    # 선분 중점이 상자 안이면 겹친다고 봐요 (빠르게)
    m = (seg[:, :, 0].mean(axis=1) > x0) & (seg[:, :, 0].mean(axis=1) < x1) & (seg[:, :, 1].mean(axis=1) > y0) & (seg[:, :, 1].mean(axis=1) < y1)
    return int(m.sum())
order = sorted(range(N), key=lambda i: -len(st[names[i]]['lines']))
label = {}
for i in order:
    n = names[i]; w = text_w(n); h = FS * 1.2; x, y = xy[i]
    best = None
    for k, (dx, dy) in enumerate(POS):
        gx = x + dx * 8; gy = y + dy * 10
        bx = (gx if dx > 0 else gx - w if dx < 0 else gx - w / 2, gy - h / 2 if dy == 0 else (gy - h if dy < 0 else gy), 0, 0)
        bx = (bx[0], bx[1], bx[0] + w, bx[1] + h)
        over = sum(1 for b in boxes if not (bx[2] < b[0] or bx[0] > b[2] or bx[3] < b[1] or bx[1] > b[3]))
        dots = int(((xy[:, 0] > bx[0] - 4) & (xy[:, 0] < bx[2] + 4) & (xy[:, 1] > bx[1] - 4) & (xy[:, 1] < bx[3] + 4)).sum())
        cost = over * 10 + dots * 4 + seg_hits(bx) * 2 + k * 0.1
        if best is None or cost < best[0]: best = (cost, k, bx)
    boxes.append(best[2]); label[n] = best[1]

seoul = set(metro['stations'])
out = {
    'attribution': '역 위치·노선 연결 © OpenStreetMap contributors (ODbL 1.0). 노선도 모양은 고스트 서브웨이가 펴서 그렸어요.',
    'size': [int(W), int(H)],
    'lines': [{k: l[k] for k in ('id', 'name', 'short', 'color')} for l in LINES],
    'stations': {n: {'x': round(float(xy[i][0]), 1), 'y': round(float(xy[i][1]), 1), 'lines': st[n]['lines'], 'lab': label[n], **({} if n in seoul else {'out': True})} for i, n in enumerate(names)},
    'edges': [[l, a, b] + ([[round(float(via[(a, b)][0]), 1), round(float(via[(a, b)][1]), 1)]] if (a, b) in via else []) for l, a, b in edges],
}
json.dump(out, open(f'{ROOT}/client/src/data/metro_map.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('크기', W, H, '서울 밖 역', sum(1 for n in names if n not in seoul), '서울 역 중 빠진 것', sorted(seoul - set(names))[:10])
