/* TASSO' — Assistant IA partagé (TASSO' DOC/SCAN manager et TASSO' PDF)
   Fournisseurs de texte : Gemini (Google, clé gratuite), Groq (clé gratuite), IA locale de Chrome (PC uniquement, hors ligne).
   Détourage d'image : modèle RMBG-1.4 (BRIA AI) exécuté dans le navigateur avec Transformers.js (Hugging Face).
   Conception et code : Claude (Anthropic) à la demande de NKENLIFACK Florent TASSO' NDOMBOU. */
(function () {
  'use strict';
  if (window.TIA) return;
  const LS = 'tasso_ia';
  const UA = navigator.userAgent;
  const MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(UA);
  const TF_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3';
  const GEM = 'https://generativelanguage.googleapis.com/v1beta/';
  const GROQ = 'https://api.groq.com/openai/v1/';

  const cfg = () => { let c = {}; try { c = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { } return Object.assign({ prov: 'gemini', gk: '', gm: '', qk: '', qm: 'llama-3.3-70b-versatile', bgq: 'auto' }, c); };
  const save = c => { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { } };
  const hasLocal = () => typeof self.LanguageModel !== 'undefined';

  /* ---------- petite interface autonome ---------- */
  const css = `.tia-back{position:fixed;inset:0;background:rgba(8,14,24,.55);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:10px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif,'Segoe UI Emoji','Noto Color Emoji','Apple Color Emoji'}
.tia-m{background:#fff;color:#1b2533;border-radius:14px;width:min(560px,100%);max-height:calc(100vh - 20px);display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.35);overflow:hidden}
.tia-h{background:var(--navy,#13233a);color:#fff;padding:11px 14px;font-weight:700;display:flex;align-items:center;gap:8px}
.tia-h span{flex:1}.tia-h button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;padding:0 4px}
.tia-b{padding:12px 14px;overflow:auto;font-size:14px;line-height:1.4}
.tia-f{display:flex;gap:8px;justify-content:flex-end;padding:10px 14px;border-top:1px solid #e3e7ee;flex-wrap:wrap}
.tia-btn{border:0;border-radius:9px;padding:9px 14px;font-weight:600;cursor:pointer;background:var(--navy,#13233a);color:#fff;font-size:14px}
.tia-btn.sec{background:#e8ecf2;color:#1b2533}.tia-btn.gold{background:var(--gold,#e0a526);color:#13233a}
.tia-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0 10px}
.tia-a{border:1px solid #d6dce6;background:#f6f8fb;border-radius:9px;padding:9px 8px;text-align:left;cursor:pointer;font-size:13px;color:#1b2533}
.tia-a:hover{background:#eaf0f8;border-color:#9fb2cc}
.tia-t{width:100%;box-sizing:border-box;border:1px solid #c9d1dd;border-radius:9px;padding:9px;font:inherit;font-size:14px}
textarea.tia-t{min-height:150px;resize:vertical}
.tia-s{font-weight:700;color:var(--navy,#13233a);margin:10px 0 2px}.tia-n{font-size:12px;color:#5b6676;margin:4px 0}
.tia-r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:4px 0}.tia-r label{display:flex;gap:6px;align-items:center}
.tia-ok{color:#11804a;font-weight:600}.tia-err{color:#b42318;font-weight:600}
.tia-busy{position:fixed;inset:0;z-index:2147483600;background:rgba(8,14,24,.55);display:flex;align-items:center;justify-content:center}
.tia-busy div{background:#fff;color:#13233a;border-radius:12px;padding:16px 20px;max-width:330px;text-align:center;font:600 14px system-ui,sans-serif,'Segoe UI Emoji','Noto Color Emoji'}
.tia-busy i{display:block;height:6px;background:#e3e7ee;border-radius:3px;margin-top:10px;overflow:hidden}.tia-busy b{display:block;height:100%;width:0;background:var(--gold,#e0a526);transition:width .2s}
.tia-prev{max-width:100%;max-height:260px;display:block;margin:6px auto;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/16px 16px;border-radius:8px}`;
  function el(tag, at, ...kids) {
    const e = document.createElement(tag);
    if (at) for (const k in at) { const v = at[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v); }
    kids.flat().forEach(k => { if (k != null && k !== false) e.append(k.nodeType ? k : String(k)); });
    return e;
  }
  function ensureCss() { if (!document.getElementById('tiaCss')) document.head.append(el('style', { id: 'tiaCss' }, css)); }
  function dlg(title, body, buttons) {
    ensureCss();
    return new Promise(res => {
      const back = el('div', { class: 'tia-back' });
      const close = v => { back.remove(); document.removeEventListener('keydown', key, true); res(v); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
      const foot = el('div', { class: 'tia-f' }, (buttons || [{ label: 'Fermer', value: null }]).map(b => el('button', { class: 'tia-btn ' + (b.cls || ''), onclick: async () => { if (b.check && !(await b.check())) return; close(typeof b.value === 'function' ? b.value() : b.value); } }, b.label)));
      back.append(el('div', { class: 'tia-m', role: 'dialog' }, el('div', { class: 'tia-h' }, el('span', null, title), el('button', { onclick: () => close(null), title: 'Fermer' }, '✕')), el('div', { class: 'tia-b' }, body), foot));
      back.addEventListener('pointerdown', e => { if (e.target === back) close(null); });
      document.addEventListener('keydown', key, true);
      back._close = close;
      document.body.append(back);
    });
  }
  let busyEl = null;
  function busy(t, p) {
    ensureCss();
    if (t === false) { if (busyEl) busyEl.remove(); busyEl = null; return; }
    if (!busyEl) { busyEl = el('div', { class: 'tia-busy' }, el('div', null, el('span'), el('i', null, el('b')))); document.body.append(busyEl); }
    if (t) busyEl.querySelector('span').textContent = t;
    const bar = busyEl.querySelector('i'); bar.style.display = p == null ? 'none' : 'block'; if (p != null) busyEl.querySelector('b').style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%';
  }
  function note(msg, err) { ensureCss(); const d = el('div', { style: `position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483601;background:${err ? '#b42318' : '#13233a'};color:#fff;padding:10px 16px;border-radius:10px;font:600 14px system-ui,sans-serif;max-width:90vw;text-align:center` }, msg); document.body.append(d); setTimeout(() => d.remove(), err ? 6000 : 3000); }

  /* ---------- fournisseurs ---------- */
  async function apiErr(r, who) {
    let m = ''; try { const j = await r.json(); m = (j.error && (j.error.message || j.error.status)) || ''; } catch (e) { }
    if (r.status === 429) return new Error(who + ' : limite gratuite atteinte pour le moment. Réessayez dans une minute (ou demain si la limite du jour est atteinte).');
    if (r.status === 400 && /key/i.test(m) || r.status === 401 || r.status === 403) return new Error(who + ' : clé refusée. Vérifiez la clé dans les réglages de l\'assistant IA.' + (m ? ' (' + m + ')' : ''));
    return new Error(who + ' : erreur ' + r.status + (m ? ' — ' + m : ''));
  }
  async function reach(u) { try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8000); await fetch(u, { mode: 'no-cors', cache: 'no-store', signal: ac.signal }); clearTimeout(t); return true; } catch (e) { return false; } }
  async function net(url, opt, who) {
    let r, err;
    try { r = await fetch(url, opt); } catch (e) { err = e; }
    if (!r && who === 'Gemini' && opt && opt.headers && opt.headers['x-goog-api-key']) {
      /* 2e essai : clé dans l'adresse (contourne certains antivirus / pare-feu qui bloquent l'en-tête) */
      const h = Object.assign({}, opt.headers), k = h['x-goog-api-key']; delete h['x-goog-api-key'];
      try { r = await fetch(url + (url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(k), Object.assign({}, opt, { headers: h })); } catch (e) { err = e; }
    }
    if (!r) {
      const host = new URL(url).origin, ok = await reach(host + '/'), net0 = ok || await reach('https://www.google.com/generate_204');
      const det = ' [' + ((err && (err.name + ': ' + err.message)) || 'erreur réseau') + ']';
      if (ok) throw new Error(who + ' répond, mais la demande a été bloquée sur cet appareil (antivirus, pare-feu ou extension du navigateur). Essayez de désactiver le filtrage web de l\'antivirus pour ' + host.replace('https://', '') + '.' + det);
      if (net0) throw new Error('Internet fonctionne, mais ' + host.replace('https://', '') + ' est bloqué par le réseau : activez le VPN 1.1.1.1 (WARP) sur cet appareil — sur PC, installez « Cloudflare WARP » pour Windows — ou partagez la connexion du téléphone.' + det);
      throw new Error(who + ' injoignable : cet appareil n\'a pas accès à Internet.' + det);
    }
    if (!r.ok) throw await apiErr(r, who);
    return r.json();
  }
  async function gModels(key) {
    const j = await net(GEM + 'models?pageSize=200', { headers: { 'x-goog-api-key': key } }, 'Gemini');
    return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  }
  function pickModel(list) {
    const ok = list.filter(n => /^gemini/.test(n) && !/(image|tts|audio|live|embed|robotics|computer|native|exp-)/.test(n));
    const sc = n => { const v = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0); return v * 100 + (/flash/.test(n) ? 20 : 0) + (/pro/.test(n) ? -30 : 0) + (/lite/.test(n) ? -6 : 0) + (/preview/.test(n) ? -8 : 0) + (/latest/.test(n) ? 4 : 0); };
    return ok.sort((a, b) => sc(b) - sc(a))[0] || 'gemini-flash-latest';
  }
  function b64(cv, max) {
    let c = cv; const k = Math.min(1, (max || 1600) / Math.max(cv.width, cv.height));
    if (k < 1 || !(cv instanceof HTMLCanvasElement)) { c = document.createElement('canvas'); c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0, c.width, c.height); }
    else { const f = document.createElement('canvas'); f.width = c.width; f.height = c.height; const x = f.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, f.width, f.height); x.drawImage(c, 0, 0); c = f; }
    return c.toDataURL('image/jpeg', 0.88).split(',')[1];
  }
  async function gemini(prompt, o) {
    const c = cfg(); if (!c.gk) throw new Error('NOKEY');
    if (!c.gm) { c.gm = pickModel(await gModels(c.gk)); save(c); }
    const parts = [{ text: prompt }]; (o.images || []).forEach(cv => parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64(cv, 1800) } }));
    const body = { contents: [{ role: 'user', parts }], generationConfig: { temperature: o.temp != null ? o.temp : 0.4 } };
    if (o.system) body.systemInstruction = { parts: [{ text: o.system }] };
    const call = m => net(GEM + 'models/' + encodeURIComponent(m) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': c.gk }, body: JSON.stringify(body) }, 'Gemini');
    let j; try { j = await call(c.gm); } catch (e) { if (!/erreur 404/.test(e.message)) throw e; c.gm = pickModel(await gModels(c.gk)); save(c); j = await call(c.gm); }
    const cand = (j.candidates || [])[0];
    const t = cand && cand.content && (cand.content.parts || []).map(p => p.text || '').join('');
    if (!t) throw new Error('Gemini n\'a rien renvoyé' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : '') + '.');
    return t;
  }
  async function groq(prompt, o) {
    const c = cfg(); if (!c.qk) throw new Error('NOKEY');
    if ((o.images || []).length) throw new Error('Groq ne lit pas les images ici : choisissez Gemini dans les réglages de l\'assistant IA.');
    const msgs = []; if (o.system) msgs.push({ role: 'system', content: o.system }); msgs.push({ role: 'user', content: prompt });
    const j = await net(GROQ + 'chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.qk }, body: JSON.stringify({ model: c.qm || 'llama-3.3-70b-versatile', messages: msgs, temperature: o.temp != null ? o.temp : 0.4 }) }, 'Groq');
    return ((j.choices || [])[0] || {}).message?.content || '';
  }
  async function local(prompt, o) {
    if (!hasLocal()) throw new Error('L\'IA locale n\'existe que dans Chrome sur ordinateur (version Windows de TASSO\' avec Google Chrome installé).');
    const LM = self.LanguageModel, img = (o.images || []).length;
    const ins = [{ type: 'text', languages: ['fr', 'en'] }]; if (img) ins.push({ type: 'image' });
    let av = 'unavailable'; try { av = await LM.availability({ expectedInputs: ins, expectedOutputs: [{ type: 'text', languages: ['fr'] }] }); } catch (e) { try { av = await LM.availability(); } catch (e2) { } }
    if (av === 'unavailable') throw new Error('L\'IA locale de Chrome n\'est pas disponible sur cet ordinateur (il faut environ 22 Go libres et 16 Go de mémoire, ou une carte graphique de plus de 4 Go).');
    const base = { initialPrompts: o.system ? [{ role: 'system', content: o.system }] : [], monitor(m) { m.addEventListener('downloadprogress', e => busy('Téléchargement de l\'IA locale de Chrome (une seule fois)…', e.loaded)); } };
    let s; try { s = await LM.create(Object.assign({ expectedInputs: ins, expectedOutputs: [{ type: 'text', languages: ['fr'] }] }, base)); } catch (e) { s = await LM.create(base); }
    try {
      if (img) return await s.prompt([{ role: 'user', content: [{ type: 'text', value: prompt }].concat(o.images.map(c => ({ type: 'image', value: c }))) }]);
      return await s.prompt(prompt);
    } finally { try { s.destroy(); } catch (e) { } }
  }
  const SYS = 'Tu es l\'assistant de rédaction intégré à TASSO\' DOC/SCAN manager. Réponds uniquement avec le résultat demandé : pas de phrase d\'introduction, pas de commentaire, pas de guillemets autour du résultat, pas de balises Markdown (ni **, ni #, ni ```). Garde la langue du texte d\'origine sauf si on te demande de traduire. Conserve les retours à la ligne utiles.';
  async function ask(prompt, o) {
    o = Object.assign({ system: SYS }, o || {});
    let c = cfg(), prov = c.prov;
    if (prov === 'local' && !hasLocal()) prov = c.gk ? 'gemini' : c.qk ? 'groq' : 'gemini';
    if (prov === 'gemini' && !c.gk && c.qk && !(o.images || []).length) prov = 'groq';
    if (prov === 'gemini' && !c.gk && !c.qk && hasLocal()) prov = 'local';
    if (prov === 'groq' && (o.images || []).length && c.gk) prov = 'gemini';
    if (prov === 'local' && (o.images || []).length && c.gk) prov = 'gemini';
    const run = { gemini, groq, local }[prov] || gemini;
    busy(o.busy || 'L\'assistant IA travaille…');
    try {
      let t;
      try { t = await run(prompt, o); }
      catch (e) { if (prov === 'local' && e.message !== 'NOKEY' && c.gk) { t = await gemini(prompt, o); } else throw e; }
      if (!o.raw) t = String(t).replace(/^```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/, '').replace(/\*\*(.+?)\*\*/g, '$1').trim();
      return t;
    } catch (e) {
      if (e.message === 'NOKEY') { busy(false); const ok = await settings(true); if (ok) return ask(prompt, o); throw new Error('ANNULE'); }
      throw e;
    } finally { busy(false); }
  }

  /* ---------- réglages ---------- */
  async function settings(needKey) {
    const c = cfg();
    const radio = (v, lab, dis) => el('label', { style: dis ? 'opacity:.5' : '' }, el('input', { type: 'radio', name: 'tiaProv', value: v, checked: c.prov === v, disabled: dis }), lab);
    const gk = el('input', { class: 'tia-t', type: 'password', placeholder: 'Collez ici votre clé Gemini (commence souvent par AIza…)', value: c.gk, autocomplete: 'off' });
    const qk = el('input', { class: 'tia-t', type: 'password', placeholder: 'Collez ici votre clé Groq (commence par gsk_…)', value: c.qk, autocomplete: 'off' });
    const gm = el('select', { class: 'tia-t' }, el('option', { value: '' }, 'Choix automatique (le plus récent modèle « Flash »)'));
    if (c.gm) gm.append(el('option', { value: c.gm, selected: true }, c.gm));
    const st = el('div', { class: 'tia-n' });
    const show = el('label', { class: 'tia-n' }, el('input', { type: 'checkbox', onchange: e => { gk.type = qk.type = e.target.checked ? 'text' : 'password'; } }), ' Afficher les clés');
    const test = el('button', { class: 'tia-btn sec', onclick: async () => {
      st.className = 'tia-n'; st.textContent = 'Vérification de la clé…';
      try { const list = await gModels(gk.value.trim()); const best = pickModel(list); gm.innerHTML = ''; gm.append(el('option', { value: '' }, 'Choix automatique : ' + best)); list.filter(n => /^gemini/.test(n)).forEach(n => gm.append(el('option', { value: n, selected: n === c.gm }, n))); st.className = 'tia-n tia-ok'; st.textContent = '✔ Clé valide : ' + list.length + ' modèle(s) disponibles.'; }
      catch (e) { st.className = 'tia-n tia-err'; st.textContent = '✖ ' + e.message; }
    } }, 'Tester la clé Gemini');
    const bgq = el('select', { class: 'tia-t' }, el('option', { value: 'auto' }, 'Automatique (rapide sur téléphone, précis sur PC)'), el('option', { value: 'fast' }, 'Rapide (modèle allégé ≈ 45 Mo)'), el('option', { value: 'best' }, 'Précis (modèle complet, conseillé sur PC)'));
    bgq.value = c.bgq || 'auto';
    const loc = hasLocal();
    const body = el('div', null,
      needKey ? el('p', { class: 'tia-err' }, 'Une clé gratuite est nécessaire pour utiliser l\'assistant IA en ligne.') : null,
      el('div', { class: 'tia-s' }, 'Fournisseur de l\'IA'),
      el('div', { class: 'tia-r', style: 'flex-direction:column;align-items:flex-start' },
        radio('gemini', ' Gemini (Google) — texte, lecture d\'images et de pages scannées, dessins'),
        radio('groq', ' Groq — texte uniquement, très rapide'),
        radio('local', loc ? ' IA locale de Chrome — hors ligne, privée (ordinateur uniquement)' : ' IA locale de Chrome — non disponible sur cet appareil (seulement Chrome sur ordinateur)', !loc)),
      el('div', { class: 'tia-s' }, 'Clé Gemini (gratuite)'),
      el('div', { class: 'tia-n' }, 'Créez-la sur ', el('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'aistudio.google.com/apikey'), ' avec votre compte Google, puis collez-la ici.'),
      gk, el('div', { class: 'tia-r' }, test, el('button', { class: 'tia-btn sec', onclick: async () => {
        st.className = 'tia-n'; st.textContent = 'Test de la connexion…';
        const g = await reach('https://www.google.com/generate_204'), a = await reach('https://generativelanguage.googleapis.com/'), q = await reach('https://api.groq.com/'), j = await reach('https://cdn.jsdelivr.net/');
        st.className = 'tia-n ' + (a ? 'tia-ok' : 'tia-err');
        st.textContent = (g ? '✔' : '✖') + ' Internet · ' + (a ? '✔' : '✖') + ' Gemini · ' + (q ? '✔' : '✖') + ' Groq · ' + (j ? '✔' : '✖') + ' modèle de détourage' + (!g ? ' — pas d\'Internet sur cet appareil.' : !a ? ' — Gemini est bloqué par ce réseau : activez 1.1.1.1 / WARP sur cet appareil.' : '');
      } }, 'Tester la connexion'), show), st, el('div', { class: 'tia-n' }, 'Modèle Gemini'), gm,
      el('div', { class: 'tia-s' }, 'Clé Groq (gratuite, facultative)'),
      el('div', { class: 'tia-n' }, 'Créez-la sur ', el('a', { href: 'https://console.groq.com/keys', target: '_blank', rel: 'noopener' }, 'console.groq.com/keys'), '.'), qk,
      el('div', { class: 'tia-s' }, 'Détourage (suppression du fond)'), bgq,
      el('div', { class: 'tia-n' }, 'Le détourage fonctionne dans l\'appareil : le modèle est téléchargé une seule fois, puis marche hors ligne. Aucune image n\'est envoyée.'),
      el('div', { class: 'tia-s' }, 'Confidentialité'),
      el('div', { class: 'tia-n' }, 'Les clés restent enregistrées dans cet appareil uniquement. Avec Gemini ou Groq, le texte ou l\'image traités sont envoyés au service choisi ; dans l\'offre gratuite de Gemini, Google peut s\'en servir pour améliorer ses produits. Pour les documents confidentiels (dossiers de patients, pièces d\'identité), préférez l\'IA locale sur PC ou n\'utilisez pas l\'IA en ligne.'));
    const r = await dlg('🤖 Réglages de l\'assistant IA', body, [
      { label: 'Effacer les clés', cls: 'sec', value: 'clear' }, { label: 'Annuler', cls: 'sec', value: false },
      { label: 'Enregistrer', value: () => { const p = (body.querySelector('input[name=tiaProv]:checked') || {}).value || 'gemini'; return { prov: p, gk: gk.value.trim(), gm: gm.value, qk: qk.value.trim(), bgq: bgq.value }; } }]);
    if (r === 'clear') { const n = cfg(); n.gk = ''; n.qk = ''; n.gm = ''; save(n); note('Clés effacées de cet appareil'); return false; }
    if (!r) return false;
    const n = Object.assign(cfg(), r); if (n.gm !== c.gm && !r.gm) n.gm = ''; save(n);
    const ready = n.prov === 'local' ? hasLocal() : n.prov === 'groq' ? !!n.qk : !!n.gk;
    note(ready ? 'Assistant IA prêt' : 'Réglages enregistrés (clé manquante pour ce fournisseur)', !ready);
    return ready;
  }

  /* ---------- détourage ---------- */
  let TF = null, RB = null, RBq = '';
  async function tf() { if (!TF) { busy('Chargement du moteur d\'IA d\'image…'); TF = await import(TF_URL); try { TF.env.allowLocalModels = false; } catch (e) { } } return TF; }
  async function removeBg(cv, opt) {
    opt = opt || {};
    const c = cfg(), best = c.bgq === 'best' || (c.bgq !== 'fast' && !MOBILE);
    const gpu = best && !!navigator.gpu;
    try {
      const T = await tf();
      const key = (gpu ? 'g' : 'w') + (best ? 'b' : 'f');
      if (!RB || RBq !== key) {
        busy('Téléchargement du modèle de détourage (une seule fois, ' + (best ? '≈ 90 à 180 Mo' : '≈ 45 Mo') + ')…', 0);
        const files = {};
        const progress_callback = p => { if (p && p.file && p.total) { files[p.file] = [p.loaded || 0, p.total]; let a = 0, b = 0; for (const k in files) { a += files[k][0]; b += files[k][1]; } busy(null, b ? a / b : null); } };
        const dtype = best ? (gpu ? 'fp16' : 'fp32') : 'q8', device = gpu ? 'webgpu' : 'wasm';
        try { RB = { pipe: await T.pipeline('background-removal', 'briaai/RMBG-1.4', { dtype, device, progress_callback }) }; }
        catch (e) {
          console.warn('pipeline background-removal indisponible, autre méthode', e);
          RB = {
            model: await T.AutoModel.from_pretrained('briaai/RMBG-1.4', { config: { model_type: 'custom' }, dtype, device, progress_callback }),
            proc: await T.AutoProcessor.from_pretrained('briaai/RMBG-1.4', { config: { do_normalize: true, do_pad: false, do_rescale: true, do_resize: true, image_mean: [0.5, 0.5, 0.5], feature_extractor_type: 'ImageFeatureExtractor', image_std: [1, 1, 1], resample: 2, rescale_factor: 1 / 255, size: { width: 1024, height: 1024 } } })
          };
        }
        RBq = key;
      }
      busy('Détourage en cours…');
      const src = document.createElement('canvas'); src.width = cv.width; src.height = cv.height; src.getContext('2d').drawImage(cv, 0, 0);
      const img = T.RawImage.fromCanvas ? await T.RawImage.fromCanvas(src) : await T.RawImage.fromURL(src.toDataURL('image/png'));
      let alpha;
      if (RB.pipe) {
        const r = await RB.pipe(img); const o = Array.isArray(r) ? r[0] : r;
        const oc = o.toCanvas ? o.toCanvas() : null;
        const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tx = tmp.getContext('2d');
        if (oc) tx.drawImage(oc, 0, 0, cv.width, cv.height); else tx.putImageData(new ImageData(new Uint8ClampedArray(o.data), o.width, o.height), 0, 0);
        const d = tx.getImageData(0, 0, cv.width, cv.height).data; alpha = new Uint8ClampedArray(cv.width * cv.height); for (let i = 0; i < alpha.length; i++) alpha[i] = d[i * 4 + 3];
      } else {
        const { pixel_values } = await RB.proc(img); const { output } = await RB.model({ input: pixel_values });
        const mask = await T.RawImage.fromTensor(output[0].mul(255).to('uint8')).resize(cv.width, cv.height);
        alpha = new Uint8ClampedArray(cv.width * cv.height); const ch = mask.channels || 1; for (let i = 0; i < alpha.length; i++) alpha[i] = mask.data[i * ch];
      }
      const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; const x = out.getContext('2d');
      x.drawImage(src, 0, 0); const id = x.getImageData(0, 0, out.width, out.height), d = id.data;
      const lo = opt.hard ? 90 : 0, hi = opt.hard ? 170 : 255;
      for (let i = 0; i < alpha.length; i++) { let a = alpha[i]; if (opt.hard) a = a <= lo ? 0 : a >= hi ? 255 : Math.round((a - lo) / (hi - lo) * 255); d[i * 4 + 3] = Math.round(d[i * 4 + 3] * a / 255); }
      x.putImageData(id, 0, 0);
      if (opt.bg && opt.bg !== 'transparent') { const f = document.createElement('canvas'); f.width = out.width; f.height = out.height; const fx = f.getContext('2d'); fx.fillStyle = opt.bg; fx.fillRect(0, 0, f.width, f.height); fx.drawImage(out, 0, 0); return f; }
      return out;
    } catch (e) {
      console.error(e);
      if (/import|fetch|Failed to fetch|NetworkError|dynamically imported/i.test(String(e && e.message))) throw new Error('Téléchargement du moteur de détourage impossible : vérifiez la connexion Internet (la première fois seulement).');
      throw e;
    } finally { busy(false); }
  }
  async function bgDialog(cv) {
    const bg = el('select', { class: 'tia-t' }, el('option', { value: 'transparent' }, 'Fond transparent'), el('option', { value: '#ffffff' }, 'Fond blanc (photo d\'identité, document)'), el('option', { value: 'custom' }, 'Fond de couleur…'));
    const col = el('input', { type: 'color', value: '#dfe9f5' }), hard = el('input', { type: 'checkbox' });
    const r = await dlg('✂️ Supprimer le fond (IA)', el('div', null,
      el('p', { class: 'tia-n' }, 'L\'IA repère le sujet principal (personne, objet, logo) et efface le reste. Tout se passe dans l\'appareil ; la première fois, le modèle est téléchargé (' + (MOBILE ? '≈ 45 Mo' : 'jusqu\'à 180 Mo sur PC pour plus de précision') + ').'),
      el('div', { class: 'tia-s' }, 'Nouveau fond'), bg, el('div', { class: 'tia-r' }, el('label', null, 'Couleur ', col)),
      el('label', { class: 'tia-r' }, hard, ' Bords nets (moins de halo, utile pour les documents et logos)')),
      [{ label: 'Annuler', cls: 'sec', value: null }, { label: 'Supprimer le fond', value: () => ({ bg: bg.value === 'custom' ? col.value : bg.value, hard: hard.checked }) }]);
    if (!r) return null;
    try { return await removeBg(cv, r); } catch (e) { note(e.message, true); return null; }
  }

  /* ---------- actions sur le texte ---------- */
  const TEXT_ACTIONS = [
    ['✔ Corriger les fautes', 'Corrige l\'orthographe, la grammaire, les accords et la ponctuation du texte suivant, sans changer le sens, le ton ni la mise en forme.'],
    ['↻ Reformuler plus clairement', 'Reformule le texte suivant pour qu\'il soit plus clair et plus fluide, en gardant le même sens et à peu près la même longueur.'],
    ['🏛 Style administratif', 'Réécris le texte suivant dans un style administratif et professionnel, adapté à un courrier ou une note de service officielle.'],
    ['🙂 Style simple', 'Réécris le texte suivant avec des mots simples et des phrases courtes, compréhensibles par tous.'],
    ['✂ Raccourcir', 'Raccourcis le texte suivant d\'environ la moitié en gardant les informations essentielles.'],
    ['➕ Développer', 'Développe le texte suivant en ajoutant des précisions utiles et des transitions, sans inventer de faits précis (dates, chiffres, noms).'],
    ['📝 Résumer', 'Résume le texte suivant en quelques phrases.'],
    ['• En liste à puces', 'Transforme le texte suivant en liste à puces : une idée par ligne, chaque ligne commençant par « • ».'],
    ['🔠 Proposer un titre', 'Propose un titre court et précis pour le texte suivant. Réponds uniquement par le titre.'],
    ['🇬🇧 Traduire en anglais', 'Traduis le texte suivant en anglais.'],
    ['🇫🇷 Traduire en français', 'Traduis le texte suivant en français.'],
    ['✉ En courrier complet', 'Transforme le texte suivant en courrier complet et poli (formule d\'appel, corps, formule de politesse), en laissant entre crochets les informations manquantes comme [Nom du destinataire].']
  ];
  async function resultDlg(title, text, choices) {
    const ta = el('textarea', { class: 'tia-t' }); ta.value = text;
    const r = await dlg(title, el('div', null, el('div', { class: 'tia-n' }, 'Vous pouvez modifier le résultat avant de l\'appliquer.'), ta), [{ label: 'Annuler', cls: 'sec', value: null }].concat(choices.map(c => ({ label: c[1], cls: c[2] || '', value: () => ({ mode: c[0], text: ta.value }) }))));
    return r;
  }
  async function safe(fn) { try { return await fn(); } catch (e) { if (e && e.message === 'ANNULE') return null; note((e && e.message) || String(e), true); return null; } }

  /* dessin (forme / pictogramme) en SVG produit par l'IA */
  function cleanSvg(t) {
    const m = String(t).match(/<svg[\s\S]*<\/svg>/i); if (!m) return null;
    let s = m[0].replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '').replace(/\son\w+\s*=\s*(".*?"|'.*?')/gi, '').replace(/(href\s*=\s*["'])(?!#)[^"']*["']/gi, '$1#"');
    if (!/xmlns=/.test(s)) s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    return s;
  }
  function svgToCanvas(svg, size) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      img.onload = () => { const w0 = img.naturalWidth || 512, h0 = img.naturalHeight || 512, k = size / Math.max(w0, h0); const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Le dessin renvoyé par l\'IA est illisible : réessayez en reformulant.')); };
      img.src = url;
    });
  }
  async function drawShape() {
    const ta = el('textarea', { class: 'tia-t', style: 'min-height:90px', placeholder: 'Ex. : un cachet rond bleu « CENTRE DE SANTÉ » avec une croix au centre ; une flèche courbe orange ; un pictogramme de seringue…' });
    const st = el('select', { class: 'tia-t' }, ['Plat, couleurs franches', 'Contour seulement (trait noir)', 'Logo / cachet', 'Pictogramme simple', 'Illustration détaillée'].map(v => el('option', null, v)));
    let svg = null, cv = null; const prev = el('div');
    const gen = async () => {
      if (!ta.value.trim()) return note('Décrivez la forme à dessiner', true);
      const t = await safe(() => ask('Dessine en SVG : ' + ta.value.trim() + '\nStyle : ' + st.value + '.\nContraintes : un seul élément <svg> complet avec xmlns et viewBox="0 0 512 512", fond transparent (aucun rectangle de fond), formes vectorielles uniquement (path, circle, rect, polygon, text), aucune image externe, aucun script. Si du texte est demandé, utilise font-family="Arial". Réponds uniquement par le code SVG.', { system: 'Tu es un illustrateur vectoriel. Tu réponds uniquement par du code SVG valide.', temp: 0.7, raw: true, busy: 'L\'IA dessine…' }));
      if (!t) return; svg = cleanSvg(t); if (!svg) return note('L\'IA n\'a pas renvoyé de dessin : réessayez.', true);
      cv = await safe(() => svgToCanvas(svg, 1600)); prev.innerHTML = ''; if (cv) { const im = el('img', { class: 'tia-prev', src: cv.toDataURL() }); prev.append(im); }
    };
    const r = await dlg('🎨 Dessiner une forme avec l\'IA', el('div', null, el('div', { class: 'tia-n' }, 'Décrivez la forme, le pictogramme ou le cachet souhaité.'), ta, el('div', { class: 'tia-n' }, 'Style'), st, el('div', { class: 'tia-r', style: 'margin-top:8px' }, el('button', { class: 'tia-btn gold', onclick: gen }, '✨ Générer / régénérer')), prev,
      el('div', { class: 'tia-n' }, 'Astuce : après l\'insertion, « ✏️ Vectoriser » transforme le dessin en tracé modifiable.')),
      [{ label: 'Annuler', cls: 'sec', value: null }, { label: 'Insérer', check: async () => { if (!cv) { await gen(); } return !!cv; }, value: () => ({ cv, svg }) }]);
    return r;
  }

  /* ---------- panneau principal ---------- */
  /* ctx : { text, onText(t,mode), image:()=>Promise<canvas>, onImage(cv,label), onNewText(t,label), onNewImage(cv,label), docText:()=>Promise<string>, pageImage:()=>Promise<canvas> } */
  async function hub(ctx) {
    ctx = ctx || {};
    const c = cfg(), provName = { gemini: 'Gemini', groq: 'Groq', local: 'IA locale de Chrome' }[c.prov] || 'Gemini';
    const ready = c.prov === 'local' ? hasLocal() : c.prov === 'groq' ? !!c.qk : !!c.gk;
    let picked = null;
    const pick = f => () => { picked = f; back && back._close && back._close(null); };
    let back = null;
    const A = (lab, f) => el('button', { class: 'tia-a', onclick: pick(f) }, lab);
    const secs = [];
    if (ctx.text != null && ctx.onText) {
      secs.push(el('div', { class: 'tia-s' }, 'Texte sélectionné'), el('div', { class: 'tia-n' }, '« ' + (ctx.text.length > 90 ? ctx.text.slice(0, 90) + '…' : ctx.text) + ' »'),
        el('div', { class: 'tia-grid' }, TEXT_ACTIONS.map(([lab, p]) => A(lab, async () => {
          if (!ctx.text.trim()) return note('Le texte est vide', true);
          const t = await safe(() => ask(p + '\n\nTexte :\n' + ctx.text)); if (t == null) return;
          const r = await resultDlg(lab, t, [['add', 'Ajouter dessous', 'sec'], ['replace', 'Remplacer le texte']]); if (r) ctx.onText(r.text, r.mode);
        })), A('💬 Consigne libre…', async () => {
          const q = await dlg('💬 Consigne libre', el('div', null, el('div', { class: 'tia-n' }, 'Que doit faire l\'IA avec ce texte ?'), el('textarea', { class: 'tia-t', id: 'tiaQ', style: 'min-height:80px', placeholder: 'Ex. : ajoute une phrase de remerciement à la fin' })), [{ label: 'Annuler', cls: 'sec', value: null }, { label: 'Lancer', value: () => document.getElementById('tiaQ').value }]);
          if (!q || !q.trim()) return;
          const t = await safe(() => ask(q.trim() + '\n\nTexte :\n' + ctx.text)); if (t == null) return;
          const r = await resultDlg('Résultat', t, [['add', 'Ajouter dessous', 'sec'], ['replace', 'Remplacer le texte']]); if (r) ctx.onText(r.text, r.mode);
        })));
    }
    if (ctx.image && (ctx.onImage || ctx.onNewText)) {
      secs.push(el('div', { class: 'tia-s' }, 'Image sélectionnée'), el('div', { class: 'tia-grid' },
        ctx.onImage ? A('✂️ Supprimer le fond', async () => { const cv = await safe(ctx.image); if (!cv) return; const o = await bgDialog(cv); if (o) ctx.onImage(o, 'fond supprimé'); }) : null,
        ctx.onNewText ? A('🔤 Lire le texte de l\'image', async () => { const cv = await safe(ctx.image); if (!cv) return; const t = await safe(() => ask('Recopie fidèlement tout le texte lisible de cette image, dans l\'ordre de lecture, en gardant les retours à la ligne. N\'ajoute rien.', { images: [cv], busy: 'Lecture de l\'image…' })); if (t == null) return; const r = await resultDlg('Texte lu dans l\'image', t, [['new', 'Insérer comme texte']]); if (r) ctx.onNewText(r.text, 'Texte lu'); }) : null,
        ctx.onNewText ? A('🖼 Décrire l\'image', async () => { const cv = await safe(ctx.image); if (!cv) return; const t = await safe(() => ask('Décris cette image en quelques phrases claires, en français.', { images: [cv], busy: 'Analyse de l\'image…' })); if (t == null) return; const r = await resultDlg('Description', t, [['new', 'Insérer comme texte']]); if (r) ctx.onNewText(r.text, 'Description'); }) : null));
    }
    if (ctx.docText || ctx.pageImage) {
      secs.push(el('div', { class: 'tia-s' }, 'Document ouvert'), el('div', { class: 'tia-grid' },
        ctx.docText ? A('📝 Résumer le document', async () => { const d = await safe(ctx.docText); if (d == null) return; if (!d.trim()) return note('Ce PDF ne contient pas de texte (scan ?) : utilisez « Lire la page » ', true); const t = await safe(() => ask('Résume ce document en français : d\'abord une phrase sur sa nature, puis les points importants en liste à puces (•), puis les dates, montants et actions à faire s\'il y en a.\n\nDocument :\n' + d.slice(0, 60000), { busy: 'Lecture du document…' })); if (t == null) return; const r = await resultDlg('Résumé du document', t, ctx.onNewText ? [['copy', 'Copier', 'sec'], ['new', 'Insérer comme texte']] : [['copy', 'Copier']]); if (r) r.mode === 'copy' ? copy(r.text) : ctx.onNewText(r.text, 'Résumé'); }) : null,
        ctx.docText ? A('❓ Poser une question', async () => { const d = await safe(ctx.docText); if (d == null) return; const q = await dlg('❓ Question sur le document', el('textarea', { class: 'tia-t', id: 'tiaQ2', style: 'min-height:70px', placeholder: 'Ex. : quelle est la date limite ? quel est le montant total ?' }), [{ label: 'Annuler', cls: 'sec', value: null }, { label: 'Demander', value: () => document.getElementById('tiaQ2').value }]); if (!q || !q.trim()) return; const t = await safe(() => ask('Réponds à la question en t\'appuyant uniquement sur le document. Si la réponse n\'y est pas, dis-le.\n\nQuestion : ' + q + '\n\nDocument :\n' + d.slice(0, 60000), { busy: 'Recherche dans le document…' })); if (t == null) return; const r = await resultDlg('Réponse', t, [['copy', 'Copier']]); if (r) copy(r.text); }) : null,
        ctx.pageImage ? A('🔤 Lire la page (scan)', async () => { const cv = await safe(ctx.pageImage); if (!cv) return; const t = await safe(() => ask('Recopie fidèlement tout le texte de cette page scannée, dans l\'ordre de lecture, en gardant les paragraphes et les retours à la ligne. N\'ajoute rien.', { images: [cv], busy: 'Lecture de la page…' })); if (t == null) return; const r = await resultDlg('Texte de la page', t, ctx.onNewText ? [['copy', 'Copier', 'sec'], ['new', 'Insérer comme texte']] : [['copy', 'Copier']]); if (r) r.mode === 'copy' ? copy(r.text) : ctx.onNewText(r.text, 'Texte de la page'); }) : null));
    }
    if (ctx.onNewText || ctx.onNewImage) {
      secs.push(el('div', { class: 'tia-s' }, 'Créer'), el('div', { class: 'tia-grid' },
        ctx.onNewText ? A('✍️ Rédiger un texte', async () => {
          const q = await dlg('✍️ Rédiger avec l\'IA', el('div', null, el('div', { class: 'tia-n' }, 'Décrivez le texte à rédiger.'), el('textarea', { class: 'tia-t', id: 'tiaQ3', style: 'min-height:90px', placeholder: 'Ex. : note de service informant le personnel de la réunion de lundi à 9 h sur l\'hygiène' })), [{ label: 'Annuler', cls: 'sec', value: null }, { label: 'Rédiger', value: () => document.getElementById('tiaQ3').value }]);
          if (!q || !q.trim()) return; const t = await safe(() => ask('Rédige en français : ' + q.trim() + '\nLaisse entre crochets les informations que tu ne connais pas, comme [Date].', { temp: 0.6, busy: 'Rédaction…' })); if (t == null) return;
          const r = await resultDlg('Texte rédigé', t, [['new', 'Insérer']]); if (r) ctx.onNewText(r.text, 'Texte IA');
        }) : null,
        ctx.onNewImage ? A('🎨 Dessiner une forme', async () => { const r = await drawShape(); if (r && r.cv) ctx.onNewImage(r.cv, 'Dessin IA'); }) : null));
    }
    const head = el('div', { class: 'tia-n' }, ready ? 'Fournisseur : ' + provName + (c.prov === 'gemini' && c.gm ? ' (' + c.gm + ')' : '') : '⚠ Aucune clé enregistrée : touchez « Réglages » pour ajouter une clé gratuite.', ' · Le détourage fonctionne sans clé.');
    const p = dlg('🤖 Assistant IA', el('div', null, head, secs.length ? secs : el('p', null, 'Sélectionnez un texte ou une image pour voir les actions possibles.')), [{ label: '⚙ Réglages', cls: 'sec', value: 'set' }, { label: 'Fermer', value: null }]);
    back = document.querySelector('.tia-back:last-of-type');
    const v = await p;
    if (v === 'set') { await settings(); return; }
    if (picked) await picked();
  }
  function copy(t) { try { navigator.clipboard.writeText(t).then(() => note('Copié'), () => note('Copie impossible', true)); } catch (e) { note('Copie impossible', true); } }

  window.TIA = { hub, settings, ask, removeBg, bgDialog, drawShape, hasLocal, cfg, note, isMobile: MOBILE,
    about: 'Assistant IA : intégration réalisée par Claude (Anthropic) à la demande de NKENLIFACK Florent TASSO\' NDOMBOU ; texte et images par Gemini (Google), Groq ou l\'IA locale de Chrome (Gemini Nano, ordinateur uniquement) ; détourage par le modèle RMBG-1.4 de BRIA AI exécuté avec Transformers.js (Hugging Face).' };
})();
