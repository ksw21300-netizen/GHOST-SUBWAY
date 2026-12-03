export async function load(url, context, next) {
  if (url.endsWith('.json')) { const r = await next(url, { ...context, importAttributes: { type: 'json' } }); return r; }
  return next(url, context);
}
