import { useRef, useState } from 'react';
import CardArt, { SCENE } from '../components/CardArt.jsx';
import { sfx } from '../utils/sound.js';

/**
 * 그림 조각 맞추기: 조각 두 개를 차례로 누르면 자리가 바뀝니다.
 * 그림을 완성하면 그림 속 요괴가 카드로 나옵니다.
 */
export default function PuzzleGame({ payload, difficulty, onFinish, meta }) {
  const { size, art } = payload;
  const [tiles, setTiles] = useState(payload.tiles);
  const [selected, setSelected] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const swaps = useRef([]);
  const done = useRef(false);

  const cat = meta?.categories?.[art.category] || {};
  const artProps = { emoji: art.emoji || cat.emoji || '❓', category: art.category, rarity: art.rarity, color: cat.color, categoryEmoji: cat.emoji };
  const piece = SCENE / size;
  const correct = tiles.filter((t, pos) => t === pos).length;

  const handleClick = (pos) => {
    if (done.current) return;
    sfx.tap();
    if (selected === null) return setSelected(pos);
    if (selected === pos) return setSelected(null);

    const next = [...tiles];
    [next[selected], next[pos]] = [next[pos], next[selected]];
    swaps.current.push([selected, pos]);
    setTiles(next);
    setSelected(null);

    if (next[pos] === pos || next[selected] === selected) setTimeout(() => sfx.match(), 60);
    if (next.every((t, p) => t === p)) {
      done.current = true;
      setTimeout(() => onFinish({ swaps: swaps.current }), 700);
    }
  };

  return (
    <div className="puzzle-wrap">
      <div className="game-status">
        <span>제자리 조각 {correct} / {tiles.length}</span>
        <span>바꾼 횟수 {swaps.current.length}</span>
        <button className="btn btn-small" type="button" onClick={() => setShowPreview((v) => !v)}>
          {showPreview ? '미리보기 닫기' : '완성 그림 보기'}
        </button>
      </div>

      <div className="puzzle-area">
        <div
          className={`puzzle ${done.current ? 'solved' : ''}`}
          style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
          role="grid"
          aria-label="그림 퍼즐"
        >
          {tiles.map((tile, pos) => {
            const x = (tile % size) * piece;
            const y = Math.floor(tile / size) * piece;
            const inPlace = tile === pos;
            return (
              <button
                key={pos}
                type="button"
                className={`tile ${selected === pos ? 'selected' : ''} ${inPlace && difficulty === 'easy' ? 'in-place' : ''}`}
                onClick={() => handleClick(pos)}
                aria-label={`${pos + 1}번 칸${inPlace ? ', 제자리' : ''}`}
              >
                <CardArt {...artProps} viewBox={`${x} ${y} ${piece} ${piece}`} />
              </button>
            );
          })}
        </div>
        {showPreview && (
          <div className="puzzle-preview">
            <CardArt {...artProps} />
            <span>완성하면 이 그림이 돼요</span>
          </div>
        )}
      </div>
      <p className="game-help">조각 하나를 누르고, 바꾸고 싶은 다른 조각을 누르세요. 그림 속 주인공은 완성해야 알 수 있어요!</p>
    </div>
  );
}
