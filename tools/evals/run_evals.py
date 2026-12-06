"""Run the golden tasks through the live Brain and grade the prompts with deterministic checks.

Usage:
  GEMINI_KEY=... python3 tools/evals/run_evals.py --url https://prompter-pro-ahamease.vercel.app [--provider gemini] [--model gemini-3.6-flash] [--quality fast|deep] [--only id1,id2]
  python3 tools/evals/run_evals.py --url http://localhost:8765 --mock      # checks the harness itself, no API calls

Keys are read from the environment (GEMINI_KEY, ANTHROPIC_KEY, OPENAI_KEY, OPENROUTER_KEY ...) and only placed in the
test browser's storage. Results go to tools/evals/results/<timestamp>.json and .md. Checks are deterministic; they show
whether a prompt is complete and specific, not whether it produces great output: pair them with human review.
"""
import argparse, asyncio, json, os, re, time
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).parent
CHECKS = {
    'delivered': lambda p, t: bool(p.strip()),
    'min_words': lambda p, t: len(p.split()) >= t['min_words'],
    'covers_essentials': lambda p, t: all(re.search(rx, p, re.I) for rx in t['must_include']),
    'no_placeholders': lambda p, t: not re.search(r'\[insert|\bTODO\b|lorem ipsum|\.\.\.\s*$|and so on\.?$', p, re.I | re.M),
    'no_internal_leak': lambda p, t: not re.search(r'BEGIN_|END_FINAL|confidence score|reasoning summary', p, re.I),
    'has_output_contract': lambda p, t: bool(re.search(r'output|deliver|format|return', p, re.I)),
}
MOCK_PLAN = json.dumps({"task": "x", "kind": "prompt", "domain": "x", "skills": [], "references": [], "structure": "medium", "technique_ids": ["outcome-first"], "depth": "standard", "context_needs": ["audience"], "needs_questions": False, "questions": []})

def mock_body(stage_text):
    return "data: " + json.dumps({"candidates": [{"content": {"parts": [{"text": stage_text}]}, "finishReason": "STOP"}]}) + "\n\n"

async def run_task(pg, task, timeout_s):
    await pg.evaluate("localStorage.removeItem('ahamease-chat')")
    await pg.goto(pg.url.split('#')[0]); await pg.wait_for_timeout(2000)
    t0 = time.time()
    await pg.fill('#brainHeroInput', task['request']); await pg.click('#brainComposer [type=submit]')
    try: await pg.wait_for_function("() => !document.body.classList.contains('brain-thinking') && document.querySelector('#thread .msg.is-assistant:not(.streaming)')", timeout=timeout_s * 1000)
    except Exception: return {'error': 'timeout', 'seconds': round(time.time() - t0)}
    msg = pg.locator('#thread .msg.is-assistant').last
    prompt = await msg.evaluate("e => e.querySelector('pre')?.innerText || ''")
    err = await msg.evaluate("e => e.classList.contains('error') ? e.innerText : ''")
    depth = await msg.evaluate("e => [...e.querySelectorAll('.how p')].map(p => p.textContent).find(t => t.startsWith('Depth')) || ''")
    return {'prompt': prompt, 'error': err, 'depth': depth, 'seconds': round(time.time() - t0), 'words': len(prompt.split())}

async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', required=True); ap.add_argument('--provider', default='gemini'); ap.add_argument('--model', default='')
    ap.add_argument('--quality', default='fast'); ap.add_argument('--only', default=''); ap.add_argument('--mock', action='store_true'); ap.add_argument('--timeout', type=int, default=420)
    a = ap.parse_args()
    tasks = json.load(open(HERE / 'golden.json'))
    if a.only: tasks = [t for t in tasks if t['id'] in a.only.split(',')]
    key = os.environ.get(f'{a.provider.upper()}_KEY', '')
    if not a.mock and not key: raise SystemExit(f'Set {a.provider.upper()}_KEY in the environment, or use --mock.')
    cfg = {'provider': a.provider, 'keys': {a.provider: key or 'mock'}, 'models': {a.provider: a.model} if a.model else {}}
    results = []
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        await pg.add_init_script(f"localStorage.setItem('ahamease-ai', JSON.stringify({json.dumps(cfg)})); localStorage.setItem('ahamease-quality', JSON.stringify('{a.quality}'))")
        if a.mock:
            async def route(r):
                body = r.request.post_data or ''
                if 'Content' not in r.request.url: return await r.fulfill(status=200, body='{"models":[]}', headers={'content-type': 'application/json'})
                req = re.search(r'USER: (.+)', body); words = ' '.join(['Audience, output format, lighting, composition, aspect ratio, shot, camera, second, runner, student, variation, length limit, tone, week, channel, kpi, budget, hook, test, behaviour, type hints, never, source, as of, market size, question, example, check, option, risk, assumption, column, cohort, chart, hypothesis, escalate, refund, kyc, timestamp, step, output, friendly, two, voice, word, text, face, contrast.'] * 30)
                txt = MOCK_PLAN if 'planning stage' in body else (f"BEGIN_TITLE\nMock\nEND_TITLE\nBEGIN_FINAL_OUTPUT\n{words}\nEND_FINAL_OUTPUT" if ('RUNTIME ADAPTER' in body or 'critic and refiner' in body) else 'REAL GOAL: x\nNORTH STAR: y')
                await r.fulfill(status=200, headers={'content-type': 'text/event-stream'}, body=mock_body(txt))
            await pg.route('**/generativelanguage.googleapis.com/**', route)
        await pg.goto(a.url); await pg.wait_for_timeout(2500)
        for t in tasks:
            r = await run_task(pg, t, a.timeout)
            p_ = r.get('prompt', '')
            r['checks'] = {k: (bool(f(p_, t)) if p_ else False) for k, f in CHECKS.items()}
            r['passed'] = sum(r['checks'].values()); r['total'] = len(CHECKS); r['id'] = t['id']
            results.append(r); print(f"{t['id']:<16} {r['passed']}/{r['total']}  {r.get('words', 0)} words  {r.get('seconds', 0)}s  {r.get('error', '')[:80]}")
        await b.close()
    passed = sum(r['passed'] for r in results); total = sum(r['total'] for r in results)
    stamp = time.strftime('%Y%m%d-%H%M%S'); out = HERE / 'results'; out.mkdir(exist_ok=True)
    meta = {'url': a.url, 'provider': a.provider, 'model': a.model, 'quality': a.quality, 'mock': a.mock, 'pass_rate': round(100 * passed / max(1, total), 1), 'checks': list(CHECKS)}
    json.dump({'meta': meta, 'results': results}, open(out / f'{stamp}.json', 'w'), indent=1)
    lines = [f"# Eval run {stamp}", '', f"Pass rate: {meta['pass_rate']}% of {total} checks ({'mock run: harness check only' if a.mock else a.provider + ' ' + (a.model or 'default model') + ', ' + a.quality})", '', '| Task | Checks | Words | Seconds | Failed checks |', '|---|---|---|---|---|']
    lines += [f"| {r['id']} | {r['passed']}/{r['total']} | {r.get('words', 0)} | {r.get('seconds', 0)} | {', '.join(k for k, v in r['checks'].items() if not v) or 'none'} |" for r in results]
    (out / f'{stamp}.md').write_text('\n'.join(lines) + '\n')
    print(f"\nPass rate {meta['pass_rate']}%  ->  {out / (stamp + '.md')}")

asyncio.run(main())
