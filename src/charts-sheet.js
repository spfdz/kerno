/* ---------- cambiar un gráfico ----------
   Un solo sitio para todo: en el móvil, una hoja bajo el gráfico; en el ordenador, un panel al lado de la nota. El gráfico
   está siempre a la vista y se mueve mientras se cambia. Se habla de sus datos, nunca de fórmulas ni de «tabla 2».
   CSH = {id, look, fig}: el gráfico, si se ve su aspecto y la cifra que está desplegada. */
let CSH = null;
const csEl = document.createElement('section');
csEl.id = 'chs';
csEl.hidden = true;
csEl.setAttribute('role', 'dialog');
document.body.append(csEl);

function chartCfg(id, opt = {}) {
  const o = chGet(id);
  if (!o) return;
  if (editing) commitEdit();
  closePop(false);
  chClose();
  CSH = { id, note: cur, look: false, fig: opt.fig ?? null, type: o.spec.type };
  csEl.hidden = false;
  csEl.classList.remove('out');
  document.body.classList.add('chs-on');
  csDraw();
  csShow();
  phSync();
  if (opt.key) csGo(opt.key, opt.write);
}
function csClose() {
  if (!CSH) return;
  const { id, note } = CSH;
  CSH = null;
  if (csEl.contains(document.activeElement)) document.activeElement.blur();
  document.body.classList.remove('chs-on');
  phSync();
  blockEl(id)?.classList.remove('chs-of');
  csEl.classList.add('out');
  setTimeout(() => { if (!CSH) { csEl.hidden = true; csEl.classList.remove('out'); csEl.innerHTML = ''; } }, RM() ? 0 : 200);
  // los huecos sin escribir no se quedan; un gráfico sin nada, tampoco
  const r = chClean(S.notes[note], id);
  if (note !== cur) return;
  if (r) touch(r === 'gone' ? undefined : 'type');
  if (r === 'gone') renderNote(); else chRedraw(id);
}
/* el gráfico queda a la vista, por encima de la hoja o al lado del panel */
function csShow() {
  const el = CSH && blockEl(CSH.id), m = $('#main');
  if (!el) return;
  el.classList.add('chs-of');
  requestAnimationFrame(() => {
    if (!CSH || !el.isConnected) return;
    const c = el.getBoundingClientRect(), top = onPhone() ? 62 : 90, low = onPhone() && (!onTab() || innerWidth < 1000) ? innerHeight - PH.kb - csEl.offsetHeight - 14 : innerHeight - 60;
    const d = c.bottom > low ? Math.min(c.bottom - low, c.top - top) : c.top < top ? c.top - top : 0;
    if (Math.abs(d) > 3) m.scrollBy({ top: d, behavior: RM() ? 'auto' : 'smooth' });
  });
}
/* cambia el gráfico, lo guarda y lo vuelve a dibujar. f(o) puede devolver «typing» para que deshacer junte las letras */
function csPut(f, again = true) {
  const o = CSH && chGet(CSH.id);
  if (!o) return;
  const kind = f(o);
  chPut(o, kind === 'typing' ? 'type' : undefined);
  chRedraw(CSH.id);
  if (again) csDraw();
}

/* ---------- lo que se pinta ---------- */
const csChip = (at, on, l, extra = '') => `<button class="cs-c${on ? ' on' : ''}" ${at} aria-pressed="${!!on}"${extra}>${l}</button>`;
/* una pregunta con su respuesta a la derecha: se cambia en un menú */
const csRow = (l, v, at, ic = '') => `<div class="cs-q"><span>${l}</span><button ${at} aria-haspopup="menu">${ic}<b>${v}</b>${sv('<path d="M7 10l5 5 5-5"/>', 15)}</button></div>`;
const csPick = (title, chips) => `<div class="cs-p"><h4>${title}</h4><div>${chips}</div></div>`;
const csName = (n, t) => { const s = tableName(n, t); return s.length > 34 ? s.slice(0, 32) + '…' : s; };
const csCol = h => stripInline(h || '').trim() || tr('Columna');
function csDraw() {
  const o = CSH && chGet(CSH.id);
  if (!o) return csClose();
  const s = o.spec, y = csEl.querySelector('.cs-b')?.scrollTop || 0, tx = csEl.querySelector('.cs-ty')?.scrollLeft, same = csEl._look === CSH.look;
  csEl.setAttribute('aria-label', tr('Editar gráfico'));
  const types = CH_TYPES.map(([k, l, ic]) => `<button role="radio" data-cs-ty="${k}" class="${s.type === k ? 'on' : ''}" aria-checked="${s.type === k}">${sv(ic, 21)}<span>${tr(l)}</span></button>`).join('');
  const body = CSH.look ? csLook(o) : s.type === 'progress' ? csTasks(o) : s.type === 'kpi' && s.figs.length ? csFigs(o) : csData(o);
  csEl.innerHTML = `<div class="cs-h"><b>${CSH.look ? LX('Colores y más', 'Colours and more') : tr('Editar gráfico')}</b><button class="cs-x" data-cs="done" aria-label="${tr('Cerrar')}">${IC.x}</button></div>${CSH.look ? '' : `<div class="cs-ty" role="radiogroup" aria-label="${tr('Tipo')}">${types}</div>`}<div class="cs-b">${body}</div><div class="cs-f"><button class="lnk2" data-cs="look">${CSH.look ? `${sv('<path d="M15 6l-6 6 6 6"/>', 15)}${LX('Datos', 'Data')}` : LX('Colores y más', 'Colours and more')}</button><span></span><button class="btn pri" data-cs="done">${tr('Listo')}</button></div>`;
  const b = csEl.querySelector('.cs-b'), T = csEl.querySelector('.cs-ty');
  if (same) b.scrollTop = y;
  if (T) { if (tx != null) T.scrollLeft = tx; else { const on = T.querySelector('.on'); if (on) T.scrollLeft = on.offsetLeft - (T.clientWidth - on.offsetWidth) / 2; } }
  csEl._look = CSH.look;
}
/* de dónde salen los datos, dicho en una línea */
function csFrom(o, extra) {
  const T = o.n.blocks.filter(isTbl), s = o.spec;
  if (!T.length) return '';
  const now = extra || (o.src.tb ? csName(o.n, o.src.tb) : LX('Escritos aquí', 'Written here'));
  return csRow(tr('Datos'), esc(now), 'data-cs="from"', o.src.tb && !extra ? sv(CMDI.table || '', 16) : '');
}
/* filas con su nombre y su dato: escribir en ellas es escribir en el gráfico */
function csData(o) {
  const s = o.spec, R = o.rows;
  if (!R) return csFrom(o) + `<p class="cs-n">${LX('Todavía no hay datos.', 'There is no data yet.')}</p><button class="cs-add" data-cs="add">${sv(PI.plus, 18)}${LX('Añadir', 'Add')}</button>`;
  const li = chLab(R, s), own = !o.src.tb, many = /^(line|compare)$/.test(s.type), kpi = s.type === 'kpi', nums = chNums(o), typ = own ? [] : tblData(o.src.tb).ct;
  const d = many || kpi ? null : chartData(o.n, o.i, s, false), d1 = many || kpi ? null : chartData(o.n, o.i, s, own), none = /^(ninguno|none|-)$/i.test(s.col2);
  const on = many ? chSeries(s, R[0], nums, s.type === 'line' ? 1 : 2) : kpi ? (() => { const C = chSeries({ ...s, more: [] }, R[0], nums, 1), b = none ? null : C[1] ?? (s.col2 ? null : nums.find(c => c !== C[0])); return b == null ? [C[0]] : [C[0], b]; })() : d1 && d1.c >= 0 ? [d1.c] : [];
  let h = csFrom(o);
  // qué columna se dibuja: solo se pregunta si hay más de una posible
  const text = R[0].map((x, c) => c).filter(c => c !== li && !nums.includes(c) && R[0][c].trim() && typ[c] !== 'check'), check = typ.includes('check');
  if (many ? nums.length > (s.type === 'line' ? 1 : 2) || (!own && nums.length > 1) : kpi ? nums.length > 1 : nums.length > 1 || (!own && (text.length || check))) {
    const nm = c => esc(csCol(R[0][c]));
    const now = many ? on.map(nm).join(', ') : kpi ? nm(on[0]) : d1?.kind === 'count' ? LX('Casillas marcadas', 'Ticked boxes') : d1?.kind === 'group' ? `${LX('Cuántos por', 'How many per')} ${nm(d1.c).toLowerCase()}` : nm(on[0] ?? nums[0]);
    CSH.cols = [...nums.map(c => ({ label: csCol(R[0][c]), ck: many ? on.includes(c) : on[0] === c && (kpi || d1?.kind === 'num'), fn: () => csCols(c) })), ...(many || kpi || own ? [] : [...text.map((c, j) => ({ sep: !j, label: `${LX('Cuántos por', 'How many per')} ${csCol(R[0][c]).toLowerCase()}`, ck: d1?.kind === 'group' && d1.c === c, fn: () => csCols(c) })), ...(check ? [{ label: LX('Casillas marcadas', 'Ticked boxes'), ck: d1?.kind === 'count', fn: () => csPut(({ spec: q }) => { q.col = tr('Marcas'); }) }] : [])])];
    h += csRow(many ? LX('Columnas', 'Columns') : LX('Qué se ve', 'What it shows'), now, 'data-cs-m="cols"');
    if (kpi) {
      CSH.goals = [{ label: tr('Sin objetivo'), ck: on.length < 2, fn: () => csPut(({ spec: q }) => { q.col = q.col || R[0][on[0]]; q.col2 = 'ninguno'; }) }, ...nums.filter(c => c !== on[0]).map(c => ({ label: csCol(R[0][c]), ck: on[1] === c, fn: () => csPut(({ spec: q }) => { q.col = q.col || R[0][on[0]]; q.col2 = R[0][c]; }) }))];
      h += csRow(tr('Objetivo'), on.length < 2 ? tr('Sin objetivo') : nm(on[1]), 'data-cs-m="goals"');
    }
  }
  const by = own ? [] : R[0].map((x, c) => c).filter(c => R[0][c].trim() && !nums.includes(c) && typ[c] !== 'check');
  if (by.length > 1 && (many || kpi || d1?.kind === 'num')) {
    CSH.by = by.map(c => ({ label: csCol(R[0][c]), ck: c === li, fn: () => csPut(({ spec: q, rows }) => { q.lab = c ? rows[0][c] : ''; if (nrm(q.col) === nrm(rows[0][c])) q.col = ''; }) }));
    h += csRow(LX('Un dato por', 'One entry per'), esc(csCol(R[0][li]).toLowerCase()), 'data-cs-m="by"');
  }
  // varias filas de la tabla en un mismo dato, o recuentos: se ven, y se cambian en la tabla
  if (!own && d && (d.grp || d.kind !== 'num')) {
    const P = chPaint(s, d), one = s.type !== 'donut';
    return h + `<ul class="cs-l ro">${d.items.map((x, k) => `<li><button class="cs-d" data-cs-dot="${esc(x.label)}" aria-label="${LX('Color de', 'Colour of')} ${esc(x.label)}"><i style="background:${one ? P.one(k) : P.each(k)}"></i></button><span>${esc(x.label)}</span><b>${esc(chFmt(x.v, d.unit))}</b></li>`).join('')}</ul><button class="cs-add" data-cs="go">${sv('<path d="M12 19V5M6 11l6-6 6 6"/>', 18)}${LX('Cambiarlos en la tabla', 'Change them in the table')}</button>`;
  }
  const P = d ? chPaint(s, d) : null, dot = r => { const k = d ? d.items.findIndex(x => x.r === r) : -1; return k < 0 ? null : s.type === 'donut' ? P.each(k) : s.type === 'line' ? null : P.one(k); };
  const dots = !many && !kpi, vals = on.length ? on : [li ? 0 : 1], calc = c => typ[c] === 'calc';
  const ser = many ? chCmp(o.n, o.i, s, true)?.S || [] : [];
  const head = many || (kpi && vals.length > 1) ? `<li class="cs-th"><span></span>${vals.map(c => { const col = ser.find(x => x.c === c)?.col; return `<label>${col ? `<button class="cs-d" data-cs-dot="${esc(R[0][c])}" aria-label="${LX('Color de', 'Colour of')} ${esc(csCol(R[0][c]))}"><i style="background:${col}"></i></button>` : ''}${own ? `<input data-cs-k="c:0:${c}" value="${esc(R[0][c])}" aria-label="${tr('Columna')}" maxlength="40">` : `<span>${esc(csCol(R[0][c]))}</span>`}</label>`; }).join('')}<i></i></li>` : '';
  const rows = R.map((r, k) => k).slice(1).filter(k => !TOTR(R[k])), cap = CSH.all ? 999 : 60;
  h += `<ul class="cs-l${vals.length > 1 ? ' m' : ''}" style="--n:${vals.length}">${head}${rows.slice(0, cap).map(k => {
    const col = dots && dot(k), lab = R[k][li] || '';
    return `<li data-r="${k}">${dots ? `<button class="cs-d" ${lab.trim() && col ? `data-cs-dot="${esc(lab.trim())}"` : 'tabindex="-1"'} aria-label="${LX('Color de', 'Colour of')} ${esc(lab)}"><i style="background:${col || 'var(--line)'}"></i></button>` : ''}<input data-cs-k="c:${k}:${li}" value="${esc(stripInline(lab))}" placeholder="${LX('Nombre', 'Name')}" aria-label="${LX('Nombre', 'Name')}" autocomplete="off" enterkeyhint="enter">${vals.map(c => (calc(c) ? `<b title="${LX('Se calcula solo en la tabla', 'Calculated in the table')}">${esc(R[k][c] || '—')}</b>` : `<input class="v" data-cs-k="c:${k}:${c}" value="${esc(R[k][c] || '')}" placeholder="0" aria-label="${esc(csCol(R[0][c]))}" autocomplete="off" inputmode="${typ[c] === 'date' ? 'text' : 'decimal'}" enterkeyhint="enter">`)).join('')}<button class="cs-del" data-cs-del="${k}" aria-label="${LX('Quitar', 'Remove')} ${esc(lab)}">${IC.x}</button></li>`;
  }).join('')}</ul>${rows.length > cap ? `<button class="cs-add" data-cs="all">${LX(`Ver ${rows.length - cap} más`, `Show ${rows.length - cap} more`)}</button>` : ''}`;
  h += `<div class="cs-as"><button class="cs-add" data-cs="add">${sv(PI.plus, 18)}${LX('Añadir', 'Add')}</button>${many && own ? `<button class="cs-add" data-cs="ser">${sv(PI.plus, 18)}${LX('Otra columna', 'Another column')}</button>` : ''}</div>`;
  if (!own) h += `<p class="cs-n">${LX('Lo que cambies aquí cambia también en la tabla.', 'What you change here also changes in the table.')}</p>`;
  return h;
}
/* mientras se escribe, cada cuadradito toma el color de su barra sin tocar el resto de la lista */
function csDots(o) {
  if (o.spec.type === 'progress' || !o.rows) return;
  const T = document.createElement('template');
  T.innerHTML = csData(o);
  csEl.querySelectorAll('.cs-l li[data-r]').forEach(li => { const a = li.querySelector('.cs-d i'), b = T.content.querySelector(`li[data-r="${li.dataset.r}"] .cs-d i`); if (a && b) a.style.background = b.style.background; });
}
/* progreso: qué tareas cuenta y, si son suyas, la lista */
function csTasks(o) {
  const s = o.spec, T = o.n.blocks.filter(isTbl), secs = noteSections(o.n), src = s.src || 'own';
  const L = [['own', LX('Las de aquí', 'The ones here')], ['note', LX('Las de toda la nota', 'All in the note')], ...(secs.length ? [['sec', LX('Las de un apartado', 'The ones in a section')]] : []), ...(T.length ? [['tbl', LX('Las filas de una tabla', 'The rows of a table')]] : [])];
  CSH.src = L.map(([k, l]) => ({ label: l, ck: src === k, fn: () => csPut(({ spec: q }) => { q.src = k; if (k === 'sec' && !secs.some(x => nrm(x.t) === nrm(q.sec))) q.sec = secs[0].t; if (k === 'tbl' && !linkedTbl(o.n, q.sec)) q.sec = T[0].id; if (k === 'own' && !q.tasks.length) q.tasks = [{ t: '', done: false }]; }) }));
  let h = csRow(LX('Qué tareas cuenta', 'Which tasks count'), L.find(x => x[0] === src)?.[1] || '', 'data-cs-m="src"');
  if (src === 'sec' || src === 'tbl') {
    const V = src === 'sec' ? secs.map(x => [x.t, stripInline(x.t), nrm(x.t) === nrm(s.sec)]) : T.map(t => [t.id, csName(o.n, t), linkedTbl(o.n, s.sec) === t]);
    CSH.sec = V.map(([k, l, on]) => ({ label: l, ck: on, fn: () => csPut(({ spec: q }) => { q.sec = k; }) }));
    h += csRow(src === 'sec' ? LX('Apartado', 'Section') : tr('Tabla'), esc(V.find(x => x[2])?.[1] || '…'), 'data-cs-m="sec"');
  }
  if (src !== 'own') return h + `<p class="cs-n">${LX('El progreso avanza solo al marcarlas en la nota.', 'It moves on its own as you tick them in the note.')}</p>`;
  return h + `<ul class="cs-l t">${s.tasks.map((t, k) => `<li data-r="${k}"><button class="ch-tk${t.done ? ' on' : ''}" data-cs-tick="${k}" role="checkbox" aria-checked="${!!t.done}" aria-label="${tr('Hecha')}">${t.done ? sv('<path d="M5 12.5l4.2 4L19 7"/>', 13) : ''}</button><input data-cs-k="k:${k}" value="${esc(t.t)}" placeholder="${tr('Escribe una tarea')}" aria-label="${tr('Tarea')}" autocomplete="off" enterkeyhint="enter"><button class="cs-del" data-cs-del="${k}" aria-label="${tr('Quitar tarea')}">${IC.x}</button></li>`).join('')}</ul><div class="cs-as"><button class="cs-add" data-cs="add">${sv(PI.plus, 18)}${tr('Añadir tarea')}</button></div>`;
}

/* ---------- cifras que se calculan solas ---------- */
const csOps = () => [['suma', LX('Sumar', 'Add up')], ['filas', LX('Contar filas', 'Count rows')], ['marcas', LX('Contar casillas marcadas', 'Count ticked boxes')], ['media', LX('Media', 'Average')], ['max', LX('El más alto', 'Highest')], ['min', LX('El más bajo', 'Lowest')], ['-', LX('Restar dos cifras', 'Subtract two figures')], ['+', LX('Sumar dos cifras', 'Add two figures')], ['%', LX('Qué parte es', 'What share it is')], ['dias', LX('Días que faltan', 'Days left')]];
/* la cuenta, dicha con palabras: «Suma de Importe en Gastos y Gastos fijos» */
function csSay(n, e) {
  const p = figParse(e), and = L => (L.length < 2 ? L[0] || '' : `${L.slice(0, -1).join(', ')} ${LX(/^(i|hi[^e])/i.test(L.at(-1)) ? 'e' : 'y', 'and')} ${L.at(-1)}`);
  if (/^[-+%]$/.test(p.op)) return p.op === '-' ? `${p.a} ${LX('menos', 'minus')} ${p.b}` : p.op === '+' ? `${p.a} ${LX('más', 'plus')} ${p.b}` : `${LX('Qué parte de', 'Share of')} ${p.b} ${LX('es', 'that is')} ${p.a}`;
  if (p.op === 'dias') { const d = new Date(p.d + 'T00:00'); return `${LX('Días hasta el', 'Days until')} ${isNaN(d) ? '…' : d.toLocaleDateString(LOC(), { day: 'numeric', month: 'long' })}`; }
  if (p.op === 'txt') { const v = chNum(p.e); return v != null && !/«| de | from /.test(p.e) ? LX('Un número fijo', 'A fixed number') : csLong(n, p.e); }
  const T = and(tblRefs(n, p.t).map(t => csName(n, t))) || LX('una tabla que ya no está', 'a table that is gone'), w = p.wc ? `, ${LX('solo si', 'only if')} ${csCol(p.wc).toLowerCase()} ${p.wo === '≠' ? LX('no es', 'is not') : LX('es', 'is')} ${(p.wv || '…').split('|').join(LX(' o ', ' or '))}` : '';
  const in_ = LX('en', 'in');
  return { suma: `${LX('Suma de', 'Sum of')} ${p.v} ${in_} ${T}`, media: `${LX('Media de', 'Average of')} ${p.v} ${in_} ${T}`, max: `${LX('Lo más alto de', 'Highest')} ${p.v} ${in_} ${T}`, min: `${LX('Lo más bajo de', 'Lowest')} ${p.v} ${in_} ${T}`, filas: `${LX('Filas de', 'Rows in')} ${T}`, marcas: `${LX('Casillas marcadas en', 'Boxes ticked in')} ${T}` }[p.op] + w;
}
/* una cuenta de varios pasos: cada paso, con palabras */
function csLong(n, e) {
  const sign = { '+': LX('más', 'plus'), '-': LX('menos', 'minus'), '*': LX('por', 'times'), '/': LX('entre', 'divided by'), '%': LX('respecto a', 'out of') };
  return figTokens(e).map((x, i) => (i % 2 ? sign[x] : /^«[^»]+»$/.test(x) ? x.slice(1, -1) : chNum(x) != null && !/ de | from /.test(x) ? x : (s => (i ? s[0].toLowerCase() + s.slice(1) : s))(csSay1(n, x)))).join(' ');
}
const csSay1 = (n, x) => (figParse(x).op === 'txt' ? x : csSay(n, x));
function csFigs(o) {
  const n = o.n, T = n.blocks.filter(isTbl), F = figList(n, o.spec);
  return csFrom(o, LX('Se calculan solas', 'Calculated on their own')) + `<ul class="cs-fg">${o.spec.figs.map((f, i) => {
    const open = CSH.fig === i, x = F[i], p = figParse(f.e);
    let more = '';
    if (open) {
      const prev = o.spec.figs.slice(0, i).map(q => q.l), tb = p.t ? tblRefs(n, p.t) : [], D = tb[0] && tblData(tb[0]), cols = D ? D.rows[0].map((h, c) => ({ h: stripInline(h), c })).filter(q => /^(number|money|progress|calc|stars)$/.test(D.ct[q.c]) || ckey(q.h) === ckey(p.v)) : [];
      const ops = csOps().filter(([k]) => p.op === k || (/^[-+%]$/.test(k) ? prev.length > 1 : k === 'dias' ? true : k === 'marcas' ? T.some(t => tblData(t).ct.includes('check')) : T.length));
      const M = (k, l, list, now) => { CSH['f' + k] = list; return csRow(l, now, `data-cs-m="f${k}"`); }, set = (k, v) => () => csFigSet(i, k, v), and = L2 => esc(L2.join(', '));
      more = M('op', LX('Qué hace', 'What it does'), ops.map(([k, l]) => ({ label: l, ck: p.op === k, fn: set('op', k) })), ops.find(x => x[0] === p.op)?.[1] || LX('Cuenta a medida', 'Custom'));
      if (/^[-+%]$/.test(p.op)) more += M('a', LX('Primera cifra', 'First figure'), prev.map(l => ({ label: l, ck: ckey(l) === ckey(p.a), fn: set('a', l) })), esc(p.a)) + M('b', p.op === '%' ? LX('Del total de', 'Out of') : LX('Segunda cifra', 'Second figure'), prev.map(l => ({ label: l, ck: ckey(l) === ckey(p.b), fn: set('b', l) })), esc(p.b));
      else if (p.op === 'dias') more += `<label class="cs-q"><span>${LX('Hasta el día', 'Until')}</span><input type="date" class="cs-i" data-cs-fd value="${esc(p.d || '')}"></label>`;
      else if (p.op === 'txt') more += `<p class="cs-n">${LX('Es una cuenta hecha a medida. Elige otra arriba si prefieres una sencilla.', 'This is a custom calculation. Pick another one above if you prefer a simple one.')}</p>`;
      else {
        more += M('t', LX('De la tabla', 'From the table'), T.map(t => ({ label: csName(n, t), ck: tb.includes(t), fn: set('t', t.id) })), and(tb.map(t => csName(n, t))) || '…');
        if (!/^(filas|marcas)$/.test(p.op)) more += M('v', LX('Columna', 'Column'), cols.map(q => ({ label: q.h, ck: ckey(q.h) === ckey(p.v), fn: set('v', q.h) })), esc(p.v));
        if (D) more += csRow(LX('Qué filas', 'Which rows'), p.wc ? `${esc(csCol(p.wc))} ${p.wo === '≠' ? LX('no es', 'is not') : LX('es', 'is')} ${esc((p.wv || '…').split('|').join(LX(' o ', ' or ')))}` : LX('Todas', 'All'), `data-cs-where="${i}"`);
      }
      const g = f.g ? figParse(f.g) : null, num = !f.g || (g.op === 'txt' && chNum(f.g) != null);
      more += (num ? `<label class="cs-q"><span>${tr('Objetivo')}</span><input class="cs-i" data-cs-fg value="${esc(f.g)}" inputmode="decimal" placeholder="${LX('Sin objetivo', 'No target')}" autocomplete="off"></label>` : csRow(tr('Objetivo'), esc(csSay(n, f.g)), 'data-cs-m="goal"')) + `<button class="cs-add dng" data-cs-fx="${i}">${sv(PI.bin, 17)}${LX('Quitar esta cifra', 'Remove this figure')}</button>`;
    }
    return `<li class="${open ? 'open' : ''}"><div class="cs-fr"><div><input data-cs-fl="${i}" value="${esc(f.l)}" maxlength="40" aria-label="${LX('Nombre', 'Name')}" autocomplete="off"><small>${esc(csSay(n, f.e))}</small></div><b>${esc(figFmt(x))}</b><button data-cs-fo="${i}" aria-expanded="${open}" aria-label="${LX('Cambiar', 'Change')} ${esc(f.l)}">${sv('<path d="M7 10l5 5 5-5"/>', 18)}</button></div>${more ? `<div class="cs-fm">${more}</div>` : ''}</li>`;
  }).join('')}</ul><div class="cs-as"><button class="cs-add" data-cs="fig">${sv(PI.plus, 18)}${LX('Añadir una cifra', 'Add a figure')}</button></div>`;
}
function csFig(i, f) { csPut(o => { const q = o.spec.figs[i], p = figParse(q.e); f(p, o, q); q.e = figBuild(p); }); }
function csFigSet(i, k, v) {
  csFig(i, (p, o) => {
    const n = o.n, T = n.blocks.filter(isTbl), prev = o.spec.figs.slice(0, i).map(x => x.l);
    if (k === 't') { const L = (p.t || []).map(x => linkedTbl(n, x)?.id).filter(Boolean); p.t = L.includes(v) ? (L.length > 1 ? L.filter(x => x !== v) : L) : [...L, v]; } else if (k === 'w') { p.wc = p.wv = ''; p.wo = '='; } else p[k] = v;
    if (k === 'op') {
      if (/^[-+%]$/.test(v)) { p.a = p.a || prev[0]; p.b = p.b || prev[1] || prev[0]; } else if (v === 'dias') p.d = p.d || isoOf(tDay(30));
      else if (!tblRefs(n, p.t).length) p.t = [(v === 'marcas' ? T.find(t => tblData(t).ct.includes('check')) : T[0]).id];
    }
    const t0 = p.t && !/^([-+%]|dias|txt)$/.test(p.op) ? tblRefs(n, p.t)[0] : null;
    if (t0) {
      const D = tblData(t0);
      if (!/^(filas|marcas)$/.test(p.op) && colAt(D.rows, p.v || null) < 0) { const c = D.ct.findIndex(x => /^(money|number|calc|progress|stars)$/.test(x)); if (c < 0) p.op = 'filas'; else p.v = stripInline(D.rows[0][c]); }
      if (p.op === 'marcas') p.v = '';
      if (p.wc && colAt(D.rows, p.wc) < 0) p.wc = '';
    }
  });
}
/* «solo algunas filas»: primero la columna y luego el valor, con dos menús */
function csWhere(at, i) {
  const o = chGet(CSH.id), p = figParse(o.spec.figs[i].e), t = tblRefs(o.n, p.t)[0], D = t && tblData(t);
  if (!D) return;
  const H = D.rows[0].map((h, c) => ({ h: stripInline(h).trim(), c })).filter(x => x.h && D.ct[x.c] !== 'calc');
  popMenu(at, [{ label: LX('Todas las filas', 'All rows'), ck: !p.wc, fn: () => csFigSet(i, 'w', '') }, ...H.map(({ h, c }, j) => ({ sep: !j, label: `${LX('Según', 'By')} «${h}»…`, ck: ckey(h) === ckey(p.wc), fn: () => setTimeout(() => {
    const vals = D.ct[c] === 'check' ? [['✓', LX('Marcada', 'Ticked')], ['', LX('Sin marcar', 'Not ticked')]] : [...new Set(dataRows(D.rows).map(r => stripInline(r[c] || '').trim()).filter(Boolean))].slice(0, 24).map(v => [v, v]);
    const set = (wo, wv) => csFig(i, q => { Object.assign(q, { wc: h, wo, wv }); });
    if (!vals.length) return;
    popMenu(csEl.querySelector(`[data-cs-where="${i}"]`) || at, vals.map(([v, l]) => ({ label: `${LX('Es', 'Is')} ${l}`, ck: ckey(h) === ckey(p.wc) && ckey(v) === ckey(p.wv) && p.wo !== '≠', fn: () => set('=', v) })).concat(vals.length > 1 && D.ct[c] !== 'check' ? vals.map(([v, l], j) => ({ sep: !j, label: `${LX('No es', 'Is not')} ${l}`, ck: ckey(h) === ckey(p.wc) && ckey(v) === ckey(p.wv) && p.wo === '≠', fn: () => set('≠', v) })) : []));
  }, 30) }))]);
}

/* ---------- aspecto ---------- */
function csLook(o) {
  const s = o.spec, prog = s.type === 'progress', kpi = s.type === 'kpi', many = s.type === 'compare' || (s.type === 'line' && s.col2), one = s.type !== 'donut' && !many, sw = (k, on, l) => `<label class="cs-s"><span>${l}</span><input type="checkbox" data-cs-sw="${k}" ${on ? 'checked' : ''}><i></i></label>`;
  const d = !prog && !kpi && o.rows ? chartData(o.n, o.i, s) : null, line = /^(col|line)$/.test(s.type) && !many && d?.kind === 'num';
  return `<div class="cs-p"><h4>${LX('Título', 'Title')}</h4><input class="cs-i" data-cs-title value="${esc(s.title)}" placeholder="${tr('Automático')}" maxlength="80" autocomplete="off"></div>
  ${one ? `<div class="cs-p"><h4>${LX('Color', 'Colour')}</h4><div class="cs-sw">${Array.from({ length: 8 }, (_, k) => `<button data-cs-one="${k + 1}" class="${(s.cols['*'] || 1) === k + 1 ? 'on' : ''}" aria-label="${LX('Color', 'Colour')} ${k + 1}"><i style="background:${chCol(s.pal, k, 8)}"></i></button>`).join('')}</div></div>` : ''}
  <div class="cs-p"><h4>${tr('Colores')}</h4><div class="cs-pal">${Object.keys(CH_PAL).map(k => `<button data-cs-pal="${k}" class="${s.pal === k ? 'on' : ''}" aria-pressed="${s.pal === k}"><u>${[0, 1, 2, 3].map(j => `<i style="background:${chCol(k, j, 4)}"></i>`).join('')}</u><span>${tr(CH_PAL_N[k])}</span></button>`).join('')}</div></div>
  ${prog || kpi || s.type === 'line' ? '' : csPick(tr('Orden'), [['', o.src.tb ? LX('Como en la tabla', 'As in the table') : LX('Como está escrito', 'As written')], ['desc', LX('Mayor primero', 'Largest first')], ['asc', LX('Menor primero', 'Smallest first')]].map(([k, l]) => csChip(`data-cs-sort="${k}"`, s.sort === k, l)).join(''))}
  ${d?.grp ? csPick(LX('Cuando un nombre se repite', 'When a name repeats'), csChip('data-cs-agg="sum"', d.grp === 'sum', LX('Se suma', 'Add up')) + csChip('data-cs-agg="avg"', d.grp === 'avg', LX('Se hace la media', 'Average'))) : ''}
  ${prog || kpi ? '' : sw('vals', s.vals, tr('Mostrar valores'))}${kpi ? '' : sw('sum', s.sum !== false, LX('Mostrar el resumen', 'Show the summary'))}${line ? sw('avg', s.ref === 'avg', LX('Línea de la media', 'Average line')) + sw('ref', !!s.ref && s.ref !== 'avg', LX('Línea de objetivo', 'Target line')) + (s.ref && s.ref !== 'avg' ? `<div class="cs-p"><input class="cs-i" data-cs-ref value="${esc(s.ref)}" inputmode="decimal" aria-label="${tr('Objetivo')}" autocomplete="off"></div>` : '') : ''}
  <div class="cs-m"><button data-cs="img">${sv(PI.img, 19)}${tr('Guardar como imagen')}</button>${!prog && !o.src.tb && o.rows && !s.figs.length ? `<button data-cs="totable">${sv(CMDI.table || PI.tpl, 19)}${LX('Pasar los datos a una tabla', 'Move the data to a table')}</button>` : ''}<button data-cs="raw">${sv(PI.pen, 19)}${tr('Editar como texto')}</button><button class="dng" data-cs="kill">${sv(PI.bin, 19)}${tr('Eliminar gráfico')}</button></div>`;
}

/* ---------- lo que se hace ---------- */
const csInp = k => csEl.querySelector(`[data-cs-k="${k}"]`);
/* lleva a un dato; con «write», se pone a escribir en él */
function csGo(k, write) {
  const t = csInp(k);
  if (!t) return;
  t.closest('li')?.classList.add('hit');
  t.scrollIntoView({ block: 'nearest' });
  if (write) { t.focus({ preventScroll: true }); t.select?.(); }
}
function csAdd(at) {
  let k = '';
  csPut(o => {
    if (o.spec.type === 'progress') { const T = o.spec.tasks, i = at ?? T.length; T.splice(i, 0, { t: '', done: false }); k = 'k:' + i; return; }
    if (!o.rows) o.rows = [chHead()];
    const tb = o.src.tb, li = chLab(o.rows, o.spec), end = o.rows.length > 1 && TOTR(o.rows.at(-1)) ? o.rows.length - 1 : o.rows.length, free = o.rows.findIndex((r, j) => j && !(r[li] || '').trim() && (tb ? rowEmpty(tb, r) : r.every(x => !x.trim())));
    if (free < 0) o.rows.splice(end, 0, tb ? newRow(tb, o.rows, tblData(tb).ct) : Array(o.rows[0].length).fill(''));
    k = `c:${free < 0 ? end : free}:${li}`;
  });
  CSH.all = true;
  if (!csInp(k)) csDraw();
  csGo(k, true);
}
csEl.addEventListener('input', e => {
  const t = e.target, D = t.dataset;
  if (D.csK) return csPut(o => { chWrite(o, D.csK, t.value); return 'typing'; }, false);
  if (D.csTitle != null) return csPut(o => { o.spec.title = t.value.trim(); return 'typing'; }, false);
  if (D.csRef != null) return csPut(o => { o.spec.ref = t.value.trim() || o.spec.ref; return 'typing'; }, false);
  if (D.csFl != null) { const v = t.value.replace(/[=;«»]/g, '').trim(); if (v) csPut(o => { const f = o.spec.figs[+D.csFl]; o.spec.figs.forEach(x => { x.e = x.e.split(`«${f.l}»`).join(`«${v}»`); }); f.l = v; return 'typing'; }, false); return; }
  if (D.csFg != null) return csPut(o => { o.spec.figs[CSH.fig].g = t.value.replace(/;/g, '').trim(); return 'typing'; }, false);
});
csEl.addEventListener('change', e => {
  const t = e.target, D = t.dataset;
  if (D.csSw) return csPut(({ spec: s, n, i }) => { if (D.csSw === 'avg') s.ref = t.checked ? 'avg' : ''; else if (D.csSw === 'ref') s.ref = t.checked ? String(+Math.max(1, ...chartData(n, i, s).items.map(x => x.v)).toPrecision(2)).replace('.', LANG === 'en' ? '.' : ',') : ''; else s[D.csSw] = t.checked; });
  if (D.csFd != null) return csFigSet(CSH.fig, 'd', t.value);
  // al salir de un dato se le da su forma: 1200 pasa a 1.200 €, igual que al escribir en el dibujo
  if (D.csK) { const o = chGet(CSH?.id); if (o && chTidy(o, D.csK)) { chPut(o, 'type'); chRedraw(CSH.id); t.value = chRead(o, D.csK); } if (o) csDots(o); }
});
// al dejar de escribir se pone todo al día: los colores, los totales, el orden
csEl.addEventListener('focusout', () => setTimeout(() => { if (CSH && !csEl.contains(document.activeElement) && $('#pop').hidden) csDraw(); }, 80));
csEl.addEventListener('focusin', () => { if (onPhone()) setTimeout(csShow, 140); });
// Escape también lo cierra cuando lo último que se tocó está en la nota
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !CSH || editing || csEl.contains(e.target) || !['#mdl', '#pal', '#pop', '#setp'].every(q => !$(q) || $(q).hidden)) return;
  e.preventDefault(); e.stopPropagation(); csClose();
}, true);
csEl.addEventListener('keydown', e => {
  const t = e.target, k = t.dataset?.csK;
  e.stopPropagation();
  if (imeBusy(e)) return;
  if (e.key === 'Escape') { e.preventDefault(); return $('#pop').hidden ? csClose() : closePop(true); }
  if (e.key === 'Enter' && t.tagName === 'INPUT') {
    e.preventDefault();
    if (!k) return t.blur();
    const L = [...csEl.querySelectorAll('input[data-cs-k]')], i = L.indexOf(t), last = i === L.length - 1;
    if (!last) { L[i + 1].focus(); L[i + 1].select(); return; }
    if (t.closest('li').querySelector('input[data-cs-k]').value.trim() || t.value.trim()) return csAdd();
    return t.blur();
  }
  if (e.key === 'Backspace' && k?.startsWith('k:') && !t.value) { const r = +k.slice(2), o = chGet(CSH.id); if (o.spec.tasks.length > 1) { e.preventDefault(); csPut(q => { q.spec.tasks.splice(r, 1); }); csGo('k:' + Math.max(0, r - 1), true); } }
});
/* pegar una tabla de Excel o de una web rellena los datos */
csEl.addEventListener('paste', e => {
  const k = e.target.dataset?.csK, G = k?.startsWith('c:') && clipGrid(e.clipboardData), o = G && chGet(CSH.id);
  if (!G || !o?.rows || o.src.tb) return;
  e.preventDefault();
  const blank = o.rows.slice(1).every(r => r.every(x => !x.trim())), head = chIsHead(G), { r, c } = chAt(k);
  csPut(q => {
    let r0 = r, c0 = c;
    if (blank) { q.rows = head ? [] : [q.rows[0]]; r0 = head ? 0 : 1; c0 = 0; }
    const W = Math.max(q.rows[0]?.length || 0, c0 + G[0].length);
    q.rows.forEach((x, j) => { while (x.length < W) x.push(j ? '' : tr('Columna') + ' ' + (x.length + 1)); });
    while (q.rows.length < r0 + G.length) q.rows.push(Array(W).fill(''));
    G.forEach((g, y) => g.forEach((v, x) => { q.rows[r0 + y][c0 + x] = v.replace(/\n/g, ' '); }));
    if (blank) Object.assign(q.spec, (({ type, col, col2, more, lab, agg, sort }) => ({ type, col, col2, more, lab, agg, sort }))(bestChart(q.rows)));
  });
});
csEl.addEventListener('click', e => {
  const b = e.target.closest('button'), D = b?.dataset, id = CSH?.id;
  if (!b || !CSH) return;
  if (D.csTy) { chType(id, D.csTy); CSH.fig = null; csEl.querySelector('.cs-b').scrollTop = 0; csDraw(); return csShow(); }
  if (D.csDot) return chColor(b, id, D.csDot);
  if (D.csTick) return csPut(({ spec: s }) => { const t = s.tasks[+D.csTick]; t.done = !t.done; });
  if (D.csDel) return csDel(+D.csDel);
  if (D.csFo) { const i = +D.csFo; CSH.fig = CSH.fig === i ? null : i; csDraw(); if (CSH.fig != null) csEl.querySelector('.cs-fg .open')?.scrollIntoView({ block: 'nearest' }); return; }
  if (D.csM) return popMenu(b, D.csM === 'goal' ? [{ label: LX('Quitar el objetivo', 'Remove the target'), fn: () => csPut(({ spec: s }) => { s.figs[CSH.fig].g = ''; }) }] : CSH[D.csM]);
  if (D.csWhere) return csWhere(b, +D.csWhere);
  if (D.csFx) { const i = +D.csFx; CSH.fig = null; return csPut(({ spec: s }) => { s.figs.splice(i, 1); }); }
  if (D.csPal) return csPut(({ spec: s }) => { s.pal = D.csPal; s.cols = {}; });
  if (D.csOne) return csPut(({ spec: s }) => { if (D.csOne === '1') delete s.cols['*']; else s.cols['*'] = +D.csOne; });
  if (D.csSort != null) return csPut(({ spec: s }) => { s.sort = D.csSort; });
  if (D.csAgg) return csPut(({ spec: s }) => { s.agg = D.csAgg; });
  switch (D.cs) {
    case 'done': return csClose();
    case 'look': CSH.look = !CSH.look; csDraw(); return csShow();
    case 'add': return csAdd();
    case 'all': CSH.all = true; return csDraw();
    case 'ser': return csSerie();
    case 'from': return csSource(b);
    case 'go': { const t = chGet(id).src.tb; csClose(); const el = blockEl(t.id); el?.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); el?.classList.add('flash'); setTimeout(() => el?.classList.remove('flash'), 1400); return; }
    case 'fig': csPut(({ n, spec: s }) => { const T = n.blocks.filter(isTbl); if (T.length) figAdd(n, s); CSH.fig = s.figs.length - 1; }); csEl.querySelector('.cs-fg .open')?.scrollIntoView({ block: 'nearest' }); return;
    case 'img': return chSaveImg(id);
    case 'totable': csClose(); return chToTable(id);
    case 'raw': csClose(); return editBlock(id, 'end');
    case 'kill': csClose(); return chRemove(id);
  }
});
function csCols(c) {
  const s = chGet(CSH.id).spec;
  if (/^(line|compare)$/.test(s.type)) { chShow(CSH.id, c); return csDraw(); }
  csPut(o => { const h = o.rows[0][c], was = o.spec.col; o.spec.col = h; if (o.spec.type === 'kpi' && nrm(o.spec.col2) === nrm(h)) o.spec.col2 = was || ''; });
}
function csDel(r) {
  if (chGet(CSH.id).spec.type === 'progress') return csPut(({ spec: s }) => { s.tasks.splice(r, 1); if (!s.tasks.length) s.tasks.push({ t: '', done: false }); });
  chDel(CSH.id, r);
  csDraw();
}
/* otra columna para comparar: se le pone nombre y luego sus datos */
function csSerie() {
  let c = 0;
  csPut(o => {
    const s = o.spec, h = o.rows[0], nm = `${LX('Columna', 'Column')} ${h.length}`;
    [s.col, s.col2, ...s.more] = [...chSeries(s, h, chNums(o), 6).map(x => h[x]), nm];
    o.rows.forEach((r, k) => r.push(k ? '' : nm));
    c = h.length - 1;
  });
  csGo(`c:0:${c}`, true);
}
/* de dónde salen los datos: escritos en el gráfico, de una tabla de la nota o calculados */
function csSource(at) {
  const o = chGet(CSH.id), s = o.spec, T = o.n.blocks.filter(isTbl), figs = s.type === 'kpi' && s.figs.length > 0;
  popMenu(at, [
    { label: LX('Escritos aquí', 'Written here'), ck: !o.src.tb && !figs, fn: () => csPut(q => { q.spec.figs = []; q.spec.link = ''; const R = q.rows || [chHead(), ['', '']]; q.spec.tbl = tableToMd(R); q.src = { tb: null, rows: R }; q.rows = R; }) },
    ...T.map((t, i) => ({ sep: !i, label: `${LX('De la tabla', 'From the table')} «${csName(o.n, t)}»`, ck: o.src.tb === t && !figs, fn: () => { csPut(q => { q.spec.figs = []; }, false); chLink(CSH.id, t.id); csDraw(); } })),
    ...(s.type === 'kpi' && T.length ? [{ sep: 1, label: LX('Calculados con las tablas', 'Calculated from the tables'), ck: figs, fn: () => { if (!figs) { csPut(q => { figAdd(q.n, q.spec); CSH.fig = 0; }); } } }] : []),
  ]);
}
/* tocar fuera la cierra; tocar el propio gráfico, no */
document.addEventListener('mousedown', e => { if (CSH && !e.target.closest('#chs,#pop,#psc,#toast,#mdl,#kbf') && blockEl(CSH.id)?.querySelector('.chart') !== e.target.closest('.chart')) csClose(); }, true);
/* algo cambió por otro lado (deshacer, escribir en el dibujo, un color): la hoja se pone al día */
function csSoon() { if (!CSH) return; clearTimeout(csEl._t); csEl._t = setTimeout(() => { if (!CSH) return; if (CSH.note !== cur || !chGet(CSH.id)) return csClose(); if (!csEl.contains(document.activeElement) || !/INPUT/.test(document.activeElement.tagName)) csDraw(); blockEl(CSH.id)?.classList.add('chs-of'); }, 30); }
