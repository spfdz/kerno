/* ---------- dibujar a mano ----------
   Un dibujo es una imagen más de la nota, así que se mueve, va al lado de un texto, sale en el PDF, se comparte y se
   sincroniza igual. Su archivo lleva la imagen (en papel blanco) y además los trazos:
     S.assets[id] = { d, w, h, ink: { v: 1, x, y, s: [trazos], bg, W } }
   Con los trazos se vuelve a editar y se ve nítido y con los colores del tema. bg es la foto que hay debajo, si se dibuja
   encima de una, y W lo que medía al dibujar. Un trazo: { t: 'p' lápiz | 'm' marcador, c: color, w: grosor, p: [x, y, presión…] } */
const DWC = [['', 'Tinta', 'Ink', '1d1d1f', 'f4f4f6'], ['red', 'Rojo', 'Red', 'e0343a', 'ff6e6e'], ['orange', 'Naranja', 'Orange', 'ee7a10', 'ffa14a'], ['yellow', 'Amarillo', 'Yellow', 'e9b200', 'ffd54d'], ['green', 'Verde', 'Green', '1f9b57', '4fd08c'], ['blue', 'Azul', 'Blue', '0a6cf0', '62aeff'], ['purple', 'Morado', 'Purple', '8450dc', 'b592ff'], ['pink', 'Rosa', 'Pink', 'dc4297', 'ff88c4']];
const DWM = 0.42; // lo que tapa el marcador
const DWS = { p: [1.6, 2.6, 4, 6.5, 10], o: [1.6, 2.6, 4, 6.5, 10], m: [10, 16, 24, 34, 48], e: [10, 18, 28, 42, 64], x: [16, 20, 25, 32, 42] };
// en marcador, el amarillo de siempre: el del lápiz es más oscuro para que se lea sobre blanco
const dwCol = (c, dark, t) => t === 'm' && c === 'yellow' && !dark ? '#ffd000' : '#' + (DWC.find(x => x[0] === c) || DWC[0])[dark ? 4 : 3];
const BDR = 1.6; // la tarjeta de una pizarra
const isInk = a => !!a?.ink && !a.ink.bg;

/* ---------- la forma de un trazo ----------
   De los puntos con su presión sale el contorno: más ancho donde se aprieta y redondo en las puntas. En una esquina cerrada
   se parte en dos, para que no se pliegue sobre sí mismo. */
function dwSegs(s) {
  const P = s.p, n = P.length / 3, R = i => (s.t === 'm' ? s.w / 2 : (s.w / 2) * (0.42 + 0.92 * P[i * 3 + 2])), out = [];
  let cur = [];
  for (let i = 0; i < n; i++) {
    const a = [P[i * 3], P[i * 3 + 1], R(i)];
    cur.push(a);
    if (i > 0 && i < n - 1) {
      const ux = a[0] - P[i * 3 - 3], uy = a[1] - P[i * 3 - 2], vx = P[i * 3 + 3] - a[0], vy = P[i * 3 + 4] - a[1], l = Math.hypot(ux, uy) * Math.hypot(vx, vy);
      if (l && (ux * vx + uy * vy) / l < 0.35) { out.push(cur); cur = [a]; }
    }
  }
  out.push(cur);
  return out;
}
function dwPath(s) {
  const f = v => Math.round(v * 10) / 10;
  let d = '';
  for (const A of dwSegs(s)) {
    const n = A.length - 1;
    if (!n || (n === 1 && Math.hypot(A[1][0] - A[0][0], A[1][1] - A[0][1]) < 0.05)) { const [x, y, r] = A[0]; d += `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0z`; continue; }
    const L = [], Q = [];
    A.forEach(([x, y, r], i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r; L.push([x + nx, y + ny]); Q.push([x - nx, y - ny]); });
    const side = X => { let o = ''; for (let i = 1; i < n; i++) o += `Q${f(X[i][0])} ${f(X[i][1])} ${f((X[i][0] + X[i + 1][0]) / 2)} ${f((X[i][1] + X[i + 1][1]) / 2)}`; return o + `L${f(X[n][0])} ${f(X[n][1])}`; };
    const B = Q.slice().reverse(), r0 = f(A[0][2]), r1 = f(A[n][2]);
    d += `M${f(L[0][0])} ${f(L[0][1])}${side(L)}A${r1} ${r1} 0 0 0 ${f(B[0][0])} ${f(B[0][1])}${side(B)}A${r0} ${r0} 0 0 0 ${f(L[0][0])} ${f(L[0][1])}z`;
  }
  return d;
}
const DWP = new WeakMap(); // cada trazo no cambia nunca: su forma se calcula una vez
const dwForm = s => { let x = DWP.get(s); if (!x) DWP.set(s, x = { d: isOb(s) ? '' : dwPath(s) }); return x; };
const dw2D = s => { const x = dwForm(s); return x.p ||= new Path2D(x.d); };
function dwBox(s) {
  const x = dwForm(s);
  if (x.b) return x.b;
  if (isOb(s)) return (x.b = obBox(s));
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i < s.p.length; i += 3) { a = Math.min(a, s.p[i]); c = Math.max(c, s.p[i]); b = Math.min(b, s.p[i + 1]); d = Math.max(d, s.p[i + 1]); }
  const r = s.w * 0.7;
  return (x.b = [a - r, b - r, c + r, d + r]);
}
const dwAll = L => L.reduce((o, s) => { const b = dwBox(s); return [Math.min(o[0], b[0]), Math.min(o[1], b[1]), Math.max(o[2], b[2]), Math.max(o[3], b[3])]; }, [1e9, 1e9, -1e9, -1e9]);
// las imágenes, debajo de todo; el marcador, por debajo del lápiz; y las cintas, tapándolo todo
const dwRank = s => ({ i: 0, m: 1, c: 3 })[s.t] ?? 2, dwSort = L => (L.some(s => dwRank(s) !== 2) ? [0, 1, 2, 3].flatMap(k => L.filter(s => dwRank(s) === k)) : L.slice());
// al escuchar una clase, lo que aún no se había escrito se ve muy tenue
function dwInk(g, L, dark, o) { for (const s of dwSort(L)) { const w = o?.lis && s.r === o.lis.id && s.k > o.lis.t + 0.05 ? 0.13 : 1; if (isOb(s)) { if (w === 1) { g.globalAlpha = 1; obInk(g, s, dark, o); } continue; } g.globalAlpha = (s.t === 'm' ? DWM : 1) * w; g.fillStyle = dwCol(s.c, dark, s.t); g.fill(dw2D(s)); } g.globalAlpha = 1; }

/* ---------- en la nota ---------- */
const DWV = new WeakMap();
function inkSVG(a, alt, cls = '') {
  let h = DWV.get(a);
  if (!h) {
    const { x, y, s } = a.ink, G = [];
    // los seguidos del mismo color van juntos: menos piezas que pintar. El marcador no, que al cruzarse se oscurece
    if (!obHand && s.some(q => q.f)) obFonts(s)?.then(() => { DWV.delete(a); if (S?.notes[cur] && !editing && !DW) renderNote(); });
    for (const t of dwSort(s)) { if (isOb(t)) { G.push({ h: obSVG(t) }); continue; } const k = t.t + t.c, q = G.at(-1), d = dwForm(t).d; if (q && q.k === k && t.t === 'p') q.d += d; else G.push({ k, t: t.t, c: t.c, d }); }
    h = `viewBox="${x} ${y} ${a.ink.vw || a.w} ${a.ink.vh || a.h}" width="${a.w}" height="${a.h}">${G.map(q => q.h || `<path d="${q.d}" style="fill:light-dark(${dwCol(q.c, 0, q.t)},${dwCol(q.c, 1, q.t)})"${q.t === 'm' ? ` opacity="${DWM}"` : ''}/>`).join('')}</svg>`;
    DWV.set(a, h);
  }
  return `<svg class="ik${cls}" role="img" aria-label="${esc(alt || LX('Dibujo', 'Drawing'))}" ` + h;
}
/* la imagen que se guarda: sobre papel blanco o sobre su foto */
async function inkAsset(L, ph, bd) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  let ink, w, h, z;
  await obReady(L);
  if (ph) {
    ({ w, h } = ph); z = w / ph.W;
    cv.width = w; cv.height = h;
    g.drawImage(ph.im, 0, 0, w, h);
    g.scale(z, z);
    ink = { v: 1, x: 0, y: 0, s: L, bg: ph.id, W: ph.W };
  } else {
    const b = L.length ? dwAll(L) : [0, 0, 720, 450], pad = 6;
    let x = Math.floor(b[0] - pad), y = Math.floor(b[1] - pad);
    w = Math.ceil(b[2] + pad) - x; h = Math.ceil(b[3] + pad) - y;
    // una pizarra se ve entera en una tarjeta que siempre mide lo mismo
    if (bd) { const W = Math.max(480, w * 1.08, h * 1.24 * BDR), H = W / BDR; x = Math.round(x - (W - w) / 2); y = Math.round(y - (H - h) * 0.3); w = Math.round(W); h = Math.round(H); }
    z = bd ? 1600 / w : Math.min(2, 3000 / Math.max(w, h));
    cv.width = Math.round(w * z); cv.height = Math.round(h * z);
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(z, 0, 0, z, -x * z, -y * z);
    ink = { v: 1, x, y, s: L, ...(bd && { bd: 1, vw: w, vh: h, ...(bd !== 1 && { at: bd }) }) };
    if (bd) { w = 800; h = 800 / BDR; }
  }
  dwInk(g, L, false, { open: 1 });
  return { d: cv.toDataURL('image/jpeg', ph ? 0.9 : 0.86), w, h, pw: cv.width, ph: cv.height, ink };
}

/* ---------- la pantalla de dibujar ---------- */
const DWI = {
  undo: '<path d="M8.500 5 4 9.500 8.500 14"/><path d="M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3.500"/>',
  redo: '<path d="M15.500 5 20 9.500 15.500 14"/><path d="M19.500 9.500H10a5.500 5.500 0 0 0 0 11h3.500"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="5.500" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="18.500" cy="12" r="1.700"/></g>',
  pen: CMDI.draw,
  dup: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>',
  dots: '<g fill="currentColor" stroke="none"><circle cx="6" cy="6" r="1.500"/><circle cx="12" cy="6" r="1.500"/><circle cx="18" cy="6" r="1.500"/><circle cx="6" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="18" cy="12" r="1.500"/><circle cx="6" cy="18" r="1.500"/><circle cx="12" cy="18" r="1.500"/><circle cx="18" cy="18" r="1.500"/></g>',
  copy: '<rect x="6" y="5" width="12" height="15.500" rx="2.500"/><path d="M9.500 5V4.300A1.300 1.300 0 0 1 10.800 3h2.400a1.300 1.300 0 0 1 1.300 1.300V5M9.500 11h5M9.500 15h3"/>',
  hand: '<path d="M8.500 12.500V5.700a1.700 1.700 0 0 1 3.400 0V11m0-.500V4.700a1.700 1.700 0 0 1 3.400 0V11m0-3.300a1.600 1.600 0 0 1 3.200 0V14c0 4-2.500 6.700-6.200 6.700-2.900 0-4.500-1.200-6-3.700l-2.200-3.700a1.500 1.500 0 0 1 2.500-1.600l1.900 2.300"/>',
};
/* las herramientas, de pie sobre la barra: la punta es del color elegido y la que se usa asoma más */
const DWT = {
  p: [() => LX('Lápiz', 'Pen'), '<path class="n" d="M20 5 26.500 23h-13z"/><path class="c" d="M20 5l2.900 8h-5.800z"/><path class="b" d="M12.500 23h15v44h-15z"/><path class="c" d="M12.500 29h15v4h-15z"/>'],
  m: [() => LX('Marcador', 'Highlighter'), '<path class="c" d="M14.500 17V10.500L25.500 6v11z"/><path class="n" d="M12.500 17h15l2.500 9H10z"/><path class="b" d="M10 26h20v41H10z"/><path class="c" d="M10 32h20v5H10z"/>'],
  e: [() => LX('Goma', 'Eraser'), '<path class="g" d="M11 23v-9.500A5.500 5.500 0 0 1 16.500 8h7a5.500 5.500 0 0 1 5.500 5.500V23z"/><path class="n" d="M10 23h20v8H10z"/><path class="b" d="M10 31h20v36H10z"/>'],
  s: [() => LX('Seleccionar', 'Select'), '<path class="l" d="M20 24c-6 0-9.500-3-9.500-7S14.500 9.500 20 9.500s9.500 3.500 9.500 7.500-3.500 7-9.500 7z"/><path class="n" d="M17.500 24h5v6h-5z"/><path class="b" d="M13 30h14v37H13z"/>'],
};
const dwSet = () => { const s = (S.settings.dw ||= {}); return Object.assign(s, { t: 'p', cp: '', cm: 'yellow', ct: 'yellow', wp: 1, wm: 1, we: 1, wx: 1, wo: 1, ok: 'r', dots: 1, ...s }); };
let DW = null;
const dwEl = document.createElement('div');
dwEl.id = 'dw';
dwEl.hidden = true;
dwEl.setAttribute('role', 'dialog');
dwEl.setAttribute('aria-modal', 'true');
document.body.append(dwEl);
const dwBase = () => dwEl.querySelector('.dw-c'), dwTop = () => dwEl.querySelector('.dw-l');
/* lo que tienen en común un dibujo suelto y un cuaderno: el papel, los colores y las herramientas */
const dwHTML = (B, head, nb) => `<canvas class="dw-c"></canvas><canvas class="dw-l" tabindex="-1"></canvas><div class="dw-f" hidden>${['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se', 'a', 'b'].map(h => `<i data-h="${h}"></i>`).join('')}</div><button class="tp-b" data-dw="peel" hidden></button>${nb ? '<div class="ar-q" role="toolbar" hidden></div><div class="lc" role="group" hidden></div>' : ''}<div class="dw-q" role="toolbar" hidden><span class="ob-q"></span>${B('dup', LX('Duplicar', 'Duplicate'), DWI.dup)}${B('copy', LX('Copiar', 'Copy'), DWI.copy)}${nb && ocHas() ? `<button data-dw="totext" class="tx" title="${LX('Convertir la letra en texto', 'Turn the writing into text')}">${sv(NBI.text, 20)}<span>${LX('A texto', 'To text')}</span></button>` : ''}${nb && uses('rev') ? `<button data-dw="tocard" class="tx tcd" title="${LX('Hacer una tarjeta con esto', 'Make a card with this')}">${sv(PI.review, 20)}<span>${LX('Tarjeta', 'Card')}</span></button>` : ''}${nb ? `<button data-dw="clip" class="clp" aria-label="${LX('Llevar a la nota', 'Take to the note')}" title="${LX('Llevar a la nota', 'Take to the note')}">${sv(PI.notes, 20)}</button>` : ''}${B('del', LX('Borrar', 'Delete'), PI.bin, 'dng')}</div>${nb ? `<button class="nb-a" data-dw="add">${sv(PI.plus, 18)}<span>${LX('Añadir una hoja', 'Add a page')}</span></button>` : ''}
  ${head}
  <div class="dw-b"><div class="dw-w" role="radiogroup" aria-label="${LX('Grosor', 'Thickness')}" hidden></div><div class="dw-cs" role="radiogroup" aria-label="${LX('Color', 'Colour')}">${DWC.map(c => `<button data-c="${c[0]}" role="radio" aria-label="${LX(c[1], c[2])}" title="${LX(c[1], c[2])}"><i style="background:light-dark(#${c[3]},#${c[4]})"></i></button>`).join('')}<button data-dw="w" aria-label="${LX('Grosor', 'Thickness')}" title="${LX('Grosor', 'Thickness')}" aria-expanded="false"><i></i></button></div>
  <div class="dw-ts" role="radiogroup" aria-label="${LX('Herramienta', 'Tool')}">${Object.entries(DWT).map(([k, [l, d]]) => `<button data-t="${k}"${k === '+' ? ' aria-haspopup="true"' : ' role="radio"'} aria-label="${l()}" title="${l()}"><svg viewBox="0 0 40 60" aria-hidden="true">${d}</svg></button>`).join('')}</div></div>`;
/* o: { id, k } cambia un dibujo o dibuja encima de una foto · { after } empieza uno nuevo debajo de esa línea · { L } sigue uno descartado */
async function drawOpen(o = {}) {
  if (DW || lkStop() || !S.notes[cur]) return;
  if (editing) commitEdit();
  closePop(false);
  const set = dwSet(), x = o.id && imParse(imBlk(o.id)?.text || '')[o.k || 0], a = x && S.assets[x.id];
  if (o.id && !a) return toast('Imagen no disponible');
  let ph = null, L = o.L || (a?.ink?.s ?? []);
  if (a && !isInk(a)) {
    const bg = a.ink && S.assets[a.ink.bg] ? a.ink.bg : x.id, A = S.assets[bg], im = new Image();
    if (bg === x.id) L = o.L || [];
    im.src = A.d;
    try { await im.decode(); } catch (e) { return toast('No se pudo leer la imagen'); }
    ph = { id: bg, im, w: im.naturalWidth, h: im.naturalHeight, W: bg !== x.id ? a.ink.W : 0 };
  }
  DW = { ...o, nid: cur, aid: x?.id, ph, L: L.slice(), H: [L.slice()], h: 0, z: 1, x: 0, y: 0, sel: new Set(), from: o.id || o.after, bd: a?.ink?.bd ? a.ink.at || 1 : 0 };
  DW.src = a && isInk(a) && blockEl(o.id)?.querySelector(`.im[data-k="${o.k || 0}"] svg.ik`)?.getBoundingClientRect();
  const B = (k, l, d, c = '') => `<button data-dw="${k}" class="${c}" aria-label="${l}" title="${l}">${sv(d, 22)}</button>`;
  set.t = L.length && L.every(isOb) ? 's' : /[pm]/.test(set.t) ? set.t : 'p'; // se empieza con algo que pinta, o con lo que ya hay a mano
  dwEl.setAttribute('aria-label', DW.bd ? LX('Pizarra', 'Whiteboard') : LX('Dibujar', 'Draw'));
  dwEl.innerHTML = dwHTML(B, `<div class="dw-h">${B('no', LX('Salir sin guardar', 'Leave without saving'), '<path d="M6 6l12 12M18 6 6 18"/>')}<span>${B('undo', LX('Deshacer', 'Undo'), DWI.undo)}${B('redo', LX('Rehacer', 'Redo'), DWI.redo)}${ph ? '' : `<button data-dw="fit" class="zm" title="${LX('Verlo entero', 'See it whole')}">100 %</button>`}${B('more', LX('Más', 'More'), DWI.more)}</span><button data-dw="ok" class="btn pri">${tr('Listo')}</button></div>`);
  dwEl.hidden = false;
  dwEl.classList.remove('out');
  document.body.classList.add('dw-on');
  $('#toast').classList.remove('on');
  phSync();
  dwSize();
  dwFit();
  dwBar();
  dwDraw();
  obFonts(DW.L)?.then(dwDraw);
  dwTop().focus({ preventScroll: true });
}
/* lo que hay entre la cabecera y la barra */
const dwRoom = () => { return { x: 14, y: 62, w: dwEl.clientWidth - 28, h: dwEl.querySelector('.dw-b').offsetTop - 62 - 14 }; };
/* que se vea entero, sin agrandarlo; lo largo empieza por arriba */
function dwFit(all) {
  const D = DW, r = dwRoom(), p = D.ph;
  if (p) {
    p.W ||= Math.round(Math.min(r.w, (r.h * p.w) / p.h));
    p.H = (p.W * p.h) / p.w;
    D.z = Math.min(r.w / p.W, r.h / p.H); D.x = -(r.x + (r.w - p.W * D.z) / 2) / D.z; D.y = -(r.y + (r.h - p.H * D.z) / 2) / D.z;
  } else if (Array.isArray(D.bd) && !all) { // una pizarra se abre por donde se dejó
    const [cx, cy, z] = D.bd;
    D.z = z; D.x = cx - (r.x + r.w / 2) / z; D.y = cy - (r.y + r.h / 2) / z;
  } else if (D.L.length) {
    const b = dwAll(D.L), w = b[2] - b[0], h = b[3] - b[1];
    D.z = Math.max(0.05, Math.min(1, r.w / w, all || D.bd ? r.h / h : Math.max(0.6, r.h / h)));
    D.x = b[0] - (r.x + (r.w - w * D.z) / 2) / D.z; D.y = b[1] - (r.y + Math.max(0, (r.h - h * D.z) / 2)) / D.z;
  } else D.z = 1, D.x = D.y = 0;
}
const dwCenter = () => { const D = DW, r = dwRoom(); return [Math.round(D.x + (r.x + r.w / 2) / D.z), Math.round(D.y + (r.y + r.h / 2) / D.z), Math.round(D.z * 1000) / 1000]; };
function dwSize() {
  const r = Math.min(3, devicePixelRatio || 1);
  DW.r = r;
  for (const c of [dwBase(), dwTop()]) { c.width = Math.round(dwEl.clientWidth * r); c.height = Math.round(dwEl.clientHeight * r); }
}
/* los botones, como están ahora */
function dwBar() {
  const D = DW, s = dwSet(), t = s.t, dark = dwDarkNow(), X = D.tx ? [D.tx.o] : [...D.sel], same = f => (X.length && X.every(q => f(q) === f(X[0])) ? f(X[0]) : null);
  const mk = t === 'm', col = X.length ? same(q => q.c) : { m: s.cm, c: s.ct }[t] ?? s.cp, no = X.length ? X.every(q => q.t === 'i') : /[es]/.test(t);
  // el grosor vale también para lo elegido: el de sus trazos, el de sus formas o la letra de sus textos
  const wk = X.length ? same(q => ({ x: 'x', n: 'x', o: 'o', p: 'p', m: 'm' })[q.t]) : /[pmexo]/.test(t) ? t : null, wd = wk || 'p';
  let i = s['w' + wd];
  if (X.length && wk) { const w = X[0].w, L = DWS[wk].map((v, k) => Math.abs(nbW(wk, k) - w)); i = Math.min(...L) < w * 0.12 ? L.indexOf(Math.min(...L)) : -1; }
  dwEl.classList.toggle('lite', !dark && effDark());
  dwEl.style.setProperty('--dc', dwCol(s.cp, dark));
  dwEl.style.setProperty('--dw', dwCol(X.length && col != null ? col : s.cp, dark));
  dwEl.style.setProperty('--dm', dwCol(s.cm, dark, 'm'));
  dwEl.style.setProperty('--dt', s.ct === 'yellow' ? '#ffd000' : dwCol(s.ct, dark));
  dwEl.querySelectorAll('[data-t]').forEach(b => { const k = b.dataset.t, on = k === t || (k === '+' && t === 'c'); b.classList.toggle('on', on); if (k !== '+') return b.setAttribute('aria-checked', on); if (b._t !== t) { b._t = t; b.firstElementChild.innerHTML = t === 'c' ? TPT : DWT['+'][1]; } });
  dwEl.querySelectorAll('[data-c]').forEach(b => { const on = !no && b.dataset.c === col; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.disabled = no; });
  const wb = dwEl.querySelector('[data-dw=w]'), size = k => Math.round((wd === 'x' ? [12, 15, 18, 22, 26] : /[po]/.test(wd) ? [5, 8, 12, 17, 23] : [7, 11, 15, 20, 25])[k]), paint = { e: 'ink', o: 'p' }[wd] || wd, lab = wd === 'x' ? LX('Tamaño de la letra', 'Letter size') : LX('Grosor', 'Thickness'), z = size(i < 0 ? 2 : i);
  wb.disabled = !wk;
  wb.className = 'w-' + paint;
  wb.title = lab; wb.setAttribute('aria-label', lab);
  wb.firstElementChild.style.cssText = `width:${z}px;height:${z}px;font-size:${z}px`;
  D.wk = wk;
  if (!D.pw) { const p = dwEl.querySelector('.dw-w'); p.className = 'dw-w'; p.style.cssText = ''; p.setAttribute('aria-label', lab); p.innerHTML = DWS[wd].map((v, k) => `<button data-w="${k}" role="radio" aria-checked="${k === i}" class="w-${paint}${k === i ? ' on' : ''}" aria-label="${lab} ${k + 1}"><i style="width:${size(k)}px;height:${size(k)}px;font-size:${size(k)}px"></i></button>`).join(''); }
  dwEl.querySelector('[data-dw=undo]').disabled = !D.h;
  dwEl.querySelector('[data-dw=redo]').disabled = D.h >= D.H.length - 1;
  const cr = r => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${r * 2 + 6}' height='${r * 2 + 6}'><circle cx='${r + 3}' cy='${r + 3}' r='${r}' fill='${t === 'e' ? 'none' : dwCol(mk ? s.cm : s.cp, dark)}' fill-opacity='${mk ? 0.4 : 1}' stroke='${dark ? '#fff' : '#555'}' stroke-opacity='.7'/></svg>`)}") ${r + 3} ${r + 3},crosshair`;
  dwTop().style.cursor = D.read ? 'grab' : t === 'x' ? 'text' : t === 's' ? 'default' : /[oc]/.test(t) ? 'crosshair' : cr(Math.max(2, Math.min(60, Math.round((nbW(t, s['w' + t]) / 2) * (t === 'e' ? 1 : D.z)))));
  dwPeel();
}
const dwW = (on = false) => { const p = dwEl.querySelector('.dw-w'); if (!p) return; const was = DW.pw; if (!on) DW.pw = ''; p.hidden = !on; dwEl.querySelector('[data-dw=w]').setAttribute('aria-expanded', !!on && !DW.pw); if (!on && was) dwBar(); };

/* ---------- pintar ---------- */
let dwQ = 0;
const dwPaintNow = () => { cancelAnimationFrame(dwQ); dwPaint(); };
const dwDraw = () => { cancelAnimationFrame(dwQ); dwQ = requestAnimationFrame(dwPaint); };
function dwPaint() {
  const D = DW;
  if (!D) return;
  if (D.nb) { nbPaint(); return dwLive(); }
  const c = dwBase(), g = c.getContext('2d'), k = D.z * D.r, dark = effDark(), W = c.width / k, H = c.height / k, set = dwSet();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, -D.x * k, -D.y * k);
  { const b = dwEl.querySelector('.zm'), t = Math.round(D.z * 100) + ' %'; if (b && b.textContent !== t) b.textContent = t; }
  if (D.ph) { g.imageSmoothingQuality = 'high'; g.drawImage(D.ph.im, 0, 0, D.ph.W, D.ph.H); }
  else if (set.dots) {
    let e = 24;
    while (e * D.z < 14) e *= 2;
    while (e * D.z > 46) e /= 2;
    g.fillStyle = dark ? 'rgba(255,255,255,.15)' : 'rgba(0,0,0,.14)';
    g.beginPath();
    const r = 1 / D.z;
    for (let y = Math.ceil(D.y / e) * e; y < D.y + H; y += e) for (let x = Math.ceil(D.x / e) * e; x < D.x + W; x += e) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
    g.fill();
  }
  if (D.ph) { g.save(); g.beginPath(); g.rect(0, 0, D.ph.W, D.ph.H); g.clip(); }
  const see = s => { const b = dwBox(s); return b[2] > D.x && b[0] < D.x + W && b[3] > D.y && b[1] < D.y + H; };
  // sobre una foto los colores son los del papel: no cambian con el tema
  dwInk(g, D.L.filter(s => !((D.mv || D.pl) && D.sel.has(s)) && see(s)), dark && !D.ph);
  if (D.ph) g.restore();
  dwLive();
}
/* encima: el trazo que se está haciendo, el lazo o lo que se mueve */
function dwLive() {
  const D = DW, c = dwTop(), g = c.getContext('2d'), k = D.z * D.r, dark = D.nb ? nbDark() : effDark() && !D.ph, edge = D.ph ? [D.ph.W, D.ph.H] : D.nb && nbEdge();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, -D.x * k, -D.y * k);
  if (D.cur) {
    if (edge) { g.save(); g.beginPath(); g.rect(0, 0, ...edge); g.clip(); }
    dwInk(g, [{ ...D.cur.s, p: D.cur.form || dwEnds(D.cur) }], dark);
    if (edge) g.restore();
  }
  if (D.nw || D.pl) { if (edge) { g.save(); g.beginPath(); g.rect(0, 0, ...edge); g.clip(); } dwInk(g, [D.nw || D.pl], dark); if (edge) g.restore(); }
  if (D.hl) { g.fillStyle = 'rgba(0,113,227,.2)'; g.strokeStyle = '#0a84ff'; g.lineWidth = 2 / D.z; for (const [x, y, w, h] of D.hl.H) { g.beginPath(); g.roundRect(x, y + nbTop(D.hl.i) - nbTop(D.i), w, h, 5); g.fill(); g.stroke(); } }
  if (D.mv) { const m = D.mv; g.save(); g.translate(m.dx + m.ox, m.dy + m.oy); g.scale(m.k, m.k); g.translate(-m.ox, -m.oy); dwInk(g, [...D.sel], dark); g.restore(); }
  if (D.las?.length > 1) {
    g.beginPath();
    D.las.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    const A = getComputedStyle(dwEl).getPropertyValue('--acc').trim() || '#0a6cf0';
    g.fillStyle = A; g.globalAlpha = 0.08; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = A; g.lineWidth = 1.6 / D.z; g.setLineDash([6 / D.z, 5 / D.z]); g.lineCap = 'round'; g.stroke(); g.setLineDash([]);
  }
  if (D.rub) { g.beginPath(); g.arc(D.rub[0], D.rub[1], D.rub[2], 0, 7); g.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.08)'; g.fill(); g.strokeStyle = dark ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.45)'; g.lineWidth = 1.2 / D.z; g.stroke(); }
  if (D.area) { g.fillStyle = 'rgba(10,132,255,.2)'; for (const l of D.area.L) g.fillRect(l.x - 1, l.y, l.w + 2, l.h); g.strokeStyle = '#0a84ff'; g.lineWidth = 1.6 / D.z; g.setLineDash([6 / D.z, 5 / D.z]); g.beginPath(); g.roundRect(D.area.a[0], D.area.a[1], D.area.a[2] - D.area.a[0], D.area.a[3] - D.area.a[1], 6 / D.z); g.stroke(); g.setLineDash([]); }
  dwFrame();
  arBar();
}
/* el marco de lo seleccionado */
function dwFrame() {
  const D = DW, f = dwEl.querySelector('.dw-f'), q = dwEl.querySelector('.dw-q'), T = D.tx, X = T ? [{ ...T.o, s: T.t.value || ' ' }] : D.pl ? [D.pl] : [...D.sel], on = X.length && !D.las;
  f.hidden = !on || !!T;
  q.hidden = !on || !!D.mv || !!D.pl;
  if (!on) { D.bgo = 0; return; }
  const b = dwAll(X), m = D.mv || { dx: 0, dy: 0, k: 1, ox: 0, oy: 0 }, U = x => ((x - m.ox) * m.k + m.ox + m.dx - D.x) * D.z, V = y => ((y - m.oy) * m.k + m.oy + m.dy - D.y) * D.z, pd = X.length === 1 && X[0].bg ? X[0].w * 0.34 * D.z * m.k : 4, l = U(b[0]) - pd, t = V(b[1]) - pd / 2 - 2, w = U(b[2]) - l + pd, h = V(b[3]) - t + pd / 2 + 2;
  const kd = obKind(X);
  f.className = 'dw-f ' + kd;
  f.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px`;
  if (kd === 'k2') { const p = X[0].p; f.querySelectorAll('[data-h=a],[data-h=b]').forEach((e, i) => { e.style.cssText = `left:${U(p[i * 3]) - l - 2}px;top:${V(p[i * 3 + 1]) - t - 2}px`; }); }
  if (q.hidden) return;
  obBar();
  q.classList.toggle('wr', !!T);
  { const x = q.querySelector('.tx:not(.tcd)'); if (x) x.hidden = !X.some(s => s.t === 'p'); const y = q.querySelector('.tcd'); if (y) y.hidden = !X.some(s => s.t === 'p' || isTxt(s)); }
  q.classList.toggle('tight', q.querySelector('.ob-q').childElementCount > 2);
  const qw = q.offsetWidth, up = t - 60, low = dwRoom(), top = D.nb ? 62 : 60;
  q.style.left = Math.max(8, Math.min(dwEl.clientWidth - qw - 8, l + w / 2 - qw / 2)) + 'px';
  q.style.top = (up > top ? up : t + h + 14 < low.y + low.h - 50 ? t + h + 14 : Math.max(top, Math.min(up, low.y + low.h - 50))) + 'px';
}

/* ---------- cambiar los trazos ---------- */
function dwPush(L) {
  const D = DW;
  if (D.nb) return nbPush(L);
  D.H.length = D.h + 1;
  D.H.push(D.L = L);
  D.h++;
  if (D.H.length > 200) { D.H.shift(); D.h--; }
  dwBar();
  dwDraw();
}
function dwStep(k) {
  const D = DW;
  if (D.tx) nbTxEnd();
  if (D.nb) return nbStep(k);
  if (D.cur || D.mv || !D.H[D.h + k]) return;
  D.h += k;
  D.L = D.H[D.h].slice();
  D.sel.clear();
  dwBar();
  dwDraw();
}
/* con el dedo o el ratón no hay presión: la da la velocidad, y las puntas se afinan */
function dwEnds(c) {
  const P = c.p.slice(), n = P.length / 3;
  if (c.pen || c.s.t === 'm' || n < 4) return P;
  let l = 0;
  const T = Math.min(14, c.len * 0.3);
  for (let i = 0; i < n && l < T; i++) { if (i) l += Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2]); P[i * 3 + 2] *= 0.45 + 0.55 * Math.min(1, l / T); }
  l = 0;
  for (let i = n - 1; i >= 0 && l < T; i--) { if (i < n - 1) l += Math.hypot(P[i * 3] - P[i * 3 + 3], P[i * 3 + 1] - P[i * 3 + 4]); P[i * 3 + 2] *= 0.35 + 0.65 * Math.min(1, l / T); }
  return P;
}
/* quita los puntos que no cambian la forma */
function dwThin(P, e, w = 0) {
  const n = P.length / 3, K = new Uint8Array(n), Q = [[0, n - 1]];
  K[0] = K[n - 1] = 1;
  while (Q.length) {
    const [a, b] = Q.pop();
    if (b - a < 2) continue;
    const ax = P[a * 3], ay = P[a * 3 + 1], dx = P[b * 3] - ax, dy = P[b * 3 + 1] - ay, l = Math.hypot(dx, dy);
    let m = e, at = 0;
    for (let i = a + 1; i < b; i++) { const px = P[i * 3] - ax, py = P[i * 3 + 1] - ay; let d = l < 0.01 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / l; const q = P[a * 3 + 2] + ((P[b * 3 + 2] - P[a * 3 + 2]) * (i - a)) / (b - a); d = Math.max(d, Math.abs(P[i * 3 + 2] - q) * w * 0.4); if (d > m) { m = d; at = i; } }
    if (!at && l > 6) at = (a + b) >> 1; // y nunca muy separados, para que la curva y la presión se mantengan
    if (at) { K[at] = 1; Q.push([a, at], [at, b]); }
  }
  const o = [];
  for (let i = 0; i < n; i++) if (K[i]) o.push(Math.round(P[i * 3] * 10) / 10, Math.round(P[i * 3 + 1] * 10) / 10, Math.round(P[i * 3 + 2] * 100) / 100);
  return o;
}
/* la goma se lleva lo que toca y parte el trazo donde haga falta */
function dwRub(ax, ay, bx, by, r) {
  const D = DW, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9, far = (x, y) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
  let hit = false;
  const out = [];
  for (const s of D.L) {
    if (isOb(s)) { let on = false; const m = Math.ceil(Math.hypot(dx, dy) / Math.max(1, r)); for (let j = 0; j <= m && !on; j++) on = s.t !== 'i' && obHit(s, ax + (dx * j) / (m || 1), ay + (dy * j) / (m || 1), r * 0.6) === 2; if (on) hit = true; else out.push(s); continue; }
    const b = dwBox(s), R = r + s.w * 0.3;
    if (b[0] > Math.max(ax, bx) + r || b[2] < Math.min(ax, bx) - r || b[1] > Math.max(ay, by) + r || b[3] < Math.min(ay, by) - r) { out.push(s); continue; }
    const P = s.p, runs = [];
    let run = [], cut = false;
    const put = (x, y, q) => { if (far(x, y) < R) { cut = true; if (run.length) runs.push(run); run = []; } else run.push(x, y, q); };
    for (let i = 0; i < P.length; i += 3) {
      if (i) { const x0 = P[i - 3], y0 = P[i - 2], q0 = P[i - 1], d = Math.hypot(P[i] - x0, P[i + 1] - y0), m = Math.min(60, Math.floor(d / Math.max(0.6, r * 0.5))); for (let j = 1; j <= m; j++) { const t = j / (m + 1); put(x0 + (P[i] - x0) * t, y0 + (P[i + 1] - y0) * t, q0 + (P[i + 2] - q0) * t); } }
      put(P[i], P[i + 1], P[i + 2]);
    }
    if (!cut) { out.push(s); continue; }
    if (run.length) runs.push(run);
    hit = true;
    for (const q of runs) if (q.length > 3 && dwLen(q) > s.w * 0.6) out.push({ ...s, p: dwThin(q, 0.07, s.w) });
  }
  if (hit) { D.L = out; dwDraw(); }
  return hit;
}
const dwLen = P => { let l = 0; for (let i = 3; i < P.length; i += 3) l += Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2]); return l; };

/* ---------- formas ----------
   Al acabar un trazo sin levantar el dedo se endereza: línea, círculo, óvalo, triángulo, rectángulo o línea con esquinas. */
function dwShape(P) {
  const n = P.length / 3, X = i => P[i * 3], Y = i => P[i * 3 + 1];
  if (n < 5) return null;
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (let i = 0; i < n; i++) { a = Math.min(a, X(i)); c = Math.max(c, X(i)); b = Math.min(b, Y(i)); d = Math.max(d, Y(i)); }
  const D = Math.hypot(c - a, d - b), len = dwLen(P);
  if (D < 14) return null;
  const line = (V, shut) => { const o = [], L = shut ? [...V, V[0]] : V; L.forEach(([x, y], i) => { if (i) { const [u, v] = L[i - 1], m = Math.max(1, Math.round(Math.hypot(x - u, y - v) / 8)); for (let j = 1; j < m; j++) o.push(u + ((x - u) * j) / m, v + ((y - v) * j) / m, 0.62); } o.push(x, y, 0.62); }); return o; };
  const chord = Math.hypot(X(n - 1) - X(0), Y(n - 1) - Y(0));
  let off = 0;
  for (let i = 1; i < n - 1; i++) off = Math.max(off, Math.abs((X(i) - X(0)) * (Y(n - 1) - Y(0)) - (Y(i) - Y(0)) * (X(n - 1) - X(0))) / (chord || 1));
  if (chord > len * 0.86 && off < chord * 0.1) return Object.assign(line([[X(0), Y(0)], dwFlat(X(0), Y(0), X(n - 1), Y(n - 1))]), { line: 1 });
  const corner = L => L.filter((p, i) => { const q = L[(i - 1 + L.length) % L.length], r = L[(i + 1) % L.length], ux = p[0] - q[0], uy = p[1] - q[1], vx = r[0] - p[0], vy = r[1] - p[1]; return (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1) < 0.88; });
  if (chord < D * 0.28) {
    const cx = (a + c) / 2, cy = (b + d) / 2, rx = (c - a) / 2, ry = (d - b) / 2;
    let dev = 0;
    for (let i = 0; i < n; i++) dev += Math.abs(Math.hypot((X(i) - cx) / rx, (Y(i) - cy) / ry) - 1);
    if (dev / n < 0.09) {
      const eq = Math.abs(rx - ry) < Math.max(rx, ry) * 0.16, ax = eq ? (rx + ry) / 2 : rx, ay = eq ? (rx + ry) / 2 : ry, m = Math.max(40, Math.round((ax + ay) / 1.6)), o = [];
      for (let i = 0; i <= m; i++) { const t = (i / m) * 2 * Math.PI - Math.PI / 2; o.push(cx + Math.cos(t) * ax, cy + Math.sin(t) * ay, 0.62); }
      return o;
    }
    let C = dwRdp(P, D * 0.1);
    C = corner(C.slice(0, -1));
    if (C.length === 3) return line(C, 1);
    if (C.length === 4) {
      const flat = C.every((p, i) => { const q = C[(i + 1) % 4], w = Math.abs(p[0] - q[0]), h = Math.abs(p[1] - q[1]); return Math.min(w, h) < Math.max(w, h) * 0.2; });
      return line(flat ? [[a, b], [c, b], [c, d], [a, d]] : C, 1);
    }
    return null;
  }
  const C = dwRdp(P, D * 0.07);
  return C.length > 2 && C.length < 7 ? line(C) : null;
}
const dwFlat = (x0, y0, x, y) => { const w = Math.abs(x - x0), h = Math.abs(y - y0); return h < w * 0.07 ? [x, y0] : w < h * 0.07 ? [x0, y] : [x, y]; };
function dwRdp(P, e) {
  const L = [];
  for (let i = 0; i < P.length; i += 3) L.push([P[i], P[i + 1]]);
  const go = A => { const [a, b] = [A[0], A.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0; for (let i = 1; i < A.length - 1; i++) { const d = l < 1 ? Math.hypot(A[i][0] - a[0], A[i][1] - a[1]) : Math.abs((A[i][0] - a[0]) * (b[1] - a[1]) - (A[i][1] - a[1]) * (b[0] - a[0])) / l; if (d > m) { m = d; k = i; } } return m > e ? [...go(A.slice(0, k + 1)).slice(0, -1), ...go(A.slice(k))] : [a, b]; };
  return go(L);
}

/* ---------- el dedo, el lápiz y el ratón ---------- */
const DWG = { P: new Map(), g: null };
const dwXY = e => [e.clientX / DW.z + DW.x, e.clientY / DW.z + DW.y];
const dwTool = e => (e.buttons & 32 || e.button === 5 ? 'e' : dwSet().t); // la goma del otro extremo del lápiz
dwEl.addEventListener('pointerdown', e => {
  const D = DW;
  if (!D || !e.target.closest('.dw-l,.dw-f')) return;
  e.preventDefault();
  dwW(false);
  if (D.sp) { if (editing) commitEdit(); dwTop().focus({ preventScroll: true }); }
  arClear();
  const G = DWG, set = dwSet();
  if (e.pointerType === 'pen' && set.pen == null) { set.pen = 1; set.fing = 0; save(); } // con un lápiz de verdad, el dedo mueve el papel
  dwTop().setPointerCapture?.(e.pointerId);
  G.P.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (e.pointerType === 'touch' && G.P.size === 2 && (!D.cur || !D.cur.pen)) { dwCancel(); return dwPinch(); }
  if (G.P.size > 1) return;
  if (D.nb) cancelAnimationFrame(D.gl);
  if (D.tx) { nbTxEnd(); G.P.delete(e.pointerId); return; } // tocar fuera es acabar de escribir
  const h = e.target.closest('[data-h]')?.dataset.h, t = dwTool(e);
  let [x, y] = dwXY(e);
  const pan = () => { if (D.lis) D.lis.own = Date.now(); G.g = { k: 'pan', x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, vx: 0, vy: 0, at: e.timeStamp }; dwTop().classList.add('pan'); };
  if ((e.pointerType === 'touch' && set.pen && !set.fing) || e.button === 1 || D.space || D.read) return pan();
  if (e.button > 0 && e.button !== 5) return;
  if (D.sel.size && t === 's') {
    const X = [...D.sel], one = X.length === 1 && isOb(X[0]) ? X[0] : null, b = dwAll(X), m = 8 / D.z, in_ = one && isSeg(one) ? obHit(one, x, y, 14 / D.z) : x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
    if (h && one) { G.g = { k: 'pull', h, s: one, x, y }; return; }
    if (h) { const ox = h[1] === 'e' ? b[0] : b[2], oy = h[0] === 's' ? b[1] : b[3]; G.g = { k: 'size', d: Math.hypot(x - ox, y - oy) || 1 }; D.mv = { dx: 0, dy: 0, k: 1, ox, oy }; return dwDraw(); }
    if (in_) { G.g = { k: 'move', x, y, b, tap: 1 }; D.mv = { dx: 0, dy: 0, k: 1, ox: 0, oy: 0 }; return dwDraw(); }
    D.sel.clear(); D.bgo = 0; dwBar(); dwDraw();
  }
  if (D.nb) { nbUse(nbAtY(e.clientY / D.z + D.y)); [x, y] = dwXY(e); }
  const E = dwEdge();
  if (D.nb && (x < 0 || y < 0 || x > E[0] || y > E[1])) return pan();
  if (/[sx]/.test(t)) {
    const o = dwPick(x, y), hit = o && isOb(o) && obHit(o, x, y, 9 / D.z) === 2 ? o : null;
    if (t === 'x') { G.g = { k: 'text', x, y, s: hit && isTxt(hit) ? hit : null }; return; }
    // un objeto se coge y se arrastra de una vez; con lo escrito a mano, el lazo
    if (hit) { D.sel = new Set([hit]); G.g = { k: 'move', x, y, b: dwBox(hit), fresh: 1 }; D.mv = { dx: 0, dy: 0, k: 1, ox: 0, oy: 0 }; dwBar(); return dwDraw(); }
    G.g = { k: 'lasso', x, y }; D.las = [[x, y]]; return;
  }
  if (D.sel.size) { D.sel.clear(); dwBar(); }
  if (/[oc]/.test(t)) { G.g = { k: 'form', x, y, tp: t === 'c' ? obTape(D.L, x, y) : null }; return; }
  if (t === 'e') { const r = DWS.e[set.we] / 2 / D.z; G.g = { k: 'rub', x, y, r, was: D.L }; D.rub = [x, y, r]; dwRub(x, y, x, y, r); return dwLive(); }
  const pen = e.pointerType === 'pen' && e.pressure > 0, q = pen ? e.pressure : 0.55;
  D.cur = { s: { t, c: t === 'm' ? set.cm : set.cp, w: nbW(t, set['w' + t]) }, p: [x, y, q], pen, len: 0, x, y, q, t: e.timeStamp, t0: performance.now() };
  G.g = { k: 'ink' };
  dwHold(x, y);
  dwLive();
}, { passive: false });
/* sin moverse un momento: mira si es una forma */
function dwHold(x, y) {
  const c = DW.cur;
  c.hx = x; c.hy = y;
  clearTimeout(c.ho);
  c.ho = setTimeout(() => { if (DW?.cur !== c || c.form) return; const f = dwShape(c.p); if (!f) return; c.form = f; c.line = f.line; navigator.vibrate?.(8); dwLive(); }, 520);
}
function dwAdd(e) {
  const D = DW, c = D.cur, [x, y] = dwXY(e);
  if (c.form) { if (c.line && Math.hypot(x - c.hx, y - c.hy) > 3 / D.z) { const [u, v] = dwFlat(c.p[0], c.p[1], x, y), m = Math.max(1, Math.round(Math.hypot(u - c.p[0], v - c.p[1]) / 8)); c.form = Array.from({ length: m + 1 }, (_, i) => [c.p[0] + ((u - c.p[0]) * i) / m, c.p[1] + ((v - c.p[1]) * i) / m, 0.62]).flat(); } return; }
  // se sigue al dedo con un poco de retraso: es lo que quita el temblor
  const d0 = Math.hypot(x - c.x, y - c.y), dt = Math.max(1, e.timeStamp - c.t), f = 0.58;
  c.x += (x - c.x) * f; c.y += (y - c.y) * f; c.t = e.timeStamp;
  const v = (d0 * D.z) / dt, q = c.pen ? Math.max(0.05, e.pressure) : Math.max(0.3, Math.min(0.72, 0.72 - v * 0.16));
  c.q += (q - c.q) * (c.pen ? 0.5 : 0.18);
  const n = c.p.length, l = Math.hypot(c.x - c.p[n - 3], c.y - c.p[n - 2]);
  if (l < 0.9 / D.z) return;
  c.len += l;
  c.p.push(c.x, c.y, c.q);
  if (Math.hypot(x - c.hx, y - c.hy) > 5 / D.z) dwHold(x, y);
}
dwEl.addEventListener('pointermove', e => {
  const D = DW, G = DWG, p = G.P.get(e.pointerId);
  if (!D || !p) return;
  if (G.g?.k === 'pinch') { p.x = e.clientX; p.y = e.clientY; return dwZoom(); }
  const g = G.g;
  if (!g || [...G.P.keys()][0] !== e.pointerId) return;
  if (g.k === 'pan') { const dt = Math.max(1, e.timeStamp - g.at); g.vx += ((e.clientX - g.x) / dt - g.vx) * 0.5; g.vy += ((e.clientY - g.y) / dt - g.vy) * 0.5; g.at = e.timeStamp; D.x -= (e.clientX - g.x) / D.z; D.y -= (e.clientY - g.y) / D.z; g.x = e.clientX; g.y = e.clientY; return dwDraw(); }
  const [x, y] = dwXY(e);
  if (g.k === 'ink' && D.cur) { const L = e.getCoalescedEvents?.() || []; for (const q of L.length ? L : [e]) dwAdd(q); if (!D.lq) D.lq = requestAnimationFrame(() => { if (DW) { DW.lq = 0; dwLive(); } }); return; }
  if (g.k === 'rub') { D.rub = [x, y, g.r]; dwRub(g.x, g.y, x, y, g.r); g.x = x; g.y = y; return dwLive(); }
  if (g.k === 'lasso') { const l = D.las.at(-1); if (Math.hypot(x - l[0], y - l[1]) > 3 / D.z) { D.las.push([x, y]); dwLive(); } return; }
  if (g.k === 'move') {
    let dx = x - g.x, dy = y - g.y;
    if (Math.hypot(dx, dy) * D.z > 5) g.tap = g.fresh = 0; else if (g.tap || g.fresh) return;
    const E = dwEdge(), cx = (g.b[0] + g.b[2]) / 2, cy = (g.b[1] + g.b[3]) / 2; // en una hoja, que no se salga
    if (E) { dx = Math.max(-cx, Math.min(E[0] - cx, dx)); dy = Math.max(-cy, Math.min(E[1] - cy, dy)); }
    D.mv.dx = dx; D.mv.dy = dy;
    return dwLive();
  }
  if (g.k === 'pull') { if (!D.pl && Math.hypot(x - g.x, y - g.y) * D.z < 3) return; const was = D.pl, b = obBox(g.s), k = g.h, off = isSeg(g.s) ? [0, 0] : [k.includes('e') ? b[2] - g.x : k.includes('w') ? b[0] - g.x : 0, k.includes('s') ? b[3] - g.y : k.includes('n') ? b[1] - g.y : 0]; D.pl = obPull(g.s, k, x + off[0], y + off[1], e); return was ? dwLive() : dwDraw(); }
  if (g.k === 'text') { if (g.s && Math.hypot(x - g.x, y - g.y) * D.z > 6) { dwSet().t = 's'; D.sel = new Set([g.s]); D.mv = { dx: 0, dy: 0, k: 1, ox: 0, oy: 0 }; Object.assign(g, { k: 'move', b: dwBox(g.s) }); dwBar(); dwDraw(); } return; }
  if (g.k === 'form') { if (!D.nw && Math.hypot(x - g.x, y - g.y) * D.z < 5) return; D.nw = obNew(g.x, g.y, x, y, e); return dwLive(); }
  if (g.k === 'size') { D.mv.k = Math.max(0.15, Math.min(8, Math.hypot(x - D.mv.ox, y - D.mv.oy) / g.d)); return dwLive(); }
});
for (const ev of ['pointerup', 'pointercancel']) dwEl.addEventListener(ev, e => {
  const D = DW, G = DWG, first = [...G.P.keys()][0] === e.pointerId;
  if (!G.P.delete(e.pointerId) || !D) return;
  const g = G.g;
  if (g?.k === 'pinch') { if (!G.P.size) { G.g = null; if (D.nb) nbLater(); dwBar(); dwDraw(); } return; }
  if (!g || !first) return;
  G.g = null;
  dwTop().classList.remove('pan');
  if (g.k === 'pan' && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 8 && ev === 'pointerup') { if (D.nb) nbUse(nbAtY(e.clientY / D.z + D.y)); const [x, y] = dwXY(e), s = obTape(D.L, x, y); if (s) return obFlip(s); if (D.nb && lcTap(x, y)) return; }
  if (D.nb && g.k === 'pan') { if (e.timeStamp - g.at < 60) nbGlide(g.vx, g.vy); else nbLater(); return; }
  if (g.k === 'text') return ev === 'pointerup' ? (g.s ? obEdit(g.s) : nbTx(g.x, g.y)) : undefined;
  if (g.k === 'pull') { const o = D.pl; D.pl = null; if (!o || ev === 'pointercancel') return dwDraw(); return dwSwap(() => obRound(o)); }
  if (g.k === 'form') {
    const o = D.nw;
    D.nw = null;
    if (ev === 'pointercancel') return dwLive();
    if (o) { if (o.t !== 'c') return void obPut(o); dwPush([...D.L, obRound(o)]); return tpFirst(); }
    if (g.tp) return obFlip(g.tp);
    // un toque, sin arrastrar: una de tamaño normal
    if (dwSet().t === 'o') { const r = 60 / Math.min(1, D.z) , E = dwEdge(), cx = E ? Math.max(r + 4, Math.min(E[0] - r - 4, g.x)) : g.x, cy = E ? Math.max(r + 4, Math.min(E[1] - r - 4, g.y)) : g.y; obPut(obNew(cx - r, cy - r * 0.7, cx + r, cy + r * 0.7, {})); }
    return;
  }
  if (g.k === 'ink') {
    const c = D.cur;
    D.cur = null;
    if (!c) return;
    clearTimeout(c.ho);
    if (ev === 'pointercancel' && c.len < 6) return dwLive();
    let P = c.form;
    if (!P) { const [x, y] = dwXY(e); if (Math.hypot(x - c.x, y - c.y) > 0.4 / D.z && c.len) c.p.push(x, y, c.q); P = dwEnds(c); }
    P = c.form ? P.map((v, i) => Math.round(v * (i % 3 === 2 ? 100 : 10)) / (i % 3 === 2 ? 100 : 10)) : dwThin(P, 0.07 / Math.max(1, D.z), c.s.w);
    dwPush([...D.L, { ...c.s, p: P }]);
  } else if (g.k === 'rub') {
    D.rub = null;
    if (D.L !== g.was) { const L = D.L; D.L = g.was; dwPush(L); } else dwLive();
  } else if (g.k === 'lasso') {
    const Q = D.las;
    D.las = null;
    const in_ = (x, y) => { let o = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [a, b] = Q[i], [c, d] = Q[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) o = !o; } return o; };
    if (Q.length < 4) {
      const [x, y] = Q[0], s = dwPick(x, y), two = !s && G.tap && e.timeStamp - G.tap[2] < 380 && Math.hypot(e.clientX - G.tap[0], e.clientY - G.tap[1]) < 24;
      G.tap = s ? null : [e.clientX, e.clientY, e.timeStamp];
      if (two) { G.tap = null; return nbTx(x, y); } // dos toques en un hueco: escribir ahí
      D.sel = new Set(s ? [s] : []);
    } else { D.sel = new Set(D.L.filter(s => { if (isOb(s)) { const b = dwBox(s); return in_((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); } let k = 0; for (let i = 0; i < s.p.length; i += 3) k += in_(s.p[i], s.p[i + 1]); return k > s.p.length / 6; })); if (!D.sel.size && D.nb) arSet(Q); }
    dwBar(); dwDraw();
  } else if (g.k === 'move' || g.k === 'size') {
    const m = D.mv;
    D.mv = null;
    if (Math.abs(m.dx) + Math.abs(m.dy) < 1 / D.z && Math.abs(m.k - 1) < 0.01) {
      // tocar otra vez un texto es escribir en él; entre varias cosas, quedarse con esa
      if (g.tap && ev === 'pointerup') { const s = dwPick(g.x, g.y); if (D.sel.size > 1) { if (s) { D.sel = new Set([s]); dwBar(); } } else if ([...D.sel].every(isTxt)) return obEdit([...D.sel][0]); }
      return dwDraw();
    }
    dwSwap(s => ({ ...s, ...(s.W && { W: s.W * m.k }), w: Math.round(s.w * m.k * 100) / 100, p: s.p.map((v, i) => (i % 3 === 2 ? v : Math.round(((v - (i % 3 ? m.oy : m.ox)) * m.k + (i % 3 ? m.oy + m.dy : m.ox + m.dx)) * 10) / 10)) }));
  }
});
/* cambia lo seleccionado, que sigue seleccionado */
function dwSwap(f) { const D = DW, N = new Set(), L = D.L.map(s => { if (!D.sel.has(s)) return s; const t = f(s); N.add(t); return t; }); D.sel = N; dwPush(L); }
function dwCancel() {
  const D = DW, g = DWG.g;
  if (D.cur) { clearTimeout(D.cur.ho); if (performance.now() - D.cur.t0 > 450 && D.cur.len > 20) dwPush([...D.L, { ...D.cur.s, p: dwThin(D.cur.form || dwEnds(D.cur), 0.07, D.cur.s.w) }]); D.cur = null; }
  if (g?.k === 'rub') { D.L = g.was; D.rub = null; }
  D.las = D.mv = D.pl = D.nw = null;
  DWG.g = null;
  dwDraw();
}
/* dos dedos: mover y acercar el papel */
function dwPinch() { const [a, b] = [...DWG.P.values()], D = DW, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; DWG.g = { k: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: D.z, wx: cx / D.z + D.x, wy: cy / D.z + D.y }; }
function dwZoom() {
  const [a, b] = [...DWG.P.values()], g = DWG.g, D = DW;
  if (!b) return;
  D.z = Math.max(D.bd ? 0.05 : 0.2, Math.min(8, (g.z * Math.hypot(a.x - b.x, a.y - b.y)) / g.d));
  D.x = g.wx - (a.x + b.x) / 2 / D.z; D.y = g.wy - (a.y + b.y) / 2 / D.z;
  dwDraw();
}
dwEl.addEventListener('wheel', e => {
  const D = DW;
  if (!D || !e.target.closest('.dw-l,.dw-f')) return;
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) { const [x, y] = dwXY(e); D.z = Math.max(D.bd ? 0.05 : 0.2, Math.min(8, D.z * Math.exp(-e.deltaY * 0.004))); D.x = x - e.clientX / D.z; D.y = y - e.clientY / D.z; if (D.nb) D.zt = 1; else dwBar(); }
  else { D.x += (e.shiftKey ? e.deltaY : e.deltaX) / D.z; D.y += (e.shiftKey ? 0 : e.deltaY) / D.z; }
  if (D.nb) { cancelAnimationFrame(D.gl); nbLater(); }
  dwDraw();
}, { passive: false });
dwEl.addEventListener('contextmenu', e => e.preventDefault());
dwEl.addEventListener('touchmove', e => { if (e.cancelable && !e.target.closest('.dw-cs,.dw-w,.nb-gs,textarea,.lc')) e.preventDefault(); }, { passive: false });

/* ---------- los botones ---------- */
dwEl.addEventListener('click', e => {
  const b = e.target.closest('button'), D = DW;
  if (!b || !D) return;
  const set = dwSet(), { t, c, w, dw } = b.dataset;
  const { ob, ok, oa } = b.dataset;
  if (ob) return obDo(ob);
  if (b.dataset.ar) return arDo(b.dataset.ar);
  if (b.dataset.lc) return lcDo(b.dataset.lc);
  arClear();
  if (D.tx && c != null) { D.tx.o = { ...D.tx.o, c }; if (D.tx.o.t === 'x') set.cp = c; nbTxPut(); return dwBar(); }
  if (D.tx && w != null) { set.wx = +w; const o = D.tx.o, v = nbW('x', +w); D.tx.o = { ...o, w: v }; nbTxPut(); dwW(false); return dwBar(); }
  if (D.tx && dw !== 'w') nbTxEnd();
  if (ok) { set.ok = ok; set.t = 'o'; dwW(false); dwBar(); return save(); }
  if (oa) { dwW(false); if (oa === 'img') return obAsk(); if (oa === 'note') return obNote(); if (oa === 'paste') return obPaste(); set.t = 'c'; D.sel.clear(); dwBar(); dwDraw(); return save(); }
  if (t) {
    const same = set.t === t || t === '+', open = !dwEl.querySelector('.dw-w').hidden && (D.pw || 'w') === (/[o+]/.test(t) ? t : 'w');
    if (t !== '+') { set.t = t; if (t !== 's') D.sel.clear(); }
    dwW(false);
    if (/[o+]/.test(t) ? !open : same && !open && t !== 's') /[o+]/.test(t) ? dwPanel(t) : dwW(true);
    dwBar(); dwDraw();
    return save();
  }
  if (c != null) {
    if (D.sel.size) return dwSwap(s => (s.t === 'i' ? s : { ...s, c }));
    if (set.t === 'm') set.cm = c; else if (set.t === 'c') set.ct = c; else { set.cp = c; if (!/[xo]/.test(set.t)) set.t = 'p'; }
    dwBar();
    return save();
  }
  if (w != null) {
    dwW(false);
    if (D.sel.size && D.wk) { const v = nbW(D.wk, +w); return dwSwap(s => ({ ...s, w: v, ...(s.t === 'x' && !s.fw && { W: Math.max(s.W, 12) }) })); }
    set['w' + set.t] = +w; dwBar(); return save();
  }
  switch (dw) {
    case 'w': { const p = dwEl.querySelector('.dw-w'), on = p.hidden || D.pw; D.pw = ''; dwBar(); return dwW(!!on); }
    case 'peel': return dwPeelAll();
    case 'fit': dwFit(1); return dwDraw();
    case 'copy': obCopy(); return toast(LX('Copiado. Pégalo en otra hoja con el botón +', 'Copied. Paste it on another page with the + button'));
    case 'undo': return dwStep(-1);
    case 'redo': return dwStep(1);
    case 'ok': return drawClose(true);
    case 'no': return drawClose(false);
    case 'del': { const L = D.L.filter(s => !D.sel.has(s)); D.sel.clear(); return dwPush(L); }
    case 'dup': { const N = [...D.sel].map(s => ({ ...s, ...(s.id && { id: uid() }), p: s.p.map((v, i) => (i % 3 === 2 ? v : Math.round((v + 18 / D.z) * 10) / 10)) })); D.sel = new Set(N); return dwPush([...D.L, ...N]); }
    case 'more': return D.nb ? nbMenu(b) : dwMenu(b);
    case 'name': return nbDialog(D.nb.n);
    case 'read': set.read = D.read ? 0 : 1; save(); return nbRead(set.read);
    case 'pages': return nbGrid();
    case 'gx': return nbGridOff();
    case 'pg': { const i = +b.parentElement.dataset.i; nbGo(i, 0); return nbGridOff(); }
    case 'pm': return nbPageMenu(b, +b.parentElement.dataset.i);
    case 'gadd': { nbAdd(D.nb.P.length - 1); return dwEl.querySelector('.nb-gs')?.scrollTo({ top: 1e6, behavior: 'smooth' }); }
    case 'add': { nbAdd(D.nb.P.length - 1); return nbGo(D.nb.P.length - 1); }
    case 'rec': return D.rec ? lcEnd() : lcRecs(D.nb.n).length ? popMenu(b, lcItems(b)) : lcStart();
    case 'split': return D.sp && !onPhone() ? spOff() : spMenu(b);
    case 'clip': { const a = dwAll([...D.sel]); return spClip([a[0] - 10, a[1] - 10, a[2] + 10, a[3] + 10]); }
    case 'totext': return nbToText();
    case 'tocard': return nbToText(1);
  }
});
function dwMenu(b) {
  const p = $('#pop'), D = DW, tpNote = uses('rev') && D.L.some(s => s.t === 'c') && S.notes[D.nid], set = dwSet(), row = (k, l, d, x = '', cls = '') => `<button data-dm="${k}" class="${cls}"${x}>${sv(d, 19)}<span>${l}</span></button>`, on = v => (v ? `<em>${sv('<path d="M5 12.5l4.5 4.500L19 7.500"/>', 18)}</em>` : '');
  p.setAttribute('role', 'dialog');
  p.innerHTML = `<div class="im-p dw-m"><div class="im-as">${D.ph ? '' : row('dots', LX('Puntos de guía', 'Guide dots') + on(set.dots), DWI.dots, ` aria-pressed="${!!set.dots}"`)}${set.pen ? row('fing', LX('Dibujar también con el dedo', 'Draw with your finger too') + on(set.fing), DWI.hand, ` aria-pressed="${!!set.fing}"`) : ''}${row('fit', LX('Verlo entero', 'See it whole'), IMI.full)}${tpNote ? row('tape', LX('Repasar lo tapado', 'Review what is covered') + on(tpNote.tp), PI.review, ` aria-pressed="${!!tpNote.tp}"`) : ''}${row('all', LX('Borrar todo', 'Erase everything'), PI.bin, D.L.length ? '' : ' disabled', 'dng')}</div></div>`;
  p.hidden = false;
  const r = b.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(r.right - p.offsetWidth, innerWidth - p.offsetWidth - 8)) + 'px';
  p.style.top = Math.max(8, r.top - p.offsetHeight - 10) + 'px';
  p.onclick = e => {
    const k = e.target.closest('[data-dm]')?.dataset.dm;
    if (!k || !DW) return;
    closePop(false);
    if (k === 'tape') return tpSet(S.notes[D.nid], !S.notes[D.nid].tp);
    if (k === 'dots') set.dots = set.dots ? 0 : 1;
    if (k === 'fing') set.fing = set.fing ? 0 : 1;
    if (k === 'fit') dwFit(1);
    if (k === 'all') { D.sel.clear(); return dwPush([]); }
    save();
    dwDraw();
  };
}
addEventListener('keydown', e => {
  const D = DW;
  if (!D || !$('#mdl').hidden || (D.sp && !e.target.closest?.('#dw,#pop'))) return;
  const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), t = e.target.closest?.('#dw button,#pop');
  if (D.tx && e.target === D.tx.t) { e.stopImmediatePropagation(); if (e.key === 'Escape' || (m && e.key === 'Enter')) { e.preventDefault(); nbTxEnd(); dwTop().focus({ preventScroll: true }); } return; }
  if (e.key === 'Tab' || (t && (e.key === 'Enter' || e.key === ' ')) || (t?.id === 'pop' && e.key !== 'Escape')) return e.stopImmediatePropagation();
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); if (!$('#pop').hidden) return closePop(); if (D.area) return arClear(); if (D.nb && nbGridOff()) return; if (!dwEl.querySelector('.dw-w').hidden) return dwW(false); if (D.bgo) { D.bgo = 0; return dwFrame(); } if (D.sel.size) { D.sel.clear(); dwBar(); return dwDraw(); } return drawClose(true); }
  if (m && (k === 'z' || k === 'y')) { e.preventDefault(); return dwStep(k === 'y' || e.shiftKey ? 1 : -1); }
  if (m && k === 'a') { e.preventDefault(); dwSet().t = 's'; D.sel = new Set(D.L); dwBar(); return dwDraw(); }
  if (m && (k === 'enter' || k === 's')) { e.preventDefault(); return drawClose(true); }
  if (m && k === 'v') return; // lo pega el navegador: puede ser una imagen
  if (m && (k === 'c' || k === 'x') && D.sel.size) { e.preventDefault(); return obCopy(k === 'x'); }
  if (m && k === 'd' && D.sel.size) { e.preventDefault(); return dwEl.querySelector('[data-dw=dup]').click(); }
  if (m && k === 'b' && D.sel.size && [...D.sel].every(isTxt)) { e.preventDefault(); return obDo('b'); }
  if (m) return e.preventDefault();
  if (k === 'enter' && D.sel.size === 1 && isTxt([...D.sel][0])) { e.preventDefault(); return obEdit([...D.sel][0]); }
  { const q = D.sel.size && { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (q) { e.preventDefault(); const v = (e.shiftKey ? 20 : 4) / Math.min(1, D.z); return dwSwap(s => ({ ...s, p: s.p.map((n, i) => (i % 3 === 2 ? n : Math.round((n + q[i % 3] * v) * 10) / 10)) })); } }
  if (e.key === ' ') { e.preventDefault(); D.space = 1; return dwTop().classList.add('pan'); }
  if ((k === 'delete' || k === 'backspace') && D.sel.size) { e.preventDefault(); return dwEl.querySelector('[data-dw=del]').click(); }
  if (D.nb) { const go = { pagedown: 1, pageup: -1, arrowdown: 0.12, arrowup: -0.12 }[k]; if (Math.abs(go) === 1) { e.preventDefault(); return nbGo(D.i + go); } if (go) { e.preventDefault(); D.y += (go * dwEl.clientHeight) / D.z; nbLater(); return dwDraw(); } if (k === 'home' || k === 'end') { e.preventDefault(); return nbGo(k === 'home' ? 0 : D.nb.P.length - 1); } }
  const T = { p: 'p', b: 'p', l: 'p', m: 'm', h: 'm', e: 'e', g: 'e', v: 's', s: 's', t: 'x', r: 'o', o: 'o', c: 'o', a: 'o', n: 'n', k: 'c' }[k];
  if (T === 'n') { e.preventDefault(); return obNote(); }
  if (T) { if (T === 'o') dwSet().ok = { r: 'r', a: 'a' }[k] || 'e'; dwSet().t = T; if (T !== 's') D.sel.clear(); dwBar(); dwDraw(); }
}, true);
addEventListener('keyup', e => { if (DW && e.key === ' ') { DW.space = 0; dwTop().classList.remove('pan'); } }, true);
addEventListener('resize', () => { if (DW?.sp) spFit(); else if (DW) { dwSize(); dwDraw(); } });

/* ---------- guardar ---------- */
/* lo dibujado, en su nota; devuelve el bloque */
async function dwSave() {
  if (DW.nb) return nbSave();
  const D = DW, n = S.notes[D.nid], b = D.id && n?.blocks.find(y => y.id === D.id);
  if (!n || (D.id && !b) || D.H[D.h] === D.done || (!D.done && !D.h && !D.L0)) return D.id;
  const L = D.L, k = D.k || 0;
  D.done = D.H[D.h];
  if (!L.length && !D.ph && !D.bd) {
    if (!b) return null;
    const X = imParse(b.text), at = imAt(X);
    X.splice(k, 1);
    if (X.length) b.text = imText(X, at); else { n.blocks.splice(n.blocks.indexOf(b), 1); if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 }); D.id = null; }
    touch();
    return null;
  }
  let id = D.ph?.id;
  if (L.length || D.bd) { id = uid(); S.assets[id] = await inkAsset(L, D.ph, D.bd && dwCenter()); assetsDirty = true; }
  if (b) {
    const X = imParse(b.text), at = imAt(X);
    X[k].id = id;
    if (D.ph) { delete X[k].a.c; if (id === D.ph.id) delete X[k].a.o; else X[k].a.o = 'img:' + D.ph.id; }
    b.text = imText(X, k ? at : { ...at });
  } else {
    let at = D.after ? n.blocks.findIndex(y => y.id === D.after) : n.blocks.length - 1;
    if (at < 0) at = n.blocks.length - 1;
    const ref = n.blocks[at], text = imText([{ alt: '', id, a: {} }], {});
    if (at > 0 && !ref.text.trim()) { ref.text = text; D.id = ref.id; }
    else { D.id = uid(); n.blocks.splice(at + 1, 0, { id: D.id, text, indent: at > 0 ? ref.indent || 0 : 0 }); }
    D.k = 0;
    if (n.blocks.at(-1).id === D.id) n.blocks.push({ id: uid(), text: '', indent: 0 }); // para seguir escribiendo debajo
  }
  touch();
  ocSoon();
  return D.id;
}
async function drawClose(keep) {
  const D = DW;
  if (D?.nb) return nbGridOff() || (D.tx ? nbTxEnd() : nbClose());
  if (!D || D.bye) return;
  if (D.tx) nbTxEnd();
  D.bye = 1;
  dwCancel();
  closePop(false);
  if (D.bd && keep) { const a = S.assets[D.aid]; if (a?.ink) { a.ink.at = dwCenter(); assetsDirty = true; save(); } }
  const drew = D.h > 0, id = keep ? await dwSave() : D.id, box = keep && id && D.L.length && !D.ph && !D.bd && dwAll(D.L), at = box && [(box[0] - D.x) * D.z, (box[1] - D.y) * D.z, (box[2] - box[0]) * D.z];
  DW = null;
  DWG.P.clear();
  DWG.g = null;
  if (S?.notes[cur]) { renderNote(); renderSidebar(); }
  document.body.classList.remove('dw-on');
  phSync();
  const el = id && blockEl(id);
  if (el) el.scrollIntoView({ block: 'nearest' });
  const end = () => { if (!DW) { dwEl.hidden = true; dwEl.innerHTML = ''; } }, sv0 = el?.querySelector(`.im[data-k="${D.k || 0}"] svg.ik`);
  dwEl.classList.add('out');
  if (at && sv0 && !RM()) {
    // el dibujo va de donde se ha hecho a su sitio en la nota
    const r = sv0.getBoundingClientRect(), z = r.width / S.assets[imParse(imBlk(id).text)[D.k || 0].id].w, from = at[2] / Math.max(1, (box[2] - box[0]) * z);
    dwBase().getContext('2d').clearRect(0, 0, 1e5, 1e5);
    sv0.animate([{ transformOrigin: '0 0', transform: `translate(${at[0] - 6 * z - r.left}px,${at[1] - 6 * z - r.top}px) scale(${from})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    const w = sv0.closest('.im'); w.classList.add('fly'); setTimeout(() => w.classList.remove('fly'), 360);
  }
  setTimeout(end, RM() ? 0 : 220);
  if (!keep && drew) toast(LX('Cambios descartados', 'Changes discarded'), { label: LX('Recuperar', 'Bring back'), fn: () => { if (cur === D.nid && !DW) drawOpen({ id: D.id, k: D.k, after: D.after, L: D.L }).then(() => { if (DW) DW.L0 = 1; }); } });
}
// si se cambia de app a medias, lo dibujado ya está en la nota
document.addEventListener('visibilitychange', () => { if (document.hidden && DW && !DW.cur) { if (DW.tx) nbTxEnd(); dwSave(); } });
dwEl.addEventListener('mousedown', e => { if (DW?.tx && e.target.closest('.dw-q,.dw-b')) e.preventDefault(); }); // que no se cierre el teclado
