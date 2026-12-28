/* ---------- Inicio: hoy, calendario, tareas e ideas de todas las notas ---------- */
const VW = { open: false, tab: 'today', month: null, day: null, done: false, fresh: null, cap: 120 };
const VT = [['study', 'Asignaturas'], ['today', 'Hoy'], ['cal', 'Calendario'], ['tasks', 'Tareas'], ['ideas', 'Ideas']];
const vwEl = document.createElement('section');
vwEl.id = 'vw';
vwEl.hidden = true;
vwEl.setAttribute('aria-label', 'Inicio');
vwEl.setAttribute('role', 'main');
document.body.insertBefore(vwEl, $('#rv').nextSibling);
const today0 = () => +startOf(Date.now()), monthOf = d => +new Date(new Date(d).getFullYear(), new Date(d).getMonth(), 1);
const addDays = (d, k) => { const x = new Date(d); x.setDate(x.getDate() + k); return +startOf(x); };
const weekOf = d => { const x = new Date(d), ws = S.settings.week === 0 ? 0 : 1; return addDays(d, -((x.getDay() + 7 - ws) % 7)); };
const calMode = () => (S.settings.cal === 'week' ? 'week' : 'month');

const hasHome = () => uses('home') || modeOf() === 'study'; // en Estudio, las asignaturas son el principio aunque se quiten las tareas
function openView(tab = homeTab(), o = {}) {
  if (tab === 'study' && modeOf() !== 'study') tab = 'today';
  if (tab === 'books' && onPhone()) return showList(o.f ? { kind: 'folder', val: o.f } : { kind: 'all' });
  if (!hasHome() && tab !== 'books') return onPhone() ? showList({ kind: 'all' }) : undefined; // sin Inicio, todo empieza en las notas
  if ($('#cx')) EXT.chatClose();
  selEnd(true);
  if (editing) commitEdit();
  if (mode !== 'write') setMode('write', true);
  clearBsel();
  closePalette();
  VW.tab = tab === 'study' || tab === 'books' || uses('home') ? tab : 'study';
  VW.f = o.f || '';
  if (o.day) { VW.day = o.day; VW.month = monthOf(o.day); }
  if (!VW.day) VW.day = today0();
  if (!VW.month) VW.month = monthOf(Date.now());
  const was = VW.open;
  if (!was) VW.cap = 120;
  VW.open = true;
  vwEl.hidden = false;
  document.body.classList.add('vw-open');
  if (innerWidth <= 700) document.body.classList.remove('sb-open', 'lp-open');
  renderView(!was);
  vwEl.scrollTop = 0;
  renderSidebar();
  markStep('home');
  if (tab === 'books') setTimeout(bkTip, 900);
  // con el dedo no hace falta: solo dejaría un borde azul en la pestaña
  if (!matchMedia('(pointer:coarse)').matches) setTimeout(() => vwEl.querySelector('.vtabs [aria-selected=true]')?.focus({ preventScroll: true }), was ? 0 : 60);
}
/* lo que se está mirando se pone al día cuando algo cambia desde la lista de notas */
function refreshView() { if (VW.open) renderView(); else if (mode === 'review') renderReview(); }
function closeView(silent) {
  if (!VW.open || (!silent && onPhone())) return;
  VW.open = false;
  vwEl.hidden = true;
  document.body.classList.remove('vw-open');
  renderSidebar();
  if (!silent) backToEditor();
}

/* ---------- una línea de la lista ---------- */
const itemTxt = it => esc(stripInline((it.clean || it.text).replace(/^(todo|pendiente)\s*[:\-]\s*/i, '').replace(/^(idea|💡)\s*[:\-–]\s*/i, '')).replace(/\s+([,.;:])(?=\s|$)/g, '$1').replace(/^\p{Ll}/u, c => c.toUpperCase()));
const itemAt = it => `data-n="${it.n}" data-b="${it.b}"${it.tbl ? ` data-r="${it.r}"` : ''}${it.gh ? ` data-gh="${it.d}"` : ''}`;
const itemOf = el => { const { n, b, r } = el.dataset, x = S.notes[n]; return x ? noteItems(x).find(i => i.b === b && (r == null ? !i.tbl : i.r === +r)) : null; };
const isNew = it => (VW.fresh?.includes(it.b) ? ' new' : '');
const boxOf = it => (it.gh && !it.done && it.k === 'task' ? `<span class="vrp" title="${esc(repText(it.rep))}">${sv(REPI, 15)}</span>` : it.k === 'task'
  ? `<button class="vck${it.done ? ' on' : ''}" role="checkbox" aria-checked="${!!it.done}" aria-label="${tr(it.done ? 'Tarea pendiente' : 'Tarea completada')}" tabindex="-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l2.9 2.9 5.9-6.6"/></svg></button>`
  : `<span class="vdot k-${it.k}"></span>`);
const moreBtn = () => `<button class="vdt" data-more tabindex="-1" aria-label="${LX('Opciones', 'Options')}" title="${LX('Opciones', 'Options')}">${sv('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', 16)}</button>`;
/* dejarla para otro día: mañana, o el día siguiente al que era */
const laterDay = it => Math.max(addDays(Date.now(), 1), it.d ? addDays(it.d, 1) : 0);
const laterCan = it => (it.k === 'task' || it.k === 'event') && !it.done && !(it.rep && it.k === 'event');
function laterTxt(it, short) {
  const d = laterDay(it), w = new Date(d).toLocaleDateString(LOC(), { weekday: short ? 'short' : 'long' }).replace('.', ''), far = d - Date.now() > 6 * DAY;
  if (d === addDays(Date.now(), 1)) return short ? tr('Mañana') : LX('Pasar a mañana', 'Move to tomorrow');
  const t = far ? new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: short ? 'short' : 'long' }).replace('.', '') : w;
  return short ? t.replace(/^./, c => c.toUpperCase()) : LX('Pasar al ', 'Move to ') + t;
}
const swOf = it => ((it.k === 'task' && !it.done) || laterCan(it) ? ' vsw' : '');
const laterBtn = it => (laterCan(it) && !it.gh ? `<button class="vdt vlt" data-later tabindex="-1" aria-label="${esc(laterTxt(it))}" title="${esc(laterTxt(it))}">${sv('<path d="M4 12h15M13 6l6 6-6 6"/>', 16)}</button>` : '');
function rowHTML(it, o = {}) {
  const n = S.notes[it.n], late = it.d && !it.done && it.d < today0() && it.k === 'task', txt = itemTxt(it);
  const when = o.day !== 'none' && it.d ? dayLabel(it.d, true) + (it.t ? ' · ' + it.t : '') : '';
  return `<div class="vi${swOf(it)}${it.done ? ' dn' : ''}${isNew(it)}" role="listitem" ${itemAt(it)} tabindex="0">${boxOf(it)}<span class="vtx">${o.day === 'none' && it.t ? `<em>${it.t}</em>` : ''}${txt}${it.amt && !txt.includes(esc(it.amt)) ? ` <b>${esc(it.amt)}</b>` : ''}${it.rep && !(it.gh && !it.done && it.k === 'task') ? `<i class="vr" title="${esc(repText(it.rep))}">${sv(REPI, 13)}</i>` : ''}${it.al && it.d ? `<i class="vr" title="${esc(LX('Aviso: ', 'Reminder: ') + leadsText(it.al))}">${sv(LEADI, 13)}</i>` : ''}</span>${o.note === false ? '' : `<span class="vnote">${esc(it.sec ? it.sec + ' · ' + titleOf(n) : titleOf(n))}</span>`}${o.day === 'none' ? '' : `<span class="vwhen${late ? ' late' : ''}">${esc(when)}</span>`}${laterBtn(it)}${it.k === 'money' ? '' : moreBtn()}</div>`;
}
// una lista muy larga se enseña por partes: con miles de tareas, Inicio sigue abriendo al momento
const restBtn = n => `<button class="vmore" data-vmore>${LX(`Ver ${n} más`, `Show ${n} more`)}</button>`;
const rows = (L, o) => `<div class="vlist2" role="list">${L.slice(0, VW.cap).map(x => rowHTML(x, o)).join('')}</div>${L.length > VW.cap ? restBtn(L.length - VW.cap) : ''}`;
const sec = (title, L, o = {}) => (L.length ? `<div class="vsec${o.cls ? ' ' + o.cls : ''}"><h2>${tr(title)}<span>${L.length}</span>${o.act || ''}</h2>${o.body || rows(L, o)}</div>` : '');
const lateSec = L => sec('Atrasadas', L, { cls: 'late', act: L.length > 1 ? `<button class="vall" data-allnow>${LX('Pasar todas a hoy', 'Move all to today')}</button>` : '' });
const byTime = (a, b) => (a.t || '99').localeCompare(b.t || '99'), byDay = (a, b) => a.d - b.d || byTime(a, b);
const empty = (ic, h, p, ex) => `<div class="vempty">${ic}<b>${tr(h)}</b><p>${tr(p)}</p>${ex ? `<code>${tr(ex)}</code>` : ''}</div>`;

/* ---------- apuntar desde aquí ---------- */
const dayIn = d => { const l = dayLabel(d); return Math.abs(Math.round((d - today0()) / DAY)) < 2 ? l.toLowerCase() : LX('el ' + l, l); };
const PLUS = '<path d="M12 5v14M5 12h14"/>';
const addHTML = (want, ph, day) => `<form class="qa" data-want="${want}"${day ? ` data-day="${day}"` : ''} autocomplete="off"><span class="qa-i" aria-hidden="true">${sv(PLUS, 18)}</span><input class="qa-f" id="qaf" type="text" maxlength="600" enterkeyhint="done" autocomplete="off" placeholder="${esc(ph)}" aria-label="${esc(ph)}"><span class="qa-w" hidden></span>${EXT.say ? `<button type="button" class="qa-m" data-say aria-label="${LX('Decirlo', 'Say it')}" title="${LX('Decirlo', 'Say it')}">${sv(EXT.say.ic, 18)}</button>` : ''}</form>`;
function addSeen(f) {
  const v = f.querySelector('.qa-f').value.trim(), ic = f.querySelector('.qa-i'), w = f.querySelector('.qa-w'), said = EXT.say?.on(), L = v ? things(v, said) : [], r = L.length ? readLine(L[0].x, +f.dataset.day || null, f.dataset.want, said) : null;
  ic.innerHTML = !r || L.length > 1 ? sv(PLUS, 18) : r.k === 'task' ? '<i class="qa-c"></i>' : r.k === 'idea' ? ICK.bulb : '<i class="vdot"></i>';
  const many = L.length > 1;
  let say = many ? LX(`${L.length} cosas`, `${L.length} things`) : r?.rep ? repText(r.rep) + ' · ' + dayLabel(r.d, true) + (r.t ? ' · ' + r.t : '') : r && r.d ? dayLabel(r.d, true) + (r.t ? ' · ' + r.t : '') : '';
  if (r?.al && say) say += ' · ' + leadsText(r.al, 1);
  w.hidden = !say;
  w.innerHTML = say ? `${many ? '' : r.rep ? ICK.rep : ICK.cal}<span>${esc(say)}</span>` : '';
}
function addNow(f, raw, said) {
  const i = f.querySelector('.qa-f'), r = capture(raw ?? i.value, { day: +f.dataset.day || null, want: f.dataset.want, said });
  if (!r) return null;
  i.value = '';
  const x = r.items[0], many = r.items.length > 1;
  VW.fresh = r.ids;
  if (VW.tab === 'cal' && x.d && !many && calMode() === 'month') { VW.day = x.d; VW.month = monthOf(x.d); }
  renderView();
  VW.fresh = null;
  vwEl.querySelector('.qa-f')?.focus({ preventScroll: true });
  vwEl.querySelector('.new')?.scrollIntoView({ block: 'nearest' });
  toast(many ? LX(`${r.items.length} cosas apuntadas`, `${r.items.length} things added`) : x.k === 'idea' ? LX('Idea apuntada', 'Idea saved') : x.rep ? repCap(x.rep) : x.d ? LX(`Apuntado para ${dayIn(x.d)}`, `Added for ${dayIn(x.d)}`) : LX(`Apuntado en «${titleOf(r.n)}»`, `Added to “${titleOf(r.n)}”`), { label: 'Deshacer', fn: () => { r.undo(); if (VW.open) renderView(); } });
  return r;
}

/* ---------- pestañas ---------- */
function todayHTML(items) {
  const t0 = today0(), end = addDays(t0, 7), open = items.filter(x => !x.done && x.d && (x.k === 'task' || x.k === 'event'));
  const late = open.filter(x => x.d < t0 && x.k === 'task').sort(byDay), today = open.filter(x => x.d === t0).sort(byTime), next = open.filter(x => x.d > t0 && x.d <= end).sort(byDay);
  const nod = items.filter(x => x.k === 'task' && !x.done && !x.d).length, money = items.filter(x => x.k === 'money'), R = readiness();
  const mins = R ? Math.max(1, Math.round((R.due * 9) / 60)) : 0;
  const review = R && R.due && uses('rev') ? `<button class="vrd" data-go="review">${IC.cards}<span><b>${R.due} ${tr(R.due === 1 ? 'tarjeta' : 'tarjetas')}</b><small>${tr('Para hoy')} · ${minsTxt(mins).toLowerCase()}${R.exam ? ' · ' + tr('Examen') + ': ' + esc(dayLabel(+startOf(R.exam), true)) : ''}</small></span><i>${tr('Repasar')}</i></button>` : '';
  const days = [...new Set(next.map(x => x.d))], nextBody = days.map(d => `<h3 class="vday">${esc(dayLabel(d))}</h3>${rows(next.filter(x => x.d === d), { day: 'none' })}`).join('');
  const rest = nod ? `<button class="vrd" data-go="tasks">${ICK.chk}<span><b>${nod} ${tr(nod === 1 ? 'tarea' : 'tareas')}</b><small>${tr('Sin fecha')}</small></span><i>${tr('Ver')}</i></button>` : '';
  const amounts = money.length ? `<details class="vdet"><summary>${sv('<path d="M9 6l6 6-6 6"/>', 14)}${tr('Importes anotados')}<span>${money.length}</span></summary>${rows(money.slice(0, 30))}</details>` : '';
  const exams = [...Array(8)].map((_, i) => sbExRow(addDays(t0, i), 1)).join('');
  const body = !late.length && !today.length && !next.length
    ? empty(ICK.sun, 'Nada con fecha estos días', 'Escribe arriba lo que tengas que hacer, o pon una fecha en cualquier nota: aparecerá aquí el día que toca.')
    : lateSec(late) + (today.length ? sec('Hoy', today, { day: 'none' }) : `<div class="vsec"><h2>${tr('Hoy')}</h2><p class="vnone">${tr('Nada para hoy.')}</p></div>`) + sec('Próximos 7 días', next, { body: nextBody });
  const date = `<p class="vdate">${esc(new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' }))}</p>`, foot = amounts ? `<div class="vfoot">${amounts}</div>` : '';
  const add = addHTML('', onPhone() ? LX('Dentista el jueves a las 5', 'Dentist on Thursday at 5') : LX('Añade algo: «Dentista el jueves a las 5»', 'Add something: “Dentist on Thursday at 5”'), t0);
  return `${date}<div class="${review || rest ? 'cgo tgo' : 'tgo'}"><div class="vadd">${add}</div><div class="vmain">${exams}${body}${foot}</div>${review || rest ? `<aside class="vaside">${review}${rest}</aside>` : ''}</div>`;
}

/* cuántas líneas caben en cada día según lo alta que sea la ventana */
function calFit(weeks) {
  const h = Math.max(104, Math.min(172, Math.floor((vwEl.clientHeight - 288) / weeks)));
  const w = (Math.min(1360, vwEl.clientWidth) - 56 - (innerWidth > 1180 ? 296 : 0)) / 7;
  return { h, k: Math.max(2, Math.floor((h - 34) / 20)), c: Math.max(6, (w - 24) / 6.3) };
}
// las líneas que sobran en un día son para los textos que no caben en una
function calLines(L, fit) {
  const got = L.map(() => 1);
  let left = fit.k - L.length;
  L.forEach((x, i) => { const more = Math.max(0, Math.min(left, 2, Math.ceil(stripInline(x.clean || x.text).length / fit.c) - 1)); got[i] += more; left -= more; });
  return got;
}
const segHTML = () => `<div class="sg cseg" role="group" aria-label="${LX('Ver por', 'View by')}">${[['month', LX('Mes', 'Month')], ['week', LX('Semana', 'Week')]].map(([k, l]) => `<button data-cv="${k}" aria-pressed="${calMode() === k}">${l}</button>`).join('')}</div>`;
const calHead = (title, a, b) => { const nav = (k, l, d) => `<button class="ib" data-cm="${k}" aria-label="${l}" title="${l}">${sv(d, 18)}</button>`; return `<div class="chd2"><h2>${esc(title)}</h2>${nav(-1, a, '<path d="M15 6l-6 6 6 6"/>')}<button class="btn sm" data-cm="0">${tr('Hoy')}</button>${nav(1, b, '<path d="M9 6l6 6-6 6"/>')}<span class="sp"></span>${segHTML()}</div>`; };
/* lo que se repite sale todos sus días: los que vienen y los que ya se hicieron */
function byDate(items) {
  const by = {}, put = x => (by[x.d] = by[x.d] || []).push(x), a = Math.min(VW.month, weekOf(VW.day)) - 8 * DAY, z = Math.max(VW.month, VW.day) + 46 * DAY;
  items.forEach(x => {
    if (!x.d || (x.k !== 'task' && x.k !== 'event')) return;
    put(x);
    if (!x.rep) return;
    const nx = x.nx || x.d;
    if (nx !== x.d && nx >= a && nx <= z) put({ ...x, d: nx, done: false, gh: 1 });
    (x.dh || []).forEach(d => { if (d >= a && d <= z && d !== x.d) put({ ...x, d, done: true, gh: 1 }); });
    repBetween(x.rep, nx, x.rd, a, z).forEach(d => put({ ...x, d, done: false, gh: 1 }));
  });
  return by;
}
const ariaDay = (d, L) => esc(new Date(d).toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' })) + (L.length ? ', ' + L.length : '');
const addDay = d => LX(`Añadir para ${dayIn(d)}`, `Add for ${dayIn(d)}`);
function monthHTML(items) {
  const m0 = new Date(VW.month), y = m0.getFullYear(), mo = m0.getMonth(), t0 = today0(), ws = S.settings.week === 0 ? 0 : 1, by = byDate(items);
  const lead = (new Date(y, mo, 1).getDay() + 7 - ws) % 7, dim = new Date(y, mo + 1, 0).getDate(), total = Math.ceil((lead + dim) / 7) * 7, fit = calFit(total / 7);
  const wd = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i - (ws ? 0 : 1)).toLocaleDateString(LOC(), { weekday: 'short' }).replace('.', ''));
  let cells = '';
  for (let i = 0; i < total; i++) {
    const d = new Date(y, mo, 1 - lead + i), k = +d, L = (by[k] || []).sort(byTime), late = k < t0 && L.some(x => x.k === 'task' && !x.done), show = L.length > fit.k ? fit.k - 1 : fit.k, ln = calLines(L.slice(0, show), L.length > show ? { ...fit, k: show } : fit);
    cells += `<button class="cd${d.getMonth() !== mo ? ' out' : ''}${k === t0 ? ' td' : ''}${k === VW.day ? ' sel' : ''}" data-day="${k}" tabindex="${k === VW.day ? 0 : -1}" aria-label="${ariaDay(k, L)}"><span class="cn">${d.getDate()}</span>${sbExams(k).map(f => `<span class="ce k-ex" data-sbj="${esc(f)}" style="--nc:${sbCol(f)}">${LX('Examen', 'Exam')}: ${esc(folderName(f))}</span>`).join('')}${L.slice(0, show).map((x, j) => `<span class="ce${ln[j] > 1 ? ' l' + ln[j] : ''} k-${x.k}${x.done ? ' dn' : ''}${x.k === 'task' && !x.done && k < t0 ? ' late' : ''}${isNew(x)}" ${itemAt(x)} title="${itemTxt(x)}${x.t ? ' · ' + x.t : ''}">${itemTxt(x)}</span>`).join('')}${L.length > show ? `<span class="cmore">+${L.length - show}</span>` : ''}${L.length ? `<span class="cdots">${L.slice(0, 3).map(x => `<i class="k-${x.k}${late ? ' late' : ''}"></i>`).join('')}</span>` : ''}</button>`;
  }
  const sel = (by[VW.day] || []).sort(byTime);
  return `${calHead(m0.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }), tr('Mes anterior'), tr('Mes siguiente'))}<div class="cgo"><div class="cal" style="--ch:${fit.h}px"><div class="cwd">${wd.map(x => `<span>${esc(x)}</span>`).join('')}</div><div class="cgrid" role="group">${cells}</div></div>
    <aside class="cday"><h2>${esc(dayLabel(VW.day))}</h2>${addHTML('cal', addDay(VW.day), VW.day)}${sbExRow(VW.day)}${sel.length ? rows(sel, { day: 'none' }) : `<p class="vnone">${tr('Nada este día.')}</p>`}</aside></div>`;
}
/* siete columnas con todo el texto: se marca, se abre y se arrastra a otro día */
function weekHTML(items) {
  const a = weekOf(VW.day), t0 = today0(), by = byDate(items), D = [...Array(7)].map((_, i) => addDays(a, i)), z = D[6], f = (d, o) => new Date(d).toLocaleDateString(LOC(), o);
  const same = new Date(a).getMonth() === new Date(z).getMonth(), title = LX(`${f(a, { day: 'numeric', ...(same ? {} : { month: 'long' }) })} – ${f(z, { day: 'numeric', month: 'long', year: 'numeric' })}`, same ? `${f(a, { day: 'numeric' })} – ${f(z, { day: 'numeric', month: 'long', year: 'numeric' })}` : `${f(a, { day: 'numeric', month: 'long' })} – ${f(z, { day: 'numeric', month: 'long', year: 'numeric' })}`);
  const col = d => {
    const L = (by[d] || []).sort((x, y) => !!x.done - !!y.done || byTime(x, y));
    return `<section class="wd${d === t0 ? ' td' : ''}${d === VW.day ? ' sel' : ''}${d < t0 ? ' past' : ''}" data-day="${d}" aria-label="${ariaDay(d, L)}"><button class="wh" data-wh="${d}" aria-label="${esc(addDay(d))}" title="${esc(addDay(d))}"><span>${esc(f(d, { weekday: 'short' }).replace('.', ''))}</span><b>${new Date(d).getDate()}</b>${sv(PLUS, 15)}</button><div class="wdl" role="list">${sbExRow(d)}${L.slice(0, VW.cap / 2).map(x => `<div class="vi wi${swOf(x)}${x.done ? ' dn' : ''}${x.k === 'task' && !x.done && d < t0 ? ' late' : ''}${isNew(x)}" role="listitem" ${itemAt(x)} tabindex="0" title="${esc(titleOf(S.notes[x.n]))}">${boxOf(x)}<span class="vtx">${x.t ? `<em>${x.t}</em>` : ''}${itemTxt(x)}</span>${moreBtn()}</div>`).join('')}${L.length > VW.cap / 2 ? restBtn(L.length - VW.cap / 2) : ''}</div></section>`;
  };
  return `${calHead(title, LX('Semana anterior', 'Previous week'), LX('Semana siguiente', 'Next week'))}${addHTML('cal', addDay(VW.day), VW.day)}<div class="wk">${D.map(col).join('')}</div>`;
}
const calHTML = items => (calMode() === 'week' ? weekHTML(items) : monthHTML(items));

function tasksHTML(items) {
  const ts = items.filter(x => x.k === 'task'), todo = ts.filter(x => !x.done), done = ts.filter(x => x.done).sort((a, b) => (S.notes[b.n]?.updated || 0) - (S.notes[a.n]?.updated || 0)), t0 = today0(), wk = addDays(t0, 7);
  const add = addHTML('task', LX('Añadir una tarea', 'Add a task'));
  if (!ts.length) return add + empty(ICK.chk, 'Aún no hay tareas', 'Escribe la primera arriba, o pon dos corchetes al empezar una línea en cualquier nota.', '[] Preparar la presentación');
  const d = todo.filter(x => x.d).sort(byDay), nod = todo.filter(x => !x.d), notes = [...new Set(nod.map(x => x.n))];
  const nb = notes.slice(0, VW.cap).map(id => `<button class="vday lk" data-open="${id}">${esc(titleOf(S.notes[id]))}</button>${rows(nod.filter(x => x.n === id), { note: false, day: 'none' })}`).join('') + (notes.length > VW.cap ? restBtn(notes.length - VW.cap) : '');
  return add + (todo.length ? lateSec(d.filter(x => x.d < t0)) + sec('Hoy', d.filter(x => x.d === t0), { day: 'none' }) + sec('Próximos 7 días', d.filter(x => x.d > t0 && x.d <= wk)) + sec('Más adelante', d.filter(x => x.d > wk)) + sec('Sin fecha', nod, { body: nb }) : `<div class="vsec"><p class="vnone">${tr('Sin tareas pendientes.')}</p></div>`)
    + (done.length ? `<div class="vfoot"><details class="vdet" data-det="done"${VW.done ? ' open' : ''}><summary>${sv('<path d="M9 6l6 6-6 6"/>', 14)}${tr('Hechas')}<span>${done.length}</span></summary>${rows(done.slice(0, 60))}</details></div>` : '');
}

function ideasHTML(items) {
  const L = items.filter(x => x.k === 'idea').sort((a, b) => (S.notes[b.n]?.updated || 0) - (S.notes[a.n]?.updated || 0)), add = addHTML('idea', LX('Apuntar una idea', 'Write down an idea'));
  if (!L.length) return add + empty(ICK.bulb, 'Aún no hay ideas', 'Apunta la primera arriba, o empieza una línea con «Idea:» en cualquier nota.', 'Idea: una receta para cada día');
  return `${add}<div class="igrid" role="list">${L.slice(0, VW.cap).map(x => `<div class="icard vi${isNew(x)}" role="listitem" ${itemAt(x)} tabindex="0"><p>${itemTxt(x)}</p><span class="vnote">${esc(titleOf(S.notes[x.n]))}</span>${moreBtn()}</div>`).join('')}</div>${L.length > VW.cap ? restBtn(L.length - VW.cap) : ''}`;
}

function renderView(anim) {
  const items = allItems(), n = { tasks: items.filter(x => x.k === 'task' && !x.done).length, ideas: items.filter(x => x.k === 'idea').length };
  // lo que se estaba escribiendo y dónde se estaba no se pierden al volver a dibujar
  const f = vwEl.querySelector('.qa-f'), a = document.activeElement, was = f && f.value && f.closest('.vwrap')?.dataset.tab === VW.tab ? f.value : '', onF = !!f && a === f, onRow = a?.closest?.('#vw .vi');
  const tabs = VT.filter(([k]) => (k === 'study' ? modeOf() === 'study' : uses('home') && (k !== 'ideas' || uses('ideas')))).map(([k, l]) => `<button role="tab" data-vt="${k}" aria-selected="${VW.tab === k}" tabindex="${VW.tab === k ? 0 : -1}">${tr(l)}${n[k] ? `<span>${n[k]}</span>` : ''}</button>`).join('');
  if (VW.f && !S.folders.includes(VW.f)) VW.f = '';
  const bk = VW.tab === 'books', own = VW.tab === 'study' && VW.f, body = { books: bkPage, study: () => (own ? sbPage(own) : studyHTML()), today: todayHTML, cal: calHTML, tasks: tasksHTML, ideas: ideasHTML }[VW.tab](items);
  vwEl.innerHTML = `<div class="vwrap v-${VW.tab}${own || bk || !uses('home') ? '' : hd0()}${anim ? ' vin' : ''}" data-tab="${VW.tab}">${own ? sbHead() : bk ? '' : `<h1>${simBack()}${modeOf() === 'study' ? LX('Estudio', 'Study') : simOn() ? LX('Agenda', 'Agenda') : tr('Inicio')}${onPhone() ? (simOn() ? '' : phFind() + phMore()) : ''}</h1>`}<div class="vbar"${own || bk || !uses('home') ? ' hidden' : ''}><div class="vtabs" role="tablist" aria-label="${tr('Inicio')}">${tabs}</div></div><div class="vbody">${body}</div></div>`;
  phPill('home');
  const g = vwEl.querySelector('.qa-f');
  if (g && was) { g.value = was; addSeen(g.form); }
  if (g && onF) g.focus({ preventScroll: true });
  else if (onRow) rowEl(onRow.dataset)?.focus({ preventScroll: true });
}
const rowEl = ({ n, b, r }) => [...vwEl.querySelectorAll('.vi')].find(x => x.dataset.n === n && x.dataset.b === b && x.dataset.r === r);

/* ---------- marcar, mover y borrar ---------- */
function toggleItem(nid, bid) {
  const n = S.notes[nid], b = n && n.blocks.find(x => x.id === bid);
  if (!b) return;
  const again = repDone(n, b);
  if (again) { if (nid === cur && !editing) renderNote(); renderSidebar(); return again; }
  const m = b.text.match(/^((?:[-*]\s)?)\[( |x|X)\]\s/);
  let done = true;
  if (m) { done = m[2] === ' '; b.text = b.text.replace(/^((?:[-*]\s)?)\[( |x|X)\]/, `$1[${done ? 'x' : ' '}]`); } else b.text = '- [x] ' + b.text.replace(/^[-*]\s/, '');
  stamp(n);
  DET.delete(nid);
  save();
  if (nid === cur && !editing) renderNote();
  renderSidebar();
  return done;
}
/* pasa una línea a otro día y lo cuenta, con vuelta atrás */
function reWhen(it, day) {
  const undo = moveItem(it, day);
  if (!undo) return;
  if (day && VW.tab === 'cal') VW.day = day;
  VW.fresh = [it.b];
  renderView();
  VW.fresh = null;
  toast(day ? LX(`Pasa a ${dayIn(day)}`.replace(' a el ', ' al '), `Moved to ${dayIn(day)}`) : LX('Sin fecha', 'No date'), { label: 'Deshacer', fn: () => { undo(); if (VW.open) renderView(); } });
}
function allToday() {
  const t0 = today0(), L = allItems().filter(x => x.k === 'task' && !x.done && x.d && x.d < t0), U = L.map(x => moveItem(x, t0)).filter(Boolean);
  renderView();
  toast(LX(`${U.length} tareas para hoy`, `${U.length} tasks for today`), { label: 'Deshacer', fn: () => { U.reverse().forEach(f => f()); if (VW.open) renderView(); } });
}
function itemMenu(row, at) {
  const it = itemOf(row);
  if (!it || it.k === 'money') return;
  const gh = +row.dataset.gh || 0;
  const spot = () => at || row.querySelector('[data-more]') || row, t0 = today0(), tm = addDays(t0, 1), mon = addDays(t0, (8 - new Date(t0).getDay()) % 7 || 7), L = [], go = (label, d, ic) => L.push({ label, ic: PI[ic], fn: () => reWhen(it, d) });
  const rN = S.notes[it.n], rB = rN?.blocks.find(x => x.id === it.b), again = (r, d) => { repPick(rN, rB, r, d); if (VW.open) renderView(); };
  if (it.rep && (gh || it.k === 'event')) L.push({ label: LX('Cambiar cuándo se repite…', 'Change when it repeats…'), ic: REPI, fn: () => setTimeout(() => dayPick(spot(), it.nx || it.d, () => 0, { rep: { now: it.rep, set: again, only: 1 } }), 0) });
  else if (it.k === 'task' || it.k === 'event') {
    if (it.d !== t0) go(LX('Pasar a hoy', 'Move to today'), t0, 'sun');
    if (it.d !== tm) go(LX('Pasar a mañana', 'Move to tomorrow'), tm, 'next');
    if (it.d !== mon && mon !== tm) go(LX('Pasar al lunes que viene', 'Move to next Monday'), mon, 'week');
    L.push({ label: LX('Elegir otro día…', 'Choose another day…'), ic: PI.cal, fn: () => setTimeout(() => dayPick(spot(), it.nx || it.d, d => reWhen(it, d), { clear: it.rep || it.tbl || it.inh || !it.d ? '' : LX('Quitar la fecha', 'Remove the date'), rep: it.tbl ? null : { now: it.rep, dh: it.dh, set: again }, lead: leadCan(it) ? leadOpts(it) : null }), 0) });
    if (it.k === 'task' && !it.tbl) L.push({ label: it.rep ? LX('Cambiar cuándo se repite…', 'Change when it repeats…') : LX('Repetir…', 'Repeat…'), ic: REPI, fn: () => setTimeout(() => dayPick(spot(), it.nx || it.d, () => 0, { rep: { now: it.rep, set: again, only: 1 } }), 0) });
    if (leadCan(it)) L.push({ label: LX('Avisarme…', 'Remind me…'), n: leadsText(it.al || (leadStd(it, EXT.lead()).u === 'no' ? [] : [leadStd(it, EXT.lead())]), 1), ic: LEADI, fn: () => setTimeout(() => leadAsk(it, spot()), 0) });
    if (it.d && !it.tbl && !it.inh && !it.rep) go(LX('Quitar la fecha', 'Remove the date'), null, 'x');
  } else if (it.k === 'idea') {
    L.push({ label: LX('Convertir en tarea', 'Turn into a task'), ic: PI.task, fn: () => {
      const n = S.notes[it.n], b = n.blocks.find(x => x.id === it.b), old = b.text, put = t => { b.text = t; stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); renderSidebar(); if (VW.open) renderView(); };
      put('- [ ] ' + old.replace(PREF, '').replace(/^(idea|💡)\s*[:\-–]\s*/i, '').replace(/^\p{Ll}/u, c => c.toUpperCase()));
      toast(LX('Ahora es una tarea', 'Now it is a task'), { label: 'Deshacer', fn: () => put(old) });
    } });
  }
  const see = { sep: !onPhone(), label: LX('Abrir la nota', 'Open the note'), ic: PI.notes, fn: () => openItem(row.dataset) };
  if (onPhone()) L.unshift({ head: stripInline(it.clean || it.text), sub: titleOf(S.notes[it.n]) }, see); else L.push(see);
  if (!it.tbl) L.push({ label: LX('Eliminar', 'Delete'), danger: 1, sep: onPhone(), ic: PI.bin, fn: () => { const undo = dropItem(it); if (!undo) return; renderView(); toast(LX('Eliminado', 'Deleted'), { label: 'Deshacer', fn: () => { undo(); if (VW.open) renderView(); } }); } });
  row.focus({ preventScroll: true });
  popMenu(spot(), L);
}
/* ---------- con cuánto tiempo se avisa ---------- */
const leadCan = it => !!(EXT.lead && it.d && (it.k === 'task' || it.k === 'event') && !it.done);
function leadOpts(it) {
  return { now: it.al || null, def: leadStd(it, EXT.lead()), timed: !!it.t, set: L => {
    const undo = leadSet(it, L);
    if (!undo) return;
    if (VW.open) renderView();
    const std = leadStd(it, EXT.lead()), now = L || (std.u === 'no' ? [] : [std]);
    toast(now.length ? LX(`Aviso: ${it.t || now[0].n ? leadsText(now) : 'ese mismo día'}`, `Reminder: ${it.t || now[0].n ? leadsText(now) : 'on the day itself'}`) : LX('Sin aviso', 'No reminder'), { label: 'Deshacer', fn: () => { undo(); if (VW.open) renderView(); } });
  } };
}
const leadAsk = (it, at) => dayPick(at, it.d, () => 0, { lead: { ...leadOpts(it), only: 1 } });
function openItem({ n: nid, b: bid, r }) {
  openNote(nid, { block: bid });
  setTimeout(() => {
    const n = S.notes[cur];
    if (!n || !n.blocks.some(x => x.id === bid)) return;
    if (!r) return onPhone() ? 0 : editBlock(bid, 'end');
    const el = blockEl(bid)?.querySelector(`tr[data-r="${r}"],.bd-k[data-r="${r}"]`);
    if (el?.matches('.bd-k')) bdShow(n.blocks.find(x => x.id === bid), el.closest('.bd-c').dataset.k, false);
    if (el) { el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
  }, 60);
}
/* una vez pasada, vista en el calendario: quitar la marca es que aquel día no se hizo */
function ghTick(row) {
  const n = S.notes[row.dataset.n], b = n?.blocks.find(x => x.id === row.dataset.b), d = +row.dataset.gh;
  if (!b?.dh?.includes(d)) return;
  if (d === b.dh.at(-1) && b.pv) { b.nx = b.pv; delete b.pv; } // era la última: le vuelve a tocar
  b.dh = b.dh.filter(x => x !== d);
  stamp(n);
  DET.delete(n.id);
  save();
  renderView();
}
/* se ha elegido cada cuánto se repite, o que ya no */
function repPick(n, b, r, d) {
  const undo = repSet(n, b, r, d);
  toast(r ? repCap(r) : LX('Ya no se repite', 'It no longer repeats'), { label: 'Deshacer', fn: () => { undo(); if (VW.open) renderView(); } });
}
/* desde la nota: se elige cada cuánto y se sigue escribiendo; en una línea vacía, delante de «cada lunes» */
function repWrite(id, r, d) {
  const n = S.notes[cur], b = n?.blocks.find(x => x.id === id);
  if (!b) return;
  repPick(n, b, r, d);
  const h = (b.text.match(PREF) || [''])[0];
  if (r && b.text.slice(h.length) === repText(r)) { b.text = h + ' ' + repText(r); touch(); renderNote(); editBlock(id, h.length); } else editBlock(id, 'end');
}
function repAsk(id) {
  const n = S.notes[cur], b = n?.blocks.find(x => x.id === id);
  if (!b || n.blocks[0] === b) return;
  dayPick(blockEl(id), itemFor(n, b, n.blocks.indexOf(b))?.d || null, () => 0, { rep: { now: repOf(b), only: 1, set: (r, d) => repWrite(id, r, d) } });
}
/* en la nota: se marca y se queda marcada, con el día en que vuelve al lado */
function repTick(n, b, el) {
  const r = repDone(n, b);
  if (!r) return false;
  if (r.wait) { repToast(r); return true; }
  const t = el?.querySelector('textarea'), x = el?.querySelector('.cb');
  x?.classList.toggle('on', r.on);
  x?.setAttribute('aria-checked', r.on);
  (t || el?.querySelector('.c'))?.classList.toggle('done', r.on);
  if (!t) setTimeout(() => {
    const i = n.blocks.indexOf(b), e = blockEl(b.id);
    if (S?.notes[cur] !== n || i < 0 || !e || e.querySelector('textarea')) return;
    e.outerHTML = blockHTML(n, b, i, layout(n)[i]);
    blockEl(b.id)?.classList.add('rep-in');
  }, RM() ? 0 : 260);
  refreshCharts();
  renderSidebar();
  return true;
}
function tickRow(row, ck) {
  let undo = () => toggleItem(row.dataset.n, row.dataset.b), done;
  if (row.dataset.gh) return ghTick(row);
  if (row.dataset.r) { const x = toggleRow(row.dataset.n, row.dataset.b, +row.dataset.r); if (!x) return; done = x.done; undo = x.undo; } else done = undo();
  if (done?.wait) return repToast(done);
  if (done && done.on === false) done = false;
  const stays = VW.tab === 'cal'; // un día enseña también lo que ya está hecho: la línea no se mueve
  row.classList.add(...(stays ? ['tk'] : [done ? 'going' : 'back']));
  ck.classList.toggle('on', done);
  const again = done && done.next ? done : null;
  done = !!done;
  if (again) repToast(again, () => { const n = S.notes[row.dataset.n]; if (n.id === cur && !editing) renderNote(); renderSidebar(); if (VW.open) renderView(); });
  else toast(done ? 'Tarea completada' : 'Tarea pendiente', { label: 'Deshacer', fn: () => { undo(); renderView(); } });
  if (stays) {
    row.classList.toggle('dn', done);
    ck.setAttribute('aria-checked', done);
    ck.setAttribute('aria-label', tr(done ? 'Tarea pendiente' : 'Tarea completada'));
    if (calMode() === 'week') return; // en la semana, la línea se queda donde está hasta volver a entrar
    const day = vwEl.querySelector('.cday'), wrap = vwEl.querySelector('.vwrap');
    renderView();
    vwEl.querySelector('.cday').replaceWith(day); // la misma línea, para que se vea dibujar la marca
    vwEl.querySelector('.vwrap').className = wrap.className.replace(' vin', '');
    return;
  }
  const nk = (row.nextElementSibling || row.previousElementSibling)?.dataset.b;
  setTimeout(() => { renderView(); const f = nk && vwEl.querySelector(`.vi[data-b="${nk}"]`); if (f && document.activeElement === document.body) f.focus({ preventScroll: true }); }, RM() ? 0 : 420);
}
const vtGo = (k, focus = true) => { VW.tab = k; VW.f = ''; VW.cap = 120; renderView(); if (focus) vwEl.querySelector(`[data-vt="${k}"]`)?.focus({ preventScroll: true }); };
function selDay(d, focus) {
  VW.day = +d;
  if (calMode() === 'week' || monthOf(VW.day) !== VW.month) VW.month = monthOf(VW.day);
  renderView();
  if (focus === 'add') vwEl.querySelector('.qa-f')?.focus({ preventScroll: true });
  else if (focus !== false) vwEl.querySelector(`.cd[data-day="${VW.day}"]`)?.focus({ preventScroll: true });
}
vwEl.addEventListener('click', e => {
  const t = e.target, q = s => t.closest(s);
  if (q('[data-vt]')) return vtGo(q('[data-vt]').dataset.vt);
  if (q('[data-go=tasks]')) { vtGo('tasks'); vwEl.scrollTop = 0; return; }
  if (q('[data-go=review]')) { closeView(true); startReview('queue'); return; }
  if (q('[data-allnow]')) return allToday();
  if (q('[data-vmore]')) { VW.cap += 600; const y = vwEl.scrollTop; renderView(); vwEl.scrollTop = y; return; }
  if (q('[data-open]')) { const id = q('[data-open]').dataset.open; closeView(true); openNote(id); return; }
  if (q('[data-say]')) { q('.qa').querySelector('.qa-f').focus({ preventScroll: true }); EXT.say.go(); return; }
  if (q('.qa')) { if (!q('.qa-f')) q('.qa').querySelector('.qa-f').focus(); return; }
  if (q('[data-cv]')) { S.settings.cal = q('[data-cv]').dataset.cv; save(); renderView(); vwEl.querySelector(`[data-cv="${S.settings.cal}"]`)?.focus({ preventScroll: true }); return; }
  const cm = q('[data-cm]');
  if (cm) {
    const k = +cm.dataset.cm, d = new Date(VW.month);
    if (!k) { VW.month = monthOf(Date.now()); VW.day = today0(); }
    else if (calMode() === 'week') { VW.day = addDays(VW.day, k * 7); VW.month = monthOf(VW.day); }
    else VW.month = +new Date(d.getFullYear(), d.getMonth() + k, 1);
    renderView();
    vwEl.querySelector(`[data-cm="${k}"]`)?.focus();
    return;
  }
  if (q('[data-wh]')) return selDay(q('[data-wh]').dataset.wh, 'add');
  if (q('[data-more]')) return itemMenu(q('.vi'));
  const row = q('.vi');
  if (row && q('.vck')) return tickRow(row, q('.vck'));
  if (row) return onPhone() && !/k-money/.test(row.innerHTML) ? itemMenu(row) : openItem(row.dataset);
  if (q('.cd')) return selDay(q('.cd').dataset.day);
  if (q('.wd')) selDay(q('.wd').dataset.day, 'add');
});
vwEl.addEventListener('dblclick', e => { if (e.target.closest('.cd')) vwEl.querySelector('.qa-f')?.focus({ preventScroll: true }); });
vwEl.addEventListener('contextmenu', e => {
  const x = e.target.closest('.vi,.ce[data-n]');
  if (!x) return;
  e.preventDefault();
  buzz('hold');
  itemMenu(x, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : null);
});
vwEl.addEventListener('submit', e => { e.preventDefault(); addNow(e.target); });
vwEl.addEventListener('input', e => { if (e.target.matches('.qa-f')) addSeen(e.target.form); });
vwEl.addEventListener('paste', e => {
  if (!e.target.matches('.qa-f')) return;
  const t = e.clipboardData?.getData('text/plain') || '';
  if (!/\S\s*\n\s*\S/.test(t)) return;
  e.preventDefault();
  addNow(e.target.form, e.target.value + t);
});
vwEl.addEventListener('toggle', e => { if (e.target.dataset?.det === 'done') VW.done = e.target.open; }, true);
vwEl.addEventListener('keydown', e => {
  const t = e.target, stop = () => e.preventDefault(), inF = t.matches('.qa-f');
  if (inF && e.key === 'Escape' && t.value) { stop(); e.stopPropagation(); t.value = ''; addSeen(t.form); return; }
  if (e.key === 'Escape') { stop(); e.stopPropagation(); closeView(); return; }
  if (inF) {
    if (e.key === 'ArrowDown') { const f = vwEl.querySelector('.vbody .vi'); if (f) { stop(); f.focus(); } }
    if (e.key === 'ArrowUp') { stop(); vwEl.querySelector('.vtabs [aria-selected=true]')?.focus(); }
    return;
  }
  if (t.closest('.vtabs')) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { stop(); const i = VT.findIndex(x => x[0] === VW.tab); vtGo(VT[(i + (e.key === 'ArrowRight' ? 1 : -1) + VT.length) % VT.length][0]); return; }
    if (e.key === 'ArrowDown') { stop(); (VW.tab === 'cal' && calMode() === 'month' ? vwEl.querySelector('.cd.sel') : vwEl.querySelector('.vbody .qa-f, .vbody .vi, .vbody button'))?.focus(); return; }
  }
  if (t.matches('.cd')) {
    const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (k) { stop(); selDay(addDays(VW.day, k)); return; }
    if (e.key === 'PageDown' || e.key === 'PageUp') { stop(); const d = new Date(VW.day); d.setMonth(d.getMonth() + (e.key === 'PageDown' ? 1 : -1)); selDay(+startOf(d)); return; }
    if (e.key === 'Enter') { stop(); (vwEl.querySelector('.cday .vi') || vwEl.querySelector('.qa-f'))?.focus(); return; }
  }
  if (t.matches('.vi')) {
    const all = [...vwEl.querySelectorAll('.vi')].filter(x => x.offsetParent), i = all.indexOf(t);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); (all[i + (e.key === 'ArrowDown' ? 1 : -1)] || (i === 0 ? vwEl.querySelector('.qa-f') : null))?.focus(); return; }
    if (e.key === ' ') { stop(); t.querySelector('.vck')?.click(); return; }
    if (e.key === 'Enter') { stop(); openItem(t.dataset); return; }
    if (e.key === 'Delete') { stop(); const undo = dropItem(itemOf(t) || {}); if (undo) { (all[i + 1] || all[i - 1])?.focus(); renderView(); toast(LX('Eliminado', 'Deleted'), { label: 'Deshacer', fn: () => { undo(); if (VW.open) renderView(); } }); } return; }
  }
  // en Inicio basta con ponerse a escribir
  if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !t.matches('input,select,textarea')) vwEl.querySelector('.qa-f')?.focus({ preventScroll: true });
});

/* ---------- arrastrar a otro día ---------- */
let DGI = null;
const dgEnd = () => { DGI?.gh?.remove(); vwEl.querySelector('.drop')?.classList.remove('drop'); DGI?.el.classList.remove('lifted'); document.body.classList.remove('vdrag'); DGI = null; };
vwEl.addEventListener('pointerdown', e => {
  const el = e.target.closest('.ce[data-n],.wi');
  if (el && !el.dataset.gh && !e.button && e.pointerType !== 'touch' && !e.target.closest('.vck,.vdt')) DGI = { el, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  const g = DGI;
  if (!g) return;
  if (!g.gh) {
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
    g.it = itemOf(g.el);
    if (!g.it) { DGI = null; return; }
    g.gh = document.createElement('div');
    g.gh.className = 'vgh';
    g.gh.innerHTML = `<i class="k-${g.it.k}"></i>${itemTxt(g.it)}`;
    document.body.append(g.gh);
    document.body.classList.add('vdrag');
    g.el.classList.add('lifted');
    getSelection()?.removeAllRanges();
  }
  g.gh.style.translate = `${Math.min(e.clientX + 10, innerWidth - g.gh.offsetWidth - 8)}px ${e.clientY + 8}px`;
  const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('#vw [data-day]'), o = vwEl.querySelector('.drop');
  if (o !== c) { o?.classList.remove('drop'); if (c?.matches('.cd,.wd')) c.classList.add('drop'); }
});
addEventListener('pointerup', () => {
  const g = DGI, c = vwEl.querySelector('.drop');
  if (!g) return;
  const it = g.it, on = !!g.gh;
  dgEnd();
  if (!on) return;
  const eat = e => { e.stopPropagation(); e.preventDefault(); }; // soltar no es hacer clic
  const stop = () => { removeEventListener('click', eat, true); removeEventListener('pointerdown', stop, true); };
  addEventListener('click', eat, true);
  addEventListener('pointerdown', stop, true);
  setTimeout(stop, 60);
  if (c && +c.dataset.day !== it.d) reWhen(it, +c.dataset.day);
});
addEventListener('pointercancel', dgEnd);
addEventListener('keydown', e => { if (e.key === 'Escape' && DGI?.gh) { e.preventDefault(); e.stopPropagation(); dgEnd(); } }, true);
let vwRz;
addEventListener('resize', () => { if (!VW.open || VW.tab !== 'cal') return; clearTimeout(vwRz); vwRz = setTimeout(() => { if (VW.open && VW.tab === 'cal' && !DGI) renderView(); }, 160); });

/* Kerno se queda abierto días enteros: a medianoche, o al volver a él por la mañana, lo que se ve pasa al día nuevo */
let DAYIS = today0();
function newDay() {
  const t = today0(), was = DAYIS;
  if (!S || t === was || DGI) return;
  DAYIS = t;
  if (VW.day === was) { if (VW.month === monthOf(was)) VW.month = monthOf(t); VW.day = t; }
  findItems(() => {
    if (!editing) mode === 'write' && !VW.open ? renderNote() : refreshView();
    renderSidebar();
    if (document.body.classList.contains('lp-open')) renderList();
  });
}
setInterval(newDay, 20000);
addEventListener('focus', newDay);
document.addEventListener('visibilitychange', newDay);
