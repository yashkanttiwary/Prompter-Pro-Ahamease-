'use strict';
/* GitHub sync for "My generated" prompts.
   Each saved prompt becomes a Markdown file (with frontmatter) in a repo you choose; deleting a prompt
   deletes the file; "Sync now" pulls prompts saved on other devices and pushes any local ones missing
   from the repo. Uses the GitHub REST API directly from the browser with a fine-grained token that
   the user stores in this browser only. */
(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'ahamease-github';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const set = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* unavailable */ } };
  const notify = m => window.AHA ? AHA.notify(m) : null;

  /* ---------- GitHub API ---------- */
  async function gh(cfg, path, opts = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...opts,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) }
    });
    if (res.status === 404 && opts.allow404) return null;
    if (!res.ok) {
      let msg = ''; try { msg = (await res.json()).message || ''; } catch { /* ignore */ }
      if (res.status === 401) throw new Error('GitHub rejected the token. Check it in Settings.');
      if (res.status === 403) throw new Error(`GitHub refused the request${msg ? ': ' + msg : ''}. The token needs "Contents: Read and write" on this repo.`);
      if (res.status === 404) throw new Error('Repo or branch not found, or the token has no access to it.');
      if (res.status === 409) throw new Error('GitHub reported a conflict; press Sync now and try again.');
      throw new Error(`GitHub error ${res.status}${msg ? ': ' + msg : ''}`);
    }
    return res.status === 204 ? null : res.json();
  }
  const b64 = s => { const bytes = new TextEncoder().encode(s); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
  const slug = t => String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'prompt';
  const enc = p => p.split('/').map(encodeURIComponent).join('/');

  function toMarkdown(p) {
    const fm = { id: p.id, title: p.title, created: new Date(p.created).toISOString(), category: (p.tags || [])[0] || '', mission: p.mission || '', built_from: (p.builtFrom || []).join(', '), source: 'Ahamease Brain' };
    return `---\n${Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(String(v))}`).join('\n')}\n---\n\n${p.text}\n`;
  }
  function fromMarkdown(md) {
    const m = md.match(/^---\n([\s\S]*?)\n---\n\n?([\s\S]*)$/);
    if (!m) return null;
    const fm = {};
    for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) { const k = line.slice(0, i).trim(), v = line.slice(i + 1).trim(); try { fm[k] = JSON.parse(v); } catch { fm[k] = v; } } }
    return fm.id ? { ...fm, text: m[2].replace(/\n$/, '') } : null;
  }
  const fileUrl = (cfg, path) => `https://github.com/${cfg.repo}/blob/${encodeURIComponent(cfg.branch)}/${enc(path)}`;

  async function push(cfg, p) {
    const path = (p.gh && p.gh.path) || `${cfg.folder}/${slug(p.title)}-${p.id}.md`;
    let sha = p.gh && p.gh.sha;
    if (!sha) { const cur = await gh(cfg, `/repos/${cfg.repo}/contents/${enc(path)}?ref=${encodeURIComponent(cfg.branch)}`, { allow404: true }); sha = cur && cur.sha; }
    const out = await gh(cfg, `/repos/${cfg.repo}/contents/${enc(path)}`, { method: 'PUT', body: JSON.stringify({ message: `${sha ? 'Update' : 'Add'} prompt: ${p.title}`, content: b64(toMarkdown(p)), branch: cfg.branch, ...(sha ? { sha } : {}) }) });
    const info = { path, sha: out.content.sha, url: fileUrl(cfg, path) };
    AHA.updateLocal(p.id, { gh: info });
    return info;
  }
  async function remove(cfg, p) {
    const path = p.gh && p.gh.path; if (!path) return;
    let sha = p.gh.sha;
    const cur = await gh(cfg, `/repos/${cfg.repo}/contents/${enc(path)}?ref=${encodeURIComponent(cfg.branch)}`, { allow404: true });
    if (!cur) return; sha = cur.sha;
    await gh(cfg, `/repos/${cfg.repo}/contents/${enc(path)}`, { method: 'DELETE', body: JSON.stringify({ message: `Delete prompt: ${p.title}`, sha, branch: cfg.branch }) });
  }
  async function syncAll(cfg, { quiet } = {}) {
    const list = await gh(cfg, `/repos/${cfg.repo}/contents/${enc(cfg.folder)}?ref=${encodeURIComponent(cfg.branch)}`, { allow404: true }) || [];
    const files = Array.isArray(list) ? list.filter(f => f.type === 'file' && f.name.endsWith('.md')) : [];
    const local = AHA.prompts.filter(p => p.origin === 'mine');
    const localIds = new Set(local.map(p => p.id));
    let pulled = 0, pushed = 0, updated = 0;
    for (const f of files) {
      const m = f.name.match(/-(g[a-z0-9]+)\.md$/);
      if (m && localIds.has(m[1])) {
        const p = AHA.byId.get(m[1]);
        if (p && (!p.gh || p.gh.sha !== f.sha)) {
          // the file changed on GitHub: bring the new version into this browser
          const info = { gh: { path: f.path, sha: f.sha, url: fileUrl(cfg, f.path) } };
          try {
            const full = await gh(cfg, `/repos/${cfg.repo}/contents/${enc(f.path)}?ref=${encodeURIComponent(cfg.branch)}`);
            const doc = fromMarkdown(unb64(full.content || ''));
            if (doc && doc.text && (doc.text !== p.text || doc.title !== p.title)) { Object.assign(info, { text: doc.text, title: doc.title || p.title, mission: doc.mission || p.mission, category: doc.category || p.category }); updated++; }
          } catch { /* keep the local copy if the file cannot be read */ }
          AHA.updateLocal(p.id, info);
        }
        continue;
      }
      const full = await gh(cfg, `/repos/${cfg.repo}/contents/${enc(f.path)}?ref=${encodeURIComponent(cfg.branch)}`);
      const doc = fromMarkdown(unb64(full.content || ''));
      if (!doc || localIds.has(doc.id)) continue;
      AHA.addLocal({ id: doc.id, title: doc.title, text: doc.text, mission: doc.mission, category: doc.category, builtFrom: String(doc.built_from || '').split(/,\s*/).filter(Boolean), created: Date.parse(doc.created) || Date.now(), gh: { path: f.path, sha: f.sha, url: fileUrl(cfg, f.path) }, silent: true });
      localIds.add(doc.id); pulled++;
    }
    for (const p of AHA.prompts.filter(x => x.origin === 'mine' && !x.gh)) { await push(cfg, p); pushed++; }
    cfg.lastSync = Date.now(); set(cfg); status(cfg);
    if (!quiet || pulled || pushed || updated) notify(`GitHub synced: ${pulled} new from GitHub, ${updated} updated from GitHub, ${pushed} pushed`);
    return { pulled, pushed, updated };
  }

  /* ---------- events from the library ---------- */
  document.addEventListener('aha:saved', async e => {
    const cfg = get(); if (!cfg || !cfg.token) return;
    try { const info = await push(cfg, e.detail); notify('Saved to GitHub'); const btn = document.querySelector(`[data-open-mine="${e.detail.id}"]`); if (btn) btn.insertAdjacentHTML('afterend', ` <a class="ghost small gh-link" href="${esc(info.url)}" target="_blank" rel="noopener">View on GitHub</a>`); }
    catch (err) { notify(`Saved in this browser, but GitHub sync failed: ${err.message}`); }
  });
  document.addEventListener('aha:deleted', async e => {
    const cfg = get(); if (!cfg || !cfg.token || !e.detail.gh) return;
    try { await remove(cfg, e.detail); notify('Deleted from GitHub too'); } catch (err) { notify(`Deleted here, but not on GitHub: ${err.message}`); }
  });
  document.addEventListener('aha:ready', () => { const cfg = get(); if (cfg && cfg.token) syncAll(cfg, { quiet: true }).catch(() => {}); });

  /* ---------- settings UI ---------- */
  function status(cfg) {
    const el = $('ghState'); if (!el) return;
    el.className = 'gh-state' + (cfg && cfg.token ? ' on' : '');
    el.innerHTML = cfg && cfg.token
      ? `Connected to <a href="https://github.com/${esc(cfg.repo)}/tree/${esc(cfg.branch)}/${esc(cfg.folder)}" target="_blank" rel="noopener">${esc(cfg.repo)}/${esc(cfg.folder)}</a>${cfg.lastSync ? `, last synced ${new Date(cfg.lastSync).toLocaleString()}` : ''}.`
      : 'Not connected. Saved prompts stay in this browser only.';
    $('ghSync').hidden = !(cfg && cfg.token); $('ghDisconnect').hidden = !(cfg && cfg.token);
  }
  function fill() {
    const cfg = get() || {};
    $('ghRepo').value = cfg.repo || ''; $('ghBranch').value = cfg.branch || 'main'; $('ghFolder').value = cfg.folder || 'prompts'; $('ghToken').value = cfg.token || '';
    status(get());
  }
  function readForm() {
    const repo = $('ghRepo').value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    return { repo, branch: $('ghBranch').value.trim() || 'main', folder: ($('ghFolder').value.trim() || 'prompts').replace(/^\/+|\/+$/g, ''), token: $('ghToken').value.trim() };
  }
  $('ghConnect').onclick = async () => {
    const cfg = readForm(), btn = $('ghConnect');
    if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) { $('ghState').textContent = 'Enter the repo as owner/name, for example yashkanttiwary/ahamease-prompts.'; return; }
    if (!cfg.token) { $('ghState').textContent = 'Paste a fine-grained token with Contents: Read and write on that repo.'; return; }
    btn.disabled = true; btn.textContent = 'Connecting…';
    try {
      const repo = await gh(cfg, `/repos/${cfg.repo}`);
      await gh(cfg, `/repos/${cfg.repo}/branches/${encodeURIComponent(cfg.branch)}`);
      if (repo.permissions && repo.permissions.push === false) throw new Error('This token can read the repo but cannot write to it.');
      set(cfg); status(cfg);
      if (!repo.private) notify('Connected. Note: this repo is public, so saved prompts will be visible to anyone.');
      await syncAll(cfg);
    } catch (err) { $('ghState').className = 'gh-state bad'; $('ghState').textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = 'Connect and sync'; }
  };
  $('ghSync').onclick = async () => {
    const cfg = get(); if (!cfg) return; const btn = $('ghSync'); btn.disabled = true; btn.textContent = 'Syncing…';
    try { await syncAll(cfg); } catch (err) { $('ghState').className = 'gh-state bad'; $('ghState').textContent = err.message; }
    finally { btn.disabled = false; btn.textContent = 'Sync now'; }
  };
  $('ghDisconnect').onclick = () => { set(null); fill(); notify('GitHub disconnected. Files already on GitHub are kept.'); };
  for (const b of [$('topSettings'), $('brainSettingsBtn')]) b.addEventListener('click', () => setTimeout(fill, 0));
  window.AhameaseGitHub = { sync: () => { const c = get(); return c ? syncAll(c) : null; }, _md: toMarkdown, _parse: fromMarkdown };
})();
