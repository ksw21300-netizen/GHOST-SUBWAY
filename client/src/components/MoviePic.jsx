// 영화 그림(스토리보드·등장인물). 영화 페이지와 영상관이 함께 써요
export const pic = (name) => `${import.meta.env.BASE_URL}movie/${name}.webp`;
// 미리보기처럼 파일 개수가 제한된 곳에서는 그림 여러 장을 한 파일(모음 그림)에 담아 써요: VITE_MOVIE_SHEETS=1 로 빌드
// 장면은 10장씩 2열 5행(sheet1~4.webp), 인물은 6장 한 줄(sheet_cast.webp). 모음 그림은 tools/movie/make_sheets.py 로 만들어요
export const SHEETS = import.meta.env.VITE_MOVIE_SHEETS === '1';
export function Pic({ name, alt, scene, cast }) {
  if (!SHEETS) return <img src={pic(name)} alt={alt} loading="lazy" />;
  const style = cast != null
    ? { backgroundImage: `url(${pic('sheet_cast')})`, backgroundSize: '600% 100%', backgroundPosition: `${cast * 20}% 0` }
    : { backgroundImage: `url(${pic(`sheet${Math.ceil(scene / 10)}`)})`, backgroundSize: '200% 500%', backgroundPosition: `${(((scene - 1) % 10) % 2) * 100}% ${Math.floor(((scene - 1) % 10) / 2) * 25}%` };
  return <span className="mv-sprite" role="img" aria-label={alt} style={style} />;
}
