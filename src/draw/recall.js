/* ---------- tapar para estudiar ----------
   Las cintas de un dibujo o de un cuaderno se levantan al tocarlas; con n.tp = 1 también salen en el repaso. */
const tpIn = b => (IMLINE.test(b.text || '') ? imParse(b.text).flatMap(x => (S.assets[x.id]?.ink?.s || []).filter(s => s.t === 'c').map(s => ({ s, aid: x.id }))) : []);
const tpHas = n => !!n && !n.lk && n.blocks.some(b => tpIn(b).length);
/* una tarjeta por cinta: la llama cardsOf() */
const tpCards = (n, b) => tpIn(b).map(({ s, aid }, i) => ({ id: 't' + s.id, kind: 'tape', note: n.id, block: b.id, tape: s.id, aid, q: '', text: b.pg ? LX(`Tapado en la hoja ${nbPages(n).indexOf(b) + 1}`, `Covered on page ${nbPages(n).indexOf(b) + 1}`) : LX(`Tapado en el dibujo${i ? ' ' + (i + 1) : ''}`, `Covered in the drawing${i ? ' ' + (i + 1) : ''}`), idx: 0, ans: '' }));
function tpSet(n, on) { if (on) n.tp = 1; else delete n.tp; NC.delete(n.id); stamp(n); save(); renderSidebar(); }
const tpItem = n => (uses('rev') && tpHas(n) ? [{ label: LX('Repasar también lo tapado', 'Review what is covered too'), ic: PI.review, ckd: !!n.tp, fn: () => { tpSet(n, !n.tp); toast(n.tp ? LX('Lo que tapes saldrá en el repaso', 'What you cover will come up in Review') : LX('Las cintas ya no salen en el repaso', 'Tape no longer comes up in Review')); } }] : []);
/* al poner la primera cinta se cuenta para qué sirve, una sola vez */
function tpFirst() {
  const n = S.notes[DW?.nid], t = (S.settings.tips ||= {});
  if (!n || n.tp || !uses('rev') || t.tape > 2 || DW.tpT) return;
  DW.tpT = 1; t.tape = (t.tape || 0) + 1;
  toast(LX('Tócala para ver qué hay debajo', 'Touch it to see what is under it'), { label: LX('Llevar al repaso', 'Add to Review'), fn: () => tpSet(n, 1) });
}
/* el trozo de la hoja o del dibujo donde está la cinta */
async function tpShot(c, open, wide) {
  const n = S.notes[c.note], b = n?.blocks.find(x => x.id === c.block), a = S.assets[c.aid];
  if (!a) return null;
  const L = a.ink.s, s = L.find(x => x.id === c.tape);
  if (!s) return null;
  await obReady(L);
  const q = obBox(s), p = b.pg ? nbLoad(b, nbSize(n)) : null, ph = a.ink.bg && S.assets[a.ink.bg], A = p ? [0, 0, nbSize(n)[0], p.H] : ph ? [0, 0, a.ink.W, (a.ink.W * a.h) / a.w] : dwAll(L), aw = A[2] - A[0], ah = A[3] - A[1];
  const w = Math.min(aw, Math.max((q[2] - q[0]) * 1.8, p ? aw * 0.75 : 420)), h = Math.min(ah, Math.max((q[3] - q[1]) * 1.6, w * 0.6)), mid = (lo, hi, z, v) => Math.max(lo, Math.min(hi - z, v - z / 2)), x = mid(A[0], A[2], w, (q[0] + q[2]) / 2), y = mid(A[1], A[3], h, (q[1] + q[3]) / 2);
  const r = Math.min(2.5, devicePixelRatio || 1), z = (wide * r) / w, cv = document.createElement('canvas'), g = cv.getContext('2d'), dark = p ? nbShade(p, n) : effDark() && !ph;
  cv.width = Math.round(wide * r); cv.height = Math.round(h * z);
  g.setTransform(z, 0, 0, z, -x * z, -y * z);
  if (p) nbBack(g, p, aw, ah, dark, p.pg && await pdPage(pdId(p.pg), p.pg.i, Math.min(2600, aw * z)).catch(() => null));
  else if (ph) { const m = new Image(); m.src = ph.d; try { await m.decode(); } catch (e) { /* sin su foto */ } g.drawImage(m, 0, 0, aw, ah); }
  dwInk(g, L, dark, { up: new Set(open ? [s.id] : []) });
  if (!open) { g.strokeStyle = getComputedStyle(document.body).getPropertyValue('--acc').trim() || '#0071e3'; g.lineWidth = 3 / (z / r); obRR(g, q[0] - 3, q[1] - 3, q[2] - q[0] + 6, q[3] - q[1] + 6, 6); g.stroke(); }
  return cv;
}
function tpFill(el, c, open) {
  const w = el.clientWidth;
  if (w) tpShot(c, open, w).then(cv => { if (!el.isConnected) return; if (!cv) { el.textContent = LX('Esa cinta ya no está', 'That tape is gone'); return; } cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', open ? LX('Lo que había debajo', 'What was under it') : c.text); el.replaceChildren(cv); }, () => 0);
}
/* en la nota: un toque levanta la cinta y otro la vuelve a poner */
const tpOver = a => { const L = a.ink.s.filter(s => s.t === 'c'); return L.length ? `<svg class="tps" viewBox="0 0 ${a.ink.W} ${(a.ink.W * a.h) / a.w}" aria-hidden="true">${L.map(obSVG).join('')}</svg>` : ''; };
$('#blocks').addEventListener('click', e => { const t = e.target.closest('.tp'); if (!t || t.closest('.wbd')) return; e.stopImmediatePropagation(); e.preventDefault(); t.classList.toggle('up'); }, true);
