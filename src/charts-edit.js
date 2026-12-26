/* ---------- gráficos: tocar y escribir encima ---------- */
/* Cada texto de un gráfico se cambia ahí mismo, y el dibujo se mueve mientras se escribe.
   CHA = {id, note, key, inp, was, add, fresh}: el gráfico que se está tocando y el dato que se escribe. */

/* un gráfico con todo lo que hace falta para cambiarlo */
function chGet(id) {
  const n = S.notes[cur], i = n ? n.blocks.findIndex(b => b.id === id) : -1;
  if (i < 0 || !CHRE.test(n.blocks[i].text)) return null;
  const spec = chartSpec(parseCode(n.blocks[i].text).body), src = chartSrc(n, i);
  return { n, i, b: n.blocks[i], spec, src, rows: src.rows };
}
function chPut(o, kind) {
  if (o.rows) {
    if (o.src.tb) { o.src.tb.text = tableToMd(o.rows); redrawTbl(o.src.tb); }
    if (!o.src.tb || o.src.link) o.spec.tbl = tableToMd(o.rows);
  }
  o.b.text = '```chart\n' + chartBody(o.spec) + '\n```';
  touch(kind);
  csSoon();
}
/* pasa un dibujo al siguiente tocando solo lo que cambia: así las barras se mueven en vez de saltar */
function chMorph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b.cloneNode(true)); return; }
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((y, k) => (A[k] ? chMorph(A[k], y) : a.append(y.cloneNode(true))));
  A.slice(B.length).forEach(x => x.remove());
}
function chRedraw(id, n = S.notes[cur], i = n ? n.blocks.findIndex(b => b.id === id) : -1, L) {
  const el = blockEl(id), old = el?.querySelector('.chart');
  if (i < 0 || !old) return;
  const h = blockHTML(n, n.blocks[i], i, (L || layout(n))[i]), o = RN.els.get(id);
  if (o && o.h === h && !RN.dirty.has(el) && !CHA) return;
  const t = document.createElement('template');
  t.innerHTML = h;
  const nw = t.content.querySelector('.chart');
  if (!nw) return;
  rnMark(RMO.takeRecords());
  const dirty = RN.dirty.has(el), hl = old.classList.contains('hl');
  chMorph(old, nw);
  if (hl && !nw.classList.contains('cha')) old.classList.add('hl');
  const c = old.querySelector('.ch-dc');
  if (c) c._t = null;
  RMO.takeRecords();
  if (o) o.h = h;
  if (!dirty) RN.dirty.delete(el);
  chFit(old);
  if (CHA?.id === id && CHA.inp) chPlace();
}
function refreshCharts() {
  const n = S.notes[cur];
  if (!n || !n.blocks.some(b => CHRE.test(b.text))) return;
  const L = layout(n);
  n.blocks.forEach((b, i) => { if (CHRE.test(b.text) && editing !== b.id) chRedraw(b.id, n, i, L); });
}
/* después de volver a dibujar la nota: lo que se estaba escribiendo sigue en su sitio */
function chAfter() {
  csSoon();
  if (CHA) {
    const el = CHA.note === cur && chGet(CHA.id) && blockEl(CHA.id);
    if (!el) { const a = CHA; CHA = null; a.inp?.remove(); chClean(S.notes[a.note], a.id); }
    else if (CHA.inp) { if (!CHA.inp.isConnected) { el.append(CHA.inp); CHA.inp.focus({ preventScroll: true }); } chPlace(); }
  }
  chFitAll($('#blocks'));
}

/* ---------- escribir ---------- */
const chEl = (id, key) => [...(blockEl(id)?.querySelectorAll('[data-ce]') || [])].find(x => x.dataset.ce === key);
const chAt = key => { const [k, r, c] = key.split(':'); return { k, r: +r, c: +c }; };
const chRead = (o, key) => { const { k, r, c } = chAt(key); return k === 't' ? o.spec.title : k === 'g' ? (o.spec.ref === 'avg' ? '' : o.spec.ref) : k === 'k' ? o.spec.tasks[r]?.t || '' : o.rows?.[r]?.[c] || ''; };
function chWrite(o, key, v) {
  const { k, r, c } = chAt(key);
  if (k === 't') o.spec.title = v.trim();
  else if (k === 'g') o.spec.ref = v.trim();
  else if (k === 'k') { if (o.spec.tasks[r]) o.spec.tasks[r].t = v; } else if (o.rows?.[r]) {
    const was = o.rows[r][c];
    if (o.spec.cols[was] && (c === chLab(o.rows, o.spec) || !r)) { o.spec.cols[v] = o.spec.cols[was]; delete o.spec.cols[was]; } // el color sigue al nombre
    if (!r) { const ren = x => (x && nrm(x) === nrm(was) ? v : x); for (const q of ['col', 'col2', 'lab']) o.spec[q] = ren(o.spec[q]); o.spec.more = o.spec.more.map(ren); }
    o.rows[r][c] = v;
  }
}
/* empieza a tocar un gráfico; con «key», a escribir ese dato */
function chOpen(id, key) {
  if (CHA && CHA.id !== id) chClose();
  if (editing) commitEdit();
  if (!CHA) { CHA = { id, note: cur }; chRedraw(id); }
  CHA.down = -1;
  if (key) chEdit(key);
}
function chEdit(key) {
  chStop();
  const A = CHA, o = A && chGet(A.id);
  if (!o) return;
  const { k, r, c } = chAt(key);
  if (k === 'c' && o.src.tb) {
    if (!r) return toast(LX('Este nombre viene de la tabla: cámbialo allí', 'This name comes from the table: change it there'));
    if (tblData(o.src.tb).ct[c] === 'calc') return toast(LX('Esa columna se calcula sola en la tabla', 'That column is calculated in the table'));
  }
  if (!chEl(A.id, key)) return;
  const inp = document.createElement('input');
  inp.className = 'ch-inp';
  inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 200;
  if (k === 'g' || (k === 'c' && r && c !== chLab(o.rows, o.spec))) inp.inputMode = 'decimal';
  inp.value = chRead(o, key);
  Object.assign(A, { key, at: key, inp, was: inp.value });
  chRedraw(A.id);
  const el = chEl(A.id, key);
  if (!el) { A.key = A.inp = null; return; }
  inp.placeholder = el.textContent && el.classList.contains('ph') ? el.textContent : '';
  inp.setAttribute('aria-label', k === 't' ? LX('Título del gráfico', 'Chart title') : k === 'g' ? LX('Objetivo', 'Target') : k === 'k' ? tr('Escribe una tarea') : `${o.rows[0][c] || LX('Dato', 'Value')} ${r || ''}`.trim());
  blockEl(A.id).append(inp);
  chPlace();
  inp.focus({ preventScroll: true });
  inp.select();
  inp.scrollIntoView?.({ block: 'nearest' });
  inp.addEventListener('input', () => { const q = chGet(A.id); if (!q || CHA !== A) return; chWrite(q, key, inp.value); chPut(q, 'type'); chRedraw(A.id); });
  inp.addEventListener('keydown', chKey);
  inp.addEventListener('paste', chPaste);
  inp.addEventListener('blur', () => setTimeout(() => { if (CHA === A && A.inp === inp && document.activeElement !== inp && !document.hidden) chStop(); }, 0));
}
/* la casilla de escribir va justo encima del texto que cambia */
function chPlace() {
  const A = CHA, el = A?.inp && chEl(A.id, A.key), B = el && blockEl(A.id);
  if (!B) return;
  const r = el.getBoundingClientRect(), b = B.getBoundingClientRect(), ch = B.querySelector('.chart').getBoundingClientRect(), cs = getComputedStyle(el), f = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  // en píxeles de la nota: si está ampliada, la pantalla mide otra cosa
  const z = zOf(el), q = (r.left - b.left) / z, W = r.width / z, L = (ch.left - b.left) / z, R = (ch.right - b.left) / z;
  const title = A.key === 't', mid = !!el.closest('.ch-x,.ch-cw'), need = Math.max(chTW(A.inp.value || A.inp.placeholder || '', f) + 22, title ? 180 : mid ? 58 : 64), h = Math.max(24, Math.min(r.height / z, parseFloat(cs.fontSize) * 1.6) + 6);
  const w = Math.min(need, mid ? 160 : Math.max(64, R - Math.max(L, q) + 6));
  let x = mid ? q + W / 2 - w / 2 : cs.textAlign === 'right' ? q + W - w + 6 : q - 6;
  x = Math.max(L - 6, Math.min(x, R - w + 6));
  Object.assign(A.inp.style, { left: x + 'px', top: (r.top + r.height / 2 - b.top) / z - h / 2 + 'px', width: w + 'px', height: h + 'px', fontSize: cs.fontSize, fontWeight: cs.fontWeight, textAlign: mid ? 'center' : cs.textAlign === 'right' ? 'right' : 'left' });
}
/* una suma escrita a mano se resuelve: 120+35,5 */
function chCalc(v) {
  if (!/^[\d.,\s€$£%kKM]+([+\-*x×/][\d.,\s€$£%kKM]+)+$/.test(v) || chNum(v.replace(/[+\-*x×/].*$/, '')) == null || /^\s*\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\s*$/.test(v)) return null;
  const T = v.split(/([+\-*x×/])/).map(x => x.trim()), L = [chNum(T[0])];
  for (let k = 1; k < T.length; k += 2) {
    const b = chNum(T[k + 1]);
    if (b == null) return null;
    if (/[*x×]/.test(T[k])) L.push(L.pop() * b); else if (T[k] === '/') L.push(L.pop() / b); else L.push(T[k] === '-' ? -b : b);
  }
  const s = L.reduce((a, x) => a + x, 0);
  return isFinite(s) ? +s.toFixed(4) : null;
}
/* al dejar un número: resuelve la cuenta y le pone la unidad que llevan los demás */
function chTidy(o, key) {
  const { k, r, c } = chAt(key);
  if (k !== 'c' || !r || !o.rows?.[r] || c === chLab(o.rows, o.spec)) return false;
  const v = (o.rows[r][c] || '').trim(), sum = chCalc(v);
  let t = sum == null ? v : String(sum).replace('.', LANG === 'en' ? '.' : ',');
  if (/^-?[\d.,]+$/.test(t) && chNum(t) != null) {
    const L = o.rows.slice(1).map((x, i) => (i + 1 === r ? '' : x[c] || '')).filter(x => chNum(x) != null), ends = L.map(x => (x.trim().match(/^([€$£]?)-?[\d.,\s]*\d(\s*(?:k|K|M)\s?[€$£]?)$/) || []).slice(1).join('|'));
    // si los demás van en miles («28 k€»), este también
    const kM = sum == null && ends[0] && ends.every(x => x === ends[0]) ? ends[0].split('|') : null, u = kM ? { p: kM[0], s: kM[1] } : chUnit([...(sum == null ? [] : [v]), ...L]);
    if (o.spec.type !== 'kpi' || sum != null) t = u.p && t[0] === '-' ? '-' + u.p + t.slice(1) : (u.p || '') + t + (u.s || '');
  }
  if (t === o.rows[r][c]) return false;
  o.rows[r][c] = t;
  return true;
}
/* deja de escribir pero sigue en el gráfico: lo que se teclee después no puede caer en la nota */
function chRest(cancel) {
  const id = CHA?.id;
  chStop(cancel);
  blockEl(id)?.querySelector('.chart')?.focus({ preventScroll: true });
}
function chStop(cancel) {
  const A = CHA;
  if (!A?.inp) return;
  const { inp, key, was } = A;
  A.inp = A.key = null;
  inp.remove();
  const o = chGet(A.id);
  if (o) {
    if (cancel && chRead(o, key) !== was) { chWrite(o, key, was); chPut(o); } else if (chTidy(o, key)) chPut(o, 'type');
  }
  chRedraw(A.id);
}
/* el orden al escribir: el título y, fila a fila, el nombre y sus datos */
function chKeys(id) {
  const o = chGet(id), li = o?.rows ? chLab(o.rows, o.spec) : 0;
  return [...new Set([...(blockEl(id)?.querySelectorAll('[data-ce]') || [])].map(x => x.dataset.ce))].filter(k => !/^(c:0:|g$)/.test(k)).sort((a, b) => { const x = chAt(a), y = chAt(b); return x.k === 't' ? -1 : y.k === 't' ? 1 : x.r - y.r || (x.c === li ? -1 : y.c === li ? 1 : x.c - y.c); });
}
/* por dónde se empieza a escribir: lo primero que falta o, si está todo, el primer dato */
const chFirst = id => { const o = chGet(id), K = chKeys(id); return K.find(k => k !== 't' && !chRead(o, k).trim()) || K.find(k => k !== 't') || 't'; };
function chKey(e) {
  const A = CHA, inp = e.target;
  e.stopPropagation();
  if (imeBusy(e) || !A) return;
  const { k, r, c } = chAt(A.key), go = key => key && chEdit(key), empty = !inp.value.trim();
  if (e.key === 'Escape') { e.preventDefault(); return chRest(true); }
  if (e.key === 'Enter' || e.key === 'Tab') {
    e.preventDefault();
    const K = chKeys(A.id), at = K.indexOf(A.key), back = e.shiftKey && e.key === 'Tab', o = chGet(A.id);
    if (k === 'g') return chRest();
    if (back) return at > 0 ? go(K[at - 1]) : chRest();
    // al poner nombre a una serie nueva, Intro va bajando por su columna
    if (k === 'c' && (!r || A.down === c)) { const nx = `c:${r + 1}:${c}`; if (!K.includes(nx)) return chRest(); chEdit(nx); A.down = c; return; }
    const last = at === K.length - 1;
    // en el último hueco vacío, Intro termina; en el último dato, abre una fila más
    if (empty && k !== 't' && last && (k === 'k' ? K.length > 2 : o.rows[r].every(x => !x.trim()))) { chStop(); chClose(); return; }
    if (empty && k === 'c' && c === chLab(o.rows, o.spec) && o.rows.slice(r).every(q => q.every(x => !x.trim())) && r > 1) { chStop(); chClose(); return; }
    if (last && (k !== 't' || K.length < 2)) return chAdd(A.id);
    // Intro va a lo que falta por escribir; si no falta nada, al mismo dato de la fila siguiente. Tab, siempre al de al lado
    const nx = K[at + 1], same = K.slice(at + 1).find(x => chAt(x).k === 'c' && chAt(x).c === c);
    return go(e.key === 'Enter' && k === 'c' && same && chRead(o, nx).trim() ? same : nx);
  }
  if (e.key === 'Backspace' && empty && k === 'k') { const o = chGet(A.id); if (o.spec.tasks.length > 1) { e.preventDefault(); A.inp.remove(); A.inp = A.key = null; o.spec.tasks.splice(r, 1); chPut(o); chRedraw(A.id); chEdit('k:' + Math.max(0, r - 1)); } return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const d = e.key === 'ArrowDown' ? 1 : -1, K = chKeys(A.id), same = K.filter(x => (k === 'k' ? x[0] === 'k' : k === 'c' && chAt(x).k === 'c' && chAt(x).c === c)), q = same.indexOf(A.key) + d;
    e.preventDefault();
    if (k === 't') { if (d > 0) go(K[1]); } else if (q < 0) go('t'); else go(same[q]);
  }
}
/* ¿la primera fila de lo pegado son los nombres de las columnas? Los años (2025, 2026) también lo son */
const chIsHead = G => { const yr = v => /^(19|20)\d\d$/.test(v.trim()), num = v => chNum(v) != null && !yr(v); return G.length > 1 && !G[0].slice(1).some(num) && G.slice(1).some(r => r.slice(1).some(num)); };
/* pegar una tabla de Excel, de una web o de otra nota rellena el gráfico */
function chPaste(e) {
  const A = CHA, G = clipGrid(e.clipboardData), o = A && chGet(A.id);
  if (!G || !o?.rows || o.src.tb) return;
  let { r: r0, c: c0 } = chAt(A.key);
  const blank = o.rows.slice(1).every(r => r.every(x => !x.trim())), head = chIsHead(G);
  if (!A.key.startsWith('c:') && !blank) return;
  e.preventDefault();
  if (blank) { o.rows = head ? [] : [o.rows[0]]; r0 = head ? 0 : 1; c0 = 0; }
  const W = Math.max(o.rows[0]?.length || 0, c0 + G[0].length);
  o.rows.forEach((r, k) => { while (r.length < W) r.push(k ? '' : tr('Columna') + ' ' + (r.length + 1)); });
  while (o.rows.length < r0 + G.length) o.rows.push(Array(W).fill(''));
  G.forEach((g, y) => g.forEach((v, x) => { o.rows[r0 + y][c0 + x] = v.replace(/\n/g, ' '); }));
  if (blank) Object.assign(o.spec, (({ type, col, col2, more, lab, agg, sort }) => ({ type, col, col2, more, lab, agg, sort }))(bestChart(o.rows)));
  A.inp.remove(); A.inp = A.key = null; A.fresh = 0;
  chPut(o);
  chRedraw(A.id);
}

/* ---------- añadir, quitar y cerrar ---------- */
function chAdd(id) {
  chOpen(id);
  chStop();
  const o = chGet(id), A = CHA;
  if (!o || !A) return;
  if (o.spec.type === 'progress') { o.spec.tasks.push({ t: '', done: false }); chPut(o, 'type'); chRedraw(id); return chEdit('k:' + (o.spec.tasks.length - 1)); }
  if (!o.rows) o.rows = [chHead(), ['', '']];
  else {
    const tb = o.src.tb, at = o.rows.length > 1 && TOTR(o.rows.at(-1)) ? o.rows.length - 1 : o.rows.length, li = chLab(o.rows, o.spec);
    // si ya hay un hueco sin escribir, se usa ese
    const free = o.rows.findIndex((r, k) => k && !(r[li] || '').trim() && (tb ? rowEmpty(tb, r) : r.every(x => !x.trim())));
    if (free < 0) o.rows.splice(at, 0, tb ? newRow(tb, o.rows, tblData(tb).ct) : Array(o.rows[0].length).fill(''));
  }
  A.add = 1;
  chPut(o, 'type');
  chRedraw(id);
  const q = chGet(id), li = chLab(q.rows, q.spec), r = q.rows.findIndex((x, k) => k && !(x[li] || '').trim());
  if (r > 0) chEdit(`c:${r}:${li}`);
}
const chHead = () => [LX('Concepto', 'Item'), LX('Valor', 'Value')];
function chDel(id, r, task) {
  chStop();
  const o = chGet(id);
  if (!o) return;
  if (task) o.spec.tasks.splice(r, 1);
  else {
    const li = chLab(o.rows, o.spec);
    delete o.spec.cols[o.rows[r][li]];
    o.rows.splice(r, 1);
    if (o.rows.length < 2) o.rows.push(o.rows[0].map(() => ''));
    if (o.src.tb) toast(LX('Fila quitada también de la tabla', 'Row removed from the table as well'), { label: tr('Deshacer'), fn: () => undoRedo(false) });
  }
  chPut(o);
  if (o.src.tb) renderNote(); else chRedraw(id);
}
/* quita los huecos que se quedaron sin escribir; si no se escribió nada, quita el gráfico */
function chClean(n, id) {
  const i = n ? n.blocks.findIndex(b => b.id === id) : -1;
  if (i < 0 || !CHRE.test(n.blocks[i].text)) return false;
  const b = n.blocks[i], spec = chartSpec(parseCode(b.text).body), src = chartSrc(n, i), own = !src.tb && src.rows;
  let ch = false;
  if (spec.type === 'progress' && spec.src === 'own') {
    const T = spec.tasks.filter(t => t.t.trim());
    if (!T.length && !own) { n.blocks.splice(i, 1); if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 }); return 'gone'; }
    if (T.length !== spec.tasks.length) { spec.tasks = T; ch = true; }
  } else if (own) {
    const R = src.rows.filter((r, k) => !k || r.some(x => x.trim()));
    if (R.length < 2 && !spec.tasks.some(t => t.t.trim())) { n.blocks.splice(i, 1); if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 }); return 'gone'; }
    if (R.length !== src.rows.length) { src.rows = R; ch = true; }
  }
  if (ch) { if (own) spec.tbl = tableToMd(src.rows); b.text = '```chart\n' + chartBody(spec) + '\n```'; }
  return ch;
}
function chClose() {
  const A = CHA;
  if (!A) return;
  chStop();
  CHA = null;
  const n = S.notes[A.note], r = chClean(n, A.id);
  if (A.note !== cur) return;
  if (r) touch(r === 'gone' ? undefined : 'type');
  // el clic que cierra el gráfico tiene que llegar a donde iba: lo que mueve la página espera un momento
  if (r === 'gone') { const el = blockEl(A.id); if (el) el.style.visibility = 'hidden'; setTimeout(() => { if (S.notes[cur] === n && !editing) renderNote(); else blockEl(A.id)?.remove(); }, 160); } else chRedraw(A.id);
}
document.addEventListener('mousedown', e => { if (CHA && !e.target.closest('.chart.cha,.ch-inp,#pop,#mdl,#toast,#chs')) chClose(); }, true);
document.addEventListener('keydown', e => {
  const c = e.target.closest?.('#blocks .chart');
  if (!c || e.target !== c) return;
  const id = c.closest('.blk').dataset.id;
  if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); chOpen(id); chEdit(chFirst(id)); } else if (e.key === 'Escape' && CHA) { e.preventDefault(); e.stopPropagation(); chClose(); }
  else if (CHA?.id === id && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete')) {
    // con el gráfico abierto, escribir cambia el último dato que se tocó, como en una hoja de cálculo
    e.stopPropagation();
    if (e.key.length === 1) chEdit(CHA.at || chFirst(id));
    if (!CHA.inp || e.key.length > 1) e.preventDefault();
  }
}, true);

/* ---------- el clic ---------- */
function chClick(e, id) {
  const q = s => e.target.closest(s), o = chGet(id);
  let x;
  if (!o) return;
  if (onPhone()) {
    // con el dedo, todo se cambia en la hoja; marcar una tarea sigue siendo un toque
    if (CSH?.id === id) return;
    const k = q('[data-ce]')?.dataset.ce || q('[data-cek]')?.dataset.cek;
    return chartCfg(id, { key: k });
  }
  if ((x = q('[data-cty]'))) return chType(id, x.dataset.cty);
  if ((x = q('[data-ctyp]'))) return chPop(x, `<div class="ch-ts">${CH_TYPES.map(([k, l, ic]) => `<button data-v="${k}" class="${o.spec.type === k ? 'on' : ''}">${sv(ic, 20)}<span>${tr(l)}</span></button>`).join('')}</div>`, v => chType(id, v));
  if ((x = q('[data-cpal]'))) return chColors(x, id);
  if ((x = q('[data-cmore]'))) return chMore(x, id);
  if (q('[data-cadd]')) return chAdd(id);
  if (q('[data-cser]')) return chSerie(id);
  if ((x = q('[data-cdc]'))) return chSerieDel(id, +x.dataset.cdc);
  if ((x = q('[data-cdel]'))) return chDel(id, +x.dataset.cdel);
  if ((x = q('[data-cdt]'))) return chDel(id, +x.dataset.cdt, 1);
  if ((x = q('[data-cgoal]'))) return chGoal(id, +x.dataset.cgoal);
  if ((x = q('[data-clt]'))) return chLink(id, x.dataset.clt);
  if ((x = q('[data-csw]')) && x.dataset.lab) { const l = x.dataset.lab; if (CHA?.id !== id) chOpen(id); chStop(); return chColor(x.isConnected ? x : blockEl(id), id, l); }
  if ((x = q('[data-ce]'))) return chOpen(id, x.dataset.ce);
  // tocar una barra, una porción o un punto es cambiar su dato; con el dedo, el primer toque solo abre el gráfico
  const first = CHA?.id !== id && matchMedia('(hover:none)').matches;
  if ((x = q('[data-cek]'))) return chOpen(id, first ? '' : x.dataset.cek);
  if ((x = q('.ch-p')) && !first) { const near = [...x.querySelectorAll('i')].map((p, k) => ({ y: Math.abs(p.getBoundingClientRect().top + 5 - e.clientY), k })).sort((a, b) => a.y - b.y)[0], key = near && x.querySelectorAll('.ch-v')[near.k]?.dataset.ce; if (key) return chOpen(id, key); }
  if ((x = q('[data-cgrp]')) && !first) { const m = x.dataset.cgrp; if (!o.src.tb) return chartCfg(id); chOpen(id); return toast(LX(`Reúne ${m} filas de la tabla: cámbialas allí`, `It gathers ${m} rows of the table: change them there`)); }
  if (o.spec.type === 'kpi' && o.spec.figs.length) return chartCfg(id); // cifras calculadas: sus cuentas están en la ventana
  chOpen(id);
}
/* menú flotante propio del gráfico: los botones con data-v llaman a fn(v) */
function chPop(at, html, fn) {
  const p = $('#pop');
  popFrom = at.closest('.chart') || at; // al cerrarlo con Escape se vuelve al gráfico, no al texto
  p.setAttribute('role', 'menu');
  p.innerHTML = `<div class="ch-pop">${html}</div>`;
  p.hidden = false;
  const r = at.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(r.left - 8, innerWidth - p.offsetWidth - 8)) + 'px';
  p.style.top = (r.bottom + 6 + p.offsetHeight > innerHeight ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6) + 'px';
  p.onclick = e => { const b = e.target.closest('button[data-v]'); if (!b) return; closePop(false); fn(b.dataset.v); };
  setTimeout(() => (p.querySelector('button.on') || p.querySelector('button'))?.focus({ preventScroll: true }), 0);
}
function chType(id, ty) {
  chStop();
  const o = chGet(id);
  if (!o || o.spec.type === ty) return;
  const s = o.spec, was = s.type, own = !o.src.tb;
  s.type = ty;
  if (ty === 'progress') {
    // los nombres que ya había se convierten en tareas
    if (!s.src || s.src === 'note') s.src = 'own';
    if (s.src === 'own' && !s.tasks.length) { const li = o.rows ? chLab(o.rows, s) : 0; s.tasks = own && o.rows ? o.rows.slice(1).filter(r => r[li].trim()).map(r => ({ t: r[li], done: false })) : []; if (!s.tasks.length) s.tasks = [{ t: '', done: false }]; }
  } else if (was === 'progress' && !o.rows) o.rows = [chHead(), ...(s.tasks.filter(t => t.t.trim()).length ? s.tasks.filter(t => t.t.trim()).map(t => [stripMd(t.t), '']) : [['', '']])];
  if (ty === 'compare' && own && o.rows && o.rows[0].length < 3) { if (/^(valor|value)$/i.test(o.rows[0][1] || '')) o.rows[0][1] = LX('Previsto', 'Planned'); o.rows.forEach((r, k) => r.push(k ? '' : LX('Real', 'Actual'))); }
  if (o.rows && (was === 'compare' || (was === 'line' && s.col2) || ty === 'compare')) {
    // de varias columnas a una, y al revés, sin perder cuáles son
    const h = o.rows[0], N = chNums(o), L = chSeries(s, h, N, own ? 6 : 2), all = ty === 'compare' && was !== 'line' ? L.sort((a, b) => a - b) : L;
    if (ty === 'compare' || ty === 'line') [s.col, s.col2, ...s.more] = [...all.map(c => h[c]), '', ''].slice(0, Math.max(2, all.length)); else if (ty !== 'kpi') Object.assign(s, { col: h[L.length === 2 && o.rows.slice(1).some(r => (r[L[1]] || '').trim()) ? L[1] : L[0]] || '', col2: '', more: [] });
  }
  // la columna que «comparar» puso para rellenar no se queda si no se usó
  if (was === 'compare' && ty !== 'line' && own && o.rows && o.rows[0].length === 3 && /^(real|actual)$/i.test(o.rows[0][2]) && o.rows.slice(1).every(r => !(r[2] || '').trim())) { o.rows.forEach(r => r.pop()); if (/^(previsto|planned)$/i.test(o.rows[0][1])) o.rows[0][1] = tr('Valor'); s.col = s.col2 = ''; s.more = []; }
  chPut(o);
  chRedraw(id);
  if (CHA?.id === id) { const k = ty === 'progress' ? 'k:0' : chKeys(id).find(x => x !== 't' && !chRead(chGet(id), x).trim()); if (CHA.fresh && k) chEdit(k); }
}
const chSwatches = (pal, on, auto) => `<div class="ch-cs">${Array.from({ length: 8 }, (_, k) => `<button data-v="${k + 1}" class="${on === k + 1 ? 'on' : ''}" aria-label="${LX('Color', 'Colour')} ${k + 1}"><i style="background:${chCol(pal, k, 8)}"></i></button>`).join('')}</div>`;
/* el color de un dato, tocando su barra, su porción o su cuadradito */
function chColor(at, id, lab) {
  const o = chGet(id);
  if (!o) return;
  chPop(at, `<h4>${esc(lab)}</h4>${chSwatches(o.spec.pal, o.spec.cols[lab])}`, v => { const q = chGet(id); if (q.spec.cols[lab] === +v) delete q.spec.cols[lab]; else q.spec.cols[lab] = +v; chPut(q); chRedraw(id); });
}
/* los colores: primero el del dato que se estaba tocando, luego el de todo y las paletas */
function chColors(at, id) {
  chStop();
  const o = chGet(id), s = o.spec, many = s.type === 'compare' || (s.type === 'line' && s.col2), one = s.type !== 'donut' && !many, a = CHA?.id === id && CHA.at ? chAt(CHA.at) : {}, it = a.k === 'c' && a.r && o.rows?.[a.r], lab = !it || s.type === 'kpi' || (s.type === 'line' && !many) ? '' : many ? (a.c === chLab(o.rows, s) ? '' : o.rows[0][a.c]) : chartData(o.n, o.i, s, true)?.items.find(x => x.r === a.r)?.label || '';
  const sw = (on, k) => chSwatches(s.pal, on).replace(/data-v="/g, `data-v="${k}`);
  chPop(at, `${lab ? `<h4>${LX('Color de', 'Colour of')} «${esc(lab)}»</h4>${sw(s.cols[lab], 'i:')}` : ''}${one ? `<h4>${lab ? LX('Color de todo', 'Colour of all') : LX('Color', 'Colour')}</h4>${chSwatches(s.pal, s.cols['*'] || 1)}` : ''}<h4>${tr('Colores')}</h4><div class="ch-ps">${Object.keys(CH_PAL).map(k => `<button data-v="p:${k}" class="${o.spec.pal === k ? 'on' : ''}"><span>${tr(CH_PAL_N[k])}</span><u>${Array.from({ length: 5 }, (_, j) => `<i style="background:${chCol(k, j, 5)}"></i>`).join('')}</u></button>`).join('')}</div>`, v => {
    const q = chGet(id);
    if (v.startsWith('p:')) { q.spec.pal = v.slice(2); q.spec.cols = {}; } else if (v.startsWith('i:')) { if (q.spec.cols[lab] === +v.slice(2)) delete q.spec.cols[lab]; else q.spec.cols[lab] = +v.slice(2); } else if (v === '1') delete q.spec.cols['*']; else q.spec.cols['*'] = +v;
    chPut(q);
    chRedraw(id);
  });
}
function chMore(at, id) {
  const o = chGet(id), s = o.spec, tb = o.n.blocks.filter(isTbl), prog = s.type === 'progress', set = f => () => { const q = chGet(id); f(q.spec, q); chPut(q); chRedraw(id); }, rows = !prog && !s.figs.length;
  const many = /^(line|compare)$/.test(s.type), N = rows && many && o.rows ? chNums(o) : [], on = N.length ? chSeries(s, o.rows[0], N, s.type === 'line' ? 1 : 2) : [], one = /^(col|line)$/.test(s.type) && on.length < 2, d = rows && one && o.rows ? chartData(o.n, o.i, s) : rows && o.rows && /^(bar|donut)$/.test(s.type) ? chartData(o.n, o.i, s) : null;
  popMenu(at, [
    ...(N.length > (s.type === 'line' ? 1 : 2) ? N.map(c => ({ label: o.rows[0][c] || tr('Columna'), ck: on.includes(c), fn: () => chShow(id, c) })) : []),
    ...(d?.grp ? [['sum', LX('Sumar las filas repetidas', 'Add up repeated rows')], ['avg', LX('Hacer la media de las repetidas', 'Average repeated rows')]].map(([k, l], j) => ({ sep: !j && N.length > 1, label: l, ck: d.grp === k, fn: set(q => { q.agg = k; }) })) : []),
    ...(rows && s.type !== 'kpi' && s.type !== 'line' ? [['', LX('Orden de la tabla', 'Table order')], ['desc', LX('De mayor a menor', 'Largest first')], ['asc', LX('De menor a mayor', 'Smallest first')]].map(([k, l], j) => ({ sep: !j && (N.length > 2 || !!d?.grp), label: l, ck: s.sort === k, fn: set(q => { q.sort = k; }) })) : []),
    ...(one && d?.kind === 'num' ? [{ sep: 1, label: LX('Línea de objetivo', 'Target line'), ck: !!s.ref && s.ref !== 'avg', fn: () => chRefLine(id) }, { label: LX('Línea de la media', 'Average line'), ck: s.ref === 'avg', fn: set(q => { q.ref = q.ref === 'avg' ? '' : 'avg'; }) }] : []),
    ...(rows && s.type !== 'kpi' ? [{ sep: 1, label: tr('Mostrar valores'), ck: s.vals, fn: set(q => { q.vals = !q.vals; }) }] : []),
    ...(s.type !== 'kpi' ? [{ label: LX('Mostrar el resumen', 'Show the summary'), ck: s.sum !== false, fn: set(q => { q.sum = q.sum === false; }) }] : []),
    ...(rows && !o.src.tb && tb.length ? [{ sep: 1, label: LX('Usar una tabla de la nota…', 'Use a table of this note…'), fn: () => popMenu(at, tb.map(t => ({ label: tableName(o.n, t), fn: () => chLink(id, t.id) }))) }] : []),
    ...(rows && o.src.tb ? [{ sep: 1, label: LX('Soltar de la tabla y guardar los datos aquí', 'Detach from the table and keep the data here'), fn: set((q, w) => { q.link = ''; q.tbl = tableToMd(w.rows); w.src = { tb: null, rows: w.rows }; }) }] : []),
    ...(rows && !o.src.tb && o.rows ? [{ label: LX('Pasar los datos a una tabla', 'Move the data to a table'), fn: () => chToTable(id) }] : []),
    { label: prog ? LX('Elegir qué tareas cuenta…', 'Choose which tasks count…') : s.figs.length ? LX('Editar las cuentas…', 'Edit the calculations…') : LX('Columnas y datos…', 'Columns and data…'), fn: () => { chClose(); chartCfg(id); } },
    { sep: 1, label: tr('Guardar como imagen'), fn: () => chSaveImg(id) },
    { label: tr('Copiar imagen'), fn: () => chCopyImg(id) },
    { sep: 1, label: tr('Eliminar gráfico'), danger: 1, fn: () => chRemove(id) },
  ]);
}
/* las columnas que llevan números; con datos propios, también las que aún están vacías */
const chNums = o => chRows(o.n, o.i, o.spec, !o.src.tb)?.nums || [];
/* enseña u oculta una columna */
function chShow(id, c) {
  const o = chGet(id), s = o.spec, h = o.rows[0], min = s.type === 'line' ? 1 : 2, L = chSeries(s, h, chNums(o), min), M = L.includes(c) ? (L.length > min ? L.filter(x => x !== c) : L) : [...L, c].sort((a, b) => a - b);
  s.col = h[M[0]] || ''; s.col2 = h[M[1]] || ''; s.more = M.slice(2).map(x => h[x]);
  chPut(o);
  chRedraw(id);
}
/* otra serie para comparar: se le pone nombre y se baja escribiendo sus datos */
function chSerie(id) {
  chOpen(id);
  chStop();
  const o = chGet(id);
  if (!o?.rows || o.src.tb) return;
  const s = o.spec, h = o.rows[0], nm = `${LX('Serie', 'Series')} ${h.length}`;
  [s.col, s.col2, ...s.more] = [...chSeries(s, h, chNums(o), 6).map(c => h[c]), nm];
  o.rows.forEach((r, k) => r.push(k ? '' : nm));
  chPut(o);
  chRedraw(id);
  chEdit(`c:0:${h.length - 1}`);
}
function chSerieDel(id, c) {
  chStop();
  const o = chGet(id);
  if (!o?.rows || o.src.tb || o.rows[0].length < 4) return;
  const s = o.spec, L = chSeries(s, o.rows[0], chNums(o), 2).filter(x => x !== c).map(x => o.rows[0][x]);
  delete s.cols[o.rows[0][c]];
  o.rows.forEach(r => r.splice(c, 1));
  [s.col, s.col2 = '', ...s.more] = L;
  chPut(o);
  chRedraw(id);
}
/* un objetivo dibujado en el gráfico: se propone una cifra redonda y se escribe encima */
function chRefLine(id) {
  const o = chGet(id), s = o.spec, had = s.ref && s.ref !== 'avg', d = chartData(o.n, o.i, s);
  s.ref = had ? '' : String(+Math.max(1, ...d.items.map(x => x.v)).toPrecision(2)).replace('.', LANG === 'en' ? '.' : ',');
  chPut(o);
  if (had) return chRedraw(id);
  chRedraw(id);
  chOpen(id, 'g');
}
function chLink(id, tid) {
  chStop();
  const o = chGet(id), t = o?.n.blocks.find(b => b.id === tid);
  if (!t) return;
  const R = parseTable(t.text), b = bestChart(R);
  Object.assign(o.spec, { link: tid, tbl: tableToMd(R), col: b.col, col2: b.col2, more: b.more, agg: b.agg, sort: b.sort || o.spec.sort, lab: b.lab }, CHA?.fresh ? { type: b.type } : {});
  o.rows = null;
  chPut(o);
  if (CHA) CHA.fresh = 0;
  chRedraw(id);
}
function chToTable(id) {
  chClose();
  const o = chGet(id);
  if (!o?.rows) return;
  const t = { id: uid(), indent: o.b.indent || 0, text: tableToMd(o.rows) };
  o.n.blocks.splice(o.i, 0, t);
  o.spec.link = t.id;
  o.src = { tb: t, link: true };
  chPut(o);
  renderNote();
}
function chGoal(id, r) {
  chStop();
  const o = chGet(id);
  if (!o?.rows || o.src.tb) return;
  o.rows.forEach((x, k) => x.push(k ? '' : LX('Objetivo', 'Target')));
  o.spec.col2 = '';
  chPut(o);
  chRedraw(id);
  chEdit(`c:${r}:${o.rows[0].length - 1}`);
}
function chRemove(id) {
  if (CHA?.id === id) { CHA.inp?.remove(); CHA = null; }
  const n = S.notes[cur], i = n.blocks.findIndex(b => b.id === id);
  if (i < 0) return;
  n.blocks.splice(i, 1);
  if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 });
  touch();
  renderNote();
  toast(tr('Gráfico eliminado'), { label: tr('Deshacer'), fn: () => undoRedo(false) });
}
/* «/gráfico» y «/progreso»: el gráfico aparece ya listo para escribir en él */
function chNew(b, type = 'bar', R) {
  // en una línea con texto, el gráfico va debajo: lo escrito no se pierde
  if (b.text.trim()) { const n = S.notes[cur], x = { id: uid(), text: '', indent: b.indent || 0 }; n.blocks.splice(n.blocks.indexOf(b) + 1, 0, x); b = x; }
  const o = chNewSpec(type === 'progress' ? { type, src: 'own', tasks: [{ t: '', done: false }] } : { ...(R ? bestChart(R) : {}), type, tbl: tableToMd(R || [chHead(), ['', ''], ['', ''], ['', '']]) });
  b.text = '```chart\n' + chartBody(o) + '\n```';
  touch();
  renderNote();
  if (R) return b.id;
  if (onPhone()) return setTimeout(() => { chartCfg(b.id); const f = csEl.querySelector('input[data-cs-k]'); if (f) csGo(f.dataset.csK, true); }, 0);
  setTimeout(() => { if (!chGet(b.id)) return; CHA = { id: b.id, note: cur, fresh: 1 }; chRedraw(b.id); chEdit(type === 'progress' ? 'k:0' : 'c:1:0'); }, 0);
}

/* ---------- de tabla a gráfico ---------- */
const TIMEY=v=>{const t=nrm(v||'').trim();return /^\d{1,2}[ .\/-]?(de |of )?(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic|jan|apr|aug|dec)[a-z]*\.?( (de )?\d{2,4})?$/.test(t)||/^(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic|jan|apr|aug|dec|lun|mie|jue|vie|sab|dom|mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?( ?['’]?\d{2,4})?$/.test(t)||/^(19|20)\d\d([-\/]\d{1,2})?$/.test(t)||/^(q|t)[1-4]\b/.test(t)||/^(semana|week|dia|day|mes|month)\s*\d+/.test(t)||isDateStr(v)};
/* qué gráfico le va mejor a una tabla */
function bestChart(R) {
  const o = chNewSpec(), h = R[0], B = R.slice(1).filter(r => !TOTR(r) && r.some(x => x.trim())), N = B.length, at = (r, c) => (r[c] || '').trim(), cols = h.map((x, c) => c);
  const nums = cols.filter(c => c > 0 && B.filter(r => chNum(r[c]) != null && !isDateStr(r[c])).length >= Math.max(1, N * 0.6) && !/^(total|id|n[ºo°.]?)$/i.test(h[c].trim()));
  const kinds = c => new Set(B.map(r => nrm(at(r, c))).filter(Boolean)).size, ticks = c => B.every(r => CT_CHECK.test(at(r, c)) || CT_EMPTYCHK.test(at(r, c))), date = c => N > 0 && B.every(r => isDateStr(at(r, c)));
  // entre varias columnas de texto, la que clasifica: el estado, la categoría… o la que menos valores tiene
  const rank = c => (/^(estado|status|state)\b/.test(nrm(h[c])) || B.every(r => !at(r, c) || chSem(at(r, c))) ? 0 : /categor|tipo|type|kind|grupo|group|area|etiqueta|tag/.test(nrm(h[c])) ? 1 : 2), sorts = (x, y) => rank(x) - rank(y) || kinds(x) - kinds(y);
  // sin números: cuántas filas hay de cada cosa
  if (!nums.length) { const c = cols.filter(c => c > 0 && kinds(c) > 1 && !ticks(c)).sort(sorts)[0]; return Object.assign(o, { type: 'donut', col: h[c ?? 1] || '' }); }
  const unit = c => chUnit(B.map(r => r[c] || '')), un = c => JSON.stringify(unit(c)), V = c => B.map(r => chNum(r[c]) || 0), mx = c => Math.max(...V(c).map(Math.abs)), main = nums.find(c => /[€$£]/.test(un(c))) ?? nums[0];
  // un registro (gastos, horas, entrenos): una fila cada vez y una columna que se repite. Se junta por ella
  const again = c => { const k = kinds(c); return k > 1 && k <= 12 && k <= N * 0.75; }, by = N < 4 ? undefined : again(0) && !date(0) ? 0 : date(0) || kinds(0) > 12 ? cols.filter(c => c && !nums.includes(c) && !ticks(c) && !date(c) && again(c)).sort(sorts)[0] : undefined;
  if (by != null) { const avg = chMean(unit(main), h[main]); return Object.assign(o, { type: !avg && kinds(by) <= 6 && V(main).every(x => x >= 0) ? 'donut' : 'bar', col: h[main], lab: by ? h[by] : '', agg: avg ? 'avg' : 'sum', sort: 'desc' }); }
  const time = N > 1 && B.filter(r => TIMEY(r[0])).length >= N * 0.8;
  o.col = h[nums[0]];
  // columnas que miden lo mismo: se comparan
  const like = nums.filter(c => un(c) === un(nums[0]) && mx(c) * 8 > mx(nums[0]) && mx(nums[0]) * 8 > mx(c) && !(c !== nums[0] && /difer|diff|queda|resta|left|remain|total/.test(nrm(h[c]))));
  if (like.length > 1 && (time || N <= 12)) { const L = chPlan(h[like[0]]) ? like.slice(0, 2) : like.slice(0, 4); return Object.assign(o, { type: time && N > 8 ? 'line' : 'compare', col2: h[L[1]], more: L.slice(2).map(c => h[c]) }); }
  if (time) o.type = N > 7 ? 'line' : 'col';
  else if (N > 1 && N <= 6 && V(nums[0]).every(x => x >= 0) && un(nums[0]).includes('%') && Math.abs(V(nums[0]).reduce((a, x) => a + x, 0) - 100) < 2) o.type = 'donut';
  return o;
}
function chartFrom(b, at) {
  const n = S.notes[cur], i = n.blocks.indexOf(b);
  if (i < 0 || !isTbl(b)) return;
  const R = parseTable(b.text), nb = { id: uid(), indent: b.indent || 0, text: '```chart\n' + chartBody({ ...bestChart(R), link: b.id, tbl: tableToMd(R) }) + '\n```' };
  // pedido desde una línea vacía, se queda en ella; si no, debajo de su tabla
  const j = at ? n.blocks.indexOf(at) : -1;
  if (j > 0) n.blocks.splice(at.text.trim() ? j + 1 : j, at.text.trim() ? 0 : 1, nb); else n.blocks.splice(i + 1, 0, nb);
  touch();
  renderNote();
  chOpen(nb.id);
  blockEl(nb.id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function tableToChart(b) {
  const n = S.notes[cur];
  if (!n || !b.text.startsWith('|')) return;
  if (editing) commitEdit();
  const rows = parseTable(b.text).filter((r, k) => k === 0 || r.some(c => c.trim()));
  if (rows.length < 2) rows.push(rows[0].map(() => ''));
  b.text = '```chart\n' + chartBody({ ...bestChart(rows), tbl: tableToMd(rows) }) + '\n```';
  touch();
  renderNote();
  chOpen(b.id);
}

/* ---------- guardar como imagen ---------- */
/* El gráfico a tamaño triple, para pegarlo en una presentación o un correo. Se dibuja con las mismas hojas
   de estilo que la pantalla y con la letra dentro, así que sale exactamente igual que se ve. */
async function chartImage(el) {
  el.classList.remove('hl');
  chCenter(el);
  const m = 28, k = 3, W = Math.ceil(el.offsetWidth) + 2 * m, H = Math.ceil(el.offsetHeight) + 2 * m, cp = el.cloneNode(true);
  cp.querySelectorAll('.ch-tb,.ch-add,.ch-del,.ch-new,.ch-hint').forEach(x => x.remove());
  const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (_) { return []; } }).map(r => r.cssText).join('\n') + '*{animation:none!important;transition:none!important}';
  const box = document.createElement('div');
  box.className = 't-code hasch';
  box.style.cssText = `box-sizing:border-box;width:${W}px;height:${H}px;margin:0;padding:${m}px!important;background:var(--bg)!important;color:var(--ink);overflow:hidden`;
  cp.style.margin = '0';
  box.append(cp);
  box.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="color-scheme:${effDark() ? 'dark' : 'light'}"><style><![CDATA[${css}]]></style><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(box)}</foreignObject></svg>`, im = new Image();
  await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('svg')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  if (im.decode) await im.decode().catch(() => {});
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = W * k;
  cv.height = H * k;
  x.drawImage(im, 0, 0, cv.width, cv.height);
  return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no(new Error('png'))), 'image/png'));
}
async function chSaveImg(id) {
  chClose();
  await new Promise(r => setTimeout(r, 340));
  const el = blockEl(id)?.querySelector('.chart');
  try { await saveFile(safeName(el.querySelector('.ch-t')?.textContent || tr('Gráfico')) + '.png', await chartImage(el)); } catch (x) { console.warn('chart', x); toast(tr('No se ha podido crear la imagen del gráfico')); }
}
async function chCopyImg(id) {
  chClose();
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => setTimeout(r, 340)).then(() => chartImage(blockEl(id).querySelector('.chart'))) })]); toast(tr('Imagen copiada')); } catch (x) { console.warn('chart', x); toast(tr('No se ha podido copiar. Prueba a guardarla como imagen.')); }
}
