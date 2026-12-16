import { Router } from 'express';
import { httpError } from '../services/games.js';
import { getCreatureMap } from '../services/creatureStore.js';
import { buildNarrationPrompt, cleanNarration, readNarrationRequest } from '../services/narrator.js';
import { dailyCap, rateLimit } from '../middleware/security.js';

// AI 무당: ANTHROPIC_API_KEY가 있으면 Claude가 원귀 장면 한마디를 지어요. 없으면 503 → 웹이 기본 문장을 써요.
const router = Router();
// AI 호출은 돈이 들어요: IP당 1분에 20번, 서버 전체 하루 AI_DAILY_LIMIT번(기본 2000)
const perIp = rateLimit({ windowMs: 60_000, max: Number(process.env.AI_PER_MIN) || 20, message: '잠시 뒤에 다시' });
const perDay = dailyCap(Number(process.env.AI_DAILY_LIMIT ?? 2000), '오늘 AI 이야기꾼이 쉬어요');
const needKey = (_req, _res, next) => next(process.env.ANTHROPIC_API_KEY ? undefined : httpError(503, 'AI 키가 없어요'));

// 요청 검사: 원귀 코드만 받고, 설명은 서버 도감에서 찾아요 (하루 상한을 쓰기 전에 검사해서 잘못된 요청이 상한을 깎지 않게)
async function validate(req, _res, next) {
  try {
    const map = await getCreatureMap();
    const parsed = readNarrationRequest(req.body, (code) => map.get(code));
    if (!parsed) throw httpError(400, '없는 원귀예요.');
    req.narration = parsed;
    next();
  } catch (err) {
    next(err);
  }
}

router.post('/narrate', needKey, perIp, validate, perDay, async (req, res, next) => {
  try {
    const key = process.env.ANTHROPIC_API_KEY;
    const prompt = buildNarrationPrompt(req.narration);
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: 220, system: prompt.system, messages: [{ role: 'user', content: prompt.user }] }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw httpError(502, 'AI 응답 실패');
    const j = await r.json();
    const text = cleanNarration((j.content || []).map((c) => c.text || '').join(''));
    if (!text) throw httpError(502, '빈 응답');
    res.json({ text, by: 'ai' });
  } catch (err) {
    // 시간 초과는 504 로 (웹은 어떤 오류든 기본 문장으로 바꿔 보여 줘요)
    if (err?.name === 'TimeoutError') return next(httpError(504, 'AI 응답이 늦어요'));
    next(err);
  }
});

export default router;
