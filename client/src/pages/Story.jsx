import { useState } from 'react';
import { MOVIE, CAST, RULES, GAGS, ACTS, SEQS, SCENES, TOTAL_SEC, CLIPS } from '../data/movie.js';
import './Story.css';

// 영화 기획 화면: 「뽀뽀와 타니: 막차의 수호견」 스토리와 스토리보드 (확인용)
const pic = (name) => `${import.meta.env.BASE_URL}movie/${name}.webp`;
// 미리보기처럼 파일 개수가 제한된 곳에서는 그림 여러 장을 한 파일(모음 그림)에 담아 써요: VITE_MOVIE_SHEETS=1 로 빌드
// 장면은 10장씩 2열 5행(sheet1~4.webp), 인물은 6장 한 줄(sheet_cast.webp). 모음 그림은 tools/movie/make_sheets.py 로 만들어요
const SHEETS = import.meta.env.VITE_MOVIE_SHEETS === '1';
function Pic({ name, alt, scene, cast }) {
  if (!SHEETS) return <img src={pic(name)} alt={alt} loading="lazy" />;
  const style = cast != null
    ? { backgroundImage: `url(${pic('sheet_cast')})`, backgroundSize: '600% 100%', backgroundPosition: `${cast * 20}% 0` }
    : { backgroundImage: `url(${pic(`sheet${Math.ceil(scene / 10)}`)})`, backgroundSize: '200% 500%', backgroundPosition: `${(((scene - 1) % 10) % 2) * 100}% ${Math.floor(((scene - 1) % 10) / 2) * 25}%` };
  return <span className="mv-sprite" role="img" aria-label={alt} style={style} />;
}
const mmss = (s) => `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`;
const starts = SCENES.reduce((a, s, i) => { a.push(i ? a[i - 1] + SCENES[i - 1].sec : 0); return a; }, []);
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function Scene({ s, at }) {
  return (
    <li className="sb-card" id={`scene-${s.n}`}>
      <figure className="sb-pic">
        <Pic name={s.img} scene={s.n} alt={`장면 ${s.n} 그림: ${s.title}`} />
        <figcaption><b>#{s.n}</b><span>{clock(at)} · {s.sec}초</span></figcaption>
      </figure>
      <div className="sb-body">
        <p className="sb-meta">{SEQS[s.seq]} · {s.place}</p>
        <h3>{s.title}</h3>
        <p className="sb-story">{s.story}</p>
        {s.lines.length > 0 && (
          <dl className="sb-lines">
            {s.lines.map(([who, text], i) => <div key={i}><dt>{who}</dt><dd>{text}</dd></div>)}
          </dl>
        )}
        <ol className="sb-shots" aria-label="컷 구성">
          {s.shots.map((t, i) => <li key={i}><b>컷 {i + 1}</b>{t}</li>)}
        </ol>
        <p className="sb-gag"><b>포인트</b>{s.gag}</p>
      </div>
    </li>
  );
}

export default function Story() {
  const [act, setAct] = useState(0); // 0 = 전체
  const list = SCENES.filter((s) => !act || s.act === act);
  return (
    <main className="mv-page">
      <header className="mv-hero">
        <p className="mv-kicker">영화 기획 · 스토리보드 확인용 초안</p>
        <h1>{MOVIE.title}</h1>
        <p className="mv-en">{MOVIE.en}</p>
        <p className="mv-log">{MOVIE.logline}</p>
        <ul className="mv-facts">
          <li><b>장르</b>{MOVIE.genre}</li>
          <li><b>길이</b>약 {mmss(TOTAL_SEC)} · 장면 {SCENES.length}개</li>
          <li><b>제작 단위</b>15초 컷 {CLIPS}개</li>
          <li><b>결말</b>희생 뒤 되살아나는 행복한 결말</li>
        </ul>
        <p className="mv-note">영상은 아직 만들지 않았어요. 이 스토리보드를 확인하고 고칠 곳을 정한 뒤에 영상으로 만들어요.</p>
        <nav className="mv-jump" aria-label="이 화면 안에서 이동">
          <a href="#mv-cast" onClick={(e) => { e.preventDefault(); document.getElementById('mv-cast')?.scrollIntoView({ behavior: 'smooth' }); }}>등장인물</a>
          <a href="#mv-rules" onClick={(e) => { e.preventDefault(); document.getElementById('mv-rules')?.scrollIntoView({ behavior: 'smooth' }); }}>규칙과 웃음</a>
          <a href="#mv-acts" onClick={(e) => { e.preventDefault(); document.getElementById('mv-acts')?.scrollIntoView({ behavior: 'smooth' }); }}>이야기 구조</a>
          <a href="#mv-board" onClick={(e) => { e.preventDefault(); document.getElementById('mv-board')?.scrollIntoView({ behavior: 'smooth' }); }}>스토리보드</a>
        </nav>
      </header>

      <section className="mv-sec" aria-labelledby="mv-theme-h">
        <h2 id="mv-theme-h">이 영화는</h2>
        <p className="mv-lead">{MOVIE.tone}.</p>
        <p className="mv-lead"><b>하고 싶은 말:</b> {MOVIE.theme}</p>
      </section>

      <section className="mv-sec" id="mv-cast" aria-labelledby="mv-cast-h">
        <h2 id="mv-cast-h">등장인물</h2>
        <ul className="mv-cast">
          {CAST.map((c, i) => (
            <li key={c.key}>
              <Pic name={c.img} cast={i} alt={`${c.name} 모습`} />
              <div>
                <h3>{c.name}</h3><p className="mv-role">{c.role}</p>
                <p>{c.desc}</p>
                <p className="mv-want"><b>원하는 것</b>{c.want}</p>
                {c.need && <p className="mv-want"><b>필요한 것</b>{c.need}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mv-sec" id="mv-rules" aria-labelledby="mv-rules-h">
        <h2 id="mv-rules-h">이 세계의 규칙</h2>
        <dl className="mv-rules">{RULES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <h2>되풀이되는 웃음 장치</h2>
        <dl className="mv-rules gags">{GAGS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
      </section>

      <section className="mv-sec" id="mv-acts" aria-labelledby="mv-acts-h">
        <h2 id="mv-acts-h">이야기 구조 (3막 8시퀀스)</h2>
        <ol className="mv-acts">
          {ACTS.map((a) => (
            <li key={a.n}>
              <h3>{a.name}</h3><p className="mv-span">{a.span}</p><p>{a.text}</p>
              <p className="mv-seqs">{Object.entries(SEQS).filter(([k]) => SCENES.some((s) => s.act === a.n && s.seq === Number(k))).map(([k, v]) => <span key={k}>시퀀스 {k} · {v}</span>)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mv-sec" id="mv-board" aria-labelledby="mv-board-h">
        <h2 id="mv-board-h">스토리보드 <small>{SCENES.length}장면 · 약 {mmss(TOTAL_SEC)}</small></h2>
        <p className="mv-lead">장면마다 그림 한 장, 줄거리, 대사, 컷 구성(15초 안팎의 컷 3개), 웃음·감정 포인트가 들어 있어요. 그림의 숫자는 영화가 시작한 뒤 그 장면이 나오는 시각과 길이예요.</p>
        <div className="mv-tabs" role="group" aria-label="막 고르기">
          <button type="button" aria-pressed={act === 0} onClick={() => setAct(0)}>전체</button>
          {ACTS.map((a) => <button key={a.n} type="button" aria-pressed={act === a.n} onClick={() => setAct(a.n)}>{a.name.split(' · ')[0]}</button>)}
        </div>
        <ol className="sb-list">{list.map((s) => <Scene key={s.n} s={s} at={starts[s.n - 1]} />)}</ol>
      </section>

      <section className="mv-sec mv-next" aria-labelledby="mv-next-h">
        <h2 id="mv-next-h">확인해 주실 것</h2>
        <ul>
          <li>이야기의 큰 흐름과 결말(희생 → 마지막 한 덩이 → 되살아남)이 마음에 드시는지</li>
          <li>빼거나 더하고 싶은 장면, 바꾸고 싶은 대사나 이름(퇴마사 「강무진」, 고향 별 「포메라 성」은 임시로 지은 이름이에요)</li>
          <li>웃음의 수위: 똥을 직접 보여 주지 않고 황금빛으로만 표현했어요. 더 귀엽게, 또는 더 과감하게 바꿀 수 있어요</li>
          <li>확정되면 장면 순서대로 15초 컷을 만들어 이어 붙여요</li>
        </ul>
      </section>
    </main>
  );
}
