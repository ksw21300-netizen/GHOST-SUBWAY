// 별명 정리: 제어문자·꺾쇠를 빼고 20자로 자릅니다
export function cleanName(raw) {
  const name = String(raw || '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
  return name || '익명 퇴마사';
}
