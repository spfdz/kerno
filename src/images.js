/* ---------- imágenes ----------
   Un bloque de imagen lleva una o varias en la misma línea, con lo suyo entre llaves:
     ![texto](img:ID){w=60 p=c}            una, al 60 % del ancho y en el centro
     ![](img:ID){w=40 p=r f=2}             a la derecha; las líneas de debajo con b.sd van en su columna, al lado
     ![](img:A){ly=grid} ![](img:B)        varias, en cuadrícula
     ![](img:C){o=img:A c=10,0,80,100,0}   recortada: C es el recorte y A la original, por si se quiere volver
   Recortar guarda una imagen nueva, así que el PDF, compartir y sincronizar no tienen que saber nada de esto. */
const IMRE = /!\[([^\]]*)\]\(img:([\w-]+)\)(?:\{([^}\n]*)\})?/g;
const IMLINE = /^(?:!\[[^\]]*\]\(img:[\w-]+\)(?:\{[^}\n]*\})?\s*)+$/;
const IM_LY = [['mos', () => LX('Mosaico', 'Mosaic')], ['grid', () => LX('Rejilla', 'Grid')], ['big', () => LX('Portada', 'Cover')], ['row', () => LX('Carrusel', 'Carousel')], ['col', () => LX('Columna', 'Column')]];
function imParse(t) {
  return [...t.matchAll(IMRE)].map(m => ({ alt: m[1], id: m[2], a: Object.fromEntries((m[3] || '').split(/\s+/).filter(x => x.includes('=')).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; })) }));
}
/* el tamaño, el sitio y la forma son del bloque: viajan con la primera */
function imText(L, at) {
  const own = ({ o, c }) => ({ ...(o ? { o } : {}), ...(c ? { c } : {}) });
  return L.map((x, i) => { const a = i ? own(x.a) : { ...at, ...own(x.a) }, s = Object.entries(a).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${v}`).join(' '); return `![${x.alt || ''}](img:${x.id})${s ? `{${s}}` : ''}`; }).join(' ');
}
const imAt = L => { const { o, c, ...at } = L[0]?.a || {}; return at; };
const imClean = t => (/^!\[/.test(t) ? t.replace(IMRE, (m, a, id) => `![${a}](img:${id})`).trim() : t);
const imW = at => Math.max(15, Math.min(100, +at.w || 100));
/* con el texto al lado: solo si deja sitio para leerlo */
const imFl = at => (at.f && at.p !== 'c' && imW(at) <= 70 ? (at.p === 'r' ? 'r' : 'l') : '');
/* las filas de un mosaico: cada una suma más o menos lo mismo de ancho, para que todas queden de una altura parecida */
function imRows(R, T) {
  const n = R.length, best = [0], cut = [0];
  for (let i = 1; i <= n; i++) {
    best[i] = 1e9;
    for (let j = i - 1, s = 0; j >= 0 && i - j <= 5; j--) { s += R[j]; const c = best[j] + (T / s - 1) ** 2 + (i - j === 1 && n > 1 && s < T * 0.6 ? 0.6 : 0); if (c < best[i]) { best[i] = c; cut[i] = j; } }
  }
  const out = [];
  for (let i = n; i > 0; i = cut[i]) out.unshift([cut[i], i]);
  return out;
}
const imAR = x => { const a = S.assets[x.id]; return a?.w && a?.h ? Math.max(0.4, Math.min(3.2, a.w / a.h)) : 1; };
const imCols = n => (n === 2 || n === 4 ? 2 : 3);
function imTag(x, i, cls = '', st = '') {
  const a = S.assets[x.id];
  const bd = a?.ink?.bd;
  return `<div class="im${cls}${isInk(a) ? ' dr' : ''}${bd ? ' wbd' : ''}" data-k="${i}"${st ? ` style="${st}"` : ''}>${a ? `<img src="${a.d}" alt="${esc(x.alt)}" draggable="false" ${a.w ? `width="${a.w}" height="${a.h}"` : ''}>` : `<span class="im-no">${LX('Imagen no disponible', 'Image not available')}</span>`}</div>`;
}
function imgHTML(t) {
  const L = imParse(t), at = imAt(L), n = L.length, w = imW(at), ly = n > 1 ? (IM_LY.some(x => x[0] === at.ly) ? at.ly : 'mos') : 'one', cap = x => (x.alt && !S.assets[x.id]?.ink?.bd ? `<figcaption>${inline(x.alt)}</figcaption>` : '');
  let h;
  if (n === 1) h = S.assets[L[0].id] ? imTag(L[0], 0) + cap(L[0]) : `<div class="ph">${LX('Imagen no disponible', 'Image not available')}</div>`;
  else if (ly === 'grid') h = `<div class="im-g" style="--c:${imCols(n)}">${L.map((x, i) => imTag(x, i)).join('')}</div>`;
  else if (ly === 'big') { const m = Math.min(4, n); h = `<div class="im-b n${m}">${L.slice(0, m).map((x, i) => imTag(x, i)).join('')}</div>${n > m ? `<div class="im-g" style="--c:${n - m === 1 ? 1 : n - m === 2 || n - m === 4 ? 2 : 3}">${L.slice(m).map((x, i) => imTag(x, i + m, n - m === 1 ? ' wide' : '')).join('')}</div>` : ''}`; }
  else if (ly === 'row') h = `<div class="im-r">${L.map((x, i) => imTag(x, i, '', `--r:${imAR(x).toFixed(3)}`)).join('')}</div>`;
  else if (ly === 'col') h = L.map((x, i) => imTag(x, i) + cap(x)).join('');
  else h = imRows(L.map(imAR), innerWidth < 700 ? 1.9 : 2.7).map(([a, b]) => `<div class="im-m">${L.slice(a, b).map((x, i) => imTag(x, a + i, '', `--r:${imAR(x).toFixed(3)}`)).join('')}</div>`).join('');
  return `<figure class="c img im-${ly}${at.p ? ' p-' + at.p : ''}"${at.w && !imFl(at) ? ` style="width:${w}%"` : ''}><div class="im-w">${n === 1 ? h.replace(/<figcaption>[^]*<\/figcaption>$/, '') : h}</div>${n === 1 && S.assets[L[0].id] ? cap(L[0]) : ''}</figure>`;
}
/* lo que el bloque entero necesita saber: si va a un lado, con cuánto ancho */
/* El texto de al lado de una imagen va siempre en su columna, igual al escribir que al leer. Son las líneas seguidas con b.sd;
   en las imágenes con f=1 (las de antes), la primera línea de texto también. */
const IMSD = /^(p|bullet|num|task|quote|callout)$/;
function imSides(n, res) {
  let run = null;
  n.blocks.forEach((b, i) => {
    if (/^!\[/.test(b.text) && IMLINE.test(b.text)) {
      const L = imParse(b.text), at = imAt(L), f = L.length === 1 && imFl(at), x = n.blocks[i + 1];
      run = f ? { f, w: imW(at), one: at.f === '1' && x && !x.sd && IMSD.test(blockInfo(x.text).type) && x.text.trim() } : null;
    } else if (run && (b.sd || run.one || n.blocks[i + 1]?.sd) && !SOLID(b.text)) { res[i].sd = run; run.one = false; } else run = null;
  });
}
/* las líneas que van al lado de una imagen */
const imSide = (n, i) => { const L = layout(n), o = []; for (let j = i + 1; L[j]?.sd; j++) o.push(n.blocks[j]); return o; };
function imWrap(t) { const at = imAt(imParse(t)), f = imFl(at); return f ? { cls: `im-fl ${f}`, st: `;--iw:${imW(at)}%` } : null; }
const IMI = {
  pic: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="8.700" cy="10" r="1.600"/><path d="m4 17 4.600-4 3.200 2.600 3.700-3.900 5 4.800"/>',
  crop: '<path d="M7 2.5V17h14.5M2.5 7H17v14.5"/>',
  add: '<path d="M20 11.5V7a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 7v9.5A2.5 2.5 0 0 0 6.5 19H12"/><path d="m4.5 16 4-3.8 3 2.6 2.5-2.600M18.5 15v7M15 18.500h7"/>',
  full: '<path d="M9 3.500H3.500V9M15 3.500h5.500V9M9 20.500H3.500V15M15 20.500h5.500V15"/>',
  opts: '<path d="M4 7.500h9M17.5 7.500H20M4 16.500h2.500M11 16.500h9"/><circle cx="15.2" cy="7.5" r="2.2"/><circle cx="8.8" cy="16.5" r="2.2"/>',
  wide: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  text: '<path d="M4 6h16M4 11h16M4 16h9"/>',
  save: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.500M5 20h14"/>',
  merge: '<rect x="4" y="3.5" width="16" height="7" rx="2"/><rect x="4" y="13.5" width="7" height="7" rx="2"/><rect x="13" y="13.5" width="7" height="7" rx="2"/>',
  split: '<rect x="4" y="3.5" width="16" height="7" rx="2"/><rect x="4" y="13.5" width="16" height="7" rx="2"/>',
  first: '<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/>',
  rot: '<path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7"/><path d="M4 3.500v4.700h4.7"/>',
};

/* ---------- cambiar un bloque de imágenes ---------- */
const imBlk = id => S.notes[cur]?.blocks.find(b => b.id === id);
/* f(L, at) cambia la lista; si no queda ninguna, el bloque se va */
function imPut(id, f, kind) {
  const n = S.notes[cur], b = imBlk(id);
  if (!b) return;
  const L = imParse(b.text), at = imAt(L), r = f(L, at);
  if (!L.length) { n.blocks.splice(n.blocks.indexOf(b), 1); if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 }); touch(); renderNote(); return; }
  if (L.length < 2) delete at.ly;
  b.text = imText(L, at);
  touch(kind);
  imDraw(id);
  return r;
}
function imDraw(id) {
  const n = S.notes[cur], i = n.blocks.findIndex(b => b.id === id), el = blockEl(id);
  if (i < 0 || !el) return;
  if (el.classList.contains('im-fl') || imWrap(n.blocks[i].text)) return renderNote();
  const x = el.querySelector('.im-r')?.scrollLeft;
  el.outerHTML = blockHTML(n, n.blocks[i], i, layout(n)[i]);
  if (x) { const r = blockEl(id)?.querySelector('.im-r'); if (r) r.scrollLeft = x; }
  if (BS) paintBsel();
}
let imInto = null; // el bloque al que se añaden las que se elijan ahora
function imAddTo(id) { imInto = id; imgAfter = id; $('#imgIn').click(); }
/* nuevas imágenes: si llegan varias a la vez, van juntas */
async function insertImages(files, afterId, into = imInto) { if (lkStop()) return;
  imInto = null;
  const n = S.notes[cur];
  if (!n) return;
  if (editing) commitEdit();
  const other = files.filter(f => !f.type.startsWith('image/'));
  if (other.length) attachFiles(other, afterId);
  const L = [];
  for (const f of files) if (f.type.startsWith('image/')) try { L.push({ alt: '', id: await fileToAsset(f), a: {} }); } catch (e) { toast('No se pudo leer la imagen'); }
  if (!L.length || S.notes[cur] !== n) return;
  const b0 = into && n.blocks.find(b => b.id === into);
  if (b0 && IMLINE.test(b0.text)) { imPut(into, X => { X.push(...L); }); blockEl(into)?.querySelector(`.im[data-k="${imParse(b0.text).length - 1}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
  let at = afterId ? n.blocks.findIndex(b => b.id === afterId) : n.blocks.length - 1;
  if (at < 0) at = n.blocks.length - 1;
  const ref = n.blocks[at], text = imText(L, {});
  let id = ref.id;
  if (at > 0 && !ref.text.trim()) ref.text = text;
  else { id = uid(); n.blocks.splice(at + 1, 0, { id, text, indent: at > 0 ? ref.indent || 0 : 0 }); }
  touch();
  renderNote();
  IMK = 0;
  selectBlocks(id);
  blockEl(id)?.scrollIntoView({ block: 'nearest', behavior: RM() ? 'auto' : 'smooth' });
  OC.ask = 1;
  ocSoon();
}

/* ---------- el menú: disposición, tamaño y lo demás ---------- */
const IM_PIC = { mos: '<rect x="1" y="1" width="24" height="13" rx="2"/><rect x="27" y="1" width="16" height="13" rx="2"/><rect x="1" y="16" width="14" height="13" rx="2"/><rect x="17" y="16" width="26" height="13" rx="2"/>', grid: '<rect x="1" y="1" width="13" height="13" rx="2"/><rect x="15.5" y="1" width="13" height="13" rx="2"/><rect x="30" y="1" width="13" height="13" rx="2"/><rect x="1" y="16" width="13" height="13" rx="2"/><rect x="15.5" y="16" width="13" height="13" rx="2"/><rect x="30" y="16" width="13" height="13" rx="2"/>', big: '<rect x="1" y="1" width="27" height="28" rx="2"/><rect x="30" y="1" width="13" height="13" rx="2"/><rect x="30" y="16" width="13" height="13" rx="2"/>', row: '<rect x="-7" y="5" width="13" height="20" rx="2"/><rect x="8" y="5" width="28" height="20" rx="2"/><rect x="38" y="5" width="13" height="20" rx="2"/>', col: '<rect x="7" y="1" width="30" height="13" rx="2"/><rect x="7" y="16" width="30" height="13" rx="2"/>' };
const IM_POS = {
  l: [() => LX('Izquierda', 'Left'), '<rect x="2" y="2" width="22" height="15" rx="2"/><path d="M2 22h40M2 27h30"/>'],
  c: [() => LX('Centro', 'Centre'), '<rect x="11" y="2" width="22" height="15" rx="2"/><path d="M2 22h40M2 27h30"/>'],
  r: [() => LX('Derecha', 'Right'), '<rect x="20" y="2" width="22" height="15" rx="2"/><path d="M2 22h40M2 27h30"/>'],
  fl: [() => LX('Texto a la derecha', 'Text on the right'), '<rect x="2" y="3" width="17" height="15" rx="2"/><path d="M23 5h19M23 11h19M23 17h19M2 23h40M2 28h26"/>'],
  fr: [() => LX('Texto a la izquierda', 'Text on the left'), '<rect x="25" y="3" width="17" height="15" rx="2"/><path d="M2 5h19M2 11h19M2 17h19M2 23h40M2 28h26"/>'],
};
const imPos = at => (imFl(at) ? 'f' + imFl(at) : imW(at) === 100 ? '' : at.p || 'l');
/* v: l, c, r · fl, fr con el texto al lado. Si no hay texto que poner al lado, deja una línea para escribirlo y dice cuál es */
function imPosSet(id, v) {
  const n = S.notes[cur], i = n.blocks.findIndex(b => b.id === id), side = v.length > 1;
  let L = imSide(n, i), go = null;
  if (!side) L.forEach(b => delete b.sd);
  else {
    const x = n.blocks[i + 1];
    if (!L.length && x && !x.toggle && x.text.trim() && IMSD.test(blockInfo(x.text).type)) L = [x];
    else if (!L.length && x && !x.text.trim() && !x.toggle) { L = [x]; go = x.id; }
    else if (!L.length) { const y = { id: uid(), text: '', indent: 0 }; n.blocks.splice(i + 1, 0, y); L = [y]; go = y.id; }
    L.forEach(b => { b.sd = 1; });
  }
  imPut(id, (X, at) => { delete at.f; at.p = v.at(-1) === 'l' && !side ? '' : v.at(-1); if (side) { at.f = 2; if (imW(at) > 55) at.w = 45; } else if (imW(at) === 100) at.w = 60; });
  return go;
}
function imMenu(anchor, id, k = 0) {
  const b = imBlk(id);
  if (!b) return;
  if (editing) commitEdit();
  const n = S.notes[cur], L = imParse(b.text), at = imAt(L), w = imW(at), many = L.length > 1, p = $('#pop'), i = n.blocks.indexOf(b), up = i > 1 && IMLINE.test(n.blocks[i - 1].text) && !n.blocks[i - 1].toggle;
  if (onPhone()) { $('#toast').classList.remove('on'); $('#psc')?.replaceChildren(); }
  p.setAttribute('role', 'dialog');
  const row = (key, l, d, cls = '') => `<button data-imd="${key}" class="${cls}">${sv(d, 19)}<span>${l}</span></button>`;
  p.innerHTML = `<div class="im-p">${many ? `<h4>${LX('Disposición', 'Layout')}</h4><div class="im-ls">${IM_LY.map(([v, l]) => `<button data-imd="ly:${v}" class="${(at.ly || 'mos') === v ? 'on' : ''}" aria-pressed="${(at.ly || 'mos') === v}"><svg viewBox="0 0 44 30" aria-hidden="true">${IM_PIC[v]}</svg><span>${l()}</span></button>`).join('')}</div>` : ''}
  <h4>${LX('Dónde va', 'Where it goes')}</h4><div class="im-ls ps" role="group">${Object.entries(IM_POS).map(([v, [l, d]]) => `<button data-imd="p:${v}" class="${imPos(at) === v ? 'on' : ''}" aria-pressed="${imPos(at) === v}"><svg viewBox="0 0 44 30" aria-hidden="true">${d}</svg><span>${l()}</span></button>`).join('')}</div>
  <div class="im-as">${w < 100 ? row('full', LX('A todo el ancho', 'Full width'), IMI.wide) : ''}${row('add', LX('Añadir más imágenes', 'Add more images'), IMI.add)}${many || isInk(S.assets[L[0].id]) ? '' : row('crop', LX('Recortar o girar', 'Crop or rotate'), IMI.crop)}${many || !ocHas() || S.assets[L[0].id]?.ink?.bd ? '' : row('ocr', LX('Texto de la foto', 'Text in the photo'), OCI)}${row('text', many ? LX('Ver una a una', 'See one by one') : L[0].alt ? LX('Cambiar el texto', 'Change the caption') : LX('Añadir un texto', 'Add a caption'), many ? IMI.full : IMI.text)}${up ? row('merge', LX('Juntar con la de arriba', 'Join with the one above'), IMI.merge) : ''}${many ? row('split', LX('Separarlas', 'Separate them'), IMI.split) : row('save', LX('Guardar en el dispositivo', 'Save to this device'), IMI.save)}${row('del', many ? LX('Quitar todas', 'Remove them all') : LX('Quitar', 'Remove'), PI.bin, 'dng')}</div></div>`;
  p.hidden = false;
  const r = anchor.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(r.right - p.offsetWidth, innerWidth - p.offsetWidth - 8)) + 'px';
  p.style.top = (r.bottom + 6 + p.offsetHeight > innerHeight ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6) + 'px';
  const again = () => { const a = imAt(imParse(imBlk(id).text)); p.querySelectorAll('[data-imd^="ly:"],[data-imd^="p:"]').forEach(x => { const [g, v] = x.dataset.imd.split(':'), on = (g === 'ly' ? a.ly || 'mos' : imPos(a)) === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); };
  p.onclick = e => {
    const x = e.target.closest('[data-imd]');
    if (!x) return;
    const [g, v] = x.dataset.imd.split(':');
    if (g === 'ly') { imPut(id, (X, a) => { a.ly = v === 'mos' ? '' : v; }); return again(); }
    if (g === 'p') { const w = imPosSet(id, v); if (w) { closePop(false); clearBsel(); return editBlock(w, 0); } return again(); }
    closePop(false);
    if (g === 'full') imSide(n, i).forEach(x => delete x.sd);
    if (g === 'full') return imPut(id, (X, a) => { delete a.w; delete a.f; delete a.p; });
    if (g === 'add') return imAddTo(id);
    if (g === 'crop') return imCrop(id, k);
    if (g === 'ocr') return ocOpen(id, k);
    if (g === 'text') return many ? imView(id, 0) : imCaption(id, 0);
    if (g === 'save') return imSave(L[0].id);
    if (g === 'del') { imPut(id, X => { X.length = 0; }); return undoHint(1); }
    if (g === 'merge') { const u = n.blocks[i - 1], U = imParse(u.text); u.text = imText([...U, ...L], imAt(U)); n.blocks.splice(i, 1); touch(); renderNote(); return blockEl(u.id)?.classList.add('flash'); }
    if (g === 'split') { const N = L.map((y, j) => ({ id: j ? uid() : b.id, text: imText([y], j ? {} : {}), indent: b.indent || 0 })); n.blocks.splice(i, 1, ...N); touch(); renderNote(); }
  };
  if (!onPhone()) setTimeout(() => p.querySelector('[data-imd]')?.focus({ preventScroll: true, focusVisible: false }), 0);
}
function imSave(aid) { const a = S.assets[aid]; if (a) saveBlob(dataToBlob(a.d), `${safeName(titleOf(S.notes[cur])) || 'kerno'}.${/png/.test(a.d.slice(0, 20)) ? 'png' : 'jpg'}`); }
function imCaption(id, k, then) {
  const x = imParse(imBlk(id).text)[k], lab = S.assets[x.id]?.ink?.bd ? LX('Nombre de la pizarra', 'Whiteboard name') : LX('Pie de foto', 'Caption');
  const d = modal(`<h2>${lab}</h2><form><input class="inp" maxlength="160" autocomplete="off" autofocus aria-label="${lab}" value="${esc(x.alt)}"><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${tr('Guardar')}</button></div></form>`);
  d.querySelector('form').onsubmit = e => { e.preventDefault(); const v = d.querySelector('input').value.replace(/[\[\](){}]/g, ' ').replace(/\s+/g, ' ').trim(); closeModal(); imPut(id, L => { L[k].alt = v; }); then?.(); };
}

/* ---------- en la nota ----------
   Un toque la selecciona: marco azul, cuadrados en las esquinas para el tamaño y sus botones encima. Otro toque la abre.
   Arrastrándola va a cualquier parte: entre dos líneas, al lado de un texto o dentro de otras imágenes. */
let IMK = 0, IMD = null; // cuál de las del bloque se tocó, y lo que se está arrastrando
const imSel = () => { const b = BS && BS.a === BS.f && !editing ? imBlk(BS.a) : null; return b && IMLINE.test(b.text) ? b.id : null; };
const imtEl = document.createElement('div');
imtEl.id = 'imt';
imtEl.hidden = true;
imtEl.setAttribute('role', 'toolbar');
document.body.append(imtEl);
/* lo llama paintBsel() cada vez que cambia lo seleccionado o se vuelve a dibujar */
function imFrame() {
  const id = imSel(), w = id && blockEl(id)?.querySelector('.im-w');
  document.body.classList.toggle('im-on', !!w);
  document.querySelectorAll('#blocks .im-f').forEach(x => { if (x.parentElement !== w) x.remove(); });
  document.querySelectorAll('#blocks .im.cur').forEach(x => x.classList.remove('cur'));
  if (!w) { imtEl.hidden = true; return; }
  const L = imParse(imBlk(id).text), many = L.length > 1;
  IMK = Math.min(IMK, L.length - 1);
  if (!w.querySelector('.im-f')) w.insertAdjacentHTML('beforeend', `<div class="im-f">${['nw', 'ne', 'sw', 'se'].map(h => `<i data-im-h="${h}"></i>`).join('')}</div>`);
  w.querySelectorAll('.im').forEach(x => x.classList.toggle('cur', many && +x.dataset.k === IMK));
  const B = (k, l, d) => `<button data-im="${k}" aria-label="${l}" title="${l}">${sv(d, 19)}</button>`;
  imtEl.setAttribute('aria-label', LX('Imagen', 'Image'));
  const ink = isInk(S.assets[L[IMK].id]), bd = !many && S.assets[L[IMK].id]?.ink?.bd;
  // en el móvil, para verla en grande basta con tocarla otra vez
  imtEl.innerHTML = (onPhone() ? '' : B('view', LX('Ver en grande', 'View large'), IMI.full)) + (ink ? '' : B('crop', LX('Recortar o girar', 'Crop or rotate'), IMI.crop)) + (ocHas() ? B('ocr', LX('Texto de la foto', 'Text in the photo'), OCI) : '') + B('text', LX('Pie de foto', 'Caption'), IMI.text) + B('add', LX('Añadir más imágenes', 'Add more images'), IMI.add) + B('menu', many ? LX('Disposición y más', 'Layout and more') : LX('Dónde va y más', 'Where it goes and more'), many ? IMI.merge : IMI.opts) + B('del', LX('Quitar', 'Remove'), PI.bin);
  imtEl.hidden = false;
  imPlace();
}
function imPlace() {
  if (imtEl.hidden) return;
  const id = imSel(), r = id && blockEl(id)?.querySelector('.im-w')?.getBoundingClientRect();
  if (!r) return;
  const h = imtEl.offsetHeight, w = imtEl.offsetWidth, top = onPhone() ? 58 : 52, low = innerHeight - 12, up = r.top - h - 16, dn = r.bottom + 16;
  const y = up >= top ? up : dn + h <= low ? dn : Math.max(top, Math.min(low - h, r.top + 14));
  imtEl.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + 'px';
  imtEl.style.top = Math.round(y) + 'px';
  imtEl.classList.toggle('off', r.bottom < 40 || r.top > innerHeight - 20);
}
$('#main').addEventListener('scroll', imPlace, { passive: true });
addEventListener('resize', imPlace);
imtEl.addEventListener('mousedown', e => e.preventDefault());
imtEl.addEventListener('click', e => {
  const b = e.target.closest('[data-im]'), id = imSel(), k = IMK;
  if (!b || !id) return;
  switch (b.dataset.im) {
    case 'view': return imView(id, k);
    case 'crop': return imCrop(id, k);
    case 'ocr': return ocOpen(id, k);
    case 'text': return imCaption(id, k);
    case 'add': return imAddTo(id);
    case 'menu': return $('#pop').hidden || !$('#pop .im-p') ? imMenu(b, id, k) : closePop(false);
    case 'del': imPut(id, L => { L.splice(k, 1); }); if (!imBlk(id)) clearBsel(); toast(LX('Imagen quitada', 'Image removed'), { label: 'Deshacer', fn: () => undoRedo(false) });
  }
});
$('#blocks').addEventListener('click', e => {
  const f = e.target.closest('.img'), id = f?.closest('.blk')?.dataset.id;
  if (IMD?.done) { IMD = null; e.stopPropagation(); e.preventDefault(); return; }
  if (!id || e.shiftKey) return;
  if (e.target.closest('figcaption')) { e.stopPropagation(); return imCaption(id, f.classList.contains('im-one') ? 0 : imParse(imBlk(id).text).map((x, k) => (x.alt ? k : -1)).filter(k => k >= 0)[[...f.querySelectorAll('figcaption')].indexOf(e.target.closest('figcaption'))] || 0); }
  const im = e.target.closest('.im'), k = im ? +im.dataset.k : IMK;
  if (!im && !e.target.closest('.im-f')) return;
  e.stopPropagation();
  // una pizarra se abre al tocarla; sus opciones, con los tres puntos
  if (imSel() === id && (k === IMK || !im) && !e.target.closest('[data-im-h],[data-bdm]')) return imView(id, k);
  IMK = k;
  selectBlocks(id);
}, true);
const imZone = () => { const r = $('#blocks').getBoundingClientRect(), s = getComputedStyle($('#blocks')); return { l: r.left + parseFloat(s.paddingLeft), w: r.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) }; };
$('#blocks').addEventListener('pointerdown', e => {
  IMD = null;
  const h = e.target.closest('[data-im-h]'), im = e.target.closest('.img .im'), blk = e.target.closest('.blk'), id = blk?.dataset.id;
  if (e.button || !blk || !(h || im)) return;
  if (h) {
    e.preventDefault(); e.stopPropagation();
    const at = imAt(imParse(imBlk(id).text)), w = blk.querySelector('.im-w');
    IMD = { id, h: h.dataset.imH, x: e.clientX, y: e.clientY, w: w.offsetWidth, ar: w.offsetWidth / Math.max(1, w.offsetHeight), W: imZone().w - (+getComputedStyle(blk).getPropertyValue('--ind') || 0) * 28, mid: at.p === 'c', fl: !!imFl(at), blk, fig: blk.querySelector('.img') };
    document.body.classList.add('im-rs', 'rs-' + (/nw|se/.test(IMD.h) ? 'a' : 'b'));
  } else if (e.pointerType === 'mouse' || imSel() === id) { e.stopPropagation(); IMD = { id, k: +im.dataset.k, el: im, x: e.clientX, y: e.clientY }; }
}, true);
$('#blocks').addEventListener('mousedown', e => { if (e.target.closest('.img .im,.im-f')) { e.preventDefault(); e.stopPropagation(); } }, true);
// con el dedo, lo que se arrastra es la imagen y no la página
$('#blocks').addEventListener('touchstart', e => { if (IMD) e.stopPropagation(); }, { capture: true, passive: true });
$('#blocks').addEventListener('touchmove', e => { if (IMD && !IMD.done && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
addEventListener('pointermove', e => {
  const d = IMD;
  if (!d || d.done) return;
  if (d.h) {
    // tira de una esquina: manda la dirección en la que más se ha movido, y la proporción no cambia
    const dx = (d.h[1] === 'e' ? 1 : -1) * (e.clientX - d.x), dy = (d.h[0] === 's' ? 1 : -1) * (e.clientY - d.y) * d.ar, g = (Math.abs(dx) > Math.abs(dy) ? dx : dy) * (d.mid ? 2 : 1), v = Math.round(((d.w + g) / d.W) * 100);
    d.v = Math.max(15, Math.min(d.fl ? 65 : 100, v > 97 ? 100 : Math.abs(v - 50) < 2 ? 50 : v));
    if (d.fl) for (let x = d.blk; x && (x === d.blk || x.classList.contains('im-sd')); x = x.nextElementSibling) x.style.setProperty('--iw', d.v + '%'); else d.fig.style.width = d.v + '%';
    d.fig.querySelector('.im-f')?.setAttribute('data-v', d.v + ' %');
    document.body.classList.add('im-go');
    return;
  }
  if (!d.on) {
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
    if (editing) commitEdit();
    d.on = true;
    const r = d.el.getBoundingClientRect(), z = Math.min(1, 190 / r.width, 170 / r.height), g = document.createElement('div');
    g.id = 'img-gh';
    const pic = d.el.querySelector('img,svg.ik'); g.append(pic ? pic.cloneNode(true) : '');
    g.style.cssText = `width:${r.width * z}px;height:${r.height * z}px`;
    document.body.append(g);
    d.g = g; d.gw = r.width * z; d.gh = r.height * z; d.ar = r.width / r.height;
    d.pv = document.createElement('div');
    d.pv.id = 'img-pv';
    document.body.append(d.pv);
    document.body.classList.add('im-mv');
    const loop = () => { if (IMD !== d) return; const m = $('#main'), y = d.py; if (y < 90) m.scrollTop -= Math.ceil((90 - y) / 6); else if (y > innerHeight - 90) m.scrollTop += Math.ceil((y - innerHeight + 90) / 6); if (y < 90 || y > innerHeight - 90) imAim(d); requestAnimationFrame(loop); };
    d.py = e.clientY;
    requestAnimationFrame(loop);
    navigator.vibrate?.(8);
  }
  d.px = e.clientX; d.py = e.clientY;
  d.g.style.transform = `translate(${e.clientX - d.gw / 2}px,${e.clientY - d.gh / 2}px)`;
  imAim(d);
});
/* dónde caería si se soltara ahora */
function imAim(d) {
  document.querySelectorAll('.im.at').forEach(x => x.classList.remove('at', 'aft'));
  const n = S.notes[cur], over = document.elementFromPoint(d.px, d.py)?.closest?.('#blocks .im'), oid = over?.closest('.blk').dataset.id, whole = imParse(imBlk(d.id).text).length === 1;
  d.to = null;
  d.pv.hidden = true;
  if (over && !(whole && oid === d.id)) {
    const r = over.getBoundingClientRect(), aft = d.px > r.left + r.width / 2;
    if (over === d.el) return;
    over.classList.add('at');
    over.classList.toggle('aft', aft);
    d.to = { join: oid, k: +over.dataset.k + (aft ? 1 : 0) };
    return;
  }
  const Z = imZone(), els = [...document.querySelectorAll('#blocks .blk:not(.hid)')].filter(el => el.dataset.id !== n.blocks[0].id && !(whole && el.dataset.id === d.id)), at0 = imAt(imParse(imBlk(d.id).text));
  const x = (d.px - Z.l) / Z.w, side = x < 0.3 ? 'l' : x > 0.7 ? 'r' : '';
  let ref = els.find(el => { const r = el.getBoundingClientRect(); return !el.classList.contains('im-fl') && d.py < r.bottom; });
  const text = el => /\bt-(p|bullet|num|task|quote|callout|h[123])\b/.test(el?.className || '') && !el.classList.contains('is-toggle');
  if (side && ref && text(ref)) {
    // al lado de un texto: el hueco que ocuparía
    const r = ref.getBoundingClientRect(), v = whole && imW(at0) <= 60 ? imW(at0) : 45, w = (Z.w * v) / 100;
    d.to = { before: ref.dataset.id, p: side, f: 1, w: v };
    d.pv.className = 'box';
    d.pv.style.cssText = `left:${side === 'l' ? Z.l : Z.l + Z.w - w}px;top:${r.top + 2}px;width:${w}px;height:${w / d.ar}px`;
  } else {
    if (ref) { const r = ref.getBoundingClientRect(); if (d.py > r.top + r.height / 2) ref = els[els.indexOf(ref) + 1]; }
    const y = ref ? ref.getBoundingClientRect().top - 1 : els.at(-1)?.getBoundingClientRect().bottom + 1;
    d.to = { before: ref?.dataset.id || null };
    d.pv.className = 'line';
    d.pv.style.cssText = `left:${Z.l}px;top:${y - 1}px;width:${Z.w}px`;
  }
  d.pv.hidden = false;
}
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => {
  const d = IMD;
  if (!d || d.done) return;
  document.body.classList.remove('im-rs', 'rs-a', 'rs-b', 'im-mv', 'im-go');
  IMD = null;
  if (!d.h && !d.on) return;
  IMD = { done: 1 };
  setTimeout(() => { IMD = null; }, 0);
  if (d.h) { if (d.v) imPut(d.id, (L, at) => { at.w = d.v === 100 ? '' : d.v; }); return; }
  document.querySelectorAll('.im.at').forEach(x => x.classList.remove('at', 'aft'));
  d.g.remove();
  d.pv.remove();
  if (ev === 'pointerup' && d.to) imDrop(d.id, d.k, d.to);
});
/* saca una imagen de donde está y la pone en su nuevo sitio */
function imDrop(id, k, to) {
  const n = S.notes[cur], b = imBlk(id), L = imParse(b.text), whole = L.length === 1;
  if (to.join === id) { imMove(id, k, to.k); IMK = to.k > k ? to.k - 1 : to.k; return selectBlocks(id); }
  const [x] = L.splice(k, 1), at = whole ? imAt([x]) : {};
  let sel;
  if (whole) imSide(n, n.blocks.indexOf(b)).forEach(y => delete y.sd);
  if (to.join) {
    const t = imBlk(to.join), T = imParse(t.text), a = imAt(T);
    T.splice(to.k, 0, x);
    t.text = imText(T, a);
    IMK = to.k;
    sel = t.id;
  } else {
    if (to.f) { at.p = to.p; at.f = 2; at.w = to.w; const y = n.blocks.find(z => z.id === to.before); if (y) y.sd = 1; } else { if (at.f) at.p = 'c'; delete at.f; if (!whole) { at.w = imAR(x) < 0.9 ? 40 : 60; at.p = 'c'; } }
    const next = to.before && n.blocks.find(y => y.id === to.before), nb = { ...(whole ? b : { id: uid() }), text: imText([x], at), indent: next?.indent || 0 };
    if (whole) n.blocks.splice(n.blocks.indexOf(b), 1);
    const i = next ? n.blocks.indexOf(next) : n.blocks.length;
    n.blocks.splice(Math.max(1, i), 0, nb);
    IMK = 0;
    sel = nb.id;
  }
  if (!whole) b.text = imText(L, k ? imAt(L) : { ...imAt([x]), ...(L.length < 2 ? { ly: '' } : {}) });
  else if (to.join) n.blocks.splice(n.blocks.indexOf(b), 1);
  if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 });
  touch();
  renderNote();
  selectBlocks(sel);
}
function imMove(id, k, to) { imPut(id, L => { const at = imAt(L), [x] = L.splice(k, 1); L.splice(to > k ? to - 1 : to, 0, x); return at; }); }

/* ---------- ver en grande ---------- */
let IV = null;
const ivEl = document.createElement('div');
ivEl.id = 'iv';
ivEl.hidden = true;
ivEl.setAttribute('role', 'dialog');
ivEl.setAttribute('aria-modal', 'true');
document.body.append(ivEl);
function imView(id, k = 0) { // en modo lectura, sin lo que la cambia: reading.css
  if (!imBlk(id)) return;
  closePop(false);
  IV = { id, k, z: 1, x: 0, y: 0, from: document.activeElement };
  ivEl.hidden = false;
  ivEl.classList.remove('out');
  document.body.classList.add('iv-on');
  ivDraw();
  phSync();
  ivEl.querySelector('[data-iv=x]')?.focus({ preventScroll: true });
}
function ivClose() {
  if (!IV) return;
  const { id, from } = IV;
  IV = null;
  document.body.classList.remove('iv-on');
  ivEl.classList.add('out');
  setTimeout(() => { if (!IV) { ivEl.hidden = true; ivEl.innerHTML = ''; } }, RM() ? 0 : 180);
  phSync();
  if (!onPhone()) { if (blockEl(id)) { selectBlocks(id); } else from?.isConnected && from.focus?.({ preventScroll: true }); }
}
function ivDraw() {
  const b = imBlk(IV.id), L = b ? imParse(b.text) : [];
  if (!L.length) return ivClose();
  IV.k = Math.max(0, Math.min(L.length - 1, IV.k));
  IV.n = L.length;
  ivEl.setAttribute('aria-label', LX('Imagen en grande', 'Large image'));
  const B = (k, l, d, full) => `<button data-iv="${k}"${full ? ` aria-label="${full}" title="${full}"` : ''}><i>${sv(d, 21)}</i><span>${l}</span></button>`, x = L[IV.k];
  ivEl.innerHTML = `<div class="iv-h"><span>${L.length > 1 ? `${IV.k + 1} ${LX('de', 'of')} ${L.length}` : ''}</span><button data-iv="x" aria-label="${tr('Cerrar')}">${sv('<path d="M6 6l12 12M18 6 6 18"/>', 22)}</button></div><div class="iv-s"><div class="iv-t" style="--k:${IV.k}">${L.map((y, i) => `<div class="iv-i">${Math.abs(i - IV.k) < 3 && S.assets[y.id] ? `<img src="${S.assets[y.id].d}" alt="${esc(y.alt)}" draggable="false">` : ''}</div>`).join('')}</div></div>${L.length > 1 ? `<button class="iv-n p" data-iv="prev" aria-label="${tr('Anterior')}" ${IV.k ? '' : 'disabled'}>${sv('<path d="M15 5l-7 7 7 7"/>', 24)}</button><button class="iv-n n" data-iv="next" aria-label="${tr('Siguiente')}" ${IV.k < L.length - 1 ? '' : 'disabled'}>${sv('<path d="M9 5l7 7-7 7"/>', 24)}</button>` : ''}<div class="iv-c">${x.alt ? esc(x.alt) : ''}</div><div class="iv-a">${B('crop', LX('Recortar', 'Crop'), IMI.crop)}${ocHas() ? B('ocr', LX('Leer', 'Read'), OCI, LX('Texto de la foto', 'Text in the photo')) : ''}${B('text', LX('Pie', 'Caption'), IMI.text, LX('Pie de foto', 'Caption'))}${L.length > 1 && IV.k ? B('first', LX('La primera', 'Make first'), IMI.first) : ''}${B('save', LX('Guardar', 'Save'), IMI.save)}${B('del', LX('Quitar', 'Remove'), PI.bin)}</div>`;
}
function ivGo(k) {
  if (!IV || k < 0 || k >= IV.n || k === IV.k) return ivSet();
  IV.k = k; IV.z = 1; IV.x = IV.y = 0;
  const T = ivEl.querySelector('.iv-t');
  T.style.setProperty('--k', k);
  T.style.setProperty('--d', '0px');
  T.querySelectorAll('img').forEach(x => { x.style.transform = ''; });
  clearTimeout(IV.t);
  IV.t = setTimeout(() => IV && ivDraw(), RM() ? 0 : 260);
}
const ivImg = () => ivEl.querySelectorAll('.iv-i')[IV.k]?.querySelector('img');
function ivSet(soft) {
  const im = ivImg();
  if (!im) return;
  const mx = Math.max(0, (im.clientWidth * IV.z - innerWidth) / 2), my = Math.max(0, (im.clientHeight * IV.z - innerHeight) / 2);
  if (!soft) { IV.x = Math.max(-mx, Math.min(mx, IV.x)); IV.y = Math.max(-my, Math.min(my, IV.y)); }
  im.style.transform = IV.z === 1 && !IV.y ? '' : `translate(${IV.x}px,${IV.y}px) scale(${IV.z})`;
  ivEl.classList.toggle('zm', IV.z > 1);
}
ivEl.addEventListener('click', e => {
  if (!IV) return;
  const b = e.target.closest('[data-iv]'), { id, k } = IV;
  if (!b) { if (!IV.moved && !e.target.closest('img,.iv-a,.iv-h')) ivClose(); return; }
  switch (b.dataset.iv) {
    case 'x': return ivClose();
    case 'prev': return ivGo(k - 1);
    case 'next': return ivGo(k + 1);
    case 'crop': return imCrop(id, k, () => IV && ivDraw());
    case 'ocr': return ocOpen(id, k);
    case 'text': return imCaption(id, k, () => IV && ivDraw());
    case 'first': imMove(id, k, 0); IV.k = 0; ivDraw(); return toast(LX('Ahora es la primera', 'It is now the first one'));
    case 'save': return imSave(imParse(imBlk(id).text)[k].id);
    case 'del': { const t = imBlk(id).text, n = S.notes[cur], i = n.blocks.indexOf(imBlk(id)); imPut(id, L => { L.splice(k, 1); }); const back = imBlk(id); toast(LX('Imagen quitada', 'Image removed'), { label: 'Deshacer', fn: () => { const c = imBlk(id); if (c) c.text = t; else n.blocks.splice(i, 0, { id, text: t, indent: 0 }); touch(); renderNote(); if (IV) ivDraw(); } }); return back ? ivDraw() : ivClose(); }
  }
});
/* con el dedo: deslizar para pasar, bajar para cerrar, pellizcar o dos toques para acercar */
{
  const P = new Map();
  let g = null, tap = 0;
  const S0 = () => { const [a, b] = [...P.values()]; return b ? { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2 - innerWidth / 2, cy: (a.y + b.y) / 2 - innerHeight / 2 } : { x: a.x, y: a.y }; };
  const zoomAt = (z, cx, cy) => { const k = z / IV.z; IV.x = cx - (cx - IV.x) * k; IV.y = cy - (cy - IV.y) * k; IV.z = z; };
  ivEl.addEventListener('pointerdown', e => { if (!IV || !e.target.closest('.iv-s')) return; IV.moved = false; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); g = { ...S0(), z: IV.z, ox: IV.x, oy: IV.y }; ivEl.classList.add('mv'); try { ivEl.setPointerCapture(e.pointerId); } catch (_) { /* ya se ha soltado */ } });
  ivEl.addEventListener('pointermove', e => {
    if (!IV || !g || !P.has(e.pointerId)) return;
    P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const s = S0(), T = ivEl.querySelector('.iv-t');
    if (P.size > 1) { zoomAt(Math.max(1, Math.min(6, g.z * (s.d / g.d))), s.cx, s.cy); IV.moved = true; return ivSet(true); }
    if (g.d) return;
    const dx = s.x - g.x, dy = s.y - g.y;
    if (Math.hypot(dx, dy) > 6) IV.moved = true;
    if (IV.z > 1) { IV.x = g.ox + dx; IV.y = g.oy + dy; return ivSet(); }
    if (!g.ax && Math.hypot(dx, dy) > 8) g.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (g.ax === 'x') T.style.setProperty('--d', (IV.n < 2 || (dx > 0 && !IV.k) || (dx < 0 && IV.k === IV.n - 1) ? dx / 3 : dx) + 'px');
    if (g.ax === 'y') { IV.y = dy; IV.x = 0; ivSet(true); ivEl.style.setProperty('--a', Math.max(0.35, 1 - Math.abs(dy) / 420)); }
    g.dx = dx; g.dy = dy; g.t = g.t || e.timeStamp; g.te = e.timeStamp;
  });
  const end = e => {
    if (!IV || !P.delete(e.pointerId)) return;
    if (P.size) { g = { ...S0(), z: IV.z, ox: IV.x, oy: IV.y, d: 1 }; return; }
    ivEl.classList.remove('mv');
    ivEl.style.removeProperty('--a');
    const s = g;
    g = null;
    ivEl.querySelector('.iv-t')?.style.setProperty('--d', '0px');
    if (IV.z <= 1.02) IV.z = 1;
    if (s?.ax === 'x') { const v = Math.abs(s.dx) / Math.max(1, s.te - s.t); if (Math.abs(s.dx) > innerWidth * 0.28 || (v > 0.45 && Math.abs(s.dx) > 30)) return ivGo(IV.k - Math.sign(s.dx)); }
    if (s?.ax === 'y') { if (Math.abs(s.dy) > 110) return ivClose(); IV.y = 0; }
    if (!IV.moved && e.target.closest?.('.iv-s')) {
      if (e.timeStamp - tap < 320) { tap = 0; const cx = e.clientX - innerWidth / 2, cy = e.clientY - innerHeight / 2; if (IV.z > 1) { IV.z = 1; IV.x = IV.y = 0; } else zoomAt(2.5, cx, cy); IV.moved = true; } else tap = e.timeStamp;
    }
    ivSet();
  };
  ivEl.addEventListener('pointerup', end);
  ivEl.addEventListener('pointercancel', end);
  ivEl.addEventListener('wheel', e => { if (!IV) return; e.preventDefault(); if (e.ctrlKey || IV.n < 2 || Math.abs(e.deltaY) > Math.abs(e.deltaX)) { zoomAt(Math.max(1, Math.min(6, IV.z * Math.exp(-e.deltaY / 300))), e.clientX - innerWidth / 2, e.clientY - innerHeight / 2); ivSet(); } }, { passive: false });
}
addEventListener('keydown', e => {
  // con una imagen seleccionada: Intro la abre, y + y − cambian su tamaño
  const id = !IV && !ICR && $('#mdl').hidden && !e.target.closest?.('input,textarea,[contenteditable]') && imSel();
  if (id && e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); e.stopImmediatePropagation(); return imView(id, IMK); }
  if (id && /^[+-]$/.test(e.key) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); return imPut(id, (L, at) => { const v = Math.max(15, Math.min(imFl(at) ? 65 : 100, imW(at) + (e.key === '+' ? 5 : -5))); at.w = v === 100 ? '' : v; }, 'type'); }
  if (!IV || ICR || !$('#mdl').hidden) return;
  const k = { Escape: () => ivClose(), ArrowLeft: () => ivGo(IV.k - 1), ArrowRight: () => ivGo(IV.k + 1) }[e.key];
  if (e.key === 'Tab') { const F = [...ivEl.querySelectorAll('button:not([disabled])')], i = F.indexOf(document.activeElement); e.preventDefault(); e.stopImmediatePropagation(); return F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length]?.focus(); }
  if (e.key === 'Enter' || e.key === ' ') return e.stopImmediatePropagation();
  e.stopImmediatePropagation();
  if (k) { e.preventDefault(); k(); }
}, true);

/* ---------- recortar y girar ---------- */
let ICR = null;
const icEl = document.createElement('div');
icEl.id = 'ic';
icEl.hidden = true;
icEl.setAttribute('role', 'dialog');
icEl.setAttribute('aria-modal', 'true');
document.body.append(icEl);
const IC_R = () => [['', LX('Libre', 'Free')], ['o', LX('Original', 'Original')], ['1', '1:1'], ['1.3333', '4:3'], ['0.75', '3:4'], ['1.7778', '16:9'], ['0.5625', '9:16']];
async function imCrop(id, k, then) {
  const x = imParse(imBlk(id)?.text || '')[k];
  if (!x) return;
  const oid = (x.a.o || '').replace('img:', ''), src = S.assets[oid] && !S.assets[x.id]?.ink ? oid : x.id, a = S.assets[src];
  if (!a) return toast('Imagen no disponible');
  closePop(false);
  const im = new Image();
  im.src = a.d;
  try { await im.decode(); } catch (e) { return toast('No se pudo leer la imagen'); }
  const c = src === oid && /^[\d.,]+$/.test(x.a.c || '') ? x.a.c.split(',').map(Number) : [0, 0, 100, 100, 0];
  ICR = { id, k, src, im, then, rot: c[4] || 0, b: { x: c[0], y: c[1], w: c[2], h: c[3] }, r: '' };
  icEl.innerHTML = `<div class="ic-h"><button data-ic="no">${tr('Cancelar')}</button><b>${LX('Recortar', 'Crop')}</b><button data-ic="ok" class="ok">${tr('Listo')}</button></div><div class="ic-s"><div class="ic-w"><canvas></canvas><div class="ic-b"><u></u><u></u><u></u><u></u>${['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(h => `<i data-h="${h}"></i>`).join('')}</div></div></div><div class="ic-f"><div class="ic-r">${IC_R().map(([v, l]) => `<button data-r="${v}" class="${v ? '' : 'on'}">${l}</button>`).join('')}</div><div class="ic-x"><button data-ic="rot">${sv(IMI.rot, 20)}${LX('Girar', 'Rotate')}</button><button data-ic="all">${LX('Imagen entera', 'Whole image')}</button></div></div>`;
  icEl.hidden = false;
  document.body.classList.add('ic-on');
  phSync();
  icFit();
  icEl.querySelector('.ok').focus({ preventScroll: true });
}
function icFit() {
  const C = ICR, s = icEl.querySelector('.ic-s'), q = C.rot % 180 !== 0, W = q ? C.im.naturalHeight : C.im.naturalWidth, H = q ? C.im.naturalWidth : C.im.naturalHeight, pad = 28;
  const z = Math.min((s.clientWidth - pad * 2) / W, (s.clientHeight - pad * 2) / H, 1.6), cv = icEl.querySelector('canvas'), d = Math.min(2, devicePixelRatio || 1);
  C.W = W; C.H = H; C.vw = W * z; C.vh = H * z;
  cv.width = Math.round(C.vw * d); cv.height = Math.round(C.vh * d);
  cv.style.width = C.vw + 'px'; cv.style.height = C.vh + 'px';
  icPaint(cv, C, 0, 0, W, H);
  icBox();
}
/* dibuja un trozo de la imagen ya girada, llenando el lienzo */
function icPaint(cv, C, x, y, w, h) {
  const g = cv.getContext('2d'), z = cv.width / w;
  g.imageSmoothingQuality = 'high';
  g.setTransform(z, 0, 0, cv.height / h, -x * z, -y * (cv.height / h));
  g.translate(C.W / 2, C.H / 2);
  g.rotate((C.rot * Math.PI) / 180);
  g.drawImage(C.im, -C.im.naturalWidth / 2, -C.im.naturalHeight / 2);
}
function icBox() { const { b } = ICR, s = icEl.querySelector('.ic-b').style; s.left = b.x + '%'; s.top = b.y + '%'; s.width = b.w + '%'; s.height = b.h + '%'; }
/* la proporción elegida, en tanto por ciento del ancho y el alto */
const icR = () => { const { r, W, H } = ICR; return r === '' ? 0 : ((r === 'o' ? W / H : +r) * H) / W; };
function icRatio(v) {
  ICR.r = v;
  icEl.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x.dataset.r === v));
  const R = icR(), b = ICR.b;
  if (R) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2; let h = Math.sqrt((b.w * b.h) / R), w = h * R; const f = Math.min(1, 100 / w, 100 / h); w *= f; h *= f; ICR.b = { w, h, x: Math.max(0, Math.min(100 - w, cx - w / 2)), y: Math.max(0, Math.min(100 - h, cy - h / 2)) }; }
  icBox();
}
function icClose() { const C = ICR; ICR = null; icEl.hidden = true; icEl.innerHTML = ''; document.body.classList.remove('ic-on'); phSync(); return C; }
function icOk() {
  const C = ICR, b = C.b, whole = b.w > 99.4 && b.h > 99.4 && !C.rot;
  let nid = C.src, a = {};
  if (!whole) {
    const w = Math.max(1, Math.round((C.W * b.w) / 100)), h = Math.max(1, Math.round((C.H * b.h) / 100)), cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    icPaint(cv, C, (C.W * b.x) / 100, (C.H * b.y) / 100, w, h);
    nid = uid();
    S.assets[nid] = { d: cv.toDataURL('image/jpeg', 0.9), w, h };
    assetsDirty = true;
    a = { o: 'img:' + C.src, c: [b.x, b.y, b.w, b.h, C.rot].map(v => +v.toFixed(2)).join(',') };
  }
  icClose();
  imPut(C.id, L => { L[C.k].id = nid; delete L[C.k].a.o; delete L[C.k].a.c; Object.assign(L[C.k].a, a); });
  C.then?.();
}
icEl.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !ICR) return;
  if (b.dataset.r != null) return icRatio(b.dataset.r);
  const k = b.dataset.ic;
  if (k === 'no') { const C = icClose(); return C.then?.(); }
  if (k === 'ok') return icOk();
  if (k === 'all') { ICR.b = { x: 0, y: 0, w: 100, h: 100 }; return icRatio(''); }
  if (k === 'rot') { const c = ICR.b; ICR.rot = (ICR.rot + 270) % 360; ICR.b = { x: c.y, y: 100 - c.x - c.w, w: c.h, h: c.w }; icFit(); if (ICR.r) icRatio(ICR.r); }
});
{
  let g = null;
  icEl.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-h]')?.dataset.h || (e.target.closest('.ic-b') ? 'm' : '');
    if (!h || !ICR) return;
    e.preventDefault();
    g = { h, x: e.clientX, y: e.clientY, b: { ...ICR.b } };
    icEl.setPointerCapture?.(e.pointerId);
  });
  icEl.addEventListener('pointermove', e => {
    if (!g || !ICR) return;
    const dx = ((e.clientX - g.x) / ICR.vw) * 100, dy = ((e.clientY - g.y) / ICR.vh) * 100, o = g.b, R = icR(), mw = (48 / ICR.vw) * 100, mh = (48 / ICR.vh) * 100;
    if (g.h === 'm') { ICR.b = { ...o, x: Math.max(0, Math.min(100 - o.w, o.x + dx)), y: Math.max(0, Math.min(100 - o.h, o.y + dy)) }; return icBox(); }
    let l = o.x, t = o.y, r = o.x + o.w, d = o.y + o.h;
    if (g.h.includes('w')) l = Math.max(0, Math.min(r - mw, l + dx));
    if (g.h.includes('e')) r = Math.min(100, Math.max(l + mw, r + dx));
    if (g.h.includes('n')) t = Math.max(0, Math.min(d - mh, t + dy));
    if (g.h.includes('s')) d = Math.min(100, Math.max(t + mh, d + dy));
    if (R) {
      // manda el lado que se mueve; el otro lo sigue sin salirse
      let w = r - l, hh = d - t;
      if (/^[ns]$/.test(g.h)) w = hh * R; else hh = w / R;
      const fx = g.h.includes('w') ? o.x + o.w : g.h.includes('e') ? 100 - o.x : 2 * Math.min(o.x + o.w / 2, 100 - o.x - o.w / 2), fy = g.h.includes('n') ? o.y + o.h : g.h.includes('s') ? 100 - o.y : 2 * Math.min(o.y + o.h / 2, 100 - o.y - o.h / 2), f = Math.min(1, fx / w, fy / hh);
      w *= f; hh *= f;
      l = g.h.includes('w') ? o.x + o.w - w : g.h.includes('e') ? o.x : o.x + (o.w - w) / 2;
      t = g.h.includes('n') ? o.y + o.h - hh : g.h.includes('s') ? o.y : o.y + (o.h - hh) / 2;
      r = l + w; d = t + hh;
    }
    ICR.b = { x: l, y: t, w: r - l, h: d - t };
    icBox();
  });
  for (const v of ['pointerup', 'pointercancel']) icEl.addEventListener(v, () => { g = null; });
}
addEventListener('keydown', e => { if (!ICR) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); icEl.querySelector('[data-ic=no]').click(); } else if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); icOk(); } }, true);
addEventListener('resize', () => { if (ICR) icFit(); });

/* ---------- en el PDF: la misma disposición ---------- */
function pdfImages(t, x0, w0, P) {
  const all = imParse(t), at = imAt(all), L = all.filter(x => S.assets[x.id]?.w && /^data:image\/jpeg/.test(S.assets[x.id].d));
  if (!L.length) return;
  const n = L.length, gap = 5, A = x => S.assets[x.id].w / S.assets[x.id].h, W = n === 1 && !at.w ? Math.min(w0, S.assets[L[0].id].w * 0.75) : (w0 * imW(at)) / 100, x = x0 + (at.p === 'c' ? (w0 - W) / 2 : at.p === 'r' ? w0 - W : 0), ly = n === 1 ? 'col' : at.ly || 'mos';
  // dibuja una imagen llenando su hueco; lo que sobra no se ve
  const put = (im, X, top, w, h) => { const a = S.assets[im.id], z = Math.max(w / a.w, h / a.h), iw = a.w * z, ih = a.h * z, y = P.y - top - h; P.ops.push(`q ${X.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re W n ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${(X - (iw - w) / 2).toFixed(2)} ${(y - (ih - h) / 2).toFixed(2)} cm /${P.img(a)} Do Q`); };
  const line = (h, f) => { P.need(h + gap + 4); f(); P.y -= h + gap; };
  const grid = (G, c) => { const s = (W - gap * (c - 1)) / c; for (let i = 0; i < G.length; i += c) line(s, () => G.slice(i, i + c).forEach((im, k) => put(im, x + k * (s + gap), 0, s, s))); };
  if (n === 1 && imFl(at)) { const h = W / A(L[0]); P.need(h + 10); put(L[0], x, 0, W, h); return P.float({ p: imFl(at), w: W, bot: P.y - h }); }
  P.y -= 4;
  if (ly === 'col') L.forEach(im => { let w = W, h = w / A(im); if (h > P.max) { h = P.max; w = h * A(im); } line(h, () => put(im, x + (at.p === 'c' ? (W - w) / 2 : at.p === 'r' ? W - w : 0), 0, w, h)); if (im.alt) P.para(im.alt, { f: 'I', sz: 9.5, lead: 13, x, w: W, g: 0.45, after: 8 }); });
  else if (ly === 'grid') grid(L, imCols(n));
  else if (ly === 'big') {
    const m = Math.min(4, n), k = m - 1, h = W * 0.6, w1 = k > 1 ? (W - gap) * 0.66 : (W - gap) / 2, w2 = W - gap - w1, s = (h - gap * (k - 1)) / k;
    line(h, () => { put(L[0], x, 0, w1, h); L.slice(1, m).forEach((im, j) => put(im, x + w1 + gap, j * (s + gap), w2, s)); });
    if (n > m) grid(L.slice(m), n - m === 1 ? 2 : imCols(n - m));
  } else imRows(L.map(A), 2.7).forEach(([a, b]) => { const R = L.slice(a, b), sum = R.reduce((q, im) => q + A(im), 0), h = Math.min(P.max, (W - gap * (R.length - 1)) / sum); let X = x; line(h, () => R.forEach(im => { put(im, X, 0, h * A(im), h); X += h * A(im) + gap; })); });
  P.y -= 4;
}
