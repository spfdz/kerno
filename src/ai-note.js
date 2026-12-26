/* ---------- la IA, dentro de la nota ----------
   Al elegir qué hacer, el panel se va y la IA trabaja en la nota, justo donde quedará el resultado: primero lo que está
   haciendo, luego el texto en gris según llega y, al acabar, los botones para quedárselo o no. Si mientras tanto se abre
   otra nota, sigue, y lo que haga espera allí como una propuesta.
   KAI.in = { p, nid, ctx, a }: el recuadro, su nota, sobre qué trabaja y qué hace */
const ainStop = '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/>';
const isSum = t => /^>\s?\[!(resumen|summary)\]/i.test(t);
function ainOpen(p, ctx, a) {
  if (KAI.in?.p === p) { KAI.in.a = a; ainPut(); return; }
  const stop = KAI.stop;
  KAI.stop = null; // la suya: al cerrar el panel no se detiene
  closePanel();
  KAI.stop = stop;
  if (editing) commitEdit();
  if (BS && typeof clearBsel === 'function') clearBsel();
  document.removeEventListener('mousedown', KAI.outside, true);
  p.id = 'kain';
  oSync();
  p.className = 'ain';
  p.removeAttribute('style');
  p.setAttribute('role', 'group');
  for (const ev of ['mousedown', 'pointerdown', 'touchstart', 'click', 'dblclick', 'contextmenu']) p.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  KAI.in = { p, nid: cur, ctx, a };
  ainPut();
  setTimeout(() => { if (p.isConnected) ainSee(p, true); }, 30);
}
/* que se vea: al empezar, hacia la mitad; al acabar, con sus botones */
const ainLow = () => (onPhone() ? visualViewport.height - 96 : innerHeight - 32);
function ainSee(p, first) {
  const m = $('#main'), r = p.getBoundingClientRect(), low = ainLow(), high = 90, go = y => m.scrollBy({ top: y, behavior: RM() ? 'auto' : 'smooth' });
  if (first ? r.bottom > low - 120 || r.top < high : 0) return go(r.top - Math.max(high, innerHeight * .36));
  if (!first && !KAI.in?.free && r.bottom > low && r.top > high) go(Math.min(r.bottom - low, r.top - high));
}
/* si se pone a leer otra cosa, la vista ya no le sigue */
for (const ev of ['wheel', 'touchmove']) $('#main').addEventListener(ev, () => { if (KAI.in) KAI.in.free = 1; }, { passive: true });
/* el botón que toca, si no se está escribiendo en otro sitio */
function ainFocus(b) {
  const a = document.activeElement;
  if (b && !(onPhone() && KAI.in) && (!a || a === document.body || !a.matches('input,textarea,[contenteditable]') || KAI.in?.p.contains(a) || a.closest('#kai'))) b.focus({ preventScroll: true });
}
/* lo que está haciendo: una frase se va y entra la otra */
function ainSay(st, t, more) {
  if (st.dataset.t !== t) {
    if (st.dataset.t && !RM()) st.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    st.dataset.t = t;
  }
  st.textContent = t + more;
}
/* El texto, con el aspecto que tendrá en la nota. Las palabras salen como en el chat, a un ritmo constante y cada una con
   su fundido; con `end`, avisa cuando ya se ven todas. */
const ainHTML = t => propBody(S.notes[KAI.in?.nid] || S.notes[cur], 'ai', isSum(t) ? [{ text: t }] : mdToBlocks(t));
function ainText(out, t, end) {
  out.inert = true;
  if (RM() || !out.isConnected) { out.V = null; out.innerHTML = ainHTML(t); out.className = 'ain-b prop-b'; return Promise.resolve(); }
  let V = out.V;
  if (!V) {
    out.className = 'ain-b prop-b cx-x';
    V = out.V = { m: { x: t }, n: 0, v: 8, at: [], x: null, box: null, W: [], html: ainHTML, t: performance.now() };
    const go = now => {
      if (out.V !== V) return;
      if (!KAI.in?.p.contains(out)) { out.V = null; return V.ok?.(); }
      const dt = Math.min(.1, Math.max(0, now - V.t) / 1000);
      V.t = now;
      if (V.m.x !== V.x) revTree(V, out, now);
      const k = V.W.length, left = k - V.n, want = V.done ? Math.max(30, left / .6) : Math.min(60, Math.max(3, left / .9));
      V.v += (want - V.v) * Math.min(1, dt * (V.done ? 8 : 3));
      const to = Math.min(k, V.n + V.v * dt);
      for (let i = Math.floor(V.n); i < Math.floor(to) || (to === k && i < k); i++) { V.at[i] = now; revWord(V.W[i], 0); }
      V.n = to;
      const r = KAI.in.p.getBoundingClientRect(), over = r.bottom + 60 - ainLow();
      if (over > 0 && r.top > 96 && !KAI.in.free) $('#main').scrollTop += Math.max(1, over * Math.min(1, dt * 7));
      if (V.done && to >= k && now - (V.at[k - 1] || 0) > 260) { out.V = null; out.innerHTML = ainHTML(V.m.x); out.classList.remove('cx-x'); return V.ok(); }
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  V.m = { x: t };
  if (!end) return null;
  V.done = 1;
  return new Promise(ok => { V.ok = ok; setTimeout(() => { if (out.V === V && !out.isConnected) { out.V = null; out.innerHTML = ainHTML(t); ok(); } }, 1500); });
}
/* después de pintar la nota, vuelve a su sitio */
function ainPut() {
  const I = KAI.in;
  if (!I) return;
  if (!S.notes[I.nid] || S.notes[I.nid].lk) return ainEnd();
  if (I.nid !== cur) { if (KAI.result?.res && KAI.result.p === I.p) ainKeep(); return; }
  const n = S.notes[cur], { ctx, a, p } = I, have = id => n.blocks.some(b => b.id === id), ids = (ctx.type === 'blocks' ? ctx.ids : ctx.type === 'sel' || ctx.type === 'block' ? [ctx.bid] : []).filter(have);
  const sum = a.kind === 'top' && n.blocks.find(b => isSum(b.text)), top = a.kind === 'top' || a.id === 'whole';
  let ref = sum ? blockEl(sum.id) : top ? blockEl(n.blocks[0].id) : blockEl(ids.at(-1) || (have(ctx.bid) ? ctx.bid : n.blocks.at(-1).id));
  ref ||= $('#blocks').lastElementChild;
  while (ref?.nextElementSibling?.classList.contains('prop')) ref = ref.nextElementSibling;
  document.querySelectorAll('#blocks>.ain').forEach(x => { if (x !== p) x.remove(); });
  document.querySelectorAll('.blk.kai-on').forEach(x => x.classList.remove('kai-on'));
  if (!ainMark(ctx)) ids.forEach(id => blockEl(id)?.classList.add('kai-on'));
  $('#blocks').classList.add('ai-on'); // sin :has(): con él, cada tecla obliga a revisar toda la nota
  if (ref && ref.nextElementSibling !== p) ref.after(p);
  p.querySelector('.kai-think')?.face?.wake();
}
/* de una selección se marcan solo sus palabras, si el texto se ve tal cual */
function ainMark(ctx) {
  const H = CSS.highlights, el = ctx.type === 'sel' && H && blockEl(ctx.bid)?.querySelector('.c');
  H?.delete('kain');
  if (!el) return false;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), T = [];
  let all = '';
  while (w.nextNode()) { T.push([all.length, w.currentNode]); all += w.currentNode.data; }
  const t = stripInline(ctx.text).trim(), a = all.indexOf(t, Math.max(0, stripInline(ctx.pre || '').length - 3)), b = a + t.length;
  if (a < 0 || !t) return false;
  const at = (i, end) => { const [o, n] = T.findLast(x => (end ? x[0] < i : x[0] <= i)); return [n, i - o]; }, R = new Range();
  R.setStart(...at(a));
  R.setEnd(...at(b, 1));
  H.set('kain', new Highlight(R));
  return true;
}
function ainEnd() {
  const I = KAI.in;
  if (!I) return;
  KAI.in = null;
  const stop = KAI.stop;
  KAI.stop = null;
  if (!KAI.result) stop?.();
  KAI.result = null;
  KAI.open = null;
  document.querySelectorAll('.blk.kai-on').forEach(x => x.classList.remove('kai-on'));
  ainMark({});
  I.p.remove();
  $('#blocks').classList.remove('ai-on');
}
/* lo que ha hecho y no se ha decidido se queda en su nota, en gris */
function ainKeep() {
  const I = KAI.in, R = KAI.result, n = S.notes[I?.nid];
  const res = R?.res, { ctx, a } = I;
  KAI.stop = null;
  ainEnd();
  if (!n || !res || n.lk) return null;
  const have = ids => ids.filter(id => n.blocks.some(b => b.id === id)), B = mdToBlocks(res);
  let P;
  if (isSum(res)) { const s = n.blocks.find(b => isSum(b.text)); P = { after: n.blocks[0].id, rep: s && [s.id], b: [{ text: res }] }; }
  else if (R.canReplace) {
    const ids = have(ctx.type === 'blocks' ? ctx.ids : [ctx.bid]), b = n.blocks.find(x => x.id === ctx.bid);
    P = { after: ids.at(-1) || n.blocks.at(-1).id, rep: ids, b: ctx.type === 'sel' && b?.text === ctx.was ? ainJoin(ctx, B).map((x, i) => (i ? x : { ...x, indent: b.indent || 0 })) : B };
  } else P = { after: have([ctx.bid])[0] || n.blocks.at(-1).id, b: B };
  return P.b.length ? propAdd(n, [P])[0] : null;
}
/* el trozo nuevo, con lo que tenía alrededor */
function ainJoin(ctx, B) {
  const L = B.map(x => ({ ...x }));
  if (!L.length) return L;
  if (L.length === 1) L[0].text = L[0].text.replace(/^[-*] /, m => (ctx.text.trim().startsWith(m) ? m : ''));
  L[0].text = ctx.pre + L[0].text;
  L.at(-1).text += ctx.post;
  return L;
}
/* ha acabado y la nota ya no está delante */
function ainAway() {
  const id = KAI.in.nid, pid = ainKeep(), t = S.notes[id] && titleOf(S.notes[id]);
  if (pid) toast(L(`Listo en «${t}»`, `Ready in “${t}”`), { label: L('Ver', 'See'), fn: () => propShow(id, pid) });
}
EXT.aiPut = ainPut;
