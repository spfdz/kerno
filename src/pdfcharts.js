/* ---------- gráficos y tablas en el PDF ---------- */
/* Se dibujan con trazos, no con una imagen: se ven nítidos al ampliar o imprimir y el texto se puede seleccionar.
   P = { ops, txt, rule, fit, need, get y, set y } es la hoja que prepara makePdf. */
const PDFC = new Map();
// un color de la app (variables, mezclas…) en los tres números que usa un PDF, siempre con el tema claro
function pdfColor(css) {
  if (PDFC.has(css)) return PDFC.get(css);
  const e = document.createElement('i');
  e.style.cssText = `position:fixed;left:-99px;color-scheme:light;color:${css}`;
  document.body.append(e);
  const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 1, 1);
  g.fillStyle = getComputedStyle(e).color;
  g.fillRect(0, 0, 1, 1);
  e.remove();
  const s = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => (v / 255).toFixed(3)).join(' ');
  PDFC.set(css, s);
  return s;
}
const N2 = v => (+v).toFixed(2);
const pdfBox = (P, c, x, y, w, h) => w > 0 && h > 0 && P.ops.push(`${c} rg ${N2(x)} ${N2(y)} ${N2(w)} ${N2(h)} re f`);
function pdfRound(P, c, x, y, w, h, r) {
  if (w <= 0 || h <= 0) return;
  r = Math.min(r, w / 2, h / 2);
  const k = r * 0.4477, X = x + w, Y = y + h;
  P.ops.push(`${c} rg ${N2(x + r)} ${N2(y)} m ${N2(X - r)} ${N2(y)} l ${N2(X - k)} ${N2(y)} ${N2(X)} ${N2(y + k)} ${N2(X)} ${N2(y + r)} c ${N2(X)} ${N2(Y - r)} l ${N2(X)} ${N2(Y - k)} ${N2(X - k)} ${N2(Y)} ${N2(X - r)} ${N2(Y)} c ${N2(x + r)} ${N2(Y)} l ${N2(x + k)} ${N2(Y)} ${N2(x)} ${N2(Y - k)} ${N2(x)} ${N2(Y - r)} c ${N2(x)} ${N2(y + r)} l ${N2(x)} ${N2(y + k)} ${N2(x + k)} ${N2(y)} ${N2(x + r)} ${N2(y)} c f`);
}
// trozo de anillo entre dos ángulos (0 arriba, en el sentido del reloj)
function pdfRing(P, c, cx, cy, r1, r0, a, b) {
  const pt = (r, t) => `${N2(cx + r * Math.sin(t))} ${N2(cy + r * Math.cos(t))}`, n = Math.max(1, Math.ceil((b - a) / (Math.PI / 3))), s = [];
  const arc = (r, f, t) => {
    const d = (t - f) / n, k = (4 / 3) * Math.tan(d / 4);
    for (let i = 0; i < n; i++) {
      const u = f + d * i, v = u + d;
      s.push(`${N2(cx + r * (Math.sin(u) + k * Math.cos(u)))} ${N2(cy + r * (Math.cos(u) - k * Math.sin(u)))} ${N2(cx + r * (Math.sin(v) - k * Math.cos(v)))} ${N2(cy + r * (Math.cos(v) + k * Math.sin(v)))} ${pt(r, v)} c`);
    }
  };
  s.push(`${c} rg ${pt(r1, a)} m`);
  arc(r1, a, b);
  s.push(`${pt(r0, b)} l`);
  arc(r0, b, a);
  P.ops.push(s.join(' ') + ' f');
}
function pdfTick(P, x, y) { P.ops.push(`.15 G 1.2 w 1 J 1 j ${N2(x)} ${N2(y + 3)} m ${N2(x + 2.3)} ${N2(y + 0.6)} l ${N2(x + 6.4)} ${N2(y + 6)} l S 0 J 0 j`); }

// la misma curva suave que en pantalla
function pdfCurve(P, pts, close) {
  const s = chCurve(pts).replace(/M([^C]+)/, '$1 m ').replace(/C([^C]+)/g, '$1 c ').replace(/,/g, ' ');
  P.ops.push(close ? `${close.c} rg ${s} ${N2(pts.at(-1)[0])} ${N2(close.y)} l ${N2(pts[0][0])} ${N2(close.y)} l f` : s + 'S');
}

/* Un gráfico en el PDF se lee igual que en pantalla: título, la cifra que resume y el dibujo sin adornos. */
function pdfChart(n, i, x, w, P) {
  const spec = chartSpec(parseCode(n.blocks[i].text).body), right = (s, f, sz, X, y, g) => P.txt(s, f, sz, X - twid(s, f, sz), y, g), mid = (s, f, sz, X, y, g) => P.txt(s, f, sz, X - twid(s, f, sz) / 2, y, g);
  const plain = t => { const e = document.createElement('i'); e.innerHTML = t || ''; return e.textContent.replace(/[▲▼]\s*/g, m => (m[0] === '▲' ? '+' : '-')); };
  const tint = (c, k = 14) => pdfColor(`color-mix(in srgb,${c} ${k}%,#fff)`), pick = k => (k ? chCol(spec.pal, k - 1, 8) : null), C0 = pick(spec.cols['*']) || chCol(spec.pal, 0, 1);
  const head = (t, sum, h) => {
    const big = spec.sum !== false && sum?.n ? sum.n : '', say = spec.sum !== false ? plain(sum?.s) : '';
    P.need(h + (big ? 62 : 40));
    P.y -= 20;
    if (t) P.txt(P.fit(t, 'B', 11, w), 'B', 11, x, P.y, 0.1);
    if (big) { P.y -= 24; P.txt(big, 'B', 21, x, P.y, 0.08); if (say) P.txt(P.fit(say, 'R', 10, w - twid(big, 'B', 21) - 10), 'R', 10, x + twid(big, 'B', 21) + 8, P.y, 0.4); } else if (say) { P.y -= 14; P.txt(P.fit(say, 'R', 10, w), 'R', 10, x, P.y, 0.4); }
    P.y -= 12;
  };
  const cards = (t, L) => {
    const per = L.length % 3 === 1 && L.length > 3 ? 2 : Math.min(3, L.length), cw = w / per, ch = L.some(c => c.of || c.pc != null) ? 52 : 34, rows = Math.ceil(L.length / per);
    head(t, null, rows * (ch + 12));
    L.forEach((c, k) => {
      const col = k % per, X = x + col * cw + (col ? 14 : 0), W = cw - (col ? 28 : 14), Y = P.y - Math.floor(k / per) * (ch + 12);
      if (col) P.rule(X - 14, Y + 2, X - 14, Y - ch + 4, 0.86, 0.6);
      P.txt(P.fit(c.l, 'R', 9.5, W), 'R', 9.5, X, Y - 7, 0.4);
      P.txt(P.fit(c.v, 'B', 17, W), 'B', 17, X, Y - 25, 0.08);
      if (c.of) P.txt(P.fit(c.of, 'R', 8.5, W - 34), 'R', 8.5, X, Y - 37, 0.45);
      if (c.pc != null) {
        if (c.of) right(chPc(c.pc), 'B', 8.5, X + W, Y - 37, 0.3);
        pdfRound(P, tint(C0), X, Y - 46, W, 3.4, 1.7);
        pdfRound(P, pdfColor(C0), X, Y - 46, (W * Math.min(100, c.pc)) / 100, 3.4, 1.7);
      }
    });
    P.y -= rows * (ch + 12) + 4;
    return true;
  };
  const pc = (v, g) => Math.max(0, Math.round((v / g) * 100));

  if (spec.type === 'progress') {
    const L = progTasks(n, spec).filter(t => t.t.trim()), done = L.filter(t => t.done).length, p = L.length ? pc(done, L.length) : 0;
    head(spec.title || (spec.src === 'sec' ? spec.sec : tr('Progreso')), L.length ? { n: chPc(p), s: LX(`${done} de ${L.length}`, `${done} of ${L.length}`) } : null, 24);
    P.y -= 4;
    const N = L.length && L.length <= 24 ? L.length : 1, sw = (w - 3 * (N - 1)) / N;
    for (let k = 0; k < N; k++) pdfRound(P, N === 1 || k >= done ? tint(C0) : pdfColor(C0), x + k * (sw + 3), P.y, sw, 6, 2);
    if (N === 1 && p) pdfRound(P, pdfColor(C0), x, P.y, (w * p) / 100, 6, 2);
    P.y -= 8;
    if (spec.src === 'own') L.forEach(t => {
      P.need(17);
      P.y -= 16;
      pdfRound(P, t.done ? pdfColor(C0) : '.62 .62 .65', x, P.y - 1.5, 10, 10, 2.4);
      if (!t.done) pdfRound(P, '1 1 1', x + 1, P.y - 0.5, 8, 8, 1.6); else P.ops.push(`1 G 1.3 w 1 J 1 j ${N2(x + 2.4)} ${N2(P.y + 3.4)} m ${N2(x + 4.3)} ${N2(P.y + 1.4)} l ${N2(x + 7.7)} ${N2(P.y + 5.6)} l S 0 J 0 j`);
      P.txt(P.fit(stripMd(t.t), 'R', 11, w - 18), 'R', 11, x + 17, P.y, t.done ? 0.5 : 0.1);
    });
    P.y -= 10;
    return true;
  }
  if (spec.type === 'kpi' && spec.figs?.length) {
    return cards(spec.title || tr('Cifras clave'), figList(n, spec).map(f => {
      const ok = f.v != null && isFinite(f.v), g = f.g && f.g.v ? f.g : null;
      return { l: f.l, v: figFmt(f), of: g ? `${tr('de')} ${figFmt(g)}` : '', pc: g && ok ? pc(f.v, g.v) : !g && ok && f.u === '%' ? pc(f.v, 100) : null };
    }));
  }
  const R = chartTable(n, i);
  if (!R || R.length < 2) return true; // un gráfico sin datos no deja un hueco en la hoja
  const get = o => chartData(n, i, { ...spec, ...o });
  if (spec.type === 'kpi') {
    const D = chRows(n, i, spec), li = D?.li, C = D ? chSeries({ ...spec, more: [] }, D.head, D.nums, 1) : [], a = C[0], q = /^(ninguno|none|-)$/i.test(spec.col2) ? -1 : C[1] ?? (spec.col2 ? -1 : D?.nums.find(c => c !== a) ?? -1);
    return !D || cards(spec.title || tr('Cifras clave'), D.body.slice(0, 8).map(({ r }) => { const v = chNum(r[a]), g = q >= 0 ? chNum(r[q]) : null, u = chUnit([r[a] || '']), w = q >= 0 ? chUnit([r[q] || '']) : {}, U = u.s || u.p ? u : w; return { l: stripMd(r[li]), v: v == null ? (r[a] || '—') : chFmt(v, U), of: g ? `${tr('de')} ${chFmt(g, w.s || w.p ? w : u)}` : '', pc: g && v != null ? pc(v, g) : !g && u.s === ' %' ? pc(v, 100) : null }; }));
  }
  if (spec.type === 'compare' || (spec.type === 'line' && spec.col2)) {
    const D = chCmp(n, i, spec);
    if (D) return plot(spec.title || D.auto, D.sum, D.I.map(x => ({ label: x.label, vs: x.vs, ns: x.ns })), D.u, D.S.map(s => s.col), D.S.map(s => s.name), D.lines);
    if (spec.type === 'compare') return true;
  }
  const d = get({});
  if (!d?.items.length || !d.items.some(t => t.v)) return true;
  let I = d.items;
  const F = v => chFmt(v, d.unit), paint = chPaint(spec, d), title = spec.title || (d.kind === 'num' ? chAuto(d.col) : d.col), sum = chSum(d, F, /^(col|line)$/.test(spec.type) ? spec.ref : '');
  if (spec.type === 'donut') {
    const cs = new Map(I.map((t, k) => [t, pdfColor(paint.each(k))]));
    I = I.filter(t => t.v > 0);
    const tot = I.reduce((s, t) => s + t.v, 0), row = 17, H = Math.max(112, I.length * row + 4), r1 = 52, cx = x + 56, lx = x + 134, rw = x + Math.min(w, 420), top = I.filter(t => !t.oth).reduce((m, t) => (t.v > m.v ? t : m), I[0]), pcs = chShares(I.map(t => t.v));
    head(title, d.kind === 'count' ? sum : { n: F(tot), s: LX('en total', 'in total') }, H);
    const cy = P.y - H / 2;
    let a = 0;
    I.forEach(t => { const s = (t.v / tot) * 2 * Math.PI, g = I.length > 1 ? 0.016 : 0; pdfRing(P, cs.get(t), cx, cy, r1, 38, a + g, Math.max(a + s - g, a + g + 0.002)); a += s; });
    mid(pcs[I.indexOf(top)], 'B', 15, cx, cy - 1, 0.08);
    mid(P.fit(top.label, 'R', 8.5, 62), 'R', 8.5, cx, cy - 12, 0.42);
    let y = cy + (I.length * row) / 2 - 12;
    I.forEach((t, k) => {
      if (k) P.rule(lx, y + 12, rw, y + 12, 0.9, 0.5);
      pdfRound(P, cs.get(t), lx, y, 7, 7, 2);
      P.txt(P.fit(t.label, 'R', 10, rw - lx - 120), 'R', 10, lx + 14, y, 0.12);
      right(d.kind === 'count' ? `${t.v}/${d.max}` : F(t.v), 'B', 10, rw - 38, y, 0.12);
      right(pcs[k], 'R', 9, rw, y, 0.45);
      y -= row;
    });
    P.y -= H + 10;
    return true;
  }
  if (spec.type === 'bar') {
    const T = t => (d.kind === 'count' ? `${t.v}/${d.max}` : F(t.v)), trk = d.kind === 'count' || (d.unit.s === ' %' && I.every(t => t.v >= 0 && t.v <= 100)), mx = d.kind === 'count' ? Math.max(1, d.max) : trk ? 100 : Math.max(1e-9, ...I.map(t => t.v)), mn = Math.min(0, ...I.map(t => t.v));
    const lw = Math.min(w * 0.36, Math.max(...I.map(t => twid(t.label, 'R', 10))) + 12), vw = Math.max(...I.map(t => twid(T(t), 'B', 9.5))) + 8, x0 = x + lw + (mn < 0 ? vw : 0), bw = x + w - vw - x0, sc = bw / (mx - mn), z = x0 - mn * sc;
    head(title, sum, I.length * 18);
    I.forEach((t, k) => {
      P.y -= 18;
      const L = Math.abs(t.v) * sc, c = pdfColor(paint.one(k)), h = trk ? 6 : 12, y = P.y + (trk ? 3 : 0);
      P.txt(P.fit(t.label, 'R', 10, lw - 10), 'R', 10, x, P.y + 3, 0.12);
      if (trk) pdfRound(P, tint(paint.one(k)), x0, y, bw, h, 3);
      if (t.v) pdfRound(P, c, t.v < 0 ? z - L : z, y, Math.max(1.5, L), h, Math.min(3, L / 2));
      if (t.v && !trk) pdfBox(P, c, t.v < 0 ? z - Math.min(4, L / 2) : z, y, Math.min(4, L / 2), h); // la base, recta
      if (trk) right(T(t), 'B', 9.5, x + w, P.y + 3, 0.12); else if (t.v < 0) right(T(t), 'B', 9.5, z - L - 5, P.y + 3, 0.12); else P.txt(T(t), 'B', 9.5, z + L + 5, P.y + 3, 0.12);
    });
    P.y -= 14;
    return true;
  }
  const full = I.filter(t => !t.no), rf = !spec.ref ? null : spec.ref === 'avg' ? full.reduce((s, t) => s + t.v, 0) / (full.length || 1) : chNum(spec.ref);
  return plot(title, sum, I.map((t, k) => ({ label: t.label, vs: [t.v], ns: [!!t.no && d.kind === 'num'], c: paint.one(k) })), d.unit, [spec.type === 'line' ? paint.base : null], null, spec.type === 'line', d.kind !== 'num', rf, d.stars);

  // columnas y líneas, de una serie o de varias; «rf» es la línea de objetivo o de la media
  function plot(t, sum, L, u, cs, names, line, int, rf, stars) {
    const M = cs.length, has = L.flatMap(q => q.vs.filter((v, j) => !q.ns?.[j])), all = [...has, ...(rf == null ? [] : [rf])], N = L.length, FC = chShort(has, u), mn = Math.min(...all), mx = Math.max(...all), up = mn >= 0 && mn > (mx - mn) * 1.5 && N > 1 && u.s !== ' %', top = Math.max(...has);
    if (!has.length) return true;
    const rt = rf == null ? '' : chFmt(spec.ref === 'avg' ? +rf.toFixed(rf < 10 ? 1 : 0) : rf, u), rn = spec.ref === 'avg' ? LX('media', 'average') : LX('objetivo', 'target'), last = cs.map((c, j) => L.reduce((a, q, k) => (q.ns?.[j] ? a : k), -1));
    const rw = rf != null ? Math.max(twid(rt, 'B', 9), twid(rn, 'R', 8.5)) + 8 : line && M > 1 ? Math.max(...cs.map((c, j) => (last[j] < 0 ? 0 : twid(FC(L[last[j]].vs[j]), 'B', 8.5)))) + 8 : 0;
    const fits = !names && Math.max(...has.map(v => twid(FC(v), 'B', 8.5))) < (w - rw) / N - 4, axis = line || (!names && !fits), H = line ? 118 : 124;
    const ticks = stars && line ? [1, 2, 3, 4, 5] : niceTicks(line && up ? mn - (mx - mn) * 0.15 : Math.min(0, mn), u.s === ' %' && mx <= 100 && !line ? 100 : mx || 1, line ? 3 : 4, int), lo = axis ? ticks[0] : Math.min(0, mn), hi = axis ? ticks.at(-1) : Math.max(mx, lo ? 0 : 1e-9), FT = chShort(ticks, u);
    head(t, sum, H + 40);
    if (names) { let X = x; P.y -= 4; names.forEach((nm, j) => { pdfRound(P, pdfColor(cs[j]), X, P.y, 7, 7, 2); P.txt(nm, 'R', 9.5, X + 11, P.y, 0.35); X += twid(nm, 'R', 9.5) + 28; }); P.y -= 6; }
    if (!axis || line) P.y -= 12;
    const ax = axis ? Math.max(...ticks.map(v => twid(FT(v), 'R', 8.5))) + 10 : 0, x0 = x + ax, pw = w - ax - rw, y0 = P.y - H, Y = v => y0 + ((v - lo) / (hi - lo || 1)) * H, st = pw / N;
    const pts = j => L.map((q, k) => [x0 + st * (k + 0.5), Y(q.vs[j])]).filter((p, k) => !L[k].ns?.[j]);
    if (line && M === 1 && has.length > 1) pdfCurve(P, pts(0), { c: tint(cs[0] || C0, 10), y: y0 });
    if (axis) ticks.forEach(v => { right(FT(v), 'R', 8.5, x0 - 8, Y(v) - 3, 0.5); P.rule(x0, Y(v), x0 + pw, Y(v), Math.abs(v) < 1e-9 ? 0.75 : 0.9, 0.5); });
    if (line) {
      const at = cs.map((c, j) => (last[j] < 0 ? 0 : Y(L[last[j]].vs[j]))), ord = cs.map((c, j) => j).sort((a, b) => at[b] - at[a]);
      ord.forEach((j, q) => { if (q) at[j] = Math.min(at[j], at[ord[q - 1]] - 10); });
      cs.forEach((c, j) => {
        const p = pts(j), col = pdfColor(c || C0);
        if (!p.length) return;
        P.ops.push(`${col} RG 1.8 w 1 J 1 j`);
        if (p.length > 1) pdfCurve(P, p);
        P.ops.push('0 J 0 j');
        const [ex, ey] = p.at(-1);
        pdfRing(P, '1 1 1', ex, ey, 4.4, 0.01, 0, 2 * Math.PI);
        pdfRing(P, col, ex, ey, 3, 0.01, 0, 2 * Math.PI);
        if (M > 1) return P.txt(FC(L[last[j]].vs[j]), 'B', 8.5, ex + 8, at[j] - 3, 0.12);
        const v = k => L[k].vs[0], near = (k, d) => { for (k += d; k >= 0 && k < N; k += d) if (!L[k].ns?.[0]) return v(k); return null; };
        L.forEach((q, k) => { if (q.ns?.[0] || !(N <= 8 || k === last[0] || v(k) === top)) return; const s = FC(v(k)), W2 = twid(s, 'B', 8.5) / 2, a = near(k, -1), b = near(k, 1), y = Y(v(k)), dn = a != null && v(k) < a && (b == null || v(k) < b) && y > y0 + 18; mid(s, 'B', 8.5, Math.min(x0 + st * (k + 0.5), x + w - W2), dn ? y - 13 : y + 7, 0.12); });
      });
    } else {
      L.forEach((q, k) => {
        const bw = Math.min(M > 1 ? 18 : 27, (st * (M > 1 ? 0.78 : 0.62)) / M), xx = x0 + st * (k + 0.5) - (bw * M + (M - 1) * 1.5) / 2;
        q.vs.forEach((v, j) => {
          const b = Y(Math.min(0, v)), h = Y(Math.max(v, 0)) - b, c = pdfColor(cs[j] || q.c);
          if (h > 4) { pdfRound(P, c, xx + j * (bw + 1.5), b, bw, h, 3); pdfBox(P, c, xx + j * (bw + 1.5), v < 0 ? b + h - 4 : b, bw, 4); } else pdfBox(P, c, xx + j * (bw + 1.5), b, bw, h);
          if (!q.ns?.[j] && (fits || (axis && (v === top || k === N - 1)))) mid(FC(v), 'B', 8.5, Math.min(xx + bw / 2, x + w - twid(FC(v), 'B', 8.5) / 2), v < 0 ? b - 10 : b + h + 4, 0.12);
        });
      });
      if (!axis) P.rule(x0, Y(0), x0 + pw, Y(0), 0.75, 0.6);
    }
    if (rf != null) { P.ops.push(`.5 .5 .53 RG .9 w [3 2.5] 0 d ${N2(x0)} ${N2(Y(rf))} m ${N2(x0 + pw)} ${N2(Y(rf))} l S [] 0 d`); P.txt(rt, 'B', 9, x0 + pw + 8, Y(rf) + 1, 0.12); P.txt(rn, 'R', 8.5, x0 + pw + 8, Y(rf) - 9, 0.45); }
    const yl = y0 - (mn < 0 && !axis ? 22 : 12), need = Math.max(...L.map(q => twid(q.label, 'R', 8.5))) + 8, skip = need > st && N > 8 ? Math.ceil(need / st) : 1;
    L.forEach((q, k) => { if ((N - 1 - k) % skip) return; const s = P.fit(q.label, 'R', 8.5, Math.max(st * skip, need) - 4), W2 = twid(s, 'R', 8.5) / 2; mid(s, 'R', 8.5, Math.min(x0 + st * (k + 0.5), x + w - W2), yl, 0.4); });
    P.y = yl - 4;
    if (names && M === 2 && !line && spec.vals) { const D = L.map(q => q.vs[1] - q.vs[0]), S = D.map(v => (v ? (v > 0 ? '+' : '') + chFmt(v, u) : '=')); if (Math.max(...S.map(s => twid(s, 'B', 8.5))) < st - 3) { P.y -= 11; S.forEach((s, k) => mid(s, 'B', 8.5, x0 + st * (k + 0.5), P.y + 4, 0.35)); } }
    P.y -= 12;
    return true;
  }
}

/* columnas al ancho de su contenido, números a la derecha y el texto largo en varias líneas */
function pdfTable(b, x, w, P, wrap) {
  const rows = parseTable(b.text), ct = colTypes(b, rows), nc = rows[0]?.length || 1, sz = nc > 7 ? 9 : 10, pad = 5;
  const cell = (v, c, r) => (r && ct[c] === 'check' ? '' : r && ct[c] === 'stars' ? (chNum(v) ? chNum(v) + '/5' : '') : String(v || '').split(/<br\s*\/?>/i).map(t => stripMd(t).replace(/[\u0001\u0002]/g, '').trim()).join('\n'));
  const T = rows.map((r, ri) => rows[0].map((h, c) => cell(r[c], c, ri)));
  const isN = ct.map((t, c) => /^(number|money|calc|progress)$/.test(t) && T.slice(1).every(q => !q[c] || chNum(q[c]) != null));
  const lead = c => (c && isN[c - 1] && !isN[c] ? 8 : 0); // aire entre un número y el texto que le sigue
  const W = T[0].map((h, c) => Math.max(ct[c] === 'check' ? 16 : 26, ...T.flatMap((r, ri) => r[c].split('\n').map(t => twid(t, ri ? 'R' : 'B', sz)))) + pad * 2 + 1 + lead(c));
  const sum = W.reduce((s, v) => s + v, 0);
  if (sum <= w) W.forEach((v, c) => (W[c] += ((w - sum) * v) / sum));
  else {
    // solo ceden las anchas: las columnas cortas se quedan enteras
    let left = w, wide = W.map((v, c) => c);
    for (;;) { const m = left / wide.length, small = wide.filter(c => W[c] <= m); if (!small.length || small.length === wide.length) { wide.forEach(c => (W[c] = m)); break; } small.forEach(c => (left -= W[c])); wide = wide.filter(c => !small.includes(c)); }
  }
  P.y -= 4;
  T.forEach((r, ri) => {
    const f = ri ? 'R' : 'B', L = r.map((v, c) => v.split('\n').flatMap(t => wrap([{ t, f }], W[c] - pad * 2 - lead(c), sz))), h = Math.max(1, ...L.map(l => l.length)) * 12.5 + 5;
    P.need(h + (ri ? 0 : 20));
    let X = x;
    r.forEach((v, c) => {
      const num = isN[c], chk = ct[c] === 'check';
      if (ri && chk) { if (CT_CHECK.test((rows[ri][c] || '').trim())) pdfTick(P, X + W[c] / 2 - 3.2, P.y - 12.5); }
      else L[c].forEach((ln, k) => {
        const s = P.fit(ln.map(t => t.t).join('').trimEnd(), f, sz, W[c] - pad * 2 - lead(c) + 1), tw = twid(s, f, sz);
        P.txt(s, f, sz, chk ? X + (W[c] - tw) / 2 : num ? X + W[c] - pad - tw : X + pad + lead(c), P.y - 12.5 * (k + 1), 0.12);
      });
      X += W[c];
    });
    P.y -= h;
    P.rule(x, P.y, x + w, P.y, ri ? 0.86 : 0.55, ri ? 0.5 : 0.8);
  });
  P.y -= 12;
}
