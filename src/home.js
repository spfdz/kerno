/* ---------- Inicio: hoy, calendario, tareas e ideas de todas las notas ---------- */
const VW = { open: false, tab: 'today', month: null, day: null, done: false };
const VT = [['today', 'Hoy'], ['cal', 'Calendario'], ['tasks', 'Tareas'], ['ideas', 'Ideas']];
const vwEl = document.createElement('section');
vwEl.id = 'vw';
vwEl.hidden = true;
vwEl.setAttribute('aria-label', 'Inicio');
document.body.insertBefore(vwEl, $('#rv').nextSibling);
const today0 = () => +startOf(Date.now()), monthOf = d => +new Date(new Date(d).getFullYear(), new Date(d).getMonth(), 1);

function openView(tab = 'today', o = {}) {
  if (editing) commitEdit();
  if (mode !== 'write') setMode('write', true);
  clearBsel();
  closePalette();
  VW.tab = tab;
  if (o.day) { VW.day = o.day; VW.month = monthOf(o.day); }
  if (!VW.day) VW.day = today0();
  if (!VW.month) VW.month = monthOf(Date.now());
  const was = VW.open;
  VW.open = true;
  vwEl.hidden = false;
  document.body.classList.add('vw-open');
  if (innerWidth <= 700) document.body.classList.remove('sb-open', 'lp-open');
  renderView(!was);
  vwEl.scrollTop = 0;
  renderSidebar();
  markStep('home');
  setTimeout(() => vwEl.querySelector('.vtabs [aria-selected=true]')?.focus({ preventScroll: true }), was ? 0 : 60);
}
function closeView(silent) {
  if (!VW.open) return;
  VW.open = false;
  vwEl.hidden = true;
  document.body.classList.remove('vw-open');
  renderSidebar();
  if (!silent) backToEditor();
}

const itemTxt = it => esc(stripInline((it.clean || it.text).replace(/^(todo|pendiente)\s*[:\-]\s*/i, '').replace(/^(idea|💡)\s*[:\-–]\s*/i, '')));
function rowHTML(it, o = {}) {
  const n = S.notes[it.n], late = it.d && !it.done && it.d < today0(), txt = itemTxt(it);
  const when = o.day === 'none' ? it.t || '' : it.d ? dayLabel(it.d, true) + (it.t ? ' · ' + it.t : '') : '';
  const box = it.k === 'task'
    ? `<button class="vck${it.done ? ' on' : ''}" role="checkbox" aria-checked="${!!it.done}" aria-label="${tr(it.done ? 'Tarea pendiente' : 'Tarea completada')}" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l2.9 2.9 5.9-6.6"/></svg></button>`
    : `<span class="vdot k-${it.k}"></span>`;
  return `<div class="vi${it.done ? ' dn' : ''}" role="listitem" data-n="${it.n}" data-b="${it.b}"${it.tbl ? ` data-r="${it.r}"` : ''} tabindex="0">${box}<span class="vtx">${txt}${it.amt && !txt.includes(esc(it.amt)) ? ` <b>${esc(it.amt)}</b>` : ''}</span>${o.note === false ? '' : `<span class="vnote">${esc(it.sec ? it.sec + ' · ' + titleOf(n) : titleOf(n))}</span>`}${when ? `<span class="vwhen${late ? ' late' : ''}">${esc(when)}</span>` : ''}</div>`;
}
const rows = (L, o) => `<div class="vlist2" role="list">${L.map(x => rowHTML(x, o)).join('')}</div>`;
const sec = (title, L, o = {}) => (L.length ? `<div class="vsec${o.cls ? ' ' + o.cls : ''}"><h2>${tr(title)}<span>${L.length}</span></h2>${o.body || rows(L, o)}</div>` : '');
const byTime = (a, b) => (a.t || '99').localeCompare(b.t || '99');
const empty = (ic, h, p, ex) => `<div class="vempty">${ic}<b>${tr(h)}</b><p>${tr(p)}</p>${ex ? `<code>${tr(ex)}</code>` : ''}</div>`;

function todayHTML(items) {
  const t0 = today0(), open = items.filter(x => !x.done && x.d && (x.k === 'task' || x.k === 'event'));
  const late = open.filter(x => x.d < t0 && x.k === 'task').sort((a, b) => a.d - b.d), today = open.filter(x => x.d === t0).sort(byTime), next = open.filter(x => x.d > t0 && x.d <= t0 + 7 * DAY + 36e5).sort((a, b) => a.d - b.d || byTime(a, b));
  const nod = items.filter(x => x.k === 'task' && !x.done && !x.d).length, money = items.filter(x => x.k === 'money'), R = readiness();
  const mins = R ? Math.max(1, Math.round((R.due * 9) / 60)) : 0;
  const review = R && R.due ? `<button class="vrd" data-go="review">${IC.cards}<span><b>${R.due} ${tr(R.due === 1 ? 'tarjeta' : 'tarjetas')}</b><small>${tr('Para hoy')} · ${minsTxt(mins).toLowerCase()}${R.exam ? ' · ' + tr('Examen') + ': ' + esc(dayLabel(+startOf(R.exam), true)) : ''}</small></span><i>${tr('Repasar')}</i></button>` : '';
  const days = [...new Set(next.map(x => x.d))], nextBody = days.map(d => `<h3 class="vday">${esc(dayLabel(d))}</h3>${rows(next.filter(x => x.d === d), { day: 'none' })}`).join('');
  const rest = nod ? `<button class="vrd" data-go="tasks">${ICK.chk}<span><b>${nod} ${tr(nod === 1 ? 'tarea' : 'tareas')}</b><small>${tr('Sin fecha')}</small></span><i>${tr('Ver')}</i></button>` : '';
  const amounts = money.length ? `<details class="vdet"><summary>${sv('<path d="M9 6l6 6-6 6"/>', 14)}${tr('Importes anotados')}<span>${money.length}</span></summary>${rows(money.slice(0, 30))}</details>` : '';
  const none = !late.length && !today.length && !next.length;
  const body = none
    ? empty(ICK.sun, 'Nada con fecha estos días', 'Escribe una fecha en cualquier nota y aparecerá aquí el día que toca.', 'Llamar a Marta el viernes')
    : sec('Atrasadas', late, { cls: 'late' }) + (today.length ? sec('Hoy', today, { day: 'none' }) : `<div class="vsec"><h2>${tr('Hoy')}</h2><p class="vnone">${tr('Nada para hoy.')}</p></div>`) + sec('Próximos 7 días', next, { body: nextBody });
  const date = `<p class="vdate">${esc(new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>`, foot = amounts ? `<div class="vfoot">${amounts}</div>` : '';
  return review || rest ? `${date}<div class="cgo"><div>${body}${foot}</div><aside class="vaside">${review}${rest}</aside></div>` : date + body + foot;
}

function calHTML(items) {
  const m0 = new Date(VW.month), y = m0.getFullYear(), mo = m0.getMonth(), t0 = today0(), ws = S.settings.week === 0 ? 0 : 1, by = {};
  items.forEach(x => { if (x.d && (x.k === 'task' || x.k === 'event')) (by[x.d] = by[x.d] || []).push(x); });
  const lead = (new Date(y, mo, 1).getDay() + 7 - ws) % 7, dim = new Date(y, mo + 1, 0).getDate(), total = Math.ceil((lead + dim) / 7) * 7;
  const wd = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i - (ws ? 0 : 1)).toLocaleDateString(LOC(), { weekday: 'short' }).replace('.', ''));
  let cells = '';
  for (let i = 0; i < total; i++) {
    const d = new Date(y, mo, 1 - lead + i), k = +d, L = (by[k] || []).sort(byTime), out = d.getMonth() !== mo, late = k < t0 && L.some(x => x.k === 'task' && !x.done);
    cells += `<button class="cd${out ? ' out' : ''}${k === t0 ? ' td' : ''}${k === VW.day ? ' sel' : ''}" data-day="${k}" tabindex="${k === VW.day ? 0 : -1}" aria-label="${esc(d.toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' }))}${L.length ? ', ' + L.length : ''}"><span class="cn">${d.getDate()}</span>${L.slice(0, L.length > 3 ? 2 : 3).map(x => `<span class="ce k-${x.k}${x.done ? ' dn' : ''}${x.k === 'task' && !x.done && k < t0 ? ' late' : ''}">${itemTxt(x)}</span>`).join('')}${L.length > 3 ? `<span class="cmore">+${L.length - 2}</span>` : ''}${L.length ? `<span class="cdots">${L.slice(0, 3).map(x => `<i class="k-${x.k}${late ? ' late' : ''}"></i>`).join('')}</span>` : ''}</button>`;
  }
  const sel = (by[VW.day] || []).sort(byTime), nav = (k, l, d) => `<button class="ib" data-cm="${k}" aria-label="${tr(l)}" title="${tr(l)}">${sv(d, 18)}</button>`;
  return `<div class="cgo"><div><div class="chd2"><h2>${esc(m0.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }))}</h2><span class="sp"></span>${nav(-1, 'Mes anterior', '<path d="M15 6l-6 6 6 6"/>')}<button class="btn sm" data-cm="0">${tr('Hoy')}</button>${nav(1, 'Mes siguiente', '<path d="M9 6l6 6-6 6"/>')}</div>
    <div class="cal"><div class="cwd">${wd.map(x => `<span>${esc(x)}</span>`).join('')}</div><div class="cgrid" role="grid">${cells}</div></div></div>
    <aside class="cday"><h2>${esc(dayLabel(VW.day))}</h2>${sel.length ? rows(sel, { day: 'none' }) : `<p class="vnone">${tr('Nada este día.')}</p>`}</aside></div>`;
}

function tasksHTML(items) {
  const ts = items.filter(x => x.k === 'task'), todo = ts.filter(x => !x.done), done = ts.filter(x => x.done).sort((a, b) => (S.notes[b.n]?.updated || 0) - (S.notes[a.n]?.updated || 0)), t0 = today0();
  if (!ts.length) return empty(ICK.chk, 'Aún no hay tareas', 'Escribe dos corchetes al empezar una línea y se convierte en una tarea.', '[] Preparar la presentación');
  const d = todo.filter(x => x.d).sort((a, b) => a.d - b.d || byTime(a, b)), nod = todo.filter(x => !x.d), notes = [...new Set(nod.map(x => x.n))];
  const nb = notes.map(id => `<button class="vday lk" data-open="${id}">${esc(titleOf(S.notes[id]))}</button>${rows(nod.filter(x => x.n === id), { note: false })}`).join('');
  return (todo.length ? sec('Atrasadas', d.filter(x => x.d < t0), { cls: 'late' }) + sec('Hoy', d.filter(x => x.d === t0), { day: 'none' }) + sec('Próximas', d.filter(x => x.d > t0)) + sec('Sin fecha', nod, { body: nb }) : `<div class="vsec"><p class="vnone">${tr('Sin tareas pendientes.')}</p></div>`)
    + (done.length ? `<div class="vfoot"><details class="vdet" data-det="done"${VW.done ? ' open' : ''}><summary>${sv('<path d="M9 6l6 6-6 6"/>', 14)}${tr('Hechas')}<span>${done.length}</span></summary>${rows(done.slice(0, 60))}</details></div>` : '');
}

function ideasHTML(items) {
  const L = items.filter(x => x.k === 'idea').sort((a, b) => (S.notes[b.n]?.updated || 0) - (S.notes[a.n]?.updated || 0));
  if (!L.length) return empty(ICK.bulb, 'Aún no hay ideas', 'Empieza una línea con «Idea:» en cualquier nota y Kerno la guardará aquí.', 'Idea: una receta para cada día');
  return `<div class="igrid" role="list">${L.map(x => `<div class="icard vi" role="listitem" data-n="${x.n}" data-b="${x.b}" tabindex="0"><p>${itemTxt(x)}</p><span class="vnote">${esc(titleOf(S.notes[x.n]))}</span></div>`).join('')}</div>`;
}

function renderView(anim) {
  const items = allItems(), n = { tasks: items.filter(x => x.k === 'task' && !x.done).length, ideas: items.filter(x => x.k === 'idea').length };
  const tabs = VT.map(([k, l]) => `<button role="tab" data-vt="${k}" aria-selected="${VW.tab === k}" tabindex="${VW.tab === k ? 0 : -1}">${tr(l)}${n[k] ? `<span>${n[k]}</span>` : ''}</button>`).join('');
  const body = { today: todayHTML, cal: calHTML, tasks: tasksHTML, ideas: ideasHTML }[VW.tab](items);
  vwEl.innerHTML = `<div class="vwrap v-${VW.tab}${anim ? ' vin' : ''}"><h1>${tr('Inicio')}</h1><div class="vbar"><div class="vtabs" role="tablist" aria-label="${tr('Inicio')}">${tabs}</div></div><div class="vbody">${body}</div></div>`;
}
function toggleItem(nid, bid) {
  const n = S.notes[nid], b = n && n.blocks.find(x => x.id === bid);
  if (!b) return;
  const m = b.text.match(/^((?:[-*]\s)?)\[( |x|X)\]\s/);
  let done = true;
  if (m) { done = m[2] === ' '; b.text = b.text.replace(/^((?:[-*]\s)?)\[( |x|X)\]/, `$1[${done ? 'x' : ' '}]`); } else b.text = '- [x] ' + b.text.replace(/^[-*]\s/, '');
  n.updated = Date.now();
  save();
  if (nid === cur && !editing) renderNote();
  renderSidebar();
  return done;
}
const vtGo = (k, focus = true) => { VW.tab = k; renderView(); if (focus) vwEl.querySelector(`[data-vt="${k}"]`)?.focus({ preventScroll: true }); };
vwEl.addEventListener('click', e => {
  const t = e.target, q = s => t.closest(s);
  if (q('[data-vt]')) return vtGo(q('[data-vt]').dataset.vt);
  if (q('[data-go=tasks]')) { vtGo('tasks'); vwEl.scrollTop = 0; return; }
  if (q('[data-go=review]')) { closeView(true); startReview('queue'); return; }
  if (q('[data-open]')) { const id = q('[data-open]').dataset.open; closeView(true); openNote(id); return; }
  const cm = q('[data-cm]');
  if (cm) {
    const k = +cm.dataset.cm, d = new Date(VW.month);
    if (k) VW.month = +new Date(d.getFullYear(), d.getMonth() + k, 1);
    else { VW.month = monthOf(Date.now()); VW.day = today0(); }
    renderView();
    vwEl.querySelector(`[data-cm="${k}"]`)?.focus();
    return;
  }
  const dy = q('[data-day]');
  if (dy) { VW.day = +dy.dataset.day; if (dy.classList.contains('out')) VW.month = monthOf(VW.day); renderView(); vwEl.querySelector(`[data-day="${VW.day}"]`)?.focus({ preventScroll: true }); return; }
  const row = q('.vi');
  if (q('.vck')) {
    const ck = q('.vck');
    let undo = () => toggleItem(row.dataset.n, row.dataset.b), done;
    if (row.dataset.r) { const x = toggleRow(row.dataset.n, row.dataset.b, +row.dataset.r); if (!x) return; done = x.done; undo = x.undo; } else done = undo();
    row.classList.add(done ? 'going' : 'back');
    ck.classList.toggle('on', done);
    toast(done ? 'Tarea completada' : 'Tarea pendiente', { label: 'Deshacer', fn: () => { undo(); renderView(); } });
    const nk = (row.nextElementSibling || row.previousElementSibling)?.dataset.b;
    setTimeout(() => { renderView(); const f = nk && vwEl.querySelector(`.vi[data-b="${nk}"]`); if (f && document.activeElement === document.body) f.focus({ preventScroll: true }); }, RM() ? 0 : 420);
    return;
  }
  if (row) {
    closeView(true);
    openNote(row.dataset.n, { block: row.dataset.b });
    setTimeout(() => {
      const n = S.notes[cur];
      if (!n || !n.blocks.some(x => x.id === row.dataset.b)) return;
      if (!row.dataset.r) return editBlock(row.dataset.b, 'end');
      const el = blockEl(row.dataset.b)?.querySelector(`tr[data-r="${row.dataset.r}"]`);
      if (el) { el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
    }, 60);
  }
});
vwEl.addEventListener('toggle', e => { if (e.target.dataset?.det === 'done') VW.done = e.target.open; }, true);
vwEl.addEventListener('keydown', e => {
  const t = e.target, stop = () => e.preventDefault();
  if (e.key === 'Escape') { stop(); e.stopPropagation(); closeView(); return; }
  if (t.closest('.vtabs')) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { stop(); const i = VT.findIndex(x => x[0] === VW.tab); vtGo(VT[(i + (e.key === 'ArrowRight' ? 1 : -1) + VT.length) % VT.length][0]); return; }
    if (e.key === 'ArrowDown') { stop(); (VW.tab === 'cal' ? vwEl.querySelector('.cd.sel') : vwEl.querySelector('.vbody .vi, .vbody button'))?.focus(); return; }
  }
  if (t.matches('.cd')) {
    const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (k) { stop(); const d = new Date(VW.day); d.setDate(d.getDate() + k); VW.day = +startOf(d); VW.month = monthOf(d); renderView(); vwEl.querySelector(`[data-day="${VW.day}"]`)?.focus(); return; }
    if (e.key === 'PageDown' || e.key === 'PageUp') { stop(); const d = new Date(VW.day); d.setMonth(d.getMonth() + (e.key === 'PageDown' ? 1 : -1)); VW.day = +startOf(d); VW.month = monthOf(d); renderView(); vwEl.querySelector(`[data-day="${VW.day}"]`)?.focus(); return; }
    if (e.key === 'Enter') { stop(); vwEl.querySelector('.cday .vi')?.focus(); return; }
  }
  if (t.matches('.vi')) {
    const all = [...vwEl.querySelectorAll('.vi')].filter(x => x.offsetParent), i = all.indexOf(t);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); (all[i + (e.key === 'ArrowDown' ? 1 : -1)] || (i === 0 ? vwEl.querySelector('.vtabs [aria-selected=true]') : null))?.focus(); return; }
    if (e.key === ' ') { stop(); t.querySelector('.vck')?.click(); return; }
    if (e.key === 'Enter') { stop(); t.click(); }
  }
});
