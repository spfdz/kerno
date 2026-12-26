/* ---------- tablero ----------
   Otra forma de ver una tabla: cada fila es una tarjeta y cada estado, una columna. No guarda nada aparte (b.bd = {c: la columna que
   agrupa}), así que los gráficos, «Hoy», los filtros y lo que se exporta siguen siendo los de la tabla.
   Una tarjeta se mueve arrastrándola (en el móvil, manteniéndola pulsada), con Alt y las flechas o desde su ficha. */
const BDG = /^(status|select|check)$/;
const BDX = new Map(), BDM = new Set(); // por dónde iba cada tablero y qué columnas se han desplegado enteras
const BDT = () => (onPhone() ? 12 : 25);
const bdCols = ct => ct.map((t, c) => c).filter(c => BDG.test(ct[c]));
// la columna que agrupa; -1 si la tabla ya no se puede ver así
const bdBy = (b, ct) => (!b?.bd ? -1 : BDG.test(ct[b.bd.c]) ? b.bd.c : ct.findIndex(t => BDG.test(t)));
const bdOn = b => isTbl(b) && !!b.bd && bdBy(b, tblData(b).ct) >= 0;
const bdName = (ct, c) => { const t = ct.findIndex((k, i) => i !== c && k === 'text'); return t >= 0 ? t : ct.findIndex((k, i) => i !== c); };
const bdOps = (b, rows, ct, c) => (ct[c] === 'check' ? ['', '✓'] : statusOptions(rows, c, b));
const bdLab = (ct, c, v) => (ct[c] === 'check' ? (v ? LX('Hecho', 'Done') : LX('Pendiente', 'To do')) : v ? stripInline(v) : ct[c] === 'status' ? LX('Sin estado', 'No status') : LX('Sin elegir', 'Not set'));
const bdDot = (ct, c, v) => (ct[c] === 'select' || (!v && ct[c] !== 'check') ? '' : `<i class="bd-d" style="background:${chSem(ct[c] === 'check' ? bdLab(ct, c, v) : v) || '#8a94a6'}"></i>`);
const bdVal = (ct, c, v) => (ct[c] === 'check' ? (checkOn(v) ? '✓' : '') : (v || '').trim());
/* las columnas con sus filas, tal como se ven */
function bdData(b) {
  const { rows, ct } = tblData(b), c = bdBy(b, ct), G = new Map();
  for (const v of bdOps(b, rows, ct, c)) G.set(ckey(v), { v, k: ckey(v), L: [] });
  rows.forEach((r, i) => {
    if (!i || TOTR(r) || !rowPass(b, rows, ct, i)) return;
    const v = bdVal(ct, c, r[c]), k = ckey(v);
    if (!G.has(k)) G.set(k, { v, k, L: [] });
    G.get(k).L.push(i);
  });
  const C = [...G.values()], e = C.findIndex(x => !x.k);
  if (e > 0 && ct[c] !== 'check') C.unshift(...C.splice(e, 1)); // lo que aún no tiene sitio, delante
  return { rows, ct, c, C };
}

/* ---------- cómo se ve ---------- */
function bdField(b, rows, ct, r, c) {
  const x = (rows[r][c] || '').trim(), t = ct[c], h = stripInline(rows[0][c] || '').trim(), lab = s => `<span class="bd-f">${h ? `<em>${esc(h)}</em>` : ''}${s}</span>`;
  if (t === 'check') return checkOn(x) ? `<span class="bd-f">${sv('<path d="M5 12.5l4.2 4L19 7"/>', 13)}${esc(h)}</span>` : '';
  if (!x) return '';
  if (t === 'date') return parseDateStr(x) ? `<span class="bd-f">${sv(PI.cal, 13)}${cellView(x, t, r, c, b)}</span>` : lab(esc(stripInline(x)));
  if (t === 'select') return `<span class="bd-f tag2">${esc(stripInline(x))}</span>`;
  if (t === 'status') return `<span class="bd-f"><i class="bd-d" style="background:${chSem(x) || '#8a94a6'}"></i>${esc(x)}</span>`;
  if (t === 'stars') return chNum(x) ? `<span class="bd-f">${starsHTML(x)}</span>` : '';
  if (t === 'money') return `<span class="bd-f">${cellView(x, t, r, c, b)}</span>`;
  if (t === 'progress' || (t === 'calc' && /%\s*$/.test(x))) return `<span class="bd-f w">${barHTML(x, (cxOf(b, c).cf || {}).lim)}</span>`;
  if (t === 'text') return `<span class="bd-f tx">${esc(stripInline(x))}</span>`;
  return lab(`<b>${esc(x)}</b>`);
}
function bdCard(b, D, r) {
  const { rows, ct, c } = D, n = bdName(ct, c), raw = n < 0 ? '' : (rows[r][n] || '').trim(), t = stripInline(raw).trim(), F = ct.map((_, k) => (k === c || k === n ? '' : bdField(b, rows, ct, r, k))).filter(Boolean);
  // los textos largos van en su línea, debajo del nombre
  F.sort((x, y) => x.includes('bd-f tx') - y.includes('bd-f tx') ? (x.includes('bd-f tx') ? -1 : 1) : 0);
  return `<div class="bd-k${rowOver(rows, ct, r) ? ' ok' : ''}" data-r="${r}" role="button" tabindex="0"><p class="bd-t${t ? '' : ' no'}">${t ? esc(t) : LX('Sin nombre', 'No name')}${/^\[\[.+\]\]$/.test(raw) ? sv(PI.notes, 13) : ''}</p>${F.length ? `<div class="bd-m">${F.join('')}</div>` : ''}</div>`;
}
const bdList = (b, D, g) => { const k = b.id + ':' + g.k, m = BDM.has(k) ? g.L.length : BDT(), L = g.L.length > m + 2 ? g.L.slice(0, m) : g.L; return L.map(r => bdCard(b, D, r)).join('') + (L.length < g.L.length ? `<button class="bd-more" data-bdm>${LX(`Ver ${g.L.length - L.length} más`, `Show ${g.L.length - L.length} more`)}</button>` : ''); };
const bdFree = (ct, c) => /^(status|select)$/.test(ct[c]);
function boardHTML(b) {
  const D = bdData(b), { rows, ct, c, C } = D, fl = flOn(b), many = bdCols(ct).length > 1, add = b.add ? esc(b.add) : LX('Añadir tarjeta', 'Add a card');
  const col = g => { const l = esc(bdLab(ct, c, g.v)); return `<section class="bd-c" data-k="${esc(g.k)}" aria-label="${l}"><header><${bdFree(ct, c) && g.k ? 'button data-bdc aria-haspopup="menu"' : 'div'} class="bd-ch">${bdDot(ct, c, g.v)}<b>${l}</b><span>${g.L.length}</span></${bdFree(ct, c) && g.k ? 'button' : 'div'}></header><div class="bd-l">${bdList(b, D, g)}</div><button class="bd-a" data-bda>${sv('<path d="M12 5v14M5 12h14"/>', 14)}<span>${add}</span></button></section>`; };
  return `<div class="tblw bdw${fl ? ' fl' : ''}"><div class="bd-h"><div class="seg bd-sg" role="group" aria-label="${LX('Cómo se ve', 'View')}"><button data-bdv="0" aria-pressed="false">${LX('Tabla', 'Table')}</button><button data-bdv="1" aria-pressed="true">${LX('Tablero', 'Board')}</button></div><span></span>${many ? `<button class="bd-g" data-bdg aria-haspopup="menu" title="${LX('Qué separa las columnas', 'What makes the columns')}"><span>${esc(stripInline(rows[0][c] || '').trim() || LX('Columnas', 'Columns'))}</span>${sv('<path d="m7 10 5 5 5-5"/>', 14)}</button>` : ''}${rows.length > 2 ? `<button class="tblb" aria-label="${tr('Ordenar y filtrar')}" title="${tr('Ordenar y filtrar')}">${sv(FUN, 16)}</button>` : ''}</div>${fl ? flBar(b, rows, ct) : ''}<div class="c bd"><div class="bd-x"><div class="bd-r" style="--n:${C.length}">${C.map(col).join('')}${bdFree(ct, c) ? `<button class="bd-n" data-bdn aria-label="${LX('Añadir una columna', 'Add a column')}" title="${LX('Añadir una columna', 'Add a column')}">${sv('<path d="M12 5v14M5 12h14"/>', 17)}</button>` : ''}</div></div></div></div>`;
}
/* Se pone al día sin rehacerlo: no pierde el sitio, ni el foco, ni la tarjeta que se está escribiendo */
function bdPaint(b) {
  const el = blockEl(b.id), w = el?.querySelector('.bdw');
  if (!w || BD?.on) return;
  const t = document.createElement('template');
  t.innerHTML = boardHTML(b);
  const N = t.content.firstChild, ks = x => [...x.querySelectorAll('.bd-c')].map(y => y.dataset.k).join('\n'), a = document.activeElement?.closest?.('.bd-k'), at = a && w.contains(a) ? a.dataset.r : null;
  if (ks(w) !== ks(N)) { w.replaceWith(N); bdAfter(); } else {
    w.className = N.className;
    const h = w.querySelector('.bd-h'), h2 = N.querySelector('.bd-h'), f = w.querySelector('.tbf'), f2 = N.querySelector('.tbf');
    if (h.innerHTML !== h2.innerHTML) h.replaceWith(h2);
    if (f && !f2) f.remove(); else if (f2 && f?.innerHTML !== f2.innerHTML) f ? f.replaceWith(f2) : w.querySelector('.bd').before(f2);
    const B = N.querySelectorAll('.bd-c');
    w.querySelectorAll('.bd-c').forEach((x, i) => { for (const q of ['header', '.bd-l']) { const o = x.querySelector(q), z = B[i].querySelector(q); if (o.innerHTML !== z.innerHTML) o.innerHTML = z.innerHTML; } });
  }
  if (at != null) blockEl(b.id).querySelector(`.bd-k[data-r="${at}"]`)?.focus({ preventScroll: true });
}
function bdAfter() { document.querySelectorAll('#blocks .bd-x').forEach(x => { const s = BDX.get(x.closest('.blk').dataset.id); if (s && Math.abs(x.scrollLeft - s) > 1) x.scrollLeft = s; }); }
$('#blocks').addEventListener('scroll', e => { const t = e.target; if (t.classList?.contains('bd-x') && t.isConnected && !(BD?.on)) BDX.set(t.closest('.blk').dataset.id, t.scrollLeft); }, true);

/* ---------- cambiar los datos ---------- */
/* fn recibe las filas y los tipos; devuelve false si no hay nada que hacer */
function bdDo(b, fn, kind) {
  const { rows, ct } = tblData(b), R = rows.map(r => r.slice());
  if (fn(R, ct) === false) return false;
  b.text = tableToMd(R);
  if (!Array.isArray(b.ct) || !b.ct.length) b.ct = ct.slice();
  if (kind !== 'type') histOf(cur).k = null;
  touch(kind);
  bdPaint(b);
  refreshTables();
  refreshCharts();
  return true;
}
/* pasa la fila r a la columna v, delante de la fila «to» (o al final de esa columna) */
function bdMove(b, r, v, to) {
  return bdDo(b, (R, ct) => {
    const c = bdBy(b, ct), row = R[r], ref = to ? R[to] : null, was = R.slice();
    if (!row || ref === row) return false;
    const old = row[c];
    if (ckey(bdVal(ct, c, old)) !== ckey(v)) row[c] = v;
    R.splice(r, 1);
    let i = ref ? R.indexOf(ref) : -1;
    if (i < 0) { for (let k = R.length - 1; k > 0 && i < 0; k--) if (!TOTR(R[k]) && ckey(bdVal(ct, c, R[k][c])) === ckey(v)) i = k + 1; }
    if (i < 0) { i = R.length; while (i > 1 && TOTR(R[i - 1])) i--; }
    R.splice(i, 0, row);
    if (row[c] === old && R.every((x, k) => x === was[k])) return false;
  });
}
function bdAdd(b, v, name) {
  let at = 0;
  bdDo(b, (R, ct) => {
    const c = bdBy(b, ct), n = bdName(ct, c), x = newRow(b, R, ct);
    x[c] = v;
    if (n >= 0) x[n] = name;
    at = R.length;
    while (at > 1 && TOTR(R[at - 1])) at--;
    // la fila vacía con la que nace una tabla no es una tarjeta
    const e = R.findIndex((y, k) => k && rowEmpty(b, y));
    if (e > 0) R[e] = x; else R.splice(at, 0, x);
  });
}
function bdDel(b, r) {
  if (!bdDo(b, R => { R.splice(r, 1); })) return;
  toast(LX('Tarjeta eliminada', 'Card deleted'), { label: tr('Deshacer'), fn: () => undoRedo(false) });
}
const bdDup = (b, r) => bdDo(b, R => { R.splice(r + 1, 0, R[r].map((x, c) => (c === bdName(tblData(b).ct, bdBy(b, tblData(b).ct)) ? x.replace(/^\[\[(.+)\]\]$/, '$1') : x))); });

/* ---------- de tabla a tablero y al revés ---------- */
function bdView(b, on) {
  if (editing) commitEdit();
  if (!on) delete b.bd; else {
    const { rows, ct } = tblData(b);
    let c = ct.indexOf('status');
    if (c < 0) c = ct.indexOf('select');
    if (c < 0) c = ct.indexOf('check');
    if (c < 0) { // sin nada que separe las filas, se le añade un estado
      const O = ST_DEFAULT(), R = rows.map((r, i) => [...r, !i ? LX('Estado', 'Status') : TOTR(r) || rowEmpty(b, r) ? '' : O[0]]);
      c = ct.length;
      b.text = tableToMd(R);
      b.ct = [...ct, 'status'];
      setCx(b, c, { op: O });
    } else {
      if (!Array.isArray(b.ct) || !b.ct.length) b.ct = ct.slice();
      if (ct[c] === 'status' && !cxOf(b, c).op) setCx(b, c, { op: statusOptions(rows, c, b) }); // una columna que se queda vacía no desaparece
    }
    b.bd = { c };
  }
  histOf(cur).k = null;
  touch();
  const m = $('#main'), y = blockEl(b.id)?.getBoundingClientRect().top;
  renderNote();
  // se queda donde estaba; si su principio no se veía, se pone a la vista
  const e = blockEl(b.id), z = e?.getBoundingClientRect().top, h = e?.previousElementSibling, up = (onPhone() ? 76 : 64) + (h?.matches('.t-h1,.t-h2,.t-h3') ? z - h.getBoundingClientRect().top : 0);
  if (y != null && z != null) m.scrollTop += z - (y < up || y > innerHeight - 220 ? up : y);
  if (on) bdTip(b);
}
const bdTip = b => { if (onPhone()) setTimeout(() => tipOnce('board', blockEl(b.id)?.querySelector('.bd-k'), LX('Mantén pulsada una tarjeta para moverla de columna', 'Hold a card to move it to another column')), 700); };
function bdBlock(c) {
  const b0 = c.b, n = S.notes[cur], O = ST_DEFAULT(), o = { text: tableToMd([LX(['Tarea', 'Estado', 'Fecha'], ['Task', 'Status', 'Date'])]), ct: ['text', 'status', 'date'], cx: [null, { op: O }], bd: { c: 1 }, rn: 'tarea', ag: 1 };
  let b = b0;
  if (b0.text.trim()) { b = { id: uid(), indent: b0.indent || 0 }; n.blocks.splice(n.blocks.indexOf(b0) + 1, 0, b); }
  Object.assign(b, o);
  if (n.blocks.at(-1) === b) n.blocks.push({ id: uid(), text: '', indent: 0 });
  editing = null;
  touch();
  renderNote();
  const el = blockEl(b.id);
  bdNew(b, el.querySelector('.bd-c'));
}
function bdGroup(b, at) {
  const { rows, ct } = tblData(b), c = bdBy(b, ct);
  popMenu(at, bdCols(ct).map(k => ({ label: stripInline(rows[0][k] || '').trim() || tr('Columna') + ' ' + (k + 1), ck: k === c, fn: () => { if (k === c) return; b.bd = { c: k }; if (ct[k] === 'status' && !cxOf(b, k).op) setCx(b, k, { op: statusOptions(rows, k, b) }); BDX.delete(b.id); touch(); renderNote(); } })));
}

/* ---------- las columnas ---------- */
function bdAsk(title, val, taken, go) {
  const d = modal(`<h2>${title}</h2><form><label for="bdq">${tr('Nombre')}</label><input class="inp" id="bdq" maxlength="30" autocomplete="off" value="${esc(val)}" autofocus><div class="err"></div><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${val ? tr('Guardar') : LX('Añadir', 'Add')}</button></div></form>`), I = d.querySelector('input'), er = d.querySelector('.err');
  I.focus({ preventScroll: true });
  I.select();
  d.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const v = I.value.replace(/[|\n]/g, ' ').trim();
    if (!v) { er.textContent = tr('Escribe un nombre.'); return; }
    if (ckey(v) !== ckey(val) && taken.some(x => ckey(x) === ckey(v))) { er.textContent = LX('Ya hay una columna con ese nombre.', 'There is already a column with that name.'); return; }
    closeModal(true);
    if (v !== val) go(v);
  });
}
function bdNewCol(b) {
  const { rows, ct } = tblData(b), c = bdBy(b, ct), O = bdOps(b, rows, ct, c);
  bdAsk(LX('Nueva columna', 'New column'), '', O, v => {
    setCx(b, c, { op: [...O, v] });
    histOf(cur).k = null;
    touch();
    bdPaint(b);
    bdShow(b, ckey(v));
  });
}
const bdCol = (b, k) => [...(blockEl(b.id)?.querySelectorAll('.bd-c') || [])].find(x => x.dataset.k === k);
function bdShow(b, k, soft = true) {
  const s = bdCol(b, k), x = s?.closest('.bd-x');
  if (!x) return;
  const l = s.offsetLeft - parseFloat(getComputedStyle(x).paddingLeft || 0);
  if (s.offsetLeft < x.scrollLeft || s.offsetLeft + s.offsetWidth > x.scrollLeft + x.clientWidth) x.scrollTo({ left: l, behavior: soft && !RM() ? 'smooth' : 'auto' });
}
function bdColMenu(b, k, at) {
  const { rows, ct } = tblData(b), c = bdBy(b, ct), O = bdOps(b, rows, ct, c), i = O.findIndex(x => ckey(x) === k), v = O[i], own = !relatedKeys(S.notes[cur], b, rows[0][c]).some(x => ckey(x) === k);
  if (i < 0) return;
  const put = (L, m) => { setCx(b, c, { op: L }); histOf(cur).k = null; touch(); bdPaint(b); if (m) bdShow(b, k); }, sw = j => { const L = O.slice(); [L[i], L[j]] = [L[j], L[i]]; put(L, 1); };
  const same = (R, z) => R.forEach((r, x) => { if (x && ckey(r[c]) === k) r[c] = z; });
  popMenu(at, [
    ...(own ? [{ label: LX('Cambiar el nombre', 'Rename'), ic: PI.pen, fn: () => bdAsk(LX('Cambiar el nombre', 'Rename'), v, O, z => { setCx(b, c, { op: O.map((x, j) => (j === i ? z : x)), ...(ckey(cxOf(b, c).def || '') === k ? { def: z } : {}) }); (b.fl || []).forEach(f => { if (f.c === c && f.v) f.v = f.v.map(x => (ckey(x) === k ? z : x)); }); bdDo(b, R => same(R, z)); }) }] : []),
    { label: LX('Añadir una tarjeta', 'Add a card'), ic: PI.plus, fn: () => bdNew(b, bdCol(b, k)) },
    ...(i > 0 ? [{ label: tr('Mover a la izquierda'), ic: '<path d="M19 12H5M11 6l-6 6 6 6"/>', fn: () => sw(i - 1) }] : []),
    ...(i < O.length - 1 ? [{ label: tr('Mover a la derecha'), ic: '<path d="M5 12h14M13 6l6 6-6 6"/>', fn: () => sw(i + 1) }] : []),
    ...(own && O.length > 1 ? [{ label: LX('Quitar la columna', 'Remove the column'), ic: PI.bin, danger: 1, sep: 1, fn: () => {
      const q = rows.filter((r, x) => x && ckey(r[c]) === k).length;
      setCx(b, c, { op: O.filter((_, j) => j !== i), ...(ckey(cxOf(b, c).def || '') === k ? { def: null } : {}) });
      bdDo(b, R => same(R, ''));
      if (q) bdShow(b, ''); // sus tarjetas no se pierden: esperan delante, sin estado
      toast(LX('Columna quitada', 'Column removed'), { label: tr('Deshacer'), fn: () => undoRedo(false) });
    } }] : [])]);
}

/* ---------- una tarjeta nueva, escribiendo en su sitio ---------- */
/* Intro la añade y deja escribir la siguiente */
function bdNew(b, sec) {
  if (!sec) return;
  const k = sec.dataset.k, bt = sec.querySelector('.bd-a');
  sec.querySelector('.bd-in')?.remove();
  const w = document.createElement('div'), D = bdData(b), g = D.C.find(x => x.k === k);
  w.className = 'bd-k bd-in';
  w.innerHTML = `<textarea rows="1" maxlength="400" enterkeyhint="enter" placeholder="${esc(LX('Nombre de la tarjeta', 'Name of the card'))}" aria-label="${esc(LX('Tarjeta nueva en', 'New card in') + ' ' + bdLab(D.ct, D.c, g.v))}"></textarea>`;
  bt.hidden = true;
  bt.before(w);
  const t = w.firstChild;
  let off = false;
  const put = () => { const v = t.value.replace(/\s*\n+\s*/g, ' ').trim(); t.value = ''; fit(); if (!v) return false; BDM.add(b.id + ':' + k); bdAdd(b, g.v, v); return true; };
  const fit = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const back = () => (onPhone() ? document.activeElement?.blur() : bt.focus({ preventScroll: true }));
  const end = keep => { if (off) return; off = true; if (keep) put(); w.remove(); bt.hidden = false; };
  t.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!put()) { end(); back(); } else requestAnimationFrame(() => (onPhone() ? phSee() : w.scrollIntoView({ block: 'nearest' }))); }
    if (e.key === 'Escape') { e.preventDefault(); t.value = ''; end(); back(); }
  });
  t.addEventListener('input', () => { if (/\n/.test(t.value)) return put(); fit(); }); // hay teclados que no avisan de Intro
  t.addEventListener('blur', () => setTimeout(() => { if (document.hasFocus()) end(true); }, 0));
  bdShow(b, k);
  t.focus({ preventScroll: true });
  if (onPhone()) phSee(); else w.scrollIntoView({ block: 'nearest' });
}

/* ---------- la ficha de una tarjeta ---------- */
function bdSheet(b, r) {
  const note = cur, T = () => tblData(b), { rows, ct } = T(), c = bdBy(b, ct), n = bdName(ct, c), raw = n < 0 ? '' : (rows[r]?.[n] || '').trim(), ln = raw.match(/^\[\[(.+)\]\]$/);
  if (!rows[r]) return;
  const head = k => { const t = CT_LIST.find(x => x[0] === ct[k]) || CT_LIST[0]; return `<span class="bs-l">${sv(t[2], 15)}<span>${esc(stripInline(rows[0][k] || '').trim() || tr(t[1]))}</span></span>`; };
  const val = k => {
    const x = (T().rows[r][k] || '').trim(), t = ct[k], at = `data-k="${k}"`;
    if (t === 'check') { const on = checkOn(x); return `<button class="tck${on ? ' on' : ''}" ${at} role="checkbox" aria-checked="${on}" aria-label="${esc(stripInline(rows[0][k] || ''))}">${on ? sv('<path d="M5 12.5l4.2 4L19 7"/>', 13) : ''}</button>`; }
    if (t === 'status' || t === 'select') return `<button class="bs-v" ${at} data-tst="${r},${k}">${x ? (t === 'status' ? `<i class="bd-d" style="background:${chSem(x) || '#8a94a6'}"></i>` : '') + esc(stripInline(x)) : `<em>${LX('Elegir', 'Choose')}</em>`}</button>`;
    if (t === 'date') return `<button class="bs-v" ${at}>${x ? cellView(x, t, r, k, b) : `<em>${LX('Poner una fecha', 'Set a date')}</em>`}</button>`;
    if (t === 'stars') return `<span class="bs-v">${starsHTML(x, `${r},${k}`)}</span>`;
    if (t === 'calc') return `<span class="bs-v ro">${cellView(x, t, r, k, b) || '—'}</span>`;
    const num = /^(number|money|progress)$/.test(t);
    return num ? `<input class="bs-i" ${at} inputmode="decimal" value="${esc(x)}" placeholder="—" aria-label="${esc(stripInline(rows[0][k] || ''))}">` : `<textarea class="bs-i" ${at} rows="1" placeholder="${LX('Escribir', 'Write')}" aria-label="${esc(stripInline(rows[0][k] || ''))}">${esc(x)}</textarea>`;
  };
  const chips = () => { const D = T(), now = ckey(bdVal(ct, c, D.rows[r][c])); return bdOps(b, D.rows, ct, c).map(v => `<button data-mv="${esc(v)}" aria-pressed="${ckey(v) === now}">${bdDot(ct, c, v)}${esc(bdLab(ct, c, v))}</button>`).join(''); };
  const F = ct.map((_, k) => k).filter(k => k !== c && k !== n);
  const d = modal(`${n < 0 ? `<h2>${esc(bdLab(ct, c, rows[r][c]))}</h2>` : `<textarea class="bs-t" rows="1" maxlength="400" placeholder="${LX('Nombre de la tarjeta', 'Name of the card')}" aria-label="${LX('Nombre de la tarjeta', 'Name of the card')}">${esc(stripInline(raw))}</textarea>`}<div class="bs-mv" role="group" aria-label="${esc(stripInline(rows[0][c] || ''))}">${chips()}</div>${F.length ? `<div class="bs-p">${F.map(k => `<div class="bs-r" data-f="${k}">${head(k)}<div>${val(k)}</div></div>`).join('')}</div>` : ''}<div class="bs-a">${n === 0 ? `<button data-bs="open">${sv(PI.notes, 17)}<span>${ln ? LX('Abrir su nota', 'Open its note') : LX('Hacer nota', 'Make a note')}</span></button>` : ''}<button data-bs="dup" aria-label="${tr('Duplicar')}" title="${tr('Duplicar')}">${sv(PI.copy, 17)}</button><button data-bs="del" class="dng" aria-label="${tr('Eliminar')}" title="${tr('Eliminar')}">${sv(PI.bin, 17)}</button><button class="btn pri" data-close autofocus>${tr('Listo')}</button></div>`);
  d.classList.add('bdm');
  d.querySelector('[data-close]').focus({ preventScroll: true });
  d.setAttribute('aria-label', stripInline(raw) || LX('Tarjeta', 'Card'));
  const ok = () => cur === note && S.notes[cur].blocks.includes(b) && T().rows[r], fit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const put = (k, v, kind) => { if (ok()) bdDo(b, R => { if (R[r][k] === v) return false; R[r][k] = v; }, kind); };
  const again = k => { const x = d.querySelector(`[data-f="${k}"]>div`); if (x) x.innerHTML = val(k); F.filter(y => ct[y] === 'calc').forEach(y => { d.querySelector(`[data-f="${y}"]>div`).innerHTML = val(y); }); d.querySelector('.bs-mv').innerHTML = chips(); };
  d.querySelectorAll('textarea').forEach(t => { fit(t); setTimeout(() => t.isConnected && fit(t), 40); });
  const name = t => {
    const v = t.value.replace(/\s*\n+\s*/g, ' ').trim();
    if (!ln) return put(n, v, 'type');
    // la tarjeta y su nota se llaman igual
    if (!v || v === ln[1]) return;
    const y = allNotes().find(z => ckey(titleOf(z)) === ckey(ln[1]));
    if (y) { y.blocks[0].text = v; stamp(y); DET.delete(y.id); }
    ln[1] = v;
    put(n, `[[${v}]]`);
  };
  d.addEventListener('input', e => { const t = e.target; if (t.tagName === 'TEXTAREA') fit(t); if (t.matches('.bs-t')) { if (!ln) name(t); } else if (t.dataset.k) put(+t.dataset.k, t.value, 'type'); });
  d.addEventListener('change', e => {
    const t = e.target, k = +t.dataset.k;
    if (t.matches('.bs-t')) return name(t);
    const x = chNum(t.value);
    if (x == null || !/^(money|progress)$/.test(ct[k])) return;
    t.value = ct[k] === 'money' ? fmtMoney(x, unitOf(t.value) || undefined) : fmtPct(x);
    put(k, t.value, 'type');
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.bs-t,input')) { e.preventDefault(); e.target.blur(); if (!onPhone()) d.querySelector('[data-close]').focus(); } });
  d.addEventListener('click', e => {
    const q = s => e.target.closest(s), mv = q('[data-mv]'), sr = q('[data-sr]'), x = q('[data-k]'), a = q('[data-bs]')?.dataset.bs;
    if (mv) { put(c, mv.dataset.mv); d.querySelector('.bs-mv').innerHTML = chips(); again(c); if (ok()) { bdShow(b, ckey(mv.dataset.mv)); d.querySelector('.bs-mv [aria-pressed=true]')?.focus({ preventScroll: true }); } return; }
    if (sr) { const [, k, s] = sr.dataset.sr.split(',').map(Number); put(k, chNum(T().rows[r][k]) === s ? '' : String(s)); return again(k); }
    if (a === 'open') { const t = d.querySelector('.bs-t'); if (!t.value.trim()) return t.focus(); t.blur(); closeModal(true); return openRow(b, r); }
    if (a === 'dup') { closeModal(true); bdDup(b, r); return bdFlash(b, r + 1); }
    if (a === 'del') { closeModal(true); return bdDel(b, r); }
    if (!x || x.matches('input,textarea')) return;
    const k = +x.dataset.k;
    if (onPhone() && phText(document.activeElement)) document.activeElement.blur();
    if (ct[k] === 'check') { put(k, checkOn(T().rows[r][k]) ? '' : '✓'); again(k); d.querySelector(`[data-f="${k}"] .tck`).focus({ preventScroll: true }); }
    else if (ct[k] === 'date') { const v = parseDateStr(T().rows[r][k]); dayPick(x, v ? +startOf(v) : null, z => { put(k, z ? fmtDateStr(new Date(z)) : ''); again(k); }, { clear: LX('Quitar la fecha', 'Remove the date') }); }
    else statusMenu(x, T().rows, k, v => { put(k, v); again(k); }, b);
  });
}
function bdFlash(b, r) { const e = blockEl(b.id)?.querySelector(`.bd-k[data-r="${r}"]`); if (!e) return; e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 1500); }
function bdCardMenu(b, r, at) {
  const D = bdData(b), now = D.C.find(g => g.L.includes(r));
  popMenu(at, [{ label: LX('Abrir', 'Open'), fn: () => bdSheet(b, r) },
    ...D.C.filter(g => g !== now).map((g, i) => ({ sep: !i, label: LX('Pasar a ', 'Move to ') + bdLab(D.ct, D.c, g.v), fn: () => { bdMove(b, r, g.v); bdShow(b, g.k); } })),
    { label: tr('Duplicar'), sep: 1, fn: () => bdDup(b, r) }, { label: tr('Eliminar'), danger: 1, fn: () => bdDel(b, r) }]);
}

/* ---------- tocar ---------- */
function bdClick(e, b, el) {
  const q = s => e.target.closest(s), sec = q('.bd-c'), k = q('.bd-k');
  if (q('[data-bdv]')) { if (q('[data-bdv]').dataset.bdv === '0') bdView(b, false); return true; }
  if (q('.tblb')) { tableTools(q('.tblb'), b, bdBy(b, tblData(b).ct)); return true; }
  if (q('.tbf')) return false;
  if (q('[data-bdg]')) bdGroup(b, q('[data-bdg]'));
  else if (q('[data-bdc]')) bdColMenu(b, sec.dataset.k, q('[data-bdc]'));
  else if (q('[data-bdn]')) bdNewCol(b);
  else if (q('[data-bdm]')) { BDM.add(b.id + ':' + sec.dataset.k); bdPaint(b); }
  else if (q('[data-bda]')) bdNew(b, sec);
  else if (k && !k.matches('.bd-in')) { if (e.shiftKey) selectBlocks(b.id); else bdSheet(b, +k.dataset.r); }
  return true;
}
$('#blocks').addEventListener('contextmenu', e => {
  const k = e.target.closest('.bd-k:not(.bd-in)');
  if (!k) return;
  e.preventDefault();
  e.stopPropagation();
  if (matchMedia('(hover:hover)').matches) bdCardMenu(S.notes[cur].blocks.find(x => x.id === k.closest('.blk').dataset.id), +k.dataset.r, { x: e.clientX, y: e.clientY });
}, true);
/* llegar con el teclado, desde la línea de arriba o la de abajo */
function bdFocus(b) { const e = blockEl(b.id)?.querySelector('.bd-k,.bd-a'); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
$('#blocks').addEventListener('keydown', e => {
  const k = e.target.closest?.('.bd-k:not(.bd-in)') || e.target.closest?.('.bd-a');
  if (!k || !k.contains(e.target)) return;
  const blk = k.closest('.blk'), b = S.notes[cur].blocks.find(x => x.id === blk.dataset.id), sec = k.closest('.bd-c'), card = k.matches('.bd-k'), stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape') { stop(); return selectBlocks(b.id); }
  if (card && (e.key === 'Enter' || e.key === ' ')) { stop(); return bdSheet(b, +k.dataset.r); }
  if (card && (e.key === 'Delete' || e.key === 'Backspace')) { stop(); const n = k.nextElementSibling || k.previousElementSibling || sec.querySelector('.bd-a'), i = [...sec.querySelectorAll('.bd-k')].indexOf(k); bdDel(b, +k.dataset.r); const s = bdCol(b, sec.dataset.k), L = s?.querySelectorAll('.bd-k'); (L?.[Math.min(i, L.length - 1)] || (n.isConnected ? n : null))?.focus({ preventScroll: true }); return; }
  const m = e.key.match(/^Arrow(Up|Down|Left|Right)$/);
  if (!m || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const S0 = [...blk.querySelectorAll('.bd-c')], i = S0.indexOf(sec), L = [...sec.querySelectorAll('.bd-k:not(.bd-in)')], j = card ? L.indexOf(k) : L.length, side = m[1] === 'Left' ? -1 : m[1] === 'Right' ? 1 : 0, z = m[1] === 'Up' ? -1 : 1;
  stop();
  if (e.altKey) {
    if (!card) return;
    const r = +k.dataset.r, D = bdData(b), to = D.C[i + side], row = tblData(b).rows[r].join('\n');
    if (side && !to) return;
    const g = D.C[i], x = g.L.indexOf(r);
    if (side) bdMove(b, r, to.v, to.L[j]); else if (z < 0 ? x > 0 : x < g.L.length - 1) bdMove(b, r, g.v, z < 0 ? g.L[x - 1] : g.L[x + 2]); else return;
    const R = tblData(b).rows, c = bdBy(b, tblData(b).ct), at = R.findIndex((y, q) => q && y.filter((_, w) => w !== c).join('\n') === row.split('\n').filter((_, w) => w !== c).join('\n') && ckey(bdVal(tblData(b).ct, c, y[c])) === (side ? to.k : g.k)), el = blockEl(b.id).querySelector(`.bd-k[data-r="${at}"]`);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  const next = side ? (() => { const s = S0[i + side], l = s && [...s.querySelectorAll('.bd-k:not(.bd-in)')]; return s && (l[Math.min(j, l.length - 1)] || s.querySelector('.bd-a')); })() : z > 0 ? L[j + 1] || (card ? sec.querySelector('.bd-a') : null) : L[j - 1];
  if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else if (!side) {
    const n = S.notes[cur], y = n.blocks[n.blocks.indexOf(b) + z];
    if (y) SOLID(y.text) ? selectBlocks(y.id) : editBlock(y.id, z > 0 ? 'start' : 'end');
  }
});

/* ---------- arrastrar una tarjeta ----------
   La tarjeta sigue al dedo y las demás le hacen sitio. Cerca de un borde, el tablero (o la nota) avanza solo. */
let BD = null;
function bdGrab(el, x, y, touch) {
  const blk = el.closest('.blk'), r = el.getBoundingClientRect();
  BD = { el, blk, b: S.notes[cur].blocks.find(z => z.id === blk.dataset.id), x0: x, y0: y, x, y, ox: x - r.left, oy: y - r.top, w: r.width, h: r.height, touch, on: false };
}
function bdStart() {
  const d = BD, z = zOf(d.el), g = d.el.cloneNode(true), s = document.createElement('div');
  if (editing) commitEdit();
  d.on = true;
  g.className = 'bd-k bd-gh' + (d.el.matches('.ok') ? ' ok' : '');
  g.removeAttribute('tabindex');
  g.style.cssText = `width:${d.w / z}px;zoom:${z}`;
  document.body.append(g);
  s.className = 'bd-slot';
  s.style.height = d.h / z + 'px';
  d.el.before(s);
  d.el.classList.add('bd-away');
  Object.assign(d, { g, s, z, X: d.blk.querySelector('.bd-x'), from: d.el.closest('.bd-c') });
  d.sec = d.from;
  d.X.classList.add('go');
  document.body.classList.add('bd-drag');
  getSelection()?.removeAllRanges();
  $('#tipB')?.remove();
  if (d.touch) navigator.vibrate?.(12);
  bdAt();
  const loop = () => {
    if (BD !== d) return;
    const R = d.X.getBoundingClientRect(), m = $('#main'), E = d.touch ? 46 : 60, l = Math.max(R.left, 0), rt = Math.min(R.right, innerWidth), v = d.x < l + E ? (d.x - l - E) / 4 : d.x > rt - E ? (d.x - rt + E) / 4 : 0;
    const hi = onPhone() ? 100 : 70, lo = innerHeight - hi, u = d.y < hi ? (d.y - hi) / 5 : d.y > lo ? (d.y - lo) / 5 : 0;
    // con el dedo, de columna en columna: pasa a la de al lado y espera un poco antes de seguir
    if (v && PH.on && !PH.tab) { const t = performance.now(); if (!(d.wait > t)) { d.wait = t + (d.wait ? 620 : 160); if (d.edge) bdStep(d, v > 0 ? 1 : -1); d.edge = 1; } } else if (v) d.X.scrollLeft += Math.max(-13, Math.min(13, v)); else d.wait = d.edge = 0;
    if (u) m.scrollTop += Math.max(-14, Math.min(14, u));
    if (v || u) bdAt();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function bdStep(d, s) {
  const p = parseFloat(getComputedStyle(d.X).paddingLeft), L = [...d.X.querySelectorAll('.bd-c')].map(x => x.offsetLeft - p), x = d.X.scrollLeft, to = s > 0 ? L.find(y => y > x + 8) : L.findLast(y => y < x - 8);
  if (to != null) d.X.scrollTo({ left: to, behavior: RM() ? 'auto' : 'smooth' });
}
/* dónde caería si se soltara ahora */
function bdAt() {
  const d = BD;
  d.g.style.translate = `${(d.x - d.ox) / d.z}px ${(d.y - d.oy) / d.z}px`;
  const C = [...d.X.querySelectorAll('.bd-c')], far = s => { const r = s.getBoundingClientRect(); return d.x < r.left ? r.left - d.x : d.x > r.right ? d.x - r.right : 0; }, sec = C.reduce((a, s) => (far(s) < far(a) ? s : a), d.sec), l = sec.querySelector('.bd-l');
  const top = l.getBoundingClientRect().top, mid = (d.y - d.oy + d.h / 2 - top) / d.z;
  let ref = null, h = 0;
  // cuenta con el sitio que ocupan sin el hueco: si no, al moverse el hueco cambiaría la respuesta
  for (const x of l.children) { if (x === d.s || x === d.el) continue; const q = x.offsetHeight + 8; if (mid < h + q / 2 || x.matches('.bd-more')) { ref = x; break; } h += q; }
  if (d.sec === sec && d.s.parentNode === l && (d.s.nextElementSibling === d.el ? d.el.nextElementSibling : d.s.nextElementSibling) === ref) return;
  const mv = [...new Set([d.s.parentNode, l])].flatMap(q => [...q.querySelectorAll('.bd-k:not(.bd-away)')]).slice(0, 80), was = mv.map(x => x.getBoundingClientRect().top);
  ref ? l.insertBefore(d.s, ref) : l.append(d.s);
  if (!RM()) mv.forEach((x, i) => { const y = was[i] - x.getBoundingClientRect().top; if (Math.abs(y) > 1) x.animate([{ transform: `translateY(${y / d.z}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  if (d.sec !== sec) { d.sec.classList.remove('to'); if (d.touch) navigator.vibrate?.(5); }
  d.sec = sec;
  sec.classList.toggle('to', sec !== d.from);
}
function bdDrop(ok) {
  const d = BD;
  if (!d) return;
  if (!d.on) { BD = null; return; }
  d.done = true;
  let to = d.s.nextElementSibling;
  while (to && !to.matches('.bd-k:not(.bd-away):not(.bd-in)')) to = to.nextElementSibling;
  const g = bdData(d.b).C.find(x => x.k === d.sec.dataset.k), r = +d.el.dataset.r, at = to ? +to.dataset.r : 0, fin = () => {
    if (BD !== d) return;
    BD = null;
    d.g.remove();
    d.s.remove();
    d.el.classList.remove('bd-away');
    d.sec.classList.remove('to');
    document.body.classList.remove('bd-drag');
    BDX.set(d.b.id, d.X.scrollLeft);
    // si detrás hay más sin desplegar, cae delante de la primera que no se ve
    const nx = at || (d.s0 ?? 0);
    if (ok && g && S.notes[cur]?.blocks.includes(d.b) && !(d.sec === d.from && at === d.nx0)) bdMove(d.b, r, g.v, nx);
    const X = blockEl(d.b.id)?.querySelector('.bd-x');
    X?.classList.add('go');
    bdShow(d.b, d.sec.dataset.k);
    setTimeout(() => X?.classList.remove('go'), 420);
  };
  if (!at && g) { const V = [...d.sec.querySelectorAll('.bd-k:not(.bd-away):not(.bd-in)')].map(x => +x.dataset.r); d.s0 = g.L.find(x => x !== r && !V.includes(x)) || 0; }
  { const L = bdData(d.b).C.find(x => x.k === d.from.dataset.k)?.L || []; d.nx0 = L[L.indexOf(r) + 1] || 0; }
  if (!ok) { d.el.before(d.s); d.sec.classList.remove('to'); d.sec = d.from; }
  const t = d.s.getBoundingClientRect();
  if (RM()) return fin();
  d.g.classList.add('in');
  const a = d.g.animate([{ translate: `${t.left / d.z}px ${t.top / d.z}px` }], { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  a.finished.then(fin, fin);
  setTimeout(fin, 320);
}
{
  const root = $('#blocks'), card = e => (e.target.closest('.bd-in,.bd-more') ? null : e.target.closest('.bd-k'));
  // con el ratón, basta con tirar
  root.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.button || BD) return; const k = card(e); if (k) bdGrab(k, e.clientX, e.clientY, false); });
  addEventListener('pointermove', e => { const d = BD; if (!d || d.touch || d.done) return; d.x = e.clientX; d.y = e.clientY; if (!d.on) { if (Math.hypot(d.x - d.x0, d.y - d.y0) < 5) return; bdStart(); } else bdAt(); });
  addEventListener('pointerup', () => {
    if (!BD || BD.touch || BD.done) return;
    if (BD.on) { const eat = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60); } // soltar no es hacer clic
    bdDrop(true);
  });
  root.addEventListener('dragstart', e => { if (e.target.closest?.('.bd')) e.preventDefault(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && BD?.on && !BD.done) { e.preventDefault(); e.stopPropagation(); bdDrop(false); } }, true);
  // con el dedo, se mantiene pulsada; si antes se mueve, es que se está pasando la página
  let t = 0;
  root.addEventListener('touchstart', e => {
    clearTimeout(t);
    if (BD?.on && !BD.done) return bdDrop(false);
    const k = card(e), p = e.touches[0];
    if (!k || BD || e.touches.length > 1 || mode !== 'write') return;
    bdGrab(k, p.clientX, p.clientY, true);
    const d = BD, up = v => { clearTimeout(t); if (BD !== d) return off(); off(); if (d.on) { if (v.cancelable) v.preventDefault(); bdDrop(v.type === 'touchend'); } else BD = null; };
    const mv = v => {
      const q = v.touches[0];
      if (BD !== d) return;
      d.x = q.clientX;
      d.y = q.clientY;
      if (!d.on) { if (Math.hypot(d.x - d.x0, d.y - d.y0) > 8) { clearTimeout(t); BD = null; off(); } return; }
      if (v.cancelable) v.preventDefault();
      if (!d.done) bdAt();
    };
    // se escucha en la propia tarjeta: así llega aunque cambie de sitio
    const T = e.target, off = () => { T.removeEventListener('touchmove', mv); T.removeEventListener('touchend', up); T.removeEventListener('touchcancel', up); };
    T.addEventListener('touchmove', mv, { passive: false });
    T.addEventListener('touchend', up, { passive: false });
    T.addEventListener('touchcancel', up, { passive: false });
    t = setTimeout(() => { if (BD === d) bdStart(); }, 300);
  }, { passive: true });
}
