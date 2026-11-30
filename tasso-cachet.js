/* TASSO' — Créateur de cachets et tampons (TASSO' DOC/SCAN manager et TASSO' PDF)
   Modèles modifiables (rond, ovale, rectangle, dateur, croix médicale…) ou cachet vierge ; texte sur cercle,
   double bordure, icône ou logo au centre, date du jour, effet d'encre, rotation ; enregistrement de « Mes cachets ».
   Demandé par NKENLIFACK Florent TASSO' NDOMBOU ; programmé par Claude (Anthropic). */
(function () {
  'use strict';
  if (window.TCACHET) return;
  const LS = 'tasso_cachets';
  const today = () => { const d = new Date(); return [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((v, i) => i < 2 ? String(v).padStart(2, '0') : v).join('/'); };
  const BASE = { shape: 'round', ratio: 1, color: '#1f3a93', font: 'Arial', bold: true, ring: 6, ring2: true, ring2w: 3, gap: 14, dots: false,
    top: '', bottom: '', arcSize: 64, sep: '★', center: '', centerSize: 70, icon: 'none', iconSize: 30, logo: null, date: false, datePos: 'bottom', ink: 0, rot: 0, opacity: 100 };
  const MODELES = [
    ['Rond officiel', { shape: 'round', top: 'CENTRE DE SANTÉ DÉÏ GRACIA', bottom: 'NKOZOA — CAMEROUN', center: 'LA\nDIRECTION', sep: '★', centerSize: 72 }],
    ['Rond + croix médicale', { shape: 'round', top: 'CENTRE DE SANTÉ', bottom: 'DÉÏ GRACIA', center: '', icon: 'croix', iconSize: 36, sep: '★' }],
    ['Rond dateur « Reçu le »', { shape: 'round', top: 'SECRÉTARIAT', bottom: 'COURRIER ARRIVÉE', center: 'REÇU LE', date: true, datePos: 'bottom', centerSize: 60, sep: '•', color: '#b3261e' }],
    ['Ovale entreprise', { shape: 'oval', ratio: 0.62, top: 'NOM DE LA STRUCTURE', bottom: 'VILLE — PAYS', center: 'SERVICE\nCOMPTABILITÉ', centerSize: 64, sep: '•' }],
    ['Rectangle « Payé »', { shape: 'rect', ratio: 0.42, ring: 9, ring2: true, center: 'PAYÉ', centerSize: 150, date: true, datePos: 'bottom', color: '#1b7a3a', bold: true }],
    ['Copie certifiée conforme', { shape: 'rect', ratio: 0.5, ring: 6, ring2: false, center: 'COPIE CERTIFIÉE\nCONFORME À L\'ORIGINAL', centerSize: 74, date: true, datePos: 'bottom', color: '#1f3a93' }],
    ['« Urgent » / « Confidentiel »', { shape: 'rrect', ratio: 0.36, ring: 10, ring2: true, center: 'URGENT', centerSize: 170, color: '#c62828', ink: 35, rot: -8 }],
    ['Rectangle avec signature', { shape: 'rect', ratio: 0.62, ring: 5, ring2: false, center: 'LE DIRECTEUR\n\n\n…………………………', centerSize: 62, color: '#1f3a93' }],
    ['Vierge (fichier vide)', { shape: 'none', ring: 0, ring2: false, top: '', bottom: '', center: '', sep: '', icon: 'none' }]
  ];

  /* ---------- dessin ---------- */
  function fontCss(S, px) { return (S.bold ? '700 ' : '400 ') + Math.round(px) + 'px "' + S.font + '", Arial, sans-serif'; }
  function ellTable(rx, ry) { const N = 2880, T = [], L = [0]; for (let i = 0; i <= N; i++) T.push(-Math.PI * 2 + i / N * 4 * Math.PI); for (let i = 1; i <= N; i++) { const a = T[i - 1], b = T[i]; L.push(L[i - 1] + Math.hypot(rx * (Math.cos(b) - Math.cos(a)), ry * (Math.sin(b) - Math.sin(a)))); } return { T, L, total: L[N] / 2 }; }
  function tAt(tab, s) { const { T, L } = tab; let lo = 0, hi = L.length - 1; s = Math.max(0, Math.min(L[hi], s)); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] < s) lo = m; else hi = m; } const f = (s - L[lo]) / ((L[hi] - L[lo]) || 1); return T[lo] + (T[hi] - T[lo]) * f; }
  function sAt(tab, t) { const { T, L } = tab; const i = Math.max(0, Math.min(T.length - 2, Math.floor((t - T[0]) / (T[1] - T[0])))); return L[i] + (L[i + 1] - L[i]) * ((t - T[i]) / (T[1] - T[0])); }
  /* texte le long d'une ellipse ; dir = 1 : haut (lecture gauche → droite), -1 : bas */
  function arcText(x, S, txt, rx, ry, tc, dir, px, maxFrac) {
    if (!txt) return;
    const chars = [...txt]; let size = px, tab = ellTable(rx, ry), ws, sp, L;
    for (let k = 0; k < 30; k++) { x.font = fontCss(S, size); sp = size * 0.08; ws = chars.map(c => x.measureText(c).width + sp); L = ws.reduce((a, b) => a + b, 0) - sp; if (L <= tab.total * maxFrac) break; size *= 0.94; }
    const s0 = sAt(tab, tc); let o = -L / 2;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    chars.forEach((c, i) => {
      const mid = o + (ws[i] - sp) / 2, t = tAt(tab, s0 + dir * mid);
      const px2 = rx * Math.cos(t), py2 = ry * Math.sin(t), dx = -rx * Math.sin(t), dy = ry * Math.cos(t);
      let a = Math.atan2(dy, dx); if (dir < 0) a += Math.PI;
      x.save(); x.translate(px2, py2); x.rotate(a); x.fillText(c, 0, 0); x.restore(); o += ws[i];
    });
    return size;
  }
  function ellipsePath(x, rx, ry) { x.beginPath(); x.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); }
  function rrPath(x, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(-w / 2 + r, -h / 2); x.arcTo(w / 2, -h / 2, w / 2, h / 2, r); x.arcTo(w / 2, h / 2, -w / 2, h / 2, r); x.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r); x.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r); x.closePath(); }
  function drawIcon(x, kind, sz, col) {
    x.save(); x.fillStyle = col; x.strokeStyle = col;
    if (kind === 'croix') { const a = sz * 0.34; x.beginPath(); x.rect(-a / 2, -sz / 2, a, sz); x.rect(-sz / 2, -a / 2, sz, a); x.fill(); }
    else if (kind === 'croixc') { x.lineWidth = sz * 0.08; x.beginPath(); x.arc(0, 0, sz / 2, 0, 7); x.stroke(); const s2 = sz * 0.62, a = s2 * 0.34; x.beginPath(); x.rect(-a / 2, -s2 / 2, a, s2); x.rect(-s2 / 2, -a / 2, s2, a); x.fill(); }
    else if (kind === 'etoile') { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? sz * 0.22 : sz / 2, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(r * Math.cos(a), r * Math.sin(a)); } x.closePath(); x.fill(); }
    else if (kind === 'coche') { x.lineWidth = sz * 0.14; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-sz * 0.4, 0); x.lineTo(-sz * 0.1, sz * 0.3); x.lineTo(sz * 0.42, -sz * 0.32); x.stroke(); }
    else if (kind === 'coeur') { x.beginPath(); x.moveTo(0, sz * 0.38); x.bezierCurveTo(-sz * 0.6, -sz * 0.05, -sz * 0.3, -sz * 0.55, 0, -sz * 0.2); x.bezierCurveTo(sz * 0.3, -sz * 0.55, sz * 0.6, -sz * 0.05, 0, sz * 0.38); x.fill(); }
    else if (kind === 'balance') { x.lineWidth = sz * 0.06; x.beginPath(); x.moveTo(0, -sz / 2); x.lineTo(0, sz / 2); x.moveTo(-sz * 0.25, sz / 2); x.lineTo(sz * 0.25, sz / 2); x.moveTo(-sz * 0.45, -sz * 0.3); x.lineTo(sz * 0.45, -sz * 0.3); x.stroke(); [-1, 1].forEach(s => { x.beginPath(); x.arc(s * sz * 0.38, -sz * 0.05, sz * 0.14, 0, Math.PI); x.fill(); }); }
    x.restore();
  }
  function rand(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const logoCache = new Map();
  function logoImg(src) { if (!src) return null; let i = logoCache.get(src); if (!i) { i = new Image(); i.src = src; logoCache.set(src, i); } return i.complete && i.naturalWidth ? i : null; }

  function render(S, W) {
    S = Object.assign({}, BASE, S); W = W || 1200;
    const ratio = S.shape === 'round' ? 1 : S.shape === 'none' ? (S.ratio || 1) : Math.max(0.2, Math.min(1.4, S.ratio || 0.6));
    const H = Math.round(W * ratio), pad = W * 0.03;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.translate(W / 2, H / 2); x.fillStyle = S.color; x.strokeStyle = S.color;
    const w = W - 2 * pad, h = H - 2 * pad, k = W / 1200;
    const ring = S.ring * k, ring2 = S.ring2w * k, gap = S.gap * k;
    let innerW = w, innerH = h;
    const ell = S.shape === 'round' || S.shape === 'oval';
    if (S.shape !== 'none' && ring > 0) {
      x.lineWidth = ring;
      if (ell) ellipsePath(x, w / 2 - ring / 2, h / 2 - ring / 2); else rrPath(x, w - ring, h - ring, S.shape === 'rrect' ? h * 0.18 : 2 * k);
      x.stroke();
    }
    const arcs = ell && (S.top || S.bottom);
    let bandOuter = (S.shape === 'none' ? 0 : ring) + (S.ring2 ? gap * 0.6 : 0);
    if (S.shape !== 'none' && S.ring2) {
      x.lineWidth = ring2; const o = ring + gap;
      if (ell) { if (!arcs) { ellipsePath(x, w / 2 - o, h / 2 - o); x.stroke(); } }
      else { rrPath(x, w - 2 * o, h - 2 * o, S.shape === 'rrect' ? h * 0.13 : 2 * k); x.stroke(); }
      bandOuter = o + ring2;
    }
    if (ell && arcs) {
      const arcPx = S.arcSize * k, band = arcPx * 1.45;
      const rxT = w / 2 - bandOuter - gap * 0.3 - band / 2, ryT = h / 2 - bandOuter - gap * 0.3 - band / 2;
      x.fillStyle = S.color;
      const frac = S.bottom && S.top ? 0.40 : 0.8;
      if (S.top) arcText(x, S, S.top, rxT, ryT, -Math.PI / 2, 1, arcPx, frac);
      if (S.bottom) arcText(x, S, S.bottom, rxT, ryT, Math.PI / 2, -1, arcPx, frac);
      if (S.sep && S.top && S.bottom) { x.font = fontCss(S, arcPx * 0.8); x.textAlign = 'center'; x.textBaseline = 'middle'; [0, Math.PI].forEach(t => { x.fillText(S.sep, rxT * Math.cos(t), ryT * Math.sin(t)); }); }
      const ri = band / 2 + gap * 0.4;
      x.lineWidth = S.ring2 ? ring2 : Math.max(2 * k, ring * 0.6);
      ellipsePath(x, rxT - ri, ryT - ri); if (S.dots) { x.setLineDash([2 * k, 9 * k]); x.lineCap = 'round'; x.lineWidth = 5 * k; } x.stroke(); x.setLineDash([]);
      innerW = 2 * (rxT - ri) * 0.86; innerH = 2 * (ryT - ri) * 0.86;
    } else if (S.shape !== 'none') { const o = bandOuter + gap * 0.6; innerW = w - 2 * o; innerH = h - 2 * o; }
    /* contenu central : icône, logo, lignes, date */
    const lines = String(S.center || '').split('\n'); if (S.date) { if (S.datePos === 'top') lines.unshift(today()); else lines.push(today()); }
    const hasTxt = lines.some(l => l.trim());
    const lg = logoImg(S.logo), iconPx = S.icon !== 'none' || lg ? S.iconSize / 100 * Math.min(innerW, innerH) : 0;
    let size = S.centerSize * k; const lh = 1.18;
    const fit = () => { x.font = fontCss(S, size); const mw = Math.max(...lines.map(l => x.measureText(l).width), 1); const th = hasTxt ? lines.length * size * lh : 0; return [mw, th]; };
    let [mw, th] = fit();
    for (let i = 0; i < 40 && (mw > innerW * 0.96 || th + iconPx * 1.08 > innerH * 0.98); i++) { size *= 0.93; [mw, th] = fit(); }
    let y = -(th + (iconPx ? iconPx * 1.08 : 0)) / 2;
    if (iconPx) {
      if (lg) { const r = Math.min(iconPx / lg.naturalWidth, iconPx / lg.naturalHeight); const lw = lg.naturalWidth * r, lh2 = lg.naturalHeight * r; const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(lw)); t.height = Math.max(1, Math.round(lh2)); const tx = t.getContext('2d'); tx.drawImage(lg, 0, 0, t.width, t.height); if (S.logoTint !== false) { tx.globalCompositeOperation = 'source-in'; tx.fillStyle = S.color; tx.fillRect(0, 0, t.width, t.height); } x.drawImage(t, -lw / 2, y + (iconPx - lh2) / 2); }
      else { x.save(); x.translate(0, y + iconPx / 2); drawIcon(x, S.icon, iconPx, S.color); x.restore(); }
      y += iconPx * 1.08;
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = fontCss(S, size); x.fillStyle = S.color;
    lines.forEach((l, i) => x.fillText(l, 0, y + size * lh * (i + 0.5)));
    /* effet d'encre */
    if (S.ink > 0) {
      const r = rand(7 + Math.round(S.ink)), n = Math.round(S.ink * 22 * W / 1200);
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < n; i++) { x.globalAlpha = 0.25 + r() * 0.7; x.beginPath(); x.arc(r() * W, r() * H, (0.6 + r() * r() * 7) * k, 0, 7); x.fill(); }
      x.globalAlpha = S.ink / 400; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(r() * W, r() * H, (40 + r() * 160) * k, (20 + r() * 70) * k, r() * 3, 0, 7); x.fill(); }
      x.restore();
    }
    let out = c;
    if (S.rot) { const a = S.rot * Math.PI / 180, cw = Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a)), ch = Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a)); out = document.createElement('canvas'); out.width = Math.ceil(cw); out.height = Math.ceil(ch); const o = out.getContext('2d'); o.translate(cw / 2, ch / 2); o.rotate(a); o.drawImage(c, -W / 2, -H / 2); }
    if (S.opacity < 100) { const o2 = document.createElement('canvas'); o2.width = out.width; o2.height = out.height; const ox = o2.getContext('2d'); ox.globalAlpha = S.opacity / 100; ox.drawImage(out, 0, 0); out = o2; }
    return out;
  }

  /* ---------- interface ---------- */
  const css = `.tca-back{position:fixed;inset:0;z-index:2147483100;background:rgba(8,14,24,.55);display:flex;align-items:center;justify-content:center;padding:8px;font:14px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif,'Segoe UI Emoji','Noto Color Emoji'}
.tca{background:#fff;color:#1b2533;border-radius:14px;width:min(980px,100%);height:min(720px,100%);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.tca-h{background:var(--navy,#13233a);color:#fff;padding:10px 14px;font-weight:700;display:flex;gap:8px;align-items:center}.tca-h span{flex:1}.tca-h button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
.tca-b{flex:1;display:flex;min-height:0}.tca-pv{flex:1 1 50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:repeating-conic-gradient(#eef1f5 0 25%,#fff 0 50%) 0 0/18px 18px;padding:10px;min-width:0}
.tca-pv canvas{max-width:100%;max-height:100%;object-fit:contain}
.tca-f{flex:1 1 50%;overflow:auto;padding:10px 14px;border-left:1px solid #e3e7ee;min-width:0}
.tca-f h4{margin:12px 0 4px;color:var(--navy,#13233a);font-size:13px}
.tca-f label{display:block;font-size:12px;color:#4a5566;margin:6px 0 2px}
.tca-f input[type=text],.tca-f textarea,.tca-f select{width:100%;box-sizing:border-box;border:1px solid #c9d1dd;border-radius:8px;padding:7px;font:inherit}
.tca-f textarea{min-height:64px;resize:vertical}.tca-f input[type=range]{width:100%}
.tca-g{display:grid;grid-template-columns:1fr 1fr;gap:6px}.tca-r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tca-ch{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;border-bottom:1px solid #e3e7ee;flex:none}
.tca-ch button{flex:none;border:1px solid #c9d1dd;background:#f4f6f9;border-radius:9px;padding:6px 10px;cursor:pointer;font:600 12px inherit;color:#1b2533;display:flex;flex-direction:column;align-items:center;gap:3px}
.tca-ch button img{width:54px;height:40px;object-fit:contain}
.tca-ft{display:flex;gap:8px;justify-content:flex-end;padding:10px 14px;border-top:1px solid #e3e7ee;flex-wrap:wrap}
.tca-btn{border:0;border-radius:9px;padding:9px 13px;font:600 13px inherit;cursor:pointer;background:#e8ecf2;color:#1b2533}.tca-btn.ok{background:var(--navy,#13233a);color:#fff}
.tca-ink button{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #889;cursor:pointer;padding:0}
@media (max-width:700px){.tca-back{padding:0}.tca{height:100%;width:100%;border-radius:0}
.tca-h{padding:8px 12px}.tca-b{display:block;overflow-y:auto;-webkit-overflow-scrolling:touch}
.tca-pv{position:sticky;top:0;z-index:2;height:30vh;padding:6px;border-bottom:1px solid #d6dce6;box-sizing:border-box}
.tca-f{overflow:visible;border:0;padding:6px 12px 16px}
.tca-ch{padding:5px 8px;gap:5px}.tca-ch button{padding:3px 6px;font-size:11px;max-width:96px;white-space:normal;line-height:1.15}.tca-ch button img{width:40px;height:28px}
.tca-ft{flex-wrap:nowrap;overflow-x:auto;padding:6px 8px;gap:6px;justify-content:flex-start}.tca-btn{flex:none;padding:8px 10px;font-size:12.5px;white-space:nowrap}.tca-btn.ok{margin-left:auto}.tca-long{display:none}}`;
  function el(t, a, ...k) { const e = document.createElement(t); if (a) for (const n in a) { const v = a[n]; if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n === 'style') e.style.cssText = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'value') e.value = v; else e.setAttribute(n, v === true ? '' : v); } k.flat().forEach(x => x != null && x !== false && e.append(x.nodeType ? x : String(x))); return e; }
  const mine = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
  const saveMine = a => { try { localStorage.setItem(LS, JSON.stringify(a)); return true; } catch (e) { alert('Mémoire pleine : supprimez un cachet enregistré ou utilisez un logo plus petit.'); return false; } };
  function thumb(S) { const c = render(S, 240); return c.toDataURL('image/png'); }

  function open(opts) {
    opts = opts || {};
    if (!document.getElementById('tcaCss')) document.head.append(el('style', { id: 'tcaCss' }, css));
    let S = Object.assign({}, BASE, MODELES[0][1], opts.spec || {});
    const back = el('div', { class: 'tca-back' }), pv = el('canvas');
    const close = () => { back.remove(); document.removeEventListener('keydown', key, true); };
    const key = e => { if (e.key === 'Escape' && !document.querySelector('.tcol-pop')) { e.stopPropagation(); close(); } };
    const ch = el('div', { class: 'tca-ch' }), form = el('div', { class: 'tca-f' });
    let raf = 0; const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const c = render(S, 900); pv.width = c.width; pv.height = c.height; pv.getContext('2d').drawImage(c, 0, 0); }); };
    function chips() {
      ch.innerHTML = '';
      ch.append(el('b', { style: 'align-self:center;font-size:12px;color:#4a5566;flex:none' }, 'Modèles :'));
      MODELES.forEach(([n, sp]) => ch.append(el('button', { type: 'button', title: 'Partir de ce modèle', onclick: () => { S = Object.assign({}, BASE, sp); buildForm(); draw(); } }, el('img', { src: thumb(Object.assign({}, BASE, sp)), alt: '' }), n)));
      const m = mine(); if (m.length) ch.append(el('b', { style: 'align-self:center;font-size:12px;color:#4a5566;flex:none;margin-left:8px' }, 'Mes cachets :'));
      m.forEach((it, i) => ch.append(el('button', { type: 'button', title: 'Reprendre ce cachet (clic droit : supprimer)', onclick: () => { S = Object.assign({}, BASE, it.spec); buildForm(); draw(); }, oncontextmenu: e => { e.preventDefault(); if (confirm('Supprimer « ' + it.name + ' » de Mes cachets ?')) { const a = mine(); a.splice(i, 1); saveMine(a); chips(); } } }, el('img', { src: it.thumb || thumb(it.spec), alt: '' }), it.name)));
    }
    function buildForm() {
      form.innerHTML = '';
      const set = (k, v) => { S[k] = v; draw(); };
      const inp = (k, ph) => el('input', { type: 'text', value: S[k] || '', placeholder: ph || '', oninput: e => set(k, e.target.value) });
      const sel = (k, list) => { const s = el('select', { onchange: e => { set(k, e.target.value); if (k === 'shape') buildForm(); } }, list.map(([v, l]) => el('option', { value: v }, l))); s.value = S[k]; return s; };
      const rng = (k, mn, mx, st) => el('input', { type: 'range', min: mn, max: mx, step: st || 1, value: S[k], oninput: e => set(k, +e.target.value) });
      const chk = (k, l) => el('label', { class: 'tca-r' }, el('input', { type: 'checkbox', checked: !!S[k], onchange: e => { set(k, e.target.checked); } }), l);
      const col = el('input', { type: 'color', value: S.color, oninput: e => set('color', e.target.value), onchange: e => set('color', e.target.value) });
      const ell = S.shape === 'round' || S.shape === 'oval';
      form.append(...[
        el('h4', null, 'Forme et encre'),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Forme'), sel('shape', [['round', 'Rond'], ['oval', 'Ovale'], ['rect', 'Rectangle'], ['rrect', 'Rectangle arrondi'], ['none', 'Sans bordure (vierge)']])),
          el('div', null, el('label', null, 'Couleur de l\'encre'), el('div', { class: 'tca-r tca-ink' }, col, ['#1f3a93', '#5b2c83', '#b3261e', '#1b7a3a', '#111111'].map(c => el('button', { type: 'button', title: c, style: 'background:' + c, onclick: () => { col.value = c; set('color', c); } }))))),
        S.shape !== 'round' ? el('div', null, el('label', null, 'Proportions (hauteur / largeur)'), rng('ratio', 0.2, 1.4, 0.01)) : null,
        S.shape !== 'none' ? el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Épaisseur de la bordure'), rng('ring', 0, 24)), el('div', null, el('label', null, 'Espace entre bordures'), rng('gap', 4, 40))) : null,
        S.shape !== 'none' ? el('div', { class: 'tca-r' }, chk('ring2', 'Double bordure'), el('span', { style: 'flex:1' }), el('span', { style: 'font-size:12px' }, 'épaisseur'), el('div', { style: 'flex:1;min-width:90px' }, rng('ring2w', 1, 14))) : null,
        ell ? el('h4', null, 'Texte sur le pourtour') : null,
        ell ? el('label', null, 'En haut') : null, ell ? inp('top', 'Ex. : CENTRE DE SANTÉ DÉÏ GRACIA') : null,
        ell ? el('label', null, 'En bas') : null, ell ? inp('bottom', 'Ex. : NKOZOA — CAMEROUN') : null,
        ell ? el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Taille du texte du pourtour'), rng('arcSize', 30, 110)), el('div', null, el('label', null, 'Séparateurs'), sel('sep', [['★', '★ étoiles'], ['•', '• points'], ['✚', '✚ croix'], ['◆', '◆ losanges'], ['', 'aucun']]))) : null,
        ell ? chk('dots', 'Cercle intérieur en pointillés') : null,
        el('h4', null, 'Centre du cachet'),
        el('label', null, 'Texte (une ligne par ligne)'), el('textarea', { oninput: e => set('center', e.target.value) }, S.center || ''),
        el('div', null, el('label', null, 'Taille du texte central'), rng('centerSize', 24, 220)),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Icône'), sel('icon', [['none', 'Aucune'], ['croix', '✚ Croix médicale'], ['croixc', '⊕ Croix dans un cercle'], ['etoile', '★ Étoile'], ['coche', '✓ Coche'], ['coeur', '♥ Cœur'], ['balance', '⚖ Balance']])),
          el('div', null, el('label', null, 'Taille de l\'icône / du logo'), rng('iconSize', 10, 80))),
        el('div', { class: 'tca-r', style: 'margin-top:6px' }, el('label', { class: 'tca-btn', style: 'margin:0;cursor:pointer' }, '🖼 Logo…', el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => { const f = e.target.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 360 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.logo = c.toDataURL('image/png'); S.logoTint = true; buildForm(); draw(); setTimeout(draw, 200); }; im.src = fr.result; }; fr.readAsDataURL(f); } })),
          S.logo ? chk('logoTint', 'Logo à la couleur de l\'encre') : null, S.logo ? el('button', { type: 'button', class: 'tca-btn', onclick: () => { S.logo = null; buildForm(); draw(); } }, 'Retirer le logo') : null),
        el('div', { class: 'tca-r', style: 'margin-top:6px' }, chk('date', 'Date du jour (' + today() + ')'), S.date ? sel('datePos', [['bottom', 'sous le texte'], ['top', 'au-dessus du texte']]) : null),
        el('h4', null, 'Police et rendu'),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Police'), sel('font', [['Arial', 'Arial'], ['Arial Black', 'Arial Black'], ['Times New Roman', 'Times New Roman'], ['Georgia', 'Georgia'], ['Courier New', 'Courier New'], ['Impact', 'Impact'], ['Trebuchet MS', 'Trebuchet MS'], ['Verdana', 'Verdana']])), el('div', null, el('label', null, ' '), chk('bold', 'Gras'))),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Effet d\'encre (tampon usé)'), rng('ink', 0, 100)), el('div', null, el('label', null, 'Inclinaison (°)'), rng('rot', -30, 30))),
        el('div', null, el('label', null, 'Opacité'), rng('opacity', 30, 100))
      ].filter(Boolean));
    }
    const exportCv = () => render(S, 1200);
    const foot = el('div', { class: 'tca-ft' },
      el('button', { type: 'button', class: 'tca-btn', onclick: () => { const n = prompt('Nom du cachet :', (S.top || S.center || 'Mon cachet').split('\n')[0].slice(0, 40)); if (!n) return; const a = mine(); a.unshift({ name: n, spec: S, thumb: thumb(S) }); if (saveMine(a.slice(0, 30))) { chips(); flash('Cachet enregistré dans « Mes cachets »'); } } }, '💾', el('span', { class: 'tca-long' }, ' Enregistrer dans'), ' Mes cachets'),
      el('button', { type: 'button', class: 'tca-btn', onclick: () => { exportCv().toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cachet.png'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }, 'image/png'); } }, '⬇ PNG', el('span', { class: 'tca-long' }, ' transparent')),
      el('button', { type: 'button', class: 'tca-btn', onclick: close }, 'Fermer'),
      opts.onInsert ? el('button', { type: 'button', class: 'tca-btn ok', onclick: () => { const c = exportCv(); close(); opts.onInsert(c, Object.assign({}, S)); } }, opts.insertLabel || 'Insérer le cachet') : null);
    function flash(t) { const d = el('div', { style: 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#13233a;color:#fff;padding:9px 14px;border-radius:9px;z-index:2147483300;font:600 13px system-ui' }, t); document.body.append(d); setTimeout(() => d.remove(), 2500); }
    back.append(el('div', { class: 'tca' }, el('div', { class: 'tca-h' }, el('span', null, '🔵 Créateur de cachets'), el('button', { onclick: close, title: 'Fermer' }, '✕')), ch, el('div', { class: 'tca-b' }, el('div', { class: 'tca-pv' }, pv), form), foot));
    back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
    document.addEventListener('keydown', key, true);
    document.body.append(back); chips(); buildForm(); draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }
  window.TCACHET = { open, render, MODELES,
    about: 'Créateur de cachets (modèles modifiables ou cachet vierge, texte sur le pourtour, logo, date, effet d\'encre) : demandé par NKENLIFACK Florent TASSO\' NDOMBOU, programmé par Claude (Anthropic).' };
})();
