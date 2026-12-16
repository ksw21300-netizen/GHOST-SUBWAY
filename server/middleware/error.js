// 에러에 상태 코드를 붙여 던질 때 사용: throw httpError(400, '메시지')
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export function notFound(_req, res) {
  res.status(404).json({ message: '없는 주소예요.' });
}

// 요청 본문 읽기 오류(express.json)는 영어 내부 문구라서 한국어 고정 문구로 바꿔요
const BODY_ERRORS = {
  'entity.parse.failed': [400, '요청 형식이 올바르지 않아요.'],
  'entity.too.large': [413, '보낸 내용이 너무 커요.'],
};

// 오류 응답 형식을 { message } 로 통일. Express 오류 처리기는 인자 4개가 있어야 해요.
export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || '';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = '잘못된 ID 형식이에요.';
  } else if (err.code === 11000) {
    status = 409;
    message = Object.keys(err.keyValue || {})[0] === 'email' ? '이미 가입된 이메일이에요.' : '이미 있는 값이에요.';
  } else if (err.type) {
    [status, message] = BODY_ERRORS[err.type] || [status >= 500 ? 400 : status, '요청을 처리할 수 없어요.'];
  }

  if (status >= 500) {
    console.error(err);
    message = '서버에 문제가 생겼어요. 잠시 뒤에 다시 해 주세요.'; // 내부 오류 내용은 밖으로 내보내지 않아요
  }
  res.status(status).json({ message });
}
