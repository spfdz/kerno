/* ---------- escribir encima de un PDF ----------
   El PDF se guarda entero, una sola vez, como un archivo más: { t: 'pdf', d, name, ps: [alto de cada página], pt: [su texto] }.
   Cada hoja del cuaderno dice cuál es la suya: b.pg = { p: 'pdf', d: 'file:ID', i: página }. Se dibuja con PDF.js (Mozilla,
   Apache 2.0) a la medida de la pantalla, así que se ve nítida aunque se acerque, y su texto se puede buscar. */
const PD = { lib: null, D: new Map(), off: false, Q: null, scan: null };
const pdHas = () => !!window.__TAURI__ && !PD.off;
const pdAt = f => new URL('pdf/' + f, document.baseURI).href;
const pdId = pg => String(pg?.d || '').slice(5);
/* lo que nombra a sus archivos, en el texto o en la hoja: para guardarlos, compartirlos y no borrarlos */
const blkRefs = b => (b.pg?.d ? b.text + ' ' + b.pg.d : b.text);
async function pdLib() {
  PD.lib ||= import(pdAt('pdf.js')).then(m => { m.GlobalWorkerOptions.workerSrc = pdAt('pdf.worker.js'); return m; });
  try { return await PD.lib; } catch (e) { PD.lib = null; throw e; }
}
async function pdOpen(bytes) {
  const L = await pdLib();
  return L.getDocument({ data: bytes, cMapUrl: pdAt('cmaps/'), cMapPacked: true, standardFontDataUrl: pdAt('standard_fonts/'), wasmUrl: pdAt('wasm/'), isEvalSupported: false, verbosity: 0 }).promise;
}
const pdDoc = id => { if (!PD.D.has(id)) { const a = S.assets[id]; PD.D.set(id, a?.d ? dataToBlob(a.d).arrayBuffer().then(b => pdOpen(new Uint8Array(b))) : Promise.reject(new Error('pdf'))); PD.D.get(id).catch(() => PD.D.delete(id)); } return PD.D.get(id); };
/* una página, con tantos puntos de ancho como se pida */
async function pdPage(id, i, wide) {
  const doc = await pdDoc(id), pg = await doc.getPage(i + 1), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: wide / v0.width }), cv = document.createElement('canvas');
  cv.width = Math.round(v.width); cv.height = Math.round(v.height);
  await pg.render({ canvas: cv, canvasContext: cv.getContext('2d'), viewport: v, background: '#fff' }).promise;
  pg.cleanup();
  return cv;
}
/* sus líneas de texto, con su sitio en tanto por mil */
async function pdText(pg) {
  const v = pg.getViewport({ scale: 1 }), T = await pg.getTextContent(), L = [];
  let l = null;
  const end = () => { if (l?.t.trim()) L.push([l.t.replace(/\s+/g, ' ').trim(), [[l.x, l.y, l.r - l.x, l.b - l.y].map((q, k) => Math.round((q / (k % 2 ? v.height : v.width)) * 1000))]]); l = null; };
  for (const it of T.items) {
    if (it.str == null) continue;
    const [x, y] = v.convertToViewportPoint(it.transform[4], it.transform[5]), h = Math.abs(it.height || Math.hypot(it.transform[2], it.transform[3])) || 8, w = it.width || 0;
    if (l && it.str && (Math.abs(y - l.y0) > h * 0.6 || x < l.r - h * 4)) end();
    if (it.str) {
      if (!l) l = { t: '', x, y: y - h, r: x, b: y + h * 0.25, y0: y };
      l.t += (l.t && !/\s$/.test(l.t) && !/^\s/.test(it.str) && x - l.r > h * 0.18 ? ' ' : '') + it.str;
      l.x = Math.min(l.x, x); l.r = Math.max(l.r, x + w); l.y = Math.min(l.y, y - h);
    }
    if (it.hasEOL) end();
  }
  end();
  return L;
}

/* ---------- abrirlo ---------- */
function pdPick(o = {}) {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = 'application/pdf,.pdf'; i.hidden = true;
  i.addEventListener('change', () => { const f = i.files[0]; i.remove(); if (f) pdIn(f, o); });
  document.body.append(i);
  i.click();
}
/* o: { folder } hace un cuaderno nuevo · { add: 1 } añade sus páginas al que está abierto */
async function pdIn(f, o = {}) {
  if (f.size > 150e6) return toast(LX('Ese PDF es demasiado grande: el máximo son 150 MB', 'That PDF is too large: the limit is 150 MB'));
  const d = modal(`<h2>${LX('Abriendo el PDF', 'Opening the PDF')}</h2><p class="small" translate="no">${esc(f.name)}</p><div class="pd-b"><i></i></div><p class="small pd-n" role="status">${LX('Preparando las páginas…', 'Preparing the pages…')}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button></div>`), bar = d.querySelector('.pd-b i'), say = d.querySelector('.pd-n'), D = DW;
  const fail = m => { closeModal(); toast(m); };
  let doc, ps = [], pt = [];
  try {
    const buf = await f.arrayBuffer();
    doc = await pdOpen(new Uint8Array(buf));
    const N = doc.numPages;
    if (N > 1000) return fail(LX('Ese PDF tiene más de 1000 páginas', 'That PDF has more than 1000 pages'));
    for (let i = 0; i < N; i++) {
      if (!d.isConnected) return doc.loadingTask?.destroy();
      const pg = await doc.getPage(i + 1), v = pg.getViewport({ scale: 1 });
      ps.push(Math.round((v.height / v.width) * 1000) / 1000);
      let L = null;
      try { L = await pdText(pg); } catch (e) { /* una página rara: se ve igual */ }
      pt.push(L?.length ? L : null); // sin texto: puede ser una foto escaneada
      pg.cleanup();
      bar.style.transform = `scaleX(${(i + 1) / N})`;
      say.textContent = LX(`Página ${i + 1} de ${N}`, `Page ${i + 1} of ${N}`);
    }
  } catch (e) {
    if (!d.isConnected) return;
    if (e?.name === 'PasswordException') return fail(LX('Ese PDF tiene contraseña. Guárdalo sin ella y vuelve a abrirlo.', 'That PDF has a password. Save it without one and open it again.'));
    if (e?.name !== 'InvalidPDFException' && !PD.D.size) PD.off = !doc && /import|fetch|worker/i.test(String(e?.message));
    return fail(LX('No se ha podido abrir ese PDF', 'That PDF could not be opened'));
  }
  const data = await readURL(f);
  if (!d.isConnected || !S) return;
  const id = uid(), name = f.name.replace(/\.pdf$/i, '').slice(0, 80);
  S.assets[id] = { t: 'pdf', d: data.replace(/^data:[^,]*,/, 'data:application/pdf;base64,'), name: f.name, size: f.size, ps, pt };
  assetsDirty = true;
  PD.D.set(id, Promise.resolve(doc));
  const pages = ps.map((r, i) => ({ p: 'pdf', d: 'file:' + id, i }));
  closeModal(true);
  if (o.add && D && DW === D) {
    const P = D.nb.P.slice(), at = D.i;
    P.splice(at + 1, 0, ...pages.map(pg => nbLoad({ id: uid(), pg })));
    P.slice(at + 1, at + 1 + pages.length).forEach(p => { p.dirty = 1; });
    nbPagesDo(P);
    nbGo(at + 1);
  } else {
    const n = mkNote([name, ...pages.map(pg => ({ text: '', pg }))], { folder: o.folder || '' });
    n.nb = { c: o.c || 'ink', p: 'lines', f: ps[0] < 1 ? 'h' : 'v' };
    save();
    setTimeout(() => nbOpen(n.id), 60);
  }
  setTimeout(() => pdScan(id), 4000);
}

/* ---------- pintar su página ---------- */
/* lo que hay para ahora, y si hace falta mejor, se pide */
function pdBack(p, k) {
  const W = DW.nb.S[0], want = Math.min(3200, Math.round(W * k));
  if (!p.bg || p.bg.width < want * 0.92) { p.want = want; pdNext(); }
  return p.bg;
}
function pdNext() {
  const D = DW;
  if (PD.Q || !D?.nb) return;
  const p = D.nb.P.filter(q => q.want).sort((a, b) => Math.abs(D.nb.P.indexOf(a) - D.i) - Math.abs(D.nb.P.indexOf(b) - D.i))[0];
  if (!p) return;
  const w = p.want;
  p.want = 0;
  PD.Q = pdPage(pdId(p.pg), p.pg.i, w).then(cv => { p.bg = cv; p.c = null; }, () => { p.bad = 1; }).finally(() => { PD.Q = null; if (DW === D) { dwDraw(); if (!p.bad) pdNext(); } });
}

/* ---------- su texto ---------- */
const pdLines = pg => S?.assets[pdId(pg)]?.pt?.[pg.i] || [];
/* todo lo que se puede leer en una hoja: lo del PDF, lo escrito con el teclado y lo escrito a mano */
function pgLines(b) {
  const x = b.text && imParse(b.text)[0], a = x && S.assets[x.id], T = b.pg.p === 'pdf' ? pdLines(b.pg) : [], [W, H] = [a?.w || 800, a?.h || 1131], out = T.slice(), seen = new Set(T.map(l => nrm(l[0])));
  for (const s of a?.ink?.s || []) if (isTxt(s)) { const q = obBox(s); nbLines(s).forEach((t, i) => { if (t && !seen.has(nrm(t))) { seen.add(nrm(t)); out.push([t, [[(q[0] / W) * 1000, ((q[1] + i * s.w * NBL) / H) * 1000, ((q[2] - q[0]) / W) * 1000, ((s.w * NBL) / H) * 1000]]]); } }); }
  for (const l of a?.tx?.L || []) if (!seen.has(nrm(l[0]))) out.push(l);
  return out;
}
const blkText = b => (b.pg ? pgLines(b).map(l => l[0]).join('\n') : ocOf(b.text));
/* las páginas escaneadas se leen poco a poco, con el mismo lector que las fotos */
async function pdScan(id) {
  if (PD.scan || !S || !ocHas() || S.settings.ocr === false || (window.__ocrAuto === false && !OC.seen)) return;
  const T = S.assets[id]?.pt?.map((l, i) => (l ? -1 : i)).filter(i => i >= 0) || [];
  if (!T.length) return;
  PD.scan = id;
  let k = 0;
  for (const i of T.slice(0, 300)) {
    while (S && (OC.busy || document.hidden || KAI_BUSY() || DWG.g || Date.now() - ocKey < 900)) await new Promise(r => setTimeout(r, 700));
    if (!S?.assets[id]) break;
    let L = [];
    try { L = (await ocImg(await pdPage(id, i, 1500))).map(l => [l.t, l.b]); } catch (e) { if (OC.off) break; }
    const a = S?.assets[id];
    if (!a) break;
    const pt = a.pt.slice();
    pt[i] = L;
    S.assets[id] = { ...a, pt };
    if (++k % 8 === 0 || i === T.at(-1)) { FILES.ids?.delete(id); assetsDirty = true; save(); for (const n of Object.values(S.notes)) if (n.nb) NC.delete(n.id); }
  }
  PD.scan = null;
}
CMDS.push({ id: 'pdfin', g: 'Nota', note: 1, label: 'Abrir un PDF', d: 'Para escribir y subrayar encima', kw: 'pdf abrir importar subrayar anotar apuntes diapositivas annotate highlight open slides', gl: 'pdf', run: () => setTimeout(() => pdPick(), 30) });
