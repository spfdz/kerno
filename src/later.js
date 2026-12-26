/* ---------- dejar una tarea para mañana ----------
   En el móvil, deslizándola a la izquierda en Inicio; a la derecha queda hecha. Las dos cosas van de una vez y se pueden deshacer.
   En el ordenador, con el botón que sale al pasar el ratón. Lo que ya era para mañana o más tarde pasa al día siguiente. */
const LATI = '<path d="M4 12h15M13 6l6 6-6 6"/>';
function laterRow(row) {
  const it = itemOf(row);
  if (!it || !laterCan(it) || row.dataset.gh) return;
  const d = laterDay(it), undo = moveItem(it, d);
  if (!undo) return;
  renderView();
  toast(LX(`Pasa a ${dayIn(d)}`.replace(' a el ', ' al '), `Moved to ${dayIn(d)}`), { label: 'Deshacer', fn: () => { undo(); if (VW.open) renderView(); } });
}
vwEl.addEventListener('click', e => { const b = e.target.closest('[data-later]'); if (!b) return; e.stopImmediatePropagation(); laterRow(b.closest('.vi')); }, true);
{
  let g = null, eat = -Infinity; // cuándo se soltó: el toque que llega justo después no abre nada
  const make = r => {
    const it = itemOf(r.row), w = document.createElement('div');
    w.className = 'swp swt';
    w.innerHTML = `${r.done ? `<div class="swp-l"><i>${sv('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 23)}<span>${LX('Hecha', 'Done')}</span></i></div>` : ''}${r.next ? `<div class="swp-n"><i>${sv(LATI, 23)}<span>${esc(laterTxt(it, 1))}</span></i></div>` : ''}`;
    r.row.replaceWith(w);
    w.append(r.row);
    return w;
  };
  vwEl.addEventListener('touchstart', e => {
    g = null;
    const t = e.touches[0], row = e.target.closest('.vi.vsw');
    if (!PH.on || !row || e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24) return;
    const it = itemOf(row);
    if (!it) return;
    const done = !!row.querySelector('.vck:not(.on)'), next = laterCan(it) && !it.done && !row.dataset.gh;
    if (done || next) g = { row, done, next, x: t.clientX, y: t.clientY, dx: 0 };
  }, { passive: true });
  vwEl.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.w) {
      if (Math.abs(dy) > 9 && Math.abs(dy) >= Math.abs(dx)) { g = null; return; }
      if (Math.abs(dx) < 9 || !g.row.isConnected) return;
      g.w = make(g);
      g.x += Math.sign(dx) * 9; // que no dé un salto al empezar
    }
    if (e.cancelable) e.preventDefault();
    const raw = t.clientX - g.x, ease = v => (v > 104 ? 104 + (v - 104) * .28 : v), free = raw > 0 ? g.done : g.next;
    g.dx = free ? Math.sign(raw) * ease(Math.abs(raw)) : raw * .12; // hacia donde no hay nada, casi no se mueve
    swSet(g.w, g.dx);
    const hit = free && Math.abs(g.dx) >= 72;
    if (hit !== !!g.hit) { g.hit = hit; g.w.classList.toggle('hit', hit); if (hit) navigator.vibrate?.(8); }
  }, { passive: false });
  const end = e => {
    const s = g;
    g = null;
    if (!s?.w) return;
    eat = performance.now();
    const back = fn => swTo(s.w, 0, () => { swUndo(s.w); fn?.(); });
    if (!s.hit || e.type === 'touchcancel') return back();
    if (s.dx > 0) return back(() => tickRow(s.row, s.row.querySelector('.vck')));
    s.w.classList.add('gone');
    swTo(s.w, -s.w.offsetWidth, () => collapse(s.w, 200).then(() => { if (s.w.isConnected) laterRow(s.row); }), 200);
  };
  vwEl.addEventListener('touchend', end);
  vwEl.addEventListener('touchcancel', end);
  vwEl.addEventListener('click', e => { if (performance.now() - eat < 350) { eat = -Infinity; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
