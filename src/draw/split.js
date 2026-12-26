/* ---------- el cuaderno y los apuntes, a la vez ----------
   En una pantalla ancha, el cuaderno o el PDF queda a la izquierda y una nota a la derecha; en el móvil, arriba y abajo. La
   nota es la de siempre, así que se escribe en ella como en cualquier otra. Rodeando algo del PDF con el lazo se copia su
   texto, se subraya, se hace una tarjeta o se lleva a la nota. */
const spWide = () => innerWidth >= 900 || (innerWidth > innerHeight && innerWidth >= 640);
function spOpen(id) {
  const D = DW;
  if (!D?.nb) return;
  const n = S.notes[id] || mkNote([LX('Apuntes de ', 'Notes on ') + titleOf(D.nb.n), ''], { folder: D.nb.n.folder }), first = !D.sp;
  if (!S.notes[id]) { n.spl = D.nid; save(); }
  D.nb.n.spn = n.id;
  D.sp = 1;
  D.area = null;
  document.body.classList.add('dws');
  dwEl.setAttribute('aria-modal', 'false');
  if (mode !== 'write') setMode('write', true);
  if (document.body.classList.contains('sb-open') && !onPhone()) { D.sb = 1; toggleSidebar(false); }
  openNote(n.id);
  spFit();
  if (first && onPhone() && !onTab()) nbRead(1); // en poco sitio, primero leer
  dwBar();
  if (n.blocks.length > 1 && n.blocks.at(-1).text.trim()) { n.blocks.push({ id: uid(), text: '', indent: 0 }); renderNote(); }
  if (!onPhone()) editBlock(n.blocks.at(-1).id, 'end');
}
function spFit() {
  const D = DW;
  if (!D) return;
  const w = spWide(), v = visualViewport?.height || innerHeight;
  document.body.classList.toggle('dwsv', !!D.sp && !w);
  document.body.style.setProperty('--dwh', Math.round(v * (document.body.classList.contains('kb') ? 0.38 : D.read ? 0.5 : 0.62)) + 'px');
  const c = D.nb && D.y + (dwEl.clientHeight * 0.4) / D.z;
  dwSize();
  if (D.nb) { D.z = nbFitZ(); D.y = c - (dwEl.clientHeight * 0.4) / D.z; nbClamp(); nbLater(); }
  dwDraw();
}
function spOff() {
  const D = DW;
  document.body.classList.remove('dws', 'dwsv');
  if (!D) return;
  if (editing) commitEdit();
  D.sp = 0;
  if (D.sb) { D.sb = 0; toggleSidebar(true); }
  dwEl.setAttribute('aria-modal', 'true');
  if (dwEl.isConnected && !dwEl.hidden) { spFit(); dwBar(); }
}
visualViewport?.addEventListener('resize', () => { if (DW?.sp && document.body.classList.contains('dwsv')) setTimeout(spFit, 60); });
function spMenu(at) {
  const D = DW, n = D.nb.n, f = sbUp(n.folder) || n.folder, L = notesList().filter(x => !isNb(x) && !isEmpty(x) && !x.lk), near = L.filter(x => x.id === n.spn), same = L.filter(x => x.id !== n.spn && f && sbIn(f, x.folder)), rest = L.filter(x => !near.includes(x) && !same.includes(x));
  popMenu(at, [
    ...(D.sp ? [{ label: LX('Ver solo el cuaderno', 'Show only the notebook'), ic: PI.x, fn: spOff }] : []),
    { label: LX('Una nota nueva', 'A new note'), ic: PI.plus, fn: () => spOpen('') },
    ...[...near, ...same, ...rest].filter(x => !(D.sp && x.id === cur)).slice(0, 6).map((x, i) => ({ label: titleOf(x), raw: 1, ic: PI.notes, sep: !i, fn: () => spOpen(x.id) }))]);
}

/* ---------- lo que se rodea ---------- */
/* las líneas de texto que quedan dentro, recortadas a lo que se ha rodeado */
function arLines(a) {
  const D = DW, p = D.nb.P[D.i], W = D.nb.S[0], H = p.H, b = { pg: p.pg || { p: p.pp }, text: p.aid ? `![](img:${p.aid})` : '' }, out = [];
  for (const [t, R] of pgLines(b)) for (const q of R) {
    const x = (q[0] / 1000) * W, y = (q[1] / 1000) * H, w = (q[2] / 1000) * W, h = (q[3] / 1000) * H;
    if (y + h / 2 < a[1] || y + h / 2 > a[3] || x > a[2] || x + w < a[0]) continue;
    let i = Math.round(Math.max(0, (a[0] - x) / w) * t.length), j = Math.round(Math.min(1, (a[2] - x) / w) * t.length);
    while (i > 0 && /\S/.test(t[i - 1]) && /\S/.test(t[i] || '')) i--;
    while (j < t.length && /\S/.test(t[j]) && /\S/.test(t[j - 1] || '')) j++;
    const s = t.slice(i, j).trim();
    if (s) out.push({ s, x: x + (w * i) / t.length, y, w: (w * (j - i)) / t.length, h });
  }
  return out.sort((q, r) => q.y - r.y || q.x - r.x);
}
/* las líneas seguidas son un párrafo; una lista, un punto por línea */
function arParas(L) {
  const P = [];
  L.forEach((l, i) => { const q = L[i - 1], it = /^(?:\d{1,2}[.)]|[•·▪◦‣○●■\-–*])\s/.test(l.s); if (q && !it && l.y - q.y < q.h * 2.1 && !/[.:!?]$/.test(q.s)) P[P.length - 1].push(l); else P.push([l]); });
  return P.map(p => arText(p).replace(/^[•·▪◦‣○●■–]\s*/, '- ').replace(/^(\d{1,2})\)\s/, '$1. '));
}
const arText = L => L.map(l => l.s).join(' ').replace(/(\p{Ll})- (\p{Ll})/gu, '$1$2');
function arSet(Q) {
  const D = DW, E = dwEdge(), X = Q.map(q => q[0]), Y = Q.map(q => q[1]), a = [Math.max(0, Math.min(...X)), Math.max(0, Math.min(...Y)), Math.min(E[0], Math.max(...X)), Math.min(E[1], Math.max(...Y))];
  if (a[2] - a[0] < 14 / D.z || a[3] - a[1] < 10 / D.z) return;
  const L = arLines(a);
  if (!L.length && !D.sp && !D.nb.P[D.i].pg) return;
  D.area = { a, L };
}
function arBar() {
  const D = DW, q = dwEl.querySelector('.ar-q'), A = D.area;
  if (!q) return;
  q.hidden = !A || !!D.las || !!D.tx;
  if (q.hidden) return;
  const k = [A.L.length ? 1 : 0, D.sp ? 1 : 0, uses('rev') ? 1 : 0, LANG].join();
  if (q._k !== k) {
    q._k = k;
    const B = (o, l, ic) => `<button data-ar="${o}">${sv(ic, 19)}<span>${l}</span></button>`;
    q.innerHTML = (A.L.length ? B('mark', LX('Subrayar', 'Highlight'), '<path d="M4 20h16M7 15.500 15.500 7l3 3L10 18.500H7z"/>') + B('copy', LX('Copiar', 'Copy'), DWI.copy) + (uses('rev') ? B('card', LX('Tarjeta', 'Card'), PI.review) : '') : '') + (D.sp ? B('note', LX('A la nota', 'To the note'), PI.notes) : '') + (!A.L.length && !D.sp ? B('pic', LX('Copiar imagen', 'Copy picture'), PI.img) : '');
  }
  const [x0, y0, x1, y1] = A.a, X = v => (v - D.x) * D.z, Y = v => (v - D.y) * D.z, w = q.offsetWidth, up = Y(y0) - 58;
  q.style.left = Math.max(8, Math.min(dwEl.clientWidth - w - 8, (X(x0) + X(x1)) / 2 - w / 2)) + 'px';
  q.style.top = Math.max(62, up > 62 ? up : Math.min(Y(y1) + 12, dwEl.clientHeight - 60)) + 'px';
}
const arClear = () => { if (DW?.area) { DW.area = null; dwDraw(); } };
/* un trozo de la hoja, como imagen */
async function arShot(a) {
  const D = DW, p = D.nb.P[D.i], W = D.nb.S[0], w = a[2] - a[0], h = a[3] - a[1], z = Math.min(4, Math.max(1.5, 1200 / w)), cv = document.createElement('canvas'), g = cv.getContext('2d'), L = D.L;
  cv.width = Math.round(w * z); cv.height = Math.round(h * z);
  g.setTransform(z, 0, 0, z, -a[0] * z, -a[1] * z);
  await obReady(L);
  nbBack(g, p, W, p.H, false, p.pg && await pdPage(pdId(p.pg), p.pg.i, Math.min(4000, W * z)).catch(() => null));
  dwInk(g, L, false, { open: 1 });
  return cv;
}
/* a la nota de al lado, debajo de donde se estaba escribiendo */
function spPut(T) {
  const n = S.notes[cur];
  if (!n || isNb(n)) return;
  const at0 = editing ? n.blocks.findIndex(b => b.id === editing) : LASTED?.note === cur ? n.blocks.findIndex(b => b.id === LASTED.id) : n.blocks.length - 1;
  if (editing) commitEdit();
  let at = at0 > 0 ? at0 : n.blocks.length - 1;
  if (at > 0 && !n.blocks[at].text.trim()) n.blocks.splice(at--, 1);
  const N = [...T.map(text => ({ id: uid(), text, indent: 0 })), { id: uid(), text: '', indent: 0 }];
  if (n.blocks[at + 1] && !n.blocks[at + 1].text.trim()) N.pop();
  n.blocks.splice(at + 1, 0, ...N);
  touch();
  renderNote();
  LASTED = { note: cur, id: N.at(-1).text ? N.at(-1).id : N.at(-1).id };
  blockEl(N[0].id)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
async function arDo(k) {
  const D = DW, A = D.area, T = A && arText(A.L);
  if (!A) return;
  if (k === 'copy') { try { await navigator.clipboard.writeText(T); toast(LX('Texto copiado', 'Text copied')); } catch (e) { toast('No se pudo copiar'); } return arClear(); }
  if (k === 'card') { arClear(); return nbCards(D.nb.n, T.slice(0, 400)); }
  if (k === 'mark') { D.area = null; return dwPush([...D.L, ...A.L.map(l => ({ t: 'm', c: dwSet().cm, w: Math.round(l.h * 11) / 10, p: [Math.round(l.x + l.h * 0.4), Math.round(l.y + l.h / 2), 1, Math.round(Math.max(l.x + l.h * 0.6, l.x + l.w - l.h * 0.4)), Math.round(l.y + l.h / 2), 1] }))]); }
  if (k === 'pic') { const cv = await arShot(A.a); cv.toBlob(async b => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast(LX('Imagen copiada', 'Picture copied')); } catch (e) { toast('No se pudo copiar'); } }); return arClear(); }
  // sobre todo texto: va el texto. Un dibujo o una tabla: va la imagen
  const s = A.L.reduce((q, l) => q + l.w * l.h, 0) / ((A.a[2] - A.a[0]) * (A.a[3] - A.a[1]));
  arClear();
  if (s > 0.14) return spPut(arParas(A.L));
  // sin cortar por la mitad las líneas que toca
  const a = A.L.reduce((q, l) => [Math.min(q[0], l.x - 6), Math.min(q[1], l.y - 6), Math.max(q[2], l.x + l.w + 6), Math.max(q[3], l.y + l.h + 6)], A.a);
  spClip([Math.max(0, a[0]), Math.max(0, a[1]), Math.min(D.nb.S[0], a[2]), Math.min(D.nb.P[D.i].H, a[3])]);
}
async function spClip(a) {
  const cv = await arShot(a), id = uid();
  S.assets[id] = { d: cv.toDataURL('image/jpeg', 0.88), w: Math.round(a[2] - a[0]), h: Math.round(a[3] - a[1]) };
  assetsDirty = true;
  spPut([`![](img:${id})`]);
}
