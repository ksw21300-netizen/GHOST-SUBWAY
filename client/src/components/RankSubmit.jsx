import { useState } from 'react';
import { useStore } from '../lib/store.js';
import { FINAL_BONUS, SOURCE_NOTE, WIN_BONUS, challengeFor, setChallenge, submitRanking } from '../lib/ranking.js';

/** 게임이 끝난 뒤: 이번 판 점수, 도전 결과, 순위판에 올리기 */
export default function RankSubmit({ game, line = 'all', run }) {
  const nickname = useStore((s) => s.nickname);
  const [name, setName] = useState(nickname || '');
  const [state, setState] = useState({ busy: false, done: null, err: '' });
  const ch = challengeFor(game);
  const beat = ch && run.score > ch.score;

  async function send() {
    if (state.busy || state.done) return;
    setState({ busy: true, done: null, err: '' });
    try {
      const r = await submitRanking({ game, line, ...run, name: name.trim() || '익명 퇴마사' });
      setState({ busy: false, done: r, err: '' });
      if (ch) setChallenge(null);
    } catch (e) { setState({ busy: false, done: null, err: e.message || '기록을 올리지 못했어요.' }); }
  }

  return (
    <section className="rank-submit" aria-label="순위판">
      <div className="rs-score"><small>이번 판 순위 점수</small><b>{run.score.toLocaleString()}</b>
        <span>원귀 {run.caught}마리{run.finals ? ` · 최종 보스 ${run.finals}마리 (+${run.finals * FINAL_BONUS})` : ''}{run.win ? ` · 승리 +${WIN_BONUS}` : ''}</span></div>
      {ch && <p className={`rs-challenge ${beat ? 'good' : 'bad'}`}>{beat ? `도전 성공! ${ch.name}님의 ${ch.score.toLocaleString()}점을 넘었어요.` : `${ch.name}님의 ${ch.score.toLocaleString()}점에 ${(ch.score - run.score + 1).toLocaleString()}점 모자라요. 다시 도전해 보세요!`}</p>}
      {state.done ? (
        <p className="rs-done"><b>{state.done.rank}위</b> {state.done.improved ? '새 최고 기록으로 올라갔어요!' : `최고 기록 ${state.done.best.toLocaleString()}점이 그대로 남아요.`}
          <small>{SOURCE_NOTE[state.done.source]}</small> <a href="#/ranking">순위판 보기</a></p>
      ) : (
        <div className="rs-form">
          <label>순위판 이름<input value={name} maxLength={20} placeholder="익명 퇴마사" onChange={(e) => setName(e.target.value)} /></label>
          <button type="button" className="btn btn-hot" disabled={state.busy || run.score <= 0} onClick={send}>{state.busy ? '올리는 중…' : '순위판에 올리기'}</button>
        </div>
      )}
      {state.err && <p className="rs-err" role="alert">{state.err}</p>}
    </section>
  );
}
