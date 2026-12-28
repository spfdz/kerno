/* ---------- las carpetas ----------
   Son S.folders y n.folder; el icono y el color van en S.fic[f] = { i: icono, c: color }.
   En el móvil y la tableta se ven en Notas, encima de las notas sueltas; en el ordenador están en la página Todas las notas
   (VW.tab = 'books') y, en la barra, dentro de ella. VW.f es la carpeta que está abierta en esa página. */
/* De momento todas son de este color. Con null, cada una lleva el suyo, que sigue guardado, y se puede elegir al crearla. */
const BKHUE = 'blue';
const NBC = { blue: '#2f6fd6', green: '#2b7a5c', orange: '#b85c22', violet: '#6b57c8', pink: '#b5416f', teal: '#23707f', sand: '#87693f', ink: '#434855' };
const NBCN = { blue: ['Azul', 'Blue'], green: ['Verde', 'Green'], orange: ['Naranja', 'Orange'], violet: ['Violeta', 'Violet'], pink: ['Rosa', 'Pink'], teal: ['Turquesa', 'Teal'], sand: ['Arena', 'Sand'], ink: ['Gris', 'Grey'] };
const BKO = 'a2.500 2.500 0 0 1 2.500-2.500h3a2.500 2.500 0 0 1 1.900.9l1 1.100H18a2.500 2.500 0 0 1 2.500 2.500';
const BKI = `<path d="M3.500 7${BKO}v7.500a2.500 2.500 0 0 1-2.500 2.500H6a2.500 2.500 0 0 1-2.500-2.500z"/>`;
const BKADD = `<path d="M11.500 19.500H6a2.500 2.500 0 0 1-2.500-2.500V7${BKO}v2"/><path d="M17.500 14v6.500M14.250 17.250h6.500"/>`, BKIN = `<path d="M11.500 19.500H6a2.500 2.500 0 0 1-2.500-2.500V7${BKO}v2"/><path d="M21 17.250h-7M17 14.250l-3 3 3 3"/>`, BKOUT = `<path d="M11.500 19.500H6a2.500 2.500 0 0 1-2.500-2.500V7${BKO}v2"/><path d="M14 17.250h7M18 14.250l3 3-3 3"/>`;

/* Una carpeta sin color toma el que menos se usa, o el de aquella en la que está, y se lo queda. */
function bkKey(f) {
  if (BKHUE) return BKHUE;
  const c = S.fic?.[f]?.c;
  if (NBC[c]) return c;
  const up = f.includes('/') ? f.split('/')[0] : '';
  let k;
  if (up) k = bkKey(up);
  else {
    const used = {};
    for (const x of S.folders) if (!x.includes('/') && NBC[S.fic?.[x]?.c]) used[S.fic[x].c] = (used[S.fic[x].c] || 0) + 1;
    k = Object.keys(NBC).sort((a, b) => (used[a] || 0) - (used[b] || 0))[0];
  }
  if (S.folders.includes(f)) { (S.fic ||= {})[f] = { i: '', t: 0, ...S.fic[f], c: k }; clearTimeout(bkKey.t); bkKey.t = setTimeout(() => S && save(), 1500); }
  return k;
}
const bkCol = f => NBC[bkKey(f)];
/* Una carpeta es su camino: «Personal/Casa». Van por su nombre hasta que se ordenan a mano: entonces cada una lleva su sitio en
   S.fic[f].o, y las que se crean después van al final. */
const bkUp = f => f.slice(0, Math.max(0, f.lastIndexOf('/')));
const bkWay = f => f.replaceAll('/', ' › ');
const bkO = f => S.fic?.[f]?.o ?? 1e9;
const bkAt = up => S.folders.filter(f => bkUp(f) === up).sort((a, b) => bkO(a) - bkO(b) || a.localeCompare(b));
const bkTops = () => bkAt(''), bkKids = bkAt, bkIn = f => S.folders.filter(k => k.startsWith(f + '/'));
/* las fijadas, por el orden en que se fijaron */
const bkPins = () => S.folders.filter(f => S.fic?.[f]?.p).sort((a, b) => S.fic[a].p - S.fic[b].p || a.localeCompare(b));
function bkPin(f, on = !S.fic?.[f]?.p) {
  const set = v => { (S.fic ||= {})[f] = { i: '', ...S.fic[f], t: Date.now() }; v ? (S.fic[f].p = Date.now()) : delete S.fic[f].p; save(); renderSidebar(); bkFlip(bkSee); };
  set(on);
  toast(on ? LX('Carpeta fijada', 'Folder pinned') : LX('Carpeta desfijada', 'Folder unpinned'), { label: 'Deshacer', fn: () => S.folders.includes(f) && set(!on) });
}
const bkTree = (up = '') => bkAt(up).flatMap(f => [f, ...bkTree(f)]);
/* las notas de una carpeta, con las de las que tiene dentro; own: solo las suyas */
const bkNotes = (f, own) => notesList().filter(n => n.folder === f || (!own && n.folder.startsWith(f + '/')));
const bkLoose = () => { const F = new Set(S.folders); return notesList().filter(n => !n.folder || !F.has(n.folder)); };
const notesN = k => LX(k === 1 ? '1 nota' : `${k} notas`, k === 1 ? '1 note' : `${k} notes`);
const bkCount = f => { const k = bkNotes(f).length, s = bkKids(f).length; return (k || !s ? notesN(k) : '') + (s ? (k ? ' · ' : '') + LX(s === 1 ? '1 carpeta' : `${s} carpetas`, s === 1 ? '1 folder' : `${s} folders`) : ''); };

/* ---------- el dibujo ----------
   Detrás, el fondo con su pestaña; en medio, las hojas, si tiene notas; delante, el frente, que se inclina al abrirla. El icono va
   aparte del frente: solo baja con él, y así mide siempre lo mismo. Todas las carpetas de una pantalla son del mismo tamaño (--fw). */
const BKB = 'M8 6h31c3 0 5 1 7 3l5 5h63c5 0 8 3 8 8v68c0 6-3 9-9 9H9c-6 0-9-3-9-9V14c0-5 3-8 8-8z';
const bkCover = (col, ic, k = 0, open = 0) => `<span class="nbc${open ? ' open' : ''}" style="--nc:${col}" aria-hidden="true"><svg viewBox="0 0 122 100" preserveAspectRatio="none"><path d="${BKB}"/></svg>${k > 1 ? '<i class="nbc-s two"></i>' : ''}${k ? '<i class="nbc-s"></i>' : ''}<i class="nbc-f"></i>${ic ? `<i class="nbc-i">${icoHTML(ic, 26)}</i>` : ''}</span>`;
const bkFold = (f, open) => bkCover(bkCol(f), folIc(f), bkNotes(f).length, open);
// en pequeño, para la barra, los menús y las listas
const bkMark = (col, sz, ic = '') => `<span class="bkm" style="--nc:${col};--bs:${sz}px" aria-hidden="true"><svg viewBox="0 0 122 100"><path d="${BKB}"/><rect y="30" width="122" height="69" rx="10"/></svg>${ic ? `<span class="folic">${icoHTML(ic, Math.round(sz * .56))}</span>` : ''}</span>`;
const bkMini = (f, sz = 18) => bkMark(bkCol(f), sz, sz < 16 ? '' : folIc(f));
const bkShort = f => { const k = bkNotes(f).length; return k ? notesN(k) : bkCount(f); };
const bkTile = f => `<button class="nbk" data-bk="${esc(f)}" aria-label="${esc(folderName(f))}, ${esc(bkCount(f))}">${bkFold(f)}<b translate="no">${esc(folderName(f))}</b><small>${esc(bkShort(f))}</small></button>`;
const bkNew = f => `<button class="nbk nbn" data-bknew="${esc(f)}" aria-label="${LX('Nueva carpeta', 'New folder')}"><span class="nbn-i"><svg viewBox="0 0 122 100" preserveAspectRatio="none"><path d="${BKB}"/></svg>${sv(PI.plus, 26)}</span><b>${LX('Nueva', 'New')}</b></button>`;
// si la última fila está llena, el botón de crear no abre otra él solo
const bkNewRow = () => `<button class="bk-all" data-bknew="">${sv(PI.plus, 18)}<span>${LX('Nueva carpeta', 'New folder')}</span></button>`;
const bkGrid = (L, up = '', add = 1) => `<section class="bks" aria-label="${LX('Carpetas', 'Folders')}">${L.map(bkTile).join('')}${add ? bkNew(up) : ''}</section>`;
/* Con muchas, en el móvil se ven las primeras y el resto se despliega: las notas sueltas no se quedan al final de todo */
let BKALL = 0;
function bkShelf() {
  const L = bkTops(), max = PH.tab ? 7 : 8;
  if (!L.length) return `<button class="bk1" data-bknew="">${bkMark(NBC.blue, 38)}<span><b>${LX('Crea una carpeta', 'Create a folder')}</b><small>${LX('Para juntar las notas de lo mismo.', 'To keep notes about the same thing together.')}</small></span>${sv(PI.plus, 22)}</button>`;
  const cut = !BKALL && L.length > max + 1, V = cut ? L.slice(0, max) : L, full = V.length % (PH.tab ? 2 : 3) === 0;
  return bkGrid(V, '', !full) + (full ? bkNewRow() : '') + (cut || (BKALL && L.length > max + 1) ? `<button class="bk-all" data-bkall>${cut ? LX(`Ver las ${L.length} carpetas`, `See all ${L.length} folders`) : LX('Ver menos', 'See fewer')}</button>` : '');
}

/* ---------- por dentro ---------- */
const bkActs = f => `<div class="bk-a"><button class="btn pri" data-bkw="${esc(f)}">${sv(PI.pen, 18)}<span>${tr('Nueva nota')}</span></button><button class="btn" data-bkin="${esc(f)}">${sv(BKIN, 18)}<span>${LX('Meter notas', 'Add notes')}</span></button><button class="btn bk-n1" data-bknew="${esc(f)}" aria-label="${LX('Nueva carpeta', 'New folder')}">${sv(BKADD, 18)}<span>${LX('Nueva carpeta', 'New folder')}</span></button></div>`;
const bkHead = f => `<header class="bk-h"><button class="bk-c" data-bkedit="${esc(f)}" aria-label="${LX('Cambiar el nombre y el icono', 'Change the name and the icon')}" title="${LX('Nombre e icono', 'Name and icon')}">${bkFold(f, 1)}</button><div><h1 translate="no">${esc(folderName(f))}</h1><p>${f.includes('/') ? `<span translate="no">${esc(LX('Dentro de ', 'Inside ') + bkWay(bkUp(f)))}</span> · ` : ''}${esc(bkCount(f))}</p></div></header>${bkActs(f)}`;
const bkSubs = f => { const K = bkKids(f); return K.length ? `<section class="bks" aria-label="${LX('Carpetas dentro', 'Folders inside')}">${K.map(bkTile).join('')}</section>` : ''; };
const bkEmpty = f => `<div class="ph-none bk-0"><b>${LX('Esta carpeta está vacía', 'This folder is empty')}</b><p>${LX('Escribe una nota nueva o mete aquí las que ya tienes.', 'Write a new note or add the ones you already have.')}</p></div>`;

/* ---------- la página del ordenador ---------- */
const bkRow = (n, all) => `<button class="bkn${SEL.on && SEL.ids.has(n.id) ? ' pk' : ''}" data-id="${n.id}"><i data-pick title="${LX('Seleccionar', 'Select')}"><em class="lck${SEL.on && SEL.ids.has(n.id) ? ' on' : ''}" aria-hidden="true">${sv(SLI.check, 14)}</em>${isIco(n.icon) ? icoHTML(n.icon, 20) : sv(PI.notes, 19)}</i><span><b>${esc(titleOf(n))}${n.pinned && !all ? sv(PI.pin, 13) : ''}</b><small>${lkTag(n, 14)}${esc(sumUp(n) || tr('Sin contenido'))}</small></span>${all && n.folder ? `<span class="bkn-f" translate="no">${bkMini(n.folder, 15)}<span>${esc(folderName(n.folder))}</span></span>` : ''}<time>${esc(phWhen(S.settings.sort === 'created' ? n.created : edOf(n)))}</time></button>`;
/* como se ordena la lista de notas; de lo que se ve, en su orden, sale lo que se elige de una vez (BKV) */
let BKV = [];
function bkSortN(L) {
  const so = S.settings.sort, O = so === 'manual' ? new Map((S.order || []).map((id, i) => [id, i])) : null, at = n => O.get(n.id) ?? -1;
  return L.slice().sort((a, b) => (so === 'name' ? titleOf(a).localeCompare(titleOf(b)) : so === 'created' ? b.created - a.created : (O && at(a) - at(b)) || edOf(b) - edOf(a)));
}
/* las notas, por fechas si se ordenan por fecha */
function bkRows(L, all) {
  const R = bkSortN(L), V = all ? R : R.sort((a, b) => !!b.pinned - !!a.pinned), cut = V.slice(0, VW.cap), G = all ? simGroups(cut) : [['', cut]];
  BKV.push(...cut);
  return G.map(([t, N]) => `${t ? `<h3 class="bk-d">${esc(t)}</h3>` : ''}<div class="bkns">${N.map(n => bkRow(n, all)).join('')}</div>`).join('') + (V.length > cut.length ? restBtn(V.length - cut.length) : '');
}
const bkSelBar = () => `<div class="bk-sl"><button class="lnk2" id="selA"></button><button class="ib" id="selX" aria-label="${LX('Dejar de seleccionar', 'Stop selecting')}" title="${LX('Dejar de seleccionar', 'Stop selecting')}">${IC.x}</button></div>`;
const bkTools = f => (SEL.on ? bkSelBar() : `<button class="ib" data-bksort aria-haspopup="menu" aria-label="${tr('Ordenar')}" title="${tr('Ordenar')}">${IC.sort}</button><button class="ib" data-bksel aria-label="${LX('Seleccionar notas', 'Select notes')}" title="${LX('Seleccionar notas', 'Select notes')}">${sv(PI.sel, 19)}</button>${f ? `<button class="ib" data-bkmenu="${esc(f)}" aria-label="${LX('Opciones de la carpeta', 'Folder options')}" title="${tr('Opciones')}">${IC.dots}</button>` : ''}`);
/* Todas las notas: lo fijado, las carpetas y, debajo, cada nota esté donde esté */
function bkPage() {
  const f = VW.f, h2 = (t, k, x = '') => `<div class="bk-s"><h2>${t}<span>${k}</span></h2>${x}</div>`;
  BKV = [];
  if (f) { const own = bkNotes(f, 1), K = bkSubs(f); return `<div class="bk-top"><button class="bk-b" data-bkback>${sv('<path d="M15 6l-6 6 6 6"/>', 16)}<span${bkUp(f) ? ' translate="no"' : ''}>${bkUp(f) ? esc(folderName(bkUp(f))) : tr('Todas las notas')}</span></button><span></span>${bkTools(f)}</div>${bkHead(f)}${K}${own.length ? bkRows(own) : K ? '' : bkEmpty(f)}`; }
  const N = notesList(), P = bkPins(), L = bkTops().filter(x => !P.includes(x)), pn = bkSortN(N.filter(n => n.pinned)), rest = N.filter(n => !n.pinned), any = P.length + pn.length, cut = !BKALL && L.length > 11; // con muchas, las notas no se quedan al final de todo
  BKV.push(...pn);
  return `<div class="bk-hh"><h1>${tr('Todas las notas')}</h1><span></span>${bkTools()}</div>
  ${any ? `${h2(tr('Fijadas'), any)}${P.length ? `<section class="bks pins" aria-label="${LX('Carpetas fijadas', 'Pinned folders')}">${P.map(bkTile).join('')}</section>` : ''}${pn.length ? `<div class="bkns">${pn.map(n => bkRow(n, 1)).join('')}</div>` : ''}` : ''}
  ${h2(LX('Carpetas', 'Folders'), L.length || '', S.folders.length ? `<button class="bk-nw" data-bknew="">${sv(PI.plus, 16)}${LX('Nueva', 'New')}</button>` : `<p>${LX('Junta en una carpeta las notas de lo mismo: una asignatura, un viaje, el trabajo.', 'Keep notes about the same thing in a folder: a subject, a trip, work.')}</p>`)}${L.length || !S.folders.length ? bkGrid(cut ? L.slice(0, 10) : L, '', S.folders.length ? 0 : 1) : ''}${cut || (BKALL && L.length > 11) ? `<button class="bk-all" data-bkall>${cut ? LX(`Ver las ${L.length} carpetas`, `See all ${L.length} folders`) : LX('Ver menos', 'See fewer')}</button>` : ''}
  ${rest.length ? `${h2(tr('Notas'), rest.length)}${bkRows(rest, 1)}` : ''}`;
}

/* ---------- abrirla: las hojas salen ----------
   El frente se inclina, la carpeta va hasta su sitio, arriba, y se queda abierta; sus hojas salen y son las notas. */
const BKT = { fade: 130, flap: 300, move: 380, row: 400, each: 45 };
let bkEnd = null; // acaba de golpe la que se está abriendo o cerrando
function bkOpen(f, from) {
  const c = from?.querySelector?.('.nbc'), r = c?.getBoundingClientRect(), go = () => (onPhone() ? showList({ kind: 'folder', val: f }) : openView('books', { f })), box = onPhone() ? $('#lp') : vwEl;
  if ($('.bko.wait')) return; // aún se está tocando la de antes; si ya se ve por dentro, se puede entrar en otra
  bkEnd?.();
  if (!r?.width || RM() || !c.animate) return go();
  const at = () => [onPhone() ? phWhere() : '', filt.kind, filt.val, VW.open, VW.tab, VW.f, !!$('#cx'), S?.notes[cur]?.id, document.body.classList.contains('lp-open')].join();
  const o = document.createElement('div'), k = c.cloneNode(true), was = at(), soft = 'cubic-bezier(.2,.8,.2,1)', T0 = performance.now(), old = [...box.children];
  o.className = 'bko wait';
  o.setAttribute('aria-hidden', 'true');
  o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  o.append(k);
  document.body.append(o);
  c.style.visibility = 'hidden';
  void k.offsetWidth;
  k.classList.add('open'); // el frente, las hojas y el icono, en books.css
  const out = old.map(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: BKT.fade, fill: 'forwards' }));
  let to, now = was;
  const end = () => { if (bkEnd === end) bkEnd = null; o.remove(); c.style.visibility = ''; if (to) to.style.visibility = ''; out.forEach(a => a.cancel()); };
  bkEnd = end;
  setTimeout(() => {
    if (!S || !o.isConnected || at() !== was) return end(); // si mientras tanto se ha ido a otro sitio, no se le hace volver
    o.classList.remove('wait');
    go();
    now = at();
    out.forEach(a => a.cancel());
    to = box.querySelector('.bk-h .nbc');
    if (!to) return end();
    box.querySelector('.lpl.in')?.classList.remove('in'); // la entrada de siempre, no: ya entra así
    box.querySelector('.vwrap.vin')?.classList.remove('vin');
    const q = to.getBoundingClientRect(), dx = q.left - r.left, dy = q.top - r.top;
    to.style.visibility = 'hidden';
    const mv = o.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px)` }], { duration: BKT.move, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
    const L = [...box.querySelectorAll('.li[data-id],.bkn[data-id]')].filter(e => e.getBoundingClientRect().top < innerHeight).slice(0, 12), each = N => Math.min(BKT.each, 280 / N), all = BKT.move * .62 + L.length * each(L.length || 1) + BKT.row;
    const show = (e, delay) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay, fill: 'backwards' });
    for (const e of box.querySelectorAll('.bk-bar,.bk-top,.bk-h>div')) show(e, BKT.move * .4);
    // las hojas salen por detrás de la carpeta, de los botones y de las carpetas de dentro
    for (const e of box.querySelectorAll('.bk-h,.bk-a,.lpl>.bks,.vbody>.bks,.bk-0')) { e.animate([{ zIndex: 30 }, { zIndex: 30 }], { duration: all }); if (!e.matches('.bk-h')) show(e, BKT.move * .7); }
    L.forEach((e, i) => {
      const b = e.getBoundingClientRect(), w = q.width * .82, delay = BKT.move * .62 + i * each(L.length), p = document.createElement('em');
      p.className = 'bko-s';
      e.append(p);
      e.animate([{ transformOrigin: '0 0', transform: `translate(${q.left + (q.width - w) / 2 - b.left}px,${q.top + q.height * .3 - b.top}px) scale(${w / b.width},.5)`, opacity: 0, zIndex: 20 - i }, { opacity: 1, offset: .16 }, { transformOrigin: '0 0', transform: 'none', opacity: 1, zIndex: 20 - i }], { duration: BKT.row, delay, easing: soft, fill: 'backwards' });
      p.animate([{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: BKT.row, delay, fill: 'both' }).onfinish = () => p.remove();
    });
    mv.onfinish = end;
  }, BKT.fade);
  // si se va a otro sitio a medias, la carpeta no se queda encima
  const see = () => { if (!o.isConnected) return; if (at() !== now || performance.now() - T0 > 2000) return end(); requestAnimationFrame(see); };
  requestAnimationFrame(see);
}

/* ---------- cerrarla: las hojas entran ----------
   Lo mismo al revés y en la mitad de tiempo. La pantalla cambia al momento; lo que se mueve son copias, así que se puede seguir
   tocando. Si la carpeta no está a la vista, arriba o en la cuadrícula, se vuelve sin más. */
const BKS = { row: 210, each: 10, wait: 150, move: 300 };
function bkShut(go) {
  const box = onPhone() ? $('#lp') : vwEl, f = onPhone() ? filt.val : VW.f, c = box.querySelector('.bk-h .nbc'), r = c?.getBoundingClientRect(), B = box.getBoundingClientRect();
  bkEnd?.();
  if (!f || !r?.width || r.top < B.top - 8 || RM() || !c.animate) return go();
  const o = document.createElement('div'), copy = e => {
    const b = e.getBoundingClientRect(), k = e.cloneNode(true);
    [k, ...k.querySelectorAll('[id],[data-id],[data-bk]')].forEach(x => ['id', 'data-id', 'data-bk'].forEach(a => x.removeAttribute(a)));
    k.classList.add('bko-c');
    k.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
    return [k, b];
  };
  const see = e => { const b = e.getBoundingClientRect(); return b.width && b.top < innerHeight && b.bottom > 0; };
  const rows = [...box.querySelectorAll('.li[data-id],.bkn[data-id]')].filter(see).slice(0, 12).map(copy), rest = [...box.querySelectorAll('.bk-bar,.bk-top,.bk-a,.bk-h,.lpl>.bks,.vbody>.bks')].filter(see).map(copy), k = c.cloneNode(true);
  o.className = 'bko-b';
  o.inert = true;
  rest.forEach(([e]) => { const x = e.matches('.bk-h') && e.querySelector('.bk-c'); if (x) x.style.visibility = 'hidden'; const t = e.querySelector('h1'); if (t) { const n = document.createElement('div'); n.className = 'bk-n'; n.textContent = t.textContent; t.replaceWith(n); } }); // que no haya dos títulos
  k.classList.add('bko-c');
  k.style.cssText += `;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  go();
  box.querySelector('.lpl.in')?.classList.remove('in');
  box.querySelector('.vwrap.vin')?.classList.remove('vin');
  const news = [...box.children];
  let to = [...box.querySelectorAll('[data-bk]')].find(e => e.dataset.bk === f)?.querySelector('.nbc');
  if (to && !see(to)) to.closest('.nbk').scrollIntoView({ block: 'center' });
  o.append(...rows.map(x => x[0]).reverse(), ...rest.map(x => x[0]), k);
  box.append(o);
  const end = () => { if (bkEnd === end) bkEnd = null; o.remove(); if (to) to.style.visibility = ''; };
  bkEnd = end;
  news.forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: BKS.wait * .8, fill: 'backwards' }));
  rest.forEach(([e]) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }));
  rows.forEach(([e, b], i) => {
    const w = r.width * .82, delay = i * BKS.each, p = document.createElement('em');
    p.className = 'bko-s';
    e.append(p);
    p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: BKS.row * .4, delay, fill: 'both' });
    e.animate([{ transformOrigin: '0 0', transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transformOrigin: '0 0', transform: `translate(${r.left + (r.width - w) / 2 - b.left}px,${r.top + r.height * .3 - b.top}px) scale(${w / b.width},.5)`, opacity: 0 }], { duration: BKS.row, delay, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
  });
  const q = to?.getBoundingClientRect(), mv = k.animate(q ? [{ transform: 'none' }, { transform: `translate(${q.left - r.left}px,${q.top - r.top}px)` }] : [{ opacity: 1 }, { opacity: 0 }], { duration: BKS.move, delay: BKS.wait, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
  if (to) to.style.visibility = 'hidden';
  setTimeout(() => k.classList.remove('open'), BKS.wait * .8);
  mv.onfinish = end;
}

/* ---------- crear una o cambiarla ---------- */
function bkDialog(f, o = {}) {
  const up = f != null ? bkUp(f) : o.parent || '', id = f != null ? 'rn' : 'fn';
  const v = { c: BKHUE || (f != null ? bkKey(f) : up ? bkKey(up) : (() => { const U = bkTops().map(bkKey); return Object.keys(NBC).sort((a, b) => U.filter(x => x === a).length - U.filter(x => x === b).length)[0]; })()), i: f != null ? folIc(f) : '' };
  const d = modal(`<h2>${f != null ? LX('Nombre e icono', 'Name and icon') : up ? esc(LX(`Nueva carpeta en ${folderName(up)}`, `New folder in ${folderName(up)}`)) : LX('Nueva carpeta', 'New folder')}</h2><form id="${f != null ? 'rf' : 'ff'}" class="bkf"><div class="bkf-c"></div><div><label for="${id}">${tr('Nombre')}</label><input class="inp" id="${id}" maxlength="40" autocomplete="off" placeholder="${LX('Biología, Viajes, Trabajo…', 'Biology, Trips, Work…')}" value="${f != null ? esc(folderName(f)) : ''}" autofocus><div class="err" id="${f != null ? 're' : 'fe'}" role="alert"></div>${BKHUE ? '' : `<div class="bkf-s" role="radiogroup" aria-label="${LX('Color', 'Colour')}">${Object.entries(NBC).map(([k, c]) => `<button type="button" role="radio" data-nc="${k}" aria-label="${LX(...NBCN[k])}" title="${LX(...NBCN[k])}"><i style="background:${c}"></i></button>`).join('')}</div>`}<button type="button" class="btn sm bkf-i" data-ficb></button></div><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${f != null ? tr('Guardar') : LX('Crear', 'Create')}</button></div></form>`);
  d.classList.add('bkd');
  const i = d.querySelector('.inp'), er = d.querySelector('.err'), ib = d.querySelector('[data-ficb]');
  const draw = () => {
    d.querySelector('.bkf-c').innerHTML = bkCover(NBC[v.c], v.i, f != null ? bkNotes(f).length : 0);
    d.querySelectorAll('[data-nc]').forEach(b => { const on = b.dataset.nc === v.c; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    ib.innerHTML = `${v.i ? icoHTML(v.i, 18) : sv(PI.plus, 16)}<span>${v.i ? tr('Cambiar icono…') : LX('Poner un icono…', 'Add an icon…')}</span>`;
  };
  draw();
  i.addEventListener('input', () => { er.textContent = ''; });
  ib.addEventListener('click', () => iconPick(ib, v.i, x => { v.i = x; draw(); ib.focus({ preventScroll: true }); }));
  d.querySelector('.bkf-s')?.addEventListener('click', e => { const b = e.target.closest('[data-nc]'); if (b) { v.c = b.dataset.nc; draw(); } });
  d.querySelector('.bkf-s')?.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], K = Object.keys(NBC);
    if (!k) return;
    e.preventDefault();
    v.c = K[(K.indexOf(v.c) + k + K.length) % K.length];
    draw();
    d.querySelector('[data-nc].on').focus();
  });
  d.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const name = i.value.trim(), to = up ? up + '/' + name : name;
    if (!name) { i.focus(); return er.textContent = tr('Escribe un nombre.'); }
    if (name.includes('/')) return er.textContent = tr('El nombre no puede llevar «/».');
    if (to !== f && S.folders.some(x => x.toLowerCase() === to.toLowerCase())) return er.textContent = LX('Ya hay una carpeta con ese nombre.', 'There is already a folder with that name.');
    if (f == null) { S.folders.push(to); if (S.fic) delete S.fic[to]; if (up) S.settings.open[up] = true; } else if (to !== f) bkRename(f, to);
    (S.fic ||= {})[to] = { ...S.fic[to], i: v.i, ...(BKHUE ? {} : { c: v.c }), t: Date.now() };
    save();
    closeModal();
    renderSidebar();
    if (o.then) return o.then(to);
    bkSee();
    if (f == null) toast(LX('Carpeta creada', 'Folder created'));
  });
}
function bkRename(f, to) {
  const mv = x => (x === f ? to : x.startsWith(f + '/') ? to + x.slice(f.length) : x), t = Date.now(), old = S.folders.filter(x => mv(x) !== x), X = {};
  S.fic ||= {};
  for (const x of old) { X[mv(x)] = { i: '', ...S.fic[x], t }; delete X[mv(x)].g; }
  bkGone(old);
  Object.assign(S.fic, X);
  S.folders = S.folders.map(mv);
  Object.values(S.notes).forEach(n => { if (n.folder && mv(n.folder) !== n.folder) flagNote(n, 'folder', mv(n.folder)); });
  S.trash.forEach(x => { x.note.folder = mv(x.note.folder || ''); });
  S.chats?.forEach(c => { if (c.folders?.length) c.folders = c.folders.map(mv); });
  for (const k of Object.keys(S.settings.open)) if (mv(k) !== k) { S.settings.open[mv(k)] = S.settings.open[k]; delete S.settings.open[k]; }
  if (filt.kind === 'folder') filt.val = mv(filt.val);
  if (VW.f) VW.f = mv(VW.f);
}
/* Lo que ya no está se recuerda (g), para que otro dispositivo no lo traiga de vuelta. Si dentro hay alguna nota, vuelve. */
function bkGone(L) { const t = Date.now(); S.fic ||= {}; for (const x of L) S.fic[x] = { i: '', g: 1, t }; }
function bkTidy() {
  const was = S.folders.slice().sort().join('\n'), used = new Set();
  for (const n of Object.values(S.notes)) for (let f = n.folder || ''; f; f = bkUp(f)) used.add(f);
  for (const f of S.folders) if (!S.fic?.[f]?.g) for (let u = bkUp(f); u; u = bkUp(u)) used.add(u);
  for (const f of used) { if (S.fic?.[f]?.g) delete S.fic[f].g; if (!S.folders.includes(f)) S.folders.push(f); }
  S.folders = S.folders.filter(f => !S.fic?.[f]?.g);
  return S.folders.slice().sort().join('\n') !== was;
}
/* lo que se ve de las carpetas se pone al día */
function bkSee() { if (document.body.classList.contains('lp-open')) renderList(); if (VW.open) renderView(); }
const folderDialog = (parent, then) => bkDialog(null, { parent, then }), renameFolderDialog = f => bkDialog(f);
function deleteFolderDialog(f) {
  const k = bkNotes(f).length + allNotes().filter(n => n.arch && (n.folder === f || n.folder.startsWith(f + '/'))).length, s = bkIn(f).length;
  const d = modal(`<h2>${esc(LX(`Eliminar «${folderName(f)}»`, `Delete “${folderName(f)}”`))}</h2><p>${k ? LX(`${k === 1 ? 'Su nota no se borra: queda suelta' : `Sus ${k} notas no se borran: quedan sueltas`} en Notas.`, k === 1 ? 'Its note is not deleted: it stays loose in Notes.' : `Its ${k} notes are not deleted: they stay loose in Notes.`) : LX('Está vacío.', 'It is empty.')}${s ? ' ' + LX('También se eliminan las carpetas que tiene dentro.', 'The folders inside it are deleted too.') : ''}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="ok">${LX('Eliminar carpeta', 'Delete folder')}</button></div>`);
  d.querySelector('#ok').addEventListener('click', () => {
    const inn = x => x === f || x.startsWith(f + '/'), F = S.folders.slice(), fic = { ...S.fic }, N = Object.values(S.notes).filter(n => inn(n.folder)).map(n => [n, n.folder]);
    const at = filt.kind === 'folder' && inn(filt.val);
    S.folders = S.folders.filter(x => !inn(x));
    bkGone(F.filter(inn));
    N.forEach(([n]) => { flagNote(n, 'folder', ''); });
    if (VW.f && inn(VW.f)) VW.f = bkUp(f);
    save();
    closeModal();
    if (at) { if (onPhone()) showList(bkUp(f) ? { kind: 'folder', val: bkUp(f) } : { kind: 'all' }); else { filt = { kind: 'all' }; closeList(); } }
    renderSidebar();
    bkSee();
    toast(LX('Carpeta eliminada', 'Folder deleted'), { label: 'Deshacer', fn: () => { const t = Date.now(); S.folders = F; for (const x of F.filter(inn)) S.fic[x] = { i: '', ...fic[x], t }; N.forEach(([n, x]) => { if (S.notes[n.id]) flagNote(n, 'folder', x); }); save(); renderSidebar(); bkSee(); } });
  });
}
function folderMenu(btn) {
  const f = btn.dataset.fmenu;
  popMenu(btn, [
    { label: LX('Nueva nota aquí', 'New note here'), ic: PI.pen, fn: () => newNoteOpen(f) },
    { label: LX('Meter notas…', 'Add notes…'), ic: BKIN, fn: () => bkPick(f) },
    { label: LX('Nueva carpeta dentro…', 'New folder inside…'), ic: BKADD, fn: () => folderDialog(f, to => { bkSee(); toast(LX('Carpeta creada', 'Folder created')); }) },
    { label: S.fic?.[f]?.p ? tr('Desfijar') : tr('Fijar'), ic: PI.pin, fn: () => bkPin(f) },
    { label: LX('Nombre e icono…', 'Name and icon…'), ic: '<path d="M5.500 7.500v-2h13v2M12 5.500v13M9.500 18.500h5"/>', fn: () => bkDialog(f) },
    ...(S.folders.length > 1 ? [{ label: LX('Mover la carpeta…', 'Move the folder…'), ic: BKOUT, fn: () => bkMoveDialog(f) }] : []),
    ...(bkAt(bkUp(f)).some(x => bkO(x) < 1e9) ? [{ label: LX('Ordenar de la A a la Z', 'Sort from A to Z'), ic: PI.sort, fn: () => bkAZ(bkUp(f)) }] : []),
    ...(onPhone() && document.body.classList.contains('lp-open') && filt.kind === 'folder' && filt.val === f && bkNotes(f, 1).length ? [{ label: LX('Seleccionar notas', 'Select notes'), ic: PI.sel, fn: () => selStart() }, { label: tr('Ordenar'), ic: PI.sort, fn: () => popMenu(phAt(), [['updated', 'Última edición'], ['created', 'Fecha de creación'], ['name', 'Nombre (A–Z)']].map(([v, l]) => ({ label: tr(l), ck: S.settings.sort === v, fn: () => setSetting('sort', v) }))) }] : []),
    { label: LX('Eliminar carpeta', 'Delete folder'), ic: PI.bin, danger: 1, sep: 1, fn: () => deleteFolderDialog(f) }]);
}

/* ---------- meter y sacar notas ---------- */
/* L: notas. f = '' las saca. Se puede deshacer. */
function bkPut(L, f) {
  const N = L.filter(n => n && (n.folder || '') !== f), was = N.map(n => n.folder), k = N.length, see = () => { save(); renderSidebar(); bkSee(); };
  if (!k) return;
  if (editing) commitEdit();
  N.forEach(n => flagNote(n, 'folder', f));
  see();
  const name = f ? folderName(f) : folderName(was[0]);
  toast(f ? LX(`${k === 1 ? 'Nota metida' : `${k} notas metidas`} en ${name}`, `${k === 1 ? 'Note' : `${k} notes`} added to ${name}`) : LX(`${k === 1 ? 'Nota sacada' : `${k} notas sacadas`} de ${name}`, `${k === 1 ? 'Note' : `${k} notes`} taken out of ${name}`), { label: 'Deshacer', fn: () => { N.forEach((n, i) => { if (S.notes[n.id]) flagNote(n, 'folder', was[i]); }); see(); } });
}
/* elegir qué notas se meten: las sueltas primero, y las de otros carpetas con su nombre */
function bkPick(f) {
  const F = new Set(S.folders), all = notesList().filter(n => n.folder !== f && !isEmpty(n)).sort((a, b) => (!!(a.folder && F.has(a.folder)) - !!(b.folder && F.has(b.folder))) || edOf(b) - edOf(a)), on = new Set();
  if (!all.length) return toast(LX('Todas tus notas ya están aquí', 'All your notes are already here'));
  const d = modal(`<h2>${esc(LX(`Meter notas en ${folderName(f)}`, `Add notes to ${folderName(f)}`))}</h2><div class="bkp-q">${sv(PI.search || '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/>', 18)}<input id="bkq" autocomplete="off" placeholder="${LX('Buscar una nota', 'Search for a note')}" aria-label="${LX('Buscar una nota', 'Search for a note')}"></div><div class="bkp-l" role="group"></div><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" id="bkok" disabled></button></div>`);
  d.classList.add('bkp');
  const q = d.querySelector('#bkq'), ok = d.querySelector('#bkok'), box = d.querySelector('.bkp-l');
  const say = () => { ok.disabled = !on.size; ok.textContent = on.size ? LX(`Meter ${notesN(on.size)}`, `Add ${notesN(on.size)}`) : LX('Elige alguna', 'Choose some'); };
  const draw = () => {
    const w = nrm(q.value.trim()), L = (w ? all.filter(n => nrm(titleOf(n) + ' ' + n.folder).includes(w)) : all).slice(0, 200);
    box.innerHTML = L.map(n => `<button type="button" role="checkbox" aria-checked="${on.has(n.id)}" data-n="${n.id}"><em class="lck${on.has(n.id) ? ' on' : ''}" aria-hidden="true">${sv(SLI.check, 15)}</em><b>${esc(titleOf(n))}</b>${n.folder && F.has(n.folder) ? `<small translate="no">${bkMini(n.folder, 14)}${esc(folderName(n.folder))}</small>` : ''}</button>`).join('') || `<p>${LX('Ninguna nota se llama así.', 'No note has that name.')}</p>`;
  };
  draw();
  say();
  q.addEventListener('input', draw);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    const id = b.dataset.n, x = !on.has(id);
    x ? on.add(id) : on.delete(id);
    b.setAttribute('aria-checked', x);
    b.querySelector('.lck').classList.toggle('on', x);
    say();
  });
  ok.addEventListener('click', () => { const L = [...on].map(id => S.notes[id]); closeModal(); bkPut(L, f); });
}

/* ---------- los toques ---------- */
vwEl.addEventListener('click', e => { if (selPage()) SEL.pick(e); }, true);
document.addEventListener('click', e => {
  const t = e.target, q = s => t.closest?.(s);
  if (!S || ndJustDropped || FD?.on) return;
  let b;
  if ((b = q('[data-bk]'))) bkOpen(b.dataset.bk, b);
  else if ((b = q('[data-bknew]'))) folderDialog(b.dataset.bknew);
  else if ((b = q('[data-bkw]'))) newNoteOpen(b.dataset.bkw);
  else if ((b = q('[data-bkin]'))) bkPick(b.dataset.bkin);
  else if ((b = q('[data-bkedit]'))) bkDialog(b.dataset.bkedit);
  else if ((b = q('[data-bkmenu]'))) folderMenu({ dataset: { fmenu: b.dataset.bkmenu }, getBoundingClientRect: () => b.getBoundingClientRect() });
  else if ((b = q('[data-bkall]'))) { BKALL = BKALL ? 0 : 1; onPhone() ? renderList() : renderView(); }
  else if (q('[data-bkback]')) onPhone() ? (onTab() ? bkShut(() => showList(filt.kind === 'folder' && bkUp(filt.val) ? { kind: 'folder', val: bkUp(filt.val) } : { kind: 'all' })) : phBack()) : bkShut(() => openView('books', { f: bkUp(VW.f) }));
  else if ((b = q('[data-bksort]'))) popMenu(b, [['updated', 'Última edición'], ['created', 'Fecha de creación'], ['name', 'Nombre (A–Z)']].map(([v, l]) => ({ label: tr(l), ck: S.settings.sort === v, fn: () => { setSetting('sort', v); renderView(); } })));
  else if (q('[data-bksel]')) selStart();
  else if ((b = q('.bkn[data-id]'))) openNote(b.dataset.id);
});
document.addEventListener('contextmenu', e => {
  const b = e.target.closest?.('[data-bk]'), n = e.target.closest?.('.bkn[data-id]');
  if (!b && !n) return;
  e.preventDefault();
  e.stopPropagation();
  if (FD) return; // se está arrastrando o a punto
  buzz('hold');
  n ? noteMenu({ x: e.clientX, y: e.clientY }, n.dataset.id) : folderMenu({ dataset: { fmenu: b.dataset.bk }, x: e.clientX, y: e.clientY });
}, true);
