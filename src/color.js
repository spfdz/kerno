/* ---------- color de texto ----------
   El color no se escribe en el texto: va aparte, en b.co = { t: el texto al que se refiere, r: [[desde, hasta, letra, fondo]] }.
   Así no hay marcas que ver ni que borrar sin querer, y buscar, las fechas, la IA y las tarjetas leen el texto limpio.
   Cuando el texto cambia (al escribir, partir una línea, juntar dos, pegar o corregir), cada letra conserva el suyo. */
const CLK = [['red', 'Rojo', 'Red', 'c4313a', 'fbe0e1'], ['orange', 'Naranja', 'Orange', 'b04a00', 'fde6d3'], ['yellow', 'Amarillo', 'Yellow', '8a6200', 'fbefbf'], ['green', 'Verde', 'Green', '17794a', 'd9f1e2'], ['blue', 'Azul', 'Blue', '0a63d8', 'dbeafd'], ['purple', 'Morado', 'Purple', '7440cf', 'eae0fb'], ['pink', 'Rosa', 'Pink', 'b52d7b', 'fbdfee'], ['gray', 'Gris', 'Gray', '6a6a70', 'e9e9ec']];
const CLN = new Set(CLK.map(x => x[0]));
const clCan = (b, i) => i > 0 && !!b && !SOLID(b.text);

/* de tramos a un color por letra («red|yellow») y al revés */
function clArr(r, n) {
  const A = new Array(n).fill('');
  for (const [a, z, f, g] of r || []) for (let i = Math.max(0, a); i < Math.min(n, z); i++) A[i] = (f || '') + '|' + (g || '');
  return A;
}
function clRuns(A) {
  const R = [];
  for (let i = 0; i < A.length;) { let j = i + 1; while (j < A.length && A[j] === A[i]) j++; if (A[i] && A[i] !== '|') R.push([i, j, ...A[i].split('|')]); i = j; }
  return R;
}
const clSet = (b, A) => { const r = clRuns(A); if (r.length) b.co = { t: b.text, r }; else delete b.co; };

/* el texto ha cambiado: qué color le toca a cada letra. pen = el color elegido para lo que se escribe ahora */
function clFix(b, pen) {
  const co = b.co;
  if (!co) { if (pen?.n) { const A = new Array(b.text.length).fill(''); for (let i = pen.at - pen.n; i < pen.at; i++) A[i] = pen.s; clSet(b, A); } return; }
  if (co.t == null) co.t = b.text;
  if (co.t === b.text) return;
  if (SOLID(b.text)) { delete b.co; return; }
  const O = co.t, N = b.text, C = clArr(co.r, O.length);
  let p = 0, s = 0;
  const m = Math.min(O.length, N.length);
  if (pen?.n && N.length - O.length === pen.n) p = Math.min(m, pen.at - pen.n); // se sabe dónde se ha escrito
  else while (p < m && O[p] === N[p]) p++;
  while (s < m - p && O[O.length - 1 - s] === N[N.length - 1 - s]) s++;
  const L = O.slice(p, O.length - s), M = N.slice(p, N.length - s), cl = C.slice(p, O.length - s), l = p ? C[p - 1] : '', r = s ? C[O.length - s] : '';
  let mid = [];
  if (M && !L) {
    // al final de una palabra con color, seguirla la pinta también; un espacio ya no. Si toda la línea lo lleva, sigue
    const k = blockPre(O), all = !s && l && C.slice(k, p).every(x => x === l);
    mid = new Array(M.length).fill(l === r || all || (l && !/^[\s*~=`\])}]/.test(M)) ? l : '');
  } else if (M) {
    const one = cl.every(x => x === cl[0]) ? cl[0] : null;
    if (one != null && L.length * M.length > 2.5e5) mid = new Array(M.length).fill(one);
    else {
      const map = clLcs(L, M);
      for (let i = 0; i < M.length; i++) mid.push(map[i] >= 0 ? cl[map[i]] : null);
      // lo que es nuevo toma el de su alrededor si coincide, o el de lo que había
      for (let i = 0; i < mid.length; i++) if (mid[i] == null) { let j = i; while (j < mid.length && mid[j] == null) j++; const x = i ? mid[i - 1] : l, y = j < mid.length ? mid[j] : r, v = !i && j === mid.length && one != null ? one : x === y ? x : one != null ? one : ''; for (; i < j; i++) mid[i] = v; i--; }
    }
  }
  const A = [...C.slice(0, p), ...mid, ...C.slice(O.length - s)];
  if (pen?.n) for (let i = Math.max(0, pen.at - pen.n); i < pen.at && i < A.length; i++) A[i] = pen.s;
  clSet(b, A);
}
const blockPre = t => (t.match(HANG) || t.match(COPRE) || t.match(PREF) || [''])[0].length;
/* qué letra de antes es cada letra de ahora */
function clLcs(a, b) {
  const n = a.length, m = b.length, map = new Array(m).fill(-1);
  if (n * m > 2.5e5) return map;
  const w = m + 1, D = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i * w + j] = a[i] === b[j] ? D[(i + 1) * w + j + 1] + 1 : Math.max(D[(i + 1) * w + j], D[i * w + j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) if (a[i] === b[j]) map[j++] = i++; else if (D[(i + 1) * w + j] >= D[i * w + j + 1]) i++; else j++;
  return map;
}

/* Lo que se elige sin nada seleccionado: con ese color sale lo que se escriba a continuación, ahí mismo */
let PEN = null; // {ta, at, s}
const penOn = ta => !!PEN && PEN.ta === ta && ta.isConnected && ta.selectionStart === ta.selectionEnd && ta.selectionStart === PEN.at;

/* después de cualquier cambio en la nota abierta, contra cómo estaba (lo llama record) */
function clTouch(n, was) {
  if (!PEN && !n.blocks.some(b => b.co) && !was?.some(b => b.co)) return;
  const ta = document.querySelector('#blocks textarea.ed'), old = was && new Map(was.map(b => [b.id, b]));
  let pen = null;
  if (PEN) {
    const o = old?.get(PEN.ta._b.id), k = PEN.ta === ta ? ta.selectionStart - PEN.at : 0;
    if (PEN.ta !== ta || !ta._b) PEN = null;
    else if (o && o.text !== ta._b.text) { if (k > 0) pen = { b: ta._b, at: ta.selectionStart, n: k, s: PEN.s }; PEN.at = ta.selectionStart; }
  }
  n.blocks.forEach((b, i) => { if (!i) { delete b.co; return; } if (b.co || pen?.b === b) clFix(b, pen?.b === b ? pen : null); });
  if (!old) return;
  // un trozo que ha pasado a otra línea se lleva su color: al partir una línea, al juntar dos o al pegar en medio
  const now = new Map(n.blocks.map(b => [b.id, b]));
  for (const o of was.slice(1)) {
    const s = now.get(o.id);
    if (s && s.text.length >= o.text.length) continue;
    const tail = (x, y) => { let k = 0; while (k < x.length && k < y.length && x[x.length - 1 - k] === y[y.length - 1 - k]) k++; return k; };
    let best = null, len = 0;
    for (let i = 1; i < n.blocks.length; i++) {
      const c = n.blocks[i], q = old.get(c.id);
      if (c.id === o.id || (q && q.text.length >= c.text.length) || SOLID(c.text)) continue;
      const k = Math.min(tail(o.text, c.text), o.text.length - blockPre(o.text));
      if (k > len && (!q || k > tail(o.text, q.text))) { best = c; len = k; }
    }
    if (!best || !(o.co || best.co)) continue;
    const C = clArr(o.co?.r, o.text.length), A = clArr(best.co?.r, best.text.length);
    for (let k = 1; k <= len; k++) A[A.length - k] = C[C.length - k];
    clSet(best, A);
  }
}

/* ---------- pintarlo ---------- */
const clCls = s => { const [f, g] = s.split('|'); return (f ? 'tx-' + f : '') + (g ? (f ? ' ' : '') + 'hl-' + g : ''); };
/* envuelve en la página las letras que llevan color; mark(span, s) dice cómo */
function clWrap(el, b, i, mark) {
  const M = visMap(el, b, i);
  if (!M) return;
  const A = clArr(b.co.r, b.text.length);
  for (const { n, at } of M.nodes) {
    const m = n.parentElement.closest('.mth,math');
    if (m) { const s = A[M.map[at]]; if (s && !m.dataset.cl) { m.dataset.cl = 1; mark(m, s); } continue; }
    const t = n.data;
    let node = n;
    for (let k = 0; k < t.length;) {
      const s = A[M.map[at + k]] || '';
      let j = k + 1;
      while (j < t.length && (A[M.map[at + j]] || '') === s) j++;
      const rest = j < t.length ? node.splitText(j - k) : null;
      if (s && s !== '|') { const x = document.createElement('span'); mark(x, s); node.replaceWith(x); x.append(node); }
      node = rest;
      k = j;
    }
  }
}
function clHTML(h, b, i) {
  const t = document.createElement('template');
  t.innerHTML = h;
  clWrap(t.content.firstElementChild, b, i, (x, s) => clCls(s).split(' ').forEach(c => x.classList.add(c)));
  t.content.querySelectorAll('[data-cl]').forEach(x => x.removeAttribute('data-cl'));
  return t.innerHTML;
}
const clHex = (k, g) => '#' + CLK.find(x => x[0] === k)[g ? 4 : 3];
const clCss = s => { const [f, g] = s.split('|'); return [f && 'color:' + clHex(f), g && 'background:' + clHex(g, 1)].filter(Boolean).join(';'); };

/* Mientras se escribe: una copia del texto, con sus colores, justo encima de la línea. La línea de debajo sigue llevando
   el cursor, la selección y el corrector. */
// lleva las mismas clases que la línea: la letra sale igual también con el tamaño de letra del teléfono cambiado
const clRO = new ResizeObserver(E => E.forEach(e => e.target._cl && clPlace(e.target)));
function clPlace(ta) {
  const o = ta._cl, s = getComputedStyle(ta);
  o.className = ta.className.replace('hasco', 'edco');
  o.style.textIndent = ta.style.textIndent;
  o.style.padding = s.padding;
  o.style.direction = s.direction;
  o.style.left = ta.offsetLeft + 'px';
  o.style.top = ta.offsetTop + 'px';
  o.style.width = ta.offsetWidth + 'px';
  o.style.height = ta.offsetHeight + 'px';
}
function clLive(ta = document.querySelector('#blocks textarea.ed')) {
  if (!ta || !ta._b) return;
  const on = penOn(ta), b = ta._b, f = on ? PEN.s.split('|')[0] : '';
  ta.style.caretColor = f ? `var(--k-${f})` : '';
  if (!b.co || ta._wrap || b.text !== ta.value) { if (ta._cl) { ta._cl.remove(); ta._cl = null; ta.classList.remove('hasco'); clRO.unobserve(ta); } return; }
  if (!ta._cl) { ta._cl = document.createElement('div'); ta._cl.setAttribute('aria-hidden', 'true'); ta.after(ta._cl); ta.classList.add('hasco'); clRO.observe(ta); }
  let h = '', at = 0;
  for (const [a, z, x, g] of b.co.r) { h += esc(b.text.slice(at, a)) + `<span class="${clCls(x + '|' + g)}">${esc(b.text.slice(a, z))}</span>`; at = z; }
  ta._cl.innerHTML = h + esc(b.text.slice(at)) + '\u200b';
  clPlace(ta);
}

/* ---------- ponerlo ---------- */
/* dónde se aplica: lo marcado en varias líneas, las líneas elegidas, lo seleccionado o la palabra en la que se está */
function clWhere() {
  const n = S.notes[cur], out = [], put = (i, a, z) => { const b = n.blocks[i]; if (!clCan(b, i)) return; const p = preLen(b, i); a = Math.max(a, p); while (a < z && /\s/.test(b.text[a])) a++; while (z > a && /\s/.test(b.text[z - 1])) z--; if (a < z) out.push({ b, a, z }); };
  if (TS) { const [s, z] = tsEnds(); tsIdx().forEach(i => put(i, i === s.i ? s.o : 0, i === z.i ? z.o : n.blocks[i].text.length)); return out; }
  if (BS) { bselIds().forEach(id => { const i = n.blocks.findIndex(b => b.id === id); put(i, 0, n.blocks[i].text.length); }); return out; }
  const ta = document.querySelector('#blocks textarea.ed');
  if (!ta || ta._wrap || !clCan(ta._b, ta._i)) return out;
  let s = ta.selectionStart, e = ta.selectionEnd;
  const v = ta.value;
  if (s === e && !penOn(ta)) { const w = /[\p{L}\p{N}]/u; if (w.test(v[s] || '') && w.test(v[s - 1] || '')) { while (s > 0 && w.test(v[s - 1])) s--; while (e < v.length && w.test(v[e])) e++; } }
  if (s < e) put(ta._i, s, e);
  return out;
}
/* el color de lo elegido, si es uno solo: [letra, fondo] */
function clNow() {
  const ta = document.querySelector('#blocks textarea.ed');
  if (!TS && !BS && ta && penOn(ta)) return PEN.s.split('|');
  const W = clWhere();
  if (!W.length) { const c = ta?._b?.co ? clArr(ta._b.co.r, ta.value.length)[ta.selectionStart - 1] : ''; return (c || '|').split('|'); }
  let f = null, g = null;
  for (const { b, a, z } of W) { const A = clArr(b.co?.r, b.text.length); for (let i = a; i < z; i++) { const [x, y] = (A[i] || '|').split('|'); f = f == null || f === x ? x : '-'; g = g == null || g === y ? y : '-'; } }
  return [f || '', g || ''];
}
/* k = 0 la letra, 1 el fondo; v = un color o nada. Elegir el que ya tiene lo quita */
function clApply(k, v, W = clWhere()) {
  const ta = document.querySelector('#blocks textarea.ed'), now = clNow();
  if (v) CLAST = [k, v];
  if (v && now[k] === v) v = '';
  if (!W.length) {
    if (!ta || ta._wrap || !clCan(ta._b, ta._i)) return toast(ta ? LX('Aquí el texto no lleva color', 'Text here has no colour') : LX('Selecciona antes un texto', 'Select some text first'));
    const s = now.map(x => (x === '-' ? '' : x));
    s[k] = v;
    PEN = { ta, at: ta.selectionStart, s: s.join('|') };
    clLive(ta);
    return;
  }
  for (const { b, a, z } of W) {
    clFix(b);
    const A = clArr(b.co?.r, b.text.length);
    for (let i = a; i < z; i++) { const s = (A[i] || '|').split('|'); s[k] = v; A[i] = s.join('|'); }
    clSet(b, A);
  }
  PEN = null;
  histOf(cur).k = null;
  touch();
  if (TS) { const t = TS; renderNote(); showTS(t); } else if (!ta) { renderNote(); if (BS) paintBsel(); } else W.some(x => x.b !== ta._b) && renderNote();
}

/* Alt+C: otra vez el último color que se ha usado */
let CLAST = [0, 'red'];
const clAgain = () => { const [k, v] = CLAST; clApply(k, v); };

/* los colores para elegir */
const clPal = () => {
  const now = clNow(), one = (k, v, l) => `<button type="button" data-cl="${k},${v}" class="cl-b${k ? ' bg' : ''}${v ? '' : ' no'}" aria-pressed="${now[k] === v}" title="${l}" aria-label="${k ? LX('Fondo', 'Background') : LX('Letra', 'Text')}: ${l}"><i class="${v ? (k ? 'hl-' : 'tx-') + v : ''}">${k && !v ? '' : 'A'}</i></button>`;
  const row = k => `<div class="cl-r" role="group" aria-label="${k ? LX('Color de fondo', 'Background colour') : LX('Color de letra', 'Text colour')}">${one(k, '', k ? LX('Sin fondo', 'None') : LX('Normal', 'Default'))}${CLK.map(c => one(k, c[0], LX(c[1], c[2]))).join('')}</div>`;
  return `<div class="cl-p"><small>${LX('Letra', 'Text')}</small>${row(0)}<small>${LX('Fondo', 'Background')}</small>${row(1)}</div>`;
};
const clPick = e => { const b = e.target.closest('[data-cl]'); if (!b) return false; const [k, v] = b.dataset.cl.split(','); clApply(+k, v); return true; };
const clIc = (z = 18) => { const [f, g] = clNow(); return `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.500 15.500 12 3.500l5.500 12M8.500 11.500h7"/><path d="M5 20.500h14" stroke-width="3" style="stroke:${CLN.has(f) ? `var(--k-${f})` : CLN.has(g) ? `var(--k-${g})` : 'url(#clg)'}"/></svg>`; };
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="clg" gradientUnits="userSpaceOnUse" x1="5" y1="0" x2="19" y2="0"><stop offset="0" style="stop-color:var(--k-red)"/><stop offset=".34" style="stop-color:var(--k-yellow)"/><stop offset=".67" style="stop-color:var(--k-green)"/><stop offset="1" style="stop-color:var(--k-blue)"/></linearGradient></defs></svg>');

/* en el ordenador, desde la barra que sale al seleccionar */
{
  const sb = $('#selbar'), close = () => sb.querySelector('.cl-d')?.remove();
  new MutationObserver(() => { if (sb.hidden) close(); }).observe(sb, { attributes: true, attributeFilter: ['hidden'] });
  sb.addEventListener('click', e => {
    if (clPick(e)) { e.stopImmediatePropagation(); clBar(); return; }
    if (e.target.closest('.cl-d')) return e.stopImmediatePropagation();
    if (!e.target.closest('[data-c=color]')) return close();
    e.stopImmediatePropagation();
    if (sb.querySelector('.cl-d')) return close();
    const d = document.createElement('div'), at = sb.querySelector('[data-c=color]');
    d.className = 'cl-d';
    d.innerHTML = clPal();
    sb.append(d);
    const r = sb.getBoundingClientRect(), x = Math.min(at.offsetLeft - 12, innerWidth - 8 - d.offsetWidth - r.left);
    d.style.left = x + 'px';
    d.classList.toggle('up', r.bottom + d.offsetHeight + 12 > innerHeight);
  }, true);
}
function clBar() { const sb = $('#selbar'), d = sb.querySelector('.cl-d'), b = sb.querySelector('[data-c=color]'); if (d) d.innerHTML = clPal(); if (b) b.innerHTML = clIc(); }

/* desde el menú de una línea o con «/color» */
function clPop(at, line) {
  const p = $('#pop');
  popFrom = document.activeElement;
  p.setAttribute('role', 'dialog');
  p.setAttribute('aria-label', LX('Color', 'Colour'));
  p.innerHTML = clPal();
  p.hidden = false;
  const r = at.getBoundingClientRect ? at.getBoundingClientRect() : { left: at.x, bottom: at.y, top: at.y };
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + 'px';
  p.style.top = (r.bottom + 6 + p.offsetHeight > innerHeight ? Math.max(8, r.top - p.offsetHeight - 6) : r.bottom + 6) + 'px';
  const W = line && (() => { const n = S.notes[cur], i = n.blocks.indexOf(line), a = clCan(line, i) ? preLen(line, i) : 0; return clCan(line, i) && line.text.trim().length > a ? [{ b: line, a, z: line.text.length }] : null; })();
  p.onmousedown = e => { if (!e.target.closest('input')) e.preventDefault(); };
  p.onclick = e => {
    const b = e.target.closest('[data-cl]');
    if (!b) return;
    const [k, v] = b.dataset.cl.split(',');
    if (W) { const A = clArr(line.co?.r, line.text.length).slice(W[0].a), one = A.every(x => (x || '|').split('|')[+k] === v); clApply(+k, one ? '' : v, W.map(w => ({ ...w, z: line.text.length }))); } else clApply(+k, v);
    p.onmousedown = null;
    closePop(false);
    const ta = document.querySelector('#blocks textarea.ed');
    ta?.focus({ preventScroll: true });
  };
}

/* ---------- que salga también fuera ---------- */
/* en Markdown va como HTML, que es lo que entienden GitHub, Obsidian y los demás; al volver, se lee igual */
const CLT = /<span style="(?:color:(#[0-9a-f]{6}))?;?(?:background:(#[0-9a-f]{6}))?">([\s\S]*?)<\/span>/g;
function clOut(b) {
  clFix(b);
  if (!b.co) return b.text;
  let o = '', at = 0;
  for (const [a, z, f, g] of b.co.r) {
    o += b.text.slice(at, a) + b.text.slice(a, z).split(/(\*\*|~~|==|`|\[\[|\]\]|\{\{|\}\}|\*|\n)/).map((x, k) => (k % 2 || !x.trim() ? x : `<span style="${clCss(f + '|' + g)}">${x}</span>`)).join('');
    at = z;
  }
  return o + b.text.slice(at);
}
function clIn(b) {
  if (!b.text.includes('<span style="') || SOLID(b.text)) return b;
  const key = (h, k) => (h && CLK.find(c => '#' + c[k] === h)?.[0]) || '', r = [];
  let t = '', at = 0, m;
  CLT.lastIndex = 0;
  while ((m = CLT.exec(b.text))) {
    const f = key(m[1], 3), g = key(m[2], 4);
    if (!f && !g) continue;
    t += b.text.slice(at, m.index);
    const a = t.length;
    t += m[3];
    r.push([a, t.length, f, g]);
    at = m.index + m[0].length;
  }
  if (!r.length) return b;
  const x = { ...b, text: t + b.text.slice(at) }, A = clArr(r, x.text.length);
  // las marcas que quedan entre dos trozos del mismo color son parte de él
  for (let i = 1; i < r.length; i++) if (r[i][2] === r[i - 1][2] && r[i][3] === r[i - 1][3] && /^[*~=`[\]{}\n]*$/.test(x.text.slice(r[i - 1][1], r[i][0]))) for (let k = r[i - 1][1]; k < r[i][0]; k++) A[k] = r[i][2] + '|' + r[i][3];
  clSet(x, A);
  return x;
}
/* al copiar, para pegarlo en Word o en un correo */
function clCopy(c, b) {
  clFix(b);
  if (!b.co) return c;
  const t = document.createElement('template');
  t.innerHTML = `<div><div class="c">${c}</div></div>`;
  clWrap(t.content.firstElementChild, b, 1, (x, s) => x.setAttribute('style', clCss(s)));
  t.content.querySelectorAll('[data-cl]').forEach(x => x.removeAttribute('data-cl'));
  return t.content.querySelector('.c').innerHTML;
}
/* en el PDF: los trozos de una línea, partidos donde cambia el color */
function clPdf(rs, b) {
  clFix(b);
  if (!b.co) return rs;
  const A = clArr(b.co.r, b.text.length), rgb = (k, g) => k && clHex(k, g).match(/\w\w/g).map(x => (parseInt(x, 16) / 255).toFixed(3)).join(' ') + ' rg';
  let q = blockPre(b.text);
  return rs.flatMap(r => {
    const at = b.text.indexOf(r.t, q);
    if (at < 0) return [r];
    q = at + r.t.length;
    const o = [];
    for (let i = 0; i < r.t.length;) { let j = i + 1; while (j < r.t.length && A[at + j] === A[at + i]) j++; const [f, g] = (A[at + i] || '|').split('|'); o.push({ ...r, t: r.t.slice(i, j), ...(f ? { c: rgb(f) } : {}), ...(g ? { k: rgb(g, 1) } : {}) }); i = j; }
    return o;
  });
}
/* lo que llega de fuera solo entra si tiene la forma que toca */
const clClean = r => (Array.isArray(r) ? r.slice(0, 400).filter(x => Array.isArray(x) && x[0] >= 0 && x[1] > x[0] && x[1] < 1e5).map(x => [Math.floor(x[0]), Math.floor(x[1]), CLN.has(x[2]) ? x[2] : '', CLN.has(x[3]) ? x[3] : '']).filter(x => x[2] || x[3]) : []);
