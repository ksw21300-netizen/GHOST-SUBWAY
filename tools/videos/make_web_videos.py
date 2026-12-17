"""원귀 영상을 웹용으로 바꿔 사이트에 넣는 도구.

사용법 (ffmpeg 필요):
    python tools/videos/make_web_videos.py "C:/Users/userpc/Desktop/귀신자료"

- 원본 폴더 안의 `NNN_이름.mp4` 를 사이트 원귀 gNNN 에 붙여요.
  2026-12-16 에 원본 폴더의 이름을 내용에 맞게 바로잡았어요 (`귀신자료/_이름정리_기록.csv`).
  그래서 이제 번호 = 원귀 번호예요. 예전처럼 IMAGE_FROM 표로 번호를 바꿀 필요가 없어요.
- `NNN_이름_2.mp4` (두 번째 영상), `_20초` 처럼 이름 뒤에 덧붙인 파일은 건너뛰어요.
- 최종보스 10종(BOSS_KEEP)은 2026-12-17 에 힉스필드로 새로 만든 15초 영상이라 덮어쓰지 않아요.
- 결과: client/public/ghosts/video/gNNN.mp4 (540×960, H.264, 약 0.5~1MB), client/src/data/ghostVideos.json
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'client', 'public', 'ghosts', 'video')
LIST = os.path.join(ROOT, 'client', 'src', 'data', 'ghostVideos.json')
GHOSTS = os.path.join(ROOT, 'client', 'src', 'data', 'ghosts.json')

# 최종보스 10종: 15초 실사 영상(힉스필드 생성)을 그대로 두기 — 다시 돌려도 덮어쓰지 않아요
BOSS_KEEP = {'g118', 'g103', 'g130', 'g018', 'g152', 'g077', 'g087', 'g002', 'g088', 'g042'}

FFMPEG = ['ffmpeg', '-v', 'error', '-y', '-i', None, '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryfast',
          '-crf', '29', '-maxrate', '1400k', '-bufsize', '2800k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '64k', '-ac', '2', '-movflags', '+faststart']


def find_sources(src_root):
    """{번호: 경로} — 대표 영상(NNN_이름.mp4)만"""
    found, dup = {}, []
    for d, _, files in os.walk(src_root):
        if os.path.basename(d).startswith('_'):
            continue  # _정리_보관 같은 보관 폴더는 건너뛰기
        for f in files:
            m = re.match(r'^(\d{3})_(.+)\.mp4$', f, re.I)
            if not m or re.search(r'_(2|\d+초)$', m.group(2)):
                continue
            n = int(m.group(1))
            if n in found:
                dup.append(f)
            found.setdefault(n, os.path.join(d, f))
    return found, dup


def main(src_root):
    with open(GHOSTS, encoding='utf-8') as fp:
        codes_all = [g['code'] for g in json.load(fp)]
    src, dup = find_sources(src_root)
    os.makedirs(OUT, exist_ok=True)
    codes, problems = [], [f'번호가 겹치는 영상: {f}' for f in dup]
    for code in codes_all:
        if code in BOSS_KEEP and os.path.exists(os.path.join(OUT, f'{code}.mp4')):
            codes.append(code)
            continue
        path = src.get(int(code[1:]))
        if not path:
            problems.append(f'{code}: 영상 없음')
            continue
        dst = os.path.join(OUT, f'{code}.mp4')
        cmd = FFMPEG.copy(); cmd[cmd.index(None)] = path; cmd.append(dst)
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            problems.append(f'{code}: 변환 실패 {r.stderr.strip()[:200]}')
            continue
        codes.append(code)
    with open(LIST, 'w', encoding='utf-8') as fp:
        json.dump({'note': '원귀 영상이 있는 도감 코드. tools/videos/make_web_videos.py 가 만들어요.', 'codes': codes}, fp, ensure_ascii=False, indent=1)
    print(f'영상 {len(codes)}개 완료')
    for p in problems:
        print(' -', p)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('사용법: python tools/videos/make_web_videos.py <귀신자료 폴더>')
    main(sys.argv[1])
