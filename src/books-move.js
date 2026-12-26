/* ---------- mover y ordenar carpetas ----------
   Con el ratón se cogen y se arrastran; con el dedo, tras mantenerlas pulsadas. En el centro de otra carpeta, se mete dentro; en
   sus lados, se queda antes o después. Vale en la página, en Notas del móvil y en la barra lateral, y de una a otra. */

/* La lleva dentro de up ('' es fuera de todas). at = { ref, before }: junto a qué carpeta queda. Devuelve cómo deshacerlo. */
function bkMove(f, up, at) {
  if (up === f || up.startsWith(f + '/')) return null;
  const from = bkUp(f), base = folderName(f), was = Object.fromEntries(S.folders.map(x => [x, S.fic?.[x]?.o])), before = bkAt(from).join('\n');
  let name = base, k = 2;
  const path = n => (up ? up + '/' : '') + n;
  if (up !== from) while (S.folders.some(x => x.toLowerCase() === path(name).toLowerCase())) name = `${base} ${k++}`; // ya hay una con ese nombre
  const to = path(name), put = (x, o) => { (S.fic ||= {})[x] = { i: '', ...S.fic[x], t: Date.now() }; o == null ? delete S.fic[x].o : (S.fic[x].o = o); };
  if (to !== f) { bkRename(f, to); put(to); if (up) S.settings.open[up] = true; }
  if (at) {
    const L = bkAt(up).filter(x => x !== to), i = L.indexOf(at.ref);
    L.splice(i < 0 ? L.length : i + (at.before ? 0 : 1), 0, to);
    if (to === f && L.join('\n') === before) return null; // se ha quedado donde estaba
    L.forEach((x, o) => put(x, o));
  } else if (to === f) return null;
  save();
  return { to, name, undo() { if (to !== f) { if (!S.folders.includes(to) || S.folders.includes(f)) return; bkRename(to, f); } for (const x in was) if (S.folders.includes(x) && S.fic?.[x]?.o !== was[x]) put(x, was[x]); save(); renderSidebar(); bkSee(); } };
}
/* lo mueve y lo dice */
function bkTake(f, up, at) {
  const r = bkMove(f, up, at);
  if (!r) return null;
  const n = folderName(f);
  toast(r.to === f ? LX('Carpetas ordenadas', 'Folders sorted') : (up ? LX(`${n}, dentro de ${folderName(up)}`, `${n}, inside ${folderName(up)}`) : LX(`${n}, fuera de las demás`, `${n}, outside the others`)) + (r.name === n ? '' : LX(`, como «${r.name}»`, `, as “${r.name}”`)), { label: 'Deshacer', fn: r.undo });
  return r;
}
function bkAZ(up) {
  const was = bkAt(up).map(x => [x, S.fic?.[x]?.o]), set = L => { for (const [x, o] of L) if (S.fic?.[x]) { S.fic[x].t = Date.now(); o == null ? delete S.fic[x].o : (S.fic[x].o = o); } save(); renderSidebar(); bkFlip(bkSee); };
  set(was.map(([x]) => [x]));
  toast(LX('Ordenadas de la A a la Z', 'Sorted from A to Z'), { label: 'Deshacer', fn: () => set(was) });
}
const bkMoveDialog = f => folderPick(LX('Mover la carpeta', 'Move the folder'), `«${esc(folderName(f))}»`, bkUp(f), LX('Fuera de las demás', 'Outside the others'), x => x === f || x.startsWith(f + '/'), up => { if (up !== bkUp(f) && bkTake(f, up)) { renderSidebar(); bkFlip(bkSee); } });

/* ---------- las demás se apartan ---------- */
const FL = new WeakMap(), bkTiles = () => [...document.querySelectorAll('#vw .bks>*,#lp .bks>*')], bkName = e => e.dataset.bk ?? '+';
/* hace fn y lleva cada carpeta de donde se veía a donde ha quedado; valen las que se han vuelto a dibujar */
function bkFlip(fn, ms = 260) {
  const A = new Map(bkTiles().map(e => [bkName(e), e.getBoundingClientRect()]));
  bkTiles().forEach(e => FL.get(e)?.cancel());
  fn();
  document.querySelector('#vw .vwrap.vin')?.classList.remove('vin');
  if (RM()) return;
  for (const e of bkTiles()) {
    const a = A.get(bkName(e)), b = e.getBoundingClientRect();
    if (!a) { if (A.size) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); continue; }
    const x = a.left - b.left, y = a.top - b.top;
    // la que cambia de fila no cruza por encima de las demás: aparece en su sitio
    const far = Math.abs(y) > 20 && Math.abs(x) > 20;
    if (Math.abs(x) + Math.abs(y) > 1) FL.set(e, e.animate([far ? { transform: `translate(${y > 0 ? 22 : -22}px,0)`, opacity: 0 } : { transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' }));
  }
}

/* ---------- arrastrar ---------- */
let FD = null;
const FDT = { hold: 320, in: 200, fall: 300, back: 260 };
const fdFrom = t => (t.closest?.('[data-fmenu],[data-fold],input') ? null : t.closest?.('#vw [data-bk],#lp [data-bk],#sb .row[data-folder]'));
const fdPath = e => e.dataset.bk ?? e.dataset.folder;
const fdMs = n => (RM() ? 1 : n);

/* se dice una vez, con dos o más delante */
function bkTip() {
  if (!VW.open || VW.tab !== 'books' || VW.f || onPhone() || FD || $('#cx') || !$('#mdl').hidden || !$('#pal').hidden || S.folders.length < 2) return;
  tipOnce('bkdrag', $('#vw .bks [data-bk]'), LX('Arrastra una carpeta sobre otra para meterla dentro, o a su lado para ordenarlas.', 'Drag a folder onto another to put it inside, or next to it to sort them.'), 'bottom');
}

function fdLift() {
  $('#tipB')?.remove();
  const d = FD, el = d.el, tile = el.matches('.nbk'), r = (tile ? el.querySelector('.nbc') : el).getBoundingClientRect(), g = document.createElement('div');
  bkEnd?.();
  d.on = true;
  d.tile = tile;
  d.next = el.nextSibling;
  g.id = 'fdg';
  g.className = tile ? '' : 'row';
  g.innerHTML = tile ? `${el.querySelector('.nbc').outerHTML}<b translate="no">${esc(folderName(d.f))}</b>` : `${bkMini(d.f, 20)}<b translate="no">${esc(folderName(d.f))}</b>`;
  if (tile) { g.style.width = r.width + 'px'; d.w = r.width; d.h = r.height; d.ox = d.x - r.left; d.oy = d.y - r.top; }
  document.body.append(g);
  if (!tile) { d.w = g.offsetWidth; d.h = g.offsetHeight; d.ox = -12; d.oy = -6; } // junto al puntero, para que se vea la línea
  d.g = g;
  fdMark();
  document.body.classList.add('dragfold');
  getSelection()?.removeAllRanges();
  fdPut(d.x, d.y);
  requestAnimationFrame(() => g.classList.add('up'));
}
/* la que se lleva, marcada también cuando la barra se vuelve a dibujar */
function fdMark() { document.querySelectorAll('.fd-src').forEach(e => e.classList.remove('fd-src')); FD?.el.isConnected && FD.el.classList.add('fd-src'); if (FD) document.querySelectorAll('#sb .row[data-folder]').forEach(e => { if (e.dataset.folder === FD.f) { e.classList.add('fd-src'); if (!FD.tile) FD.el = e; } }); }
const fdPut = (x, y, s = 1) => { FD.g.style.transform = `translate(${x - FD.ox * s}px,${y - FD.oy * s}px) scale(${s})`; };

/* qué pasaría si se soltara aquí */
function fdAim(x, y) {
  const d = FD, no = f => f === d.f || f.startsWith(d.f + '/'), into = (up, el, k) => (no(up) || up === bkUp(d.f) ? null : { k, up, el });
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const tb = $('#trashB')?.getBoundingClientRect();
  if (tb?.width && Math.hypot(x - tb.left - tb.width / 2, y - tb.top - tb.height / 2) < 30) return { k: 'bin', el: $('#trashB') };
  const row = el.closest('#sb .row[data-folder]');
  if (row) {
    const f = row.dataset.folder, r = row.getBoundingClientRect(), p = (y - r.top) / r.height;
    if (no(f)) return null;
    if (p > .27 && p < .73) return into(f, row, 'row');
    const open = p >= .73 && row.getAttribute('aria-expanded') === 'true', kid = open && bkAt(f).find(k => k !== d.f);
    if (open && !kid) return into(f, row, 'row');
    return { k: 'line', up: open ? f : bkUp(f), ref: kid || f, before: open || p < .5, el: row, r, in: open ? 1 : 0 };
  }
  if (el.closest('#sb [data-nav=all]')) return into('', el.closest('.row'), 'row');
  const back = el.closest('[data-bkback]');
  if (back) return into(bkUp(onPhone() ? filt.val : VW.f), back, 'row');
  const box = el.closest('#vw .bks,#lp .bks');
  if (!box) return null;
  const mine = d.tile && d.el.parentNode === box && !box.matches('.pins'), L = [...box.querySelectorAll('[data-bk]')].filter(e => e !== d.el);
  if (mine) { const s = d.el.getBoundingClientRect(); if (x >= s.left && x <= s.right && y >= s.top && y <= s.bottom) return d.aim?.k === 'grid' ? d.aim : { k: 'grid', box, ref: null }; }
  const t = el.closest('[data-bk]');
  if (t) {
    const r = t.getBoundingClientRect(), p = (x - r.left) / r.width, side = mine ? .22 : 0;
    if (p >= side && p <= 1 - side) return into(t.dataset.bk, t, 'tile');
    return { k: 'grid', box, ref: t, before: p < .5 };
  }
  if (!mine || !L.length) return null;
  // entre dos: junto a la más cercana de la fila
  const near = L.map(e => { const r = e.getBoundingClientRect(); return { e, r, v: Math.hypot(x - (r.left + r.right) / 2, (y - (r.top + r.bottom) / 2) * 1.6) }; }).sort((a, b) => a.v - b.v)[0];
  return { k: 'grid', box, ref: near.e, before: x < (near.r.left + near.r.right) / 2 };
}
const fdKey = a => (a ? [a.k, a.up, a.ref?.dataset?.bk ?? a.ref, a.before, a.el && fdPath(a.el)].join('|') : '');
function fdHome() { const d = FD; if (d.tile && d.el.parentNode && d.next !== d.el.nextSibling) bkFlip(() => d.el.parentNode.insertBefore(d.el, d.next?.parentNode === d.el.parentNode ? d.next : null)); }

function fdMove(x, y) {
  const d = FD, a = fdAim(x, y), was = d.aim, same = fdKey(a) === fdKey(was);
  d.x = x; d.y = y;
  d.aim = a;
  if (!same) {
    document.querySelectorAll('.fd-in,.fd-to').forEach(e => e.classList.remove('fd-in', 'fd-to'));
    clearTimeout(d.wait);
    if (a?.k === 'tile') a.el.classList.add('fd-in');
    else if (a?.k === 'row' || a?.k === 'bin') a.el.classList.add('fd-to');
    // al pararse sobre una cerrada de la barra, se abre
    if (a?.k === 'row' && a.el.getAttribute('aria-expanded') === 'false') d.wait = setTimeout(() => { if (FD !== d || !d.on) return; S.settings.open[a.up] = true; renderSidebar(); fdMark(); d.aim = null; fdMove(d.x, d.y); }, 600);
    if (a?.k === 'grid' && a.ref) { const at = a.before ? a.ref : a.ref.nextSibling; if (at !== d.el && at !== d.el.nextSibling) bkFlip(() => a.box.insertBefore(d.el, at)); }
    else if (!a || a.k === 'line') fdHome();
  }
  const L = $('#dropLine');
  if (a?.k === 'line') { const l = a.r.left + 10 + (a.up ? a.up.split('/').length : 0) * 22; L.hidden = false; L.style.left = l + 'px'; L.style.width = Math.max(40, a.r.right - l - 6) + 'px'; L.style.top = (a.before && !a.in ? a.r.top : a.r.bottom) - 1 + 'px'; } else L.hidden = true;
  // sobre una carpeta, se queda en su boca y casi no se mueve: se ve en cuál va a caer
  if (a?.k === 'tile') {
    const r = a.el.querySelector('.nbc').getBoundingClientRect(), s = fdFit(r), c = fdMouth(r, s);
    d.g.classList.add('in');
    d.g.style.transform = `translate(${c.x + (x - r.left - r.width / 2) * .08}px,${c.y + (y - r.top - r.height / 2) * .05}px) scale(${s})`;
  } else { d.g.classList.toggle('in', a?.k === 'row' || a?.k === 'bin'); fdPut(x, y, (a?.k === 'row' || a?.k === 'bin') && d.tile ? .5 : 1); }
}
const fdFit = r => (FD.tile ? r.width * .56 / FD.w : Math.min(.9, r.width * .8 / FD.w));
const fdMouth = (r, s) => ({ x: r.left + (r.width - FD.w * s) / 2, y: r.top + r.height * .5 - FD.h * s });

/* cerca del borde, la lista corre */
function fdRoll() {
  const d = FD;
  if (!d?.on) return;
  const b = [onPhone() ? $('#lp .lpl')?.scrollHeight > $('#lp .lpl')?.clientHeight + 4 ? $('#lp .lpl') : $('#lp') : vwEl, $('#sb .sbm')].find(e => { const r = e?.getBoundingClientRect(); return r?.width && d.x >= r.left && d.x <= r.right && !e.closest('[hidden]'); });
  if (b) {
    const r = b.getBoundingClientRect(), t = Math.max(r.top, 0), e = 54, v = d.y < t + e ? d.y - t - e : d.y > Math.min(r.bottom, innerHeight) - e ? d.y - Math.min(r.bottom, innerHeight) + e : 0, y = b.scrollTop;
    if (v && !(d.aim?.k === 'bin')) { b.scrollTop += Math.max(-14, Math.min(14, v / 4)); if (b.scrollTop !== y) fdMove(d.x, d.y); }
  }
  requestAnimationFrame(fdRoll);
}

/* ---------- soltarla ---------- */
function fdClean() { document.body.classList.remove('dragfold'); document.querySelectorAll('.fd-src,.fd-in,.fd-to').forEach(e => e.classList.remove('fd-src', 'fd-in', 'fd-to')); $('#dropLine').hidden = true; }
function fdDrop() {
  const d = FD, a = d.aim, g = d.g, f = d.f;
  clearTimeout(d.wait);
  FD = null;
  ndJustDropped = true;
  setTimeout(() => { ndJustDropped = false; }, 0);
  document.body.classList.remove('dragfold');
  $('#dropLine').hidden = true;
  const here = () => S?.folders.includes(f), end = () => { g.remove(); fdClean(); }, see = () => { renderSidebar(); bkFlip(bkSee); };
  if (a?.k === 'tile' && a.el.isConnected) return fdFall(d, a, () => { if (!here()) return end(); bkTake(f, a.up); fdClean(); see(); });
  if (a?.k === 'row' && a.el.isConnected) {
    const i = (a.el.querySelector('.bkm,svg') || a.el).getBoundingClientRect(), s = 18 / d.w;
    g.style.transition = '';
    g.animate([{ transform: g.style.transform, opacity: 1 }, { transform: `translate(${i.left + i.width / 2 - 9}px,${i.top + i.height / 2 - d.h * s / 2}px) scale(${s})`, opacity: .2 }], { duration: fdMs(FDT.in + 40), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => {
      g.remove();
      if (!here()) return end();
      bkTake(f, a.up);
      fdClean();
      see();
      const to = [...document.querySelectorAll('#sb .row[data-folder]')].find(e => e.dataset.folder === a.up)?.querySelector('.bkm');
      to?.animate([{ transform: 'none' }, { transform: 'scale(1.22)' }, { transform: 'none' }], { duration: fdMs(260), easing: 'cubic-bezier(.3,1.4,.5,1)' });
    };
    return;
  }
  if (a?.k === 'line') {
    g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fdMs(140), fill: 'forwards' }).onfinish = () => g.remove();
    const r = here() && bkTake(f, a.up, { ref: a.ref, before: a.before });
    fdClean();
    if (!r) return;
    see();
    [...document.querySelectorAll('#sb .row[data-folder]')].find(e => e.dataset.folder === r.to)?.animate([{ background: 'var(--flash)' }, { background: 'transparent' }], { duration: fdMs(700) });
    return;
  }
  if (a?.k === 'bin') { end(); fdBack(d); return deleteFolderDialog(f); }
  // en su hueco: el nuevo, o el que tenía
  const moved = a?.k === 'grid' && d.el.isConnected;
  if (!moved) fdBack(d);
  const c = (d.el.querySelector('.nbc') || d.el), b = c.isConnected ? c.getBoundingClientRect() : null;
  g.classList.remove('up');
  const fin = () => {
    end();
    if (!moved || !here()) return;
    const L = [...d.el.parentNode.querySelectorAll('[data-bk]')], i = L.indexOf(d.el), p = L[i - 1], n = L[i + 1];
    if ((p || n) && bkTake(f, bkUp(f), p ? { ref: p.dataset.bk } : { ref: n.dataset.bk, before: true })) see();
  };
  if (!b?.width) return fin();
  // las demás aún se están apartando: el hueco de verdad es donde acaba, no por donde va
  const m = new DOMMatrix(getComputedStyle(d.el).transform);
  g.animate([{ transform: g.style.transform, opacity: 1 }, { transform: `translate(${b.left - m.e}px,${b.top - m.f}px)`, opacity: d.tile ? 1 : 0 }], { duration: fdMs(FDT.back), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }).onfinish = fin;
}
function fdBack(d) { if (d.tile && d.el.parentNode && d.next !== d.el.nextSibling) bkFlip(() => d.el.parentNode.insertBefore(d.el, d.next?.parentNode === d.el.parentNode ? d.next : null)); }
/* cae dentro: baja por detrás del frente, el frente se cierra y la carpeta lo nota */
function fdFall(d, a, then) {
  const c = a.el.querySelector('.nbc'), r = c.getBoundingClientRect(), s = (() => { FD = d; const v = [fdFit(r)]; v.push(fdMouth(r, v[0])); FD = null; return v; })(), k = document.createElement('span');
  const now = d.g.getBoundingClientRect(), z = now.width / d.w || s[0];
  k.className = 'fd-k';
  k.style.width = d.w + 'px';
  k.innerHTML = d.g.innerHTML;
  if (!d.tile) k.classList.add('row');
  d.g.remove();
  c.insertBefore(k, c.querySelector('.nbc-f'));
  const at = (x, y, q) => `translate(${x - r.left}px,${y - r.top}px) scale(${q})`, m = s[1];
  k.animate([{ transform: at(now.left, now.top, z), easing: 'cubic-bezier(.2,.8,.2,1)' }, { transform: at(m.x, m.y, s[0]), offset: .22, easing: 'cubic-bezier(.4,0,.2,1)' }, { transform: at(m.x, m.y + r.height * .46, s[0] * .96) }], { duration: fdMs(FDT.fall + 80), fill: 'forwards' }).onfinish = () => {
    a.el.classList.remove('fd-in');
    c.animate([{ transform: 'none' }, { transform: 'scale(1.035)' }, { transform: 'none' }], { duration: fdMs(280), easing: 'cubic-bezier(.4,0,.2,1)' });
    setTimeout(() => { k.remove(); then(); }, fdMs(260));
  };
}
/* se suelta sin hacer nada */
function fdStop() { const d = FD; if (!d) return; clearTimeout(d.wait); clearTimeout(d.t); FD = null; if (!d.on) return; fdBack(d); d.g.remove(); fdClean(); }

/* con el ratón */
document.addEventListener('pointerdown', e => {
  if (e.button || e.pointerType === 'touch' || onPhone() || !S || FD) return;
  const el = fdFrom(e.target);
  if (el) FD = { f: fdPath(el), el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false };
});
addEventListener('pointermove', e => {
  if (!FD || FD.touch) return;
  if (!FD.on) {
    if (Math.hypot(e.clientX - FD.x0, e.clientY - FD.y0) < 6) return;
    FD.x = FD.x0; FD.y = FD.y0;
    fdLift();
    fdRoll();
  }
  fdMove(e.clientX, e.clientY);
});
addEventListener('pointerup', () => { if (!FD || FD.touch) return; if (FD.on) fdDrop(); else FD = null; });
addEventListener('pointercancel', () => { if (FD && !FD.touch) fdStop(); });
addEventListener('blur', () => { if (FD?.on) fdStop(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && FD?.on) { e.preventDefault(); e.stopImmediatePropagation(); fdStop(); ndJustDropped = true; addEventListener('click', () => setTimeout(() => { ndJustDropped = false; }, 0), { once: true, capture: true }); setTimeout(() => { ndJustDropped = false; }, 2000); } }, true);

/* con el dedo: mantenida, se levanta. Si se suelta en el sitio, sus opciones */
document.addEventListener('touchstart', e => {
  if (FD) return fdStop();
  const el = S && onPhone() && e.touches.length === 1 && !SEL.on && fdFrom(e.target);
  if (!el) return;
  const t = e.touches[0], d = FD = { f: fdPath(el), el, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, on: false, touch: true };
  d.t = setTimeout(() => { if (FD !== d) return; if (!el.isConnected) return fdStop(); navigator.vibrate?.(8); fdLift(); fdRoll(); }, FDT.hold);
}, { passive: true });
addEventListener('touchmove', e => {
  const d = FD, t = e.touches[0];
  if (!d?.touch) return;
  const far = Math.hypot(t.clientX - d.x0, t.clientY - d.y0) > 8;
  if (!d.on) { if (far) fdStop(); return; }
  e.preventDefault();
  e.stopImmediatePropagation();
  if (far) d.go = true;
  if (d.go) fdMove(t.clientX, t.clientY);
}, { passive: false, capture: true });
addEventListener('touchend', e => {
  const d = FD;
  if (!d?.touch) return;
  if (!d.on) return fdStop();
  e.preventDefault();
  e.stopImmediatePropagation();
  if (d.go) return fdDrop();
  fdStop();
  folderMenu({ dataset: { fmenu: d.f }, x: d.x, y: d.y });
}, { passive: false, capture: true });
addEventListener('touchcancel', () => { if (FD?.touch) fdStop(); }, true);
