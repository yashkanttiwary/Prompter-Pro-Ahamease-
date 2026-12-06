// Ahamease Brain server route: multi-provider streaming.
// - Owner keys from Vercel env (GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, OPENROUTER_API_KEY, ...)
//   let visitors generate without their own key (rate limited).
// - Relay mode: a visitor's own key for providers that block browser calls (OpenAI, Groq, ...).
//   The key is forwarded for that single request and never stored or logged.
// Output is a unified stream: "data: {\"t\":\"text\"}" lines, then "data: [DONE]".

const PROVIDERS = {
  gemini:     { kind: 'gemini',    env: 'GEMINI_API_KEY',     model: 'gemini-3.8-flash' },
  openai:     { kind: 'openai',    env: 'OPENAI_API_KEY',     model: 'gpt-5.6-sol',      base: 'https://api.openai.com/v1' },
  anthropic:  { kind: 'anthropic', env: 'ANTHROPIC_API_KEY',  model: 'claude-sonnet-5-5' },
  openrouter: { kind: 'openai',    env: 'OPENROUTER_API_KEY', model: 'openrouter/auto',  base: 'https://openrouter.ai/api/v1' },
  groq:       { kind: 'openai',    env: 'GROQ_API_KEY',       model: '',                 base: 'https://api.groq.com/openai/v1' },
  deepseek:   { kind: 'openai',    env: 'DEEPSEEK_API_KEY',   model: 'deepseek-chat',    base: 'https://api.deepseek.com/v1' },
  mistral:    { kind: 'openai',    env: 'MISTRAL_API_KEY',    model: 'mistral-large-latest', base: 'https://api.mistral.ai/v1' },
  xai:        { kind: 'openai',    env: 'XAI_API_KEY',        model: '',                 base: 'https://api.x.ai/v1' },
  together:   { kind: 'openai',    env: 'TOGETHER_API_KEY',   model: '',                 base: 'https://api.together.xyz/v1' }
};
const MAX_BODY = 260_000;
const WINDOW_MS = 10 * 60 * 1000;
const OWNER_LIMIT = Number(process.env.BRAIN_RATE_LIMIT || 12);
const RELAY_LIMIT = 60;
function sameOrigin(req) {
  const origin = req.headers.origin; if (!origin) return false;
  let host; try { host = new URL(origin).host; } catch { return false; }
  const own = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  return host === own || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || /^prompter-pro-ahamease[a-z0-9-]*\.vercel\.app$/.test(host);
}
const hits = new Map();

function limited(bucket, max) {
  const now = Date.now();
  const list = (hits.get(bucket) || []).filter(t => now - t < WINDOW_MS);
  if (list.length >= max) { hits.set(bucket, list); return true; }
  list.push(now); hits.set(bucket, list);
  if (hits.size > 5000) hits.clear();
  return false;
}
function json(res, status, obj) {
  res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > MAX_BODY) throw new Error('too_large'); }
  return JSON.parse(raw || '{}');
}
function configured() {
  return Object.entries(PROVIDERS).filter(([, p]) => process.env[p.env]).map(([id, p]) => ({ id, model: process.env[p.env.replace('_API_KEY', '_MODEL')] || p.model }));
}

function upstreamRequest(id, key, model, system, messages) {
  const p = PROVIDERS[id];
  if (p.kind === 'gemini') {
    return [`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })) })
    }];
  }
  if (p.kind === 'anthropic') {
    return ['https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 32000, stream: true, system, messages })
    }];
  }
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
  if (id === 'openrouter') { headers['HTTP-Referer'] = 'https://prompter-pro-ahamease.vercel.app'; headers['X-Title'] = 'Ahamease Brain'; }
  return [`${p.base}/chat/completions`, { method: 'POST', headers, body: JSON.stringify({ model, stream: true, messages: [{ role: 'system', content: system }, ...messages] }) }];
}
function extract(kind, j) {
  if (kind === 'gemini') return (j.candidates?.[0]?.content?.parts || []).filter(x => x.text && !x.thought).map(x => x.text).join('');
  if (kind === 'anthropic') return j.type === 'content_block_delta' && j.delta?.type === 'text_delta' ? j.delta.text : '';
  return j.choices?.[0]?.delta?.content || '';
}

async function listModels(id, key) {
  const p = PROVIDERS[id];
  if (p.kind === 'gemini') {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || `HTTP ${r.status}`);
    return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  }
  if (p.kind === 'anthropic') {
    const r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || `HTTP ${r.status}`);
    return (j.data || []).map(m => m.id);
  }
  const r = await fetch(`${p.base}/models`, { headers: { Authorization: `Bearer ${key}` } });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || j.message || `HTTP ${r.status}`);
  return (j.data || []).map(m => m.id).sort();
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') return json(res, 200, { providers: configured(), serverKey: configured().length > 0 });
  if (req.method !== 'POST') return json(res, 405, { error: 'Use GET or POST.' });
  // only this site's own pages may use the relay (browsers always send Origin on POST); blocks other websites using it as a free proxy
  if (!sameOrigin(req)) return json(res, 403, { error: 'This endpoint only serves the Ahamease site.' });

  let body;
  try { body = await readBody(req); } catch (e) { return json(res, e.message === 'too_large' ? 413 : 400, { error: e.message === 'too_large' ? 'Request too large.' : 'Invalid JSON.' }); }
  const id = body.provider;
  if (!PROVIDERS[id]) return json(res, 400, { error: 'Unknown provider. Custom endpoints are called directly from your browser.' });
  const p = PROVIDERS[id];
  const userKey = typeof body.userKey === 'string' && body.userKey.trim() ? body.userKey.trim() : '';
  const key = userKey || process.env[p.env];
  if (!key) return json(res, 503, { error: `No key for ${id}. Add your key in Settings.` });
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (limited(`${userKey ? 'relay' : 'owner'}:${ip}`, userKey ? RELAY_LIMIT : OWNER_LIMIT)) {
    return json(res, 429, { error: userKey ? 'Too many requests. Wait a few minutes.' : `Shared limit reached (${OWNER_LIMIT} per 10 minutes). Add your own key in Settings, or wait a few minutes.` });
  }

  if (body.action === 'research') {
    const model = String(body.model || process.env[p.env.replace('_API_KEY', '_MODEL')] || p.model || '').slice(0, 120);
    const sys = String(body.system || '').slice(0, 4000), q = String(body.query || '').slice(0, 8000);
    try {
      let text = '', sources = [];
      if (p.kind === 'gemini') {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: sys + '\n\n' + q }] }], tools: [{ google_search: {} }] }) });
        const j = await r.json(); if (!r.ok) return json(res, r.status === 429 ? 429 : 502, { error: j.error?.message || `HTTP ${r.status}`, upstreamStatus: r.status });
        const c = j.candidates?.[0] || {};
        text = (c.content?.parts || []).map(x => x.text || '').join('');
        sources = (c.groundingMetadata?.groundingChunks || []).map(g => ({ url: g.web?.uri, title: g.web?.title }));
      } else if (p.kind === 'anthropic') {
        const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model, max_tokens: 3000, system: sys, messages: [{ role: 'user', content: q }], tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }] }) });
        const j = await r.json(); if (!r.ok) return json(res, r.status === 429 ? 429 : 502, { error: j.error?.message || `HTTP ${r.status}`, upstreamStatus: r.status });
        const blocks = j.content || [];
        text = blocks.filter(b => b.type === 'text').map(b => b.text).join('');
        sources = blocks.filter(b => b.type === 'web_search_tool_result' && Array.isArray(b.content)).flatMap(b => b.content.map(x => ({ url: x.url, title: x.title })));
      } else if (id === 'openrouter') {
        const r = await fetch(`${p.base}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, 'HTTP-Referer': 'https://prompter-pro-ahamease.vercel.app', 'X-Title': 'Ahamease Brain' }, body: JSON.stringify({ model, messages: [{ role: 'system', content: sys }, { role: 'user', content: q }], tools: [{ type: 'openrouter:web_search' }] }) });
        const j = await r.json(); if (!r.ok) return json(res, r.status === 429 ? 429 : 502, { error: j.error?.message || `HTTP ${r.status}`, upstreamStatus: r.status });
        const m = j.choices?.[0]?.message || {};
        text = m.content || '';
        sources = (m.annotations || []).filter(x => x.type === 'url_citation').map(x => ({ url: x.url_citation?.url, title: x.url_citation?.title }));
      } else return json(res, 400, { error: 'Web research is not available for this provider.' });
      return json(res, 200, { text, sources: sources.filter(x => x.url).slice(0, 10) });
    } catch { return json(res, 502, { error: 'Web research failed. Try again.' }); }
  }

  if (body.action === 'models') {
    try { return json(res, 200, { models: await listModels(id, key) }); }
    catch (e) { return json(res, 502, { error: e.message || 'Could not load models.' }); }
  }

  const model = String(body.model || process.env[p.env.replace('_API_KEY', '_MODEL')] || p.model || '').slice(0, 120);
  if (!model) return json(res, 400, { error: 'Choose a model in Settings.' });
  const { system } = body; const messages = Array.isArray(body.messages) ? body.messages : [];
  if (typeof system !== 'string' || !messages.length || messages.length > 40) return json(res, 400, { error: 'Expected { system, messages[] }.' });
  const clean = messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 80_000) }));

  let up;
  try {
    const [url, init] = upstreamRequest(id, key, model, system.slice(0, 160_000), clean); up = await fetch(url, init);
    // some models (agents, Gemma) reject a system instruction: resend with it folded into the first user turn
    if (up.status === 400 && p.kind === 'gemini') {
      const peek = await up.clone().text().catch(() => '');
      if (/(developer instruction|system instruction|system_instruction|systeminstruction).{0,40}(not (enabled|supported|allowed)|unsupported)/i.test(peek)) {
        const folded = [{ role: 'user', content: `<system_instructions>\n${system.slice(0, 160_000)}\n</system_instructions>\n\nFollow the system instructions above for this whole conversation.\n\n${clean[0].content}` }, ...clean.slice(1)];
        const [url2, init2] = upstreamRequest(id, key, model, '', folded);
        const body2 = JSON.parse(init2.body); delete body2.systemInstruction; init2.body = JSON.stringify(body2);
        up = await fetch(url2, init2);
      }
    }
  } catch { return json(res, 502, { error: `Could not reach ${id}. Try again.` }); }
  if (!up.ok || !up.body) {
    let detail = ''; try { const j = await up.json(); detail = j.error?.message || j.message || ''; } catch { /* ignore */ }
    return json(res, up.status === 429 ? 429 : up.status === 401 || up.status === 403 ? 401 : 502, { error: detail || `${id} returned ${up.status}`, upstreamStatus: up.status });
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Accel-Buffering', 'no');
  const reader = up.body.getReader(), dec = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim(); if (!data || data === '[DONE]') continue;
        let j; try { j = JSON.parse(data); } catch { continue; }
        if (j.error) { res.write(`data: ${JSON.stringify({ error: j.error.message || 'Provider error' })}\n\n`); continue; }
        const t = extract(p.kind, j); if (t) res.write(`data: ${JSON.stringify({ t })}\n\n`);
        const fin = j.candidates?.[0]?.finishReason === 'MAX_TOKENS' || (j.type === 'message_delta' && j.delta?.stop_reason === 'max_tokens') || j.choices?.[0]?.finish_reason === 'length';
        if (fin) res.write(`data: ${JSON.stringify({ finish: 'length' })}\n\n`);
      }
    }
  } catch { /* client gone */ }
  res.write('data: [DONE]\n\n'); res.end();
};
