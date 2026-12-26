/* ---------- el vistazo ----------
   Al mantener pulsada una nota se ve lo que importa de ella ahora, no sus primeras líneas: lo que toca hoy, sus cifras,
   lo que queda por hacer, lo que hay que repasar o sus frases clave. Todo sale de reglas, al momento y sin IA.
   Las casillas se marcan aquí mismo; tocar cualquier otra cosa abre la nota justo por ahí. */
let PK = null; // {id, keep, ans}: la nota, las líneas que ya se enseñan (al marcarlas no se van) y si se ve la respuesta
const PK_HELP = /^(como funciona|how it works)\b/;
const pkBox = (on, at, l) => `<button class="vck${on ? ' on' : ''}" ${at} role="checkbox" aria-checked="${!!on}" aria-label="${esc(l)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l2.9 2.9 5.9-6.6"/></svg></button>`;
const pkRow = (go, box, a, b = '', cls = '') => `<div class="pk-r${cls}" data-pk-go="${go}">${box}<span>${a}</span>${b ? `<small>${b}</small>` : ''}</div>`;
const pkSec = (h, body, n = '') => `<section>${h ? `<h4>${esc(h)}${n ? `<i>${n}</i>` : ''}</h4>` : ''}${body}</section>`;
/* el día como se diría de palabra: mañana, domingo, 3 ene */
const pkDay = x => { const k = Math.round((x.d - today0()) / DAY), d = new Date(x.d), o = k > 1 && k < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short', ...(Math.abs(k) > 300 ? { year: 'numeric' } : {}) }; return (Math.abs(k) < 2 ? dayLabel(x.d) : d.toLocaleDateString(LOC(), o)) + (x.t ? ' · ' + x.t : ''); };
/* cada bloque con el apartado en el que está; lo que explica cómo se usa la nota no cuenta */
function pkBlocks(n) {
  let sec = null, help = false, base = 0;
  return n.blocks.map((b, i) => {
    const t = infoOf(b, i), hd = /^h[1-3]$/.test(t.type) || (b.toggle && t.type !== 'title');
    if (help && !hd && (b.indent || 0) < base) help = false;
    if (hd) { sec = { t: stripInline(t.content ?? b.text).trim(), id: b.id }; help = PK_HELP.test(nrm(sec.t)); base = (b.indent || 0) + 1; }
    return { b, i, t, sec, hd, help };
  }).slice(1).filter(x => !x.help);
}
/* las tablas que hablan de hoy: el menú, el horario y los hábitos de la semana */
function pkToday(n, B) {
  const t0 = today0(), now = new Date(), day = nrm(now.toLocaleDateString(LOC(), { weekday: 'long' }));
  for (const { b, sec } of B.filter(x => isTbl(x.b))) {
    const { rows, ct } = tblData(b), H = rows[0].map(h => stripInline(h).trim()), L = dayLetters();
    // hábitos: una columna por día, con casillas
    const c0 = H.findIndex((h, c) => ct[c] === 'check' && L.every((l, k) => H[c + k] === l));
    if (c0 > 0 && (!n.per || +perStart(n) === +weekStart())) {
      const c = c0 + Math.round((t0 - +weekStart()) / DAY), R = rows.map((r, k) => k).slice(1).filter(k => stripInline(rows[k][0] || '').trim() && !TOTR(rows[k]));
      if (R.length) return pkSec(tr('Hoy'), `<div class="pk-2">${R.slice(0, 8).map(k => pkRow(b.id, pkBox(checkOn(rows[k][c]), `data-pk-cell="${b.id}:${k}:${c}"`, stripInline(rows[k][0])), esc(stripInline(rows[k][0])), '', checkOn(rows[k][c]) ? ' dn' : '')).join('')}</div>`, `${R.filter(k => checkOn(rows[k][c])).length}/${R.length}`);
    }
    // horario: una columna por día de la semana
    const cd = H.findIndex((h, c) => c && nrm(h) === day);
    if (cd > 0) {
      const R = rows.slice(1).filter(r => stripInline(r[cd] || '').trim());
      if (R.length) return pkSec(tr('Hoy'), `<div class="pk-h" data-pk-go="${b.id}">${R.slice(0, 8).map(r => `<span><em>${esc(stripInline(r[0]))}</em> ${esc(stripInline(r[cd]))}</span>`).join('')}</div>`);
      continue;
    }
    // un día por fila, como el menú: hoy, o el siguiente si hoy no hay nada
    const dc = ct.indexOf('date');
    if (dc < 0 || agendaOn(b, ct) || ct.includes('money')) continue;
    const at = r => { const d = parseDateStr(r[dc]); return d ? +startOf(d) : 0; }, R = rows.slice(1).filter(r => at(r) >= t0 && at(r) <= addDays(t0, 6) && r.some((x, c) => c !== dc && x.trim())).sort((x, y) => at(x) - at(y));
    if (!R.length || rows.length < 4) continue;
    return pkSec(dayLabel(at(R[0])), H.map((h, c) => (c === dc || !(R[0][c] || '').trim() ? '' : pkRow(b.id, `<em>${esc(h)}</em>`, esc(stripInline(R[0][c]))))).join(''), sec ? esc(sec.t) : '');
  }
  return '';
}
/* las cifras de la nota, ya calculadas */
function pkFigs(n, B) {
  for (const { b } of B) {
    if (!CHRE.test(b.text)) continue;
    const s = chartSpec(parseCode(b.text).body);
    if (s.type !== 'kpi' || !s.figs?.length) continue;
    const F = figList(n, s).filter(x => x.v != null && isFinite(x.v)).slice(0, 3);
    if (F.length) return `<section class="pk-f" data-pk-go="${b.id}">${F.map(x => { const g = x.g?.v, p = g ? Math.max(0, Math.min(100, (x.v / g) * 100)) : null; return `<div><small>${esc(x.l)}</small><b>${esc(figFmt(x))}</b>${p == null ? '' : `<u><i style="width:${p}%"></i></u>`}</div>`; }).join('')}</section>`;
  }
  return '';
}
/* lo que queda: primero lo atrasado, luego hoy, lo que viene y lo que no tiene día */
function pkTodo(n, B) {
  const t0 = today0(), ok = new Set(B.map(x => x.b.id)), key = x => x.b + (x.tbl ? ':' + x.r : ''), L = [], T = [];
  const I = noteItems(n).slice(), had = new Set(I.map(x => x.b));
  // las casillas que Kerno no organiza (los pasos de la guía, o si está apagado) también cuentan
  B.forEach(({ b, t }) => { if (t.type === 'task' && !had.has(b.id)) I.push({ n: n.id, b: b.id, k: 'task', done: t.checked, text: t.content, clean: t.content }); });
  for (const x of I) {
    if (!ok.has(x.b) || !/^(task|event)$/.test(x.k) || !itemTxt(x).trim()) continue;
    if (x.k === 'task') { T.push(x); if (!x.done || PK.keep?.has(key(x))) L.push(x); } else if (x.d >= t0) L.push(x);
  }
  const rank = x => (!x.d ? 3e15 : x.d), all = L.sort((a, b) => rank(a) - rank(b) || (a.t || '99').localeCompare(b.t || '99'));
  // y las listas con casilla que no llevan fecha, como la de la compra
  const lists = B.filter(x => isTbl(x.b) && !agendaOn(x.b, tblData(x.b).ct) && tblData(x.b).ct.filter(c => c === 'check').length === 1).map(x => {
    const { rows, ct } = tblData(x.b), R = rows.map((r, k) => k).slice(1).filter(k => stripInline(rows[k][0] || '').trim() && !TOTR(rows[k])), c = ct.indexOf('check');
    return { ...x, rows, c, R, left: R.filter(k => !checkOn(rows[k][c])), show: R.filter(k => !checkOn(rows[k][c]) || PK.keep?.has(x.b.id + ':' + k)) };
  }).filter(x => x.show.length && x.c > 0);
  const keep = new Set(), late = all.filter(x => x.k === 'task' && !x.done && x.d && x.d < t0).length, todo = T.filter(x => !x.done).length;
  let h = '';
  const pick = PK.keep ? all.filter(x => PK.keep.has(key(x))) : all.slice(0, 4);
  if (pick.length) {
    pick.forEach(x => keep.add(key(x)));
    const more = all.filter(x => !x.done).length - pick.filter(x => !x.done).length, only = pick.every(x => x.k === 'event');
    h += pkSec(only ? LX('Próximo', 'Coming up') : LX('Por hacer', 'To do'), pick.map(x => pkRow(x.b, x.k === 'task' ? pkBox(x.done, `data-pk-tick="${key(x)}"`, stripInline(x.clean || x.text)) : '<i class="vdot"></i>', itemTxt(x), x.d && !x.done ? esc(pkDay(x)) : '', (x.done ? ' dn' : '') + (x.k === 'task' && !x.done && x.d && x.d < t0 ? ' late' : ''))).join('') + (more > 0 ? `<p>${LX(`y ${more} más`, `and ${more} more`)}</p>` : ''), late ? `<em>${late === 1 ? LX('1 atrasada', '1 overdue') : LX(`${late} atrasadas`, `${late} overdue`)}</em>` : T.length > 1 && !only ? LX(`${T.length - todo} de ${T.length} hechas`, `${T.length - todo} of ${T.length} done`) : '');
  }
  for (const x of lists.slice(0, pick.length ? 1 : 2)) {
    const show = PK.keep ? x.show.filter(k => PK.keep.has(x.b.id + ':' + k)) : x.show.slice(0, 6);
    show.forEach(k => keep.add(x.b.id + ':' + k));
    if (show.length) h += pkSec(x.sec?.t || tr('Tabla'), `<div class="pk-2">${show.map(k => { const on = checkOn(x.rows[k][x.c]), l = stripInline(x.rows[k][0]); return pkRow(x.b.id, pkBox(on, `data-pk-cell="${x.b.id}:${k}:${x.c}"`, l), esc(l), '', on ? ' dn' : ''); }).join('')}</div>${x.show.length > show.length ? `<p>${LX(`y ${x.show.length - show.length} más`, `and ${x.show.length - show.length} more`)}</p>` : ''}`, x.left.length ? LX(`${x.left.length === 1 ? 'falta' : 'faltan'} ${x.left.length}`, `${x.left.length} left`) : LX('todo listo', 'all done'));
  }
  PK.keep = PK.keep || keep;
  return h;
}
/* lo que está a medias en una tabla: el libro que se lee, el proyecto en marcha */
function pkDoing(n, B) {
  for (const { b } of B.filter(x => isTbl(x.b))) {
    const { rows, ct } = tblData(b), s = ct.indexOf('status');
    if (s < 1 || agendaOn(b, ct)) continue;
    const R = rows.slice(1).filter(r => chSemK(r[s]) === 1 && r[0].trim());
    if (R.length) { const c = ct.findIndex((t, k) => k && k !== s && /^(text|select)$/.test(t)); return pkSec(stripInline(R[0][s]), R.slice(0, 3).map(r => pkRow(b.id, '', esc(stripInline(r[0])), c > 0 ? esc(stripInline(r[c] || '')) : '')).join('')); }
  }
  return '';
}
/* repaso: cuántas tocan hoy y una para probarse ahora mismo */
function pkCards(n) {
  const C = cardsOf(n), due = C.filter(isDue), c = due[0] || C[0];
  if (!c) return '';
  const q = c.kind === 'qa' ? inline(c.q) : clozeHTML(c.text, c.idx, PK.ans);
  return pkSec(LX('¿Te acuerdas?', 'Do you remember?'), `<button class="pk-q" data-pk-ans aria-expanded="${!!PK.ans}"><b>${q}</b>${PK.ans ? (c.kind === 'qa' ? `<span>${c.multi ? multiAns(c) : inline(c.a)}</span>` : '') : `<small>${LX('Toca para ver la respuesta', 'Tap to see the answer')}</small>`}</button>`, due.length ? LX(`${due.length} para hoy`, `${due.length} for today`) : LX('al día', 'up to date'));
}
/* las frases que cuentan algo: las destacadas, los acuerdos, y las que llevan fechas, importes o números */
function pkText(n, B, room) {
  const used = new Set([...cardsOf(n).map(c => c.block), ...[...PK.keep].map(k => k.split(':')[0]), ...noteItems(n).filter(x => x.k === 'task').map(x => x.b)]);
  const L = B.filter(({ b, t, hd }) => !hd && /^(p|quote|call|callout|ul|ol|li|bullet|num|text)/.test(t.type || 'p') && !used.has(b.id)).map(x => {
    const raw = (x.t.content ?? x.b.text).trim(), s = stripInline(raw).trim();
    if (s.length < 3 || /^(#[\p{L}\d_/-]+\s*)+$/u.test(s)) return null;
    const k = nrm(s), p = (/^(quote|call)/.test(x.t.type) ? 3 : 0) + (/\*\*|==/.test(raw) ? 3 : 0) + (/^(importante|ojo|acuerdo|conclusion|decision|resumen|objetivo|clave|recuerda|nota|important|agreed|agreement|conclusion|summary|goal|key|remember|note)\b/.test(k) ? 4 : 0) + (/\d/.test(k) ? 1 : 0) + (/[€$£%]/.test(k) ? 1 : 0) + (/^(p|text)/.test(x.t.type || 'p') ? 1 : 0) + (s.length > 24 && s.length < 220 ? 1 : 0);
    return { ...x, raw, p };
  }).filter(Boolean);
  if (!L.length || room < 1) return '';
  if (/^p$/.test(L[0].t.type)) L[0].p += 3; // la primera frase suele decir de qué va
  const good = room > 3 ? L : L.filter(x => x.p > 1), top = good.length <= room + 1 ? good : [...good].sort((a, b) => b.p - a.p || a.i - b.i).slice(0, room).sort((a, b) => a.i - b.i);
  if (!top.length) return '';
  return pkSec(top.length < L.length ? LX('Lo esencial', 'The essentials') : '', top.map(x => `<div class="pk-t${/^(quote|call)/.test(x.t.type) ? ' q' : ''}" data-pk-go="${x.b.id}">${inline(x.raw)}</div>`).join(''));
}
/* si no hay nada mejor, sus primeras filas */
function pkTable(n, B) {
  const x = B.find(y => isTbl(y.b) && !agendaOn(y.b, tblData(y.b).ct) && dataRows(tblData(y.b).rows).some(r => r.filter(c => c.trim()).length > 1));
  if (!x) return '';
  const { rows } = tblData(x.b), R = dataRows(rows).filter(r => r[0].trim());
  return pkSec(x.sec?.t || tr('Tabla'), R.slice(0, 4).map(r => pkRow(x.b.id, '', esc(stripInline(r[0])), esc(stripInline(r.slice(1).find(c => c.trim()) || '')))).join(''), R.length > 4 ? LX(`${R.length} filas`, `${R.length} rows`) : '');
}
function peekHTML(id) {
  const n = lkPub(S.notes[id]), B = pkBlocks(n), L = layout(n), P = [];
  const put = h => { if (h) P.push(h); };
  {
    put(pkToday(n, B));
    put(pkFigs(n, B));
    put(pkTodo(n, B));
    put(pkDoing(n, B));
    put(pkCards(n));
    const im = !P.length && B.find(x => x.t.type === 'img');
    if (im) put(`<section class="pk-i" data-pk-go="${im.b.id}">${blockHTML(n, im.b, im.i, L[im.i])}</section>`);
    put(pkText(n, B, P.length > 2 ? 1 : P.length > 1 ? 2 : P.length ? 3 : 5));
    if (!P.length || (P.length === 1 && B.length > 3 && !/pk-t|pk-2|pk-r[^]*pk-r[^]*pk-r/.test(P[0]))) put(pkTable(n, B));
  }
  const hs = B.filter(x => x.hd && x.sec.t), jump = hs.length > 2 ? `<nav class="pk-n" aria-label="${LX('Ir a', 'Go to')}">${hs.slice(0, 14).map(x => `<button data-pk-go="${x.b.id}">${esc(x.sec.t)}</button>`).join('')}</nav>` : '';
  const due = cardsOf(n).filter(isDue).length, add = B.find(x => isTbl(x.b) && x.b.add)?.b;
  const acts = [due ? `<button data-pk-rev>${sv(PI.review, 17)}${LX(`Repasar ${due}`, `Review ${due}`)}</button>` : '', add ? `<button data-pk-add="${add.id}">${sv(PI.plus, 17)}${esc(add.add)}</button>` : ''].join('');
  const meta = [n.folder && folderName(n.folder), phWhen(n.updated)].filter(Boolean).join(' · ');
  return `<button class="npk-h" data-pk-go="" aria-label="${tr('Abrir')} ${esc(titleOf(n))}">${isIco(n.icon) ? icoHTML(n.icon, 26) : ''}<span><b>${esc(titleOf(n))}</b><small>${esc(meta)}</small></span>${sv('<path d="M9 5l7 7-7 7"/>', 18)}</button><div class="npk-b">${P.join('') || `<p>${n.lk ? lkSay() : isEmpty(n) ? LX('Está vacía', 'It is empty') : LX('Todavía no hay nada escrito', 'Nothing written yet')}</p>`}${jump}</div>${acts ? `<div class="npk-a">${acts}</div>` : ''}`;
}
function phPeek(id) {
  if (!S.notes[id] || (id === cur && phWhere() === 'note')) return;
  PK = { id };
  pscEl.innerHTML = `<div class="npk">${peekHTML(id)}</div>`;
  pscEl.style.setProperty('--popy', $('#pop').offsetHeight + 'px');
  pkEdge();
}
const pkEdge = () => { const b = pscEl.querySelector('.npk-b'); b?.classList.toggle('more', b.scrollHeight - b.clientHeight - b.scrollTop > 6); };
function pkAgain() {
  const el = pscEl.querySelector('.npk'), y = el?.querySelector('.npk-b').scrollTop;
  if (!el || !S.notes[PK.id]) return;
  el.innerHTML = peekHTML(PK.id);
  el.querySelector('.npk-b').scrollTop = y;
  pkEdge();
}
pscEl.addEventListener('scroll', pkEdge, { capture: true, passive: true });
pscEl.addEventListener('mousedown', e => { e.preventDefault(); if (!e.target.closest('.npk')) closePop(false); });
pscEl.addEventListener('click', e => {
  const q = s => e.target.closest(s), id = PK?.id, n = S.notes[id];
  let x;
  if (!q('.npk') || !n) return;
  e.stopPropagation(); // al volver a pintarse, lo pulsado ya no está: que nadie lo tome por un toque fuera
  const after = () => { save(); pkAgain(); if (phWhere() === 'notes') renderList(); renderSidebar(); };
  if ((x = q('[data-pk-tick]'))) {
    const [b, r] = x.dataset.pkTick.split(':');
    const did = r ? toggleRow(id, b, +r) && 0 : toggleItem(id, b);
    if (did && typeof did === 'object') repToast(did, after);
    return after();
  }
  if ((x = q('[data-pk-cell]'))) {
    const [b, r, c] = x.dataset.pkCell.split(':'), t = n.blocks.find(y => y.id === b), R = tblData(t).rows.map(y => y.slice());
    R[r][c] = checkOn(R[r][c]) ? '' : '✓';
    t.text = tableToMd(R);
    stamp(n);
    DET.delete(id);
    return after();
  }
  if (q('[data-pk-ans]')) { PK.ans = !PK.ans; return pkAgain(); }
  if (q('a')) return;
  closePop(false);
  if (q('[data-pk-rev]')) return startReview({ note: id });
  if ((x = q('[data-pk-add]'))) { openNote(id, { block: x.dataset.pkAdd }); return editBlock(x.dataset.pkAdd, { add: 1 }); }
  x = q('[data-pk-go]')?.dataset.pkGo;
  openNote(id, x ? { block: x } : {});
});
