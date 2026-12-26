/* ---------- buscar: qué encaja y cuánto ----------
   Cada palabra que se busca es un término { w, alts, ph, typo }. Encaja, de más a menos: la palabra entera, el principio de una
   palabra, otra forma de la misma (célula, células) y, al final, en medio de una palabra. Las faltas solo se miran cuando una
   palabra no sale en ninguna nota: entonces se busca con las que sí están y se dice cuál. */
const SQ_LOW = new Set('a al con de del el en es la las lo los o para por que se su sus un una unas unos y es son esta estan hay tengo tiene mi mis cuando donde como quien cual cuales cuanto cuanta cuantos cuantas what when where which who why how do does did have has are was the an and are at for from in is it my of on or to with'.split(' '));
const sqIsW = c => c !== undefined && /[\p{L}\p{N}]/u.test(c), sqWide = c => c > '\u2e80'; // en chino o japonés no hay espacios: vale en cualquier sitio
const sqStem = w => (w.length > 4 && /[a-z]s$/.test(w) ? w.replace(/es$|s$/, '') : w.length > 3 ? w : '');
/* todas las veces que sale una palabra en un texto ya normalizado: [desde, hasta, cuánto encaja] */
function sqHits(t, w) {
  const out = [];
  if (!w) return out;
  for (let p = t.indexOf(w); p >= 0; p = t.indexOf(w, p + w.length)) {
    const e = p + w.length, a = p === 0 || !sqIsW(t[p - 1]) || sqWide(t[p]), z = e >= t.length || !sqIsW(t[e]) || sqWide(t[e]);
    if (a || w.length > 3) out.push([p, e, a ? (z ? 4 : 3) : 1]);
  }
  if (!out.some(x => x[2] > 1)) {
    const s = sqStem(w);
    if (s && s !== w) for (let p = t.indexOf(s); p >= 0; p = t.indexOf(s, p + s.length)) {
      if (p && sqIsW(t[p - 1])) continue;
      let e = p + s.length;
      while (e < t.length && sqIsW(t[e])) e++;
      if (e - p <= s.length + 2) out.push([p, e, 2.5]);
    }
  }
  return out;
}
/* cuánto encaja un término en un texto, de 0 a 4 */
function sqLvl(t, k) { let m = 0; for (const w of k.alts) { if (m === 4) break; for (const h of sqHits(t, w)) if (h[2] > m) m = h[2]; } return m; }
/* lo que hay que marcar en un texto. Si la palabra sale suelta, no se marca también dentro de otras */
function sqRanges(text, K) {
  const t = nrm(text), R = [];
  for (const k of K) { const H = k.alts.flatMap(w => sqHits(t, w)), good = H.filter(h => h[2] > 1); R.push(...(good.length ? good : H)); }
  R.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const out = [];
  for (const [a, b] of R) { const l = out.at(-1); if (l && a <= l[1]) l[1] = Math.max(l[1], b); else out.push([a, b]); }
  return out;
}
/* letras que hay que cambiar para ir de una palabra a otra, hasta k (dos cruzadas cuentan una) */
function sqDist(a, b, k) {
  if (Math.abs(a.length - b.length) > k) return k + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let m = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v;
      if (v < m) m = v;
    }
    if (m > k) return k + 1;
    p2 = p;
    p = c;
  }
  return p[b.length];
}
const sqSet = C => (C.ws ||= new Set(C.all.split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 2)));
/* las palabras que hay en las notas y más se parecen a la que se ha escrito con una falta */
function sqFix(w, Cs) {
  if (w.length < 4 || /\d/.test(w)) return [];
  const max = w.length < 8 ? 1 : 2, seen = new Map();
  for (const C of Cs) for (const v of sqSet(C)) {
    const s = seen.get(v);
    if (s) { s.n++; continue; }
    let d = sqDist(w, v, max);
    if (d > max && v.length > w.length + max) d = sqDist(w, v.slice(0, w.length), max) + .5; // aún se está escribiendo
    seen.set(v, { d: d + (v[0] === w[0] ? 0 : .6), n: 1 });
  }
  const L = [...seen].filter(([, s]) => s.d <= max + .6).sort((a, b) => a[1].d - b[1].d || b[1].n - a[1].n);
  return L.filter(([, s]) => s.d <= L[0][1].d + .1).slice(0, 4).map(x => x[0]);
}
/* de las palabras escritas a los términos. Cs: lo que se lee de cada nota donde se busca */
function sqTerms(words, Cs) {
  let L = words.map(w => (typeof w === 'string' ? { w } : w)).map(x => ({ w: x.w, ph: !!x.ph, alts: [x.w], typo: '' }));
  const main = L.filter(k => k.ph || !SQ_LOW.has(k.w));
  if (main.length) L = main; // «la membrana de la célula» no son todas las notas con «la»
  for (const k of L) {
    if (k.ph || Cs.some(C => sqLvl(C.all, k))) continue;
    const F = sqFix(k.w, Cs);
    if (F.length) { k.alts = F; k.typo = F[0]; }
  }
  return L;
}
/* ---------- las notas, de la que mejor encaja a la que menos ----------
   only(n, b, i): qué líneas valen (con un filtro de «Contiene»). Cada resultado lleva sus líneas en el orden de la nota. */
function sqNotes(ns, K, only) {
  const full = [], part = [], now = Date.now();
  for (const n of ns) {
    const C = ntext(n), fo = nrm(n.folder || ''), T = K.map(k => sqLvl(C.t, k)), O = K.map(k => sqLvl(fo, k)), B = K.map(k => (sqLvl(C.all, k) ? 1 : 0));
    const has = K.map((_, j) => T[j] || O[j] || B[j]), got = has.filter(Boolean).length;
    if (!got) continue;
    const H = [], best = K.map(() => 0);
    for (let i = 1; i < n.blocks.length; i++) {
      if (only && !only(n, n.blocks[i], i)) continue;
      const v = K.map((k, j) => (B[j] ? sqLvl(C.nb[i], k) : 0)), c = v.filter(Boolean).length;
      v.forEach((x, j) => { if (x > best[j]) best[j] = x; });
      if (c) H.push({ b: n.blocks[i], i, c, s: v.reduce((a, b) => a + b, 0), v });
    }
    if (only && !H.length && !n.blocks.some((b, i) => i && only(n, b, i))) continue;
    const top = H.reduce((a, h) => Math.max(a, h.c), 0);
    // si la palabra sale suelta, las líneas donde solo está dentro de otra no cuentan
    let L = H.filter(h => h.c === top && h.v.some((x, j) => x && (x > 1 || best[j] <= 1)));
    if (top < K.length && K.length > 1) { // repartidas: una línea por cada palabra que falta en el título
      const need = new Set(K.map((_, j) => j).filter(j => !T[j] && best[j])), P = [];
      for (const h of H.slice().sort((a, b) => b.c - a.c || b.s - a.s)) if (h.v.some((x, j) => x && need.has(j))) { P.push(h); h.v.forEach((x, j) => { if (x) need.delete(j); }); }
      if (P.length) L = P;
    }
    L.sort((a, b) => a.i - b.i);
    const days = Math.max(0, now - edOf(n)) / DAY, tt = K.map(k => k.alts[0]).join(' ');
    let s = 14 / (1 + days / 6) + (n.pinned ? 5 : 0) - (n.arch ? 16 : 0) + Math.min(6, H.length);
    K.forEach((_, j) => { s += T[j] * 14 + O[j] * 2 + best[j] * 6; });
    if (C.t === tt) s += 70; else if (T.every(Boolean)) s += 26 + (C.t.startsWith(tt) ? 16 : 0);
    if (top === K.length) s += 20;
    if (L.some(h => /^#{1,3}\s/.test(h.b.text))) s += 6;
    const sure = K.every((_, j) => T[j] > 1 || O[j] > 1 || best[j] > 1);
    (got === K.length ? full : part).push({ n, s: s - (sure ? 0 : 60), got, L });
  }
  const by = (a, b) => b.got - a.got || b.s - a.s;
  if (full.length || K.length < 2) return { L: full.sort(by), part: false };
  const m = part.reduce((a, x) => Math.max(a, x.got), 0);
  return { L: part.filter(x => x.got === m).sort(by), part: part.length > 0 };
}
/* un trozo de la línea donde se ve lo encontrado: que no quede fuera por la derecha */
function sqCut(text, K, room) {
  text = text.replace(/\s+/g, ' ').trim();
  const R = sqRanges(text, K);
  let s = 0;
  if (R.length && R[0][1] > room) { s = Math.max(0, R[0][0] - Math.round(room * .34)); const sp = text.indexOf(' ', s); if (s && sp > 0 && sp < R[0][0]) s = sp + 1; }
  return (s ? '…' : '') + text.slice(s, s + room * 3 + 60);
}
const sqMark = (text, K) => { let out = '', p = 0; for (const [a, b] of sqRanges(text, K)) { out += esc(text.slice(p, a)) + '<mark>' + esc(text.slice(a, b)) + '</mark>'; p = b; } return (out + esc(text.slice(p))).replace(/\u0001([\s\S]*?)\u0002/g, '<span class="cz">$1</span>').replace(/[\u0001\u0002]/g, ''); };
