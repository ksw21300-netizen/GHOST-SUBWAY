// 목록·화면 공통 상태: 불러오는 중 / 오류 / 비어 있음
export function Loading({ text = '불러오는 중…' }) {
  return <p className="status status-loading" role="status">{text}</p>;
}
export function ErrorBox({ message, onRetry }) {
  return <div className="status status-error" role="alert"><p>{message}</p>{onRetry && <button type="button" className="btn btn-ghost btn-small" onClick={onRetry}>다시 시도</button>}</div>;
}
export function Empty({ text }) {
  return <p className="status status-empty">{text}</p>;
}
