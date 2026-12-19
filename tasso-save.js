/* TASSO' — choix du lieu d'enregistrement des fichiers (v73)
   Conçu et approuvé par NKENLIFACK Florent TASSO' NDOMBOU ; code écrit par Claude (Anthropic).
   TSAVE.save(data, nom, type) renvoie :
     true  -> fichier écrit à l'endroit choisi
     false -> l'utilisateur a annulé
     null  -> pas de choix possible ici : l'appelant télécharge comme avant (dossier Téléchargements) */
(function () {
  if (window.TSAVE) return;
  const LSK = 'tsave.mode';
  const canPick = () => typeof window.showSaveFilePicker === 'function';
  const canDir = () => typeof window.showDirectoryPicker === 'function';
  const getMode = () => { try { return localStorage.getItem(LSK) || 'ask'; } catch (e) { return 'ask'; } };
  const setMode = m => { try { localStorage.setItem(LSK, m); } catch (e) { } };
  /* le dossier choisi est gardé dans IndexedDB (un « handle » ne passe pas par localStorage) */
  function db() { return new Promise((res, rej) => { const r = indexedDB.open('tasso-save', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function idb(op, v) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('k', op === 'get' ? 'readonly' : 'readwrite'), s = t.objectStore('k'); const r = op === 'get' ? s.get('dir') : op === 'del' ? s.delete('dir') : s.put(v, 'dir'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  const TYPES = { pdf: ['Document PDF', 'application/pdf'], png: ['Image PNG', 'image/png'], jpg: ['Image JPG', 'image/jpeg'], jpeg: ['Image JPG', 'image/jpeg'], webp: ['Image WebP', 'image/webp'], tif: ['Image TIFF', 'image/tiff'], tiff: ['Image TIFF', 'image/tiff'], bmp: ['Image BMP', 'image/bmp'], svg: ['Image SVG', 'image/svg+xml'], zip: ['Archive ZIP', 'application/zip'], json: ['Données JSON', 'application/json'], tpa: ['Projet Atelier', 'application/json'], txt: ['Texte', 'text/plain'], csv: ['Tableau CSV', 'text/csv'], docx: ['Document Word', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], html: ['Page web', 'text/html'], vcf: ['Contact', 'text/vcard'] };
  const ext = n => ((n || '').match(/\.([a-z0-9]+)$/i) || [])[1] || '';
  const toBlob = (d, type) => d instanceof Blob ? d : new Blob([d], { type: type || 'application/octet-stream' });
  async function writeHandle(fh, blob) { const w = await fh.createWritable(); await w.write(blob); await w.close(); }
  async function freeName(dir, name) {
    const m = name.match(/^(.*?)(\.[^.]*)?$/), base = m[1], e = m[2] || '';
    for (let i = 1; i < 500; i++) { const n = i === 1 ? name : `${base} (${i})${e}`; try { await dir.getFileHandle(n); } catch (er) { return n; } }
    return base + '_' + Date.now() + e;
  }
  /* v77 : pour une image, le type se choisit dans la fenêtre « Enregistrer sous » (PNG, JPG, WebP) et le fichier est converti */
  const IMG = ['png', 'jpg', 'webp'];
  const isImg = x => ['png', 'jpg', 'jpeg', 'webp'].includes(x);
  async function convert(blob, to) {
    const mime = TYPES[to][1]; if (blob.type === mime) return blob;
    const bm = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
    const x = c.getContext('2d'); if (to === 'jpg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(bm, 0, 0);
    return new Promise(r => c.toBlob(r, mime, 0.92));
  }
  async function pickSave(blob, name) {
    const x = ext(name).toLowerCase(), t = TYPES[x];
    const opts = { suggestedName: name, id: 'tasso' + (pickSave.sub ? '-' + pickSave.sub.replace(/[^a-z]/gi, '').slice(0, 20) : '') };
    if (isImg(x)) { const first = x === 'jpeg' ? 'jpg' : x; opts.types = [first, ...IMG.filter(k => k !== first)].map(k => ({ description: TYPES[k][0], accept: { [TYPES[k][1]]: ['.' + k] } })); }
    else if (t) opts.types = [{ description: t[0], accept: { [t[1]]: ['.' + x] } }];
    const fh = await window.showSaveFilePicker(opts);
    let out = blob; const y = ext(fh.name).toLowerCase();
    if (isImg(x) && isImg(y) && y !== x) out = await convert(blob, y === 'jpeg' ? 'jpg' : y);
    await writeHandle(fh, out); return fh.name;
  }
  /* téléphone : le navigateur ne laisse pas choisir le dossier ; on demande au moins le nom et, pour une image, le format */
  function phoneDialog(blob, name) {
    return new Promise(res => {
      const x = ext(name).toLowerCase(), base = name.replace(/\.[^.]*$/, '');
      const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(5,12,25,.6);display:flex;align-items:center;justify-content:center;padding:14px;font:15px system-ui,sans-serif';
      w.innerHTML = `<div style="background:#fff;color:#16233a;border-radius:14px;max-width:440px;width:100%;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,.45)"><h3 style="margin:0 0 10px">💾 Enregistrer sous</h3>
        <label style="display:block;margin:6px 0 2px">Nom du fichier</label><input id="tsN" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid #c9d3e3;border-radius:8px;font:inherit">
        <label style="display:block;margin:10px 0 2px">Format</label><select id="tsF" style="width:100%;padding:9px;border:1px solid #c9d3e3;border-radius:8px;font:inherit"></select>
        <p style="margin:10px 0 0;color:#46546b;font-size:13px">Sur ce téléphone, le fichier va dans <b>Téléchargements</b> (Chrome ne laisse pas choisir le dossier). Vous pourrez ensuite le déplacer avec l'application Fichiers, ou l'envoyer avec 📤 Partager.</p>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button id="tsC" style="border:1px solid #c9d3e3;background:#f3f6fb;border-radius:9px;padding:9px 14px;font:inherit">Annuler</button><button id="tsO" style="border:0;background:#16233a;color:#fff;border-radius:9px;padding:9px 16px;font:inherit;font-weight:700">Enregistrer</button></div></div>`;
      document.body.append(w);
      const n = w.querySelector('#tsN'), f = w.querySelector('#tsF'); n.value = base;
      const opts = isImg(x) ? IMG : [x || 'bin']; opts.forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = (TYPES[k] ? TYPES[k][0] : k.toUpperCase()) + ' (.' + k + ')'; f.append(o); }); f.value = x === 'jpeg' ? 'jpg' : (x || 'bin'); f.disabled = opts.length < 2;
      w.querySelector('#tsC').onclick = () => { w.remove(); res(false); };
      w.querySelector('#tsO').onclick = async () => { const k = f.value, nm = (n.value.trim() || base).replace(/[\\/:*?"<>|]+/g, '_') + (k === 'bin' ? '' : '.' + k); w.remove(); let out = blob; if (isImg(x) && k !== x) { try { out = await convert(blob, k); } catch (e) { } } dlBlob(out, nm); note('Enregistré dans Téléchargements : ' + nm); res(true); };
    });
  }
  function dlBlob(blob, nm) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nm; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  /* quand le navigateur refuse la fenêtre « Enregistrer sous » (traitement trop long après le clic), on propose un bouton */
  function askClick(blob, name) {
    return new Promise(res => {
      document.querySelectorAll('.tsave-ask').forEach(x => x.remove());
      const b = document.createElement('div'); b.className = 'tsave-ask';
      b.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100000;background:#16233a;color:#fff;border:1px solid #f2c230;border-radius:12px;padding:10px 12px;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:94vw;font:14px system-ui,sans-serif';
      const sp = document.createElement('span'); sp.textContent = '« ' + name + ' » est prêt.';
      const mk = (t, pri) => { const x = document.createElement('button'); x.textContent = t; x.style.cssText = 'border:0;border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer;' + (pri ? 'background:#f2c230;color:#16233a;font-weight:700' : 'background:#2c3d5a;color:#fff'); return x; };
      const go = mk('📁 Enregistrer sous…', true), dl = mk('⬇ Téléchargements'), no = mk('✕');
      go.onclick = async () => { try { const n = await pickSave(blob, name); b.remove(); res(n ? true : false); } catch (e) { if (e && e.name === 'AbortError') { b.remove(); res(false); } } };
      dl.onclick = () => { b.remove(); res(null); }; no.onclick = () => { b.remove(); res(false); };
      b.append(sp, go, dl, no); document.body.append(b);
    });
  }
  function note(t) { try { if (typeof window.toast === 'function') return window.toast(t); } catch (e) { } }
  /* ---------- v79 : une copie de chaque document enregistré est gardée dans l'application ---------- */
  const CMAX = 300 * 1024 * 1024; /* 300 Mo au plus : les plus anciennes copies partent d'abord */
  function cdb() { return new Promise((res, rej) => { const r = indexedDB.open('tasso-copies', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function cAll() { const d = await cdb(); return new Promise((res, rej) => { const r = d.transaction('c').objectStore('c').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); }); }
  async function cDel(id) { const d = await cdb(); return new Promise(res => { const t = d.transaction('c', 'readwrite'); t.objectStore('c').delete(id); t.oncomplete = res; t.onerror = res; }); }
  async function keepCopy(blob, name, sub) {
    try {
      const d = await cdb();
      await new Promise((res, rej) => { const t = d.transaction('c', 'readwrite'); t.objectStore('c').add({ name, sub: sub || '', type: blob.type || '', size: blob.size, date: Date.now(), blob }); t.oncomplete = res; t.onerror = () => rej(t.error); });
      const all = (await cAll()).sort((a, b) => a.date - b.date); let tot = all.reduce((n, x) => n + (x.size || 0), 0);
      for (const x of all) { if (tot <= CMAX) break; await cDel(x.id); tot -= x.size || 0; }
    } catch (e) { console.warn('TSAVE copie', e); }
  }
  const fmtSz = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko';
  async function copies() {
    document.querySelectorAll('.tsave-cop').forEach(x => x.remove());
    const w = document.createElement('div'); w.className = 'tsave-cop'; w.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(5,12,25,.6);display:flex;align-items:center;justify-content:center;padding:12px;font:15px system-ui,sans-serif';
    const box = document.createElement('div'); box.style.cssText = 'background:#fff;color:#16233a;border-radius:14px;max-width:620px;width:100%;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.45)';
    w.append(box); document.body.append(w);
    const close = () => w.remove(); w.onclick = e => { if (e.target === w) close(); };
    async function draw() {
      const all = (await cAll()).sort((a, b) => b.date - a.date), tot = all.reduce((n, x) => n + (x.size || 0), 0);
      box.innerHTML = `<div style="display:flex;align-items:center;gap:8px;padding:14px 16px 6px"><h3 style="margin:0;flex:1">🗄 Copies conservées</h3><button data-a="x" style="border:0;background:none;font-size:20px;cursor:pointer">✕</button></div>
        <p style="margin:0 16px 8px;color:#46546b;font-size:13px">Chaque document enregistré par le logiciel est aussi gardé ici, sur cet appareil (${all.length} copie(s), ${fmtSz(tot)} sur 300 Mo ; les plus anciennes partent d'abord).</p>
        <div style="overflow:auto;padding:0 10px 10px;flex:1">${all.length ? all.map(x => `<div style="display:flex;gap:8px;align-items:center;border-top:1px solid #e3e8f0;padding:8px 6px"><div style="flex:1;min-width:0"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x.sub ? '📁 ' + String(x.sub).replace(/</g, '&lt;') + ' › ' : ''}${String(x.name).replace(/</g, '&lt;')}</div><small style="color:#46546b">${new Date(x.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} · ${fmtSz(x.size || 0)}</small></div><button data-a="s" data-i="${x.id}" title="Enregistrer sous" style="border:0;background:#f3f6fb;border-radius:8px;padding:7px 9px;cursor:pointer">💾</button><button data-a="p" data-i="${x.id}" title="Partager" style="border:0;background:#f3f6fb;border-radius:8px;padding:7px 9px;cursor:pointer">📤</button><button data-a="d" data-i="${x.id}" title="Supprimer cette copie" style="border:0;background:#fdecec;border-radius:8px;padding:7px 9px;cursor:pointer">🗑</button></div>`).join('') : '<p style="padding:16px;color:#46546b">Aucune copie pour l\'instant.</p>'}</div>`;
      box.querySelector('[data-a=x]').onclick = close;
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = async () => {
        const id = +b.dataset.i, x = (await cAll()).find(y => y.id === id); if (!x) return;
        if (b.dataset.a === 's') { const r = await save(x.blob, x.name, x.type, true); if (r === null) dlBlob(x.blob, x.name); }
        else if (b.dataset.a === 'p') { try { await navigator.share({ files: [new File([x.blob], x.name, { type: x.type })], title: x.name }); } catch (e) { } }
        else if (b.dataset.a === 'd') { if (confirm('Supprimer définitivement la copie « ' + x.name + ' » ?')) { await cDel(id); draw(); } }
      });
    }
    draw();
  }
  /* sub : sous-dossier de rangement (« Signatures », « Modèles texte »…) */
  async function save(data, name, type, noCopy, sub) {
    const mode = getMode(), blob = toBlob(data, type);
    if (!noCopy) await keepCopy(blob, name, sub);
    if (mode === 'dl') return null;
    if (mode === 'folder' && canDir()) {
      try {
        const dir = await idb('get');
        if (dir) {
          let p = await dir.queryPermission({ mode: 'readwrite' });
          if (p !== 'granted') { try { p = await dir.requestPermission({ mode: 'readwrite' }); } catch (e) { } }
          if (p === 'granted') { const D = sub ? await dir.getDirectoryHandle(sub, { create: true }) : dir; const n = await freeName(D, name), fh = await D.getFileHandle(n, { create: true }); await writeHandle(fh, blob); note('Enregistré dans « ' + dir.name + (sub ? '/' + sub : '') + ' » : ' + n); return true; }
        }
      } catch (e) { console.warn('TSAVE dossier', e); }
      /* dossier indisponible : on demande */
    }
    if (!canPick()) return mode === 'ask' && matchMedia('(pointer:coarse)').matches ? phoneDialog(blob, sub ? sub.replace(/[^\p{L}\p{N}]+/gu, '_') + '_' + name : name) : null;
    try { pickSave.sub = sub || ''; const n = await pickSave(blob, name); if (n) note('Enregistré : ' + n); return true; }
    catch (e) {
      if (e && e.name === 'AbortError') return false;
      if (e && (e.name === 'SecurityError' || e.name === 'NotAllowedError')) return askClick(blob, name);
      console.warn('TSAVE', e); return null;
    }
  }
  /* réglage : où enregistrer les fichiers travaillés */
  async function settings() {
    document.querySelectorAll('.tsave-set').forEach(x => x.remove());
    let dir = null; try { dir = await idb('get'); } catch (e) { }
    const w = document.createElement('div'); w.className = 'tsave-set';
    w.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(5,12,25,.6);display:flex;align-items:center;justify-content:center;padding:14px;font:15px system-ui,sans-serif';
    const box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#16233a;border-radius:14px;max-width:520px;width:100%;padding:18px 18px 14px;box-shadow:0 20px 50px rgba(0,0,0,.45);max-height:90vh;overflow:auto';
    const m = getMode(), pc = canPick();
    box.innerHTML = `<h3 style="margin:0 0 10px">📁 Emplacement des fichiers</h3>
      <p style="margin:0 0 10px;color:#46546b">Où enregistrer les PDF, images et projets produits par le logiciel ?</p>
      ${pc ? '' : '<p style="background:#fff6d6;border-radius:8px;padding:8px 10px;margin:0 0 10px">Sur cet appareil, le navigateur ne laisse pas choisir le dossier : les fichiers vont dans <b>Téléchargements</b>. Après l\'enregistrement, le bouton <b>📤 Partager</b> permet de les envoyer ailleurs (Drive, WhatsApp, carte mémoire…).</p>'}
      <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="tsm" value="ask" ${m === 'ask' ? 'checked' : ''} ${pc ? '' : 'disabled'}><span><b>Demander à chaque fois</b><br><small>La fenêtre « Enregistrer sous » s'ouvre : vous choisissez le dossier et le nom.</small></span></label>
      <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="tsm" value="folder" ${m === 'folder' ? 'checked' : ''} ${canDir() ? '' : 'disabled'}><span><b>Toujours dans ce dossier :</b> <span id="tsDir">${dir ? '« ' + dir.name + ' »' : 'aucun dossier choisi'}</span><br><button type="button" id="tsPick" style="margin-top:4px;border:1px solid #c9d3e3;background:#f3f6fb;border-radius:8px;padding:6px 10px;cursor:pointer" ${canDir() ? '' : 'disabled'}>📂 Choisir le dossier…</button></span></label>
      <label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="tsm" value="dl" ${m === 'dl' || !pc ? 'checked' : ''}><span><b>Dossier Téléchargements</b><br><small>Comme avant, sans question.</small></span></label>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" id="tsOk" style="border:0;background:#16233a;color:#fff;border-radius:9px;padding:9px 16px;font-weight:700;cursor:pointer">OK</button></div>`;
    w.append(box); document.body.append(w);
    const pick = box.querySelector('#tsPick');
    if (pick) pick.onclick = async () => { try { const d = await window.showDirectoryPicker({ id: 'tasso', mode: 'readwrite' }); await idb('put', d); box.querySelector('#tsDir').textContent = '« ' + d.name + ' »'; box.querySelector('input[value=folder]').checked = true; } catch (e) { } };
    return new Promise(res => {
      const close = () => { const r = box.querySelector('input[name=tsm]:checked'); if (r) setMode(r.value); if (r && r.value === 'folder') idb('get').then(d => { if (!d) setMode('ask'); }); w.remove(); res(); };
      box.querySelector('#tsOk').onclick = close; w.onclick = e => { if (e.target === w) close(); };
    });
  }
  async function label() { const m = getMode(); if (m === 'dl' || !canPick()) return 'Téléchargements'; if (m === 'folder') { try { const d = await idb('get'); if (d) return 'dossier « ' + d.name + ' »'; } catch (e) { } } return 'demander à chaque fois'; }
  /* ---------- v77 : envoi par Bluetooth ---------- */
  const LOCAL = location.hostname === '127.0.0.1' && location.port === '8765';
  const origShare = navigator.share ? navigator.share.bind(navigator) : null, origCan = navigator.canShare ? navigator.canShare.bind(navigator) : null;
  const b64 = async b => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  async function bluetooth(files) {
    files = [].concat(files || []).filter(Boolean); if (!files.length) return false;
    if (LOCAL) { /* PC (version Windows) : l'Assistant de transfert Bluetooth de Windows */
      let last = '';
      for (let i = 0; i < files.length; i++) { const f = files[i]; const r = await fetch('/__bt', { method: 'POST', headers: { 'x-tasso': '1', 'x-name': encodeURIComponent(f.name || 'fichier'), 'x-last': i === files.length - 1 ? '1' : '0', 'content-type': 'text/plain' }, body: await b64(f) }); last = await r.text(); }
      if (last === 'ok') note('Assistant Bluetooth ouvert : choisissez l\'appareil, puis « Parcourir » et collez (Ctrl+V) le chemin du fichier, déjà copié. Le dossier du fichier est aussi ouvert.');
      else if (last === 'sansbluetooth') note('Ce PC n\'a pas l\'assistant Bluetooth : le fichier est dans le dossier ouvert, envoyez-le par clic droit › Envoyer vers › Périphérique Bluetooth.');
      else note('Envoi Bluetooth impossible (' + last + ').');
      return last === 'ok';
    }
    if (origShare && (!origCan || origCan({ files }))) { /* téléphone : la liste de partage d'Android, où se trouve Bluetooth */
      note('Dans la liste qui s\'ouvre, choisissez « Bluetooth », puis l\'appareil.');
      try { await origShare({ files }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; throw e; }
    }
    note('Bluetooth n\'est pas accessible depuis ce navigateur : enregistrez le fichier, puis faites clic droit › Envoyer vers › Périphérique Bluetooth (Windows).'); return false;
  }
  /* toutes les commandes « Partager » du logiciel passent par ce choix : applications, Bluetooth, enregistrer sous */
  function chooser(data) {
    return new Promise((res, rej) => {
      const files = data.files || [];
      const w = document.createElement('div'); w.className = 'tsave-share'; w.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(5,12,25,.55);display:flex;align-items:flex-end;justify-content:center;font:15px system-ui,sans-serif';
      const box = document.createElement('div'); box.style.cssText = 'background:#fff;color:#16233a;border-radius:16px 16px 0 0;max-width:520px;width:100%;padding:14px 14px 18px;box-shadow:0 -10px 40px rgba(0,0,0,.4)';
      box.innerHTML = `<div style="font-weight:700;margin:0 0 4px">📤 Partager</div><div style="color:#46546b;font-size:13px;margin:0 0 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${files.map(f => f.name).join(', ').replace(/</g, '&lt;')}</div>`;
      const mk = (ic, t, sub, f) => { const b = document.createElement('button'); b.style.cssText = 'display:flex;gap:12px;align-items:center;width:100%;text-align:left;border:0;background:#f3f6fb;border-radius:10px;padding:11px 12px;margin:6px 0;font:inherit;cursor:pointer;color:inherit'; b.innerHTML = `<span style="font-size:22px">${ic}</span><span><b>${t}</b><br><small style="color:#46546b">${sub}</small></span>`; b.onclick = () => { w.remove(); f(); }; box.append(b); };
      if (origShare && (!origCan || origCan(data))) mk('📱', 'Applications', 'WhatsApp, e-mail, Drive…', () => origShare(data).then(res, rej));
      mk('📶', 'Bluetooth', LOCAL ? 'Assistant de transfert Bluetooth de Windows' : 'Vers un téléphone ou un ordinateur proche', () => bluetooth(files).then(() => res(), e => rej(e)));
      mk('💾', 'Enregistrer sous…', 'Choisir le nom, le format et l\'emplacement', async () => { for (const f of files) { const r = await save(f, f.name, f.type); if (r === null) dlBlob(f, f.name); } res(); });
      const c = document.createElement('button'); c.textContent = 'Annuler'; c.style.cssText = 'width:100%;border:0;background:none;padding:10px;font:inherit;color:#46546b;cursor:pointer'; c.onclick = () => { w.remove(); rej(new DOMException('Annulé', 'AbortError')); }; box.append(c);
      w.onclick = e => { if (e.target === w) { w.remove(); rej(new DOMException('Annulé', 'AbortError')); } };
      w.append(box); document.body.append(w);
    });
  }
  try {
    navigator.share = function (data) { if (data && data.files && data.files.length) return chooser(data); return origShare ? origShare(data) : Promise.reject(new DOMException('Partage indisponible', 'NotAllowedError')); };
    navigator.canShare = function (data) { if (data && data.files && data.files.length) return true; return origCan ? origCan(data) : !!origShare; };
  } catch (e) { }
  window.TSAVE = { save, settings, label, getMode, setMode, canPick, bluetooth, copies, keepCopy };
})();
