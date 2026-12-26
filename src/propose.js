/* ---------- lo que propone la IA, dentro de la nota ----------
   Nada cambia hasta que se acepta: el texto nuevo sale en gris, debajo de lo que quiere sustituir, con sus botones.
   n.props = [{ id, after, rep, b, was }]: detrás de qué línea va, a cuáles sustituye y las líneas nuevas. */
const PRI = {
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', add: '<path d="M12 5v14M5 12h14"/>',
};
function propAdd(n, L) {
  const at = L.filter(p => p.b.length || p.rep?.length).map(p => ({ id: uid(), after: p.after, rep: p.rep?.length ? p.rep : undefined, b: p.b.map(x => ({ text: x.text, indent: x.indent || 0 })) }));
  n.props = [...(n.props || []), ...at];
  save();
  if (n.id === cur && !editing) renderNote();
  return at.map(p => p.id);
}
const propOf = (n, id) => n?.props?.find(p => p.id === id);
/* unas líneas que aún no son de la nota, con el aspecto que tendrán en ella */
function propBody(n, id, B) {
  const tmp = { ...n, id: n.id + 'p', blocks: [{ id: 'x', text: '' }, ...B.map((b, i) => ({ indent: 0, ...b, id: id + i }))] }, L = layout(tmp);
  return tmp.blocks.slice(1).map((b, i) => blockHTML(tmp, b, i + 1, { ...L[i + 1] })).join('');
}
function propHTML(n, p) {
  const rep = !!p.rep, btn = (k, l, c = '') => `<button class="btn sm${c}" data-prop="${k}">${l}</button>`;
  const body = propBody(n, p.id, p.b);
  return `<div class="prop${p.b.length ? '' : ' cut'}" data-p="${p.id}" role="group" aria-label="${LX('Propuesta de KernoAI', 'KernoAI suggestion')}"><div class="prop-h">${sv(AIC.agent, 15)}<span>${p.b.length ? LX('KernoAI propone', 'KernoAI suggests') : LX('KernoAI propone quitarlo', 'KernoAI suggests removing it')}</span></div>${body ? `<div class="prop-b" inert>${body}</div>` : ''}
  <div class="prop-a">${!p.b.length ? btn('rep', LX('Quitar', 'Remove'), ' pri') + btn('del', LX('Dejarlo', 'Leave it')) : rep ? btn('rep', LX('Reemplazar', 'Replace'), ' pri') + btn('add', LX('Dejar aparte', 'Keep both')) + btn('del', LX('Borrar', 'Delete')) : btn('add', LX('Quedármelo', 'Keep it'), ' pri') + btn('del', LX('Borrar', 'Delete'))}</div></div>`;
}
/* después de pintar la nota: cada propuesta, detrás de su línea */
function propPaint(n) {
  const root = $('#blocks');
  root.querySelectorAll(':scope>.prop,:scope>.prop-all').forEach(x => x.remove());
  if (!n.props?.length) return;
  const have = new Set(n.blocks.map(b => b.id)), els = p => (p.rep || []).filter(id => have.has(id)).map(blockEl).filter(Boolean);
  n.props = n.props.filter(p => p.b.length || els(p).length); // si ya no está lo que quería quitar, no hay nada que decidir
  for (const p of n.props) {
    const old = els(p), at = old.at(-1) || (have.has(p.after) && blockEl(p.after)) || [...root.querySelectorAll(':scope>.blk')].at(-1);
    old.forEach(x => x.classList.add('prop-old'));
    let ref = at;
    while (ref.nextElementSibling?.classList.contains('prop')) ref = ref.nextElementSibling; // varias detrás de la misma línea, en orden
    ref.insertAdjacentHTML('afterend', propHTML(n, p));
  }
  if (n.props.length > 1) root.querySelector(':scope>.blk').insertAdjacentHTML('afterend', `<div class="prop-all"><span>${LX(`${n.props.length} cambios de KernoAI`, `${n.props.length} KernoAI changes`)}</span><button class="btn sm pri" data-propall="1">${LX('Aceptar todos', 'Accept all')}</button><button class="btn sm" data-propall="0">${LX('Borrar todos', 'Delete all')}</button></div>`);
}
/* k: rep = en lugar de lo de antes · add = aparte, debajo */
function propApply(n, p, k) {
  const ids = (p.rep || []).filter(id => n.blocks.some(b => b.id === id)), old = ids.map(id => n.blocks.find(b => b.id === id)), base = old[0]?.indent || 0;
  const fresh = () => p.b.map(x => ({ id: uid(), text: x.text, indent: x.indent || 0 }));
  if (k === 'rep' && old.length && old.length === p.b.length) { old.forEach((b, i) => { b.text = p.b[i].text; delete b.ref; }); return old; } // las mismas líneas: conservan su sitio, sus fechas y su repaso
  if (k === 'rep' && old.length) {
    const at = n.blocks.indexOf(old[0]), nb = fresh();
    if (nb[0]) nb[0].indent = Math.max(nb[0].indent, base);
    n.blocks = n.blocks.filter(b => !ids.includes(b.id));
    n.blocks.splice(Math.max(1, at), 0, ...nb);
    if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 });
    return nb;
  }
  let at = n.blocks.findIndex(b => b.id === (ids.at(-1) || p.after));
  if (at < 0) at = n.blocks.length - 1;
  const nb = fresh(), last = n.blocks[at];
  if (at > 0 && !last.text.trim() && at === n.blocks.length - 1) n.blocks.splice(at, 1, ...nb); else n.blocks.splice(at + 1, 0, ...nb);
  return nb;
}
function propDo(n, L, k) {
  const props = n.props, blocks = copyB(n.blocks), done = [];
  if (editing) commitEdit();
  if (k !== 'del') for (const p of L) done.push(...propApply(n, p, k === 'all' ? (p.rep ? 'rep' : 'add') : k));
  n.props = props.filter(p => !L.includes(p));
  if (!n.props.length) delete n.props;
  DET.delete(n.id);
  if (k === 'del') save(); else touch();
  renderNote();
  renderSidebar();
  done.forEach(b => blockEl(b.id)?.classList.add('flash'));
  toast(k === 'del' ? LX('Borrado', 'Deleted') : LX('Hecho', 'Done'), { label: 'Deshacer', fn: () => { if (S.notes[n.id] !== n) return; n.blocks = blocks; n.props = props; DET.delete(n.id); if (n.id === cur) { touch(); renderNote(); } else { stamp(n); save(); } renderSidebar(); } });
}
$('#blocks').addEventListener('click', e => {
  const b = e.target.closest('[data-prop]'), a = e.target.closest('[data-propall]'), n = S.notes[cur];
  if (!e.target.closest('.prop,.prop-all')) return;
  e.stopPropagation();
  if (b) { const p = propOf(n, b.closest('.prop').dataset.p); if (p) propDo(n, [p], b.dataset.prop); }
  if (a) propDo(n, n.props.slice(), a.dataset.propall === '1' ? 'all' : 'del');
}, true);
for (const ev of ['mousedown', 'pointerdown', 'touchstart']) $('#blocks').addEventListener(ev, e => { if (e.target.closest('.prop,.prop-all')) e.stopPropagation(); }, { capture: true, passive: true });
/* abre la nota donde está lo propuesto */
function propShow(id, pid) {
  const n = S.notes[id];
  if (!n) return;
  openNote(id);
  const p = propOf(n, pid) || n.props?.[0], b = p && n.blocks.find(x => x.id === (p.rep?.[0] || p.after));
  if (b) { ensureVisible(n, b); renderNote(); }
  setTimeout(() => { const el = p && $(`#blocks>.prop[data-p="${p.id}"]`); (n.props?.length > 1 && n.props[0] === p && $('#blocks>.prop-all') || (p?.rep && blockEl(p.rep[0])) || el)?.scrollIntoView({ block: n.props?.length > 1 ? 'nearest' : 'center' }); }, 40);
}
