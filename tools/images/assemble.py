"""175장 묶음 + 총람 PDF → 도감 데이터와 그림을 다시 만든다.
- archive/legacy-kids-server/creatures.json : 175종 (코드 g001~g175 = 받은 파일 번호)
- client/src/data/ghosts.json       : 게임에 나오는 귀신 (server/data/ghosts.json 에도 같은 내용)
- client/src/data/ghosts_pending.json: 그림이 맞지 않아 새 그림이 필요한 7종 (도감에만 표시)
- client/public/ghosts/*.webp        : 본 그림, 작은 그림, 두 번째 그림(_b)
- client/image_rename.csv            : 파일 이름 고치기 표
"""
import json, glob, os, re, csv, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from entries import E, ALIAS, IMAGE_FROM, NO_IMAGE, SHOWS, ALT_OF, GUESS, NEW_ART

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
WEB = ROOT + '/client'
# 받은 원본 175장(001_강림차사.png …)을 둔 폴더. 저장소에는 넣지 않아요(약 600MB).
IMG = os.environ.get('GT_IMG_DIR', os.path.join(ROOT, 'assets-src', 'img175'))
old = {c['name']: c for c in json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/creatures_before.json'))}

files = {int(os.path.basename(f)[:3]): f for f in glob.glob(IMG + '/*.png')}
assert sorted(files) == list(range(1, 176)), '175장이 모두 있어야 합니다'
label = {n: os.path.basename(f)[4:-4].replace('_', ' ') for n, f in files.items()}

def clean(l):
    """파일 이름 → (도감 이름, 덧붙임 이름)"""
    m = re.match(r'^(.*?)\s*\((.*?)\)$', l)
    if m: return m.group(1).strip(), m.group(2).strip()
    return l, ''

FIELDS = ('what', 'looks', 'does', 'story', 'tip')
creatures, playable, pending, rename = [], [], [], []
for n in range(1, 176):
    lab = label[n]
    name, extra = clean(lab)
    src = E.get(name) or E.get(lab)
    base = old.get(ALIAS.get(lab, ALIAS.get(name, name))) or old.get(name)
    if not src and not base:
        raise SystemExit(f'내용이 없는 이름: {n} {lab}')
    d = dict(base or {})
    if src: d.update(src)
    sub = d.get('subtitle') or extra
    if extra and extra not in (sub or ''): sub = f'{extra} · {sub}' if sub else extra
    c = {'code': f'g{n:03d}', 'no': n, 'name': name, 'subtitle': sub or '', 'aliases': d.get('aliases', []),
         'category': d['category'], 'rarity': d['rarity'], 'emoji': d.get('emoji', ''),
         **{k: d.get(k, '') for k in FIELDS}, 'source': d.get('source', ''), 'unconfirmed': bool(d.get('unconfirmed'))}
    # 그림
    if n in NEW_ART:
        c['image'] = NEW_ART[n]; c['newArt'] = True
    elif n in NO_IMAGE:
        c['image'] = None
    else:
        f = IMAGE_FROM.get(n, n)
        c['image'] = os.path.basename(files[f])
        if n in GUESS: c['imageGuess'] = True
    alt = next((k for k, v in ALT_OF.items() if v == n), None)
    c['alt'] = os.path.basename(files[alt]) if alt else None
    creatures.append(c)

# 파일 이름 고치기 표: 받은 파일 → 그림 내용에 맞는 새 이름
used_by = {}
for c in creatures:
    if c['image']: used_by[c['image']] = (c, 'main')
    if c['alt']: used_by[c['alt']] = (c, 'alt')
for n in range(1, 176):
    fn = os.path.basename(files[n])
    if fn in used_by:
        c, kind = used_by[fn]
        new = f"{c['no']:03d}_{label[c['no']].replace(' ', '_')}{'_2' if kind == 'alt' else ''}.png"
    else:
        new = f'미사용_{fn}'
        alt_for = next((c for c in creatures if c.get('newArt') and c['no'] == n), None)
        if alt_for: new = f'미사용_{fn} (이 이름에는 새 그림을 씀)'
    status = '그대로' if new == fn else ('여분 그림(두 번째 그림)' if new.endswith('_2.png') else ('사용 안 함' if new.startswith('미사용') else '이름 바꿈'))
    rename.append({'받은 파일': fn, '그림 내용': SHOWS.get(n, label[n]), '고친 파일 이름': new, '처리': status})

# 그림 만들기
os.makedirs(WEB + '/public/ghosts', exist_ok=True)
for old_f in glob.glob(WEB + '/public/ghosts/*.webp'): os.remove(old_f)
FONT = os.environ.get('GT_FONT', '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc')  # 그림 없는 칸 자리표시용(현재는 글자 없음)

def save(path, code, suffix=''):
    im = Image.open(path).convert('RGB')
    w, h = im.size
    if os.path.basename(path).startswith('144_'):   # 위아래로 같은 그림이 두 번 들어간 파일: 위쪽만 쓴다
        top = im.crop((0, 0, w, h // 2 - 8))
        tw = int(top.size[1] * 3 / 4)
        im = top.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, top.size[1]))
    im.resize((720, 964), Image.LANCZOS).save(f'{WEB}/public/ghosts/{code}{suffix}.webp', quality=78, method=6)
    if not suffix:
        im.resize((300, 402), Image.LANCZOS).save(f'{WEB}/public/ghosts/{code}_s.webp', quality=72, method=6)

def placeholder(c):
    W, H = 720, 964
    im = Image.new('RGB', (W, H), '#14101f')
    d = ImageDraw.Draw(im)
    for y in range(H):   # 아래로 갈수록 짙은 보라
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(20 + 30 * t), int(16 + 6 * t), int(31 + 40 * t)))
    glow = Image.new('L', (W, H), 0); g = ImageDraw.Draw(glow)
    g.ellipse((210, 230, 510, 530), fill=255)
    g.rounded_rectangle((230, 380, 490, 760), 120, fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    im.paste(Image.new('RGB', (W, H), '#b8f040'), (0, 0), glow.point(lambda v: v * 0.22))
    sil = Image.new('L', (W, H), 0); s = ImageDraw.Draw(sil)
    s.ellipse((260, 270, 460, 470), fill=255)
    s.polygon([(260, 380), (460, 380), (500, 760), (430, 720), (360, 770), (290, 720), (220, 760)], fill=255)
    im.paste(Image.new('RGB', (W, H), '#07050c'), (0, 0), sil.filter(ImageFilter.GaussianBlur(3)))
    for x in (318, 382): d.ellipse((x, 340, x + 22, 372), fill='#b8f040')
    # 글자는 카드·상세 창이 따로 보여 주므로 그림에는 넣지 않아요
    im.save(f"{WEB}/public/ghosts/{c['code']}.webp", quality=80)
    im.resize((300, 402), Image.LANCZOS).save(f"{WEB}/public/ghosts/{c['code']}_s.webp", quality=74)

SHORT = {'인두조수': '인두조수', '삿갓 쓴 외다리 귀신': '삿갓 외다리 귀신'}
for c in creatures:
    if c['image']: save(c['image'] if c['image'].startswith('/') else f"{IMG}/{c['image']}", c['code'])
    else: placeholder(c)
    if c.get('newArt'): c['image'] = f"새그림_{c['no']:03d}_{label[c['no']].replace(' ', '_')}.png"
    if c['alt']: save(f"{IMG}/{c['alt']}", c['code'], '_b')
    g = {'code': c['code'], 'no': c['no'], 'name': SHORT.get(c['name'], c['name']), 'catalogName': c['name'], 'rarity': c['rarity'],
         'category': c['category'], 'subtitle': c['subtitle'], **{k: c[k] for k in FIELDS}, 'source': c['source']}
    if c['alt']: g['alt'] = True
    if c['unconfirmed']: g['unconfirmed'] = True
    if c.get('imageGuess'): g['imageGuess'] = True
    (playable if c['image'] else pending).append(g)

json.dump(creatures, open(ROOT + '/archive/legacy-kids-server/creatures.json', 'w'), ensure_ascii=False, indent=1)
json.dump(playable, open(WEB + '/src/data/ghosts.json', 'w'), ensure_ascii=False, indent=1)
# 서버(AI 무당·도감 저장 검사)도 같은 도감을 써요. server/test/api.test.js 가 두 파일이 같은지 확인해요
json.dump(playable, open(ROOT + '/server/data/ghosts.json', 'w'), ensure_ascii=False, indent=1)
json.dump(pending, open(WEB + '/src/data/ghosts_pending.json', 'w'), ensure_ascii=False, indent=1)
with open(WEB + '/image_rename.csv', 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rename[0])); w.writeheader(); w.writerows(rename)
from collections import Counter
print('도감', len(creatures), '게임', len(playable), '그림 필요', [c['name'] for c in pending])
print(Counter(c['rarity'] for c in playable), Counter(c['category'] for c in creatures))
print(Counter(r['처리'] for r in rename))
