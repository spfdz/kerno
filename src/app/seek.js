/* ---------- lo buscado, dentro de la nota ----------
   Al abrir un resultado se va a su línea con las palabras marcadas y, si salen más veces, abajo hay flechas para pasar de una a
   otra. Las marcas las pinta el navegador (CSS.highlights): no se toca la nota. Se van al escribir, al cerrarlas o al irse. */
const SK = { K: null, n: '', B: [], i: 0, ob: null, t: 0 };
const skEl = document.createElement('div');
skEl.id = 'seek';
skEl.hidden = true;
skEl.setAttribute('role', 'toolbar');
$('#main').after(skEl);

/* los trozos de texto donde sale, dentro de un elemento */
function skRanges(root, K) {
  const R = [];
  if (!root || !K?.length) return R;
  // se mira línea a línea y no trozo a trozo: una palabra puede tener una letra en negrita
  const boxes = root.matches('.c') ? [root] : [...root.querySelectorAll('.c')], L = boxes.length ? boxes : [root];
  for (const c of L) {
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT, { acceptNode: x => (x.parentElement.closest('math,.cz:not(.open),button,svg,textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) }), N = [];
    let t = '';
    while (w.nextNode()) { const x = w.currentNode, cell = x.parentElement.closest('td,th,li,p,div'); if (N.length && cell !== N.at(-1).cell) t += '\n'; N.push({ x, a: t.length, cell }); t += x.data; }
    const at = p => { let k = N.length - 1; while (k > 0 && N[k].a > p) k--; return [N[k].x, Math.min(p - N[k].a, N[k].x.data.length)]; };
    for (const [a, b] of N.length ? sqRanges(t, K) : []) { const r = document.createRange(), [x, o] = at(a), [y, p] = at(b - 1); r.setStart(x, o); r.setEnd(y, Math.min(p + 1, y.data.length)); R.push(r); }
  }
  return R;
}
function skPaint(name, root, K, now) {
  if (!window.CSS?.highlights) return [];
  const R = skRanges(root, K);
  R.length ? CSS.highlights.set(name, new Highlight(...R)) : CSS.highlights.delete(name);
  if (name === 'seek') now ? CSS.highlights.set('seeknow', new Highlight(now)) : CSS.highlights.delete('seeknow');
  return R;
}
/* las veces que sale, en orden. Lo que no está a la vista (un desplegable cerrado, una foto) cuenta una vez por línea */
function skAll() {
  const n = S?.notes[cur], out = [];
  if (!n || !SK.K) return out;
  const C = ntext(n);
  n.blocks.forEach((b, i) => {
    if (i && !SK.K.some(k => sqLvl(C.nb[i], k))) return;
    if (!i && !SK.K.some(k => sqLvl(C.t, k))) return;
    const el = blockEl(b.id), R = el && !el.classList.contains('hid') ? skRanges(el, SK.K) : [];
    if (R.length) R.forEach((r, k) => out.push({ b: b.id, k, r })); else if (i) out.push({ b: b.id, k: 0, r: null });
  });
  return out;
}
function skDraw() {
  const L = SK.B, m = L.length;
  skEl.hidden = m < 2;
  document.body.classList.toggle('seeking', m > 1);
  if (m < 2) return;
  const b = (k, l, d) => `<button data-sk="${k}" aria-label="${l}" title="${l}">${sv(d, 20)}</button>`;
  skEl.setAttribute('aria-label', LX('Lo que has buscado', 'What you searched for'));
  skEl.innerHTML = `<span aria-live="polite">${LX(`${SK.i + 1} de ${m}`, `${SK.i + 1} of ${m}`)}</span>${b('-1', LX('Anterior', 'Previous'), '<path d="M6 14.500l6-6 6 6"/>')}${b('1', LX('Siguiente', 'Next'), '<path d="M6 9.500l6 6 6-6"/>')}${b('x', tr('Cerrar'), '<path d="M7 7l10 10M17 7 7 17"/>')}`;
}
function skShow(smooth) {
  const x = SK.B[SK.i];
  skPaint('seek', $('#blocks'), SK.K, x?.r);
  if (!x) return;
  const n = S.notes[cur], b = n.blocks.find(y => y.id === x.b), el = blockEl(x.b), M = $('#main');
  if (!x.r) { el?.scrollIntoView({ block: 'center', behavior: smooth && !RM() ? 'smooth' : 'auto' }); if (b?.text.startsWith('![')) setTimeout(() => S && cur === SK.n && ocMark(b.id, SK.K.flatMap(k => k.alts)), RM() ? 60 : 420); return; }
  // en una tabla ancha, también de lado
  x.r.startContainer.parentElement?.closest('td,th')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const r = x.r.getBoundingClientRect(), m = M.getBoundingClientRect();
  M.scrollTo({ top: M.scrollTop + r.top - m.top - m.height * .38, behavior: smooth && !RM() ? 'smooth' : 'auto' });
}
/* K: los términos; bid: la línea por la que se empieza */
function skStart(K, bid) {
  skEnd();
  if (!K?.length || !S?.notes[cur] || mode !== 'write') return;
  SK.K = K;
  SK.n = cur;
  SK.B = skAll();
  const k = SK.B.findIndex(x => x.b === (bid || S.notes[cur].blocks[0].id));
  SK.i = Math.max(0, k);
  if (!SK.B.length) return skEnd();
  skDraw();
  bid ? skShow() : skPaint('seek', $('#blocks'), K, SK.B[SK.i].r);
  // la nota se vuelve a pintar (al marcar una tarea, al llegar una foto): las marcas también
  SK.ob = new MutationObserver(() => { clearTimeout(SK.t); SK.t = setTimeout(() => { if (!SK.K) return; if (!S || cur !== SK.n || mode !== 'write') return skEnd(); const x = SK.B[SK.i]; SK.B = skAll(); if (!SK.B.length) return skEnd(); const j = SK.B.findIndex(y => y.b === x?.b && y.k === x.k); SK.i = Math.min(j < 0 ? SK.i : j, SK.B.length - 1); skDraw(); skPaint('seek', $('#blocks'), SK.K, SK.B[SK.i].r); }, 60); });
  SK.ob.observe($('#blocks'), { childList: true, subtree: true });
  if (SK.B.length < 2) SK.bye = setTimeout(skEnd, 6000); // si solo sale una vez, basta con verla
}
function skStep(d) {
  if (!SK.K) return;
  const n = S.notes[cur];
  SK.i = (SK.i + d + SK.B.length) % SK.B.length;
  const x = SK.B[SK.i], b = n.blocks.find(y => y.id === x.b), i = n.blocks.indexOf(b);
  if (!x.r && layout(n)[i]?.hidden) { ensureVisible(n, b); renderNote(); SK.B = skAll(); SK.i = Math.max(0, SK.B.findIndex(y => y.b === b.id)); }
  skDraw();
  skShow(true);
  skEl.querySelector(`[data-sk="${d}"]`)?.focus({ preventScroll: true });
}
function skEnd() {
  if (!SK.K) return;
  SK.K = null;
  SK.B = [];
  SK.ob?.disconnect();
  clearTimeout(SK.t);
  clearTimeout(SK.bye);
  skEl.hidden = true;
  document.body.classList.remove('seeking');
  window.CSS?.highlights?.delete('seek');
  window.CSS?.highlights?.delete('seeknow');
}
skEl.addEventListener('click', e => { const b = e.target.closest('[data-sk]'); if (b) b.dataset.sk === 'x' ? skEnd() : skStep(+b.dataset.sk); });
document.addEventListener('focusin', e => { if (SK.K && e.target.matches?.('#blocks textarea,#fq')) skEnd(); });
document.addEventListener('keydown', e => {
  if (!SK.K || editing || VW.open || $('#cx') || !['#mdl', '#pal', '#pop', '#setp', '#find'].every(q => !$(q) || $(q).hidden)) return; // con algo abierto encima, las teclas son suyas
  if (e.key === 'F3') { e.preventDefault(); skStep(e.shiftKey ? -1 : 1); }
  else if (e.key === 'Escape' && !skEl.hidden) { e.preventDefault(); e.stopPropagation(); skEnd(); }
}, true);
