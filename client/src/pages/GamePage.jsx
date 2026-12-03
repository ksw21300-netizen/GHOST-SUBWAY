import { useCallback, useState } from 'react';
import { api } from '../api.js';
import CardDetail from '../components/CardDetail.jsx';
import CardReveal from '../components/CardReveal.jsx';
import Modal from '../components/Modal.jsx';
import { usePlayer } from '../context/PlayerContext.jsx';
import MemoryGame from '../games/MemoryGame.jsx';
import PuzzleGame from '../games/PuzzleGame.jsx';
import QuizGame from '../games/QuizGame.jsx';
import ShadowGame from '../games/ShadowGame.jsx';
import WhackGame from '../games/WhackGame.jsx';
import { go } from '../useHashRoute.js';
import { sfx } from '../utils/sound.js';
import { GAME_ICONS } from './Lobby.jsx';

const COMPONENTS = { puzzle: PuzzleGame, memory: MemoryGame, quiz: QuizGame, shadow: ShadowGame, whack: WhackGame };
const DIFF_TEXT = {
  puzzle: { easy: '3×3 조각', normal: '4×4 조각', hard: '5×5 조각' },
  memory: { easy: '6쌍을 30번 안에', normal: '8쌍을 30번 안에', hard: '10쌍을 32번 안에' },
  quiz: { easy: '5문제 중 3개, 힌트 있음', normal: '5문제 중 4개', hard: '7문제 중 6개, 비슷한 무리끼리' },
  shadow: { easy: '5문제 중 3개, 이름 뜻 힌트', normal: '5문제 중 4개', hard: '7문제 중 6개' },
  whack: { easy: '30초 동안 12점', normal: '30초 동안 18점', hard: '30초 동안 24점' }
};

export default function GamePage({ gameType }) {
  const { meta, setPlayer } = usePlayer();
  const game = meta.games[gameType];
  const [stage, setStage] = useState('pick'); // pick → play → result
  const [difficulty, setDifficulty] = useState('easy');
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [detail, setDetail] = useState(null);

  const start = async (diff = difficulty) => {
    setError('');
    setBusy(true);
    try {
      const s = await api.startGame(gameType, diff);
      setSession(s);
      setResult(null);
      setStage('play');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const finish = useCallback(
    async (submission) => {
      setBusy(true);
      try {
        const r = await api.finishGame(session.sessionId, submission);
        if (!r.won) sfx.lose();
        else if (!r.reward) sfx.win();
        setResult(r);
        setPlayer(r.player);
        setStage('result');
      } catch (err) {
        setError(err.message);
        setStage('pick');
      } finally {
        setBusy(false);
      }
    },
    [session, setPlayer]
  );

  if (!game) {
    return (
      <div className="panel">
        <p>없는 게임이에요.</p>
        <button className="btn" type="button" onClick={() => go('/')}>
          처음으로
        </button>
      </div>
    );
  }

  const Game = COMPONENTS[gameType];

  return (
    <div className="game-page">
      <div className="game-head">
        <button className="btn btn-ghost btn-small" type="button" onClick={() => go('/')}>
          게임 목록
        </button>
        <h1>
          {GAME_ICONS[gameType]} {game.label}
        </h1>
      </div>

      {error && <p className="error">{error}</p>}

      {stage === 'pick' && (
        <div className="panel pick">
          <p>{game.description}</p>
          <h3>난이도</h3>
          <div className="diff-row">
            {Object.entries(meta.difficulties).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`diff diff-${key} ${difficulty === key ? 'on' : ''}`}
                onClick={() => setDifficulty(key)}
                aria-pressed={difficulty === key}
              >
                <b>{label}</b>
                <span>{DIFF_TEXT[gameType][key]}</span>
                <span className="diff-stars">{{ easy: '★', normal: '★★', hard: '★★★' }[key]} 카드 확률 업</span>
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-big" type="button" disabled={busy} onClick={() => start()}>
            {busy ? '준비 중…' : '게임 시작!'}
          </button>
        </div>
      )}

      {stage === 'play' && session && (
        <div className="panel play">
          <Game key={session.sessionId} payload={session.payload} difficulty={session.difficulty} onFinish={finish} meta={meta} />
          {busy && <div className="judging">결과를 확인하고 있어요…</div>}
        </div>
      )}

      {stage === 'result' && result && !result.won && (
        <div className="panel result lose">
          <div className="result-emoji">😢</div>
          <h2>아쉬워요!</h2>
          <p>{result.message}</p>
          <QuizReview review={result.review} />
          <div className="btn-row">
            <button className="btn btn-ghost" type="button" onClick={() => setStage('pick')}>
              난이도 바꾸기
            </button>
            <button className="btn btn-primary" type="button" onClick={() => start(session.difficulty)}>
              다시 도전!
            </button>
          </div>
        </div>
      )}

      {stage === 'result' && result?.won && (
        <div className="panel result win">
          <div className="result-emoji">🎉</div>
          <h2>성공!</h2>
          <p>{result.message}</p>
          <QuizReview review={result.review} />
          <div className="btn-row">
            <button className="btn btn-ghost" type="button" onClick={() => go('/collection')}>
              도감 펼치기
            </button>
            <button className="btn btn-primary" type="button" onClick={() => start(session.difficulty)}>
              한 판 더!
            </button>
          </div>
        </div>
      )}

      {stage === 'result' && result?.won && result.reward && !result.revealed && (
        <CardReveal
          reward={result.reward}
          achievements={result.achievements}
          onClose={() => setResult({ ...result, revealed: true })}
          onAgain={() => start(session.difficulty)}
          onDetail={() => {
            setResult({ ...result, revealed: true });
            setDetail(result.reward.card);
          }}
        />
      )}

      {detail && (
        <Modal onClose={() => setDetail(null)} label={`${detail.name} 이야기`}>
          <CardDetail card={detail} />
        </Modal>
      )}
    </div>
  );
}

function QuizReview({ review }) {
  if (!review) return null;
  return (
    <ol className="quiz-review">
      {review.map((r, i) => (
        <li key={i} className={r.correct ? 'ok' : 'no'}>
          {r.correct ? '⭕' : '❌'} {i + 1}번 정답: <b>{r.answer}</b>
        </li>
      ))}
    </ol>
  );
}
