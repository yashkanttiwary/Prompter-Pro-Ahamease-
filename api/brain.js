// Ahamease Brain: server route that proxies Gemini streaming using the owner's key.
// The key lives only in the Vercel environment variable GEMINI_API_KEY and never reaches the browser.
// GET  /api/brain  -> { serverKey: boolean, model }
// POST /api/brain  -> text/event-stream relayed from Gemini streamGenerateContent

const MODEL_DEFAULT = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const ALLOWED_MODELS = new Set(['gemini-3.8-flash', 'gemini-3.5-flash-lite', MODEL_DEFAULT]);
const MAX_BODY = 220_000;          // characters of JSON accepted per request
const WINDOW_MS = 10 * 60 * 1000;  // rate-limit window
const MAX_PER_WINDOW = Number(process.env.BRAIN_RATE_LIMIT || 12);
const hits = new Map();            // best-effort, per server instance

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > MAX_BODY) throw new Error('too_large'); }
  return JSON.parse(raw || '{}');
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

module.exports = async function handler(req, res) {
  const key = process.env.GEMINI_API_KEY;
  if (req.method === 'GET') return send(res, 200, { serverKey: Boolean(key), model: MODEL_DEFAULT });
  if (req.method !== 'POST') return send(res, 405, { error: 'Use GET or POST.' });
  if (!key) return send(res, 503, { error: 'The site owner has not configured a Gemini key. Add your own key in Brain settings.' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (limited(ip)) return send(res, 429, { error: `Limit reached: ${MAX_PER_WINDOW} requests per 10 minutes. Wait a few minutes, or add your own Gemini key in Brain settings.` });

  let body;
  try { body = await readBody(req); } catch (e) {
    return send(res, e.message === 'too_large' ? 413 : 400, { error: e.message === 'too_large' ? 'Request too large.' : 'Invalid JSON.' });
  }
  const { system, contents } = body || {};
  const model = ALLOWED_MODELS.has(body?.model) ? body.model : MODEL_DEFAULT;
  if (typeof system !== 'string' || !Array.isArray(contents) || !contents.length || contents.length > 40) {
    return send(res, 400, { error: 'Expected { system, contents[] }.' });
  }
  const clean = contents.map(c => ({
    role: c.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(c?.parts?.[0]?.text || '').slice(0, 60_000) }]
  }));

  let upstream;
  try {
    upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system.slice(0, 120_000) }] }, contents: clean })
    });
  } catch {
    return send(res, 502, { error: 'Could not reach the Gemini API. Try again.' });
  }
  if (!upstream.ok || !upstream.body) {
    let detail = '';
    try { detail = (await upstream.json())?.error?.message || ''; } catch { /* ignore */ }
    const status = upstream.status === 429 ? 429 : 502;
    return send(res, status, { error: upstream.status === 429 ? 'Gemini rate limit reached. Wait a moment and try again.' : `Gemini returned an error${detail ? ': ' + detail : ''}.` });
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Accel-Buffering', 'no');
  const reader = upstream.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
  } catch { /* client disconnected */ }
  res.end();
};
