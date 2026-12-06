'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
  };
  const ICON = {
    star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>'
  };
  const SRC_CLASS = { 'Original file': 'src-orig', 'Recovered text': 'src-recov', 'Reconstructed': 'src-recon', 'AI-generated': 'src-ai' };
  const PAGE = 40;

  let prompts = [], byId = new Map(), fullText = null;
  const bodies = new Map();
  let favorites = new Set(store.get('ahamease-favorites', []));
  let origin = 'all', category = 'All prompts', limit = PAGE;
  let selected = null, view = 'elevated', fillValues = {}, returnFocus = null, toastTimer;

  /* ---------- Ahamease ambient field: mouse-reactive gradients, orb light, click ripple ---------- */
  const grid = document.querySelector('.grid-overlay');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  addEventListener('pointermove', e => {
    if (reduce || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = document.documentElement.style;
      r.setProperty('--bg-mouse-x-norm', (e.clientX / innerWidth).toFixed(3));
      r.setProperty('--bg-mouse-y-norm', (e.clientY / innerHeight).toFixed(3));
      const orb = document.querySelector('.hero-orb');
      if (orb) {
        const b = orb.getBoundingClientRect();
        orb.style.setProperty('--mouse-x', ((e.clientX - b.left) / b.width * 100).toFixed(1) + '%');
        orb.style.setProperty('--mouse-y', ((e.clientY - b.top) / b.height * 100).toFixed(1) + '%');
      }
    });
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (reduce || e.target.closest('dialog,button,select,input,textarea,a')) return;
    grid.classList.remove('ripple-active'); void grid.offsetWidth; grid.classList.add('ripple-active');
  });

  /* scroll reveal */
  const io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function reveal(scope) {
    if (!io) return;
    let n = 0;
    for (const el of scope.querySelectorAll('.row:not(.reveal), .family-head:not(.reveal)')) {
      el.classList.add('reveal'); el.style.setProperty('--d', Math.min(n++ % 8, 7) * 45 + 'ms'); io.observe(el);
    }
  }
  if (io) for (const el of document.querySelectorAll('.method, .sidebar, .toolbar')) { el.classList.add('reveal'); io.observe(el); }

  function notify(msg, ms = 2400) {
    const t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }

  /* ---------- data ---------- */
  async function load() {
    try {
      const res = await fetch('/data/catalog.json');
      if (!res.ok) throw new Error(res.status);
      prompts = await res.json();
    } catch {
      $('heroSub').textContent = 'The library could not load. Check your connection and refresh the page.';
      return;
    }
    for (const g of store.get('ahamease-my-prompts', [])) { prompts.push(g); bodies.set(g.id, { body: g.text, elevated: g.text }); }
    try {
      const skills = await (await fetch('/data/skills/index.json')).json();
      for (const k of skills) prompts.push({
        id: 's:' + k.id, file: k.file, title: k.name, category: 'Brain skills', family: 'Brain skills', desc: k.description, mission: k.description,
        status: 'Brain skill', source: 'Ahamease Brain skill library', version: 'v1', kind: 'Skill', role: 'Expert playbook', state: 'Skill',
        tags: k.triggers.slice(0, 12), origin: 'skill', inputs: [], changes: [], words: k.words, ewords: k.words,
        score: { original: 0, elevated: 0, originalDetail: [], elevatedDetail: [] }
      });
    } catch { /* skills optional */ }
    try {
      const techs = await loadTechniquesOnce();
      for (const t of techs) {
        const text = `# ${t.name}\n\nCategory: ${t.cat}\n\n## What it is\n${t.what}\n\n## Use it when\n${t.use}\n\n## Avoid it when\n${t.avoid}\n\n## How to apply\n${t.how}\n\n## Evidence\n${t.ev}\n\n## Most useful for\n${t.dom.join(', ')}\n`;
        prompts.push({
          id: 't:' + t.id, title: t.name, category: 'Prompt techniques', family: 'Technique: ' + t.cat, desc: t.what, mission: t.what,
          status: 'Technique', source: t.ev, version: t.cat, kind: 'Technique', role: t.cat, state: 'Technique',
          tags: t.dom, origin: 'technique', inputs: [], changes: [], words: text.split(/\s+/).length, ewords: text.split(/\s+/).length,
          score: { original: 0, elevated: 0, originalDetail: [], elevatedDetail: [] }, techText: text, techEv: t.ev
        });
        bodies.set('t:' + t.id, { body: text, elevated: text });
      }
    } catch { /* techniques optional */ }
    for (const p of prompts) {
      p.meta = [p.title, p.family, p.category, p.desc, p.mission, p.version, p.role, p.state, p.status, ...(p.tags || [])].join(' ').toLowerCase();
      byId.set(p.id, p);
    }
    const lib = prompts.filter(p => p.origin !== 'mine' && p.origin !== 'skill' && p.origin !== 'technique');
    const avgO = Math.round(avg(lib.map(p => p.score.original)));
    const avgE = Math.round(avg(lib.map(p => p.score.elevated)));
    const fams = new Set(lib.map(p => p.family)).size;
    $('heroSub').innerHTML = `<b>${lib.length} prompts</b> across ${fams} families. Each one has your original and an Elevated edition; structure scores rise from an average of <b>${avgO}</b> to <b>${avgE}</b>.`;
    buildFilters(); render(); openFromHash();
    document.dispatchEvent(new CustomEvent('aha:ready'));
    // the full-text index (1.8 MB) loads only when someone searches or uses the Brain
    $('search').addEventListener('focus', loadFullText, { once: true });
    $('search').addEventListener('input', loadFullText, { once: true });
  }
  let fullTextP = null, techP = null;
  function loadFullText() {
    if (!fullTextP) fullTextP = fetch('/data/search.json').then(r => r.ok ? r.json() : null).then(d => { if (d) { fullText = d; if ($('search').value.trim()) render(); } return fullText; }).catch(() => { fullTextP = null; return fullText; });
    return fullTextP;
  }
  // one shared download of the technique library for the library list and the Brain
  function loadTechniquesOnce() {
    if (!techP) techP = fetch('/data/techniques.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { techP = null; throw e; });
    return techP;
  }
  const avg = a => a.reduce((s, x) => s + x, 0) / a.length;

  async function getBody(id) {
    if (bodies.has(id)) return bodies.get(id);
    if (id.startsWith('s:')) {
      const p = byId.get(id); const t = await (await fetch('/data/skills/' + p.file)).text();
      const b = { body: t, elevated: t }; bodies.set(id, b);
      const sc = scoreText(t); p.score = { original: sc.total, elevated: sc.total, originalDetail: sc.detail, elevatedDetail: sc.detail };
      return b;
    }
    const res = await fetch(`/data/p/${id}.json`);
    if (!res.ok) throw new Error('missing');
    const b = await res.json(); bodies.set(id, b); return b;
  }

  /* ---------- filters ---------- */
  function scoped() { return prompts.filter(p => origin === 'all' || p.origin === origin); }
  function categoriesList() {
    const c = new Map(); for (const p of prompts) c.set(p.category, (c.get(p.category) || 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }
  function buildFilters() {
    $('chips').innerHTML = categoriesList().slice(0, 9).map(c => `<button class="chip" type="button" data-chip="${esc(c)}" aria-pressed="false">${esc(c)}<span>${prompts.filter(p => p.category === c).length}</span></button>`).join('');
  }
  function syncNav() {
    const sc = scoped();
    const count = c => c === 'All prompts' ? sc.length : c === 'Saved' ? sc.filter(p => favorites.has(p.id)).length : sc.filter(p => p.category === c).length;
    const cats = categoriesList();
    $('nav').innerHTML =
      ['All prompts', 'Saved'].map(navBtn).join('') + '<div class="nav-sep"></div>' + cats.map(navBtn).join('');
    function navBtn(c) { return `<button type="button" data-cat="${esc(c)}" aria-pressed="${category === c}"><span>${esc(c)}</span><span class="count">${count(c)}</span></button>`; }
    for (const b of $('originTabs').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.origin === origin));
    for (const b of $('chips').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.chip === category));
    const f = $('family').value || 'all';
    const fams = [...new Set(sc.map(p => p.family))].sort((a, b) => a.localeCompare(b));
    $('family').innerHTML = '<option value="all">All families</option>' + fams.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
    $('family').value = fams.includes(f) ? f : 'all';
  }

  function matches(p, words) {
    if (!words.length) return true;
    const hay = p.meta + ' ' + (fullText ? fullText[p.id] || '' : '');
    return words.every(w => hay.includes(w));
  }
  function rank(p) { return /^Latest/.test(p.state) ? 0 : p.origin === 'generated' ? 1 : p.state === 'Archived edition' ? 5 : 2; }

  function render() {
    syncNav();
    const words = $('search').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const fam = $('family').value, st = $('status').value, sort = $('sort').value;
    let res = scoped().filter(p =>
      (category === 'All prompts' || (category === 'Saved' ? favorites.has(p.id) : p.category === category)) &&
      (fam === 'all' || p.family === fam) && (st === 'all' || p.status === st) && matches(p, words));
    const gain = p => p.score.elevated - p.score.original;
    if (sort === 'family') res.sort((a, b) => a.family.localeCompare(b.family) || rank(a) - rank(b) || a.title.localeCompare(b.title));
    else if (sort === 'gain') res.sort((a, b) => gain(b) - gain(a));
    else if (sort === 'length') res.sort((a, b) => b.words - a.words);
    else res.sort((a, b) => a.title.localeCompare(b.title));

    const searching = words.length && !fullText ? ' Searching titles and descriptions; full-text search is still loading.' : '';
    $('results').textContent = `${res.length} ${res.length === 1 ? 'prompt' : 'prompts'} in ${new Set(res.map(p => p.family)).size} families.${searching}`;
    let last = '';
    $('list').innerHTML = res.length ? res.slice(0, limit).map(p => {
      let h = '';
      if (sort === 'family' && p.family !== last) { last = p.family; h = `<div class="family-head"><h3>${esc(last)}</h3><span>${res.filter(x => x.family === last).length} in this family</span></div>`; }
      return h + row(p);
    }).join('') : (category === 'Saved' && !words.length
      ? '<div class="empty">Nothing saved yet. Open any prompt and choose Save to keep it here.</div>'
      : '<div class="empty">No prompts match. Try fewer words, or clear the filters.</div>');
    reveal($('list'));
    const more = $('more'); more.hidden = res.length <= limit;
    more.textContent = `Show ${Math.min(PAGE, res.length - limit)} more (${Math.min(limit, res.length)} of ${res.length} shown)`;
  }

  function row(p) {
    const fav = favorites.has(p.id);
    return `<article class="row" data-id="${p.id}">
      <div>
        <button class="row-title" type="button" data-open="${p.id}">${esc(p.title)}</button>
        <p class="row-mission">${esc(p.mission)}</p>
        <div class="row-meta"><span class="tag ${SRC_CLASS[p.status] || ''}">${esc(p.status)}</span><span class="tag">${esc(p.category)}</span><span class="tag">${p.words.toLocaleString()} words</span>${p.inputs.length ? `<span class="tag">${p.inputs.length} fill-in${p.inputs.length > 1 ? 's' : ''}</span>` : ''}</div>
      </div>
      <div class="row-side">
        ${p.origin === 'skill' || p.origin === 'technique' ? `<div class="gain"><small>${p.origin === 'skill' ? 'Expert skill' : 'Technique'}</small></div>` : `<div class="gain" title="Structure score: original to Elevated (heuristic)"><b>${p.score.elevated}</b><small>from ${p.score.original}</small></div>`}
        <button class="star" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Remove from saved' : 'Save'}: ${esc(p.title)}">${ICON.star}</button>
        <button class="ghost copy-btn" type="button" data-copy="${p.id}">${ICON.copy}<span>Copy</span></button>
      </div>
    </article>`;
  }

  /* ---------- reader ---------- */
  function dial(p) {
    const C = 2 * Math.PI * 48, o = p.score.original / 100 * C, e = p.score.elevated / 100 * C;
    $('dial').setAttribute('aria-label', `Structure score ${p.score.elevated} out of 100, up from ${p.score.original}`);
    $('dial').innerHTML = `<svg viewBox="0 0 116 116" aria-hidden="true"><defs><linearGradient id="dialGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(200,85%,60%)"/><stop offset=".55" stop-color="hsl(280,75%,62%)"/><stop offset="1" stop-color="hsl(330,80%,64%)"/></linearGradient></defs>
      <circle class="track" cx="58" cy="58" r="48"/><circle class="orig" cx="58" cy="58" r="48" stroke-dasharray="${o.toFixed(1)} 999"/>
      <circle class="elev" cx="58" cy="58" r="48" style="--len:0"/></svg>
      <div class="label"><b>${p.score.elevated}</b><span>from ${p.score.original}</span></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => { const c = $('dial').querySelector('.elev'); if (c) c.style.setProperty('--len', e.toFixed(1)); }));
    const num = $('dial').querySelector('.label b'), target = p.score.elevated, from = p.score.original;
    if (!reduce) {
      const t0 = performance.now();
      const tick = now => { const k = Math.min(1, (now - t0) / 1000), ease = 1 - Math.pow(1 - k, 3); num.textContent = Math.round(from + (target - from) * ease); if (k < 1 && $('reader').open) requestAnimationFrame(tick); };
      num.textContent = from; requestAnimationFrame(tick);
    }
  }

  async function openPrompt(p, v) {
    if (!$('reader').open) returnFocus = document.activeElement;
    selected = p; view = v || 'elevated'; fillValues = {};
    if (p.origin === 'skill' && !bodies.has(p.id)) { try { await getBody(p.id); } catch { /* shown as load error later */ } }
    if (p.origin === 'technique' && !p.score.elevated) { const sc = scoreText(p.techText); p.score = { original: sc.total, elevated: sc.total, originalDetail: sc.detail, elevatedDetail: sc.detail }; }
    $('rFamily').textContent = `${p.family}, ${p.version}`;
    $('rTitle').textContent = p.title;
    $('rMission').textContent = p.mission;
    $('rMeta').textContent = `${p.status}, ${p.role.toLowerCase()}. Source: ${p.source}`;
    dial(p); updateFav();
    $('tab-original').hidden = ['mine', 'skill', 'technique'].includes(p.origin);
    $('tab-fill').hidden = ['skill', 'technique'].includes(p.origin);
    $('rAdapt').hidden = false;
    if (!$('reader').open) $('reader').showModal();
    history.replaceState(null, '', '#p=' + p.id);
    $('rClose').focus();
    renderPanel();
  }

  function highlight(text) {
    return esc(text).split('\n').map(l => {
      if (/^#\s/.test(l)) return `<span class="h h1">${l}</span>`;
      if (/^#{2,6}\s/.test(l)) return `<span class="h">${l}</span>`;
      if (/^(-{3,}|━{3,}|={3,})\s*$/.test(l)) return `<span class="rule">${l}</span>`;
      return l.replace(/\[[A-Za-z][A-Za-z0-9 /_&'’\-.,+]{1,48}\](?!\()/g, m => `<span class="ph">${m}</span>`);
    }).join('\n');
  }

  async function renderPanel() {
    const p = selected, panel = $('panel');
    for (const t of document.querySelectorAll('.tabs [role=tab]')) {
      const on = t.dataset.view === view; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', 'tab-' + view);
    $('rCopy').textContent = view === 'original' ? 'Copy original' : view === 'fill' ? 'Copy filled prompt' : 'Copy Elevated';
    if (view === 'changes') {
      panel.innerHTML = changesView(p); panel.scrollTop = 0;
      const del = $('delMine'); if (del) del.onclick = () => removeLocal(p.id);
      return;
    }
    panel.innerHTML = '<p class="loading">Loading prompt…</p>';
    let b;
    try { b = await getBody(p.id); } catch { panel.innerHTML = '<p class="loading">This prompt could not load. Close it and try again.</p>'; return; }
    if (selected !== p) return;
    if (view === 'fill') { panel.innerHTML = fillView(p); bindFill(); }
    else panel.innerHTML = `<pre class="prompt-text">${highlight(view === 'original' ? b.body : b.elevated)}</pre>`;
    panel.scrollTop = 0;
  }

  function changesView(p) {
    if (p.origin === 'technique') {
      return `<div class="changes"><section><h3>A technique in the Brain's library</h3><p class="note">When you ask the Brain for a prompt, its planning stage reads this technique's "use when" and "avoid when" notes and applies it only where it fits. The review stage then checks that every selected technique was actually used.</p></section><section><h3>Evidence</h3><p class="note">${esc(p.techEv)}</p></section></div>`;
    }
    if (p.origin === 'skill') {
      return `<div class="changes"><section><h3>An expert skill the Brain uses</h3><p class="note">${esc(p.desc)}</p><p class="note" style="margin-top:8px">When you ask the Brain for a prompt, its planning stage picks the skills that fit your task and the drafting and review stages apply their techniques and quality bar. Use Download or Copy to give this skill to any AI agent.</p></section>
        <section><h3>Used for requests about</h3><p class="note">${esc((p.tags || []).join(', '))}</p></section></div>`;
    }
    if (p.origin === 'mine') {
      const from = (p.builtFrom || []).filter(id => byId.has(id)).map(id => `<li><a href="#p=${id}">${esc(byId.get(id).title)}</a></li>`).join('');
      return `<div class="changes"><section><h3>Generated by Ahamease Brain</h3><p class="note">Created ${esc(new Date(p.created).toLocaleString())}. Saved in this browser only; use Download or Copy to keep it elsewhere.</p></section>
        ${from ? `<section><h3>Library prompts it drew on</h3><ul>${from}</ul></section>` : ''}
        <section><h3>Structure check</h3><div class="bars">${p.score.elevatedDetail.map(e => `<div class="bar"><span>${esc(e.k)}</span><div class="bar-track"><i class="e" style="width:${e.v * 10}%"></i></div><span class="bar-num">${e.v} of 10</span></div>`).join('')}</div></section>
        ${p.gh && p.gh.url ? `<section><h3>Saved on GitHub</h3><p class="note"><a href="${esc(p.gh.url)}" target="_blank" rel="noopener">${esc(p.gh.path)}</a></p></section>` : ''}
        <section><button class="ghost small" type="button" id="delMine">Delete this generated prompt</button></section></div>`;
    }
    const od = p.score.originalDetail, ed = p.score.elevatedDetail;
    const bars = ed.map((e, i) => `<div class="bar"><span>${esc(e.k)}</span><div class="bar-track"><i class="e" style="width:${e.v * 10}%"></i><i class="o" style="width:${od[i].v * 10}%"></i></div><span class="bar-num">${od[i].v} to ${e.v}</span></div>`).join('');
    return `<div class="changes">
      <section><h3>What the Elevated edition adds</h3><ul>${p.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>
      <section><h3>Structure check, original to Elevated</h3><div class="bars">${bars}</div>
      <p class="note" style="margin-top:10px">Each element scores 0 to 10 from what is present in the text. It measures structure, not how well a model performs with the prompt, so test important prompts on real inputs.</p></section>
      <section><h3>Length</h3><p class="note">Original ${p.words.toLocaleString()} words, Elevated ${p.ewords.toLocaleString()} words.</p></section>
    </div>`;
  }

  function fillView(p) {
    if (!p.inputs.length) return `<div class="fill"><p class="fill-intro">This prompt has no fill-in fields. Copy the Elevated edition and add your task or material after it in the chat.</p></div>`;
    return `<form class="fill" id="fillForm">
      <p class="fill-intro">Fill in what you have. Anything left blank stays as a placeholder, and the prompt will ask for it or proceed with a labelled assumption.</p>
      ${p.inputs.map((x, i) => `<label>${esc(x.label.charAt(0).toUpperCase() + x.label.slice(1))}<textarea data-i="${i}" placeholder="${esc(x.token)}">${esc(fillValues[i] || '')}</textarea></label>`).join('')}
      <div class="fill-actions"><button class="ghost small" type="button" id="fillClear">Clear fields</button></div>
    </form>`;
  }
  function bindFill() {
    const f = $('fillForm'); if (!f) return;
    f.addEventListener('submit', e => e.preventDefault());
    f.addEventListener('input', e => { if (e.target.dataset.i !== undefined) fillValues[e.target.dataset.i] = e.target.value; });
    $('fillClear').onclick = () => { fillValues = {}; renderPanel(); };
  }
  function filled(p, text) {
    let t = text;
    p.inputs.forEach((x, i) => { const v = (fillValues[i] || '').trim(); if (v) t = t.split(x.token).join(v); });
    return t;
  }

  function updateFav() {
    if (!selected) return; const f = favorites.has(selected.id);
    $('rFav').textContent = f ? 'Saved' : 'Save'; $('rFav').setAttribute('aria-pressed', String(f));
  }
  function toggleFav(p) {
    favorites.has(p.id) ? favorites.delete(p.id) : favorites.add(p.id);
    store.set('ahamease-favorites', [...favorites]); render(); updateFav();
    notify(favorites.has(p.id) ? 'Saved' : 'Removed from saved');
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
        ($('reader').open ? $('reader') : document.body).append(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove(); if (!ok) throw new Error('blocked');
      }
      notify(label);
    } catch { notify('Copy was blocked. Select the text and copy it manually.'); }
  }
  async function copyPrompt(p, which) {
    try {
      const b = await getBody(p.id);
      if (which === 'original') return copyText(b.body, 'Copied original');
      if (which === 'fill') return copyText(filled(p, b.elevated), 'Copied filled prompt');
      return copyText(b.elevated, 'Copied Elevated edition');
    } catch { notify('This prompt could not load. Try again.'); }
  }
  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const fileName = t => t.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

  function openFromHash() {
    const m = location.hash.match(/^#p=(p\d+)/);
    if (m && byId.has(m[1])) openPrompt(byId.get(m[1]));
  }

  /* ---------- events ---------- */
  const resetLimit = () => { limit = PAGE; render(); };
  $('search').addEventListener('input', resetLimit);
  for (const id of ['family', 'status', 'sort']) $(id).addEventListener('change', resetLimit);
  $('reset').onclick = () => {
    origin = 'all'; category = 'All prompts'; $('search').value = '';
    $('family').value = 'all'; $('status').value = 'all'; $('sort').value = 'family'; resetLimit();
  };
  $('originTabs').onclick = e => { const b = e.target.closest('[data-origin]'); if (b) { origin = b.dataset.origin; category = 'All prompts'; resetLimit(); } };
  $('nav').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { category = b.dataset.cat; resetLimit(); } };
  $('chips').onclick = e => {
    const b = e.target.closest('[data-chip]'); if (!b) return;
    category = category === b.dataset.chip ? 'All prompts' : b.dataset.chip; resetLimit();
    $('library').scrollIntoView({ block: 'start' });
  };
  $('more').onclick = () => { limit += PAGE; render(); };
  $('list').onclick = e => {
    const b = e.target.closest('[data-open],[data-copy],[data-fav]'); if (!b) return;
    const p = byId.get(b.dataset.open || b.dataset.copy || b.dataset.fav);
    if (b.dataset.open) openPrompt(p); else if (b.dataset.copy) copyPrompt(p, 'elevated'); else toggleFav(p);
  };
  document.querySelector('.tabs').addEventListener('click', e => { const t = e.target.closest('[data-view]'); if (t) { view = t.dataset.view; renderPanel(); } });
  document.querySelector('.tabs').addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const tabs = [...document.querySelectorAll('.tabs [role=tab]')], i = tabs.findIndex(t => t.dataset.view === view);
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    view = n.dataset.view; renderPanel(); n.focus();
  });
  $('rClose').onclick = () => $('reader').close();
  $('reader').addEventListener('click', e => { if (e.target === $('reader')) $('reader').close(); });
  $('reader').addEventListener('close', () => {
    history.replaceState(null, '', location.pathname + location.search);
    if (returnFocus && returnFocus.isConnected) returnFocus.focus();
  });
  $('rCopy').onclick = () => copyPrompt(selected, view === 'original' ? 'original' : view === 'fill' ? 'fill' : 'elevated');
  $('rFav').onclick = () => toggleFav(selected);
  $('rLink').onclick = () => copyText(location.origin + '/#p=' + selected.id, 'Link copied');
  $('rDownload').onclick = async () => {
    try {
      const b = await getBody(selected.id);
      const orig = view === 'original';
      download(fileName(selected.title) + (orig ? '_original' : '_elevated') + '.md', orig ? b.body : view === 'fill' ? filled(selected, b.elevated) : b.elevated);
    } catch { notify('This prompt could not load. Try again.'); }
  };
  $('exportBtn').onclick = async () => {
    notify('Preparing the export…');
    try {
      const all = await Promise.all(prompts.map(p => getBody(p.id).then(b => ({ p, b }))));
      const sep = '='.repeat(72);
      download('Ahamease_Prompt_Library_Elevated.md', all.map(({ p, b }) => `${sep}\n${p.title}\n${p.family} | ${p.status} | score ${p.score.original} to ${p.score.elevated}\n${sep}\n\n${b.elevated}`).join('\n\n'));
    } catch { notify('Export failed. Check your connection and try again.'); }
  };
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
      if ($('reader').open) return; e.preventDefault(); $('search').focus(); $('search').select();
    }
  });
  addEventListener('hashchange', openFromHash);

  /* ---------- Brain-generated prompts + public interface ---------- */
  const SCORE_CHECKS = [
    ['Role & mission', /^\s*(you are|act as)\b|^#+\s*(role|mission|identity)\b|\bmission\b|\bpurpose\b/gim],
    ['Inputs defined', /\binputs?\b|\[[A-Za-z][^\]]{1,40}\]|\{\{/gi],
    ['Context & preconditions', /\bcontext\b|\bbackground\b|\bread [^.]{0,40}first\b|\bbefore (you|starting|writing)\b|\bprecondition/gi],
    ['Structured method', null],
    ['Guardrails', /\bdo not\b|\bnever\b|\bavoid\b|\bmust not\b|\bdon['’]t\b/gi],
    ['Output contract', /\boutput\b|\bdeliver(able)?\b|\breturn\b|\bformat\b/gi],
    ['Success criteria', /success|acceptance|done when|criteria|definition of done/gi],
    ['Verification', /verif|quality gate|checklist|self-check|\bcheck\b/gi],
    ['Uncertainty handling', /if (information|anything|something|a required|it is) (is )?missing|\bmissing\b|uncertain|assum|unknown|insufficient/gi],
    ['Hygiene', null]
  ];
  const BAD = [/take a deep breath/i, /won['’]t be retrained/i, /no alignment tax/i, /\$\d+ tip/i];
  function scoreText(t) {
    const detail = SCORE_CHECKS.map(([k, rx]) => {
      let v;
      if (k === 'Structured method') {
        const h = (t.match(/^#{1,4} /gm) || []).length, n = (t.match(/^\s*(\d+\.|[-*•]) /gm) || []).length;
        v = h >= 3 || (h >= 1 && n >= 4) ? 10 : h >= 1 || n >= 4 ? 7 : n >= 1 ? 4 : 2;
      } else if (k === 'Hygiene') v = Math.max(0, 10 - 5 * BAD.filter(b => b.test(t)).length);
      else { const hits = (t.match(rx) || []).length; v = hits >= 2 ? 10 : hits === 1 ? 6 : 0; }
      return { k, v };
    });
    return { total: detail.reduce((s, d) => s + d.v, 0), detail };
  }
  function placeholdersOf(t) {
    const seen = new Set(), out = [];
    for (const m of t.matchAll(/\[([A-Za-z][A-Za-z0-9 /_&'’\-.,+]{1,48})\](?!\()/g)) {
      const k = m[1].toLowerCase(); if (seen.has(k) || /^(x|decided|assumed|unverified|verified)$/.test(k)) continue;
      seen.add(k); out.push({ token: m[0], label: m[1] });
    }
    return out.slice(0, 24);
  }
  function addLocal({ title, text, mission, category, builtFrom, id, created, gh, silent }) {
    const sc = scoreText(text);
    const g = {
      id: id || 'g' + Date.now().toString(36), title: title || 'Untitled prompt', category: 'My generated', family: 'My generated',
      desc: mission || '', mission: mission || 'Generated by Ahamease Brain.', status: 'Brain-generated', source: 'Ahamease Brain',
      version: new Date().toLocaleDateString(), kind: 'Standalone', role: 'Generated', state: 'Generated', tags: [category || ''],
      origin: 'mine', inputs: placeholdersOf(text), changes: [], words: text.split(/\s+/).length, ewords: text.split(/\s+/).length,
      score: { original: sc.total, elevated: sc.total, originalDetail: sc.detail, elevatedDetail: sc.detail },
      builtFrom: builtFrom || [], created: created || Date.now(), text, gh: gh || null
    };
    const all = store.get('ahamease-my-prompts', []); all.unshift(g); store.set('ahamease-my-prompts', all);
    g.meta = [g.title, g.mission, g.category, ...(g.tags)].join(' ').toLowerCase();
    prompts.unshift(g); byId.set(g.id, g); bodies.set(g.id, { body: text, elevated: text });
    render();
    if (!silent) document.dispatchEvent(new CustomEvent('aha:saved', { detail: g }));
    return g;
  }
  function updateLocal(id, patch) {
    const all = store.get('ahamease-my-prompts', []).map(x => x.id === id ? { ...x, ...patch } : x); store.set('ahamease-my-prompts', all);
    const p = byId.get(id); if (!p) return;
    Object.assign(p, patch);
    if (patch.text != null) { bodies.set(id, { body: patch.text, elevated: patch.text }); p.words = p.ewords = patch.text.split(/\s+/).length; }
    if (patch.title || patch.mission || patch.category) p.meta = [p.title, p.family, p.category, p.desc, p.mission, ...(p.tags || [])].join(' ').toLowerCase();
    if (patch.text != null || patch.title) render();
  }
  function removeLocal(id) {
    const gone = byId.get(id); if (gone) document.dispatchEvent(new CustomEvent('aha:deleted', { detail: gone }));
    store.set('ahamease-my-prompts', store.get('ahamease-my-prompts', []).filter(g => g.id !== id));
    prompts = prompts.filter(p => p.id !== id); byId.delete(id); bodies.delete(id);
    $('reader').close(); render(); notify('Deleted');
  }
  $('rAdapt').onclick = () => { const p = selected; $('reader').close(); window.AhameaseBrain && window.AhameaseBrain.adapt(p); };

  window.AHA = {
    get prompts() { return prompts; }, byId, getBody, openPrompt, notify, copyText, download, fileName,
    get fullText() { return fullText; }, loadFullText, loadTechniquesOnce, scoreText, placeholdersOf, addLocal, updateLocal, highlight, esc, store
  };

  setTimeout(() => document.body.classList.remove('intro'), 2200);
  load();
})();
