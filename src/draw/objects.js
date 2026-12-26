/* ---------- los objetos de un dibujo ----------
   Además de trazos, en un dibujo, un cuaderno, una pizarra o encima de una foto hay objetos, que se mueven y cambian de
   tamaño después. Van en la misma lista que los trazos:
     texto    { t: 'x', c, w: letra, p: [x, y, 1], s: texto, W: ancho, fw: 1 si el ancho lo ha puesto la persona, b, al, f, bg }
     nota     { t: 'n', c: color del papel, w: letra, p: [x0, y0, 1, x1, y1, 1], s, b, al, f }
     forma    { t: 'o', k: 'r' rectángulo | 'e' círculo | 'l' línea | 'a' flecha, c, w, fl: 1 con relleno, p: [x0, y0, 1, x1, y1, 1] }
     imagen   { t: 'i', d: la imagen, w: 1, p: [x0, y0, 1, x1, y1, 1] }
     cinta    { t: 'c', id, c, w: 1, p: [x0, y0, 1, x1, y1, 1] }: tapa lo que hay debajo hasta que se toca
   Como los trazos, un objeto no cambia nunca: al tocarlo se hace otro. */
const isOb = s => /^[xnoic]$/.test(s.t), isTxt = s => s.t === 'x' || s.t === 'n', isSeg = s => s.t === 'o' && /[la]/.test(s.k);
const NBL = 1.42; // de una línea a la siguiente
const OBP = 14; // el aire de una nota adhesiva
const OBN = { '': '#f1f1f4', red: '#ffd3d3', orange: '#ffdfbd', yellow: '#fff0a6', green: '#cdeed6', blue: '#cfe4ff', purple: '#e3d8ff', pink: '#ffd6ea' }; // el papel de las notas: igual en claro y en oscuro
const OBG = { yellow: ['#fff0a6', '#5c4a10'], green: ['#cdeed6', '#1d4a30'], blue: ['#cfe4ff', '#1c3f68'], pink: ['#ffd6ea', '#5e2743'], red: ['#ffd3d3', '#602929'] }; // el fondo de un texto, en claro y en oscuro
const nbFont = (w, s) => `${s?.b ? (s.f ? 700 : 650) : 400} ${w}px ${s?.f ? '"Kalam",cursive' : '"Inter Variable",system-ui,sans-serif'}`;
let obHand = 0; // la letra manuscrita se pide la primera vez que hace falta
const obFonts = L => { if (obHand || !L.some(s => s.f)) return null; return Promise.all(['400 20px Kalam', '700 20px Kalam'].map(f => document.fonts.load(f, 'aé'))).then(() => { obHand = 1; for (const s of L) if (s.f) DWP.delete(s); }, () => 0); };
const NBM = document.createElement('canvas').getContext('2d');
function nbLines(s) {
  const x = dwForm(s);
  if (x.L) return x.L;
  NBM.font = nbFont(s.w, s);
  const L = [], W = s.t === 'n' ? Math.max(20, Math.abs(s.p[3] - s.p[0]) - OBP * 2) : s.W;
  for (const par of String(s.s || '').split('\n')) {
    let l = '';
    for (const q of par.split(/(?<=\s)/)) {
      if (l && NBM.measureText((l + q).trimEnd()).width > W) { L.push(l.trimEnd()); l = ''; }
      l += q;
      while (NBM.measureText(l.trimEnd()).width > W && l.length > 1) { let k = l.length - 1; while (k > 1 && NBM.measureText(l.slice(0, k)).width > W) k--; L.push(l.slice(0, k)); l = l.slice(k); }
    }
    L.push(l.trimEnd());
  }
  x.V = L.map(l => NBM.measureText(l).width);
  x.wide = Math.max(12, ...x.V);
  return (x.L = L);
}
/* lo que ocupa: una nota adhesiva crece con lo que lleva dentro */
function obBox(s) {
  const [x, y] = s.p;
  if (s.t === 'x') { const L = nbLines(s); return [x, y, x + (s.fw ? Math.max(s.W, 12) : dwForm(s).wide), y + L.length * s.w * NBL]; }
  const [, , , u, v] = s.p, a = Math.min(x, u), b = Math.min(y, v), c = Math.max(x, u), d = Math.max(y, v), r = s.t === 'o' ? s.w / 2 : 0;
  return [a - r, b - r, c + r, s.t === 'n' ? Math.max(d, b + nbLines(s).length * s.w * NBL + OBP * 2) : d + r];
}
const obRR = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
/* la punta de una flecha */
function obTip(s) { const [x, y, , u, v] = s.p, a = Math.atan2(v - y, u - x), l = Math.min(Math.hypot(u - x, v - y) * 0.5, 9 + s.w * 3); return [-1, 1].map(k => [u - l * Math.cos(a + k * 0.5), v - l * Math.sin(a + k * 0.5)]); }
function obLines(g, s, x, y, w, col) {
  const L = nbLines(s), V = dwForm(s).V;
  g.fillStyle = col; g.font = nbFont(s.w, s); g.textBaseline = 'alphabetic';
  L.forEach((l, i) => g.fillText(l, x + (s.al === 'c' ? (w - V[i]) / 2 : s.al === 'r' ? w - V[i] : 0), y + (i * NBL + 1.060) * s.w));
}
/* las imágenes tardan un momento en estar listas; cuando llegan, se vuelve a pintar */
const OBI = new Map();
function obImg(d) {
  let m = OBI.get(d);
  if (m) return m.ok ? m : null;
  m = new Image(); m.ok = 0;
  OBI.set(d, m);
  if (OBI.size > 60) OBI.delete(OBI.keys().next().value);
  m.go = new Promise(r => { m.onload = () => { m.ok = 1; r(); if (DW) { DW.nb?.P.forEach(p => { p.c = null; }); dwDraw(); } }; m.onerror = r; });
  m.src = d;
  return null;
}
/* antes de guardar o de imprimir: que estén todas las imágenes y las letras */
const obReady = L => Promise.all([obFonts(L), ...L.filter(s => s.t === 'i').map(s => { obImg(s.d); return OBI.get(s.d).go; })]);
const TPO = new Set(); // las cintas levantadas, hasta que se vuelve a entrar
/* o.open: sin cintas, para guardar y para imprimir · o.up: las levantadas, si no son las de la pantalla */
function obInk(g, s, dark, o = {}) {
  const [x, y] = s.p, col = dwCol(s.c, dark);
  if (s.t === 'x') {
    const b = obBox(s), q = s.bg && OBG[s.bg];
    if (q) { const m = s.w * 0.34; g.fillStyle = q[dark ? 1 : 0]; obRR(g, b[0] - m, b[1] - m * 0.45, b[2] - b[0] + m * 2, b[3] - b[1] + m * 0.9, s.w * 0.4); g.fill(); }
    return obLines(g, s, x, y, b[2] - b[0], col);
  }
  const b = obBox(s), w = b[2] - b[0], h = b[3] - b[1];
  if (s.t === 'n') {
    g.save(); g.shadowColor = 'rgba(20,20,30,.22)'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = OBN[s.c] || OBN['']; obRR(g, ...b.slice(0, 2), w, h, 5); g.fill(); g.restore();
    return obLines(g, s, b[0] + OBP, b[1] + OBP, w - OBP * 2, '#26262a');
  }
  if (s.t === 'i') { const m = obImg(s.d); if (m) { g.imageSmoothingQuality = 'high'; g.drawImage(m, b[0], b[1], w, h); } else { g.fillStyle = dark ? '#3a3a40' : '#ececf0'; g.fillRect(b[0], b[1], w, h); } return; }
  if (s.t === 'c') {
    if (o.open) return;
    const t = s.c === 'yellow' ? '#ffd000' : col;
    if ((o.up || TPO).has(s.id)) { g.save(); g.setLineDash([5, 5]); g.strokeStyle = t; g.lineWidth = 1.5; obRR(g, b[0], b[1], w, h, 4); g.globalAlpha = 0.14; g.fillStyle = t; g.fill(); g.globalAlpha = 0.9; g.stroke(); return g.restore(); }
    g.save(); obRR(g, b[0], b[1], w, h, 4); g.fillStyle = t; g.fill(); g.clip(); g.globalAlpha = 0.16; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); for (let k = -h; k < w; k += 18) { g.moveTo(b[0] + k, b[3]); g.lineTo(b[0] + k + h, b[1]); } g.stroke(); return g.restore();
  }
  g.strokeStyle = g.fillStyle = col; g.lineWidth = s.w; g.lineCap = g.lineJoin = 'round';
  const [, , , u, v] = s.p;
  if (isSeg(s)) { g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); if (s.k === 'a') { const [p, q] = obTip(s); g.moveTo(...p); g.lineTo(u, v); g.lineTo(...q); } return g.stroke(); }
  const r = s.w / 2;
  if (s.k === 'e') { g.beginPath(); g.ellipse(b[0] + w / 2, b[1] + h / 2, Math.max(0.5, w / 2 - r), Math.max(0.5, h / 2 - r), 0, 0, 7); } else obRR(g, b[0] + r, b[1] + r, Math.max(1, w - r * 2), Math.max(1, h - r * 2), Math.min(12, w * 0.12, h * 0.12));
  if (s.fl) { g.globalAlpha = 0.2; g.fill(); g.globalAlpha = 1; }
  g.stroke();
}
/* lo mismo en la nota, donde un dibujo es un SVG que sigue al tema */
function obSVG(s) {
  const b = obBox(s), w = b[2] - b[0], h = b[3] - b[1], f = v => Math.round(v * 10) / 10, ld = (a, z) => `light-dark(${a},${z})`, col = ld(dwCol(s.c, 0), dwCol(s.c, 1)), R = (x, y, u, v, r, st) => `<rect x="${f(x)}" y="${f(y)}" width="${f(u)}" height="${f(v)}" rx="${f(r)}" style="${st}"/>`;
  const txt = (x, y, W, c) => { const L = nbLines(s), V = dwForm(s).V; return `<g style="fill:${c};font:${esc(nbFont(s.w, s)).replace(/&quot;/g, "'")}">${L.map((l, i) => (l ? `<text xml:space="preserve" x="${f(x + (s.al === 'c' ? (W - V[i]) / 2 : s.al === 'r' ? W - V[i] : 0))}" y="${f(y + (i * NBL + 1.060) * s.w)}">${esc(l)}</text>` : '')).join('')}</g>`; };
  if (s.t === 'x') { const q = OBG[s.bg], m = s.w * 0.34; return (q ? R(b[0] - m, b[1] - m * 0.45, w + m * 2, h + m * 0.9, s.w * 0.4, `fill:${ld(...q)}`) : '') + txt(b[0], b[1], w, col); }
  if (s.t === 'n') return R(b[0], b[1], w, h, 5, `fill:${OBN[s.c] || OBN['']};filter:drop-shadow(0 2px 5px rgba(20,20,30,.22))`) + txt(b[0] + OBP, b[1] + OBP, w - OBP * 2, '#26262a');
  if (s.t === 'i') return `<image href="${s.d}" x="${f(b[0])}" y="${f(b[1])}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="none"/>`;
  if (s.t === 'c') return `<g class="tp" data-tp="${s.id}">${R(b[0], b[1], w, h, 4, `fill:${s.c === 'yellow' ? '#ffd000' : col}`)}</g>`;
  const st = `stroke:${col};stroke-width:${s.w};stroke-linecap:round;stroke-linejoin:round;fill:`, [x, y, , u, v] = s.p, r = s.w / 2;
  if (isSeg(s)) { const t = s.k === 'a' ? obTip(s) : null; return `<path d="M${f(x)} ${f(y)}L${f(u)} ${f(v)}${t ? `M${t[0].map(f).join(' ')}L${f(u)} ${f(v)}L${t[1].map(f).join(' ')}` : ''}" style="${st}none"/>`; }
  const fill = s.fl ? `${col};fill-opacity:.2` : 'none';
  return s.k === 'e' ? `<ellipse cx="${f(b[0] + w / 2)}" cy="${f(b[1] + h / 2)}" rx="${f(Math.max(0.5, w / 2 - r))}" ry="${f(Math.max(0.5, h / 2 - r))}" style="${st}${fill}"/>` : R(b[0] + r, b[1] + r, Math.max(1, w - s.w), Math.max(1, h - s.w), Math.min(12, w * 0.12, h * 0.12), st + fill);
}

/* ---------- tocar ---------- */
const obFar = (x, y, a, b, c, d) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - dx * t, y - b - dy * t); };
/* 2: se ha tocado · 1: está dentro de una forma hueca, que solo cuenta si no hay otra cosa */
function obHit(s, x, y, e) {
  const b = obBox(s);
  if (isSeg(s)) return obFar(x, y, s.p[0], s.p[1], s.p[3], s.p[4]) < e + s.w / 2 ? 2 : 0;
  if (x < b[0] - e || x > b[2] + e || y < b[1] - e || y > b[3] + e) return 0;
  if (s.t !== 'o' || s.fl) return 2;
  const m = e + s.w, inn = s.k === 'e' ? Math.hypot((x - (b[0] + b[2]) / 2) / Math.max(1, (b[2] - b[0]) / 2 - m), (y - (b[1] + b[3]) / 2) / Math.max(1, (b[3] - b[1]) / 2 - m)) < 1 : x > b[0] + m && x < b[2] - m && y > b[1] + m && y < b[3] - m;
  return inn ? 1 : 2;
}
function dwPick(x, y) {
  const D = DW, e = 9 / D.z, L = dwSort(D.L), near = s => { const P = s.p; for (let i = 0; i < P.length; i += 3) if (Math.hypot(P[i] - x, P[i + 1] - y) < Math.max(s.w / 2, 14 / D.z)) return 2; return 0; };
  let in_ = null;
  for (let i = L.length - 1; i >= 0; i--) { const h = isOb(L[i]) ? obHit(L[i], x, y, e) : near(L[i]); if (h === 2) return L[i]; if (h && !in_) in_ = L[i]; }
  return in_;
}
const obTape = (L, x, y) => L.findLast(s => s.t === 'c' && obHit(s, x, y, 6 / DW.z));
function obFlip(s) { if (!TPO.delete(s.id)) TPO.add(s.id); DW.nb?.P.forEach(p => { if (p.L.includes(s) || p === DW.nb.P[DW.i]) p.c = null; }); dwDraw(); dwPeel(); }

/* ---------- cambiar de tamaño ----------
   Las esquinas de un texto o una imagen cambian su tamaño; los lados de un texto, dónde se parten sus líneas; y en una
   forma o una nota, cada tirador mueve su lado. */
const obKind = L => (L.length !== 1 || !isOb(L[0]) ? 'k4' : L[0].t === 'x' ? 'k6' : L[0].t === 'i' ? 'k4' : isSeg(L[0]) ? 'k2' : 'k8');
function obPull(s, h, x, y, e) {
  const P = s.p.slice(), b = obBox(s);
  if (isSeg(s)) { const o = h === 'a' ? [P[3], P[4]] : [P[0], P[1]], q = dwFlat(...o, x, y), i = h === 'a' ? 0 : 3; P[i] = q[0]; P[i + 1] = q[1]; return { ...s, p: P }; }
  const W = b[2] - b[0], H = b[3] - b[1];
  if (s.t === 'x' && h.length === 1) { const w = Math.max(s.w * 1.5, h === 'e' ? x - b[0] : b[2] - x); return { ...s, fw: 1, W: w, p: [h === 'w' ? b[2] - w : P[0], P[1], 1] }; }
  if (s.t === 'x' || s.t === 'i') {
    const ox = h[1] === 'e' ? b[0] : b[2], oy = h[0] === 's' ? b[1] : b[3], k = Math.max(s.t === 'x' ? 8 / s.w : 24 / Math.max(W, H), Math.min(s.t === 'x' ? 240 / s.w : 40, ((x - ox) * (h[1] === 'e' ? 1 : -1) * W + (y - oy) * (h[0] === 's' ? 1 : -1) * H) / (W * W + H * H)));
    const X = v => ox + (v - ox) * k, Y = v => oy + (v - oy) * k;
    return s.t === 'x' ? { ...s, w: s.w * k, W: s.W * k, p: [X(b[0]), Y(b[1]), 1] } : { ...s, p: [X(b[0]), Y(b[1]), 1, X(b[2]), Y(b[3]), 1] };
  }
  const min = s.t === 'n' ? 60 : s.t === 'c' ? 14 : 12, r = s.t === 'o' ? s.w / 2 : 0;
  let [a, c, u, v] = [b[0] + r, b[1] + r, b[2] - r, s.t === 'n' ? Math.max(P[1], P[4]) : b[3] - r];
  if (h.includes('e')) u = Math.max(a + min, x); if (h.includes('w')) a = Math.min(u - min, x);
  if (h.includes('s')) v = Math.max(c + min, y); if (h.includes('n')) c = Math.min(v - min, y);
  if (e?.shiftKey && h.length === 2) { const m = Math.max(u - a, v - c); if (h[1] === 'e') u = a + m; else a = u - m; if (h[0] === 's') v = c + m; else c = v - m; }
  return { ...s, p: [a, c, 1, u, v, 1] };
}
const obRound = s => ({ ...s, w: Math.round(s.w * 100) / 100, ...(s.W && { W: Math.round(s.W * 10) / 10 }), p: s.p.map((v, i) => (i % 3 === 2 ? v : Math.round(v * 10) / 10)) });

/* ---------- poner uno nuevo ---------- */
/* lo que sale al arrastrar con la herramienta de formas o con la cinta */
function obNew(x0, y0, x, y, e) {
  const set = dwSet();
  if (set.t === 'c') return { t: 'c', id: DW.nw?.id || uid(), c: set.ct, w: 1, p: [Math.min(x0, x), Math.min(y0, y), 1, Math.max(x0, x), Math.max(y0, y), 1] };
  const k = set.ok, o = { t: 'o', k, c: set.cp, w: nbW('o', set.wo ?? 1), ...(set.of && !/[la]/.test(k) && { fl: 1 }) };
  if (/[la]/.test(k)) { const q = dwFlat(x0, y0, x, y); return { ...o, p: [x0, y0, 1, ...q, 1] }; }
  if (e.shiftKey) { const m = Math.max(Math.abs(x - x0), Math.abs(y - y0)); x = x0 + m * Math.sign(x - x0 || 1); y = y0 + m * Math.sign(y - y0 || 1); }
  return { ...o, p: [Math.min(x0, x), Math.min(y0, y), 1, Math.max(x0, x), Math.max(y0, y), 1] };
}
const dwEdge = () => (DW.ph ? [DW.ph.W, DW.ph.H] : DW.nb ? nbEdge() : null);
const dwDarkNow = () => (DW.nb ? nbDark() : effDark() && !DW.ph);
/* se queda elegido, listo para moverlo */
function obPut(s, L = DW.L) { const o = obRound(s); DW.sel = new Set([o]); dwSet().t = 's'; dwPush([...L, o]); save(); return o; }
const obMid = (w, h) => { const D = DW, r = D.nb ? { x: 0, y: 62, w: dwEl.clientWidth, h: dwEl.clientHeight - 230 } : dwRoom(), E = dwEdge(); let x = (r.x + r.w / 2) / D.z + D.x - w / 2, y = (r.y + r.h * 0.42) / D.z + D.y - h / 2; if (E) { x = Math.max(4, Math.min(E[0] - w - 4, x)); y = Math.max(4, Math.min(E[1] - h - 4, y)); } return [x, y]; };
function obNote() {
  const w = nbW('x', 1), z = Math.max(150, w * 8.5), [x, y] = obMid(z, z), c = DW.nc ?? 'yellow';
  nbTx(0, 0, null, { t: 'n', c, w, p: [x, y, 1, x + z, y + z, 1], s: '' });
}
async function obPhoto(file) {
  if (!file || !/^image\//.test(file.type)) return toast(LX('Eso no es una imagen', 'That is not an image'));
  const u = URL.createObjectURL(file), m = new Image(), D = DW;
  m.src = u;
  try { await m.decode(); } catch (e) { URL.revokeObjectURL(u); return toast('No se pudo leer la imagen'); }
  const k = Math.min(1, 1400 / Math.max(m.naturalWidth, m.naturalHeight)), cv = document.createElement('canvas'), g = cv.getContext('2d'), alpha = /png|webp|gif|svg/.test(file.type);
  cv.width = Math.max(1, Math.round(m.naturalWidth * k)); cv.height = Math.max(1, Math.round(m.naturalHeight * k));
  g.drawImage(m, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(u);
  let see = false;
  if (alpha) { const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = t.height = 40; q.drawImage(cv, 0, 0, 40, 40); const px = q.getImageData(0, 0, 40, 40).data; for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { see = true; break; } }
  const d = see ? cv.toDataURL('image/png') : (() => { const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = cv.width; t.height = cv.height; q.fillStyle = '#fff'; q.fillRect(0, 0, t.width, t.height); q.drawImage(cv, 0, 0); return t.toDataURL('image/jpeg', 0.86); })();
  if (DW !== D) return;
  const E = dwEdge(), vw = dwEl.clientWidth / D.z, vh = (dwEl.clientHeight - 230) / D.z, z = Math.min((E ? E[0] * 0.62 : Math.min(vw * 0.7, 520 / D.z)) / cv.width, (vh * 0.7) / cv.height, 1.5 / D.z), w = cv.width * z, h = cv.height * z, [x, y] = obMid(w, h);
  obImg(d);
  await OBI.get(d)?.go;
  if (DW === D) obPut({ t: 'i', w: 1, d, p: [x, y, 1, x + w, y + h, 1] });
}
function obAsk() { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; i.addEventListener('change', () => { const f = i.files[0]; i.remove(); if (f) obPhoto(f); }); document.body.append(i); i.click(); }
addEventListener('paste', e => {
  if (!DW || DW.tx || !$('#mdl').hidden || (DW.sp && e.target.closest?.('#blocks,#main'))) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const f = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)), t = e.clipboardData?.getData('text/plain') || '';
  if (f) return obPhoto(f);
  if (OBC.L && t === OBC.k) return obPaste();
  if (t.trim()) { const w = nbW('x', dwSet().wx), E = dwEdge(), W = Math.min(E ? E[0] * 0.8 : 560, 560), s = { t: 'x', c: dwSet().cp, w, p: [0, 0, 1], s: t.trim().slice(0, 4000), W }, b = obBox(s), [x, y] = obMid(b[2], b[3]); obPut({ ...s, p: [x, y, 1] }); }
}, true);
dwEl.addEventListener('dragover', e => { if (DW) e.preventDefault(); });
dwEl.addEventListener('drop', e => { const f = e.dataTransfer?.files?.[0]; if (!DW || !f) return; e.preventDefault(); e.stopPropagation(); obPhoto(f); });

/* ---------- copiar y pegar entre hojas y dibujos ---------- */
const OBC = { L: null, k: '' };
function obCopy(cut) {
  const D = DW, L = D.L.filter(s => D.sel.has(s));
  if (!L.length) return;
  OBC.L = L; OBC.k = L.filter(isTxt).map(s => s.s).join('\n') || 'Kerno';
  navigator.clipboard?.writeText(OBC.k).catch(() => 0);
  if (cut) { const K = D.L.filter(s => !D.sel.has(s)); D.sel.clear(); dwPush(K); }
}
function obPaste() {
  if (!OBC.L) return;
  const D = DW, b = dwAll(OBC.L), [x, y] = obMid(b[2] - b[0], b[3] - b[1]), dx = x - b[0], dy = y - b[1];
  const N = OBC.L.map(s => ({ ...s, ...(s.id && { id: uid() }), p: s.p.map((v, i) => (i % 3 === 2 ? v : Math.round((v + (i % 3 ? dy : dx)) * 10) / 10)) }));
  D.sel = new Set(N);
  dwSet().t = 's';
  dwPush([...D.L, ...N]);
}

/* ---------- escribir ----------
   nbTx(x, y) escribe donde se toca · nbTx(0, 0, s) cambia uno que ya está · con n, una nota adhesiva nueva */
function nbTx(x, y, s, n) {
  const D = DW, set = dwSet(), E = dwEdge(), t = document.createElement('textarea');
  nbTxEnd();
  obK = 0;
  let q = s || n;
  if (!q) {
    const w = nbW('x', set.wx ?? 1), X = E ? Math.min(x, E[0] - Math.min(60, E[0] / 4)) : x;
    q = { t: 'x', c: set.cp, w, p: [X, Math.max(E ? 4 : -1e9, y - w * 0.8), 1], s: '', W: E ? Math.max(60, E[0] - X - 16) : 640 / Math.min(1, D.z), ...(set.xf && { f: 'h' }), ...(set.xb && { b: 1 }) };
  }
  if (q.t === 'x' && !q.fw) q = { ...q, W: Math.max(q.w * 3, s ? dwForm(s).wide || 0 : 0, (E ? E[0] : D.x + dwEl.clientWidth / D.z) - q.p[0] - 16) }; // que no se salga de la hoja ni de la vista
  D.tx = { s, o: { ...q }, t };
  D.sel.clear();
  if (s) D.L = D.L.filter(o => o !== s);
  t.className = 'nb-x' + (q.t === 'n' ? ' st' : '');
  t.value = q.s || '';
  t.setAttribute('aria-label', q.t === 'n' ? LX('Nota adhesiva', 'Sticky note') : LX('Texto', 'Text'));
  t.addEventListener('input', () => { D.tx.o.s = t.value; nbTxPut(); });
  t.addEventListener('blur', () => setTimeout(() => { if (DW?.tx?.t === t && document.activeElement !== t && !document.hidden) nbTxEnd(); }, 160));
  dwEl.append(t);
  obFonts([D.tx.o])?.then(() => DW === D && D.tx && (nbTxPut(), dwDraw()));
  nbTxPut();
  dwBar();
  dwDraw();
  t.focus({ preventScroll: true });
  t.setSelectionRange(t.value.length, t.value.length);
  // con el teclado abierto, lo que se escribe queda en la mitad de arriba
  if (onPhone()) { const sy = (D.tx.o.p[1] - D.y) * D.z, max = dwEl.clientHeight * 0.3; if (sy > max) { D.y += (sy - max) / D.z; dwDraw(); } }
}
/* el campo, del mismo tamaño que lo que quedará: el teléfono agranda las letras de la página y las del dibujo, no */
let obK = 0;
function obScale() {
  const i = document.createElement('span');
  i.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:400 50px "Inter Variable",system-ui,sans-serif';
  i.textContent = 'Kerno Kerno Kerno';
  dwEl.append(i);
  NBM.font = nbFont(50);
  obK = i.offsetWidth / NBM.measureText(i.textContent).width || 1;
  i.remove();
  if (Math.abs(obK - 1) < 0.02) obK = 1;
}
function nbTxPut() {
  const D = DW, q = D?.tx;
  if (!q) return;
  if (!obK) obScale();
  const o = { ...q.o, s: q.t.value || (q.o.t === 'x' ? ' ' : '') }, b = obBox(o), e = q.t.style, z = D.z, pad = o.t === 'n' ? OBP * z : 0;
  e.font = nbFont((o.w * z) / obK, o); e.lineHeight = NBL;
  e.textAlign = { c: 'center', r: 'right' }[o.al] || 'left';
  // el recuadro va pegado a lo escrito, con sitio para la letra que viene
  const w = o.t === 'n' || o.fw ? b[2] - b[0] : Math.min(o.W, Math.max(o.w * 1.2, dwForm(o).wide + o.w * 0.7));
  e.width = w * z + (o.t === 'x' ? 3 : 0) + 'px'; e.height = (b[3] - b[1]) * z + 'px'; e.padding = pad + 'px';
  e.left = (b[0] - D.x) * z + 'px'; e.top = (b[1] - D.y) * z + 'px';
  e.color = o.t === 'n' ? '#26262a' : dwCol(o.c, dwDarkNow());
  const bg = o.t === 'x' && o.bg && OBG[o.bg][dwDarkNow() ? 1 : 0];
  e.background = o.t === 'n' ? OBN[o.c] || OBN[''] : bg || 'none';
  e.boxShadow = bg ? `0 0 0 ${Math.round(o.w * 0.2 * z)}px ${bg}` : '';
  e.outlineOffset = bg ? Math.round(o.w * 0.2 * z) + 3 + 'px' : '';
}
function nbTxEnd() {
  const D = DW, q = D?.tx;
  if (!q) return;
  D.tx = null;
  const v = q.t.value.replace(/\s+$/, ''), base = D.nb ? D.nb.P[D.i].L : D.H[D.h], o = { ...q.o, s: v };
  q.t.remove();
  D.L = base; // como estaba, para que se pueda deshacer
  dwSet().t = 's';
  if (q.s && JSON.stringify({ ...o, W: 0 }) === JSON.stringify({ ...q.s, W: 0 })) { D.sel = new Set([q.s]); dwBar(); return dwDraw(); }
  const i = q.s ? base.indexOf(q.s) : -1, L = base.filter(s => s !== q.s), r = obRound(o);
  if (v || o.t === 'n') { L.splice(i < 0 ? L.length : i, 0, r); D.sel = new Set([r]); dwPush(L); } else if (q.s) dwPush(L); else { dwBar(); dwDraw(); }
}
const obEdit = s => nbTx(0, 0, s);

/* ---------- lo que se puede hacer con lo elegido ---------- */
const OBU = {
  b: '<path d="M7.500 5h5a3.500 3.500 0 0 1 0 7h-5zM7.500 12h6a3.500 3.500 0 0 1 0 7h-6z"/>',
  l: '<path d="M4.500 6.500h15M4.500 12h9M4.500 17.500h12"/>', c: '<path d="M4.500 6.500h15M7.500 12h9M6 17.500h12"/>', r: '<path d="M4.500 6.500h15M10.500 12h9M7.500 17.500h12"/>',
  f: '<path d="M4 16c3-9 5-11.500 6.500-11s0 5-1.500 8 .500 4 2 2 2-4 3-4-.500 4 .500 4 2.500-3 5.500-3"/>',
  bg: '<rect x="4.500" y="7" width="15" height="10" rx="2.500" fill="currentColor" fill-opacity=".22"/><path d="M9 14.500 12 9.500l3 5M10 13h4"/>',
  fl: '<circle cx="12" cy="12" r="7.500"/><path d="M12 4.500a7.500 7.500 0 0 1 0 15z" fill="currentColor"/>',
  tip: '<path d="M5 19 19 5M10.500 5H19v8.500"/>',
  edit: PI.pen,
};
function obBar() {
  const D = DW, h = dwEl.querySelector('.ob-q'), L = D.tx ? [D.tx.o] : [...D.sel], T = L.length && L.every(isTxt), F = L.length && L.every(s => s.t === 'o'), all = k => L.every(s => s[k]);
  const key = !L.length ? '' : (T ? 'T' + L.map(s => [s.t, s.b, s.al, s.f, s.bg]) : F ? 'F' + L.map(s => [s.k, s.fl]) : '-') + (D.bgo ? 'g' : '') + LANG;
  if (!h || h._k === key) return;
  h._k = key;
  const B = (k, l, ic, on) => `<button data-ob="${k}" class="${on ? 'on' : ''}" aria-pressed="${!!on}" aria-label="${l}" title="${l}">${sv(ic, 20)}</button>`, al = L[0]?.al || 'l';
  dwEl.querySelector('.dw-q').classList.toggle('bgo', !!D.bgo && !!T);
  h.innerHTML = T && D.bgo ? `<button data-ob="bg:" class="bgs" aria-label="${LX('Sin fondo', 'No background')}"><i class="no"></i></button>${Object.keys(OBG).map(c => `<button data-ob="bg:${c}" class="bgs" aria-label="${LX(...DWC.find(x => x[0] === c).slice(1, 3))}" aria-pressed="${all('bg') && L[0].bg === c}"><i style="background:light-dark(${OBG[c][0]},${OBG[c][1]})"></i></button>`).join('')}`
    : T ? B('b', LX('Negrita', 'Bold'), OBU.b, all('b')) + B('al', LX('Alineación', 'Alignment'), OBU[al]) + B('f', LX('Letra manuscrita', 'Handwritten letters'), OBU.f, all('f')) + (L.every(s => s.t === 'x') ? B('bg', LX('Fondo', 'Background'), OBU.bg, all('bg')) : '')
      : F ? (L.some(s => !isSeg(s)) ? B('fl', LX('Relleno', 'Fill'), OBU.fl, all('fl')) : '') + (L.some(isSeg) ? B('tip', LX('Punta de flecha', 'Arrowhead'), OBU.tip, L.every(s => s.k !== 'l')) : '') : '';
}
function obDo(k) {
  const D = DW, L = D.tx ? [D.tx.o] : [...D.sel], all = q => L.every(s => s[q]), set = dwSet();
  if (!L.length) return;
  let f = null;
  if (k === 'bg') { D.bgo = 1; return dwFrame(); }
  if (k.startsWith('bg:')) { D.bgo = 0; f = s => ({ ...s, bg: k.slice(3) || undefined }); }
  else if (k === 'b') { const v = all('b') ? undefined : 1; set.xb = v || 0; f = s => ({ ...s, b: v }); }
  else if (k === 'f') { const v = all('f') ? undefined : 'h'; set.xf = v ? 1 : 0; f = s => ({ ...s, f: v }); }
  else if (k === 'al') { const v = { l: 'c', c: 'r', r: undefined }[L[0].al || 'l']; f = s => ({ ...s, al: v }); }
  else if (k === 'fl') { const v = all('fl') ? undefined : 1; set.of = v || 0; f = s => (isSeg(s) ? s : { ...s, fl: v }); }
  else if (k === 'tip') { const v = L.every(s => s.k !== 'l') ? 'l' : 'a'; f = s => (isSeg(s) ? { ...s, k: v } : s); }
  if (!f) return;
  const go = () => { if (DW !== D) return; if (D.tx) { D.tx.o = f(D.tx.o); nbTxPut(); dwFrame(); D.tx.t.focus({ preventScroll: true }); } else { dwSwap(f); obBar(); } };
  const w = k === 'f' && obFonts([{ f: 'h' }]);
  w ? w.then(go) : go();
}

/* ---------- las herramientas ---------- */
const OBK = { r: ['Rectángulo', 'Rectangle', '<rect x="4" y="6" width="16" height="12" rx="2"/>'], e: ['Círculo', 'Circle', '<circle cx="12" cy="12" r="7.500"/>'], l: ['Línea', 'Line', '<path d="M5 19 19 5"/>'], a: ['Flecha', 'Arrow', '<path d="M5 19 19 5M11 5h8v8"/>'] };
const OBA = [['img', 'Foto o imagen', 'Photo or picture', PI.img], ['note', 'Nota adhesiva', 'Sticky note', '<path d="M5 5h14v9l-5 5H5zM19 14h-5v5"/>'], ['tape', 'Cinta para tapar', 'Tape to cover', '<path d="M4 9.500h16v5H4zM8 9.500l-2.500 5M13 9.500l-2.500 5M18 9.500l-2.500 5"/>']];
const obBlk = '<path class="b" d="M10 16.500A4.500 4.500 0 0 1 14.500 12h11a4.500 4.500 0 0 1 4.500 4.500V67H10z"/>';
DWT.x = [() => LX('Texto', 'Text'), obBlk + '<path class="k" d="M14.500 21v-2.500h11V21M20 18.500v11M17.500 29.500h5"/>'];
DWT.o = [() => LX('Formas', 'Shapes'), obBlk + '<path class="k" d="M14.500 18.500h7.500v7.500h-7.500z"/><circle class="k" cx="23" cy="27" r="4"/>'];
DWT['+'] = [() => LX('Añadir', 'Add'), obBlk + '<path class="k" d="M20 18v11M14.500 23.500h11"/>'];
const TPT = obBlk + '<path class="tpt" d="M13.500 20h13v7h-13z"/>';
/* lo que sale encima de la barra: grosores, formas o lo que se puede añadir */
function dwPanel(k) {
  const p = dwEl.querySelector('.dw-w'), s = dwSet();
  p.classList.toggle('dwa', k === '+');
  if (k === 'o') p.innerHTML = Object.entries(OBK).map(([q, [es, en, d]]) => `<button data-ok="${q}" role="radio" aria-checked="${s.ok === q}" class="${s.ok === q ? 'on' : ''}" aria-label="${LX(es, en)}" title="${LX(es, en)}">${sv(d, 22)}</button>`).join('');
  else if (k === '+') p.innerHTML = [...OBA, ...(OBC.L ? [['paste', 'Pegar lo copiado', 'Paste what you copied', DWI.copy]] : [])].map(([q, es, en, d]) => `<button data-oa="${q}">${sv(d, 21)}<span>${LX(es, en)}</span></button>`).join('');
  p.setAttribute('aria-label', DWT[k][0]());
  DW.pw = k;
  dwW(true);
  // encima de su herramienta
  const B = dwEl.querySelector('.dw-b').getBoundingClientRect(), t = dwEl.querySelector(`[data-t="${k}"]`).getBoundingClientRect();
  p.style.cssText = `right:auto;left:${Math.round(Math.max(8, Math.min(B.width - p.offsetWidth - 8, t.left + t.width / 2 - B.left - p.offsetWidth / 2)))}px`;
}
/* a la vista: levantar o tapar todo a la vez, cuando hay cintas */
const dwTapes = () => (DW?.nb ? DW.nb.P.flatMap(p => (p === DW.nb.P[DW.i] ? DW.L : p.L)) : DW?.L || []).filter(s => s.t === 'c');
function dwPeel() {
  const b = dwEl.querySelector('.tp-b'), T = dwTapes();
  if (!b) return;
  b.hidden = !T.length || !!DW.tx;
  const up = T.length && T.every(s => TPO.has(s.id)), l = up ? LX('Tapar todo', 'Cover all') : LX('Destapar todo', 'Uncover all');
  if (b._l !== l) { b._l = l; b.innerHTML = `${sv(up ? OBA[2][3] : '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', 18)}<span>${l}</span>`; }
}
function dwPeelAll() { const T = dwTapes(), up = T.every(s => TPO.has(s.id)); for (const s of T) up ? TPO.delete(s.id) : TPO.add(s.id); DW.nb?.P.forEach(p => { p.c = null; }); dwDraw(); dwPeel(); }

/* ---------- la pizarra ----------
   Un dibujo sin límites dentro de una nota: S.assets[id].ink = { …, bd: 1, vw, vh: el trozo que se ve en la nota, at: [x, y, z]
   por dónde se iba }. En la nota es una tarjeta; al tocarla ocupa toda la pantalla. */
const wbCard = (a, x) => `${a.ink.s.length ? inkSVG(a, x.alt || LX('Pizarra', 'Whiteboard')) : `<span class="wb-0">${LX('Toca para empezar a dibujar', 'Tap to start drawing')}</span>`}<span class="wb-t">${sv(CMDI.canvas, 16)}<b>${x.alt ? esc(x.alt) : LX('Pizarra', 'Whiteboard')}</b></span><button class="wb-m" data-bdm aria-label="${LX('Opciones de la pizarra', 'Whiteboard options')}">${sv(DOTS, 18)}</button>`;
async function wbNew(b) {
  const n = S.notes[cur], id = uid();
  S.assets[id] = await inkAsset([], null, 1);
  assetsDirty = true;
  const i = n.blocks.indexOf(b), text = `![](img:${id})`;
  let q = b;
  if (i > 0 && !b.text.trim()) b.text = text; else { q = { id: uid(), text, indent: 0 }; n.blocks.splice(i + 1, 0, q); }
  if (n.blocks.at(-1) === q) n.blocks.push({ id: uid(), text: '', indent: 0 });
  if (editing) commitEdit();
  touch();
  renderNote();
  drawOpen({ id: q.id, k: 0 });
}
