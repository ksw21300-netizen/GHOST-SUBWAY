// 사냥할 때 보여 줄 귀신 모습: 자기 그림이 있으면 그 그림, 없으면 무리마다 정한 귀신 모습
const FACES = {
  ghost: '👻',
  dokkaebi: '🔥',
  fox: '🦊',
  tiger: '🐯',
  beast: '🐺',
  dark: '👤',
  bird: '🦅',
  dragon: '🐉',
  snake: '🐍',
  sea: '🦑',
  plague: '🌪️',
  underworld: '👻',
  legend: '👻',
  modern: '👻'
};

export function ghostFace(ghost) {
  return ghost?.emoji || FACES[ghost?.category] || '👻';
}
