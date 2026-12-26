/* ---------- la hoja de un cuaderno, en pequeño ----------
   Donde haya un hueco con data-th="nota|hoja" se dibuja esa hoja, tal como es, cuando se va a ver. */
// por qué hoja se iba
const mtAt = n => Math.min(Math.max(0, (S.settings.nbAt || {})[n.id] || 0), Math.max(0, nbPages(n).length - 1));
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
