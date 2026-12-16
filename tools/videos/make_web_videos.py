"""원귀 영상을 웹용으로 바꿔 사이트에 넣는 도구.

사용법 (ffmpeg 필요):
    python tools/videos/make_web_videos.py "C:/Users/userpc/Desktop/귀신자료"

- 원본 폴더 안의 `NNN_이름.mp4` 를 찾습니다. (번호 없는 `이수약우.mp4` 는 131번으로 봐요)
- 영상은 같은 번호의 **원본 그림**을 움직인 것이라, 사이트에서 그 그림을 쓰는 원귀에 붙입니다.
  예전에 그림 이름이 뒤섞여 있어 사이트는 tools/images/entries.py 의 IMAGE_FROM 으로 그림을 바로잡았어요.
  (예: 2번 강철이 → 24번 그림). 영상도 같은 표를 따릅니다.
- 새로 그린 7종(NEW_ART: 24 금돼지, 68 물귀신, 87 삼두구미, 92 삿갓 외다리 귀신, 99 손님, 113 업구렁이, 161 측신)은
  맞는 영상이 없어 건너뜁니다. 새 영상을 만들면 아래 EXTRA 에 "도감번호: 영상 경로" 로 적어 주세요.
- 결과: web/public/ghosts/video/gNNN.mp4 (540×960, H.264, 약 1MB), web/src/data/ghostVideos.json
"""
import json
import os
import re
import runpy
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'web', 'public', 'ghosts', 'video')
LIST = os.path.join(ROOT, 'web', 'src', 'data', 'ghostVideos.json')
ENTRIES = runpy.run_path(os.path.join(ROOT, 'tools', 'images', 'entries.py'))
IMAGE_FROM, NEW_ART = ENTRIES['IMAGE_FROM'], set(ENTRIES['NEW_ART'])
EXTRA = {}  # 예: {24: r'C:/영상/금돼지_새영상.mp4'}

FFMPEG = ['ffmpeg', '-v', 'error', '-y', '-i', None, '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryfast',
          '-crf', '29', '-maxrate', '1400k', '-bufsize', '2800k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '64k', '-ac', '2', '-movflags', '+faststart']


def find_sources(src_root):
    found = {}
    for d, _, files in os.walk(src_root):
        for f in files:
            if not f.lower().endswith('.mp4'):
                continue
            m = re.match(r'^(\d{3})_', f)
            n = int(m.group(1)) if m else (131 if f.startswith('이수약우') else None)
            if n:
                found.setdefault(n, os.path.join(d, f))
    return found


def main(src_root):
    src = find_sources(src_root)
    os.makedirs(OUT, exist_ok=True)
    codes, problems = [], []
    for n in range(1, 176):
        file_no = None if n in NEW_ART else IMAGE_FROM.get(n, n)
        path = EXTRA.get(n) or (src.get(file_no) if file_no else None)
        if not path:
            problems.append(f'g{n:03d}: 영상 없음' + (' (새로 그린 그림)' if n in NEW_ART else ''))
            continue
        dst = os.path.join(OUT, f'g{n:03d}.mp4')
        cmd = FFMPEG.copy(); cmd[cmd.index(None)] = path; cmd.append(dst)
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            problems.append(f'g{n:03d}: 변환 실패 {r.stderr.strip()[:200]}')
            continue
        codes.append(f'g{n:03d}')
    with open(LIST, 'w', encoding='utf-8') as fp:
        json.dump({'note': '원귀 영상이 있는 도감 코드. tools/videos/make_web_videos.py 가 만들어요.', 'codes': codes}, fp, ensure_ascii=False, indent=1)
    print(f'영상 {len(codes)}개 완료')
    for p in problems:
        print(' -', p)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('사용법: python tools/videos/make_web_videos.py <원본 영상 폴더>')
    main(sys.argv[1])
