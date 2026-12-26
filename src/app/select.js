/* ---------- elegir varias notas ----------
   Con el dedo: «Seleccionar» en el menú de una nota o de la lista; después, un toque en cada una, o arrastrar por las casillas
   para marcarlas seguidas. Con el ratón: Ctrl y clic, o Mayús y clic para todas las de en medio.
   Lo elegido se conserva al cambiar de carpeta, y todo lo que se hace se puede deshacer. */
const SEL = { on: false, ids: new Set(), at: null };
const SLI = { check: '<path d="M5.5 12.5l4.2 4.2L18.5 8"/>', move: '<path d="M3.5 7.500V17A2 2 0 0 0 5.500 19h13a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H12l-2-2.500H5.500a2 2 0 0 0-2 2z"/><path d="M9.500 13h5.500M12.700 10.700 15 13l-2.300 2.300"/>'.replace(/\.(\d)00/g, '.$1'), unpin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/><path d="M4 4l16 16"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>', bin: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>' };
const selEl = document.createElement('div');
selEl.id = 'selb';
selEl.hidden = true;
selEl.setAttribute('role', 'toolbar');
$('#lp').after(selEl);
const selNotes = () => [...SEL.ids].map(id => S.notes[id]).filter(n => n && !isEmpty(n));
const selBox = id => (SEL.on ? `<em class="lck${SEL.ids.has(id) ? ' on' : ''}" aria-hidden="true">${sv(SLI.check, 15)}</em>` : '');
const selTitle = k => (k ? LX(k === 1 ? '1 elegida' : `${k} elegidas`, `${k} selected`) : LX('Elige notas', 'Select notes'));
/* se elige en la columna o en la página de Todas las notas */
const selPage = () => VW.open && VW.tab === 'books' && !onPhone();
const selBox0 = () => (selPage() ? vwEl : $('#lp')), selL = () => (selPage() ? BKV : LR), SELQ = '.li[data-id],.bkn[data-id]';
const selAll = () => selL().length > 0 && selL().every(n => SEL.ids.has(n.id));
function selStart(id) {
  if (filt.kind === 'trash' && !selPage()) return;
  if (editing) commitEdit();
  SEL.on = true;
  SEL.ids = new Set(id ? [id] : []);
  SEL.at = id || null;
  $('#toast').classList.remove('on');
  document.body.classList.add('sel', 'sel-in');
  setTimeout(() => document.body.classList.remove('sel-in'), 320);
  selEl.hidden = false;
  selPage() ? renderView() : renderList();
  selPaint();
  if (onPhone()) phSync();
}
function selEnd(quiet) {
  if (!SEL.on) return;
  SEL.on = false;
  SEL.ids.clear();
  document.body.classList.remove('sel', 'sel-in');
  selEl.classList.add('out');
  setTimeout(() => { selEl.classList.remove('out'); if (!SEL.on) selEl.hidden = true; }, RM() ? 0 : 220);
  if (!quiet && document.body.classList.contains('lp-open')) renderList();
  if (!quiet && selPage()) renderView();
  if (onPhone()) phSync();
}
/* las casillas, el título y los botones, sin volver a dibujar la lista */
function selPaint() {
  if (!SEL.on) return;
  for (const id of SEL.ids) if (!S.notes[id]) SEL.ids.delete(id);
  const N = selNotes(), k = N.length, pin = k > 0 && N.every(n => n.pinned), arch = k > 0 && N.every(n => n.arch);
  selBox0().querySelectorAll(SELQ).forEach(li => { const on = SEL.ids.has(li.dataset.id); li.classList.toggle('pk', on); li.setAttribute('aria-pressed', on); li.querySelector('.lck')?.classList.toggle('on', on); });
  const t = $('#selT'), a = $('#selA');
  if (t) t.textContent = selTitle(k);
  if (a) a.textContent = selAll() ? LX('Ninguna', 'None') : LX('Todas', 'All');
  const b = (key, ic, l, c = '') => `<button data-sel="${key}" title="${l}"${k ? '' : ' disabled'}${c}>${sv(ic, 22)}<span>${l}</span></button>`;
  selEl.setAttribute('aria-label', selTitle(k));
  selEl.innerHTML = (selPage() ? `<b>${selTitle(k)}</b>` : '') + b('pin', pin ? SLI.unpin : SLI.pin, pin ? tr('Desfijar') : tr('Fijar')) + b('move', SLI.move, LX('Mover', 'Move')) + b('arch', arch ? ARCO : ARCI, arch ? LX('Sacar', 'Take out') : tr('Archivar')) + (EXT.chat ? b('chat', AIC.chat, 'Chat') : '') + b('bin', SLI.bin, LX('Papelera', 'Trash'), ' class="dng"') + (selPage() ? `<button data-selx class="sx" aria-label="${LX('Dejar de seleccionar', 'Stop selecting')}" title="${LX('Dejar de seleccionar', 'Stop selecting')}">${sv(PI.x, 18)}</button>` : '');
}
function selSet(ids, on) { for (const id of ids) on ? SEL.ids.add(id) : SEL.ids.delete(id); selPaint(); }
/* de la última tocada a esta, con todas las de en medio */
function selRange(a, b) {
  const L = selL(), i = L.findIndex(n => n.id === a), j = L.findIndex(n => n.id === b);
  return i < 0 || j < 0 ? [b] : L.slice(Math.min(i, j), Math.max(i, j) + 1).map(n => n.id);
}
/* cambia todas a la vez y dice cómo volver atrás */
function selDo(k) {
  const N = selNotes(), ids = N.map(n => n.id), c = N.length;
  if (!c) return;
  if (k === 'chat') { selEnd(); return EXT.chat({ notes: ids }); }
  if (k === 'move') return moveDialog(ids);
  if (k === 'pin') {
    const on = !N.every(n => n.pinned), was = N.map(n => !!n.pinned);
    N.forEach(n => flagNote(n, 'pinned', on));
    return selDone(on ? LX(c === 1 ? 'Nota fijada' : `${c} notas fijadas`, c === 1 ? 'Note pinned' : `${c} notes pinned`) : LX(c === 1 ? 'Nota desfijada' : `${c} notas desfijadas`, c === 1 ? 'Note unpinned' : `${c} notes unpinned`), () => N.forEach((n, i) => flagNote(n, 'pinned', was[i])));
  }
  const go = () => {
    if (k === 'arch') {
      const on = !N.every(n => n.arch), was = N.map(n => n.arch);
      N.forEach(n => flagNote(n, 'arch', on ? n.arch || Date.now() : 0));
      return selDone(on ? LX(c === 1 ? 'Archivada' : `${c} archivadas`, c === 1 ? 'Archived' : `${c} archived`) : LX('Fuera del archivo', 'Out of the archive'), () => N.forEach((n, i) => flagNote(n, 'arch', was[i])));
    }
    const back = trashNotes(ids);
    selDone(LX(`${c} en la papelera`, `${c} in the trash`), back);
  };
  selLeave(go);
}
/* las que se van salen por la izquierda, una detrás de otra */
function selLeave(fn) {
  const L = [...selBox0().querySelectorAll('.li.pk,.bkn.pk')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  if (RM() || !L.length || SEL.busy) return SEL.busy ? 0 : fn();
  SEL.busy = 1;
  L.forEach((e, i) => { e.style.transition = `transform .2s cubic-bezier(.4,0,.2,1) ${i * 24}ms,opacity .2s ${i * 24}ms`; e.style.transform = 'translateX(-60%)'; e.style.opacity = '0'; });
  setTimeout(() => Promise.all(L.map(e => collapse(e, 180))).then(() => { SEL.busy = 0; fn(); }), 160 + L.length * 24);
}
function selDone(say, back) {
  const show = () => { save(); renderSidebar(); if (document.body.classList.contains('lp-open')) renderList(); refreshView(); };
  selEnd(true);
  show();
  toast(say, { label: 'Deshacer', fn: () => { back(); show(); } });
}
selEl.addEventListener('click', e => { if (e.target.closest('[data-selx]')) return selEnd(); const b = e.target.closest('[data-sel]'); if (b && !b.disabled) selDo(b.dataset.sel); });
{
  const lp = $('#lp');
  const pick = e => {
    if (e.target.closest('#selX')) { e.stopImmediatePropagation(); return selEnd(); }
    if (e.target.closest('#selA')) { e.stopImmediatePropagation(); return selSet(selL().map(n => n.id), !selAll()); }
    const li = e.target.closest(SELQ), key = e.ctrlKey || e.metaKey;
    if (!li || !(SEL.on || key || e.shiftKey || (selPage() && e.target.closest('[data-pick]')))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (ndJustDropped || SEL.drag) return;
    const id = li.dataset.id;
    if (!SEL.on) { const from = e.shiftKey && !selPage() && selL().some(n => n.id === cur) ? cur : null; selStart(from || id); if (from) selSet(selRange(from, id), true); SEL.at = id; return; }
    if (e.shiftKey && SEL.at) selSet(selRange(SEL.at, id), true); else selSet([id], !SEL.ids.has(id));
    SEL.at = id;
  };
  lp.addEventListener('click', pick, true);
  SEL.pick = pick; // la página la apunta books.js, que va después
  // arrastrar por las casillas: marca o desmarca todas las que se van pasando, y la lista se mueve sola en los bordes
  let g = null;
  const at = y => { const r = lp.getBoundingClientRect(), e = document.elementFromPoint(r.left + 40, Math.max(r.top + 4, Math.min(y, innerHeight - (selEl.offsetHeight || 0) - 6))); return e?.closest?.('#lp .li[data-id]')?.dataset.id; };
  const run = () => { const id = at(g.y); if (!id || id === g.last) return; g.last = id; const R = new Set(selRange(g.id, id)); SEL.ids = new Set(g.was); for (const x of R) g.on ? SEL.ids.add(x) : SEL.ids.delete(x); navigator.vibrate?.(4); selPaint(); };
  lp.addEventListener('touchstart', e => {
    g = null;
    const li = e.target.closest('.li[data-id]'), t = e.touches[0];
    if (!SEL.on || !li || e.touches.length > 1 || !e.target.closest('.lic,.lck')) return;
    g = { id: li.dataset.id, x: t.clientX, y: t.clientY, y0: t.clientY, on: !SEL.ids.has(li.dataset.id), was: new Set(SEL.ids) };
  }, { passive: true });
  lp.addEventListener('touchmove', e => {
    if (!g) return;
    g.y = e.touches[0].clientY;
    if (!g.go && Math.abs(g.y - g.y0) < 8) return;
    if (e.cancelable) e.preventDefault();
    if (!g.go) { g.go = SEL.drag = true; const G = g, sc = () => { if (g !== G) return; const lo = innerHeight - (selEl.offsetHeight || 0) - 70, v = g.y > lo ? (g.y - lo) / 6 : g.y < 150 ? (g.y - 150) / 6 : 0; if (v) { lp.scrollTop += v; run(); } requestAnimationFrame(sc); }; requestAnimationFrame(sc); }
    run();
  }, { passive: false });
  for (const ev of ['touchend', 'touchcancel']) lp.addEventListener(ev, () => { if (g?.go) { SEL.at = g.last || g.id; setTimeout(() => { SEL.drag = false; }, 60); } g = null; });
}
addEventListener('keydown', e => {
  if (!SEL.on || !$('#mdl').hidden || !$('#pal').hidden || !$('#pop').hidden || e.target.closest?.('input,textarea')) return;
  const k = e.key;
  if (k !== 'Escape' && k !== 'Delete' && k !== 'Backspace' && !((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'a')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (k === 'Escape') selEnd(); else if (k.toLowerCase() === 'a') selSet(selL().map(n => n.id), true); else selDo('bin');
}, true);
