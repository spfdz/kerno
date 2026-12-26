/* ---------- el examen de práctica ----------
   Se hace con las tarjetas que ya hay, sin internet y sin IA: elegir entre cuatro respuestas (las otras tres salen de tus
   demás tarjetas) o escribirla. Al acabar hay nota sobre 10, qué se ha fallado y por qué, y lo fallado vuelve al repaso de
   hoy. Las notas de cada examen se guardan en S.exams = [{ t, n: nota o '', m: aciertos, k: preguntas, s: segundos }]. */
let PX = null;
const pxAsk = (title, text, yes) => new Promise(res => { const d = modal(`<h2>${title}</h2><p>${text}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${yes}</button></div>`); d.querySelector('.pri').onclick = () => { closeModal(true); res(true); }; });
const pxNote = (m, k) => { const v = Math.round((m / k) * 100) / 10; return v.toLocaleString(LOC(), { maximumFractionDigits: 1 }); };
const pxAns = c => (c.kind === 'cloze' ? c.ans : c.a);
const pxF = id => (/^f:/.test(id || '') ? id.slice(2) : ''); // un examen puede ser de una asignatura entera
const pxName = id => (pxF(id) ? folderName(pxF(id)) : id ? titleOf(S.notes[id]) : LX('Examen', 'Exam'));
const pxCards = id => (pxF(id) ? sbNotes(pxF(id)).flatMap(n => (n.lk ? [] : cardsIn(n))) : id ? cardsOf(S.notes[id] || { blocks: [] }) : allCards()).filter(c => !c.multi && !c.rev && pxAns(c) && S.notes[c.note]);
const pxShuf = L => { const o = L.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const pxKey = t => nrm(stripMd(String(t))).replace(/[^\p{L}\p{N}%.,/ ]+/gu, ' ').replace(/^(?:el|la|los|las|un|una|the|an?)\s+/, '').replace(/[.,]+(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
/* una letra de más o de menos no es un fallo; un número distinto, sí */
function pxSame(x, c) {
  const w = pxKey(x);
  if (!w) return false;
  return [pxAns(c), ...String(pxAns(c)).split(/\s*(?:;|\/|\bo\b|\bor\b)\s*/), String(pxAns(c)).replace(/\s*\([^)]*\)/g, '')].some(a => {
    const k = pxKey(a);
    if (!k) return false;
    if (k === w) return true;
    if (k.replace(/\D/g, '') !== w.replace(/\D/g, '')) return false;
    const m = k.length > 11 ? 2 : k.length > 4 ? 1 : 0;
    if (Math.abs(k.length - w.length) > m) return false;
    let p = Array.from({ length: w.length + 1 }, (_, i) => i);
    for (let i = 1; i <= k.length; i++) { const q = [i]; for (let j = 1; j <= w.length; j++) q.push(Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (k[i - 1] !== w[j - 1]))); p = q; }
    return p[w.length] <= m;
  });
}
/* tres respuestas falsas que podrían ser: de la misma nota y parecidas en largo; si es un número, otros números */
function pxFake(c, all) {
  const a = pxAns(c), k = pxKey(a), num = a.match(/^(\D*?)(\d+(?:[.,]\d+)?)(\D*)$/), seen = new Set([k]), out = [];
  const add = t => { const q = pxKey(t); if (q && !seen.has(q) && out.length < 3) { seen.add(q); out.push(t); } };
  const near = (x, y) => (y.note === c.note ? 0 : 40) + Math.abs(x.length - a.length) + (/\d/.test(x) === /\d/.test(a) ? 0 : 30) + Math.random() * 6;
  all.filter(o => o.id !== c.id && pxAns(o).length < 160).map(o => [near(pxAns(o), o), pxAns(o)]).sort((x, y) => x[0] - y[0]).slice(0, 12).forEach(([w, t]) => { if (!num || (/^\D*\d+(?:[.,]\d+)?\D*$/.test(t) && w < 60)) add(t); });
  if (num) {
    const v = +num[2].replace(',', '.'), dec = (num[2].split(/[.,]/)[1] || '').length, year = !dec && v > 1000 && v < 2200, put = x => add(num[1] + (dec ? x.toFixed(dec).replace('.', num[2].includes(',') ? ',' : '.') : String(Math.round(x))) + num[3]);
    for (const f of pxShuf(year ? [-12, 8, -31, 23, 15, -5] : [0.5, 2, 1.5, 0.8, 1.2, 10])) put(year ? v + f : Math.max(0, v * f) || v + f * 2);
  }
  return out;
}

/* ---------- prepararlo ---------- */
function pxSetup(id = '') {
  const D = deckStats().filter(d => pxCards(d.note).length), v = (S.settings.px ||= { n: 10, how: 'mix', fix: 1, time: 0 });
  if (!pxCards('').length) return toast(LX('Para un examen hacen falta tarjetas: escribe «pregunta :: respuesta» en una nota', 'An exam needs cards: write “question :: answer” in a note'));
  if (id && !pxCards(id).length) id = '';
  const seg = (k, t, L) => `<div class="sg" data-px="${k}" role="group" aria-label="${t}">${L.map(([x, w]) => `<button type="button" data-v="${x}" aria-pressed="${String(v[k]) === String(x)}">${w}</button>`).join('')}</div>`, row = (t, c) => `<div class="px-r"><span>${t}</span>${c}</div>`;
  const d = modal(`<h2>${LX('Examen de práctica', 'Practice exam')}</h2><div class="px-s"><label for="pxd">${LX('De qué', 'About')}</label><select class="inp" id="pxd" translate="no"><option value="">${LX('Todas mis tarjetas', 'All my cards')} · ${pxCards('').length}</option>${sbAll().filter(f => pxCards('f:' + f).length).map(f => `<option value="f:${esc(f)}"${id === 'f:' + f ? ' selected' : ''}>${esc(folderName(f))} · ${pxCards('f:' + f).length}</option>`).join('')}${D.map(x => `<option value="${x.note}"${x.note === id ? ' selected' : ''}>${esc(titleOf(S.notes[x.note]))} · ${pxCards(x.note).length}</option>`).join('')}</select>
  ${row(LX('Preguntas', 'Questions'), seg('n', LX('Preguntas', 'Questions'), [[5, 5], [10, 10], [20, 20], [0, LX('Todas', 'All')]]))}${row(LX('Cómo respondes', 'How you answer'), seg('how', LX('Cómo respondes', 'How you answer'), [['pick', LX('Elegir', 'Choose')], ['type', LX('Escribir', 'Write')], ['mix', LX('Las dos', 'Both')]]))}${row(LX('Corregir', 'Show answers'), seg('fix', LX('Corregir', 'Show answers'), [[1, LX('Al momento', 'As you go')], [0, LX('Al final', 'At the end')]]))}${row(LX('Tiempo', 'Time'), seg('time', LX('Tiempo', 'Time'), [[0, LX('Sin límite', 'No limit')], [30, LX('30 s cada una', '30 s each')], [60, LX('1 min cada una', '1 min each')]]))}</div>
  <div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" autofocus>${LX('Empezar', 'Start')}</button></div>`);
  d.classList.add('pxm');
  d.addEventListener('click', e => { const b = e.target.closest('[data-px] button'); if (!b) return; const k = b.parentElement.dataset.px, x = b.dataset.v; v[k] = /^\d+$/.test(x) ? +x : x; b.parentElement.querySelectorAll('button').forEach(y => { y.setAttribute('aria-pressed', y === b); }); save(); });
  d.querySelector('.act .pri').onclick = () => { const n = d.querySelector('#pxd').value; closeModal(true); pxStart(n); };
}
function pxStart(id, o) {
  const v = o || S.settings.px, all = pxCards(''), L = pxShuf(pxCards(id)), Q = L.slice(0, v.n || L.length).map((c, i) => {
    const F = v.how === 'type' ? [] : pxFake(c, all), pick = F.length > 1 && (v.how === 'pick' || i % 2 === 0 || pxAns(c).length > 40);
    return { c, o: pick ? pxShuf([pxAns(c), ...F]) : null, r: null, ok: null };
  });
  if (editing) commitEdit();
  if (VW.open) closeView(true);
  if ($('#cx')) EXT.chatClose?.();
  PX = { id, Q, i: 0, t0: Date.now(), end: v.time ? Date.now() + v.time * Q.length * 1000 : 0, fix: v.fix, done: false };
  setMode('review', true);
  RV = { home: false, px: 1, sb: pxF(id), cards: [], i: 0, shown: false, label: '', scope: null, stats: [0, 0, 0, 0], hist: [] };
  renderReview();
  clearInterval(PX.iv);
  PX.iv = setInterval(() => { if (!PX || PX.done || mode !== 'review') return clearInterval(PX?.iv); if (PX.end && Date.now() >= PX.end) return pxEnd(); const t = $('#rv .px-t'); if (t) t.textContent = pxClock(); }, 500);
}
const pxClock = () => { const s = Math.max(0, Math.round((PX.end ? PX.end - Date.now() : Date.now() - PX.t0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ---------- hacerlo ---------- */
const pxFront = c => (c.kind === 'qa' ? inline(c.q) : clozeHTML(c.text, c.idx, false));
function pxRender() {
  const el = $('#rv');
  if (PX.done) return pxResult(el);
  const q = PX.Q[PX.i], N = PX.Q.length, seen = PX.fix && q.ok != null, last = PX.i === N - 1;
  el.innerHTML = `<div class="rvw px"><div class="rvh"><button class="lnk rvback" data-x="quit">${sv('<path d="M6 6l12 12M18 6 6 18"/>', 16)}${LX('Dejarlo', 'Leave')}</button><b translate="no">${esc(pxName(PX.id))}</b><span class="sp"></span><span class="px-t" role="timer">${pxClock()}</span><span class="pg">${PX.i + 1} / ${N}</span></div><div class="bar"><i style="width:${((PX.i + (seen ? 1 : 0)) / N) * 100}%"></i></div>
  <h1 class="px-q" translate="no">${pxFront(q.c)}</h1>
  ${q.o ? `<div class="px-o" role="radiogroup" translate="no">${q.o.map((t, i) => { const good = seen && t === pxAns(q.c), bad = seen && t === q.r && !q.ok; return `<button role="radio" data-o="${i}" aria-checked="${t === q.r}" class="${t === q.r ? 'on' : ''}${good ? ' good' : ''}${bad ? ' bad' : ''}"${seen ? ' disabled' : ''}><kbd>${good ? sv('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 15) : bad ? sv(PI.x, 14) : i + 1}</kbd><span>${inline(t)}</span></button>`; }).join('')}</div>`
    : `<form class="px-w"><input class="inp${seen ? (q.ok ? ' good' : ' bad') : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="${last ? 'done' : 'next'}" aria-label="${LX('Tu respuesta', 'Your answer')}" placeholder="${LX('Escribe la respuesta', 'Write the answer')}" value="${esc(q.r || '')}"${seen ? ' readonly' : ''}></form>`}
  ${seen ? `<div class="px-f ${q.ok ? 'good' : 'bad'}" role="status"><b>${q.ok ? LX('Bien', 'Right') : q.r ? LX('No es esa', 'Not that one') : LX('Era esta', 'It was this one')}</b>${q.ok && q.o ? '' : `<span translate="no">${inline(pxAns(q.c))}</span>`}${!q.ok && !q.o && q.r ? `<button class="lnk" data-x="mine">${LX('La mía también vale', 'Mine is right too')}</button>` : ''}</div>` : ''}
  <div class="px-n">${PX.i && !PX.fix ? `<button class="btn" data-x="prev">${LX('Anterior', 'Previous')}</button>` : ''}<span class="sp"></span>${PX.fix && !seen ? `<button class="btn" data-x="skip">${LX('No lo sé', 'I don’t know')}</button>${q.o ? '' : `<button class="btn pri" data-x="check">${LX('Comprobar', 'Check')}</button>`}` : `<button class="btn pri" data-x="next">${last ? LX('Entregar', 'Hand in') : LX('Siguiente', 'Next')}</button>`}</div></div>`;
  const i = el.querySelector('.px-w input');
  if (i && !seen && !(onPhone() && PX.fix && !PX.typed)) i.focus({ preventScroll: true });
  else el.querySelector('.px-n .pri')?.focus({ preventScroll: true, focusVisible: false });
}
function pxTake() { const q = PX.Q[PX.i], i = $('#rv .px-w input'); if (i) { PX.typed = 1; q.r = i.value.trim(); q.ok = PX.fix && q.ok != null ? q.ok : pxSame(q.r, q.c); if (!PX.fix) q.ok = pxSame(q.r, q.c); } }
function pxNext() {
  if (!PX.fix) pxTake();
  if (PX.i < PX.Q.length - 1) { PX.i++; return pxRender(); }
  const no = PX.Q.filter(q => !q.r).length;
  if (!PX.fix && no) return pxAsk(LX('¿Entregar el examen?', 'Hand in the exam?'), no === 1 ? LX('Te falta una pregunta por responder.', 'You have one question left to answer.') : LX(`Te faltan ${no} preguntas por responder.`, `You have ${no} questions left to answer.`), LX('Entregar', 'Hand in')).then(ok => ok && pxEnd());
  pxEnd();
}
function pxEnd() {
  if (PX.done) return;
  if (!PX.fix) pxTake();
  clearInterval(PX.iv);
  const Q = PX.Q, m = Q.filter(q => q.ok).length;
  PX.done = true;
  PX.s = Math.round((Math.min(Date.now(), PX.end || Infinity) - PX.t0) / 1000);
  (S.exams ||= []).push({ t: Date.now(), n: PX.id, m, k: Q.length, s: PX.s });
  if (S.exams.length > 200) S.exams.splice(0, S.exams.length - 200);
  // lo que se ha fallado toca hoy; lo acertado no se da por repasado, que con cuatro opciones es más fácil
  for (const q of Q) if (!q.ok) { const s = S.srs[q.c.id]; S.srs[q.c.id] = { ...schedule(s, 0), due: Date.now() }; }
  save();
  renderSidebar();
  pxRender();
  $('#rv').scrollTop = 0;
}

/* ---------- la nota ---------- */
const pxBars = H => H.map((x, i) => `<div class="${i === H.length - 1 ? 'on' : ''}" title="${fmtDate(x.t)}"><span>${pxNote(x.m, x.k)}</span><i style="height:${Math.max(3, Math.round((x.m / x.k) * 66))}px"></i><small>${new Date(x.t).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })}</small></div>`).join('');
function pxResult(el) {
  const Q = PX.Q, m = Q.filter(q => q.ok).length, k = Q.length, p = m / k, bad = Q.filter(q => !q.ok), H = (S.exams || []).filter(x => x.n === PX.id).slice(-8), R = 52, C = 2 * Math.PI * R;
  const say = p === 1 ? LX('Todo bien', 'All correct') : p >= 0.9 ? LX('Muy bien', 'Very good') : p >= 0.7 ? LX('Bien, vas por buen camino', 'Good, you are on track') : p >= 0.5 ? LX('Aprobado, con cosas que repasar', 'Passed, with things to review') : LX('Aún falta. Los fallos ya están en tu repaso de hoy', 'Not yet. What you missed is in today’s review');
  const row = q => `<li class="${q.ok ? 'good' : 'bad'}"><i>${sv(q.ok ? '<path d="M5 12.500l4.500 4.500L19 7.500"/>' : PI.x, 16)}</i><div translate="no"><b>${pxFront(q.c)}</b>${q.ok ? `<span>${inline(pxAns(q.c))}</span>` : `<span class="no">${q.r ? inline(q.r) : LX('Sin responder', 'Not answered')}</span><span>${inline(pxAns(q.c))}</span>`}</div></li>`;
  el.innerHTML = `<div class="rvw px res"><div class="px-g"><svg viewBox="0 0 120 120" role="img" aria-label="${pxNote(m, k)} ${LX('sobre', 'out of')} 10"><circle cx="60" cy="60" r="${R}"/><circle class="v" cx="60" cy="60" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="--to:${C * (1 - p)}"/></svg><div><b>${pxNote(m, k)}</b><span>${LX('sobre', 'out of')} 10</span></div></div><h1>${say}</h1><p>${m} ${LX(m === 1 ? 'acierto' : 'aciertos', 'right')} · ${k - m} ${LX(k - m === 1 ? 'fallo' : 'fallos', 'wrong')} · ${PX.s < 60 ? PX.s + ' s' : Math.round(PX.s / 60) + ' min'}</p>
  <div class="act">${bad.length ? `<button class="btn pri" data-x="fails">${bad.length === 1 ? LX('Repasar el fallo', 'Review what you missed') : LX('Repasar los fallos', 'Review what you missed')}</button>` : ''}<button class="btn${bad.length ? '' : ' pri'}" data-x="again">${LX('Otro examen', 'Another exam')}</button><button class="btn" data-x="home">${RV.sb ? esc(LX('Volver a ', 'Back to ') + folderName(RV.sb)) : tr('Volver a Repaso')}</button></div>
  ${H.length > 1 ? `<section class="px-h"><h2>${LX('Tus últimos exámenes', 'Your last exams')}</h2><div>${pxBars(H)}</div></section>` : ''}
  <ul class="px-l">${[...bad, ...Q.filter(q => q.ok)].map(row).join('')}</ul></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.querySelector('.px-g')?.classList.add('go')));
}
$('#rv').addEventListener('click', e => {
  if (!PX || !RV.px) return;
  const o = e.target.closest('[data-o]'), x = e.target.closest('[data-x]')?.dataset.x, q = PX.Q[PX.i];
  if (o && !PX.done) { q.r = q.o[+o.dataset.o]; q.ok = q.r === pxAns(q.c); return pxRender(); }
  if (x === 'check') { pxTake(); if (!q.r) { q.ok = null; return $('#rv .px-w input').focus(); } q.ok = pxSame(q.r, q.c); pxRender(); }
  else if (x === 'skip') { q.r = ''; q.ok = false; pxRender(); }
  else if (x === 'mine') { q.ok = true; pxNext(); }
  else if (x === 'next') pxNext();
  else if (x === 'prev') { pxTake(); PX.i--; pxRender(); }
  else if (x === 'fails') { const L = PX.Q.filter(y => !y.ok).map(y => y.c), id = PX.id; PX = null; RV = { cards: L, i: 0, shown: false, label: LX('Lo que has fallado', 'What you missed'), scope: pxF(id) || !id ? { cards: L, label: LX('Lo que has fallado', 'What you missed'), sb: pxF(id) } : { note: id }, sb: pxF(id), stats: [0, 0, 0, 0], hist: [] }; renderReview(); }
  else if (x === 'again') { const id = PX.id; pxSetup(id); }
  else if (x === 'home') { PX = null; rvOut(); }
  else if (x === 'quit') pxQuit();
});
$('#rv').addEventListener('submit', e => { if (!PX || !e.target.matches('.px-w')) return; e.preventDefault(); if (PX.fix && PX.Q[PX.i].ok == null) $('#rv [data-x=check]')?.click(); else pxNext(); });
function pxQuit() { const go = () => { clearInterval(PX?.iv); PX = null; rvOut(); }; if (PX.done || !PX.Q.some(q => q.r != null)) return go(); pxAsk(LX('¿Dejar el examen?', 'Leave the exam?'), LX('Lo que has respondido no se guarda.', 'What you have answered is not saved.'), LX('Dejarlo', 'Leave')).then(ok => ok && go()); }
addEventListener('keydown', e => {
  if (!PX || !RV.px || mode !== 'review' || !$('#mdl').hidden || !$('#pal').hidden || !$('#pop').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  const inp = e.target.closest?.('input');
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return PX.done ? $('#rv [data-x=home]').click() : pxQuit(); }
  if (PX.done || (inp && !inp.readOnly)) return;
  if (/^[1-4]$/.test(e.key)) { const b = $(`#rv [data-o="${+e.key - 1}"]:not(:disabled)`); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } }
  else if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); e.stopImmediatePropagation(); $('#rv .px-n .pri')?.click(); }
}, true);
CMDS.push({ id: 'exam', g: 'Nota', note: 1, label: 'Examen de práctica', d: 'Con tus tarjetas, con nota sobre 10', kw: 'examen test prueba practica preguntas evaluar nota quiz exam practice test', gl: '✓', run: () => { const n = S.notes[cur]; setTimeout(() => pxSetup(n && pxCards(cur).length ? cur : ''), 30); } });
