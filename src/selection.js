/* ---------- seleccionar texto a través de varios bloques ---------- */
/* Un bloque se lee como HTML y se escribe en un textarea, así que el navegador no sabe seleccionar de uno a otro.
   TS guarda de dónde a dónde va la selección en el texto de origen; en pantalla se ve la selección normal.
   TS = { a: {i, o}, f: {i, o} }  i = bloque, o = posición en su texto. a es donde empezó y f donde está el cursor. */
let TS = null;
const WHOLE = /^(table|code|math|img|aud|file|hr)$/; // se cogen enteros: media tabla no tiene sentido
const isWhole = (b, i) => WHOLE.test(infoOf(b, i).type);
const preLen = (b, i) => (i === 0 ? b.text.match(/^#+\s*/)?.[0].length || 0 : b.toggle && !PREF.test(b.text) ? 0 : b.text.match(PREF)?.[0].length || 0);
const tsBlks = () => [...document.querySelectorAll('#blocks > .blk')];

/* Texto que se ve ↔ texto de origen. Las marcas (**, [[…]](url), fechas en etiqueta…) no se ven: se saltan. */
function visMap(blk, b, i) {
  const c = blk.querySelector('.c'), nodes = [];
  if (!c) return null;
  const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT, { acceptNode: t => (t.parentElement.closest('.kc,button,.cosh,[aria-hidden=true]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  let V = '';
  while (w.nextNode()) { nodes.push({ n: w.currentNode, at: V.length }); V += w.currentNode.data; }
  const R = b.text, pre = b.text.startsWith('```') ? R.indexOf('\n') + 1 : preLen(b, i), map = [];
  let v = 0, r = pre;
  while (v < V.length) {
    if (R[r] === V[v] && !(/[*~=`]/.test(V[v]) && V[v + 1] !== R[r + 1])) { map.push(r++); v++; continue; }
    let hit = null;
    for (let d = 1; d < 420 && !hit; d++) for (let dv = 0; dv <= d; dv++) {
      const dr = d - dv, k = Math.min(4, V.length - v - dv);
      if (k > 0 && r + dr + k <= R.length && V.substr(v + dv, k) === R.substr(r + dr, k)) { hit = [dv, dr]; break; }
    }
    if (!hit) { while (v < V.length) { map.push(Math.min(r, R.length)); v++; } break; }
    for (let k = 0; k < hit[0]; k++) { map.push(r); v++; }
    r += hit[1];
  }
  return { nodes, V, map, pre, end: R.length };
}
// posición visible de un punto de la página dentro de un bloque
function visAt(M, node, off) {
  if (!M.nodes.length) return 0;
  const p = document.createRange();
  try { p.setStart(node, off); } catch (e) { return M.V.length; }
  let k = 0;
  for (const t of M.nodes) {
    if (t.n === node) return t.at + Math.min(off, t.n.data.length);
    const q = document.createRange();
    q.selectNode(t.n);
    if (q.compareBoundaryPoints(Range.START_TO_START, p) >= 0) return t.at;
    k = t.at + t.n.data.length;
  }
  return k;
}
const rawFrom = (M, k, end) => (k >= M.V.length ? M.end : k <= 0 ? M.pre : end ? M.map[k - 1] + 1 : M.map[k]);
// y al revés: dónde pintar una posición del texto de origen
function domAt(blk, b, i, o) {
  const M = visMap(blk, b, i), c = blk.querySelector('.c') || blk;
  if (isWhole(b, i) || !M || !M.nodes.length) return o > 0 ? [blk, blk.childNodes.length] : [blk, 0];
  let k = M.map.findIndex(x => x >= o);
  if (k < 0) k = M.V.length;
  const t = [...M.nodes].reverse().find(x => x.at <= k) || M.nodes[0];
  return [t.n, Math.min(k - t.at, t.n.data.length)];
}

/* lo que hay marcado en la página, en posiciones del texto de origen */
function readSel() {
  const s = getSelection(), n = S.notes[cur], root = $('#blocks');
  if (!s || !s.rangeCount || s.isCollapsed || !n) return null;
  const r = s.getRangeAt(0);
  if (!r.intersectsNode(root)) return null;
  const E = tsBlks().filter(e => !e.classList.contains('hid') && r.intersectsNode(e));
  if (!E.length) return null;
  const at = (el, node, off, end) => {
    const i = n.blocks.findIndex(b => b.id === el.dataset.id), b = n.blocks[i];
    if (isWhole(b, i)) return { i, o: end ? b.text.length : 0 };
    const M = visMap(el, b, i);
    if (!M) return { i, o: end ? b.text.length : 0 };
    return { i, o: el.contains(node) ? rawFrom(M, visAt(M, node, off), end) : end ? M.end : M.pre };
  };
  let a = at(E[0], r.startContainer, r.startOffset, false), z = at(E.at(-1), r.endContainer, r.endOffset, true);
  // acabar justo al principio de un bloque no lo incluye (pasa al hacer triple clic)
  if (E.length > 1 && !isWhole(n.blocks[z.i], z.i) && z.o <= preLen(n.blocks[z.i], z.i) && n.blocks[z.i].text.length > z.o) { const e = E.at(-2), i = n.blocks.findIndex(b => b.id === e.dataset.id); z = { i, o: n.blocks[i].text.length }; }
  const back = s.anchorNode && (() => { const q = document.createRange(); q.setStart(s.anchorNode, s.anchorOffset); return q.compareBoundaryPoints(Range.START_TO_START, r) !== 0; })();
  return back ? { a: z, f: a } : { a, f: z };
}
const tsEnds = () => { const { a, f } = TS; return a.i < f.i || (a.i === f.i && a.o <= f.o) ? [a, f] : [f, a]; };
const tsIdx = () => { const n = S.notes[cur], [s, z] = tsEnds(); return visible(n).filter(i => i >= s.i && i <= z.i); };

function setTS(t) {
  TS = t;
  if (!t) return clearTS();
  if (BS) { BS = null; paintBsel(); }
  paintTS();
}
function clearTS(keep) {
  if (TS && !keep) { const s = getSelection(); if (s && !s.isCollapsed) s.removeAllRanges(); }
  TS = null;
  document.querySelectorAll('#blocks .tsel').forEach(x => x.classList.remove('tsel'));
  const sb = $('#selbar');
  if (sb.classList.contains('multi')) { sb.classList.remove('multi'); sb.hidden = true; }
}
// marca en la página lo que dice TS (después de volver a dibujar la nota)
function showTS(t = TS) {
  const n = S.notes[cur], el = i => blockEl(n.blocks[i].id);
  if (!el(t.a.i) || !el(t.f.i)) return setTS(null);
  const p = domAt(el(t.a.i), n.blocks[t.a.i], t.a.i, t.a.o), q = domAt(el(t.f.i), n.blocks[t.f.i], t.f.i, t.f.o);
  TS = null;
  getSelection().setBaseAndExtent(p[0], p[1], q[0], q[1]);
  setTS(t);
}
function paintTS() {
  const n = S.notes[cur], I = tsIdx();
  document.querySelectorAll('#blocks .tsel').forEach(x => x.classList.remove('tsel'));
  I.forEach(i => isWhole(n.blocks[i], i) && blockEl(n.blocks[i].id)?.classList.add('tsel'));
  placeTSbar();
}
function placeTSbar() {
  const sb = $('#selbar'), s = getSelection();
  if (!TS || !s.rangeCount) return;
  const m = $('#main').getBoundingClientRect(), R = [...s.getRangeAt(0).getClientRects()].filter(r => r.width > 1 && r.height > 1), vis = R.filter(r => r.bottom > m.top + 50 && r.top < m.bottom);
  sb.classList.add('multi');
  clBar();
  if (!vis.length) { sb.hidden = true; return; }
  sb.hidden = false;
  const h = sb.offsetHeight, w = sb.offsetWidth, top = vis[0].top - h - 8;
  sb.style.left = Math.min(Math.max(8, vis[0].left - 12), innerWidth - w - 8) + 'px';
  sb.style.top = (top > m.top + 48 ? top : Math.min(vis.at(-1).bottom + 8, innerHeight - h - 12)) + 'px';
}

/* ---------- cortar un texto sin dejar marcas sueltas ---------- */
const SPANS = [[/`([^`]+)`/g, '`', '`'], [/\{\{(.+?)\}\}/g, '{{', '}}'], [/\*\*(.+?)\*\*/g, '**', '**'], [/(?<=^|[\s(>])\*(?!\s|\*)([^*]+?)\*(?!\*)/g, '*', '*'], [/~~(.+?)~~/g, '~~', '~~'], [/==(.+?)==/g, '==', '=='], [/\[\[(.+?)\]\]/g, '[[', ']]', 1], [/\[([^[\]]+)\]\(https?:\/\/[^\s)]+\)/g, '[', null, 1]];
function spansAt(t, p) {
  const out = [];
  for (const [re, L, R, link] of SPANS) for (const m of t.matchAll(re)) {
    const s = m.index, e = s + m[0].length;
    if (s < p && p < e) out.push({ s, e, cs: s + L.length, ce: R ? e - R.length : s + L.length + m[1].length, L, R, link });
  }
  return out.sort((x, y) => x.s - y.s || y.e - x.e);
}
const EMPTYM = /\*\*\*\*|~~~~|====|``|\{\{\}\}|\[\[\]\]/g;
function cutLeft(t, p) {
  let x = t.slice(0, p);
  for (const m of spansAt(t, p).reverse()) {
    if (p <= m.cs) x = x.slice(0, m.s);
    else if (p >= m.ce) x += t.slice(p, m.e);
    else if (m.link) x = x.slice(0, m.s) + x.slice(m.cs);
    else x = x.replace(/\s+$/, '') + m.R + (/\s$/.test(x) ? ' ' : '');
  }
  return x.replace(EMPTYM, '');
}
function cutRight(t, p) {
  let x = t.slice(p);
  for (const m of spansAt(t, p).reverse()) {
    const at = m.ce - p; // dónde acaba lo de dentro
    if (p >= m.ce) x = x.slice(Math.max(0, x.length - (t.length - m.e)));
    else if (m.link) x = x.slice(0, at) + x.slice(at + (m.e - m.ce));
    else x = p <= m.cs ? t.slice(m.s, m.cs) + x.slice(m.cs - p) : m.L + x;
  }
  return x.replace(EMPTYM, '');
}
function segText(t, a, z) { const c = cutLeft(t, z); return a <= 0 ? c : cutRight(c, Math.min(a, c.length)); }

/* un desplegable cerrado arrastra lo que lleva dentro */
function withKids(n, ids) {
  const out = new Set(ids);
  n.blocks.forEach((b, i) => { if (out.has(b.id) && b.toggle && b.collapsed) for (let j = i + 1; j < n.blocks.length && (n.blocks[j].indent || 0) > (b.indent || 0); j++) out.add(n.blocks[j].id); });
  return out;
}
/* borra lo marcado, une los extremos y deja el cursor en la unión */
function delTS() {
  const n = S.notes[cur], [s, z] = tsEnds(), A = n.blocks[s.i], Z = n.blocks[z.i], wa = isWhole(A, s.i), wz = isWhole(Z, z.i);
  const pa = preLen(A, s.i), pz = preLen(Z, z.i), all = !wa && s.o <= pa, L = wa ? '' : cutLeft(A.text, Math.max(s.o, pa)), R = wz ? '' : cutRight(Z.text, Math.max(z.o, pz));
  const gone = withKids(n, visible(n).filter(i => i > s.i && i < z.i).map(i => n.blocks[i].id));
  const kids = b => withKids(n, [b.id]).forEach(id => id !== b.id && gone.add(id));
  let keep = A, at;
  if (s.i !== z.i) { gone.add(Z.id); if (wz || !R.trim()) kids(Z); }
  if (wa) {
    // empezaba en una tabla o imagen: se va entera y queda lo que sobrara del último bloque
    if (s.i !== z.i && !wz && R.trim()) { gone.delete(Z.id); gone.add(A.id); keep = Z; Z.text = Z.text.slice(0, pz) + R; at = pz; }
    else { keep = { id: uid(), text: '', indent: A.indent || 0 }; n.blocks.splice(s.i, 1, keep); at = 0; }
  } else {
    if (s.i > 0 && all && !R.trim()) { A.text = ''; if (A.collapsed) kids(A); delete A.toggle; delete A.collapsed; at = 0; }
    else { A.text = L + R; at = L.length; }
  }
  gone.delete(keep.id);
  n.blocks = n.blocks.filter(b => !gone.has(b.id));
  if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 });
  clearTS();
  touch();
  renderNote();
  editBlock(n.blocks.includes(keep) ? keep.id : n.blocks[1].id, at);
  return document.querySelector('#blocks textarea.ed');
}

/* ---------- copiar ---------- */
/* fuera de Kerno llega como texto y con formato; dentro, el bloque entero con sus fórmulas y tipos de columna */
function copyParts() {
  const n = S.notes[cur];
  if (TS) {
    const [s, z] = tsEnds();
    return tsIdx().map(i => {
      const b = n.blocks[i], w = isWhole(b, i), a = i === s.i && !w ? s.o : 0, e = i === z.i && !w ? z.o : b.text.length, p = preLen(b, i);
      // a medias, el primer bloque va sin su marca de lista o título
      const text = a > p ? segText(b.text, a, e) : segText(b.text, 0, Math.max(e, p));
      return { ...copyB(b), text: i === 0 ? text.replace(/^#+\s*/, '') : text };
    });
  }
  const ids = withKids(n, bselIds());
  return n.blocks.filter(b => ids.has(b.id)).map(copyB);
}
function partsHTML(P) {
  let h = '', list = '';
  const end = () => { if (list) h += `</${list}>`; list = ''; };
  P.forEach(b => {
    const f = blockInfo(b.text), c = clCopy(inline(f.content ?? b.text).replace(/ (?:class|title|data-\w+)="[^"]*"/g, ''), b).replace(/\n/g, '<br>'), li = { bullet: 'ul', task: 'ul', num: 'ol' }[f.type];
    if (li !== list) { end(); if (li) h += `<${(list = li)}>`; }
    if (li) h += `<li>${f.type === 'task' ? (f.checked ? '☑ ' : '☐ ') : ''}${c}</li>`;
    else if (f.type === 'table') h += '<table>' + parseTable(b.text).map((r, k) => `<tr>${r.map(v => `<t${k ? 'd' : 'h'}>${inline(v).replace(/ (?:class|title|data-\w+)="[^"]*"/g, '')}</t${k ? 'd' : 'h'}>`).join('')}</tr>`).join('') + '</table>';
    else if (f.type === 'code') h += `<pre>${esc(parseCode(b.text).body)}</pre>`;
    else h += /^h[123]$/.test(f.type) ? `<${f.type}>${c}</${f.type}>` : f.type === 'quote' || f.type === 'callout' ? `<blockquote>${c}</blockquote>` : f.type === 'hr' ? '<hr>' : `<p>${c}</p>`;
  });
  end();
  return h;
}
const KMARK = /<meta name="kerno" content="([^"]*)">/;
function onCopy(e) {
  if ((!TS && !BS) || !S || mode !== 'write' || document.activeElement?.closest?.('input,textarea,[contenteditable]')) return;
  const P = copyParts(), n = S.notes[cur];
  if (!P.length) return;
  const base = Math.min(...P.map(b => b.indent || 0));
  const kept = P.map(b => ({ t: CHRE.test(b.text) ? linkOut(n, b.text) : b.text, i: (b.indent || 0) - base, g: b.toggle ? 1 : 0, m: blockMeta(n, b) }));
  e.preventDefault();
  e.clipboardData.setData('text/plain', P.length === 1 ? P[0].text : P.map(b => '  '.repeat((b.indent || 0) - base) + (CHRE.test(b.text) ? linkOut(n, b.text) : b.text)).join('\n'));
  e.clipboardData.setData('text/html', `<meta name="kerno" content="${encodeURIComponent(JSON.stringify(kept)).replace(/'/g, '%27')}">` + partsHTML(P));
  if (e.type === 'cut') { if (TS) delTS(); else delBS(); toast('Cortado'); } else toast('Copiado');
}
document.addEventListener('copy', onCopy);
document.addEventListener('cut', onCopy);
// lo copiado en Kerno vuelve igual que estaba
function kernoClip(html) {
  const m = KMARK.exec(html || '');
  if (!m) return null;
  try {
    const L = JSON.parse(decodeURIComponent(m[1]));
    if (!Array.isArray(L) || !L.length) return null;
    return L.slice(0, 5000).map(x => { const o = { text: String(x.t ?? ''), indent: Math.max(0, Math.min(6, +x.i || 0)), ...cleanMeta(x.m) }; if (x.g) o.toggle = true; return o; });
  } catch (e) { return null; }
}

/* ---------- formato, sangría y mover ---------- */
function wrapTS([L, R]) {
  const n = S.notes[cur], [s, z] = tsEnds(), seg = [];
  tsIdx().forEach(i => {
    const b = n.blocks[i];
    if (i === 0 || isWhole(b, i)) return;
    const p = preLen(b, i);
    let a = i === s.i ? Math.max(s.o, p) : p, e = i === z.i ? z.o : b.text.length;
    while (a < e && /\s/.test(b.text[a])) a++;
    while (e > a && /\s/.test(b.text[e - 1])) e--;
    // si las marcas quedan justo fuera o justo dentro, cuentan
    if (b.text.slice(a - L.length, a) === L && b.text.slice(e, e + R.length) === R && a - L.length >= p) { a -= L.length; e += R.length; }
    if (a < e) seg.push({ b, i, a, e });
  });
  if (!seg.length) return;
  const on = q => { const t = q.b.text.slice(q.a, q.e); return t.length > L.length + R.length && t.startsWith(L) && t.endsWith(R) && !t.slice(L.length, -R.length).includes(L); };
  const off = seg.every(on), back = TS.a.i > TS.f.i || (TS.a.i === TS.f.i && TS.a.o > TS.f.o);
  const ns = { ...s }, nz = { ...z };
  seg.forEach(q => {
    const t = q.b.text.slice(q.a, q.e), core = t.split(L).join('').split(R).join(''), x = off ? core : L + core + R, d = q.b.text.length;
    q.b.text = q.b.text.slice(0, q.a) + x + q.b.text.slice(q.e);
    if (q.i === s.i && s.o > preLen(q.b, q.i)) ns.o = q.a;
    if (q.i === z.i) nz.o = z.o >= d ? q.b.text.length : q.a + x.length;
  });
  touch();
  renderNote();
  showTS(back ? { a: nz, f: ns } : { a: ns, f: nz });
}
function tsToBlocks() { const n = S.notes[cur], I = tsIdx().filter(i => i > 0), t = TS; clearTS(); if (I.length) BS = { a: n.blocks[I[0]].id, f: n.blocks[I.at(-1)].id }; return t; }

/* ---------- teclado ---------- */
function startTS(ta, dir, gran) {
  // desde lo que se está escribiendo: el mismo ancla, y el otro extremo sale del bloque
  const n = S.notes[cur], b = ta._b, i = n.blocks.indexOf(b), wp = ta._wrap ? b.text.indexOf('\n') + 1 : 0, bk = ta.selectionDirection === 'backward';
  const a = (bk ? ta.selectionEnd : ta.selectionStart) + wp, f = (bk ? ta.selectionStart : ta.selectionEnd) + wp;
  commitEdit();
  const el = blockEl(b.id), p = domAt(el, b, i, a), q = domAt(el, b, i, f), s = getSelection();
  s.setBaseAndExtent(p[0], p[1], q[0], q[1]);
  if (dir) stepTS(dir, gran);
}
function stepTS(dir, gran = 'line') {
  const s = getSelection(), n = S.notes[cur];
  const old = TS && JSON.stringify(TS.f);
  let t = null;
  // hay paradas que no se notan (viñetas, huecos entre bloques): se sigue hasta que algo cambie
  for (let k = 0; k < 5; k++) {
    const y0 = s.focusNode, o0 = s.focusOffset;
    s.modify('extend', dir, gran);
    // no salir de la nota: su final es el tope
    if (!$('#blocks').contains(s.focusNode)) { const last = tsBlks().filter(e => !e.classList.contains('hid')).at(-1); if (dir === 'forward') s.extend(last, last.childNodes.length); else s.extend(y0, o0); t = readSel(); break; }
    t = readSel();
    if (!t || !old || JSON.stringify(t.f) !== old || (s.focusNode === y0 && s.focusOffset === o0)) break;
  }
  if (t) { setTS(t); const el = blockEl(n.blocks[t.f.i].id); el?.scrollIntoView({ block: 'nearest' }); } else clearTS(true);
}
function selectAllTS() {
  const n = S.notes[cur], V = visible(n).filter(i => i > 0);
  if (!V.length || (V.length === 1 && !n.blocks[V[0]].text.trim())) return false;
  if (editing) commitEdit();
  showTS({ a: { i: V[0], o: 0 }, f: { i: V.at(-1), o: n.blocks[V.at(-1)].text.length } });
  return true;
}
/* Shift+flecha al llegar al borde del bloque que se escribe */
function edgeKey(e, ta) {
  if (!e.shiftKey || e.altKey || !/^Arrow/.test(e.key)) return false;
  const back = ta.selectionDirection === 'backward' && ta.selectionStart !== ta.selectionEnd, p = back ? ta.selectionStart : ta.selectionEnd, v = ta.value, up = e.key === 'ArrowUp', dn = e.key === 'ArrowDown', word = e.ctrlKey || e.metaKey;
  if ((up || dn) && word) return false; // mover el bloque
  if (e.key === 'ArrowLeft' && p > 0) return false;
  if (e.key === 'ArrowRight' && p < v.length) return false;
  const line = k => Math.round(caretXY(ta, k).y);
  if (up && (v.slice(0, p).includes('\n') || line(p) > line(0) + 4)) return false;
  if (dn && (v.slice(p).includes('\n') || line(p) < line(v.length) - 4)) return false;
  const n = S.notes[cur], V = visible(n), i = n.blocks.indexOf(ta._b), k = V.indexOf(i);
  if ((up || e.key === 'ArrowLeft') ? k <= 0 : k >= V.length - 1) return false;
  e.preventDefault();
  e.stopPropagation();
  startTS(ta, up || e.key === 'ArrowLeft' ? 'backward' : 'forward', up || dn ? 'line' : word ? 'word' : 'character');
  return true;
}
const TSW = e => (e.shiftKey ? { KeyS: ['~~', '~~'], KeyH: ['==', '=='] } : { KeyB: ['**', '**'], KeyI: ['*', '*'], KeyE: ['`', '`'] })[e.code];
/* teclas con texto marcado. Devuelve true si ya está todo hecho */
function tsKey(e) {
  const mod = e.ctrlKey || e.metaKey, k = e.key;
  if (/^(Shift|Control|Alt|Meta|CapsLock|AltGraph|ContextMenu|F\d+)$/.test(k)) return false;
  if (k === 'Escape') { clearTS(); return true; }
  if (k === 'Backspace' || k === 'Delete') { delTS(); return true; }
  if (/^Arrow/.test(k)) {
    if (e.altKey || (mod && e.shiftKey && /Up|Down/.test(k))) { tsToBlocks(); paintBsel(); return bselKey(e); }
    const back = /Up|Left/.test(k);
    if (e.shiftKey) { stepTS(back ? 'backward' : 'forward', /Up|Down/.test(k) ? 'line' : mod ? 'word' : 'character'); return true; }
    const p = tsEnds()[back ? 0 : 1], b = S.notes[cur].blocks[p.i];
    clearTS();
    editBlock(b.id, isWhole(b, p.i) ? 'end' : p.o);
    return true;
  }
  if (k === 'Home' || k === 'End') { if (!e.shiftKey) return false; stepTS(k === 'Home' ? 'backward' : 'forward', mod ? 'documentboundary' : 'lineboundary'); return true; }
  if (k === 'Tab') { const n = S.notes[cur], t = TS; tsIdx().forEach(i => { if (i) n.blocks[i].indent = Math.max(0, Math.min(6, (n.blocks[i].indent || 0) + (e.shiftKey ? -1 : 1))); }); touch(); renderNote(); showTS(t); return true; }
  if (mod && !e.altKey && k.toLowerCase() === 'a') return selectAllTS();
  if (e.altKey && !mod && e.code === 'KeyC') { clAgain(); return true; }
  if (mod && !e.altKey && TSW(e)) { wrapTS(TSW(e)); return true; }
  if (mod && !e.altKey && k.toLowerCase() === 'v') { delTS(); return 'pass'; } // el pegado cae en el hueco
  if (k === 'Enter' && !mod) { const ta = delTS(); ta?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); return true; }
  // escribir encima: el hueco recibe la letra, también las que llevan tilde
  if ((k.length === 1 && !mod && !(e.altKey && !e.getModifierState?.('AltGraph'))) || k === 'Dead' || k === 'Process') { delTS(); return 'pass'; }
  return false;
}

/* ---------- ratón ---------- */
let DG = null; // arrastre en curso
const textAt = (x, y) => { const p = document.caretPositionFromPoint?.(x, y); if (p) return [p.offsetNode, p.offset]; const r = document.caretRangeFromPoint?.(x, y); return r ? [r.startContainer, r.startOffset] : null; };
// el punto de texto más cercano al ratón, aunque esté en el margen o por debajo de la nota
function nearPoint(x, y) {
  const V = tsBlks().filter(e => !e.classList.contains('hid')), R = V.map(e => e.getBoundingClientRect());
  let k = R.findIndex(r => y < r.bottom);
  if (k < 0) { const c = V.at(-1); return [c, c.childNodes.length]; }
  const n = S.notes[cur], i = n.blocks.findIndex(b => b.id === V[k].dataset.id), c = V[k].querySelector('.c') || V[k], q = c.getBoundingClientRect();
  if (isWhole(n.blocks[i], i)) return y < (R[k].top + R[k].bottom) / 2 ? [V[k], 0] : [V[k], V[k].childNodes.length];
  const p = textAt(Math.min(Math.max(x, q.left + 1), q.right - 1), Math.min(Math.max(y, q.top + 2), q.bottom - 2));
  return p && c.contains(p[0]) ? p : x < q.left ? [c, 0] : [c, c.childNodes.length];
}
function dragTo(x, y) {
  const q = nearPoint(x, y), n = S.notes[cur];
  if (!q || !DG.a) return;
  const i = n.blocks.findIndex(b => b.id === DG.a.id), el = i >= 0 && blockEl(DG.a.id);
  if (!el) return;
  const p = domAt(el, n.blocks[i], i, DG.a.o);
  getSelection().setBaseAndExtent(p[0], p[1], q[0], q[1]);
}
$('#blocks').addEventListener('mousedown', e => {
  DG = null;
  if (e.button !== 0 || e.target.closest('button,.hd,.ad,.cb,.bdw,.tci,.chart,.img .im,.im-f,input,select,.tbh,.tb-bar')) return;
  const blk = e.target.closest('.blk'), ta = e.target.closest('textarea.ed');
  if (!blk) return;
  if (e.shiftKey && !ta && (TS || editing)) {
    // Mayús+clic: hasta aquí
    const cta = document.querySelector('#blocks textarea.ed'), n = S.notes[cur];
    if (!TS && !cta) return;
    e.preventDefault();
    if (cta) startTS(cta); 
    const s = getSelection(), q = nearPoint(e.clientX, e.clientY);
    if (s.rangeCount && q) s.setBaseAndExtent(s.anchorNode, s.anchorOffset, q[0], q[1]);
    DG = { shift: 1 };
    const t = readSel();
    if (t) setTS(t);
    return;
  }
  const id = blk.dataset.id, n = S.notes[cur], i = n.blocks.findIndex(b => b.id === id);
  if (i < 0) return;
  let a = null;
  if (ta) a = null; // se sabe al mover: el navegador aún no ha puesto el cursor
  else if (!isWhole(n.blocks[i], i)) { const q = nearPoint(e.clientX, e.clientY), M = visMap(blk, n.blocks[i], i); a = { id, o: q && M ? rawFrom(M, visAt(M, q[0], q[1])) : 0 }; } else a = { id, o: 0 };
  DG = { id, i, ta, a, x: e.clientX, y: e.clientY };
  // al leer, el arrastre lo lleva Kerno: el navegador coloca mal el final si se suelta fuera del texto.
  // El doble y el triple clic siguen siendo suyos
  if (!ta && e.detail < 2 && !isWhole(n.blocks[i], i)) { e.preventDefault(); if (!getSelection().isCollapsed) getSelection().removeAllRanges(); DG.own = 1; }
}, true);
addEventListener('mousemove', e => {
  if (!DG || DG.shift) return;
  if (!(e.buttons & 1)) { DG = null; return; }
  DG.mx = e.clientX; DG.my = e.clientY;
  if (!DG.on) {
    if (Math.abs(e.clientX - DG.x) + Math.abs(e.clientY - DG.y) < 5) return;
    const el = DG.ta ? DG.ta : blockEl(DG.id), r = el?.getBoundingClientRect();
    if (!r) return;
    if (!DG.own && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2) return;
    if (DG.ta) {
      const ta = DG.ta, b = ta._b, wp = ta._wrap ? b.text.indexOf('\n') + 1 : 0;
      DG.a = { id: b.id, o: (ta.selectionDirection === 'backward' ? ta.selectionEnd : ta.selectionStart) + wp };
    }
    if (editing) commitEdit();
    DG.on = 1;
    document.body.classList.add('dragtxt');
    autoScroll();
  }
  e.preventDefault();
  dragTo(e.clientX, e.clientY);
  requestAnimationFrame(() => DG?.on && dragTo(DG.mx, DG.my)); // después del navegador, que también intenta seleccionar
});
function autoScroll() {
  if (!DG?.on) return;
  const m = $('#main'), r = m.getBoundingClientRect(), up = r.top + 70 - DG.my, dn = DG.my - (r.bottom - 50);
  if (up > 0 || dn > 0) { const t = m.scrollTop; m.scrollTop += up > 0 ? -Math.min(24, up / 3 + 2) : Math.min(24, dn / 3 + 2); if (m.scrollTop !== t) dragTo(DG.mx, DG.my); }
  requestAnimationFrame(autoScroll);
}
let noClick = 0;
addEventListener('mouseup', e => {
  const d = DG;
  DG = null;
  document.body.classList.remove('dragtxt');
  if (!d) return;
  if (d.on || d.shift) {
    noClick = Date.now();
    if (d.on) { DG = d; dragTo(e.clientX, e.clientY); DG = null; }
    const t = readSel(), b = t && S.notes[cur].blocks[t.a.i];
    if (!t) { clearTS(true); if (d.own) editBlock(d.id, d.a.o); return; }
    // dentro de un solo bloque: listo para escribir, con lo marcado
    if (t.a.i === t.f.i && !isWhole(b, t.a.i) && !d.shift) return editBlock(b.id, Math.min(t.a.o, t.f.o), Math.max(t.a.o, t.f.o));
    setTS(t);
    return;
  }
  // un solo bloque, pero soltando fuera de él: también se queda listo para escribir
  if (!d.ta && !e.target.closest?.(`.blk[data-id="${d.id}"]`)) {
    const t = readSel(), n = S.notes[cur];
    if (t && t.a.i === t.f.i && !isWhole(n.blocks[t.a.i], t.a.i)) { noClick = Date.now(); const [s, z] = [Math.min(t.a.o, t.f.o), Math.max(t.a.o, t.f.o)]; setTimeout(() => editBlock(n.blocks[t.a.i].id, s, z), 0); } else if (t) setTS(t);
  }
});
// el clic que sigue a un arrastre no es un clic
addEventListener('click', e => { if (noClick && Date.now() - noClick < 60) { noClick = 0; e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('mousedown', e => { if (TS && e.button === 0 && !e.shiftKey && !e.target.closest('#selbar,#kai,#tb,#fmt')) clearTS(true); }, true);
document.addEventListener('selectionchange', () => {
  if (!TS || DG) return;
  const s = getSelection();
  if (!s || s.isCollapsed || !$('#blocks').contains(s.anchorNode)) clearTS(true);
});
$('#main').addEventListener('scroll', () => { if (TS) placeTSbar(); });
addEventListener('resize', () => { if (TS) setTimeout(placeTSbar, 0); });
