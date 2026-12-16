import { useState } from 'react';
import { sfx } from '../utils/sound.js';

/**
 * 그림자 맞히기: 까만 그림자만 보고 어떤 요괴인지 고릅니다.
 * 답을 고르면 그림자가 걷히며 진짜 모습이 나타나요. (맞았는지는 마지막에 서버가 알려 줍니다)
 */
export default function ShadowGame({ payload, onFinish, meta }) {
  const { questions, pass } = payload;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);

  const q = questions[index];
  const cat = meta?.categories?.[q.art.category] || {};
  const revealed = picked !== null;

  const choose = (i) => {
    if (revealed) return;
    sfx.reveal();
    setPicked(i);
    const next = [...answers, i];
    setTimeout(() => {
      setAnswers(next);
      setPicked(null);
      if (index + 1 < questions.length) setIndex(index + 1);
      else onFinish({ answers: next });
    }, 1300);
  };

  return (
    <div className="shadow-game">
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

      <div className={`shadow-stage ${revealed ? 'revealed' : ''}`} style={{ '--cat': cat.color }}>
        <span className="shadow-moon" aria-hidden="true" />
        <span className="shadow-figure" key={index} aria-label={revealed ? '진짜 모습' : '그림자'}>
          {q.art.emoji}
        </span>
        <p className="shadow-caption">{revealed ? '짠! 이런 모습이었어요' : '이 그림자의 주인은 누구일까요?'}</p>
      </div>

      <div className="quiz-choices">
        {q.choices.map((name, i) => (
          <button
            key={`${index}-${i}`}
            type="button"
            className={`btn quiz-choice ${picked === i ? 'picked' : ''}`}
            onClick={() => choose(i)}
            disabled={revealed && picked !== i}
          >
            <span className="choice-num">{i + 1}</span> {name}
          </button>
        ))}
      </div>
      <p className="game-help">힌트: 도감에서 본 그림을 떠올려 보세요. 이름 뜻에 모양이 숨어 있기도 해요!</p>
    </div>
  );
}
