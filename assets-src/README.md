# assets-src: 원본 자료

| 파일·폴더 | 내용 |
|---|---|
| `한국_귀신_요괴_괴물_총람.pdf` | 도감 내용의 기준 자료 |
| `img175/` | **비어 있음.** 받은 원본 그림 175장(`001_강림차사.png` … `175_홍콩할매귀신.png`)을 여기에 풀어 두세요. 용량(약 600MB) 때문에 저장소에는 넣지 않았어요. |
| `new7/` | 12월 3일 받은 액자 모음 그림과, 거기서 잘라 낸 7종(금돼지·물귀신·삼두구미·삿갓 쓴 외다리 귀신·손님·업구렁이·측신) |

도감 데이터와 게임용 그림(`client/public/ghosts/*.webp`)을 다시 만들려면:

```bash
pip install pillow
python3 tools/images/assemble.py        # img175 폴더가 필요해요 (다른 곳이면 GT_IMG_DIR=경로)
python3 tools/images/mapping_doc.py     # client/IMAGE_MAPPING.md 다시 쓰기
python3 tools/build_subway.py           # 서버 1~9호선 지도 다시 만들기
```
