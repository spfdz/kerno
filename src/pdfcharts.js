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
const TRK = '.92 .92 .93';
function pdfTick(P, x, y) { P.ops.push(`.15 G 1.2 w 1 J 1 j ${N2(x)} ${N2(y + 3)} m ${N2(x + 2.3)} ${N2(y + 0.6)} l ${N2(x + 6.4)} ${N2(y + 6)} l S 0 J 0 j`); }

function pdfChart(n, i, x, w, P) {
  const spec = chartSpec(parseCode(n.blocks[i].text).body), right = (s, f, sz, X, y, g) => P.txt(s, f, sz, X - twid(s, f, sz), y, g), mid = (s, f, sz, X, y, g) => P.txt(s, f, sz, X - twid(s, f, sz) / 2, y, g);
  const head = (t, sub, h) => {
    P.need(h + 40);
    P.y -= 20;
    P.txt(P.fit(t, 'B', 12, w), 'B', 12, x, P.y, 0.1);
    if (sub) { P.y -= 13; P.txt(P.fit(sub, 'I', 9.5, w), 'I', 9.5, x, P.y, 0.45); }
    P.y -= 10;
  };
  const cards = (t, L) => {
    const per = L.length % 3 === 1 && L.length > 3 ? 2 : Math.min(3, L.length), gp = 8, cw = (w - gp * (per - 1)) / per, ch = L.some(c => c.of || c.pc != null) ? 60 : 44, rows = Math.ceil(L.length / per);
    head(t, '', rows * (ch + gp));
    L.forEach((c, k) => {
      const X = x + (k % per) * (cw + gp), Y = P.y - (Math.floor(k / per) + 1) * (ch + gp) + gp;
      pdfRound(P, '.965 .965 .97', X, Y, cw, ch, 6);
      P.txt(P.fit(c.l, 'R', 9.5, cw - 20), 'R', 9.5, X + 10, Y + ch - 15, 0.4);
      P.txt(P.fit(c.v, 'B', 16, cw - 20), 'B', 16, X + 10, Y + ch - 33, 0.08);
      if (c.of) P.txt(P.fit(c.of, 'R', 8.5, cw - 50), 'R', 8.5, X + 10, Y + 14, 0.45);
      if (c.pc != null) {
        if (c.of) right(c.pc + '%', 'B', 8.5, X + cw - 10, Y + 14, 0.25);
        pdfRound(P, TRK, X + 10, Y + 7, cw - 20, 3, 1.5);
        pdfRound(P, c.c, X + 10, Y + 7, ((cw - 20) * c.pc) / 100, 3, 1.5);
      }
    });
    P.y -= rows * (ch + gp) + 8;
    return true;
  };
  const pc = (v, g) => Math.max(0, Math.min(100, Math.round((v / g) * 100)));

  if (spec.type === 'progress') {
    const L = progTasks(n, spec), done = L.filter(t => t.done).length, p = L.length ? pc(done, L.length) : 0;
    head(spec.title || tr('Progreso'), `${done} ${tr('de')} ${L.length} ${tr(L.length === 1 ? 'tarea' : 'tareas')}`, 24);
    P.y -= 12;
    P.txt(p + '%', 'B', 15, x, P.y, 0.08);
    pdfRound(P, TRK, x + 48, P.y + 2, w - 48, 6, 3);
    pdfRound(P, pdfColor(chCol(spec.pal, 0, 1)), x + 48, P.y + 2, ((w - 48) * p) / 100, 6, 3);
    P.y -= 16;
    return true;
  }
  if (spec.type === 'kpi' && spec.figs?.length) {
    const F = figList(n, spec);
    return cards(spec.title || tr('Cifras clave'), F.map((f, k) => {
      const ok = f.v != null && isFinite(f.v), g = f.g && f.g.v != null ? f.g : null;
      return { l: f.l, v: figFmt(f), of: g ? `${tr('de')} ${figFmt(g)}` : '', pc: g && g.v && ok ? pc(f.v, g.v) : !g && ok && f.u === '%' ? pc(f.v, 100) : null, c: pdfColor(chCol(spec.pal, /^(mono|kerno)$/.test(spec.pal) ? 0 : k, F.length)) };
    }));
  }
  const R = chartTable(n, i);
  if (!R || R.length < 2) return true; // un gráfico sin datos no deja un hueco en la hoja
  const get = o => chartData(n, i, { ...spec, ...o });
  if (spec.type === 'compare' || spec.type === 'kpi') {
    const nums = chartCols(R).map(c => c.h), A = spec.col || nums[0], none = /^(ninguno|none|-)$/i.test(spec.col2), B = none ? '' : spec.col2 || nums.find(h => h !== A), type = 'col';
    const a = A && get({ col: A, sort: '', type }), b = B && get({ col: B, sort: '', type });
    if (!a?.items.length || a.kind !== 'num') return true;
    const u = a.unit.s || a.unit.p ? a.unit : b?.unit || {}, F = v => chFmt(v, u);
    if (spec.type === 'kpi') return cards(spec.title || tr('Cifras clave'), a.items.slice(0, 8).map((t, k) => ({ l: t.label, v: F(t.v), of: b ? `${tr('de')} ${F(b.items[k]?.v || 0)}` : '', pc: b?.items[k]?.v ? pc(t.v, b.items[k].v) : null, c: pdfColor(chCol(spec.pal, /^(mono|kerno)$/.test(spec.pal) ? 0 : k, 8)) })));
    if (!b?.items.length) return true;
    const sum = d => F(d.items.reduce((s, t) => s + t.v, 0));
    return plot(spec.title || `${B} ${tr('frente a')} ${A.toLowerCase()}`, `${A} ${sum(a)}  ·  ${B} ${sum(b)}`, a.items.slice(0, 12).map((t, k) => ({ label: t.label, vs: [t.v, b.items[k]?.v || 0] })), u, [spec.pal === 'kerno' ? '.72 .72 .74' : pdfColor(chCol(spec.pal, 2, 4)), pdfColor(chCol(spec.pal, 0, 4))], [A, B]);
  }
  const d = get({});
  if (!d?.items.length || !d.items.some(t => t.v)) return true;
  if (d.kind === 'group') d.unit = {};
  let I = d.items;
  const F = v => chFmt(v, d.unit), sem = d.kind === 'group' && spec.pal === 'kerno' && I.every(t => chSem(t.label)), title = spec.title || d.col;
  const colr = (k, one) => pdfColor(sem ? chSem(I[k].label) : one && /^(mono|kerno)$/.test(spec.pal) ? chCol(spec.pal, 0, 1) : chCol(spec.pal, k, I.length));
  if (spec.type === 'donut') {
    I = I.filter(t => t.v > 0);
    const tot = I.reduce((s, t) => s + t.v, 0), H = Math.max(116, I.length * 15 + 8), r1 = 52, cx = x + 60, lx = x + 144, rw = x + w - 6;
    head(title, '', H);
    const cy = P.y - H / 2;
    let a = 0;
    I.forEach((t, k) => { const s = (t.v / tot) * 2 * Math.PI, g = I.length > 1 ? 0.012 : 0; pdfRing(P, colr(k), cx, cy, r1, 34, a + g, Math.max(a + s - g, a + g + 0.002)); a += s; });
    mid(chFmt(tot, d.unit, 1), 'B', 13, cx, cy - 1, 0.08);
    mid(tr('Total'), 'R', 8.5, cx, cy - 12, 0.45);
    let y = cy + (I.length * 15) / 2 - 11;
    I.forEach((t, k) => {
      pdfRound(P, colr(k), lx, y, 7, 7, 2);
      P.txt(P.fit(t.label, 'R', 10, rw - lx - 120), 'R', 10, lx + 14, y, 0.12);
      right(F(t.v), 'B', 10, rw - 38, y, 0.12);
      right(Math.round((t.v / tot) * 100) + '%', 'R', 9, rw, y, 0.45);
      y -= 15;
    });
    P.y -= H + 8;
    return true;
  }
  if (spec.type === 'bar') {
    const mx = d.kind === 'count' ? Math.max(1, d.max) : d.unit.s === ' %' ? Math.max(100, ...I.map(t => t.v)) : Math.max(1e-9, ...I.map(t => t.v)), lw = Math.min(w * 0.34, Math.max(...I.map(t => twid(t.label, 'R', 10))) + 12), bw = w - lw - 66;
    head(title, '', I.length * 17);
    I.forEach((t, k) => {
      P.y -= 17;
      P.txt(P.fit(t.label, 'R', 10, lw - 8), 'R', 10, x, P.y + 3, 0.12);
      pdfRound(P, TRK, x + lw, P.y + 2, bw, 8, 3);
      pdfRound(P, colr(k, 1), x + lw, P.y + 2, (Math.max(0, t.v) / mx) * bw, 8, 3);
      right(d.kind === 'count' ? `${t.v}/${d.max}` : F(t.v), 'B', 10, x + w, P.y + 3, 0.12);
    });
    P.y -= 14;
    return true;
  }
  return plot(title, '', I.map(t => ({ label: t.label, vs: [t.v] })), d.unit, [null], null, spec.type === 'line', d.kind !== 'num');

  // columnas, columnas comparadas y línea comparten ejes
  function plot(t, sub, L, u, cs, names, line, int) {
    const H = 132, FC = v => chFmt(v, u, 1), all = L.flatMap(q => q.vs), ticks = niceTicks(Math.min(0, ...all), u.s === ' %' ? Math.max(100, ...all) : Math.max(...all), 4, int), lo = ticks[0], hi = ticks.at(-1);
    head(t, sub, H + 24);
    const ax = Math.max(...ticks.map(v => twid(FC(v), 'R', 8.5))) + 10, x0 = x + ax, pw = w - ax, y0 = P.y - H, Y = v => y0 + ((v - lo) / (hi - lo || 1)) * H, st = pw / L.length;
    ticks.forEach(v => { right(FC(v), 'R', 8.5, x0 - 8, Y(v) - 3, 0.5); P.rule(x0, Y(v), x0 + pw, Y(v), v === 0 ? 0.7 : 0.9, 0.5); });
    const skip = Math.ceil(L.length / 14), c0 = pdfColor(chCol(spec.pal, 0, 1));
    if (line) {
      const p = L.map((q, k) => [x0 + st * (k + 0.5), Y(q.vs[0])]);
      P.ops.push(`${c0} RG 1.6 w 1 J 1 j ${p.map(([a, b], k) => `${N2(a)} ${N2(b)} ${k ? 'l' : 'm'}`).join(' ')} S 0 J 0 j`);
      p.forEach(([a, b], k) => { pdfRing(P, c0, a, b, 2.6, 0.01, 0, 2 * Math.PI); if (L.length <= 12) mid(FC(L[k].vs[0]), 'B', 8.5, a, b + 6, 0.2); });
    } else L.forEach((q, k) => {
      const nb = q.vs.length, bw = Math.min(nb > 1 ? 22 : 38, (st * 0.66) / nb), xx = x0 + st * (k + 0.5) - (bw * nb + (nb - 1) * 2) / 2;
      q.vs.forEach((v, j) => {
        const b = Y(Math.max(lo, Math.min(0, v))), h = Y(Math.max(v, 0)) - b;
        pdfBox(P, cs[j] || colr(k, 1), xx + j * (bw + 2), b, bw, h);
        if (L.length * nb <= 14) mid(FC(v), 'B', 8, xx + j * (bw + 2) + bw / 2, b + h + 3, 0.25);
      });
    });
    L.forEach((q, k) => k % skip || mid(P.fit(q.label, 'R', 8.5, st * skip - 4), 'R', 8.5, x0 + st * (k + 0.5), y0 - 12, 0.4));
    P.y = y0 - 24;
    if (names) { let X = x0; names.forEach((nm, j) => { pdfRound(P, cs[j], X, P.y - 1, 7, 7, 2); P.txt(nm, 'R', 9, X + 11, P.y - 1, 0.35); X += twid(nm, 'R', 9) + 28; }); P.y -= 14; }
    P.y -= 4;
    return true;
  }
}

/* columnas al ancho de su contenido, números a la derecha y el texto largo en varias líneas */
function pdfTable(b, x, w, P, wrap) {
  const rows = parseTable(b.text), ct = colTypes(b, rows), nc = rows[0]?.length || 1, sz = nc > 7 ? 9 : 10, pad = 5;
  const cell = (v, c, r) => (r && ct[c] === 'check' ? '' : r && ct[c] === 'stars' ? (chNum(v) ? chNum(v) + '/5' : '') : stripMd(v || '').replace(/[\u0001\u0002]/g, ''));
  const T = rows.map((r, ri) => rows[0].map((h, c) => cell(r[c], c, ri)));
  const isN = ct.map((t, c) => /^(number|money|calc|progress)$/.test(t) && T.slice(1).every(q => !q[c] || chNum(q[c]) != null));
  const lead = c => (c && isN[c - 1] && !isN[c] ? 8 : 0); // aire entre un número y el texto que le sigue
  const W = T[0].map((h, c) => Math.max(ct[c] === 'check' ? 16 : 26, ...T.map((r, ri) => twid(r[c], ri ? 'R' : 'B', sz))) + pad * 2 + 1 + lead(c));
  const sum = W.reduce((s, v) => s + v, 0);
  if (sum <= w) W.forEach((v, c) => (W[c] += ((w - sum) * v) / sum));
  else {
    // solo ceden las anchas: las columnas cortas se quedan enteras
    let left = w, wide = W.map((v, c) => c);
    for (;;) { const m = left / wide.length, small = wide.filter(c => W[c] <= m); if (!small.length || small.length === wide.length) { wide.forEach(c => (W[c] = m)); break; } small.forEach(c => (left -= W[c])); wide = wide.filter(c => !small.includes(c)); }
  }
  P.y -= 4;
  T.forEach((r, ri) => {
    const f = ri ? 'R' : 'B', L = r.map((v, c) => wrap([{ t: v, f }], W[c] - pad * 2 - lead(c), sz)), h = Math.max(1, ...L.map(l => l.length)) * 12.5 + 5;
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
