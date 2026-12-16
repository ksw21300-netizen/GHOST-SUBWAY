import { httpError } from '../middleware/error.js';
import { GHOST_BY_CODE } from '../services/ghosts.js';
import { buildNarrationPrompt, cleanNarration, readNarrationRequest } from '../services/narrator.js';

// AI 무당: ANTHROPIC_API_KEY 가 있으면 Claude 가 원귀 장면 한마디를 지어요. 없으면 503 → 화면이 기본 문장을 써요.
export function needKey(_req, _res, next) {
  next(process.env.ANTHROPIC_API_KEY ? undefined : httpError(503, 'AI 키가 없어요'));
}

// 요청 검사: 원귀 코드만 받고, 설명은 서버 도감에서 찾아요 (하루 상한을 쓰기 전에 검사해서 잘못된 요청이 상한을 깎지 않게)
export function validateNarration(req, _res, next) {
  const parsed = readNarrationRequest(req.body, (code) => GHOST_BY_CODE.get(code));
  if (!parsed) return next(httpError(400, '없는 원귀예요.'));
  req.narration = parsed;
  next();
}

export async function narrate(req, res) {
  const prompt = buildNarrationPrompt(req.narration);
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 220, system: prompt.system, messages: [{ role: 'user', content: prompt.user }] }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    // 시간 초과는 504 로 (화면은 어떤 오류든 기본 문장으로 바꿔 보여 줘요)
    throw err?.name === 'TimeoutError' ? httpError(504, 'AI 응답이 늦어요') : httpError(502, 'AI 응답 실패');
  }
  if (!r.ok) throw httpError(502, 'AI 응답 실패');
  const j = await r.json();
  const text = cleanNarration((j.content || []).map((c) => c.text || '').join(''));
  if (!text) throw httpError(502, '빈 응답');
  res.json({ text, by: 'ai' });
}
