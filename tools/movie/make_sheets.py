# 영화 스토리보드 그림을 모음 그림으로 묶어요 (파일 개수가 제한된 미리보기용).
#   python3 tools/movie/make_sheets.py <public/movie 폴더> <내보낼 폴더>
# 장면 40장 → sheet1~4.webp (2열 5행), 인물 6장 → sheet_cast.webp (한 줄). 순서는 data/movie.js 의 CAST 순서와 같아요.
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
for k in range(4):
    sheet = Image.new('RGB', (960 * 2, 540 * 5))
    for j in range(10):
        im = Image.open(f'{src}/s{k * 10 + j + 1:02d}.webp').convert('RGB').resize((960, 540))
        sheet.paste(im, ((j % 2) * 960, (j // 2) * 540))
    sheet.save(f'{out}/sheet{k + 1}.webp', 'WEBP', quality=78)
cast = ['cast_poppo', 'cast_tani', 'cast_mujin', 'cast_demon', 'cast_dokkaebi', 'cast_reaper']
row = Image.new('RGB', (400 * 6, 400))
for i, n in enumerate(cast):
    row.paste(Image.open(f'{src}/{n}.webp').convert('RGB').resize((400, 400)), (i * 400, 0))
row.save(f'{out}/sheet_cast.webp', 'WEBP', quality=80)
