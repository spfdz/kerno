/* ---------- el material de una asignatura ----------
   Cuadernos, PDF y notas en una sola cuadrícula, cada cosa con su primera hoja a la vista tal como es. */
const mtKind = n => (isNb(n) ? (nbPages(n)[0]?.pg.p === 'pdf' ? 'pdf' : 'book') : 'note');
const mtAt = n => Math.min(Math.max(0, (S.settings.nbAt || {})[n.id] || 0), Math.max(0, nbPages(n).length - 1));
/* las primeras líneas de una nota, en pequeño */
function mtLines(n) {
  const L = [];
  for (const b of n.blocks.slice(1)) {
    if (L.length > 9) break;
    const t = b.text;
    if (/^!\[.*\]\(img:/.test(t)) { const x = imParse(t)[0], a = x && S.assets[x.id]; if (a?.d) L.push(`<img src="${a.d}" alt="" loading="lazy">`); continue; }
    const s = stripMd(t).replace(/[\u0001\u0002]/g, '').replace(/^#+\s*/, '').split('\n')[0].trim();
    if (!s) continue;
    L.push(`<span class="${/^#/.test(t) ? 'h' : /^(?:[-*]|\d+\.) /.test(t) ? 'l' : ''}">${esc(s.slice(0, 90))}</span>`);
  }
  return L.join('');
}
const mtThumb = n => {
  if (n.lk) return `<span class="mt-p lk">${sv(PI.lock, 24)}</span>`;
  if (!isNb(n)) return `<span class="mt-p nt"><span class="mt-n"><b>${esc(titleOf(n))}</b>${mtLines(n)}</span></span>`;
  const b = nbPages(n)[mtAt(n)], blank = !nbPages(n).some(x => x.text || x.pg.p === 'pdf');
  return blank ? `<span class="mt-p cv">${nbCover(n, titleOf(n))}</span>` : `<span class="mt-p bk" style="--nc:${NBC[n.nb.c] || NBC.blue}" data-th="${n.id}|${b?.id || ''}"></span>`;
};
const mtSub = n => { const k = isNb(n) ? nbPages(n).length || 1 : 0, w = onPhone() ? phWhen(edOf(n)) : fmtDate(edOf(n)); return `${mtKind(n) === 'pdf' ? 'PDF · ' : ''}${k ? `${k} ${k === 1 ? LX('hoja', 'page') : LX('hojas', 'pages')} · ` : ''}${w}`; };
const mtTile = n => `<button class="mt" data-id="${n.id}" ${isNb(n) ? 'data-nbk' : 'data-open'}="${n.id}">${mtThumb(n)}<b translate="no">${esc(titleOf(n))}</b><small>${esc(mtSub(n))}</small></button>`;
const mtNew = () => `<button class="mt add" data-sb="mtnew" aria-haspopup="menu" aria-label="${LX('Añadir', 'Add')}"><span class="mt-p">${sv(PI.plus, 26)}</span><b>${LX('Nuevo', 'New')}</b></button>`;
/* las hojas se dibujan cuando se van a ver */
const mtSee = new IntersectionObserver(E => E.forEach(e => {
  if (!e.isIntersecting) return;
  mtSee.unobserve(e.target);
  const [id, bid] = e.target.dataset.th.split('|'), n = S?.notes[id], b = n?.blocks.find(x => x.id === bid);
  if (!b?.pg || !e.target.clientWidth) return;
  const cv = nbThumb(nbLoad(b, nbSize(n)), e.target.clientWidth, n);
  cv.setAttribute('aria-hidden', 'true');
  e.target.replaceChildren(cv);
}), { rootMargin: '200px' });
const mtFill = el => el.querySelectorAll('[data-th]').forEach(x => { if (!x.firstChild) mtSee.observe(x); });

/* por donde se iba: lo último que se abrió */
function mtGoOn(f) {
  const n = S.recent.map(id => S.notes[id]).find(x => x && !x.arch && !isEmpty(x) && (f ? sbIn(f, x.folder) : sbUp(x.folder)));
  if (!n) return '';
  const k = isNb(n) ? nbPages(n).length : 0;
  return `<button class="mt-go" data-id="${n.id}" ${isNb(n) ? 'data-nbk' : 'data-open'}="${n.id}">${mtThumb(n)}<span><small>${LX('Sigue donde lo dejaste', 'Pick up where you left off')}</small><b translate="no">${esc(titleOf(n))}</b><small>${[f ? '' : `<u style="background:${sbCol(sbUp(n.folder))}"></u><span translate="no">${esc(folderName(sbUp(n.folder)))}</span>`, k > 1 ? LX(`hoja ${mtAt(n) + 1} de ${k}`, `page ${mtAt(n) + 1} of ${k}`) : ''].filter(Boolean).join(' · ') || esc(mtSub(n))}</small></span>${sv('<path d="M9 5l7 7-7 7"/>', 18)}</button>`;
}
const MTF = { all: () => tr('Todo'), book: () => LX('Cuadernos', 'Notebooks'), pdf: () => 'PDF', note: () => tr('Notas') };
function mtGrid(N, f) {
  const have = ['book', 'pdf', 'note'].filter(k => N.some(n => mtKind(n) === k)), k = have.includes(VW.mf) ? VW.mf : 'all', L = N.filter(n => k === 'all' || mtKind(n) === k);
  return `${have.length > 1 ? `<div class="mt-f" role="group" aria-label="${LX('Qué ver', 'What to show')}">${['all', ...have].map(x => `<button data-mf="${x}" aria-pressed="${x === k}">${MTF[x]()}<em>${x === 'all' ? N.length : N.filter(n => mtKind(n) === x).length}</em></button>`).join('')}</div>` : ''}<div class="mt-g">${mtNew()}${L.slice(0, VW.cap).map(mtTile).join('')}</div>${L.length > VW.cap ? restBtn(L.length - VW.cap) : ''}`;
}
function mtMenu(at, f) {
  popMenu(at, [
    { label: tr('Nueva nota'), ic: PI.notes, fn: () => newNoteOpen(f) },
    ...(uses('books') ? [{ label: LX('Cuaderno', 'Notebook'), ic: PCI(PIECES.find(p => p[0] === 'books')), fn: () => nbDialog(null, f) }] : []),
    ...(uses('books') && pdHas() ? [{ label: LX('Abrir un PDF', 'Open a PDF'), ic: PI.pdf, fn: () => pdPick({ folder: f, c: sbOf(f).c }) }] : []),
    ...(uses('books') ? [{ label: LX('Grabar una clase', 'Record a class'), ic: LCI.mic, fn: () => lcNew(f) }] : [])]);
}

/* desde una asignatura: un cuaderno con la fecha, ya grabando */
function lcNew(f) {
  const d = new Date().toLocaleDateString(LOC(), { day: 'numeric', month: 'long' }), n = mkNote([LX(`Clase del ${d}`, `Class of ${d}`), { text: '', pg: { p: 'lines' } }], { folder: f });
  n.nb = { c: sbOf(f).c || 'blue', p: 'lines', f: 'v' };
  save();
  nbOpen(n.id);
  setTimeout(lcStart, 250);
}
