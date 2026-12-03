import { useState } from 'react';
import { sfx } from '../utils/sound.js';

/** 누구일까? 퀴즈: 설명을 읽고 어떤 존재인지 고릅니다. 정답은 서버만 알고 있어요. */
export default function QuizGame({ payload, onFinish, meta }) {
  const { questions, pass } = payload;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);

  const q = questions[index];
  const hintCat = q.hint ? meta?.categories?.[q.hint.category] : null;

  const choose = (choice) => {
    if (picked !== null) return;
    sfx.tap();
    setPicked(choice);
    const next = [...answers, choice];
    setTimeout(() => {
      setAnswers(next);
      setPicked(null);
      if (index + 1 < questions.length) setIndex(index + 1);
      else onFinish({ answers: next });
    }, 450);
  };

  return (
    <div className="quiz">
      <div className="game-status">
        <span>
          {index + 1} / {questions.length} 문제
        </span>
        <span>{pass}문제 이상 맞히면 성공!</span>
      </div>
      <div className="quiz-progress">
        {questions.map((_, i) => (
          <span key={i} className={i < index ? 'done' : i === index ? 'now' : ''} />
        ))}
      </div>
      <div className="quiz-card">
        <p className="quiz-q">나는 누구일까요?</p>
        <p className="quiz-clue">“{q.clue}”</p>
        {hintCat && (
          <p className="quiz-hint">
            힌트: {hintCat.emoji} {hintCat.label} 무리에 속해요
          </p>
        )}
      </div>
      <div className="quiz-choices">
        {q.choices.map((name, i) => (
          <button
            key={`${index}-${i}`}
            type="button"
            className={`btn quiz-choice ${picked === i ? 'picked' : ''}`}
            onClick={() => choose(i)}
          >
            <span className="choice-num">{i + 1}</span> {name}
          </button>
        ))}
      </div>
    </div>
  );
}
