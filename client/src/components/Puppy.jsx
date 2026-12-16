// 보드게임 말: 받침대 위 실사 강아지 피규어 네 마리 (assets/pieces, 힉스필드).
//   나 = 포메라니안, 공격형 뽀뽀 = 황금색 포메라니안, 신중형 타니 = 블랙탄 포메라니안, 돌격형 설이 = 말티즈
// head 를 켜면 얼굴만 동그랗게 잘라 보여 줘요 (선수 카드·말풍선). 테두리 색이 그 플레이어의 색이에요.
import { BREEDS } from '../game/breeds.js';
import POM from '../assets/pieces/pomeranian.webp';
import GOLD from '../assets/pieces/pomGold.webp';
import TAN from '../assets/pieces/pomBlackTan.webp';
import MAL from '../assets/pieces/maltese.webp';

export { BREEDS, breedOf } from '../game/breeds.js';
export const PIECE_IMG = { pomeranian: POM, pomGold: GOLD, pomBlackTan: TAN, maltese: MAL };

export default function Puppy({ breed = 'pomeranian', color = '#ff2e88', size = 64, head = false, label }) {
  const src = PIECE_IMG[breed] || POM;
  const a11y = { role: label ? 'img' : undefined, 'aria-label': label || (BREEDS[breed]?.name), 'aria-hidden': label ? undefined : 'true' };
  if (head) {
    return (
      <span className="puppy puppy-head" style={{ width: size, height: size, '--pc': color }} {...a11y}>
        <img src={src} alt="" draggable="false" />
      </span>
    );
  }
  return (
    <span className="puppy puppy-real" style={{ width: size, height: size * (76 / 64), '--pc': color }} {...a11y}>
      <i className="pr-ring" /><img src={src} alt="" draggable="false" />
    </span>
  );
}
