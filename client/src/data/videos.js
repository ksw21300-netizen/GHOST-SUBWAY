// 영상관: 지금까지 만든 영상을 한곳에 모아요 (#/videos). 파일 경로는 public/ 기준의 상대 경로예요.
import GHOSTS from './ghosts.json';
import VIDEOS from './ghostVideos.json';
import { MOVIE, SCENES, SCENE_VIDEOS } from './movie.js';
import { TIERS, tierOf } from '../game/tiers.js';

/** 초 → "1:22" */
export const len = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

// 홈 화면 '퇴마단 영상관'의 강아지 퇴마단 영상 4편 (HomeTheater 도 이 목록을 써요)
export const FILMS = [
  { id: 'dog_fart', t: '슈퍼 방구 똥강아지들', d: '막차 끊긴 지하철 승강장에 원귀 떼가 몰려와요. 퇴마사가 쓰러지자 포메라니안 두 마리가 나서요.', len: '0:58', tag: '지하철 편' },
  { id: 'dog_yokai', t: '슈퍼 포메 대 요괴', d: '빛 기둥을 타고 내려온 두 강아지가 궁궐을 덮친 구미호와 요괴 무리에 맞서요.', len: '0:35', tag: '궁궐 편' },
  { id: 'dog_robot', t: '폭풍 속 이무기 대결', d: '번개 치는 성벽과 빗속 옥상에서 이무기와 맞붙은 강아지들. 마지막엔 놀라운 변신이 기다려요.', len: '0:30', tag: '폭풍 편' },
  { id: 'tani_vs_monster', t: '타니 대 괴물 혈투', d: '안개 낀 돌다리 아래, 블랙탄 포메라니안 타니가 홀로 괴물들과 맞서요. 번개 눈을 번뜩이며 몸을 날리는 15초의 혈투!', len: '0:15', tag: '혈투 편' },
];

const BY_CODE = Object.fromEntries(GHOSTS.map((g) => [g.code, g]));

// 영화 「뽀뽀와 타니」에서 영상으로 완성한 장면
const movie = Object.entries(SCENE_VIDEOS).map(([n, file]) => {
  const s = SCENES.find((x) => x.n === Number(n));
  return {
    key: `movie-${n}`, group: 'movie', scene: Number(n), src: `movie/${file}.mp4`, poster: `movie/${file}.jpg`,
    t: `장면 ${n} 「${s.title}」`, tag: `${MOVIE.title} · ${s.act}막`, len: len(s.sec), d: s.story, link: `#/story`, wide: true,
  };
});

const films = [
  { key: 'trailer', group: 'films', src: 'media/trailer.mp4', poster: 'media/trailer_poster.jpg', t: '고스트 서브웨이 예고편', tag: '예고편', len: '1:22', d: '서울 지하철에 깨어난 원귀들과 퇴마단의 이야기를 한눈에 보여 주는 예고편이에요.', wide: true },
  ...FILMS.map((f) => ({ key: f.id, group: 'films', src: `media/films/${f.id}.mp4`, poster: `media/films/${f.id}.jpg`, t: f.t, tag: `강아지 퇴마단 · ${f.tag}`, len: f.len, d: f.d })),
  { key: 'exorcist_five', group: 'films', src: 'media/films/exorcist_five.mp4', poster: 'media/films/exorcist_five.jpg', t: '퇴치의 순간', tag: '퇴마사와 다섯 요괴', len: '1:19', d: '비 내리는 한옥 골목과 깊은 숲에서 퇴마사가 부적과 칼로 다섯 요괴를 차례로 물리쳐요.' },
];

const hell = [
  { key: 'demon', group: 'hell', src: 'hell/demon.mp4', poster: 'hell/demon.jpg', t: '대마왕 등장', tag: '지옥문', len: '0:30', d: '최종 보스 열 마리를 모두 잡으면 열리는 지옥의 문. 그 안에서 대마왕이 깨어나요.' },
  { key: 'ending', group: 'hell', src: 'hell/ending.mp4', poster: 'hell/ending.jpg', t: '대마왕 최후', tag: '지옥문 · 결말', len: '0:15', d: '대마왕을 물리친 뒤 보는 마지막 영상이에요.' },
];

// 보스 결투에서 보스가 기다리는 모습 (5초 반복 영상)
const DUEL = ['dmk', 'g002', 'g018', 'g042', 'g077', 'g087', 'g088', 'g103', 'g118', 'g130', 'g152'];
const boss = DUEL.map((code) => {
  const g = BY_CODE[code];
  return {
    key: `duel-${code}`, group: 'boss', src: `ghosts/duel/${code}_idle.mp4`, code, poster: `ghosts/${code}.webp`,
    t: g ? g.name : '대마왕', tag: g ? `보스 결투 · ${TIERS[tierOf(g)].name}` : '보스 결투 · 대마왕', len: '0:05', d: '보스 결투 화면에서 보스가 기다리는 모습이에요.', loop: true,
  };
});

// 도감 원귀 영상 (사진이 살아 움직이는 10~15초 영상)
const ghosts = VIDEOS.codes.map((code) => {
  const g = BY_CODE[code];
  const tier = tierOf(g);
  return {
    key: `ghost-${code}`, group: 'ghosts', src: `ghosts/video/${code}.mp4`, code, poster: `ghosts/${code}.webp`,
    t: g.name, tag: `${tier}단계 ${TIERS[tier].name}`, tier, len: '', d: g.subtitle || g.what || '',
  };
});

export const GROUPS = [
  { id: 'movie', name: '영화', title: `영화 「${MOVIE.title}」`, lead: '스토리보드를 보고 영상으로 완성한 장면이에요. 한 장면씩 늘어나요.', items: movie },
  { id: 'films', name: '단편', title: '예고편 · 단편 영상', lead: '예고편과 강아지 퇴마단 단편, 퇴마사의 퇴치 장면이에요.', items: films },
  { id: 'hell', name: '대마왕', title: '대마왕 · 지옥문', lead: '게임의 마지막, 지옥의 문 안에서 보는 영상이에요.', items: hell },
  { id: 'boss', name: '보스 결투', title: '보스 결투', lead: '보스 결투에서 보스가 기다리는 모습이에요. 5초마다 반복돼요.', items: boss },
  { id: 'ghosts', name: '원귀', title: '원귀 영상', lead: '도감 원귀 사진이 살아 움직여요. 단계를 골라 볼 수 있어요.', items: ghosts },
];
export const ALL_VIDEOS = GROUPS.flatMap((g) => g.items);
