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
  async function pickSave(blob, name) {
    const x = ext(name).toLowerCase(), t = TYPES[x];
    const opts = { suggestedName: name, id: 'tasso' };
    if (t) opts.types = [{ description: t[0], accept: { [t[1]]: ['.' + x] } }];
    const fh = await window.showSaveFilePicker(opts);
    await writeHandle(fh, blob); return fh.name;
  }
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
  async function save(data, name, type) {
    const mode = getMode(), blob = toBlob(data, type);
    if (mode === 'dl') return null;
    if (mode === 'folder' && canDir()) {
      try {
        const dir = await idb('get');
        if (dir) {
          let p = await dir.queryPermission({ mode: 'readwrite' });
          if (p !== 'granted') { try { p = await dir.requestPermission({ mode: 'readwrite' }); } catch (e) { } }
          if (p === 'granted') { const n = await freeName(dir, name), fh = await dir.getFileHandle(n, { create: true }); await writeHandle(fh, blob); note('Enregistré dans « ' + dir.name + ' » : ' + n); return true; }
        }
      } catch (e) { console.warn('TSAVE dossier', e); }
      /* dossier indisponible : on demande */
    }
    if (!canPick()) return null;
    try { const n = await pickSave(blob, name); if (n) note('Enregistré : ' + n); return true; }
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
  window.TSAVE = { save, settings, label, getMode, setMode, canPick };
})();
