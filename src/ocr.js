/* ---------- el texto de las fotos ----------
   Kerno lee lo que pone en las fotos y en los dibujos para que se encuentren al buscar, para pasarlo a la nota y para que
   KernoAI lo tenga en cuenta. Lo hace ocr/worker.js, en el dispositivo y aparte: aquí solo se le van dando de una en una,
   cuando no se está escribiendo. Lo leído se guarda con la foto: a.tx = { v, L: [[línea, [cajas]]] }, así que en una nota con
   contraseña queda cifrado con ella. */
const OCV = 1, OCI = '<path d="M4 8.500V6.500A2.500 2.500 0 0 1 6.500 4h2M15.500 4h2A2.500 2.500 0 0 1 20 6.500v2M20 15.500v2a2.500 2.500 0 0 1-2.500 2.500h-2M8.500 20h-2A2.500 2.500 0 0 1 4 17.500v-2"/><path d="M8.500 9V8.500h7V9M12 8.500v7M10.500 15.500h3"/>';
const OC = { w: null, P: new Map(), Q: [], no: new Set(), n: 0, off: false, busy: null, seen: 0 };
const ocHas = () => !!(window.__ocr || (window.__TAURI__ && !OC.off));
const ocOk = a => !!a?.d && !a.lk && /^data:image\/(jpe?g|png|webp|gif|bmp)/i.test(a.d);
const ocNew = id => { const a = S?.assets[id]; return ocOk(a) && a.tx?.v !== OCV && !OC.no.has(id); };
/* las líneas de una foto, una por renglón */
const ocText = id => (S?.assets[id]?.tx?.L || []).map(l => l[0]).join('\n');
/* lo que añade una línea de la nota: el texto de sus fotos, si las tiene */
const ocOf = t => (/^!\[/.test(t) && t.includes('(img:') ? imParse(t).map(x => ocText(x.id)).filter(Boolean).join('\n') : '');

/* ---------- el lector ---------- */
function ocWorker() {
  if (OC.w) return OC.w;
  const w = new Worker('ocr/worker.js');
  w.onmessage = e => { const r = e.data, p = OC.P.get(r.id); OC.P.delete(r.id); r.err ? p?.no(new Error(r.err)) : p?.ok(r); };
  w.onerror = e => { e.preventDefault(); OC.P.forEach(p => p.no(new Error('worker'))); OC.P.clear(); ocBye(); };
  return (OC.w = w);
}
function ocBye() { OC.w?.terminate(); OC.w = null; }
/* una imagen suelta (un canvas o un ImageBitmap): sus líneas */
async function ocImg(src) {
  if (window.__ocr) return window.__ocr(src);
  clearTimeout(OC.bye);
  const im = await createImageBitmap(src), k = ++OC.n;
  try {
    const L = (await new Promise((ok, no) => { const w = ocWorker(); OC.P.set(k, { ok, no }); w.postMessage({ id: k, img: im }, [im]); })).L;
    OC.seen = 1;
    return L;
  } catch (e) {
    if ((e.message === 'worker' || e.name === 'SecurityError') && !OC.seen) OC.off = true; // aquí no se puede leer: no se vuelve a intentar
    throw e;
  } finally { clearTimeout(OC.bye); OC.bye = setTimeout(ocBye, 60000); } // el lector ocupa memoria: si no hay más fotos, se cierra
}
async function ocRead(id) {
  const a = S?.assets[id];
  if (!ocOk(a)) return null;
  if (a.tx?.v === OCV) return a.tx;
  const L = window.__ocr ? await window.__ocr(a) : await ocImg(dataToBlob(a.d));
  const tx = { v: OCV, L: L.map(l => [l.t, l.b]) };
  if (!S || S.assets[id] !== a) return tx;
  S.assets[id] = { ...a, tx }; // otro objeto: así se vuelve a guardar, y en una nota protegida, a cifrar
  FILES.ids?.delete(id);
  assetsDirty = true;
  save();
  for (const n of Object.values(S.notes)) if (n.blocks.some(b => b.text.includes(id))) NC.delete(n.id);
  if (!$('#pal').hidden && $('#pq').value.trim()) runSearch(true);
  return tx;
}

/* ---------- las que faltan, sin que se note ---------- */
let ocT = 0, ocKey = 0;
addEventListener('keydown', () => { ocKey = Date.now(); }, { capture: true, passive: true });
addEventListener('pointerdown', () => { ocKey = Date.now(); }, { capture: true, passive: true });
function ocSoon(ms = 1500) { if (ocT || !ocHas() || S?.settings.ocr === false || !(window.__ocrAuto !== false || OC.seen || OC.ask)) return; ocT = setTimeout(ocNext, ms); }
async function ocNext() {
  ocT = 0;
  if (!S || !ocHas() || S.settings.ocr === false || OC.busy) return;
  if (document.hidden || Date.now() - ocKey < 1200 || KAI_BUSY()) return ocSoon(1500);
  const id = ocPick();
  if (!id) return;
  OC.busy = id;
  try { await ocRead(id); } catch (e) { OC.no.add(id); }
  OC.busy = null;
  ocSoon(250);
}
const KAI_BUSY = () => !!EXT.aiBusy?.();
/* primero las de la nota que se está viendo; luego, las demás, de la última a la primera */
function ocPick() {
  const of = n => { if (!n || n.lk && !LK.on.has(n.id)) return null; for (const b of n.blocks) if (b.text.startsWith('![')) for (const x of imParse(b.text)) if (ocNew(x.id)) return x.id; return null; };
  const first = of(S.notes[cur]); // la nota abierta
  if (first || window.__ocrAuto === false) return first;
  for (const n of Object.values(S.notes).sort((a, b) => b.updated - a.updated)) { const id = of(n); if (id) return id; }
  return null;
}

/* ---------- pasarlo a la nota ----------
   Un párrafo de la foto son varios renglones seguidos: se junta en una sola línea. Lo demás va renglón a renglón. */
function ocLines(tx) {
  const T = tx.L.map(l => l[0].replace(/\s{2,}/g, '  ').trim()).filter(Boolean), W = tx.L.map(l => { const b = l[1]; return Math.max(...b.map(x => x[0] + x[2])) - Math.min(...b.map(x => x[0])); }), max = Math.max(1, ...W), out = [];
  T.forEach((t, i) => {
    const p = out.at(-1), long = i && W[i - 1] > max * 0.72 && tx.L[i - 1][1].length === 1 && tx.L[i][1].length === 1;
    if (p && long && T[i - 1].length > 24 && !/[.:;!?]$/.test(T[i - 1]) && /^[\p{Ll}\d(«"“]/u.test(t) && !/^\d+[.)]\s/.test(t)) out[out.length - 1] = (/\p{L}-$/u.test(p) ? p.slice(0, -1) : p + ' ') + t;
    else if (p && long && T[i - 1].length > 34 && /^\p{Ll}/u.test(t)) out[out.length - 1] = p + ' ' + t;
    else out.push(t);
  });
  return out;
}
/* «Pan de molde  1,89»: lo que es y lo que cuesta. Tres o más seguidas son una tabla; el total se queda fuera, debajo */
const OCP = /^(.*?\p{L}.*?)[\s·.…]+([€$£]?\s?-?\d{1,3}(?:[.,]?\d{3})*[.,]\d{2}\s?(?:€|\$|£|EUR)?)$/u, OCT = /^(sub)?\s?-?(total|importe|a pagar|iva|i\.v\.a|vat|tax|amount|balance|cambio|change|efectivo|cash|tarjeta|card)\b/i;
const ocPrice = t => (OCT.test(t) ? null : t.match(OCP));
function ocBlocks(tx) {
  const L = ocLines(tx), out = [];
  for (let i = 0; i < L.length; i++) {
    const R = [];
    while (i + R.length < L.length) { const m = ocPrice(L[i + R.length]); if (!m) break; R.push([m[1].trim(), m[2].trim()]); }
    if (R.length > 2) {
      const T = [[LX('Concepto', 'Item'), LX('Importe', 'Amount')], ...R].map(r => '| ' + r.map(c => c.replace(/\|/g, '/')).join(' | ') + ' |');
      T.splice(1, 0, '| --- | --- |');
      out.push({ text: T.join('\n'), indent: 0 });
      i += R.length - 1;
    } else out.push(ocBlock(L[i]));
  }
  return out;
}
const ocBlock = t => ({ text: t.replace(/^[•·▪◦‣○●■□*]\s*/, '- ').replace(/^(\d{1,3})[.)]\s*(?=\S)/, '$1. ').replace(/ {2,}/g, ' · '), indent: 0 });

/* ---------- la ventana ---------- */
async function ocOpen(id, k = 0) {
  const x = imParse(imBlk(id)?.text || '')[k], a = x && S.assets[x.id];
  if (!a) return toast('Imagen no disponible');
  const nid = cur, d = modal(`<h2>${LX('Texto de la foto', 'Text in the photo')}</h2><div class="oc"><div class="oc-w" autofocus tabindex="-1"><span class="kai-think" data-k="search" aria-hidden="true"></span><span class="cx-st" role="status">${LX('Leyendo la foto…', 'Reading the photo…')}</span></div></div><div class="act"><button class="btn" data-close>${tr('Cerrar')}</button></div>`), box = d.querySelector('.oc');
  d.classList.add('ocm');
  if (EXT.face) { const f = d.querySelector('.kai-think'); f.innerHTML = EXT.face.svg(48); EXT.face.wait(f); }
  let tx = null, bad = false;
  try { tx = await ocRead(x.id); } catch (e) { bad = true; }
  if (!d.isConnected) return;
  const L = tx ? ocLines(tx) : [];
  if (!L.length) { box.innerHTML = `<p class="oc-0">${bad ? LX('No se ha podido leer esta foto en este dispositivo.', 'This photo could not be read on this device.') : LX('No veo texto en esta foto.', 'I see no text in this photo.')}</p>`; return; }
  box.innerHTML = `<div class="oc-t" tabindex="0" translate="no">${L.map(t => { const m = t.match(OCP); return m ? `<p class="oc-p"><span>${esc(m[1])}</span><span>${esc(m[2])}</span></p>` : `<p>${esc(t)}</p>`; }).join('')}</div>`;
  d.querySelector('.act').innerHTML = `<button class="btn" data-oc="copy">${LX('Copiar', 'Copy')}</button><button class="btn pri" data-oc="put">${LX('Pasar a la nota', 'Put in the note')}</button>`;
  d.querySelector('.act').onclick = e => {
    const b = e.target.closest('[data-oc]')?.dataset.oc;
    if (!b) return;
    if (b === 'copy') { navigator.clipboard?.writeText(L.join('\n')).then(() => toast(LX('Texto copiado', 'Text copied')), () => toast(tr('No se pudo copiar'))); return closeModal(); }
    closeModal(true);
    const n = S.notes[nid], i = n?.blocks.findIndex(y => y.id === id) ?? -1;
    if (i < 0 || cur !== nid) return;
    if (IV) ivClose();
    let at = i + 1;
    while (n.blocks[at]?.sd) at++;
    // la fecha de un ticket ya pasó: no es algo pendiente. Las que están por venir (una cita, un examen) sí van al calendario
    const old = t => { const d = !/\n/.test(t) && whenOf(t, Date.now()).w.d; return d && +startOf(d) < +startOf(Date.now()); };
    const N = ocBlocks(tx).map(y => ({ id: uid(), text: y.text, indent: n.blocks[i].indent || 0, ...(old(y.text) && { nd: y.text }) }));
    n.blocks.splice(at, 0, ...N);
    clearBsel?.();
    touch();
    renderNote();
    N.forEach(y => blockEl(y.id)?.classList.add('flash'));
    blockEl(N[0].id)?.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
    toast(LX('El texto está debajo de la foto', 'The text is below the photo'), { label: 'Deshacer', fn: () => undoRedo(false) });
  };
  if (!onPhone()) d.querySelector('[data-oc=put]').focus();
}

/* ---------- al llegar desde el buscador: dónde está, sobre la foto ---------- */
function ocMark(bid, words) {
  const b = S.notes[cur]?.blocks.find(x => x.id === bid), el = blockEl(bid);
  if (!b || !el || !words.length) return;
  imParse(b.text).forEach((x, k) => {
    const a = S.assets[x.id], im = el.querySelector(`.im[data-k="${k}"]`), pic = im?.querySelector('img,svg');
    if (!a?.tx || !pic) return;
    const H = a.tx.L.filter(l => words.some(w => nrm(l[0]).includes(w)));
    if (!H.length) return;
    const show = () => {
      const r = im.getBoundingClientRect(), p = pic.getBoundingClientRect(), fit = getComputedStyle(pic).objectFit === 'cover' ? Math.max(p.width / a.w, p.height / a.h) : Math.min(p.width / a.w, p.height / a.h), w = a.w * fit, h = a.h * fit, x0 = p.left - r.left + (p.width - w) / 2, y0 = p.top - r.top + (p.height - h) / 2;
      im.insertAdjacentHTML('beforeend', H.flatMap(l => l[1]).map(q => `<i class="oc-m" style="left:${x0 + (q[0] / 1000) * w - 3}px;top:${y0 + (q[1] / 1000) * h - 2}px;width:${(q[2] / 1000) * w + 6}px;height:${(q[3] / 1000) * h + 4}px"></i>`).join(''));
      setTimeout(() => im.querySelectorAll('.oc-m').forEach(m => m.remove()), 4200);
    };
    pic.tagName === 'IMG' && !pic.complete ? pic.addEventListener('load', show, { once: true }) : show();
  });
}
