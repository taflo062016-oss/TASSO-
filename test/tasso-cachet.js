/* TASSO' — Créateur de cachets et tampons (TASSO' DOC/SCAN manager et TASSO' PDF)
   Modèles modifiables ou cachet vierge ; texte sur le pourtour (position, rayon, décalage) ; textes et logos libres
   que l'on saisit hors du cachet puis que l'on fait glisser dedans, avec orientation, courbe, étirement horizontal
   et vertical, police et taille ; rendu naturel (pression, encre qui bave, grain du papier).
   Demandé par NKENLIFACK Florent TASSO' NDOMBOU ; programmé par Claude (Anthropic). */
(function () {
  'use strict';
  if (window.TCACHET) return;
  const LS = 'tasso_cachets', U = 1200; /* unités : le cachet mesure 1200 unités de large */
  const today = () => { const d = new Date(); return [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((v, i) => i < 2 ? String(v).padStart(2, '0') : v).join('/'); };
  const BASE = { shape: 'round', ratio: 1, color: '#1f3a93', font: 'Arial', bold: true, ring: 6, ring2: true, ring2w: 3, gap: 14, dots: false,
    top: '', bottom: '', arcSize: 64, arcR: 0, topShift: 0, bottomShift: 0, sep: '★', center: '', centerSize: 70, centerDy: 0, icon: 'none', iconSize: 30, logo: null,
    date: false, datePos: 'bottom', ink: 0, natural: 0, seed: 7, rot: 0, opacity: 100, items: [] };
  const MODELES = [
    ['Rond officiel', { shape: 'round', top: 'CENTRE DE SANTÉ DÉÏ GRACIA', bottom: 'NKOZOA — CAMEROUN', center: 'LA\nDIRECTION', sep: '★', centerSize: 72 }],
    ['Rond + croix médicale', { shape: 'round', top: 'CENTRE DE SANTÉ', bottom: 'DÉÏ GRACIA', center: '', icon: 'croix', iconSize: 36, sep: '★' }],
    ['Rond dateur « Reçu le »', { shape: 'round', top: 'SECRÉTARIAT', bottom: 'COURRIER ARRIVÉE', center: 'REÇU LE', date: true, datePos: 'bottom', centerSize: 60, sep: '•', color: '#b3261e' }],
    ['Ovale entreprise', { shape: 'oval', ratio: 0.62, top: 'NOM DE LA STRUCTURE', bottom: 'VILLE — PAYS', center: 'SERVICE\nCOMPTABILITÉ', centerSize: 64, sep: '•' }],
    ['Rectangle « Payé »', { shape: 'rect', ratio: 0.42, ring: 9, ring2: true, center: 'PAYÉ', centerSize: 150, date: true, datePos: 'bottom', color: '#1b7a3a', bold: true }],
    ['Copie certifiée conforme', { shape: 'rect', ratio: 0.5, ring: 6, ring2: false, center: 'COPIE CERTIFIÉE\nCONFORME À L\'ORIGINAL', centerSize: 74, date: true, datePos: 'bottom', color: '#1f3a93' }],
    ['« Urgent » / « Confidentiel »', { shape: 'rrect', ratio: 0.36, ring: 10, ring2: true, center: 'URGENT', centerSize: 170, color: '#c62828', ink: 35, rot: -8 }],
    ['Rectangle avec signature', { shape: 'rect', ratio: 0.62, ring: 5, ring2: false, center: 'LE DIRECTEUR\n\n\n…………………………', centerSize: 62, color: '#1f3a93' }],
    ['Rond libre (textes à placer)', { shape: 'round', top: '', bottom: '', center: '', sep: '', items: [
      { type: 'text', text: 'CENTRE DE SANTÉ', x: 0, y: -300, size: 82, curve: 55, rot: 0, sx: 100, sy: 100, font: 'Arial', bold: true },
      { type: 'text', text: 'DÉÏ GRACIA', x: 0, y: 40, size: 120, curve: 0, rot: 0, sx: 115, sy: 100, font: 'Times New Roman', bold: true },
      { type: 'text', text: 'NKOZOA', x: 0, y: 330, size: 78, curve: -45, rot: 0, sx: 100, sy: 100, font: 'Arial', bold: true }] }],
    ['Vierge (fichier vide)', { shape: 'none', ring: 0, ring2: false, top: '', bottom: '', center: '', sep: '', icon: 'none' }]
  ];
  const FONTS = ['Arial', 'Arial Black', 'Arial Narrow', 'Calibri', 'Cambria', 'Candara', 'Century Gothic', 'Comic Sans MS', 'Consolas', 'Courier New', 'Franklin Gothic Medium', 'Garamond', 'Georgia', 'Impact', 'Lucida Handwriting', 'Palatino Linotype', 'Segoe Script', 'Segoe UI', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'serif', 'sans-serif', 'monospace', 'cursive'];
  let LOCALF = [];
  const H_of = S => S.shape === 'round' ? U : Math.round(U * (S.shape === 'none' ? (S.ratio || 1) : Math.max(0.2, Math.min(1.4, S.ratio || 0.6))));

  /* ---------- tracé ---------- */
  function fontCss(f, size, bold, italic) { return (italic ? 'italic ' : '') + (bold ? '700 ' : '400 ') + Math.max(1, Math.round(size * 10) / 10) + 'px "' + f + '", Arial, sans-serif'; }
  function ellTable(rx, ry) { const N = 2880, T = [], L = [0]; for (let i = 0; i <= N; i++) T.push(-Math.PI * 2 + i / N * 4 * Math.PI); for (let i = 1; i <= N; i++) { const a = T[i - 1], b = T[i]; L.push(L[i - 1] + Math.hypot(rx * (Math.cos(b) - Math.cos(a)), ry * (Math.sin(b) - Math.sin(a)))); } return { T, L, total: L[N] / 2 }; }
  function tAt(tab, s) { const { T, L } = tab; let lo = 0, hi = L.length - 1; s = Math.max(0, Math.min(L[hi], s)); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] < s) lo = m; else hi = m; } const f = (s - L[lo]) / ((L[hi] - L[lo]) || 1); return T[lo] + (T[hi] - T[lo]) * f; }
  function sAt(tab, t) { const { T, L } = tab; const i = Math.max(0, Math.min(T.length - 2, Math.floor((t - T[0]) / (T[1] - T[0])))); return L[i] + (L[i + 1] - L[i]) * ((t - T[i]) / (T[1] - T[0])); }
  function arcText(x, S, txt, rx, ry, tc, dir, px, maxFrac) {
    if (!txt) return;
    const chars = [...txt]; let size = px, tab = ellTable(rx, ry), ws, sp, L;
    for (let k = 0; k < 30; k++) { x.font = fontCss(S.font, size, S.bold); sp = size * 0.08; ws = chars.map(c => x.measureText(c).width + sp); L = ws.reduce((a, b) => a + b, 0) - sp; if (L <= tab.total * maxFrac) break; size *= 0.94; }
    const s0 = sAt(tab, tc); let o = -L / 2;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    chars.forEach((c, i) => {
      const mid = o + (ws[i] - sp) / 2, t = tAt(tab, s0 + dir * mid);
      const px2 = rx * Math.cos(t), py2 = ry * Math.sin(t), dx = -rx * Math.sin(t), dy = ry * Math.cos(t);
      let a = Math.atan2(dy, dx); if (dir < 0) a += Math.PI;
      x.save(); x.translate(px2, py2); x.rotate(a); x.fillText(c, 0, 0); x.restore(); o += ws[i];
    });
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
  const imgCache = new Map();
  function imgOf(src, onload) { if (!src) return null; let i = imgCache.get(src); if (!i) { i = new Image(); i.onload = () => onload && onload(); i.src = src; imgCache.set(src, i); } return i.complete && i.naturalWidth ? i : null; }
  function tinted(img, w, h, col, tint) { const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(w)); t.height = Math.max(1, Math.round(h)); const tx = t.getContext('2d'); tx.drawImage(img, 0, 0, t.width, t.height); if (tint) { tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, t.width, t.height); } return t; }

  /* élément libre (texte ou logo) — dessiné dans son repère, enregistre sa boîte (_bw, _bh, _bcy) */
  function drawItem(x, it, S, redraw) {
    x.save(); x.translate(it.x || 0, it.y || 0); x.rotate((it.rot || 0) * Math.PI / 180); x.scale((it.sx || 100) / 100, (it.sy || 100) / 100);
    const col = it.color || S.color; x.fillStyle = col;
    if (it.type === 'logo') {
      const im = imgOf(it.src, redraw), w = it.w || 300;
      if (im) { const h = w * im.naturalHeight / im.naturalWidth; x.globalAlpha = (it.opacity == null ? 100 : it.opacity) / 100; x.drawImage(tinted(im, w * 1.2, h * 1.2, col, it.tint !== false), -w / 2, -h / 2, w, h); it._bw = w; it._bh = h; }
      else { it._bw = w; it._bh = w; }
      it._bcy = 0;
    } else {
      const size = it.size || 70, ls = (it.ls || 0) / 100 * size; x.font = fontCss(it.font || S.font, size, it.bold, it.italic);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const txt = String(it.text || ''), curve = it.curve || 0;
      if (Math.abs(curve) < 1 || txt.includes('\n')) {
        const lines = txt.split('\n'); let mw = 1;
        lines.forEach((l, i) => { const y = (i - (lines.length - 1) / 2) * size * 1.15; if (ls) { const ch = [...l], ws = ch.map(c => x.measureText(c).width + ls), L = ws.reduce((a, b) => a + b, 0) - ls; let o = -L / 2; ch.forEach((c, j) => { x.fillText(c, o + (ws[j] - ls) / 2, y); o += ws[j]; }); mw = Math.max(mw, L); } else { x.fillText(l, 0, y); mw = Math.max(mw, x.measureText(l).width); } });
        it._bw = mw; it._bh = lines.length * size * 1.15; it._bcy = 0;
      } else {
        const ch = [...txt], sp = ls + size * 0.02, ws = ch.map(c => x.measureText(c).width + sp), L = Math.max(1, ws.reduce((a, b) => a + b, 0) - sp);
        const th = Math.abs(curve) / 100 * Math.PI * 1.9, R = L / th, sg = curve > 0 ? 1 : -1; let o = -L / 2;
        ch.forEach((c, j) => { const a = (o + (ws[j] - sp) / 2) / R; x.save(); x.translate(R * Math.sin(a), sg * (R - R * Math.cos(a))); x.rotate(sg * a); x.fillText(c, 0, 0); x.restore(); o += ws[j]; });
        const half = Math.min(th / 2, Math.PI), bw = th / 2 <= Math.PI / 2 ? 2 * R * Math.sin(th / 2) : 2 * R, sag = R * (1 - Math.cos(half));
        it._bw = bw + size; it._bh = sag + size * 1.1; it._bcy = sg * sag / 2;
      }
    }
    x.restore();
  }
  function drawStamp(x, S, redraw) {
    const W = U, H = H_of(S), pad = 36, w = W - 2 * pad, h = H - 2 * pad;
    x.fillStyle = S.color; x.strokeStyle = S.color;
    const ring = S.ring, ring2 = S.ring2w, gap = S.gap, ell = S.shape === 'round' || S.shape === 'oval';
    let innerW = w, innerH = h;
    if (S.shape !== 'none' && ring > 0) { x.lineWidth = ring; if (ell) ellipsePath(x, w / 2 - ring / 2, h / 2 - ring / 2); else rrPath(x, w - ring, h - ring, S.shape === 'rrect' ? h * 0.18 : 2); x.stroke(); }
    const arcs = ell && (S.top || S.bottom);
    let bandOuter = (S.shape === 'none' ? 0 : ring) + (S.ring2 ? gap * 0.6 : 0);
    if (S.shape !== 'none' && S.ring2) { x.lineWidth = ring2; const o = ring + gap; if (ell) { if (!arcs) { ellipsePath(x, w / 2 - o, h / 2 - o); x.stroke(); } } else { rrPath(x, w - 2 * o, h - 2 * o, S.shape === 'rrect' ? h * 0.13 : 2); x.stroke(); } bandOuter = o + ring2; }
    if (ell && arcs) {
      const arcPx = S.arcSize, band = arcPx * 1.45, rr = S.arcR || 0;
      const rxT = w / 2 - bandOuter - gap * 0.3 - band / 2 + rr, ryT = h / 2 - bandOuter - gap * 0.3 - band / 2 + rr;
      x.fillStyle = S.color; const frac = S.bottom && S.top ? 0.40 : 0.8, d2r = Math.PI / 180;
      if (S.top) arcText(x, S, S.top, rxT, ryT, -Math.PI / 2 + (S.topShift || 0) * d2r, 1, arcPx, frac);
      if (S.bottom) arcText(x, S, S.bottom, rxT, ryT, Math.PI / 2 - (S.bottomShift || 0) * d2r, -1, arcPx, frac);
      if (S.sep && S.top && S.bottom) { x.font = fontCss(S.font, arcPx * 0.8, S.bold); x.textAlign = 'center'; x.textBaseline = 'middle'; [0, Math.PI].forEach(t => x.fillText(S.sep, rxT * Math.cos(t), ryT * Math.sin(t))); }
      const ri = band / 2 + gap * 0.4;
      x.lineWidth = S.ring2 ? ring2 : Math.max(2, ring * 0.6);
      ellipsePath(x, rxT - ri, ryT - ri); if (S.dots) { x.setLineDash([2, 9]); x.lineCap = 'round'; x.lineWidth = 5; } x.stroke(); x.setLineDash([]);
      innerW = 2 * (rxT - ri) * 0.86; innerH = 2 * (ryT - ri) * 0.86;
    } else if (S.shape !== 'none') { const o = bandOuter + gap * 0.6; innerW = w - 2 * o; innerH = h - 2 * o; }
    const lines = String(S.center || '').split('\n'); if (S.date) { if (S.datePos === 'top') lines.unshift(today()); else lines.push(today()); }
    const hasTxt = lines.some(l => l.trim());
    const lg = imgOf(S.logo, redraw), iconPx = S.icon !== 'none' || lg ? S.iconSize / 100 * Math.min(innerW, innerH) : 0;
    let size = S.centerSize; const lh = 1.18;
    const fit = () => { x.font = fontCss(S.font, size, S.bold); const mw = Math.max(...lines.map(l => x.measureText(l).width), 1); return [mw, hasTxt ? lines.length * size * lh : 0]; };
    let [mw, th] = fit();
    for (let i = 0; i < 40 && (mw > innerW * 0.96 || th + iconPx * 1.08 > innerH * 0.98); i++) { size *= 0.93; [mw, th] = fit(); }
    let y = -(th + (iconPx ? iconPx * 1.08 : 0)) / 2 + (S.centerDy || 0);
    if (iconPx) {
      if (lg) { const r = Math.min(iconPx / lg.naturalWidth, iconPx / lg.naturalHeight), lw = lg.naturalWidth * r, lh2 = lg.naturalHeight * r; x.drawImage(tinted(lg, lw, lh2, S.color, S.logoTint !== false), -lw / 2, y + (iconPx - lh2) / 2, lw, lh2); }
      else { x.save(); x.translate(0, y + iconPx / 2); drawIcon(x, S.icon, iconPx, S.color); x.restore(); }
      y += iconPx * 1.08;
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = fontCss(S.font, size, S.bold); x.fillStyle = S.color;
    lines.forEach((l, i) => x.fillText(l, 0, y + size * lh * (i + 0.5)));
    (S.items || []).forEach(it => drawItem(x, it, S, redraw));
  }
  /* usure du tampon */
  function inkWear(c, S) {
    const x = c.getContext('2d'), W = c.width, H = c.height, k = W / U, r = rand(7 + Math.round(S.ink)), n = Math.round(S.ink * 22 * k);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < n; i++) { x.globalAlpha = 0.25 + r() * 0.7; x.beginPath(); x.arc(r() * W, r() * H, (0.6 + r() * r() * 7) * k, 0, 7); x.fill(); }
    x.globalAlpha = S.ink / 400; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(r() * W, r() * H, (40 + r() * 160) * k, (20 + r() * 70) * k, r() * 3, 0, 7); x.fill(); }
    x.restore();
  }
  /* rendu naturel : pression irrégulière, encre qui bave légèrement, grain du papier, nuances de couleur */
  function naturalize(c, S, scaleK) {
    const amt = Math.max(0, Math.min(1, (S.natural || 0) / 100)); if (!amt) return c;
    const W = c.width, H = c.height, out = document.createElement('canvas'); out.width = W; out.height = H; const o = out.getContext('2d');
    o.filter = 'blur(' + Math.max(0.5, 1.5 * scaleK) + 'px)'; o.globalAlpha = 0.5 * amt; o.drawImage(c, 0, 0); o.filter = 'none'; o.globalAlpha = 1; o.drawImage(c, 0, 0);
    const id = o.getImageData(0, 0, W, H), d = id.data, r = rand(S.seed || 7);
    const grid = n => { const g = new Float32Array((n + 1) * (n + 1)); for (let i = 0; i < g.length; i++) g[i] = r(); return { n, g }; };
    const G1 = grid(5), G2 = grid(22), G3 = grid(70);
    const smp = (G, u, v) => { const n = G.n, X = u * n, Y = v * n, i = Math.min(n - 1, X | 0), j = Math.min(n - 1, Y | 0), fx = X - i, fy = Y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = G.g[j * (n + 1) + i], b = G.g[j * (n + 1) + i + 1], cc = G.g[(j + 1) * (n + 1) + i], dd = G.g[(j + 1) * (n + 1) + i + 1]; return a + (b - a) * sx + (cc - a) * sy + (a - b - cc + dd) * sx * sy; };
    const ang = r() * Math.PI * 2, dx = Math.cos(ang), dy = Math.sin(ang), grainR = rand((S.seed || 7) * 31 + 3);
    for (let yy = 0, p = 0; yy < H; yy++) {
      const v = yy / H;
      for (let xx = 0; xx < W; xx++, p += 4) {
        const al = d[p + 3]; if (!al) { grainR(); continue; }
        const u = xx / W, s1 = smp(G1, u, v), s2 = smp(G2, u, v), s3 = smp(G3, u, v), g = grainR();
        const tilt = 0.82 + 0.3 * ((u - 0.5) * dx + (v - 0.5) * dy);
        let f = tilt * (0.62 + 0.5 * s1) * (0.78 + 0.32 * s2) - 0.28 * (1 - s3) * g;
        if (g > 0.993 - 0.02 * (1 - s2)) f *= 0.25;
        f = Math.max(0, Math.min(1, f));
        d[p + 3] = al * (1 - amt + amt * f);
        const dark = 1 - amt * 0.22 * (s1 - 0.4); d[p] = Math.min(255, d[p] * dark); d[p + 1] = Math.min(255, d[p + 1] * dark); d[p + 2] = Math.min(255, d[p + 2] * dark);
      }
    }
    o.putImageData(id, 0, 0); return out;
  }
  function finish(c, S) {
    let out = c;
    if (S.rot) { const W = c.width, H = c.height, a = S.rot * Math.PI / 180, cw = Math.abs(W * Math.cos(a)) + Math.abs(H * Math.sin(a)), ch = Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a)); out = document.createElement('canvas'); out.width = Math.ceil(cw); out.height = Math.ceil(ch); const o = out.getContext('2d'); o.translate(cw / 2, ch / 2); o.rotate(a); o.drawImage(c, -W / 2, -H / 2); }
    if (S.opacity < 100) { const o2 = document.createElement('canvas'); o2.width = out.width; o2.height = out.height; const ox = o2.getContext('2d'); ox.globalAlpha = S.opacity / 100; ox.drawImage(out, 0, 0); out = o2; }
    return out;
  }
  /* image finale du cachet (seul ce qui est dans le cachet est gardé) */
  function render(S, W) {
    S = Object.assign({}, BASE, S); W = W || 1200;
    const k = W / U, H = H_of(S), c = document.createElement('canvas'); c.width = W; c.height = Math.round(H * k);
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, W / 2, c.height / 2); drawStamp(x, S);
    if (S.ink > 0) inkWear(c, S);
    return finish(naturalize(c, S, k), S);
  }

  /* ---------- interface ---------- */
  const css = `.tca-back{position:fixed;inset:0;z-index:2147483100;background:rgba(8,14,24,.55);display:flex;align-items:center;justify-content:center;padding:8px;font:14px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif,'Segoe UI Emoji','Noto Color Emoji'}
.tca{background:#fff;color:#1b2533;border-radius:14px;width:min(1040px,100%);height:min(760px,100%);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.tca-h{background:var(--navy,#13233a);color:#fff;padding:10px 14px;font-weight:700;display:flex;gap:8px;align-items:center}.tca-h span{flex:1}.tca-h button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
.tca-b{flex:1;display:flex;min-height:0}
.tca-pv{flex:1 1 55%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px;min-width:0;position:relative}
.tca-pv.bg-damier{background:repeating-conic-gradient(#eef1f5 0 25%,#fff 0 50%) 0 0/18px 18px}.tca-pv.bg-papier{background:#fbfaf6}
.tca-pv.bg-grain{background-color:#f6f1e4;background-image:radial-gradient(rgba(120,100,60,.08) 1px,transparent 1.2px),radial-gradient(rgba(120,100,60,.06) 1px,transparent 1.3px);background-size:7px 7px,11px 13px}
.tca-pv canvas{max-width:100%;max-height:100%;touch-action:none;cursor:grab}
.tca-pvbar{position:absolute;left:8px;bottom:6px;display:flex;gap:4px;flex-wrap:wrap}.tca-pvbar button{border:1px solid #c9d1dd;background:rgba(255,255,255,.9);border-radius:7px;padding:3px 7px;font:600 11px inherit;cursor:pointer;color:#1b2533}.tca-pvbar button.on{background:var(--navy,#13233a);color:#fff}
.tca-f{flex:1 1 45%;overflow:auto;padding:10px 14px;border-left:1px solid #e3e7ee;min-width:0}
.tca-f h4{margin:12px 0 4px;color:var(--navy,#13233a);font-size:13px}
.tca-f label{display:block;font-size:12px;color:#4a5566;margin:6px 0 2px}
.tca-f input[type=text],.tca-f textarea,.tca-f select{width:100%;box-sizing:border-box;border:1px solid #c9d1dd;border-radius:8px;padding:7px;font:inherit}
.tca-f textarea{min-height:64px;resize:vertical}.tca-f input[type=range]{width:100%}
.tca-g{display:grid;grid-template-columns:1fr 1fr;gap:6px}.tca-r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tca-ch{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;border-bottom:1px solid #e3e7ee;flex:none}
.tca-ch button{flex:none;border:1px solid #c9d1dd;background:#f4f6f9;border-radius:9px;padding:6px 10px;cursor:pointer;font:600 12px inherit;color:#1b2533;display:flex;flex-direction:column;align-items:center;gap:3px}
.tca-ch button img{width:54px;height:40px;object-fit:contain}
.tca-ft{display:flex;gap:8px;justify-content:flex-end;padding:10px 14px;border-top:1px solid #e3e7ee;flex-wrap:wrap}
.tca-btn{border:0;border-radius:9px;padding:9px 13px;font:600 13px inherit;cursor:pointer;background:#e8ecf2;color:#1b2533}.tca-btn.ok{background:var(--navy,#13233a);color:#fff}.tca-btn.sm{padding:6px 9px;font-size:12px}
.tca-ink button{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #889;cursor:pointer;padding:0}
.tca-items{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}.tca-items button{border:1px solid #c9d1dd;background:#f4f6f9;border-radius:8px;padding:5px 8px;font:12px inherit;cursor:pointer;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#1b2533}
.tca-items button.on{background:#fff4d6;border-color:#e0a526;font-weight:700}
.tca-ed{border:1px solid #e0a526;border-radius:10px;padding:8px 10px;margin:6px 0;background:#fffdf6}
.tca-val{font-size:11px;color:#6b7686;float:right}
@media (max-width:700px){.tca-back{padding:0}.tca{height:100%;width:100%;border-radius:0}
.tca-h{padding:8px 12px}.tca-b{display:block;overflow-y:auto;-webkit-overflow-scrolling:touch}
.tca-pv{position:sticky;top:0;z-index:2;height:36vh;padding:6px;border-bottom:1px solid #d6dce6;box-sizing:border-box}
.tca-f{overflow:visible;border:0;padding:6px 12px 16px}
.tca-ch{padding:5px 8px;gap:5px}.tca-ch button{padding:3px 6px;font-size:11px;max-width:96px;white-space:normal;line-height:1.15}.tca-ch button img{width:40px;height:28px}
.tca-ft{flex-wrap:nowrap;overflow-x:auto;padding:6px 8px;gap:6px;justify-content:flex-start}.tca-btn{flex:none;padding:8px 10px;font-size:12.5px;white-space:nowrap}.tca-btn.ok{margin-left:auto}.tca-long{display:none}}`;
  function el(t, a, ...k) { const e = document.createElement(t); if (a) for (const n in a) { const v = a[n]; if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n === 'style') e.style.cssText = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'value') e.value = v; else e.setAttribute(n, v === true ? '' : v); } k.flat().forEach(x => x != null && x !== false && e.append(x.nodeType ? x : String(x))); return e; }
  const mine = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
  const saveMine = a => { try { localStorage.setItem(LS, JSON.stringify(a)); return true; } catch (e) { alert('Mémoire pleine : supprimez un cachet enregistré ou utilisez un logo plus petit.'); return false; } };
  const clone = o => JSON.parse(JSON.stringify(o, (k, v) => k.startsWith('_') ? undefined : v));
  function thumb(S) { return render(Object.assign({}, S, { natural: 0 }), 240).toDataURL('image/png'); }

  function open(opts) {
    opts = opts || {};
    if (!document.getElementById('tcaCss')) document.head.append(el('style', { id: 'tcaCss' }, css));
    let S = Object.assign({}, BASE, clone(MODELES[0][1]), opts.spec ? clone(opts.spec) : {});
    if (!Array.isArray(S.items)) S.items = [];
    let sel = -1, bgMode = 'damier';
    const back = el('div', { class: 'tca-back' }), pv = el('canvas'), pvBox = el('div', { class: 'tca-pv bg-damier' }, pv);
    const close = () => { back.remove(); document.removeEventListener('keydown', key, true); };
    const key = e => {
      if (document.querySelector('.tcol-pop')) return;
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0 && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); S.items.splice(sel, 1); sel = -1; itemsUI(); draw(); }
      else if (sel >= 0 && e.key.startsWith('Arrow') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); const st = e.shiftKey ? 20 : 4, it = S.items[sel]; if (e.key === 'ArrowLeft') it.x -= st; if (e.key === 'ArrowRight') it.x += st; if (e.key === 'ArrowUp') it.y -= st; if (e.key === 'ArrowDown') it.y += st; draw(); }
    };
    const ch = el('div', { class: 'tca-ch' }), form = el('div', { class: 'tca-f' }), itemsBox = el('div');

    /* scène d'aperçu : le cachet au centre, une zone « hors cachet » autour pour préparer les textes */
    const MX = 380, MY = 330; let geo = null, draft = false;
    function draw(full) {
      if (full === false) draft = true; else if (full === true) draft = false;
      cancelAnimationFrame(draw._r);
      draw._r = requestAnimationFrame(() => {
        const H = H_of(S), boxW = pvBox.clientWidth || 600, boxH = pvBox.clientHeight || 500;
        const sw = U + 2 * MX, sh = H + 2 * MY, kp = Math.min(2, Math.max(0.35, Math.min(boxW / sw, boxH / sh) * (devicePixelRatio || 1)));
        const W = Math.round(sw * kp), Hh = Math.round(sh * kp);
        const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
        const a = (S.rot || 0) * Math.PI / 180;
        const T = [kp * Math.cos(a), kp * Math.sin(a), -kp * Math.sin(a), kp * Math.cos(a), W / 2, Hh / 2];
        x.setTransform(...T); drawStamp(x, S, () => draw());
        let img = c;
        if (!draft) { if (S.ink > 0) inkWear(img, S); img = naturalize(img, S, kp); }
        pv.width = W; pv.height = Hh; const p = pv.getContext('2d');
        p.clearRect(0, 0, W, Hh); p.globalAlpha = (S.opacity || 100) / 100; p.drawImage(img, 0, 0); p.globalAlpha = 1;
        /* zone hors cachet */
        p.save(); p.setTransform(...T);
        p.beginPath(); p.rect(-(U / 2 + MX) * 3, -(H / 2 + MY) * 3, (U + 2 * MX) * 6, (H + 2 * MY) * 6); p.rect(U / 2, -H / 2, -U, H);
        p.fillStyle = 'rgba(70,84,104,.16)'; p.fill('evenodd');
        p.setLineDash([14, 10]); p.lineWidth = 2 / kp * (devicePixelRatio || 1); p.strokeStyle = 'rgba(70,84,104,.55)'; p.strokeRect(-U / 2, -H / 2, U, H); p.setLineDash([]);
        p.font = '600 34px system-ui,sans-serif'; p.fillStyle = 'rgba(70,84,104,.7)'; p.textAlign = 'left'; p.textBaseline = 'top';
        p.fillText('Zone de préparation (hors cachet, non imprimée)', -U / 2 - MX + 20, -H / 2 - MY + 16);
        /* sélection */
        if (sel >= 0 && S.items[sel]) {
          const it = S.items[sel], bw = (it._bw || 100) + 24, bh = (it._bh || 60) + 24, cy = it._bcy || 0;
          p.translate(it.x, it.y); p.rotate((it.rot || 0) * Math.PI / 180); p.scale((it.sx || 100) / 100, (it.sy || 100) / 100);
          const lw = 3 / kp * (devicePixelRatio || 1);
          p.lineWidth = lw; p.strokeStyle = '#e0a526'; p.setLineDash([10, 6]); p.strokeRect(-bw / 2, cy - bh / 2, bw, bh); p.setLineDash([]);
          p.beginPath(); p.moveTo(0, cy - bh / 2); p.lineTo(0, cy - bh / 2 - 60); p.stroke();
          const hr = 16 / kp * (devicePixelRatio || 1);
          p.fillStyle = '#fff'; p.beginPath(); p.arc(0, cy - bh / 2 - 60 - hr, hr, 0, 7); p.fill(); p.stroke();
          p.fillStyle = '#e0a526'; p.font = (hr * 1.4) + 'px system-ui'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('↻', 0, cy - bh / 2 - 60 - hr);
          p.fillStyle = '#fff'; p.fillRect(bw / 2 - hr, cy + bh / 2 - hr, hr * 2, hr * 2); p.strokeRect(bw / 2 - hr, cy + bh / 2 - hr, hr * 2, hr * 2);
        }
        p.restore();
        geo = { kp, W, Hh, a, H };
      });
    }
    /* pointeur → unités du cachet */
    function toUnits(e) { const r = pv.getBoundingClientRect(); const px = (e.clientX - r.left) * pv.width / r.width - geo.W / 2, py = (e.clientY - r.top) * pv.height / r.height - geo.Hh / 2; const ca = Math.cos(-geo.a), sa = Math.sin(-geo.a); return [(px * ca - py * sa) / geo.kp, (px * sa + py * ca) / geo.kp]; }
    function local(it, ux, uy) { const dx = ux - it.x, dy = uy - it.y, a = -(it.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [(dx * c - dy * s) / ((it.sx || 100) / 100), (dx * s + dy * c) / ((it.sy || 100) / 100)]; }
    function hit(ux, uy) {
      const hr = 16 / (geo ? geo.kp : 1) * (devicePixelRatio || 1) * 1.6;
      if (sel >= 0 && S.items[sel]) { const it = S.items[sel], [lx, ly] = local(it, ux, uy), bw = (it._bw || 100) + 24, bh = (it._bh || 60) + 24, cy = it._bcy || 0;
        if (Math.hypot(lx, ly - (cy - bh / 2 - 60 - hr / 1.6)) < hr * 1.3) return { i: sel, mode: 'rot' };
        if (Math.abs(lx - bw / 2) < hr && Math.abs(ly - (cy + bh / 2)) < hr) return { i: sel, mode: 'size' }; }
      const pd = Math.max(14, 22 / (geo ? geo.kp : 1) * (devicePixelRatio || 1)); for (let i = S.items.length - 1; i >= 0; i--) { const it = S.items[i], [lx, ly] = local(it, ux, uy); if (Math.abs(lx) <= (it._bw || 100) / 2 + pd && Math.abs(ly - (it._bcy || 0)) <= (it._bh || 60) / 2 + pd) return { i, mode: 'move' }; }
      return null;
    }
    let drag = null;
    pv.addEventListener('pointerdown', e => {
      if (!geo) return; const [ux, uy] = toUnits(e), h = hit(ux, uy);
      if (!h) { if (sel !== -1) { sel = -1; itemsUI(); draw(); } return; }
      e.preventDefault(); try { pv.setPointerCapture(e.pointerId); } catch (er) { }
      if (sel !== h.i) { sel = h.i; itemsUI(); }
      const it = S.items[sel]; drag = { mode: h.mode, ux, uy, x0: it.x, y0: it.y, rot0: it.rot || 0, a0: Math.atan2(uy - it.y, ux - it.x), d0: Math.hypot(ux - it.x, uy - it.y) || 1, s0: it.type === 'logo' ? (it.w || 300) : (it.size || 70) };
      pv.style.cursor = 'grabbing'; draw(false);
    });
    pv.addEventListener('pointermove', e => {
      if (!geo) return; const [ux, uy] = toUnits(e);
      if (!drag) { const h = hit(ux, uy); pv.style.cursor = h ? (h.mode === 'rot' ? 'alias' : h.mode === 'size' ? 'nwse-resize' : 'move') : 'default'; return; }
      const it = S.items[sel]; if (!it) return;
      if (drag.mode === 'move') { it.x = Math.round(drag.x0 + ux - drag.ux); it.y = Math.round(drag.y0 + uy - drag.uy); }
      else if (drag.mode === 'rot') { let r = drag.rot0 + (Math.atan2(uy - it.y, ux - it.x) - drag.a0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; if (!e.shiftKey) { const sn = Math.round(r / 15) * 15; if (Math.abs(sn - r) < 3) r = sn; } it.rot = Math.round(r); }
      else { const f = Math.hypot(ux - it.x, uy - it.y) / drag.d0, v = Math.max(8, Math.round(drag.s0 * f)); if (it.type === 'logo') it.w = v; else it.size = v; }
      draw(false);
    });
    const up = () => { if (drag) { drag = null; pv.style.cursor = 'grab'; itemsUI(); draw(true); } };
    pv.addEventListener('pointerup', up); pv.addEventListener('pointercancel', up);
    pv.addEventListener('wheel', e => { if (sel < 0) return; e.preventDefault(); const it = S.items[sel]; if (e.shiftKey) it.rot = ((it.rot || 0) + (e.deltaY > 0 ? 3 : -3)); else if (it.type === 'logo') it.w = Math.max(8, Math.round((it.w || 300) * (e.deltaY > 0 ? 0.95 : 1.05))); else it.size = Math.max(8, Math.round((it.size || 70) * (e.deltaY > 0 ? 0.95 : 1.05))); itemsUI(); draw(); }, { passive: false });
    const bgBar = el('div', { class: 'tca-pvbar' });
    const bgBtns = () => { bgBar.innerHTML = ''; [['damier', 'Transparent'], ['papier', 'Papier blanc'], ['grain', 'Papier ancien']].forEach(([k, l]) => bgBar.append(el('button', { type: 'button', class: bgMode === k ? 'on' : '', title: 'Fond de l\'aperçu seulement (non exporté)', onclick: () => { bgMode = k; pvBox.className = 'tca-pv bg-' + k; bgBtns(); } }, l))); };
    bgBtns(); pvBox.append(bgBar);
    new ResizeObserver(() => draw()).observe(pvBox);

    function chips() {
      ch.innerHTML = '';
      ch.append(el('b', { style: 'align-self:center;font-size:12px;color:#4a5566;flex:none' }, 'Modèles :'));
      MODELES.forEach(([n, sp]) => ch.append(el('button', { type: 'button', title: 'Partir de ce modèle', onclick: () => { S = Object.assign({}, BASE, clone(sp)); if (!Array.isArray(S.items)) S.items = []; sel = -1; buildForm(); draw(true); } }, el('img', { src: thumb(Object.assign({}, BASE, sp)), alt: '' }), n)));
      const m = mine(); if (m.length) ch.append(el('b', { style: 'align-self:center;font-size:12px;color:#4a5566;flex:none;margin-left:8px' }, 'Mes cachets :'));
      m.forEach((it, i) => ch.append(el('button', { type: 'button', title: 'Reprendre ce cachet (clic droit ou appui long : supprimer)', onclick: () => { S = Object.assign({}, BASE, clone(it.spec)); if (!Array.isArray(S.items)) S.items = []; sel = -1; buildForm(); draw(true); }, oncontextmenu: e => { e.preventDefault(); if (confirm('Supprimer « ' + it.name + ' » de Mes cachets ?')) { const a = mine(); a.splice(i, 1); saveMine(a); chips(); } } }, el('img', { src: it.thumb || thumb(it.spec), alt: '' }), it.name)));
    }
    const fontOptions = cur => { const list = [...new Set([...FONTS, ...LOCALF, cur].filter(Boolean))]; return [...list.map(f => el('option', { value: f, style: 'font-family:"' + f + '"' }, f)), window.queryLocalFonts ? el('option', { value: '__local' }, '＋ Polices de l\'ordinateur…') : null]; };
    async function pickLocal(sl, cb) { try { const fs = await window.queryLocalFonts(); LOCALF = [...new Set(fs.map(f => f.family))].sort(); buildForm(); } catch (e) { alert('Accès aux polices de l\'ordinateur refusé ou indisponible.'); } }
    const rngV = (label, get, set, mn, mx, st, unit) => { const v = el('span', { class: 'tca-val' }, Math.round(get() * 10) / 10 + (unit || '')); const r = el('input', { type: 'range', min: mn, max: mx, step: st || 1, value: get(), oninput: e => { set(+e.target.value); v.textContent = Math.round(+e.target.value * 10) / 10 + (unit || ''); draw(false); }, onchange: () => draw(true) }); return el('div', null, el('label', null, label, v), r); };

    /* éditeur des textes et logos libres */
    function itemsUI() {
      itemsBox.innerHTML = '';
      const inp = el('input', { type: 'text', placeholder: 'Saisissez un texte, puis « Ajouter »' });
      const add = () => { const t = inp.value.trim(); if (!t) { inp.focus(); return; } const H = H_of(S); S.items.push({ type: 'text', text: t, x: 0, y: Math.round(H / 2 + MY * 0.5), size: 70, font: S.font, bold: S.bold, italic: false, rot: 0, curve: 0, sx: 100, sy: 100, ls: 0 }); sel = S.items.length - 1; inp.value = ''; itemsUI(); draw(true); flash('Faites glisser le texte de la zone de préparation vers le cachet'); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      itemsBox.append(el('div', { class: 'tca-r', style: 'flex-wrap:nowrap' }, inp, el('button', { type: 'button', class: 'tca-btn sm ok', onclick: add }, '＋ Ajouter')),
        el('div', { class: 'tca-r', style: 'margin-top:6px' }, el('label', { class: 'tca-btn sm', style: 'margin:0;cursor:pointer' }, '🖼 Ajouter un logo / une image', el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: e => loadLogo(e.target.files[0], src => { S.items.push({ type: 'logo', src, x: Math.round(U / 2 + MX / 2), y: 0, w: 260, rot: 0, sx: 100, sy: 100, tint: true, opacity: 100 }); sel = S.items.length - 1; itemsUI(); draw(true); flash('Faites glisser le logo dans le cachet'); }) })),
          el('span', { style: 'font-size:11px;color:#6b7686' }, 'Glisser : déplacer · ↻ : tourner · ◻ : agrandir · Suppr : effacer')));
      if (S.items.length) itemsBox.append(el('div', { class: 'tca-items' }, S.items.map((it, i) => el('button', { type: 'button', class: i === sel ? 'on' : '', onclick: () => { sel = i === sel ? -1 : i; itemsUI(); draw(); } }, it.type === 'logo' ? '🖼 Logo ' + (i + 1) : '🔤 ' + (it.text || '').split('\n')[0]))));
      const it = S.items[sel]; if (!it) return;
      const ed = el('div', { class: 'tca-ed' });
      if (it.type === 'text') {
        const fs = el('select', { onchange: e => { if (e.target.value === '__local') { e.target.value = it.font || S.font; pickLocal(); return; } it.font = e.target.value; draw(true); } }, fontOptions(it.font || S.font)); fs.value = it.font || S.font;
        ed.append(el('label', null, 'Texte'), el('textarea', { style: 'min-height:44px', oninput: e => { it.text = e.target.value; draw(false); }, onchange: () => { itemsUI(); draw(true); } }, it.text || ''),
          el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Police'), fs), rngV('Taille', () => it.size || 70, v => it.size = v, 10, 400, 1)),
          el('div', { class: 'tca-r' }, el('label', { class: 'tca-r' }, el('input', { type: 'checkbox', checked: !!it.bold, onchange: e => { it.bold = e.target.checked; draw(true); } }), 'Gras'), el('label', { class: 'tca-r' }, el('input', { type: 'checkbox', checked: !!it.italic, onchange: e => { it.italic = e.target.checked; draw(true); } }), 'Italique')),
          rngV('Courbe (− : vers le bas ∪ · + : vers le haut ∩)', () => it.curve || 0, v => it.curve = v, -100, 100, 1),
          rngV('Espacement des lettres', () => it.ls || 0, v => it.ls = v, -10, 80, 1, ' %'));
      } else {
        ed.append(rngV('Taille du logo', () => it.w || 300, v => it.w = v, 20, 1200, 1),
          el('div', { class: 'tca-r' }, el('label', { class: 'tca-r' }, el('input', { type: 'checkbox', checked: it.tint !== false, onchange: e => { it.tint = e.target.checked; draw(true); } }), 'À la couleur de l\'encre')),
          rngV('Opacité', () => it.opacity == null ? 100 : it.opacity, v => it.opacity = v, 10, 100, 1, ' %'));
      }
      ed.append(rngV('Orientation (rotation)', () => it.rot || 0, v => it.rot = v, -180, 180, 1, '°'),
        el('div', { class: 'tca-g' }, rngV('Étirement horizontal', () => it.sx || 100, v => it.sx = v, 20, 300, 1, ' %'), rngV('Étirement vertical', () => it.sy || 100, v => it.sy = v, 20, 300, 1, ' %')),
        el('div', { class: 'tca-g' }, rngV('Position horizontale', () => it.x || 0, v => it.x = v, -900, 900, 1), rngV('Position verticale', () => it.y || 0, v => it.y = v, -900, 900, 1)),
        el('div', { class: 'tca-r', style: 'margin-top:6px' }, el('label', { class: 'tca-r', style: 'margin:0' }, 'Couleur ', el('input', { type: 'color', value: it.color || S.color, oninput: e => { it.color = e.target.value; draw(false); }, onchange: e => { it.color = e.target.value; draw(true); } })),
          el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { delete it.color; itemsUI(); draw(true); } }, 'Couleur du cachet'),
          el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { it.x = 0; it.y = 0; itemsUI(); draw(true); } }, '⊕ Centrer'),
          el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { it.rot = 0; it.sx = 100; it.sy = 100; it.curve = 0; itemsUI(); draw(true); } }, '↺ Redresser'),
          el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { const c = clone(it); c.x += 30; c.y += 30; S.items.push(c); sel = S.items.length - 1; itemsUI(); draw(true); } }, '⧉ Dupliquer'),
          el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { if (sel < S.items.length - 1) { S.items.push(S.items.splice(sel, 1)[0]); sel = S.items.length - 1; itemsUI(); draw(true); } } }, '⬆ Devant'),
          el('button', { type: 'button', class: 'tca-btn sm', style: 'color:#b42318', onclick: () => { S.items.splice(sel, 1); sel = -1; itemsUI(); draw(true); } }, '🗑 Supprimer')));
      itemsBox.append(ed);
    }
    function loadLogo(f, cb) { if (!f) return; const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/png')); }; im.src = fr.result; }; fr.readAsDataURL(f); }

    function buildForm() {
      form.innerHTML = '';
      const set = (k, v) => { S[k] = v; draw(); };
      const inp = (k, ph) => el('input', { type: 'text', value: S[k] || '', placeholder: ph || '', oninput: e => set(k, e.target.value) });
      const sel2 = (k, list) => { const s = el('select', { onchange: e => { set(k, e.target.value); if (k === 'shape') buildForm(); } }, list.map(([v, l]) => el('option', { value: v }, l))); s.value = S[k]; return s; };
      const rng = (label, k, mn, mx, st, unit) => rngV(label, () => S[k] || 0, v => S[k] = v, mn, mx, st, unit);
      const chk = (k, l) => el('label', { class: 'tca-r' }, el('input', { type: 'checkbox', checked: !!S[k], onchange: e => { set(k, e.target.checked); } }), l);
      const col = el('input', { type: 'color', value: S.color, oninput: e => set('color', e.target.value), onchange: e => set('color', e.target.value) });
      const ell = S.shape === 'round' || S.shape === 'oval';
      const gf = el('select', { onchange: e => { if (e.target.value === '__local') { e.target.value = S.font; pickLocal(); return; } set('font', e.target.value); } }, fontOptions(S.font)); gf.value = S.font;
      form.append(...[
        el('h4', null, 'Forme et encre'),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Forme'), sel2('shape', [['round', 'Rond'], ['oval', 'Ovale'], ['rect', 'Rectangle'], ['rrect', 'Rectangle arrondi'], ['none', 'Sans bordure (vierge)']])),
          el('div', null, el('label', null, 'Couleur de l\'encre'), el('div', { class: 'tca-r tca-ink' }, col, ['#1f3a93', '#5b2c83', '#b3261e', '#1b7a3a', '#111111'].map(c => el('button', { type: 'button', title: c, style: 'background:' + c, onclick: () => { col.value = c; set('color', c); } }))))),
        S.shape !== 'round' ? rng('Proportions (hauteur / largeur)', 'ratio', 0.2, 1.4, 0.01) : null,
        S.shape !== 'none' ? el('div', { class: 'tca-g' }, rng('Épaisseur de la bordure', 'ring', 0, 24), rng('Espace entre bordures', 'gap', 4, 40)) : null,
        S.shape !== 'none' ? el('div', { class: 'tca-g' }, el('div', null, el('label', null, ' '), chk('ring2', 'Double bordure')), rng('Épaisseur de la 2ᵉ bordure', 'ring2w', 1, 14)) : null,
        el('h4', null, 'Textes et logos libres (à placer où vous voulez)'),
        el('div', { style: 'font-size:12px;color:#4a5566' }, 'Le texte apparaît dans la zone de préparation, sous le cachet : faites-le glisser dans le cachet, puis réglez son orientation, sa courbe et son étirement.'),
        itemsBox,
        ell ? el('h4', null, 'Texte sur le pourtour') : null,
        ell ? el('label', null, 'En haut') : null, ell ? inp('top', 'Ex. : CENTRE DE SANTÉ DÉÏ GRACIA') : null,
        ell ? el('label', null, 'En bas') : null, ell ? inp('bottom', 'Ex. : NKOZOA — CAMEROUN') : null,
        ell ? el('div', { class: 'tca-g' }, rng('Taille du texte du pourtour', 'arcSize', 30, 130), el('div', null, el('label', null, 'Séparateurs'), sel2('sep', [['★', '★ étoiles'], ['•', '• points'], ['✚', '✚ croix'], ['◆', '◆ losanges'], ['', 'aucun']]))) : null,
        ell ? el('div', { class: 'tca-g' }, rng('Décalage du texte du haut', 'topShift', -90, 90, 1, '°'), rng('Décalage du texte du bas', 'bottomShift', -90, 90, 1, '°')) : null,
        ell ? rng('Position du texte (vers l\'intérieur ↔ vers le bord)', 'arcR', -120, 60, 1) : null,
        ell ? chk('dots', 'Cercle intérieur en pointillés') : null,
        el('h4', null, 'Centre du cachet'),
        el('label', null, 'Texte (une ligne par ligne)'), el('textarea', { oninput: e => set('center', e.target.value) }, S.center || ''),
        el('div', { class: 'tca-g' }, rng('Taille du texte central', 'centerSize', 24, 260), rng('Position verticale', 'centerDy', -400, 400)),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Icône'), sel2('icon', [['none', 'Aucune'], ['croix', '✚ Croix médicale'], ['croixc', '⊕ Croix dans un cercle'], ['etoile', '★ Étoile'], ['coche', '✓ Coche'], ['coeur', '♥ Cœur'], ['balance', '⚖ Balance']])), rng('Taille de l\'icône', 'iconSize', 10, 80)),
        S.logo ? el('div', { class: 'tca-r', style: 'margin-top:6px' }, chk('logoTint', 'Logo central à la couleur de l\'encre'), el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { S.logo = null; buildForm(); draw(); } }, 'Retirer le logo central')) : null,
        el('div', { class: 'tca-r', style: 'margin-top:6px' }, chk('date', 'Date du jour (' + today() + ')'), S.date ? sel2('datePos', [['bottom', 'sous le texte'], ['top', 'au-dessus du texte']]) : null),
        el('h4', null, 'Police du cachet'),
        el('div', { class: 'tca-g' }, el('div', null, el('label', null, 'Police (pourtour et centre)'), gf), el('div', null, el('label', null, ' '), chk('bold', 'Gras'))),
        el('h4', null, 'Rendu'),
        rng('Rendu naturel (pression, encre, grain du papier)', 'natural', 0, 100, 1, ' %'),
        el('div', { class: 'tca-r' }, el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { S.seed = Math.floor(Math.random() * 9999) + 1; draw(true); } }, '🎲 Autre aspect'), el('button', { type: 'button', class: 'tca-btn sm', onclick: () => { S.natural = 70; S.ink = Math.max(S.ink, 12); S.opacity = Math.min(S.opacity, 92); S.rot = S.rot || -3; buildForm(); draw(true); } }, '✨ Aspect « vrai tampon »')),
        el('div', { class: 'tca-g' }, rng('Usure du tampon', 'ink', 0, 100), rng('Inclinaison', 'rot', -30, 30, 1, '°')),
        rng('Opacité', 'opacity', 30, 100, 1, ' %')
      ].filter(Boolean));
      itemsUI();
    }
    const exportCv = () => render(S, 1200);
    const foot = el('div', { class: 'tca-ft' },
      el('button', { type: 'button', class: 'tca-btn', onclick: () => { const n = prompt('Nom du cachet :', ((S.items.find(i => i.type === 'text') || {}).text || S.top || S.center || 'Mon cachet').split('\n')[0].slice(0, 40)); if (!n) return; const a = mine(); a.unshift({ name: n, spec: clone(S), thumb: thumb(S) }); if (saveMine(a.slice(0, 30))) { chips(); flash('Cachet enregistré dans « Mes cachets »'); } } }, '💾', el('span', { class: 'tca-long' }, ' Enregistrer dans'), ' Mes cachets'),
      el('button', { type: 'button', class: 'tca-btn', onclick: () => { exportCv().toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cachet.png'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }, 'image/png'); } }, '⬇ PNG', el('span', { class: 'tca-long' }, ' transparent')),
      el('button', { type: 'button', class: 'tca-btn', onclick: close }, 'Fermer'),
      opts.onInsert ? el('button', { type: 'button', class: 'tca-btn ok', onclick: () => { const c = exportCv(); close(); opts.onInsert(c, clone(S)); } }, opts.insertLabel || 'Insérer le cachet') : null);
    function flash(t) { const d = el('div', { style: 'position:fixed;left:50%;bottom:70px;transform:translateX(-50%);background:#13233a;color:#fff;padding:9px 14px;border-radius:9px;z-index:2147483300;font:600 13px system-ui;max-width:90vw;text-align:center' }, t); document.body.append(d); setTimeout(() => d.remove(), 3000); }
    back.append(el('div', { class: 'tca' }, el('div', { class: 'tca-h' }, el('span', null, '🔵 Créateur de cachets'), el('button', { onclick: close, title: 'Fermer' }, '✕')), ch, el('div', { class: 'tca-b' }, pvBox, form), foot));
    back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
    document.addEventListener('keydown', key, true);
    document.body.append(back); chips(); buildForm(); draw(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(true));
  }
  window.TCACHET = { open, render, MODELES,
    about: 'Créateur de cachets (modèles modifiables ou cachet vierge ; textes et logos libres à déplacer, orienter, courber et étirer ; rendu naturel) : demandé par NKENLIFACK Florent TASSO\' NDOMBOU, programmé par Claude (Anthropic).' };
})();
