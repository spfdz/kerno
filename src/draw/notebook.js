/* ---------- los cuadernos ----------
   Un cuaderno es una nota con hojas para escribir a mano: n.nb = { c: color de la tapa, p: papel, f: forma, w: siempre blanco }.
   Su primera línea es el título y cada una de las demás es una hoja: b.pg = { p: papel } y, si tiene algo escrito, su texto es
   ![](img:ID), una imagen más con sus trazos (véase draw.js). Así una hoja se busca, se exporta, se comparte, se cifra y se
   sincroniza como cualquier otra cosa de Kerno.
   Aquí las hojas van una debajo de otra. La que se está usando manda: sus trazos son DW.L, y DW.x y DW.y cuentan desde su esquina. */
const NBF = { v: [800, 1131, 'Vertical', 'Portrait'], h: [1131, 800, 'Horizontal', 'Landscape'], c: [900, 900, 'Cuadrada', 'Square'] };
const NBP = {
  lines: ['Rayas', 'Lined'], grid: ['Cuadros', 'Grid'], dots: ['Puntos', 'Dots'], plain: ['Lisa', 'Plain'], cornell: ['Cornell', 'Cornell'], wide: ['Renglón ancho', 'Wide lined'],
};
const NBC = { blue: '#2f6fd6', ink: '#3b3f4a', green: '#2f8463', orange: '#c9692c', pink: '#bf4b7a', violet: '#6b57c8', sand: '#a88a5f', teal: '#2b7f92' };
const NBG = 26; // entre hoja y hoja
const nbSize = n => NBF[n.nb.f] || NBF.v;
const nbPages = n => n.blocks.slice(1).filter(b => b.pg);
const isNb = n => !!n?.nb;

/* ---------- el papel ---------- */
function nbPaper(g, p, W, H, dark) {
  g.fillStyle = dark ? '#26262b' : '#ffffff';
  g.fillRect(0, 0, W, H);
  const l = dark ? 'rgba(150,175,220,.27)' : 'rgba(80,120,190,.24)', m = dark ? 'rgba(240,120,130,.34)' : 'rgba(226,84,96,.42)';
  g.lineWidth = 1;
  g.strokeStyle = l;
  const row = (y0, e, x0 = 0, y1 = H) => { g.beginPath(); for (let y = y0; y < y1; y += e) { g.moveTo(x0, y); g.lineTo(W, y); } g.stroke(); }, line = (c, L) => { g.strokeStyle = c; g.beginPath(); L.forEach(([a, b, x, y]) => { g.moveTo(a, b); g.lineTo(x, y); }); g.stroke(); };
  if (p === 'lines' || p === 'wide') { row(110, p === 'wide' ? 56 : 34); line(m, [[88, 0, 88, H]]); }
  else if (p === 'grid') { row(26, 26); g.beginPath(); for (let x = 26; x < W; x += 26) { g.moveTo(x, 0); g.lineTo(x, H); } g.stroke(); }
  else if (p === 'dots') { g.fillStyle = dark ? 'rgba(190,200,220,.42)' : 'rgba(70,90,130,.34)'; g.beginPath(); for (let y = 26; y < H; y += 26) for (let x = 26; x < W; x += 26) { g.moveTo(x + 1.300, y); g.arc(x, y, 1.300, 0, 7); } g.fill(); }
  else if (p === 'cornell') { const x = Math.round(W * 0.29), y = H - Math.round(H * 0.19); row(110, 34, 0, y - 6); line(m, [[x, 84, x, y], [0, 84, W, 84], [0, y, W, y]]); }
}

/* en una pantalla pequeña la hoja se ve reducida: el lápiz y la letra se agrandan para que se vean igual que en una nota */
const nbW = (t, i) => { const w = DWS[t][i]; return DW?.nb && t !== 'e' ? Math.round(w * Math.max(1, Math.min(2.200, 0.95 / nbFitZ())) * 10) / 10 : w; };

/* ---------- abrir ---------- */
const nbTop = i => { let y = 0; for (let k = 0; k < i; k++) y += DW.nb.P[k].H + NBG; return y; };
const nbAll = () => nbTop(DW.nb.P.length) - NBG;
const nbEdge = () => [DW.nb.S[0], DW.nb.P[DW.i].H];
/* una hoja de la nota, lista para usarse */
function nbLoad(b, S0 = DW.nb.S) {
  const x = b.text && imParse(b.text)[0], a = x && S.assets[x.id], pdf = b.pg.p === 'pdf', r = pdf && S.assets[pdId(b.pg)]?.ps?.[b.pg.i];
  return { id: b.id, pp: b.pg.p, pg: pdf ? b.pg : null, aid: a && x.id, L: a?.ink?.s || [], H: r ? Math.round(S0[0] * r) : S0[1] };
}
const nbPg = p => p.pg || { p: p.pp };
function nbOpen(id, o = {}) {
  const n = S.notes[id];
  if (!isNb(n) || DW) return;
  if (editing) commitEdit();
  closePop(false);
  selEnd(true);
  if (!nbPages(n).length) n.blocks.push({ id: uid(), text: '', indent: 0, pg: { p: n.nb.p } });
  const P = nbPages(n).map(b => nbLoad(b, nbSize(n))), set = dwSet();
  let i = o.block ? P.findIndex(p => p.id === o.block) : (S.settings.nbAt || {})[id] || 0;
  i = Math.max(0, Math.min(P.length - 1, i));
  DW = { nid: id, nb: { n, S: nbSize(n), P, was: document.activeElement }, i, L: P[i].L, H: [null], h: 0, z: 1, x: 0, y: 0, sel: new Set(), read: !!set.read && P.some(p => p.L.length) };
  if (!/[pm]/.test(set.t)) set.t = 'p';
  dwEl.setAttribute('aria-label', titleOf(n));
  dwEl.classList.add('nb');
  const B = (k, l, d, c = '') => `<button data-dw="${k}" class="${c}" aria-label="${l}" title="${l}">${sv(d, 22)}</button>`;
  dwEl.innerHTML = dwHTML(B, `<div class="nb-h"><button data-dw="ok" class="nb-k" aria-label="${tr('Volver')}">${sv(PI.back, 24)}</button><button data-dw="name" class="nb-t"><b translate="no"></b><small></small></button><span>${B('undo', LX('Deshacer', 'Undo'), DWI.undo)}${B('redo', LX('Rehacer', 'Redo'), DWI.redo)}${onPhone() && !onTab() ? '' : B('rec', LX('La clase grabada', 'The recorded class'), LCI.mic) + B('split', LX('Apuntes al lado', 'Notes beside it'), NBI.split)}${B('read', LX('Leer', 'Read'), NBI.read)}${B('pages', LX('Las hojas', 'Pages'), NBI.pages)}${B('more', LX('Más', 'More'), DWI.more)}</span></div>`, 1);
  dwEl.hidden = false;
  dwEl.classList.remove('out');
  document.body.classList.add('dw-on');
  $('#toast').classList.remove('on');
  S.recent = [id, ...S.recent.filter(x => x !== id && S.notes[x])].slice(0, 15);
  phSync();
  dwSize();
  nbFit(i, o.block && o.words ? 0 : null);
  nbRead(DW.read);
  dwBar();
  dwDraw();
  obFonts(P.flatMap(p => p.L))?.then(() => { P.forEach(p => { p.c = null; }); dwDraw(); });
  dwTop().focus({ preventScroll: true });
  if (o.words) nbMark(o.block, o.words);
}
const NBI = {
  read: '<path d="M12 6.500C10.300 5.200 8 4.500 4.500 4.500v13.500c3.500 0 5.800.700 7.500 2 1.700-1.300 4-2 7.500-2V4.500c-3.500 0-5.800.700-7.500 2zM12 6.500V20"/>',
  write: PI.pen,
  split: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M12 5v14M15 9h2.500M15 12h2.500M15 15h1.500"/>',
  pages: '<rect x="4" y="4" width="6.500" height="7" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="7" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="7" rx="1.500"/><rect x="13.500" y="13.500" width="6.500" height="7" rx="1.500"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9.500 19h5"/>',
};

/* ---------- moverse ---------- */
const nbView = () => ({ w: dwEl.clientWidth, h: dwEl.clientHeight, t: 62, b: DW.read ? 24 : dwEl.clientHeight - dwEl.querySelector('.dw-b').offsetTop + 20 });
const nbFitZ = () => { const v = nbView(), [W] = DW.nb.S; return v.w < 700 ? (v.w - 12) / W : Math.min((v.w - 72) / W, 1.150); };
function nbFit(i, y) {
  const D = DW, at = D.nb.P[i] ? i : 0, k = (S.settings.nbY || {})[D.nid];
  nbUse(at);
  D.z = nbFitZ();
  D.x = 0;
  D.y = y ?? (k && k[0] === at ? k[1] : -(62 + 10) / D.z);
  nbClamp();
}
/* que las hojas no se pierdan de vista: si caben a lo ancho, en el centro */
function nbClamp() {
  const D = DW, v = nbView(), [W] = D.nb.S, o = nbTop(D.i), vw = v.w / D.z, pad = 6 / D.z;
  D.z = Math.max(nbFitZ() * 0.45, Math.min(7, D.z));
  D.x = W <= vw - pad ? (W - vw) / 2 : Math.max(-pad, Math.min(W - vw + pad, D.x));
  const top = -(v.t + 10) / D.z, low = nbAll() + (DW.read ? 24 : 96) / D.z + v.b / D.z - v.h / D.z;
  D.y = Math.max(top, Math.min(Math.max(top, low), D.y + o)) - o;
}
/* la hoja con la que se trabaja */
function nbUse(i) {
  const D = DW;
  if (i === D.i || !D.nb.P[i]) return;
  D.nb.P[D.i].L = D.L;
  D.y += nbTop(D.i) - nbTop(i);
  const was = nbDark();
  D.i = i;
  D.L = D.nb.P[i].L;
  if (nbDark() !== was) dwBar(); // un PDF es papel blanco: la tinta cambia
  if (D.sel.size) { D.sel.clear(); dwBar(); }
}
function nbAtY(y) { const P = DW.nb.P; y += nbTop(DW.i) + NBG / 2; let i = 0; while (i < P.length - 1 && y >= P[i].H + NBG) y -= P[i++].H + NBG; return i; }
/* al deslizar con el dedo, sigue un poco solo */
function nbGlide(vx, vy) {
  const D = DW;
  cancelAnimationFrame(D.gl);
  if (RM() || Math.hypot(vx, vy) < 0.12) return;
  let t = performance.now();
  const go = now => {
    if (DW !== D || DWG.g) return;
    const d = Math.min(40, now - t), f = Math.exp(-d / 320), y = D.y;
    t = now;
    D.x -= (vx * d) / D.z; D.y -= (vy * d) / D.z;
    vx *= f; vy *= f;
    dwPaintNow();
    if (Math.hypot(vx, vy) > 0.02 && Math.abs(D.y - y) + Math.abs(vx) > 0.001) D.gl = requestAnimationFrame(go); else nbLater();
  };
  D.gl = requestAnimationFrame(go);
}
function nbGo(i, smooth = 1) {
  const D = DW, y0 = D.y + nbTop(D.i);
  i = Math.max(0, Math.min(D.nb.P.length - 1, i));
  cancelAnimationFrame(D.gl);
  const y1 = nbTop(i) - (62 + 10) / D.z;
  if (!smooth || RM() || Math.abs(y1 - y0) * D.z > 6000) { nbUse(i); D.y = -(62 + 10) / D.z; nbLater(); return dwDraw(); }
  const t0 = performance.now(), go = t => { if (DW !== D || DWG.g) return; const k = Math.min(1, Math.max(0, t - t0) / 320), e = 1 - (1 - k) ** 3; D.y = y0 + (y1 - y0) * e - nbTop(D.i); dwPaintNow(); if (k < 1) D.gl = requestAnimationFrame(go); else { nbUse(i); nbLater(); dwDraw(); } };
  D.gl = requestAnimationFrame(go);
}

/* ---------- pintar ---------- */
/* cada hoja se guarda ya pintada: moverse por el cuaderno es mover imágenes */
function nbSheet(p, k, dark) {
  const W = DW.nb.S[0], H = p.H, bg = p.pg && pdBack(p, k), L = p === DW.nb.P[DW.i] ? DW.L : p.L, c = p.c, Y = DW.lis, lk = Y ? lcSeen(L, Y) : -1;
  if (c && c.k === k && c.dark === dark && c.pp === p.pp && c.bg === bg && c.L === L && c.lk === lk) return c.cv;
  const g0 = c && c.lk === lk && c.k === k && c.dark === dark && c.pp === p.pp && c.bg === bg && L.length === c.L.length + 1 && !/[mi]/.test(L.at(-1).t) && (L.at(-1).t === 'c' || !L.some(s => s.t === 'c')) && (L.length < 2 || L[L.length - 2] === c.L.at(-1)) && c.L[0] === L[0];
  const cv = g0 ? c.cv : c?.cv || document.createElement('canvas'), g = cv.getContext('2d');
  if (!g0) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
  g.setTransform(k, 0, 0, k, 0, 0);
  if (g0) dwInk(g, [L.at(-1)], dark); // solo hay un trazo más: se pone encima
  else { nbBack(g, p, W, H, dark, bg); dwInk(g, L, dark, { lis: Y }); }
  p.c = { cv, k, dark, pp: p.pp, bg, L, lk };
  return cv;
}
const nbBack = (g, p, W, H, dark, bg) => { if (!p.pg) return nbPaper(g, p.pp, W, H, dark); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); if (bg) { g.imageSmoothingQuality = 'high'; g.drawImage(bg, 0, 0, W, H); } };
const nbShade = (p, n = DW.nb.n) => effDark() && !n.nb.w && !p.pg; // un PDF siempre es papel blanco
const nbDark = () => nbShade(DW.nb.P[DW.i]);
function nbPaint() {
  const D = DW, c = dwBase(), g = c.getContext('2d'), k = D.z * D.r, W = D.nb.S[0], vh = c.height / k, vw = c.width / k, moving = DWG.g?.k === 'pinch' || D.zt;
  nbClamp();
  const mid = nbAtY(D.y + vh * 0.42);
  if (D.tx) nbTxPut();
  if (DWG.g?.k !== 'pinch' && !D.cur && !D.mv && !D.pl && !D.nw && !D.las && !D.rub && !D.sel.size && !D.tx && mid !== D.i) nbUse(mid);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = effDark() ? '#131315' : '#e9eaee';
  g.fillRect(0, 0, c.width, c.height);
  const o = nbTop(D.i), big = W * k > 2300;
  let top = 0;
  D.nb.P.forEach((p, i) => {
    const y = top - o, H = p.H, dark = nbShade(p);
    top += H + NBG;
    if (y > D.y + vh || y + H < D.y) { if (Math.abs(i - D.i) > 2) { p.c = p.bg = null; p.want = 0; } return; }
    const X = (0 - D.x) * k, Y = (y - D.y) * k, act = i === D.i, hide = act && D.sel.size && (D.mv || D.pl);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.save();
    g.shadowColor = effDark() ? 'rgba(0,0,0,.5)' : 'rgba(30,40,70,.16)'; g.shadowBlur = 14 * D.r; g.shadowOffsetY = 3 * D.r;
    g.fillStyle = dark ? '#26262b' : '#fff';
    g.fillRect(X, Y, W * k, H * k);
    g.restore();
    // muy cerca o moviendo algo se pintan los trazos uno a uno; si no, la hoja ya preparada
    if (!hide && (!big || moving)) { const s = moving && p.c && p.c.dark === dark ? p.c.cv : nbSheet(p, big ? 2300 / W : k, dark); g.imageSmoothingQuality = 'high'; g.drawImage(s, X, Y, W * k, H * k); return; }
    g.beginPath(); g.rect(X, Y, W * k, H * k); g.save(); g.clip();
    g.setTransform(k, 0, 0, k, X, Y);
    nbBack(g, p, W, H, dark, p.pg && pdBack(p, k));
    const see = s => { const b = dwBox(s); return b[2] > D.x && b[0] < D.x + vw && b[3] > D.y - y && b[1] < D.y - y + vh; };
    dwInk(g, (act ? D.L : p.L).filter(s => !(hide && D.sel.has(s)) && see(s)), dark, { lis: D.lis });
    g.restore();
  });
  const b = dwEl.querySelector('.nb-a');
  if (b) { const y = (nbAll() - o - D.y) * D.z + 18; b.style.transform = `translate(-50%,${Math.round(y)}px)`; b.style.visibility = y < dwEl.clientHeight && !D.read ? '' : 'hidden'; }
  const t = `${D.i + 1} ${LX('de', 'of')} ${D.nb.P.length}`, s = dwEl.querySelector('.nb-t small');
  if (s && s.textContent !== t) s.textContent = t;
  const h = dwEl.querySelector('.nb-t b'), nm = titleOf(D.nb.n);
  if (h && h.textContent !== nm) h.textContent = nm;
}
/* al parar se recuerda por dónde se iba y se afina lo que se ha acercado */
function nbLater() {
  const D = DW;
  clearTimeout(D.lt);
  D.lt = setTimeout(() => { if (DW !== D) return; D.zt = 0; dwDraw(); (S.settings.nbAt ||= {})[D.nid] = D.i; (S.settings.nbY ||= {})[D.nid] = [D.i, Math.round(D.y)]; }, 140);
}

/* ---------- cambios ---------- */
function nbDo(op) {
  const D = DW;
  D.H.length = D.h + 1;
  D.H.push(op);
  D.h++;
  if (D.H.length > 300) { D.H.splice(1, 1); D.h--; }
  nbDirty(op);
}
const nbDirty = op => { const D = DW; if (op.p) op.p.dirty = 1; else D.nb.pd = 1; clearTimeout(D.st); D.st = setTimeout(() => { if (DW === D && !D.cur && !DWG.g) nbSave(); }, 5000); };
function nbPush(L) {
  const D = DW, p = D.nb.P[D.i], a = p.L;
  if (D.rec) { lcMark(L); lcPage(); }
  D.L = p.L = L;
  nbDo({ p, a, b: L });
  dwBar();
  dwDraw();
}
function nbStep(k) {
  const D = DW, op = D.H[k < 0 ? D.h : D.h + 1];
  if (!op || D.cur || D.mv || D.tx) return;
  D.h += k;
  D.sel.clear();
  const v = k < 0 ? op.a : op.b;
  if (op.p) {
    const i = D.nb.P.indexOf(op.p);
    op.p.L = v;
    if (i === D.i) D.L = v; else if (i >= 0) { nbUse(i); D.L = op.p.L = v; }
    // si lo que cambia no se ve, se va hasta allí
    const h = op.p.H;
    if (i >= 0 && (D.y > h - 60 || D.y + dwEl.clientHeight / D.z < 120)) nbGo(i);
  } else nbSetPages(v, op.at);
  nbDirty(op);
  dwBar();
  dwDraw();
}
/* añadir, quitar u ordenar hojas: P es cómo quedan */
function nbSetPages(P, at) {
  const D = DW, now = D.nb.P[D.i], y = D.y;
  now.L = D.L;
  D.nb.P = P.slice();
  let i = P.indexOf(now);
  if (i < 0) i = Math.max(0, Math.min(P.length - 1, at ?? D.i));
  D.i = i;
  D.L = P[i].L;
  D.y = y;
  D.nb.n && dwEl.querySelector('.nb-g') && nbGrid();
}
function nbPagesDo(P, at) { const D = DW; D.nb.P[D.i].L = D.L; const a = D.nb.P.slice(); nbSetPages(P, at); nbDo({ a, b: P.slice(), at }); dwBar(); dwDraw(); }
const nbNewPage = pp => ({ id: uid(), pp, L: [], H: DW.nb.S[1], dirty: 1 });
function nbAdd(after, pp) { const P = DW.nb.P.slice(); P.splice(after + 1, 0, nbNewPage([pp, P[after]?.pp].find(k => NBP[k]) || DW.nb.n.nb.p)); nbPagesDo(P); }

/* ---------- guardar ---------- */
async function nbImg(p, n) {
  const W = nbSize(n)[0], H = p.H, bg = p.pg && await pdPage(pdId(p.pg), p.pg.i, 1000).catch(() => null), z = 1000 / W, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = 1000; cv.height = Math.round(H * z);
  g.setTransform(z, 0, 0, z, 0, 0);
  await obReady(p.L);
  nbBack(g, p, W, H, false, bg);
  dwInk(g, p.L, false, { open: 1 });
  return { d: cv.toDataURL('image/jpeg', 0.82), w: W, h: H, pw: cv.width, ph: cv.height, ink: { v: 1, x: 0, y: 0, s: p.L, pg: 1 } };
}
async function nbSave() {
  const D = DW, n = S?.notes[D?.nid];
  if (!n || lkShut(n)) return;
  clearTimeout(D.st);
  D.nb.P[D.i].L = D.L;
  const L = D.nb.P.filter(p => p.dirty);
  if (!L.length && !D.nb.pd) return;
  for (const p of L) {
    p.dirty = 0;
    const old = p.aid, was = p.mine;
    if (p.L.length) { const id = uid(), a = await nbImg(p, n); if (!S) return; S.assets[id] = a; p.aid = id; p.mine = 1; } else p.aid = null;
    if (old && was) delete S.assets[old]; // la de hace un momento, que ya no usa nadie
    assetsDirty = true;
  }
  D.nb.pd = 0;
  const at = new Map(n.blocks.map(b => [b.id, b]));
  n.blocks = [n.blocks[0], ...D.nb.P.map(p => ({ ...at.get(p.id) || { id: p.id, indent: 0 }, text: p.aid ? `![](img:${p.aid})` : '', pg: nbPg(p) })), ...n.blocks.slice(1).filter(b => !b.pg)]; // y sus tarjetas, detrás
  NC.delete(n.id);
  stamp(n);
  save();
  OC.ask = 1;
  OC.nb = n.id;
  ocSoon(2500);
}
async function nbClose() {
  const D = DW;
  if (!D || D.bye) return;
  D.bye = 1;
  nbTxEnd();
  if (D.rec) await lcEnd();
  lcStop();
  if (D.sp) spOff();
  dwCancel();
  closePop(false);
  clearTimeout(D.lt);
  cancelAnimationFrame(D.gl);
  (S.settings.nbAt ||= {})[D.nid] = D.i;
  (S.settings.nbY ||= {})[D.nid] = [D.i, Math.round(D.y)];
  await nbSave();
  D.nb.P.forEach(p => { p.c = null; });
  DW = null;
  DWG.P.clear();
  DWG.g = null;
  document.body.classList.remove('dw-on');
  if (!S) return;
  save();
  renderSidebar();
  if (document.body.classList.contains('lp-open')) renderList();
  if (cur === D.nid) { if (onPhone()) phLeave(); else { const x = S.recent.find(i => i !== cur && S.notes[i] && !isNb(S.notes[i])); x ? openNote(x) : openView('today'); } }
  phSync();
  dwEl.classList.add('out');
  setTimeout(() => { if (!DW) { dwEl.hidden = true; dwEl.innerHTML = ''; dwEl.classList.remove('nb'); } }, RM() ? 0 : 200);
}

/* ---------- leer o escribir ---------- */
function nbRead(on) {
  const D = DW, b = dwEl.querySelector('[data-dw=read]');
  D.read = !!on;
  dwEl.classList.toggle('rd', D.read);
  b.innerHTML = sv(on ? NBI.write : NBI.read, 22);
  const l = on ? LX('Escribir', 'Write') : LX('Leer', 'Read');
  b.setAttribute('aria-label', l); b.title = l;
  D.sel.clear();
  D.sp && document.body.classList.contains('dwsv') ? spFit() : dwDraw();
}

/* ---------- de letra a texto ----------
   Lo seleccionado se dibuja solo, en negro sobre blanco, y lo lee el mismo lector que las fotos. */
async function nbToText(card) {
  const D = DW, L = [...D.sel].filter(s => s.t === 'p'), b = L.length && dwAll(L);
  const typed = [...D.sel].filter(isTxt).map(s => s.s);
  if (card && !L.length) return nbCards(D.nb.n, typed.join(' '));
  if (!L.length) return;
  const w = b[2] - b[0], h = b[3] - b[1], z = Math.min(3, Math.max(1, 1400 / Math.max(w, h * 1.4))), pad = 40, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = Math.round(w * z + pad * 2); cv.height = Math.round(h * z + pad * 2);
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(z, 0, 0, z, pad - b[0] * z, pad - b[1] * z);
  dwInk(g, L.map(s => ({ ...s, c: '' })), false);
  const q = dwEl.querySelector('.dw-q');
  q.classList.add('busy');
  let R = null;
  try { R = await ocImg(cv); } catch (e) { /* no se puede leer aquí */ }
  if (DW !== D) return;
  q.classList.remove('busy');
  const T = (R || []).map(l => l.t.replace(/\s{2,}/g, ' ').trim()).filter(Boolean);
  if (!T.length) return toast(R ? LX('No he entendido la letra. Prueba a seleccionar menos.', 'I could not make out the writing. Try selecting less.') : LX('En este dispositivo no se puede leer la letra', 'Handwriting cannot be read on this device'));
  if (card) return nbCards(D.nb.n, [...typed, ...T].join(' '));
  const N = Math.max(1, T.length), fs = Math.round(Math.max(15, Math.min(44, (h / N) * 0.62))), x = { t: 'x', c: L[0].c, w: fs, p: [Math.round(b[0]), Math.round(b[1]), 1], s: T.join('\n'), W: Math.round(Math.max(w, 120, D.nb.S[0] - b[0] - 24)) }, was = new Set(L);
  D.sel = new Set([x]);
  nbPush([...D.L.filter(s => !was.has(s)), x]);
  toast(LX('Convertido en texto', 'Turned into text'), { label: 'Deshacer', fn: () => DW === D && dwStep(-1) });
}

/* ---------- las hojas, todas a la vez ---------- */
/* las hojas en la vista previa de Buscar y al mantener pulsado un cuaderno: la que toca y las de al lado */
function nbPeek(n, bid, k = 4) {
  const P = nbPages(n), j = Math.max(0, bid ? P.findIndex(b => b.id === bid) : (S.settings.nbAt || {})[n.id] || 0), a = Math.max(0, Math.min(j, P.length - k));
  return `<div class="nb-pk" data-nbpk="${n.id}">${P.slice(a, a + k).map((b, i) => `<figure data-pk-go="${b.id}" data-pg="${b.id}"${bid === b.id ? ' class="hl"' : ''}><figcaption>${a + i + 1}</figcaption></figure>`).join('')}</div>`;
}
function nbPeekFill(el) {
  const q = el.querySelector('.nb-pk'), n = q && S.notes[q.dataset.nbpk];
  if (n && q.clientWidth) for (const f of q.children) { const b = n.blocks.find(x => x.id === f.dataset.pg); if (b?.pg) f.prepend(nbThumb(nbLoad(b, nbSize(n)), f.clientWidth, n)); }
}
function nbThumb(p, w, n = DW.nb.n) {
  const W = nbSize(n)[0], H = p.H, dark = nbShade(p, n), r = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'), g = cv.getContext('2d'), z = (w * r) / W;
  cv.width = Math.round(w * r); cv.height = Math.round(H * z);
  g.setTransform(z, 0, 0, z, 0, 0);
  nbBack(g, p, W, H, dark, p.bg);
  dwInk(g, p.L, dark);
  if (p.pg && !p.bg) pdPage(pdId(p.pg), p.pg.i, cv.width).then(b => { nbBack(g, p, W, H, false, b); dwInk(g, p.L, false); }, () => 0);
  else if (p.L.some(s => s.f || (s.t === 'i' && !OBI.get(s.d)?.ok))) obReady(p.L).then(() => { nbBack(g, p, W, H, dark, p.bg); dwInk(g, p.L, dark); });
  return cv;
}
function nbGrid() {
  const D = DW, old = dwEl.querySelector('.nb-g'), y = old?.querySelector('.nb-gs').scrollTop;
  D.nb.P[D.i].L = D.L;
  old?.remove();
  const el = document.createElement('div');
  el.className = 'nb-g';
  if (old) el.classList.add('still');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', LX('Las hojas', 'Pages'));
  el.innerHTML = `<div class="nb-gh"><b>${D.nb.P.length} ${D.nb.P.length === 1 ? LX('hoja', 'page') : LX('hojas', 'pages')}</b><button data-dw="gx" aria-label="${tr('Cerrar')}">${sv(PI.x, 22)}</button></div><div class="nb-gs"><div class="nb-gg" style="--r:${D.nb.S[0]}/${D.nb.P[0].H}">${D.nb.P.map((p, i) => `<div class="nb-p${i === D.i ? ' on' : ''}" data-i="${i}"${p.H !== D.nb.P[0].H ? ` style="--r:${D.nb.S[0]}/${p.H}"` : ''}><button data-dw="pg" aria-label="${LX('Hoja', 'Page')} ${i + 1}"></button><span>${i + 1}</span><button data-dw="pm" aria-haspopup="menu" aria-label="${LX('Opciones de la hoja', 'Page options')} ${i + 1}">${sv(DOTS, 18)}</button></div>`).join('')}<button class="nb-pn" data-dw="gadd">${sv(PI.plus, 24)}<span>${LX('Nueva hoja', 'New page')}</span></button></div></div>`;
  dwEl.append(el);
  const io = new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const p = DW?.nb.P[+e.target.dataset.i]; if (p) e.target.querySelector('button').append(nbThumb(p, 170)); }), { root: el.querySelector('.nb-gs'), rootMargin: '300px' });
  el.querySelectorAll('.nb-p').forEach(x => io.observe(x));
  if (y != null) el.querySelector('.nb-gs').scrollTop = y; else el.querySelector('.nb-p.on')?.scrollIntoView({ block: 'center' });
}
const nbGridOff = () => { const g = dwEl.querySelector('.nb-g:not(.out)'); if (!g) return false; g.classList.add('out'); setTimeout(() => g.remove(), RM() ? 0 : 180); return true; };
function nbPageMenu(at, i) {
  const D = DW, P = D.nb.P, p = P[i], move = k => { const Q = P.slice(); Q.splice(i, 1); Q.splice(i + k, 0, p); nbPagesDo(Q); };
  popMenu(at, [
    { label: LX('Añadir una detrás', 'Add one after'), ic: PI.plus, fn: () => nbAdd(i, p.pp) },
    { label: LX('Duplicar', 'Duplicate'), ic: DWI.dup, fn: () => { p.L = i === D.i ? D.L : p.L; const Q = P.slice(); Q.splice(i + 1, 0, { ...nbNewPage(p.pp), pg: p.pg, H: p.H, L: p.L.map(s => ({ ...s, ...(s.id && { id: uid() }) })) }); nbPagesDo(Q); } },
    ...(p.pg ? [] : [{ label: LX('Cambiar el papel…', 'Change the paper…'), ic: PI.notes, fn: () => nbPaperPick(p) }]),
    ...(i ? [{ label: LX('Mover antes', 'Move earlier'), ic: PI.up, fn: () => move(-1) }] : []),
    ...(i < P.length - 1 ? [{ label: LX('Mover después', 'Move later'), ic: PI.down, fn: () => move(1) }] : []),
    { label: LX('Eliminar la hoja', 'Delete the page'), ic: PI.bin, danger: 1, sep: 1, fn: () => { const Q = P.filter(x => x !== p); if (!Q.length) Q.push(nbNewPage(NBP[p.pp] ? p.pp : D.nb.n.nb.p)); nbPagesDo(Q, Math.max(0, i - 1)); toast(LX('Hoja eliminada', 'Page deleted'), { label: 'Deshacer', fn: () => DW === D && dwStep(-1) }); } }]);
}
const nbPaperBtns = on => Object.entries(NBP).map(([k, [es, en]]) => `<button type="button" role="radio" aria-checked="${k === on}" class="nb-pp${k === on ? ' on' : ''}" data-pp="${k}"><canvas width="132" height="168"></canvas><span>${LX(es, en)}</span></button>`).join('');
const nbPaperDraw = (el, dark = effDark()) => el.querySelectorAll('[data-pp] canvas').forEach(c => { const g = c.getContext('2d'); g.setTransform(0.33, 0, 0, 0.33, 0, 0); nbPaper(g, c.parentElement.dataset.pp, 400, 509, dark); });
function nbPaperPick(p) {
  const D = DW, d = modal(`<h2>${LX('El papel', 'The paper')}</h2><div class="nb-ps" role="radiogroup">${nbPaperBtns(p.pp)}</div><label class="sw nb-all"><span><b>${LX('Ponerlo en todas las hojas', 'Use it on every page')}</b></span><input type="checkbox"><i></i></label><div class="act"><button class="btn pri" data-close>${tr('Listo')}</button></div>`);
  nbPaperDraw(d);
  let k = p.pp;
  const put = () => { const all = d.querySelector('.nb-all input').checked; D.nb.P[D.i].L = D.L; if (all) D.nb.n.nb.p = k; for (const q of all ? D.nb.P.filter(q => !q.pg) : [p]) if (q.pp !== k) { q.pp = k; q.dirty = 1; } D.nb.pd = 1; nbDirty({}); dwDraw(); if (dwEl.querySelector('.nb-g')) nbGrid(); };
  d.addEventListener('click', e => { const b = e.target.closest('[data-pp]'); if (!b) return; k = b.dataset.pp; d.querySelectorAll('[data-pp]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); put(); });
  d.querySelector('.nb-all input').addEventListener('change', put);
}

/* ---------- los menús ---------- */
function nbMenu(at) {
  const D = DW, set = dwSet(), n = D.nb.n;
  popMenu(at, [
    ...(onPhone() && !onTab() ? [...lcItems(dwEl.querySelector('[data-dw=more]')), { label: D.sp ? LX('Los apuntes de abajo…', 'The notes below…') : LX('Con los apuntes debajo…', 'With the notes below…'), ic: NBI.split, fn: () => spMenu(dwEl.querySelector('[data-dw=more]')) }] : []),
    { label: LX('Añadir una hoja', 'Add a page'), ic: PI.plus, fn: () => { nbAdd(D.i); nbGo(D.i + 1); } },
    ...(D.nb.P[D.i].pg ? [] : [{ label: LX('Cambiar el papel…', 'Change the paper…'), ic: PI.notes, fn: () => nbPaperPick(D.nb.P[D.i]) }]),
    ...(pdHas() ? [{ label: LX('Añadir las hojas de un PDF…', 'Add the pages of a PDF…'), ic: PI.pdf, fn: () => pdPick({ add: 1 }) }] : []),
    ...(uses('rev') ? [{ label: LX('Tarjetas del cuaderno…', 'Notebook cards…'), ic: PI.review, n: nbDeck(n).length || '', fn: () => nbCards(n) }] : []),
    ...(D.L.some(s => s.t === 'c') || tpHas(n) ? [{ label: LX('Repasar también lo tapado', 'Review what is covered too'), ic: PI.review, ckd: !!n.tp, fn: () => { tpSet(n, !n.tp); toast(n.tp ? LX('Lo que tapes saldrá en el repaso', 'What you cover will come up in Review') : LX('Las cintas ya no salen en el repaso', 'Tape no longer comes up in Review')); } }] : []),
    { label: LX('Tapa y nombre…', 'Cover and name…'), ic: PCI(PIECES.find(p => p[0] === 'books')), fn: () => nbDialog(n) },
    ...(set.pen ? [{ label: LX('Escribir también con el dedo', 'Write with your finger too'), ic: DWI.hand, ckd: !!set.fing, fn: () => { set.fing = set.fing ? 0 : 1; save(); } }] : []),
    ...(effDark() || n.nb.w ? [{ label: LX('Papel blanco en modo oscuro', 'White paper in dark mode'), ic: PI.sun, ckd: !!n.nb.w, fn: () => { n.nb.w = n.nb.w ? 0 : 1; stamp(n); save(); dwBar(); dwDraw(); } }] : []),
    { label: tr('Exportar a PDF'), ic: PI.pdf, fn: async () => { await nbSave(); saveFile(safeName(titleOf(n)) + '.pdf', await nbPdf(n)); } },
    { label: LX('Vaciar la hoja', 'Clear the page'), ic: PI.bin, danger: 1, sep: 1, fn: () => { if (D.L.length) nbPush([]); } }]);
}
/* crear uno o cambiar su tapa */
function nbDialog(n, folder = '') {
  const v = n ? { ...n.nb } : { c: Object.keys(NBC)[Object.values(S.notes).filter(isNb).length % 8], p: onPhone() && !onTab() ? 'wide' : 'lines', f: 'v' };
  const d = modal(`<h2>${n ? LX('Tapa y nombre', 'Cover and name') : LX('Nuevo cuaderno', 'New notebook')}</h2><form class="nb-d"><div class="nb-dt"><div class="nb-dc"></div><div><label for="nbn">${tr('Nombre')}</label><input class="inp" id="nbn" maxlength="80" autocomplete="off" placeholder="${LX('Biología, Historia…', 'Biology, History…')}" value="${n ? esc(titleOf(n)) : ''}"${onPhone() && !n ? '' : ' autofocus'}><div class="nb-cs" role="radiogroup" aria-label="${LX('Color de la tapa', 'Cover colour')}">${Object.entries(NBC).map(([k, c]) => `<button type="button" role="radio" data-nc="${k}" aria-label="${k}"><i style="background:${c}"></i></button>`).join('')}</div></div></div>${n ? '' : `${pdHas() ? `<button type="button" class="nb-pdf" data-pdf>${sv(PI.pdf, 22)}<span><b>${LX('Abrir un PDF', 'Open a PDF')}</b><small>${LX('Apuntes o diapositivas, para escribir encima', 'Class notes or slides, to write on them')}</small></span></button>` : ''}<h3>${LX('Papel', 'Paper')}</h3><div class="nb-ps" role="radiogroup" aria-label="${LX('Papel', 'Paper')}">${nbPaperBtns(v.p)}</div><h3>${LX('Forma', 'Shape')}</h3><div class="chc-seg nb-f" role="radiogroup" aria-label="${LX('Forma', 'Shape')}">${Object.entries(NBF).map(([k, f]) => `<button type="button" role="radio" data-nf="${k}">${LX(f[2], f[3])}</button>`).join('')}</div>`}<div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${n ? tr('Guardar') : LX('Crear', 'Create')}</button></div></form>`), i = d.querySelector('#nbn');
  d.classList.add('nbm');
  const draw = () => { d.querySelector('.nb-dc').innerHTML = nbCover({ nb: v }, i.value.trim() || LX('Sin nombre', 'Untitled')); for (const [k, a] of [['nc', 'c'], ['pp', 'p'], ['nf', 'f']]) d.querySelectorAll(`[data-${k}]`).forEach(b => { const on = b.dataset[k] === v[a]; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); };
  draw();
  if (!n) nbPaperDraw(d);
  i.addEventListener('input', draw);
  d.addEventListener('click', e => { if (e.target.closest('[data-pdf]')) { pdPick({ folder, c: v.c }); return; } const b = e.target.closest('[data-nc],[data-pp],[data-nf]'); if (!b) return; if (b.dataset.nc) v.c = b.dataset.nc; if (b.dataset.pp) v.p = b.dataset.pp; if (b.dataset.nf) v.f = b.dataset.nf; draw(); });
  d.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const t = i.value.trim();
    closeModal(true);
    if (n) { n.nb = v; n.blocks[0].text = t || LX('Cuaderno', 'Notebook'); stamp(n); save(); if (DW) dwDraw(); else { renderSidebar(); if (document.body.classList.contains('lp-open')) renderList(); } return; }
    const m = mkNote([t || LX('Cuaderno', 'Notebook'), { text: '', pg: { p: v.p } }], { folder });
    m.nb = v;
    save();
    nbOpen(m.id);
  });
}

/* ---------- la tapa y el estante ---------- */
const nbCover = (n, t) => `<span class="nbc" style="--nc:${NBC[n.nb.c] || NBC.blue}"><b translate="no">${esc(t)}</b></span>`;
function nbShelf(L) {
  const all = L.filter(isNb);
  if (!uses('books') || SEL.on || !/^(all|folder|other)$/.test(filt.kind) || (!all.length && modeOf() !== 'study')) return '';
  return `<section class="nbs" aria-label="${LX('Cuadernos', 'Notebooks')}"><div class="nbs-l"><button class="nbn" data-nbnew aria-label="${LX('Nuevo cuaderno', 'New notebook')}"><i>${sv(PI.plus, 24)}</i><small>${LX('Nuevo', 'New')}</small></button>${all.map(n => `<button class="nbk" data-nbk="${n.id}">${nbCover(n, titleOf(n))}<small>${n.lk ? sv(PI.lock, 13) : ''}${nbPages(n).length || 1} ${nbPages(n).length > 1 ? LX('hojas', 'pages') : LX('hoja', 'page')}</small></button>`).join('')}</div></section>`;
}
const nbRest = L => (uses('books') && !SEL.on && /^(all|folder|other)$/.test(filt.kind) ? L.filter(n => !isNb(n)) : L);
$('#lp').addEventListener('click', e => { const k = e.target.closest('[data-nbk]'); if (k) return openNote(k.dataset.nbk); if (e.target.closest('[data-nbnew]')) nbDialog(null, filt.kind === 'folder' ? filt.val : ''); });
$('#lp').addEventListener('contextmenu', e => { const k = e.target.closest('[data-nbk]'); if (k) { e.preventDefault(); e.stopPropagation(); noteMenu({ x: e.clientX, y: e.clientY }, k.dataset.nbk); } });
CMDS.push({ id: 'book', g: 'Nota', note: 1, label: 'Nuevo cuaderno', d: 'Hojas para escribir a mano', kw: 'cuaderno libreta hojas mano lapiz apuntes goodnotes notebook handwriting pages', gl: '▯', run: () => setTimeout(() => nbDialog(null), 30) });

/* ---------- al llegar desde el buscador ---------- */
function nbMark(bid, words) {
  const D = DW, i = D.nb.P.findIndex(p => p.id === bid), b0 = D.nb.n.blocks.find(b => b.id === bid);
  if (i < 0 || !b0 || !words?.length) return;
  const H = pgLines(b0).filter(l => words.some(w => nrm(l[0]).includes(w))).flatMap(l => l[1]);
  if (!H.length) return;
  const W = D.nb.S[0], h = D.nb.P[i].H;
  D.hl = { i, H: H.map(q => [(q[0] / 1000) * W - 6, (q[1] / 1000) * h - 4, (q[2] / 1000) * W + 12, (q[3] / 1000) * h + 8]) };
  nbUse(i);
  D.y = D.hl.H[0][1] - (dwEl.clientHeight * 0.36) / D.z;
  dwDraw();
  setTimeout(() => { if (DW === D) { D.hl = null; dwDraw(); } }, 4000);
}

/* ---------- en PDF: cada hoja, una página entera ---------- */
async function nbPdf(n) {
  const S0 = nbSize(n), W = S0[0], w = W > S0[1] ? 842 : 595, out = [], pos = [], enc = new TextEncoder();
  let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); len += b.length; }, obj = (i, s) => { pos[i] = len; put(`${i} 0 obj\n${s}\nendobj\n`); }, P = nbPages(n);
  put('%PDF-1.4\n');
  const K = [];
  for (let i = 0; i < P.length; i++) {
    const p = nbLoad(P[i], S0), H = p.H, h = Math.round((w * H) / W), bg = p.pg && await pdPage(pdId(p.pg), p.pg.i, W * 2).catch(() => null), cv = document.createElement('canvas'), g = cv.getContext('2d'), z = 2;
    cv.width = W * z; cv.height = H * z;
    g.setTransform(z, 0, 0, z, 0, 0);
    await obReady(p.L);
    nbBack(g, p, W, H, false, bg);
    dwInk(g, p.L, false, { open: 1 });
    const jpg = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer()), o = 3 + i * 3, c = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
    K.push(`${o} 0 R`);
    obj(o, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I ${o + 1} 0 R>>>>/Contents ${o + 2} 0 R>>`);
    pos[o + 1] = len;
    put(`${o + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); put(jpg); put('\nendstream\nendobj\n');
    obj(o + 2, `<</Length ${c.length}>>\nstream\n${c}\nendstream`);
  }
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${P.length}/Kids[${K.join(' ')}]>>`);
  const at = len, N = pos.length;
  put(`xref\n0 ${N}\n0000000000 65535 f \n${pos.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
  return new Blob(out, { type: 'application/pdf' });
}
