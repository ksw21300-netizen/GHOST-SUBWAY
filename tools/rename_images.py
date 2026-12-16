"""받은 원본 그림(001~175) 파일 이름을 그림 내용에 맞게 고쳐 새 폴더에 복사합니다. 원본은 건드리지 않아요.
쓰는 법:  python3 tools/rename_images.py <원본 그림 폴더> <새 폴더>
표: client/image_rename.csv  (받은 파일 → 고친 파일 이름)
"""
import csv, os, shutil, sys
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
table = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'client', 'image_rename.csv')
n = 0
for row in csv.DictReader(open(table, encoding='utf-8-sig')):
    a = os.path.join(src, row['받은 파일'])
    if not os.path.exists(a):
        print('없음:', row['받은 파일']); continue
    shutil.copy2(a, os.path.join(dst, row['고친 파일 이름'])); n += 1
print(f'{n}장 복사 완료 → {dst}')
