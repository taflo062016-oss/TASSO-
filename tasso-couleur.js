/* TASSO' — sélecteur de couleur dynamique partagé (TASSO' DOC/SCAN manager et TASSO' PDF)
   Remplace la petite fenêtre de couleur du système par un mélangeur à curseurs :
   carré teinte/saturation, curseurs Teinte-Saturation-Luminosité, Rouge-Vert-Bleu et Cyan-Magenta-Jaune-Noir (CMJN).
   Demandé par NKENLIFACK Florent TASSO' NDOMBOU ; programmé par Claude (Anthropic). */
(function () {
  'use strict';
  if (window.TCOL) return;
  const LS = 'tasso_colors_recent';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hex2rgb = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  function rgb2hsv(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx * 100 : 0, mx * 100]; }
  function hsv2rgb(h, s, v) { s /= 100; v /= 100; const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
  function rgb2cmyk(r, g, b) { const k = 1 - Math.max(r, g, b) / 255; if (k >= 1) return [0, 0, 0, 100]; return [(1 - r / 255 - k) / (1 - k) * 100, (1 - g / 255 - k) / (1 - k) * 100, (1 - b / 255 - k) / (1 - k) * 100, k * 100]; }
  function cmyk2rgb(c, m, y, k) { c /= 100; m /= 100; y /= 100; k /= 100; return [255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k)]; }
  const recent = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
  const addRecent = c => { try { localStorage.setItem(LS, JSON.stringify([c, ...recent().filter(x => x !== c)].slice(0, 16))); } catch (e) { } };

  const css = `.tcol{font:13px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#1b2533;user-select:none;-webkit-user-select:none}
.tcol-sv{position:relative;height:140px;border-radius:9px;touch-action:none;cursor:crosshair;margin:6px 0 8px}
.tcol-sv i{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000;pointer-events:none}
.tcol-tabs{display:flex;gap:4px;margin:4px 0}.tcol-tabs button{flex:1;border:1px solid #c9d1dd;background:#f2f5f9;border-radius:7px;padding:6px 2px;font:600 12px inherit;cursor:pointer;color:#1b2533}
.tcol-tabs button.on{background:var(--navy,#13233a);color:#fff;border-color:var(--navy,#13233a)}
.tcol-row{display:grid;grid-template-columns:74px 1fr 50px;gap:6px;align-items:center;margin:5px 0}
.tcol-row b{font-weight:600;font-size:12px}
.tcol-row input[type=number]{width:100%;box-sizing:border-box;border:1px solid #c9d1dd;border-radius:6px;padding:4px;font:inherit}
.tcol input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:18px;border-radius:9px;margin:0;touch-action:none;border:1px solid rgba(0,0,0,.25)}
.tcol input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid #13233a;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.tcol input[type=range]::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid #13233a}
.tcol-top{display:flex;gap:8px;align-items:center}.tcol-prev{display:flex;border-radius:8px;overflow:hidden;border:1px solid #aab;width:84px;height:38px;flex:none}.tcol-prev span{flex:1}
.tcol-top input[type=text]{flex:1;min-width:0;border:1px solid #c9d1dd;border-radius:7px;padding:8px;font:600 14px ui-monospace,Consolas,monospace;text-transform:lowercase}
.tcol-sw{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.tcol-sw button{width:24px;height:24px;border-radius:6px;border:1px solid rgba(0,0,0,.25);cursor:pointer;padding:0}
.tcol-note{font-size:11px;color:#5b6676;margin:3px 0}
.tcol-pop{position:fixed;z-index:2147483200;background:#fff;border-radius:14px;box-shadow:0 10px 36px rgba(0,0,0,.38);padding:10px 12px;width:300px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:auto;box-sizing:border-box}
.tcol-pop.sheet{left:0!important;right:0;bottom:0;top:auto!important;width:auto;max-width:none;border-radius:16px 16px 0 0}
.tcol-foot{display:flex;gap:6px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}.tcol-foot button{border:0;border-radius:8px;padding:8px 12px;font:600 13px inherit;cursor:pointer;background:#e8ecf2;color:#1b2533}
.tcol-foot button.ok{background:var(--navy,#13233a);color:#fff}
.tcol-shade{position:fixed;inset:0;z-index:2147483199;background:rgba(0,0,0,.18)}`;
  function ensureCss() { if (!document.getElementById('tcolCss')) { const s = document.createElement('style'); s.id = 'tcolCss'; s.textContent = css; document.head.append(s); } }
  function el(t, a, ...k) { const e = document.createElement(t); if (a) for (const n in a) { const v = a[n]; if (v == null || v === false) continue; if (n === 'class') e.className = v; else if (n === 'style') e.style.cssText = v; else if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else e.setAttribute(n, v === true ? '' : v); } k.flat().forEach(x => x != null && e.append(x.nodeType ? x : String(x))); return e; }

  /* construit le mélangeur ; cb(hex, final) */
  function build(hex0, cb) {
    ensureCss();
    let rgb = hex2rgb(hex0), [H, Sa, V] = rgb2hsv(...rgb), mode = localStorage.getItem('tasso_colors_mode') || 'tsl';
    const old = rgb2hex(...rgb);
    const root = el('div', { class: 'tcol' });
    const newSw = el('span'), hexIn = el('input', { type: 'text', maxlength: 7, spellcheck: 'false', 'aria-label': 'Code couleur' });
    root.append(el('div', { class: 'tcol-top' }, el('div', { class: 'tcol-prev', title: 'À gauche : couleur de départ (touchez pour la reprendre) · à droite : nouvelle couleur' }, el('span', { style: 'background:' + old, onclick: () => setRgb(hex2rgb(old), true, 'all') }), newSw), hexIn));
    const sv = el('div', { class: 'tcol-sv' }), dot = el('i'); sv.append(dot); root.append(sv);
    const tabs = el('div', { class: 'tcol-tabs' }), box = el('div');
    root.append(tabs, box);
    const sw = el('div', { class: 'tcol-sw' });
    root.append(el('div', { class: 'tcol-note' }, 'Faites glisser le point ou les curseurs : la couleur change en direct.'), sw);
    const defs = {
      tsl: [['Teinte', 0, 360, '°'], ['Saturation', 0, 100, '%'], ['Luminosité', 0, 100, '%']],
      rvb: [['Rouge', 0, 255, ''], ['Vert', 0, 255, ''], ['Bleu', 0, 255, '']],
      cmjn: [['Cyan', 0, 100, '%'], ['Magenta', 0, 100, '%'], ['Jaune', 0, 100, '%'], ['Noir', 0, 100, '%']]
    };
    let rows = [];
    function vals() { return mode === 'tsl' ? [H, Sa, V] : mode === 'rvb' ? rgb : rgb2cmyk(...rgb); }
    function grad(i) {
      const g = n => { const s = []; for (let t = 0; t <= n; t++) s.push(t / n); return s; };
      if (mode === 'tsl') { if (i === 0) return 'linear-gradient(90deg,' + g(6).map(t => rgb2hex(...hsv2rgb(t * 359.9, 100, 100))).join(',') + ')'; if (i === 1) return `linear-gradient(90deg,${rgb2hex(...hsv2rgb(H, 0, V))},${rgb2hex(...hsv2rgb(H, 100, V))})`; return `linear-gradient(90deg,#000,${rgb2hex(...hsv2rgb(H, Sa, 100))})`; }
      if (mode === 'rvb') { const a = rgb.slice(), b = rgb.slice(); a[i] = 0; b[i] = 255; return `linear-gradient(90deg,${rgb2hex(...a)},${rgb2hex(...b)})`; }
      const c = rgb2cmyk(...rgb), a = c.slice(), b = c.slice(); a[i] = 0; b[i] = 100; return `linear-gradient(90deg,${rgb2hex(...cmyk2rgb(...a))},${rgb2hex(...cmyk2rgb(...b))})`;
    }
    function buildRows() {
      tabs.innerHTML = ''; [['tsl', 'Teinte · Lum.'], ['rvb', 'RVB (écran)'], ['cmjn', 'CMJN (impression)']].forEach(([k, l]) => tabs.append(el('button', { type: 'button', class: k === mode ? 'on' : '', onclick: () => { mode = k; try { localStorage.setItem('tasso_colors_mode', k); } catch (e) { } buildRows(); } }, l)));
      box.innerHTML = ''; rows = defs[mode].map(([lab, mn, mx, u], i) => {
        const r = el('input', { type: 'range', min: mn, max: mx, step: mode === 'rvb' ? 1 : (mode === 'tsl' && i === 0 ? 1 : 0.5) }), n = el('input', { type: 'number', min: mn, max: mx, step: 1 });
        const apply = (v, fin) => { const a = vals().slice(); a[i] = clamp(+v, mn, mx); if (mode === 'tsl') { [H, Sa, V] = a; setRgb(hsv2rgb(H, Sa, V), fin, 'tsl'); } else if (mode === 'rvb') setRgb(a, fin, 'rgb'); else setRgb(cmyk2rgb(...a), fin, 'cmyk', a); };
        r.oninput = () => apply(r.value, false); r.onchange = () => apply(r.value, true); n.onchange = () => apply(n.value, true);
        box.append(el('div', { class: 'tcol-row' }, el('b', null, lab + (u ? ' (' + u + ')' : '')), r, n)); return [r, n];
      });
      if (mode === 'cmjn') box.append(el('div', { class: 'tcol-note' }, 'Valeurs d\'encre pour l\'impression offset (conversion simple, sans profil ICC). Total d\'encre : ', el('b', { id: 'tcolTac' }), '.'));
      sync();
    }
    function sync(cm) {
      const hx = rgb2hex(...rgb); newSw.style.background = hx; if (document.activeElement !== hexIn) hexIn.value = hx;
      sv.style.background = `linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,${rgb2hex(...hsv2rgb(H, 100, 100))})`;
      dot.style.left = Sa + '%'; dot.style.top = (100 - V) + '%';
      const v = cm && mode === 'cmjn' ? cm : vals();
      rows.forEach(([r, n], i) => { r.value = v[i]; n.value = Math.round(v[i]); r.style.background = grad(i); });
      const tac = root.querySelector('#tcolTac'); if (tac) { const c = rgb2cmyk(...rgb); tac.textContent = Math.round(c[0] + c[1] + c[2] + c[3]) + ' %'; }
    }
    function setRgb(a, fin, from, cm) {
      rgb = a.map(x => clamp(Math.round(x), 0, 255));
      if (from !== 'tsl') { const hsv = rgb2hsv(...rgb); if (hsv[1] > 0.5 && hsv[2] > 0.5) H = hsv[0]; Sa = hsv[1]; V = hsv[2]; }
      sync(cm); cb(rgb2hex(...rgb), !!fin);
    }
    hexIn.oninput = () => { let v = hexIn.value.trim(); if (!v.startsWith('#')) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) setRgb(hex2rgb(v), false, 'all'); };
    hexIn.onchange = () => { let v = hexIn.value.trim(); if (!v.startsWith('#')) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) setRgb(hex2rgb(v), true, 'all'); else hexIn.value = rgb2hex(...rgb); };
    let drag = false;
    const svAt = e => { const r = sv.getBoundingClientRect(); Sa = clamp((e.clientX - r.left) / r.width * 100, 0, 100); V = clamp(100 - (e.clientY - r.top) / r.height * 100, 0, 100); setRgb(hsv2rgb(H, Sa, V), false, 'tsl'); };
    sv.addEventListener('pointerdown', e => { drag = true; try { sv.setPointerCapture(e.pointerId); } catch (er) { } svAt(e); e.preventDefault(); });
    sv.addEventListener('pointermove', e => { if (drag) svAt(e); });
    sv.addEventListener('pointerup', e => { if (drag) { drag = false; svAt(e); cb(rgb2hex(...rgb), true); } });
    const base = ['#000000', '#ffffff', '#13233a', '#e0a526', '#c62828', '#ef6c00', '#fdd835', '#2e7d32', '#00897b', '#1565c0', '#00aeef', '#ec008c', '#fff200', '#6a1b9a', '#8d6e63', '#9e9e9e'];
    const fillSw = () => { sw.innerHTML = ''; [...new Set([...recent(), ...base])].slice(0, 24).forEach(c => sw.append(el('button', { type: 'button', title: c + (c === '#00aeef' ? ' (cyan d\'imprimerie)' : c === '#ec008c' ? ' (magenta d\'imprimerie)' : c === '#fff200' ? ' (jaune d\'imprimerie)' : ''), style: 'background:' + c, onclick: () => setRgb(hex2rgb(c), true, 'all') }))); };
    fillSw(); buildRows();
    return { el: root, get: () => rgb2hex(...rgb), old, set: h => { rgb = hex2rgb(h); [H, Sa, V] = rgb2hsv(...rgb); sync(); } };
  }

  /* fenêtre flottante attachée à un champ couleur */
  let cur = null;
  function closeCur(ok) { if (cur) { const c = cur; cur = null; c.shade.remove(); c.pop.remove(); document.removeEventListener('keydown', c.key, true); c.done(ok); } }
  function open(anchor, hex, onInput, onDone) {
    closeCur(false); ensureCss();
    const pop = el('div', { class: 'tcol-pop', role: 'dialog', 'aria-label': 'Choisir une couleur' }), shade = el('div', { class: 'tcol-shade' });
    let last = hex;
    const m = build(hex, (h, fin) => { last = h; onInput(h, fin); });
    const native = anchor && anchor.tagName === 'INPUT' ? el('button', { type: 'button', title: 'Ouvrir la fenêtre de couleur du système', onclick: () => { const a = anchor; closeCur(true); a.dataset.tcolNative = '1'; try { a.showPicker ? a.showPicker() : a.click(); } catch (e) { a.click(); } setTimeout(() => delete a.dataset.tcolNative, 500); } }, 'Système…') : null;
    pop.append(el('div', { style: 'font-weight:700;margin-bottom:6px;color:var(--navy,#13233a)' }, '🎨 Couleur'), m.el,
      el('div', { class: 'tcol-foot' }, native, el('button', { type: 'button', onclick: () => { onInput(m.old, true); last = m.old; closeCur(false); } }, 'Annuler'), el('button', { type: 'button', class: 'ok', onclick: () => closeCur(true) }, 'OK')));
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onInput(m.old, true); closeCur(false); } else if (e.key === 'Enter' && e.target.tagName !== 'INPUT') closeCur(true); };
    shade.onpointerdown = e => { e.preventDefault(); closeCur(true); };
    document.body.append(shade, pop);
    document.addEventListener('keydown', key, true);
    cur = { pop, shade, key, done: ok => { addRecent(last); onDone && onDone(last, ok); } };
    const W = innerWidth, Hh = innerHeight;
    if (W < 560) pop.classList.add('sheet');
    else {
      const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : null, pw = 300, ph = pop.offsetHeight || 440;
      let x, y; if (r && r.width && r.right > 0 && r.left < W) { x = clamp(r.left, 8, W - pw - 8); y = r.bottom + 6; if (y + ph > Hh - 8) y = Math.max(8, r.top - ph - 6); } else { x = (W - pw) / 2; y = Math.max(8, (Hh - ph) / 2); }
      const z = (window.uiZ && uiZ()) || 1; pop.style.left = x / z + 'px'; pop.style.top = y / z + 'px';
    }
  }
  /* tous les champs <input type=color> des applications utilisent ce mélangeur */
  document.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || t.type !== 'color' || t.dataset.tcolNative || t.dataset.native || t.disabled) return;
    e.preventDefault(); e.stopPropagation();
    const fire = n => t.dispatchEvent(new Event(n, { bubbles: true }));
    open(t, t.value, (h, fin) => { if (t.value !== h) { t.value = h; fire('input'); } }, () => fire('change'));
  }, true);

  window.TCOL = { build, open, hex2rgb, rgb2hex, rgb2cmyk, cmyk2rgb,
    about: 'Sélecteur de couleur à curseurs (teinte, saturation, luminosité, RVB, CMJN) : demandé par NKENLIFACK Florent TASSO\' NDOMBOU, programmé par Claude (Anthropic).' };
})();
