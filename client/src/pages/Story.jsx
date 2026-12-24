import { useState } from 'react';
import { MOVIE, CAST, RULES, GAGS, ACTS, SEQS, SCENES, TOTAL_SEC, CLIPS, CUT_SEC, SCENE_VIDEOS } from '../data/movie.js';
import './Story.css';

// 영화 기획 화면: 「뽀뽀와 타니: 막차의 수호견」 스토리와 스토리보드 (30분 · 120컷 확정본)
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
// 장면의 첫 컷 번호 (영화 전체에서 몇 번째 컷인지)
const firstCut = (n) => starts[n - 1] / CUT_SEC + 1;
const actSec = (n) => SCENES.filter((x) => x.act === n).reduce((a, x) => a + x.sec, 0);

function Scene({ s, at }) {
  return (
    <li className="sb-card" id={`scene-${s.n}`}>
      <figure className="sb-pic">
        <div className="sb-frame">
          <Pic name={s.img} scene={s.n} alt={`장면 ${s.n} 그림: ${s.title}`} />
          <div className="sb-cap"><b>#{s.n}</b><span>{clock(at)} · {s.sec}초</span></div>
        </div>
        {SCENE_VIDEOS[s.n] && (
          <div className="sb-video">
            <p><b>완성 영상</b> {s.sec}초 · 소리 있음 · 한글 자막</p>
            <video controls playsInline preload="none" poster={`${import.meta.env.BASE_URL}movie/${SCENE_VIDEOS[s.n]}.jpg`} src={`${import.meta.env.BASE_URL}movie/${SCENE_VIDEOS[s.n]}.mp4`} aria-label={`장면 ${s.n} ${s.title} 영상`} />
          </div>
        )}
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
          {s.shots.map((t, i) => <li key={i}><b>컷 {firstCut(s.n) + i}<small>{clock(at + i * CUT_SEC)}</small></b>{t}</li>)}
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
        <p className="mv-kicker">영화 기획 · 스토리보드 확정본 (30분 · {CLIPS}컷)</p>
        <h1>{MOVIE.title}</h1>
        <p className="mv-en">{MOVIE.en}</p>
        <p className="mv-log">{MOVIE.logline}</p>
        <ul className="mv-facts">
          <li><b>장르</b>{MOVIE.genre}</li>
          <li><b>길이</b>{mmss(TOTAL_SEC)} · 장면 {SCENES.length}개</li>
          <li><b>제작 단위</b>{CUT_SEC}초 컷 {CLIPS}개</li>
          <li><b>결말</b>희생 뒤 되살아나는 행복한 결말</li>
        </ul>
        <p className="mv-note">영상으로 완성한 장면 {Object.keys(SCENE_VIDEOS).length}개:{' '}
          {Object.keys(SCENE_VIDEOS).map((n, i) => {
            const sc = SCENES.find((x) => x.n === Number(n));
            return <span key={n}>{i > 0 && ' · '}<a href={`#scene-${n}`} onClick={(e) => { e.preventDefault(); document.getElementById(`scene-${n}`)?.scrollIntoView({ behavior: 'smooth' }); }}>장면 {n} 「{sc.title}」</a></span>;
          })}. 나머지는 확인 뒤에 차례로 만들어요.</p>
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
              <h3>{a.name}</h3><p className="mv-span">{a.span} · {mmss(actSec(a.n))} · {actSec(a.n) / CUT_SEC}컷</p><p>{a.text}</p>
              <p className="mv-seqs">{Object.entries(SEQS).filter(([k]) => SCENES.some((s) => s.act === a.n && s.seq === Number(k))).map(([k, v]) => <span key={k}>시퀀스 {k} · {v}</span>)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mv-sec" id="mv-board" aria-labelledby="mv-board-h">
        <h2 id="mv-board-h">스토리보드 <small>{SCENES.length}장면 · {CLIPS}컷 · {mmss(TOTAL_SEC)}</small></h2>
        <p className="mv-lead">장면마다 그림 한 장, 줄거리, 대사, 컷 구성, 웃음·감정 포인트가 들어 있어요. 컷 하나는 {CUT_SEC}초이고, 장면은 컷 2~4개로 이루어져요. 컷 번호 옆 숫자는 영화가 시작한 뒤 그 컷이 나오는 시각이에요.</p>
        <div className="mv-tabs" role="group" aria-label="막 고르기">
          <button type="button" aria-pressed={act === 0} onClick={() => setAct(0)}>전체</button>
          {ACTS.map((a) => <button key={a.n} type="button" aria-pressed={act === a.n} onClick={() => setAct(a.n)}>{a.name.split(' · ')[0]}</button>)}
        </div>
        <ol className="sb-list">{list.map((s) => <Scene key={s.n} s={s} at={starts[s.n - 1]} />)}</ol>
      </section>

      <section className="mv-sec mv-next" aria-labelledby="mv-next-h">
        <h2 id="mv-next-h">확정한 것</h2>
        <ul>
          <li>퇴마사 이름은 「상우기」, 고향 별은 「포메라 성」</li>
          <li>큰 흐름과 결말 그대로: 희생 → 마지막 황금똥 한 덩이 → 되살아남</li>
          <li>황금똥은 숨기지 않고 귀엽게 그대로 보여 줘요 (돌돌 말린 금빛, 별빛 반짝이)</li>
          <li>길이는 정확히 {mmss(TOTAL_SEC)}: {CUT_SEC}초 컷 {CLIPS}개</li>
        </ul>
        <h2>더하면 좋은 것 (제안)</h2>
        <ul>
          <li><b>시험 장면 먼저:</b> 120컷을 한꺼번에 만들기 전에 장면 9 「금단의 비밀」(4컷, 1분)을 먼저 만들어 화질·강아지 모습·웃음의 느낌을 확인하기</li>
          <li><b>목소리:</b> 강아지 말을 자막으로만 할지, 귀여운 목소리로 더빙할지. 내레이션을 넣을지</li>
          <li><b>주제가:</b> 따라 부르기 쉬운 「뿡뿡 송」을 오프닝과 엔딩에. 타니가 먹는 순간의 오페라도 전용 곡으로</li>
          <li><b>제목 화면과 포스터:</b> 영화 제목 로고, 한 장짜리 포스터, 유튜브용 미리보기 그림</li>
          <li><b>엔딩 크레디트:</b> NG 장면 모음(타니가 양치하다 거품 무는 장면 등)과 「배변 일지」 수첩 넘기기</li>
          <li><b>실제 모습 반영:</b> 실제 강아지 사진이 있으면 참고 그림으로 넣어 얼굴과 털 색을 더 닮게</li>
        </ul>
      </section>
    </main>
  );
}
