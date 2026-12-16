"""IMAGE_MAPPING.md 를 다시 씁니다:  python3 tools/images/mapping_doc.py"""
import csv, json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
rows = list(csv.DictReader(open(f'{R}/client/image_rename.csv', encoding='utf-8-sig')))
cr = json.load(open(f'{R}/archive/legacy-kids-server/creatures.json'))
new = [c for c in cr if c.get('newArt')]
L = ['# 그림 대응표 (175종, 2026-12-03)\n',
 '받은 175장을 한 장씩 열어 보고, 파일 이름이 아니라 **그림에 실제로 그려진 존재**를 기준으로 도감에 연결했습니다. 도감 내용은 「한국 귀신·요괴·괴물 총람」(PDF)을 바탕으로 썼습니다.\n',
 '- 도감 코드는 받은 파일 번호 그대로: `g001` = 001번(강림차사) … `g175` = 175번(홍콩할매귀신).',
 '- 원본 파일 이름을 고친 사본: `python3 tools/rename_images.py <원본 폴더> <새 폴더>` (표: `client/image_rename.csv`).\n']
def table(title, rs):
    L.append(f'## {title} ({len(rs)}장)\n'); L.append('| 받은 파일 | 그림에 그려진 존재 | 고친 파일 이름 |\n|---|---|---|')
    for r in rs: L.append(f"| {r['받은 파일']} | {r['그림 내용']} | {r['고친 파일 이름']} |")
    L.append('')
table('1. 이름과 그림이 달라 이름을 바꾼 파일', [r for r in rows if r['처리'] == '이름 바꿈'])
table('2. 같은 존재를 그린 여분 그림 → 도감의 "그림 2"', [r for r in rows if r['처리'].startswith('여분')])
L.append('## 3. 쓰지 않은 그림\n')
for r in rows:
    if r['처리'] == '사용 안 함': L.append(f"- {r['받은 파일']}: {r['그림 내용']}. 어느 항목인지 알려 주시면 연결할게요.")
L.append(f'\n## 4. 12월 3일 새로 받은 그림으로 채운 {len(new)}종\n')
L.append('한 장에 액자 7개가 모인 그림을 받아 액자마다 잘라 냈습니다. 원본이 작아(액자 하나에 가로 약 200~400px) 카드에서는 조금 흐릴 수 있어요. 고해상도 낱장을 주시면 바꿔 넣겠습니다.\n')
for c in new: L.append(f"- {c['no']:03d} {c['name']}")
L.append('\n## 5. 추정으로 연결한 그림\n')
L.append('- 041 녹족부인 ← `167_터럭손.png`(붉은 예복의 귀부인). 사슴 발이 보이지 않아 추정입니다.')
L.append('\n## 6. 총람에 설명이 없어 이름 위주로만 실은 항목\n')
for c in cr:
    if c.get('unconfirmed'): L.append(f"- {c['no']:03d} {c['name']}: {c['source']}")
L.append('\n## 7. 총람과 원전이 다른 곳\n')
L.append('- 생초진녀: 총람 표에는 660년으로 묶여 있지만 『삼국사기』 원문은 의자왕 19년(659) 8월. 도감은 원문을 따랐습니다.')
L.append('\n## 8. 전체 대응표\n')
L.append('| 코드 | 이름 | 등급 | 쓰는 그림 | 그림 2 |\n|---|---|---|---|---|')
for c in cr: L.append(f"| {c['code']} | {c['name']} | {c['rarity']} | {c['image']} | {c['alt'] or ''} |")
open(f'{R}/client/IMAGE_MAPPING.md', 'w').write('\n'.join(L) + '\n')
print('ok', len(L))
