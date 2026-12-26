/* ---------- gráficos: los datos y el dibujo ---------- */
/* Un bloque ```chart lleva sus datos dentro, o los lee de una tabla de la nota.
   Lo que se toca y se escribe encima del gráfico está en charts-edit.js. */

/* ---------- colores ---------- */
/* Los de Kerno se distinguen también con daltonismo; en oscuro tienen sus propios tonos (charts.css). */
const CH_PAL = {
  kerno: ['#0071e3', '#f2a600', '#12a594', '#f0694f', '#7a5af0', '#3f9c35', '#e2689f', '#b5651d'],
  sobrios: ['#3b6fd6', '#7199e6', '#a9c3f3', '#8a94a6', '#c3cad6', '#5b6577', '#4f8f9c', '#9cc4cb'],
  oceano: ['#0b4f8a', '#1f6fc4', '#3d91e0', '#6db1ee', '#0f8f9c', '#3fb3b3', '#86cfca', '#a9cdf2'],
  bosque: ['#1e6b4a', '#2f9e6e', '#58bd86', '#8fd3a4', '#6f9a35', '#a8c256', '#3e7d6e', '#c4e3b4'],
  atardecer: ['#c2185b', '#e5486a', '#f4785a', '#fca24a', '#f6c445', '#8e44ad', '#b86b2c', '#5d4e8c'],
  mono: null,
};
const CH_PAL_N = { kerno: 'Kerno', sobrios: 'Sobrios', oceano: 'Océano', bosque: 'Bosque', atardecer: 'Atardecer', mono: 'Acento' };
const CH_SEM = [
  [/^(hecho|done|entregad|submitted|leido|read$|confirmad|confirmed|cobrad|pagad|paid|oferta$|offer$|viene$|coming$|hecha|completad|terminad|finished|conseguid|achieved|aprobad)/, 6],
  [/^(entrevista|interview|en curso|in progress|leyendo|reading|en marcha|doing|en proceso)/, 1],
  [/^(enviada$|sent$|sin respuesta|no answer|pendiente|to do|to read|pending|por hacer|sin empezar|not started|planificad)/, 2],
  [/^(descartad|rejected|no viene|not coming|bloquead|blocked|cancelad|cancelled|retrasad|late|suspendid|necesita|needs)/, 4],
  [/^(alta|high|urgente|urgent)$/, 4],
  [/^(media|medium|normal)$/, 2],
  [/^(baja|low)$/, 0],
];
/* el color de un estado: hecho en verde, pendiente en ámbar… */
const chSemK = l => { const k = nrm(l || ''); for (const [re, c] of CH_SEM) if (re.test(k)) return c; return null; };
const chSem = l => { const c = chSemK(l); return c == null ? null : `var(--ch${c})`; };
const chCol = (pal, k, n) => {
  if (pal === 'kerno') return `var(--ch${(k % 8) + 1})`;
  const P = CH_PAL[pal];
  if (P) return P[k % P.length];
  const st = n > 1 ? Math.round(100 - k * (62 / (Math.min(n, 8) - 1 || 1))) : 100;
  return `color-mix(in srgb,var(--acc) ${Math.max(30, st)}%,var(--bg))`;
};

/* ---------- números ---------- */
// «28 k€» son 28.000, «$3M» tres millones; «5 kg» y «12 m» no se multiplican
const MULT = /^[^\d]{0,4}\d[\d.,\s]*(k|K|M|[Mm]il|[Mm]ill(?:ones|ón|ions?)|bn)\s*(?:€|\$|£|euros?|eur|EUR|usd|USD|dólares|dollars|pounds)?$/, MULV = m => (/^k|^mil$/i.test(m) ? 1e3 : m === 'bn' ? 1e9 : 1e6);
const chNum = v => {
  const raw = String(v || '').trim();
  if (/^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}$/.test(raw) || /^\d{1,2}:\d{2}/.test(raw)) return null;
  let t = raw.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(t)) return null;
  const hc = t.includes(','), hd = t.includes('.');
  if (hc && hd) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (hc) { const th = /^-?[1-9]\d{0,2}(,\d{3})+$/.test(t) && (LANG === 'en' || t.split(',').length > 2); t = th ? t.replace(/,/g, '') : t.replace(',', '.'); }
  else if (hd && /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t) && (LANG !== 'en' || t.split('.').length > 2)) t = t.replace(/\./g, '');
  const x = parseFloat(t), m = raw.match(MULT);
  return isFinite(x) ? (m ? +(x * MULV(m[1])).toFixed(2) : x) : null;
};
/* la unidad que comparten los datos: 12 €, $5, 80 %, 72,4 kg */
const chUnit = cells => {
  const j = cells.join(' ');
  if (/€/.test(j)) return cells.some(c => /^\s*-?€\s?\d/.test(c)) ? { p: '€' } : { s: ' €' };
  if (/\$/.test(j)) return { p: '$' };
  if (/£/.test(j)) return { p: '£' };
  if (/%/.test(j)) return { s: ' %' };
  const U = cells.filter(c => /\d/.test(c)).map(c => (String(c).trim().match(/^-?[\d.,\s]*\d\s*([a-zA-Zµº°²³/][a-zA-Zµº°²³/]{0,4})$/) || [])[1]);
  return U.length && U[0] && U.every(u => u === U[0]) && !/^(?:k|K|M|mil|bn)$/.test(U[0]) ? { s: ' ' + U[0] } : {};
};
/* cifras abreviadas que no se confunden: 1,25 M y 1,29 M no pueden salir las dos como «1,3 M» */
const chShort = (vals, u) => {
  const V = [...new Set(vals)];
  let dg = 1;
  while (dg < 3 && new Set(V.map(v => chFmt(v, u, 1, dg))).size < V.length) dg++;
  return v => chFmt(v, u, 1, dg);
};
function chFmt(x, u, compact, dg = 1) {
  u = u || {};
  const a = Math.abs(x), cur = /^\s?[€$£]$/.test(u.s || '');
  // «28 k€», «$28k»; con otras unidades el número va entero: «28.000 kg»
  if (compact && a >= 1e4 && (cur || !u.s)) {
    const m = a >= 1e6 ? 'M' : 'k', n = (a / (m === 'M' ? 1e6 : 1e3)).toLocaleString(LOC(), { maximumFractionDigits: dg });
    return (x < 0 ? '-' : '') + (u.p || '') + n + (cur ? ' ' + m + u.s.trim() : (u.p || LANG === 'en' ? '' : ' ') + m);
  }
  const cts = (cur || /[€$£]/.test(u.p || '')) && a < 1e4 && Math.abs(x % 1) > 0.004;
  const o = cts ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: a < 10 ? 2 : a < 1000 ? 1 : 0 };
  let t;
  try { t = new Intl.NumberFormat(LOC(), { ...o, useGrouping: 'always' }).format(x); } catch (_) { t = x.toLocaleString(LOC(), o); }
  if (a >= 1000 && a < 10000 && /^-?\d{4}/.test(t)) t = t.replace(/^(-?\d)(\d{3})/, '$1' + (LOC().startsWith('es') ? '.' : ',') + '$2');
  return u.p && t[0] === '-' ? '-' + u.p + t.slice(1) : (u.p || '') + t + (u.s || '');
}
const chPc = v => Math.round(v) + (LANG === 'en' ? '%' : ' %');
/* las partes de un todo suman 100: si al redondear sobra o falta uno, cede la que estaba más en el aire, nunca una de dos iguales */
const chShares = vs => {
  const t = vs.reduce((a, v) => a + Math.max(0, v), 0), p = vs.map(v => (t ? (Math.max(0, v) / t) * 100 : 0)), r = p.map(Math.round), off = k => +(p[k] - r[k]).toFixed(9);
  for (let d; t && (d = 100 - r.reduce((a, v) => a + v, 0)); ) {
    const s = Math.sign(d), k = p.map((_, k) => k).filter(k => off(k) * s >= 0.25 && p.filter(v => Math.abs(v - p[k]) < 1e-9).length < 2).sort((a, b) => (off(b) - off(a)) * s || (p[b] - p[a]) * s)[0];
    if (k == null) break;
    r[k] += s;
  }
  return r.map((v, k) => (v < 1 && p[k] > 0 ? '<' + chPc(1) : v > 99 && p[k] < 100 - 1e-9 ? '>' + chPc(99) : chPc(v)));
};
function niceTicks(mn, mx, c = 4, int) {
  if (mx === mn) mx = mn + 1;
  const raw = (mx - mn) / c, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p, s0 = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p, st = int ? Math.max(1, Math.ceil(s0)) : s0;
  const lo = Math.floor(mn / st) * st, hi = Math.ceil(mx / st) * st, t = [];
  for (let v = lo; v <= hi + st / 2; v += st) t.push(+v.toFixed(10));
  return t;
}

/* ---------- lo que dice un bloque de gráfico ---------- */
const CH_TYPES = [
  ['bar', 'Barras', '<path d="M4 6h15M4 12h10M4 18h6"/>'],
  ['col', 'Columnas', '<path d="M6 20v-7M12 20V5M18 20v-10"/>'],
  ['donut', 'Anillo', '<path d="M12 3.6a8.4 8.4 0 1 0 8.4 8.4"/><path d="M16.4 4.9a8.4 8.4 0 0 1 2.9 3"/>'],
  ['line', 'Línea', '<path d="M3.5 17l5-6 4 3 4-7 4 4"/>'],
  ['compare', 'Comparar', '<path d="M5 20v-8M8.6 20V6M15.4 20v-6M19 20V9"/>'],
  ['kpi', 'Cifras', '<path d="M5 8.6 8 6.5V17.5M13 9.400c0-1.800 1.3-2.900 3-2.900s2.900 1.100 2.900 2.700c0 2.900-5.900 4.200-5.900 8.300h6"/>'],
  ['progress', 'Progreso', '<rect x="3" y="9" width="18" height="6" rx="3"/><path d="M6 12h7"/>'],
];
const CH_AVG = /^(media|promedio|average|avg|mean)$/;
const chartTblText = body => { const t = body.split('\n').map(l => l.trim()).filter(l => l.startsWith('|')); return t.length >= 2 ? t.join('\n') : ''; };
const chNewSpec = o => ({ link: '', type: 'bar', col: '', col2: '', lab: '', title: '', pal: 'kerno', sort: '', vals: true, sum: true, agg: '', ref: '', more: [], src: '', sec: '', tasks: [], figs: [], cols: {}, ...o });
function chartSpec(body) {
  const o = chNewSpec({ type: 'donut' }), all = body.split('\n').map(l => l.trim()).filter(Boolean);
  all.forEach(l => { const m = l.match(/^- \[( |x|X)\]\s?(.*)$/); if (m) o.tasks.push({ t: m[2], done: m[1] !== ' ' }); });
  const L = all.filter(l => !l.startsWith('|') && !/^- \[( |x|X)\]/.test(l));
  const ty = w => { w = nrm(w); return /anill|donut|tarta|pie|circul/.test(w) ? 'donut' : /compar/.test(w) ? 'compare' : /cifra|kpi|indicador/.test(w) ? 'kpi' : /column|vertical/.test(w) ? 'col' : /line|evol|tend|area/.test(w) ? 'line' : /progres/.test(w) ? 'progress' : /barr|bar/.test(w) ? 'bar' : null; };
  L.forEach((l, k) => {
    const m = l.match(/^([^:]+):\s*(.*)$/);
    if (!m) { if (k === 0 && ty(l)) o.type = ty(l); return; }
    const key = nrm(m[1]), v = m[2].trim();
    if (/^(cifra|figure)$/.test(key)) { const e = v.match(/^(.+?)\s*=\s*(.+?)(?:\s*;\s*(?:objetivo|target)\s+(.+))?$/); if (e) o.figs.push({ l: e[1].trim(), e: e[2].trim(), g: (e[3] || '').trim() }); return; }
    if (/^color$/.test(key)) { const e = v.match(/^(.*?)\s*=\s*([1-8])$/); if (e) o.cols[e[1] || '*'] = +e[2]; return; }
    if (/^(enlace|link)$/.test(key)) o.link = v;
    else if (/^(tipo|type)$/.test(key)) o.type = ty(v) || o.type;
    else if (/^(columna|column|col|datos|data|valores de|values from|valor|value)$/.test(key)) o.col = v;
    else if (/^(referencia|reference)$/.test(key) || (/^(objetivo|target|meta)$/.test(key) && /^(bar|col|line)$/.test(o.type) && chNum(v) != null)) o.ref = CH_AVG.test(nrm(v)) ? 'avg' : v;
    else if (/^(columna2|column2|comparar con|compare with|objetivo|target|meta)$/.test(key)) { if (o.col2) o.more.push(v); else o.col2 = v; }
    else if (/^(calculo|calculation)$/.test(key)) o.agg = CH_AVG.test(nrm(v)) ? 'avg' : /sum/.test(nrm(v)) ? 'sum' : '';
    else if (/^(etiquetas|labels|agrupar|group)$/.test(key)) o.lab = v;
    else if (/^(titulo|title)$/.test(key)) o.title = v;
    else if (/^(paleta|palette|colores|colors)$/.test(key)) o.pal = CH_PAL.hasOwnProperty(nrm(v)) ? nrm(v) : o.pal;
    else if (/^(orden|sort)$/.test(key)) o.sort = /desc|mayor/.test(nrm(v)) ? 'desc' : /asc|menor/.test(nrm(v)) ? 'asc' : '';
    else if (/^(valores|values)$/.test(key)) o.vals = !/^(no|false|0|off)$/i.test(v);
    else if (/^(resumen|summary)$/.test(key)) o.sum = !/^(no|false|0|off)$/i.test(v);
    else if (/^(fuente|source|tareas|tasks)$/.test(key)) {
      const w = nrm(v);
      if (/^(propias|own|suyas|lista|list)/.test(w)) o.src = 'own';
      else if (/^(nota|note|todas|all)/.test(w)) o.src = 'note';
      else if (/^(tabla|table)\s*:/.test(w)) { o.src = 'tbl'; o.sec = v.replace(/^(tabla|table)\s*:\s*/i, '').trim(); }
      else { o.src = 'sec'; o.sec = v.replace(/^(apartado|section)\s*:?\s*/i, '').trim(); }
    }
  });
  if (o.type === 'progress' && !o.src) o.src = o.tasks.length ? 'own' : 'note';
  return o;
}
function chartBody(o) {
  const en = LANG === 'en', prog = o.type === 'progress', L = [], put = (es, e, v) => L.push(`${en ? e : es}: ${v}`);
  const T = { donut: en ? 'donut' : 'anillo', bar: en ? 'bars' : 'barras', col: en ? 'columns' : 'columnas', compare: en ? 'compare' : 'comparar', kpi: en ? 'kpi' : 'cifras', line: en ? 'line' : 'línea', progress: en ? 'progress' : 'progreso' };
  put('tipo', 'type', T[o.type]);
  if (o.link && !prog) put('enlace', 'link', o.link);
  if (o.col && !prog) put('columna', 'column', o.col);
  if (o.col2 && !prog) o.type === 'kpi' ? put('objetivo', 'target', o.col2) : [o.col2, ...(o.more || [])].forEach(c => put('comparar con', 'compare with', c));
  if (o.lab && !prog) put('etiquetas', 'labels', o.lab);
  if (o.title) put('título', 'title', o.title);
  if (o.type === 'kpi') (o.figs || []).forEach(f => put('cifra', 'figure', `${f.l} = ${f.e}${f.g ? ` ; ${en ? 'target' : 'objetivo'} ${f.g}` : ''}`));
  if (o.pal && o.pal !== 'kerno') put('paleta', 'palette', o.pal);
  Object.entries(o.cols || {}).forEach(([k, v]) => L.push(`color: ${k} = ${v}`));
  if (o.sort && !prog) put('orden', 'sort', o.sort === 'desc' ? (en ? 'desc' : 'mayor') : en ? 'asc' : 'menor');
  if (o.agg && !prog) put('cálculo', 'calculation', o.agg === 'avg' ? (en ? 'average' : 'media') : en ? 'sum' : 'suma');
  if (o.ref && !prog) put('referencia', 'reference', o.ref === 'avg' ? (en ? 'average' : 'media') : o.ref);
  if (!o.vals) put('valores', 'values', 'no');
  if (o.sum === false) put('resumen', 'summary', 'no');
  if (prog) put('fuente', 'source', o.src === 'own' ? (en ? 'own' : 'propias') : o.src === 'sec' ? (en ? 'section: ' : 'apartado: ') + o.sec : o.src === 'tbl' ? (en ? 'table: ' : 'tabla: ') + o.sec : en ? 'note' : 'nota');
  if (prog && o.src === 'own') (o.tasks || []).forEach(t => L.push(`- [${t.done ? 'x' : ' '}] ${t.t}`));
  if (!prog) (o.tasks || []).forEach(t => t.t.trim() && L.push(`- [${t.done ? 'x' : ' '}] ${t.t}`)); // al cambiar de tipo no se pierde nada
  return L.join('\n') + (o.tbl ? '\n' + o.tbl : '');
}

/* ---------- enlaces entre gráficos y tablas ---------- */
/* Un gráfico puede ir enlazado a una tabla de la nota («enlace: id» o «enlace: tabla 2»). Guarda además una
   copia de los datos: si la tabla se borra, el gráfico se queda con lo último que había. */
const isTbl = b => !!b && b.text.startsWith('|'), CHRE = /^```(chart|grafico|gráfico)/i;
function linkedTbl(n, link) {
  if (!link) return null;
  const m = /^(?:tabla|table)\s*(\d{1,3})$/i.exec(link);
  if (m) return n.blocks.filter(isTbl)[+m[1] - 1] || null;
  const b = n.blocks.find(x => x.id === link);
  return isTbl(b) ? b : null;
}
function syncLinks(n) {
  for (const b of n.blocks) {
    if (CHRE.test(b.text) && /^((cifra|figure):|(fuente|source): (tabla|table):)/m.test(b.text)) { const x = mapRefs(b.text, t => linkedTbl(n, t)?.id || t); if (x !== b.text) b.text = x; }
    if (!CHRE.test(b.text) || !/^(enlace|link):/m.test(b.text)) continue;
    const o = chartSpec(parseCode(b.text).body);
    if (!o.link) continue;
    const t = linkedTbl(n, o.link);
    o.link = t ? t.id : '';
    o.tbl = t ? tableToMd(parseTable(t.text)) : chartTblText(parseCode(b.text).body);
    const x = '```chart\n' + chartBody(o) + '\n```';
    if (x !== b.text) b.text = x;
  }
}
// fuera de Kerno los identificadores no sirven: se escribe «tabla 2»
const tblNum = (n, id) => { const j = n.blocks.filter(isTbl).findIndex(x => x.id === id); return j < 0 ? id : `${LANG === 'en' ? 'table' : 'tabla'} ${j + 1}`; };
const linkOut = (n, t) => mapRefs(t, x => tblNum(n, x)).replace(/^(enlace|link): *([\w-]+) *$/m, (m, k, id) => { const j = n.blocks.filter(isTbl).findIndex(x => x.id === id); return j < 0 ? m : `${k}: ${LANG === 'en' ? 'table' : 'tabla'} ${j + 1}`; });

/* ---------- los datos ---------- */
/* de dónde salen: la tabla enlazada, los del propio gráfico o la tabla que haya encima */
function chartSrc(n, i) {
  const b = n.blocks[i], body = b ? parseCode(b.text).body : '', lk = /^\s*(enlace|link):/m.test(body) && linkedTbl(n, chartSpec(body).link);
  if (lk) return { rows: parseTable(lk.text), tb: lk, link: true };
  const own = b && chartTblText(body);
  if (own) return { rows: parseTable(own), tb: null };
  for (let j = i - 1; j >= 0; j--) if (n.blocks[j].text.startsWith('|')) return { rows: parseTable(n.blocks[j].text), tb: n.blocks[j] };
  return { rows: null, tb: null };
}
const chartTable = (n, i) => chartSrc(n, i).rows;
function chartCols(rows) {
  if (!rows || rows.length < 2) return [];
  const body = rows.slice(1);
  return rows[0].map((h, c) => ({ h, c, num: c > 0 && body.some(r => chNum(r[c]) != null) })).filter(x => x.num);
}
const chLab = (rows, spec) => Math.max(0, spec.lab ? rows[0].findIndex(h => nrm(h) === nrm(spec.lab)) : 0);
const CH_TOT = /^(total|totales|suma|sum|totals)$/i;
/* lo que no tiene sentido sumar: notas, pesos, precios, porcentajes… se promedia */
const chRate = h => /^(nota|grade|mark|score|puntuacion|valoracion|rating|animo|mood|sueno|sleep)\b/.test(nrm(h || ''));
const chMean = (u, h) => /^ (%|kg|g|lb|°C|°F|°|cm|bpm|ppm|km\/h)$/.test(u.s || '') || /^(peso|weight|nota|grade|mark|score|puntuacion|valoracion|rating|precio|price|temperatura|temperature|media|average|promedio|ritmo|pulso|altura|height|edad|age|animo|mood)\b/.test(nrm(h || ''));
/* los días con su nombre corto; el año, solo si hay más de uno */
const chYrs = D => new Set(D.map(d => d.getFullYear())).size > 1;
const chDay = (d, yr, mon) => d.toLocaleDateString(LOC(), { ...(mon ? {} : { day: 'numeric' }), month: 'short', ...(yr ? { year: '2-digit' } : {}) }).replace(/\.(?=\s|$)/g, '').replace(/ de /g, ' ');
/* Lo que se dibuja: {items: [{label, v, r: fila}], kind, unit…}. «blank» deja también las filas a medio escribir. */
function chartData(n, i, spec, blank) {
  const { rows, tb } = chartSrc(n, i);
  if (!rows || rows.length < 2) return null;
  const head = rows[0], li = chLab(rows, spec);
  const body = rows.map((r, k) => ({ r, k })).slice(1).filter(({ r }) => (blank || (r[li] || '').trim()) && !CH_TOT.test((r[li] || '').trim()));
  const cols = chartCols(rows).filter(c => c.c !== li), want = nrm(spec.col || ''), isCount = /^(marcas|checks|contar|count)/.test(want);
  let pick = !isCount && want ? head.map((h, c) => ({ h, c })).find(x => nrm(x.h) === want && x.c !== li) : null;
  if (!pick && !isCount && !want && cols.length) pick = cols[cols.length - 1];
  if (!pick && blank && !isCount && head.length > 1) pick = { h: head[li ? 0 : 1], c: li ? 0 : 1 };
  let items, kind, unit = {}, max = 0, colName = '', grp = '';
  const tally = L => { const m = new Map(); L.forEach(k => m.set(k, (m.get(k) || 0) + 1)); return [...m].map(([label, v]) => ({ label, v })); };
  if (pick && (body.some(({ r }) => chNum(r[pick.c]) != null) || (blank && !body.some(({ r }) => (r[pick.c] || '').trim())))) {
    items = body.map(({ r, k }) => ({ label: r[li].trim(), v: chNum(r[pick.c]) || 0, r: k, no: !(r[pick.c] || '').trim() }));
    kind = 'num'; unit = chUnit(body.map(({ r }) => r[pick.c] || '')); colName = pick.h;
    const days = items.map(x => (isDateStr(x.label) ? parseDateStr(x.label) : null)), dated = items.length > 1 && days.every(Boolean), yr = dated && chYrs(days);
    if (!blank) {
      if (dated) { items.forEach((x, k) => { x.d = days[k]; }); items.sort((a, b) => a.d - b.d); }
      // muchos días seguidos se leen mejor por meses, salvo en una línea
      const mon = dated && spec.type !== 'line' && new Set(items.map(x => +x.d)).size > 16 && new Set(items.map(x => x.d.getMonth() + 12 * x.d.getFullYear())).size > 1;
      items.forEach(x => { if (x.d) x.label = chDay(x.d, yr, mon); });
      if ((tb || spec.agg || mon) && new Set(items.map(x => nrm(x.label))).size < items.length) {
        // un gasto por fila, varios de la misma categoría: se suman (o se promedian) para dibujar uno de cada
        const G = new Map();
        grp = spec.agg || (chMean(unit, pick.h) ? 'avg' : 'sum');
        items.forEach(x => { const k = nrm(x.label), g = G.get(k) || { label: x.label, L: [], all: 0, r: x.r }; g.all++; if (!x.no) g.L.push(x.v); G.set(k, g); });
        items = [...G.values()].map(g => { const s = g.L.reduce((a, v) => a + v, 0); return { label: g.label, v: +(grp === 'avg' ? s / (g.L.length || 1) : s).toFixed(4), r: g.all > 1 ? null : g.r, of: g.all, no: !g.L.length }; });
      }
    } else if (dated) items.forEach((x, k) => { x.label = chDay(days[k], yr); });
  } else if (pick && body.some(({ r }) => r[pick.c].trim()) && body.every(({ r }) => !r[pick.c].trim() || isDateStr(r[pick.c]))) {
    items = tally(body.map(({ r }) => parseDateStr(r[pick.c])).filter(Boolean).sort((a, b) => a - b).map(d => d.toLocaleDateString(LOC(), { month: 'short', year: '2-digit' })));
    kind = 'group'; colName = pick.h;
  } else if (pick && tb && /^(number|money|calc|progress|stars)$/.test(tblData(tb).ct[pick.c]) && !body.some(({ r }) => (r[pick.c] || '').trim())) {
    return null; // una columna de números todavía vacía: se dibujará cuando los haya
  } else if (pick) {
    items = tally(body.map(({ r }) => (r[pick.c] || '').trim() || tr('Sin valor')));
    kind = 'group'; colName = pick.h;
  } else {
    const all = head.map((h, c) => c).filter(c => c !== li), cc = all.filter(c => body.every(({ r }) => { const v = (r[c] || '').trim(); return !v || CT_CHECK.test(v); })), C = cc.length ? cc : all;
    max = C.length;
    items = body.map(({ r, k }) => ({ label: r[li].trim(), r: k, v: C.filter(c => { const v = (r[c] || '').trim(); return cc.length ? CT_CHECK.test(v) : v && !/^[-–✗x×]$|^no$/i.test(v); }).length }));
    kind = 'count'; colName = tr('Marcas');
  }
  if (!blank && spec.sort) items.sort((a, b) => (spec.sort === 'desc' ? b.v - a.v : a.v - b.v));
  const total = items.length, serie = kind === 'num' && total > 2 && items.filter(x => x.d || TIMEY(x.label)).length >= total * 0.8, cap = spec.type === 'line' || (spec.type === 'col' && serie) ? 120 : spec.type === 'donut' ? 8 : 16;
  if (!blank && items.length > cap) {
    if (cap > 99 || kind === 'count') items = items.slice(0, cap);
    else {
      const keep = [...items].sort((a, b) => b.v - a.v).slice(0, cap - 1), rest = items.filter(x => !keep.includes(x));
      items = [...items.filter(x => keep.includes(x)), { label: `${tr('Otros')} (${rest.length})`, v: rest.reduce((a, x) => a + x.v, 0), oth: 1 }];
    }
  }
  const ghost = blank && kind === 'num' && items.length > 0 && items.every(x => x.no);
  if (ghost) items.forEach((x, k) => { x.g = [72, 46, 58, 30, 64, 40][k % 6]; });
  return { items, kind, unit: kind === 'group' ? {} : unit, max, col: colName, n: total, c: pick ? pick.c : -1, li, head, ghost, grp, stars: !!(tb && pick && tblData(tb).ct[pick.c] === 'stars') };
}
function noteSections(n) { return n.blocks.map((b, i) => ({ b, i, m: b.text.match(/^(#{1,3}) (.+)/) })).filter(x => x.m && x.i > 0).map(x => ({ i: x.i, lv: x.m[1].length, t: x.m[2].trim() })); }
function progTasks(n, spec) {
  if (spec.src === 'tbl') {
    const t = linkedTbl(n, spec.sec);
    if (!t) return [];
    const { rows, ct } = tblData(t);
    return rows.map((x, i) => (i && !TOTR(x) && x[0].trim() ? { t: x[0], done: !!rowDone(rows, ct, i) } : null)).filter(Boolean);
  }
  if (spec.src === 'own') return spec.tasks.map((t, k) => ({ t: t.t, done: t.done, k }));
  let from = 0, to = n.blocks.length;
  if (spec.src === 'sec') {
    const L = noteSections(n), sec = L.find(x => nrm(x.t) === nrm(spec.sec));
    if (!sec) return [];
    from = sec.i + 1;
    const nx = L.find(x => x.i > sec.i && x.lv <= sec.lv);
    to = nx ? nx.i : n.blocks.length;
  }
  const out = [];
  for (let j = from; j < to; j++) { const b = n.blocks[j], f = blockInfo(b.text); if (f.type === 'task' && f.content.trim()) out.push({ t: b.text.replace(/^(- )?\[( |x|X)\]\s?/, ''), done: !!f.checked || !!repOn(b), bid: b.id }); }
  return out;
}

/* ---------- el dibujo ---------- */
let CHA = null; // el gráfico que se está tocando: {id, key, inp…} (charts-edit.js)
const chPal3 = (spec, k = 4) => Array.from({ length: k }, (_, j) => `<i style="background:${chCol(spec.pal, j, k)}"></i>`).join('');
/* lo que se lee y se toca: data-ce dice qué dato es («t» el título, «c:fila:columna» una celda, «k:3» una tarea) */
function chKit(n, i, spec) {
  const b = n.blocks[i], live = !!(S && S.notes[cur] === n && b), act = live && !!CHA && CHA.id === b.id;
  const cell = (key, txt, o = {}) => {
    const has = String(txt ?? '') !== '', on = act && CHA.key === key, tag = o.tag || 'span';
    return `<${tag} class="${o.cls || ''}${has ? '' : ' ph'}${on ? ' ced' : ''}"${live && key ? ` data-ce="${esc(key)}"` : ''}${o.at || ''}>${has ? (o.html ? txt : esc(txt)) : esc(o.ph || '')}</${tag}>`;
  };
  const bar = !live ? '' : `<div class="ch-tb"><span class="ch-tys">${CH_TYPES.map(([k, l, ic]) => `<button class="ch-ty${spec.type === k ? ' on' : ''}" data-cty="${k}" aria-pressed="${spec.type === k}" aria-label="${tr(l)}" title="${tr(l)}">${sv(ic, 17)}</button>`).join('')}</span><button class="ch-ty ch-ty1" data-ctyp aria-label="${LX('Tipo de gráfico', 'Chart type')}" title="${LX('Tipo de gráfico', 'Chart type')}">${sv(CH_TYPES.find(t => t[0] === spec.type)[2], 17)}</button><button class="ch-ty ch-pl" data-cpal aria-label="${tr('Colores')}" title="${tr('Colores')}">${chPal3(spec, 3)}</button><button class="ch-ty" data-cmore aria-label="${LX('Más opciones', 'More options')}" title="${LX('Más opciones', 'More options')}">${sv('<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>', 17)}</button></div>`;
  const card = (cls, h, inner) => {
    const t = spec.title || h.auto || '';
    const nw = act && CHA.fresh;
    const hint = nw && spec.type !== 'progress' ? `<p class="ch-hint">${LX('Escribe un nombre, pulsa Intro y pon su número. También puedes pegar una tabla de Excel.', 'Type a name, press Enter and write its number. You can also paste a table from Excel.')}</p>` : '';
    return `<div class="c chart ${cls}${act ? ' cha' : ''}${nw ? ' fresh' : ''}${t || !live ? '' : ' nt'}"${live ? ` tabindex="0" role="group" aria-label="${esc(`${tr('Gráfico')}${t ? ': ' + t : ''}`)}"` : ''}><div class="ch-h">${t || live ? cell('t', act && !spec.title ? '' : t, { cls: 'ch-t', tag: 'div', ph: h.auto || LX('Título', 'Title') }) : ''}${(h.n || h.s) && spec.sum !== false ? `<div class="ch-n">${h.n ? `<b>${h.n}</b>` : ''}${h.s ? `<span>${h.s}</span>` : ''}</div>` : ''}${h.lg || ''}</div>${bar}${inner}${hint}</div>`;
  };
  const add = (cls, txt) => (act ? `<button class="ch-add ${cls}" data-cadd>${sv('<path d="M12 5v14M5 12h14"/>', 14)}<span>${txt || LX('Añadir', 'Add')}</span></button>` : '');
  const del = r => (act && r != null ? `<button class="ch-del" data-cdel="${r}" tabindex="-1" aria-label="${LX('Quitar', 'Remove')}" title="${LX('Quitar', 'Remove')}">${IC.x}</button>` : '');
  return { b, live, act, cell, card, add, del };
}
/* un color para cada dato: el que se haya elegido, el del estado o el de la paleta */
function chPaint(spec, d) {
  if (d.ghost) return { each: () => 'var(--line2)', one: () => 'var(--line2)', base: 'var(--line2)' };
  const N = d.items.length, sem = d.kind === 'group' && spec.pal === 'kerno' && d.items.every(x => chSem(x.label)), pick = k => (k ? chCol(spec.pal, k - 1, 8) : null), base = pick(spec.cols['*']);
  return {
    each: k => { const x = d.items[k]; return pick(spec.cols[x.label]) || (x.oth ? 'var(--ch0)' : sem ? chSem(x.label) : chCol(spec.pal, k, N)); },
    // en barras y columnas la altura ya compara: un solo tono, salvo con una paleta de varios
    one: k => { const x = d.items[k]; return pick(spec.cols[x.label]) || base || (sem ? chSem(x.label) : /^(mono|kerno|sobrios)$/.test(spec.pal) ? chCol(spec.pal, 0, 1) : x.oth ? 'var(--ch0)' : chCol(spec.pal, k, N)); },
    base: base || chCol(spec.pal, 0, 1),
  };
}
const chEmpty = (K, txt) => K.card('ch-empty', { auto: '' }, `<div class="ch-em">${sv('<path d="M5 20v-6M12 20V5M19 20v-9"/>', 20)}<span>${txt}</span></div>`);
const chAuto = h => (/^(valor|value|columna|column|cantidad|amount)( \d+)?$/i.test((h || '').trim()) ? '' : h);

function chartHTML(n, i, body) {
  const spec = chartSpec(body), K = chKit(n, i, spec);
  if (spec.type === 'progress') return chProgress(n, spec, K);
  if (spec.type === 'kpi' && spec.figs.length) return chFigs(n, spec, K);
  const src = chartSrc(n, i);
  if (spec.type === 'kpi') return chKpis(n, i, spec, K, src);
  if (spec.type === 'compare' || (spec.type === 'line' && spec.col2)) { const h = chCompare(n, i, spec, K, src); if (h) return h; }
  const d = chartData(n, i, spec, K.act && (!src.tb || CHA.add));
  const some = d && d.items.length && (d.kind !== 'num' || d.items.some(x => !x.no));
  if (!some && !K.act) return chEmpty(K, src.link ? LX('Se dibujará solo cuando haya datos en la tabla.', 'It will draw itself once the table has data.') : CSH ? LX('Escribe los datos y se dibujará aquí.', 'Type the data and it will draw here.') : LX('Toca aquí para poner los datos.', 'Click here to add the data.'));
  if (!d) return chEmpty(K, LX('Este gráfico aún no tiene datos.', 'This chart has no data yet.'));
  return { donut: chDonut, bar: chBars, col: chCols, line: chLine }[spec.type](n, i, spec, K, d);
}
/* Lo que resume un gráfico de un vistazo: el total si es dinero, el último dato si es una serie en el tiempo, lo mayor si no. */
function chSum(d, F, ref) {
  const I = d.items.filter(x => !x.no || d.kind !== 'num'), N = I.length;
  if (!N) return {};
  const pos = I.reduce((a, x) => a + Math.max(0, x.v), 0), top = I.reduce((a, x) => (x.v > a.v ? x : a), I[0]), tie = I.filter(x => x.v === top.v).length > 1;
  const share = tie || N < 2 || !pos ? '' : LX(`${esc(top.label)} es el ${chPc((top.v / pos) * 100)}`, `${esc(top.label)} is ${chPc((top.v / pos) * 100)}`);
  if (d.kind === 'count') { const all = d.max * N; return { n: chPc(all ? (pos / all) * 100 : 0), s: LX(`${pos} de ${all} marcas`, `${pos} of ${all} ticks`) }; }
  if (d.kind === 'group') return { n: chFmt(pos), s: share || LX('en total', 'in total') };
  const neg = I.some(x => x.v < 0), money = /[€$£]/.test((d.unit.s || '') + (d.unit.p || ''));
  if (d.grp === 'sum' && !neg) return { n: F(pos), s: share }; // un total de cosas que se han sumado
  if (N > 2 && (chRate(d.col) || d.stars) && I.filter(x => x.d || TIMEY(x.label)).length >= N * 0.8) { const m = I.reduce((a, x) => a + x.v, 0) / N; return { n: F(+m.toFixed(1)), s: LX('de media', 'on average') }; }
  if (N > 1 && I.filter(x => x.d || TIMEY(x.label)).length >= N * 0.8) {
    const a = I[0], z = I[N - 1], g = ref && ref !== 'avg' ? chNum(ref) : null, far = g == null ? 0 : +(z.v - g).toFixed(4);
    if (g != null) return { n: F(z.v), s: far ? `<em>${F(Math.abs(far))}</em> ${far > 0 ? LX('por encima del objetivo', 'above the target') : LX('por debajo del objetivo', 'below the target')}` : LX('justo en el objetivo', 'right on target') };
    const k = a.v ? ((z.v - a.v) / Math.abs(a.v)) * 100 : null;
    return { n: F(z.v), s: k == null ? esc(z.label) : Math.round(k) ? `<em>${k >= 0 ? '▲' : '▼'} ${chPc(Math.abs(k))}</em> ${LX('desde', 'since')} ${esc(a.label)}` : LX(`igual que en ${esc(a.label)}`, `same as ${esc(a.label)}`) }; // subir no siempre es bueno: sin verde ni rojo
  }
  if (money && !neg && !chMean(d.unit, d.col)) return { n: F(pos), s: share }; // los precios no se suman
  if (N > 1 && !tie) return { n: F(top.v), s: LX(`en ${esc(top.label)}, el máximo`, `in ${esc(top.label)}, the highest`) };
  return {};
}
/* data-cek: el dato que se cambia al tocar una barra, una porción o un punto */
const chK = (x, d) => (d.kind === 'num' && x.r != null ? ` data-cek="c:${x.r}:${d.c}"` : d.grp && x.of > 1 ? ` data-cgrp="${x.of}"` : '');
const chTip = (l, v, s, c) => ` data-tl="${esc(l)}" data-tv="${esc(v)}"${s ? ` data-ts="${esc(s)}"` : ''}${c ? ` data-tc="${esc(c)}"` : ''}`;
const chTipM = (l, rows, s) => ` data-tl="${esc(l)}" data-tv=" " data-tr="${esc(JSON.stringify(rows))}"${s ? ` data-ts="${esc(s)}"` : ''}`;

/* anillo: porciones con la esquina suave y el mismo hueco por dentro que por fuera */
function chDonut(n, i, spec, K, d) {
  if (d.kind === 'num' && !K.act) { const P = d.items.filter(x => x.v > 0); if (P.length) d.items = P; }
  const I = d.items, C = chPaint(spec, d), F = v => chFmt(v, d.unit), tot = I.reduce((a, x) => a + Math.max(0, x.v), 0), cx = 90, r1 = 86, r0 = 62, q = 2.5, g = 1.2;
  const top = I.reduce((a, x, k) => (!x.oth && x.v > (I[a]?.v ?? -1) ? k : a), 0), pt = (r, a) => `${(cx + r * Math.sin(a)).toFixed(2)} ${(cx - r * Math.cos(a)).toFixed(2)}`, some = I.filter(x => x.v > 0).length, pc = chShares(I.map(x => x.v));
  let a0 = 0;
  const segs = I.map((x, k) => {
    const sw = tot ? (Math.max(0, x.v) / tot) * 2 * Math.PI : 0, s = a0, col = C.each(k), at = ` data-k="${k}"${chK(x, d)}${chTip(x.label, F(x.v), pc[k], col)}`;
    a0 += sw;
    if (sw <= 0) return '';
    if (some === 1) return `<circle cx="${cx}" cy="${cx}" r="${(r0 + r1) / 2}" fill="none" stroke-width="${r1 - r0}" style="stroke:${col}"${at}/>`;
    // el trazo del mismo color redondea las esquinas; por eso la porción se dibuja un poco menor
    const R1 = r1 - q, R0 = r0 + q, o = (r, e) => (e ? s + sw - (g + q) / r : s + (g + q) / r), big = sw > Math.PI ? 1 : 0;
    if (sw * R0 < 2 * (g + q) + 0.5) { const m = Math.max(0.6, sw * r0 - 2 * g), h = m / 2 / r1, c = s + sw / 2; return `<path d="M${pt(r0, c - h)}L${pt(r1, c - h)}L${pt(r1, c + h)}L${pt(r0, c + h)}Z" style="fill:${col}"${at}/>`; }
    return `<path d="M${pt(R1, o(R1))}A${R1} ${R1} 0 ${big} 1 ${pt(R1, o(R1, 1))}L${pt(R0, o(R0, 1))}A${R0} ${R0} 0 ${big} 0 ${pt(R0, o(R0))}Z" stroke-width="${2 * q}" stroke-linejoin="round" style="fill:${col};stroke:${col}"${at}/>`;
  }).join('');
  const big = I[top], cn = d.kind === 'num';
  const sum = chSum(d, F); // la porción mayor ya se lee en el centro
  if (tot && !I.some(x => x.v < 0)) Object.assign(sum, { n: d.kind === 'count' ? sum.n : F(tot), s: d.kind === 'count' ? sum.s : LX('en total', 'in total') });
  return K.card('ch-donut', { auto: cn ? chAuto(d.col) : d.col, ...sum }, `<div class="ch-dw"><div class="ch-dg"><svg viewBox="0 0 180 180" role="img" aria-label="${esc(spec.title || d.col)}">${segs || `<circle cx="90" cy="90" r="74" fill="none" class="ch-trk" stroke-width="24"/>`}</svg><div class="ch-dc">${tot ? `<b>${esc(pc[top])}</b><span>${esc(big.label)}</span>` : ''}</div></div><div class="ch-leg">${I.map((x, k) => `<div class="ch-li${x.no ? ' no' : ''}" data-k="${k}"${chK(x, d)}><button class="ch-sw" tabindex="-1" data-csw="${k}" data-lab="${esc(x.label)}" aria-label="${LX('Color de', 'Colour of')} ${esc(x.label)}"><i style="background:${x.no && !x.label ? 'var(--line)' : C.each(k)}"></i></button>${K.cell(x.r != null ? `c:${x.r}:${d.li}` : '', x.label, { cls: 'ch-l', ph: LX('Nombre', 'Name') })}${spec.vals || K.act ? K.cell(cn && x.r != null ? `c:${x.r}:${d.c}` : '', x.no ? '' : d.kind === 'count' ? `${x.v}/${d.max}` : F(x.v), { cls: 'ch-v', tag: 'b', ph: '0' }) : '<b></b>'}<em>${x.no ? '' : esc(pc[k])}</em>${d.grp ? '' : K.del(x.r)}</div>`).join('')}${d.grp ? '' : K.add('ca-r')}</div></div>`);
}

/* barras: el nombre a la izquierda y el dato en la punta */
function chBars(n, i, spec, K, d) {
  if (d.ghost) d.items.forEach(x => { x.v = x.g; });
  const I = d.items, C = chPaint(spec, d), F = v => chFmt(v, d.unit), T = x => (d.kind === 'count' ? `${x.v}/${d.max}` : F(x.v)), cn = d.kind === 'num';
  const pcent = d.unit.s === ' %', trk = d.kind === 'count' || (pcent && I.every(x => x.v >= 0 && x.v <= 100)), mx = d.kind === 'count' ? Math.max(1, d.max) : trk ? 100 : Math.max(0, ...I.map(x => x.v)) || (I.some(x => x.v < 0) ? 0 : 1), mn = Math.min(0, ...I.map(x => x.v));
  const vw = Math.max(...I.map(x => T(x).length), 1) * 7.8 + 14, show = spec.vals || K.act, R = mx - mn, z = -mn / R;
  const at = f => `calc(${mn < 0 ? 'var(--vw) + ' : ''}(100% - var(--vw)${mn < 0 ? '*2' : ''})*${f.toFixed(4)})`;
  return K.card('ch-bars', { auto: cn ? chAuto(d.col) : d.col, ...(d.ghost ? {} : chSum(d, F)) }, `<div class="ch-bg" style="--vw:${show ? vw.toFixed(0) : 0}px">${I.map((x, k) => {
    const w = Math.abs(x.v) / R, neg = x.v < 0, b0 = neg ? z - w : z;
    return `<div class="ch-r${x.no ? ' no' : ''}" data-k="${k}"${chK(x, d)}${chTip(x.label, T(x), '', C.one(k))}>${K.cell(x.r != null ? `c:${x.r}:${d.li}` : '', x.label, { cls: 'ch-l', ph: LX('Nombre', 'Name') })}<div class="ch-tr${trk ? ' tk' : ''}" style="--c:${C.one(k)}">${trk ? '<u></u>' : ''}<i class="${neg ? 'neg' : ''}" style="left:${mn < 0 ? at(b0) : '0'};width:calc((100% - var(--vw)${mn < 0 ? '*2' : ''})*${w.toFixed(4)})"></i>${show ? K.cell(cn && x.r != null ? `c:${x.r}:${d.c}` : '', x.no ? '' : T(x), { cls: 'ch-v' + (neg ? ' neg' : ''), tag: 'b', ph: '0', at: ` style="${trk ? 'right:0' : neg ? `right:calc(100% - ${at(b0)} + 8px)` : `left:calc(${at(z + (neg ? 0 : w))} + 8px)`}"` }) : ''}</div>${d.grp ? '' : K.del(x.r)}</div>`;
  }).join('')}${d.grp ? '' : K.add('ca-r')}</div>`);
}

/* el eje de los valores y las líneas de fondo, para columnas y líneas */
function chAxis(ticks, Y, u) {
  const FT = chShort(ticks, u);
  return { w: Math.max(...ticks.map(t => FT(t).length)) * 6.6 + 12, h: `<div class="ch-ax">${ticks.map(t => `<span style="top:${Y(t).toFixed(2)}%">${FT(t)}</span>`).join('')}</div><div class="ch-gr">${ticks.map(t => `<i style="top:${Y(t).toFixed(2)}%"${Math.abs(t) < 1e-9 ? ' class="z"' : ''}></i>`).join('')}</div>` };
}
const chXs = (K, d, I) => `<div class="ch-x">${I.map((x, k) => `<div data-k="${k}">${K.cell(x.r != null ? `c:${x.r}:${d.li}` : '', x.label, { cls: 'ch-l', ph: LX('Nombre', 'Name') })}${d.grp ? '' : K.del(x.r)}</div>`).join('')}</div>`;

const chHit = (a, b) => Math.abs(a - b) < 6.5;
/* la línea de referencia: un objetivo que se escribe, o la media */
function chRef(spec, K, V, F) {
  if (!spec.ref) return null;
  const avg = spec.ref === 'avg', on = K.act && CHA.key === 'g', v = avg ? V.reduce((a, x) => a + x, 0) / (V.length || 1) : chNum(spec.ref);
  if (v == null && !on) return null;
  const t = avg ? F(+v.toFixed(v < 10 ? 1 : 0)) : v == null ? '' : F(v), n = avg ? LX('media', 'average') : LX('objetivo', 'target');
  return { v: v ?? 0, w: Math.max(t.length * 7.4, n.length * 6.6) + 14, h: Y => `<div class="ch-rf" style="top:${Y(v ?? 0).toFixed(2)}%"><span>${K.cell(avg ? '' : 'g', t, { cls: 'ch-rv', tag: 'b', ph: '0' })}<small>${n}</small></span></div>` };
}

/* columnas: el dato encima de cada una; si no caben todos, un eje y solo los que importan */
function chCols(n, i, spec, K, d) {
  if (d.ghost) d.items.forEach(x => { x.v = x.g; });
  const I = d.items, N = I.length, C = chPaint(spec, d), F = v => chFmt(v, d.unit), V = I.map(x => x.v), FC = chShort(V, d.unit), cn = d.kind === 'num', R = d.ghost ? null : chRef(spec, K, I.filter(x => !x.no).map(x => x.v), F), W = R ? [...V, R.v] : V;
  const mxv = d.kind === 'count' ? Math.max(d.max, ...W) : d.unit.s === ' %' && Math.max(...W) <= 100 ? 100 : Math.max(0, ...W), ticks = niceTicks(Math.min(0, ...W), mxv || 1, 4, !cn), few = N > 14;
  const lo = few ? ticks[0] : Math.min(0, ...W), hi = few ? ticks.at(-1) : Math.max(mxv, lo ? 0 : 1e-9), Y = v => (1 - (v - lo) / (hi - lo || 1)) * 100, ax = chAxis(ticks.filter(t => t >= lo - 1e-9 && t <= hi + 1e-9), Y, d.unit), top = V.indexOf(Math.max(...V));
  return K.card('ch-cols', { auto: cn ? chAuto(d.col) : d.col, ...(d.ghost ? {} : chSum(d, F, spec.ref)) }, `<div class="ch-pw${few ? ' few' : ''}${spec.vals ? '' : ' nov'}${lo < 0 ? ' dn' : ''}" style="--ax:${ax.w.toFixed(0)}px;--rw:${R ? R.w.toFixed(0) : 0}px"><div class="ch-plot">${ax.h}<div class="ch-cw"><i class="ch-z" style="top:${Y(0).toFixed(2)}%"></i>${I.map((x, k) => `<div class="ch-c${x.no ? ' no' : ''}${k === top || k === N - 1 ? ' hi' : ''}" data-k="${k}"${chK(x, d)}${chTip(x.label, d.kind === 'count' ? `${x.v}/${d.max}` : F(x.v), '', C.one(k))}><i class="${x.v < 0 ? 'neg' : ''}" style="top:${Y(Math.max(x.v, 0)).toFixed(2)}%;bottom:${(100 - Y(Math.min(0, x.v))).toFixed(2)}%;background:${C.one(k)}"></i>${K.cell(cn && x.r != null ? `c:${x.r}:${d.c}` : '', x.no ? '' : FC(x.v), { cls: 'ch-v' + (x.v < 0 ? ' neg' : '') + (R && chHit(Y(x.v) + (x.v < 0 ? 7 : -8), Y(R.v)) ? ' bgd' : ''), tag: 'b', ph: '0', at: ` style="${x.v < 0 ? `top:${Y(x.v).toFixed(2)}%` : `bottom:${(100 - Y(x.v)).toFixed(2)}%`}"` })}</div>`).join('')}${R ? R.h(Y) : ''}</div></div>${chXs(K, d, I)}</div>${d.grp ? '' : K.add('ca-c')}`);
}

/* línea: curva que pasa por los datos sin inventarse subidas ni bajadas */
function chCurve(P) {
  const N = P.length;
  if (N < 2) return '';
  const s = [], m = [];
  for (let k = 0; k < N - 1; k++) s.push((P[k + 1][1] - P[k][1]) / (P[k + 1][0] - P[k][0] || 1));
  for (let k = 0; k < N; k++) m.push(k === 0 ? s[0] : k === N - 1 ? s[N - 2] : s[k - 1] * s[k] <= 0 ? 0 : (3 * (s[k - 1] + s[k])) / ((2 * s[k] + s[k - 1]) / s[k - 1] + (2 * s[k - 1] + s[k]) / s[k]) || 0);
  for (let k = 0; k < N; k++) if (k && k < N - 1 && s[k - 1] * s[k] > 0) m[k] = 2 / (1 / s[k - 1] + 1 / s[k]);
  let p = `M${P[0][0].toFixed(2)},${P[0][1].toFixed(2)}`;
  for (let k = 1; k < N; k++) { const [x0, y0] = P[k - 1], [x1, y1] = P[k], h = (x1 - x0) / 3; p += `C${(x0 + h).toFixed(2)},${(y0 + m[k - 1] * h).toFixed(2)} ${(x1 - h).toFixed(2)},${(y1 - m[k] * h).toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)}`; }
  return p;
}
function chLine(n, i, spec, K, d) {
  if (d.ghost) d.items.forEach(x => { x.v = x.g; });
  const cn = d.kind === 'num', c = chPaint(spec, d).base, F = v => chFmt(v, d.unit);
  return K.card('ch-line', { auto: cn ? chAuto(d.col) : d.col, ...(d.ghost ? {} : chSum(d, F, spec.ref)) }, chLines(n.id + i, spec, K, { ...d, I: d.items.map(x => ({ ...x, vs: [x.v], ns: [!!x.no && cn && !d.ghost] })), S: [{ c: d.c, col: c }] }));
}
/* una línea con su sombra, o varias: cada una con su último dato escrito al lado */
function chLines(gid, spec, K, d) {
  const { I, S: L } = d, u = d.unit, N = I.length, M = L.length, cn = d.kind === 'num', F = v => chFmt(v, u), has = I.flatMap(x => x.vs.filter((v, j) => !x.ns[j])), R = d.ghost || M > 1 ? null : chRef(spec, K, has, F), V = has.length ? [...has, ...(R ? [R.v] : [])] : [0], FC = chShort(has, u);
  const mn = Math.min(...V), mx = Math.max(...V), z = mn >= 0 && mn > (mx - mn) * 1.5 && N > 1 && u.s !== ' %'; // si todo está lejos del cero, el eje no empieza en él
  const ticks = d.stars ? [1, 2, 3, 4, 5] : niceTicks(z ? mn - (mx - mn) * 0.15 : Math.min(0, mn), d.kind === 'count' ? Math.max(d.max, mx) : mx || 1, 3, !cn), lo = ticks[0], hi = ticks.at(-1), Y = v => (1 - (v - lo) / (hi - lo || 1)) * 100, ax = chAxis(ticks, Y, u), X = k => ((k + 0.5) / N) * 100;
  gid = 'chg' + gid;
  const last = L.map((s, j) => I.reduce((a, x, k) => (x.ns[j] ? a : k), -1)), vals = j => I.map(x => (x.ns[j] ? null : x.vs[j])), top = M > 1 ? -1 : vals(0).indexOf(mx), low = M > 1 ? -1 : vals(0).indexOf(Math.min(...has));
  // los datos del final no se pisan: se separan lo justo
  const at = L.map((s, j) => (last[j] < 0 ? 0 : Y(I[last[j]].vs[j]))), order = L.map((s, j) => j).sort((a, b) => at[a] - at[b]);
  if (M > 1) { order.forEach((j, q) => { if (q && last[j] === last[order[q - 1]]) at[j] = Math.max(at[j], at[order[q - 1]] + 10); }); const over = Math.max(...at) - 97; if (over > 0) for (let q = order.length - 1; q >= 0; q--) { const j = order[q], nx = order[q + 1]; at[j] = nx == null ? Math.min(at[j], 97) : Math.min(at[j], at[nx] - 10); } }
  const paths = L.map((s, j) => { const P = I.map((x, k) => [X(k), Y(x.vs[j])]).filter((p, k) => !I[k].ns[j]), line = chCurve(P); return line ? `${M > 1 ? '' : `<path class="ch-area" d="${line}L${P.at(-1)[0].toFixed(2)},100L${P[0][0].toFixed(2)},100Z" fill="url(#${gid})"/>`}<path class="ch-ln" d="${line}" style="stroke:${s.col}"/>` : ''; }).join('');
  const rw = M > 1 ? Math.max(...L.map((s, j) => (last[j] < 0 ? 0 : FC(I[last[j]].vs[j]).length))) * 7.4 + 14 : R ? R.w : 0;
  const slot = (x, k) => {
    const tip = M > 1 ? chTipM(x.label, L.map((s, j) => [s.name, x.ns[j] ? '—' : F(x.vs[j]), s.col])) : chTip(x.label, d.kind === 'count' ? `${x.vs[0]}/${d.max}` : x.ns[0] ? '—' : F(x.vs[0]), '', L[0].col);
    const pv = (j, q) => { for (let a = k + q; a >= 0 && a < N; a += q) if (!I[a].ns[j]) return I[a].vs[j]; return null; };
    return `<div class="ch-p${x.ns.every(v => v) ? ' no' : ''}${k === top || k === low || k === last[0] ? ' hi' : ''}" data-k="${k}"${M > 1 ? '' : chK(x, d)}${tip}>${L.map((s, j) => {
      const y = x.ns[j] ? 100 - 100 * 0.04 : Y(x.vs[j]), end = k === last[j], a = pv(j, -1), b = pv(j, 1), dn = M === 1 && a != null && x.vs[0] < a && (b == null || x.vs[0] < b) && y < 82, side = M > 1 && end;
      return `<i class="${end ? 'end' : ''}${x.ns[j] ? ' no' : ''}" style="top:${y.toFixed(2)}%;--c:${s.col}"></i>${K.cell(cn && x.r != null ? `c:${x.r}:${s.c}` : '', x.ns[j] ? '' : FC(x.vs[j]), { cls: 'ch-v' + (dn ? ' lo' : '') + (side ? ' sd' : end ? ' end' : '') + (R && chHit(y + (dn ? 10 : -10), Y(R.v)) ? ' bgd' : ''), tag: 'b', ph: '0', at: ` style="${side ? `top:${at[j].toFixed(2)}%` : dn ? `top:${y.toFixed(2)}%` : `bottom:${(100 - y).toFixed(2)}%`}"` })}`;
    }).join('')}</div>`;
  };
  return `<div class="ch-pw ax${d.ghost ? ' gh' : ''}${N > 8 ? ' few' : ''}${N > 20 ? ' dense' : ''}${M > 1 ? ' multi' : ''}${spec.vals ? '' : ' nov'}" style="--ax:${ax.w.toFixed(0)}px;--rw:${rw.toFixed(0)}px;--n:${N}"><div class="ch-plot">${ax.h}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${L[0].col}" stop-opacity=".2"/><stop offset="1" style="stop-color:${L[0].col}" stop-opacity="0"/></linearGradient></defs>${paths}</svg><div class="ch-cw">${I.map(slot).join('')}${R ? R.h(Y) : ''}</div></div>${chXs(K, d, I)}</div>${d.grp ? '' : K.add('ca-c')}`;
}

/* ---------- varias columnas a la vez, y cifras clave ---------- */
const chPlan = h => /prev|plan|presup|budget|objetiv|meta|target|esperad|expected|estimad|estimate|anterior|previous|pasad|last year/.test(nrm(h));
/* las que se ven: las elegidas o, si no, las primeras con números; lo previsto va delante de lo real */
function chSeries(spec, head, nums, min) {
  const at = v => { const k = head.findIndex(h => nrm(h) === nrm(v)); return nums.includes(k) ? k : -1; };
  const L = [...new Set([spec.col, spec.col2, ...(spec.more || [])].filter(v => v && !/^(ninguno|none|-)$/i.test(v)).map(at).filter(k => k >= 0))];
  for (const k of nums) if (L.length < min && !L.includes(k)) L.push(k);
  if (L.length === 2 && chPlan(head[L[1]]) && !chPlan(head[L[0]])) L.reverse();
  return L;
}
/* filas y columnas con números de las que tiran «comparar» y «cifras» */
function chRows(n, i, spec, blank) {
  const { rows: R, tb } = chartSrc(n, i);
  if (!R || R.length < 2) return null;
  const head = R[0], li = chLab(R, spec), body = R.map((r, k) => ({ r, k })).slice(1).filter(({ r }) => (blank || (r[li] || '').trim()) && (spec.type === 'kpi' || !CH_TOT.test((r[li] || '').trim())));
  const nums = head.map((h, c) => c).filter(c => c !== li && (body.some(({ r }) => chNum(r[c]) != null && !isDateStr(r[c])) || ((blank || (!tb && spec.type === 'compare' && (head[c] || '').trim())) && !body.some(({ r }) => (r[c] || '').trim()))));
  return body.length && nums.length && (blank || nums.some(c => body.some(({ r }) => (r[c] || '').trim()))) ? { head, li, body, nums, own: !tb } : null;
}
const chNoData = (K, src) => chEmpty(K, src.link ? LX('Se dibujará solo cuando haya datos en la tabla.', 'It will draw itself once the table has data.') : LX('Toca aquí para poner los datos.', 'Click here to add the data.'));
function chKpis(n, i, spec, K, src) {
  const blank = K.act && (!src.tb || CHA.add), D = chRows(n, i, spec, blank);
  if (!D) return chNoData(K, src);
  const { head, li, body, nums } = D, none = /^(ninguno|none|-)$/i.test(spec.col2), C = chSeries({ ...spec, more: [] }, head, nums, 1), a = C[0], b = none ? -1 : C[1] ?? (spec.col2 ? -1 : nums.find(c => c !== a) ?? -1), un = (x, y) => (x.s || x.p ? x : y);
  return chCards(spec, K, body.slice(0, blank ? 99 : 8).map(({ r, k }) => {
    const v = chNum(r[a]), g = b >= 0 ? chNum(r[b]) : null, u = chUnit([r[a] || '']), w = b >= 0 ? chUnit([r[b] || '']) : {};
    return { l: (r[li] || '').trim(), v: v == null ? (r[a] || '').trim() : chFmt(v, un(u, w)), neg: v < 0, of: g != null ? chFmt(g, un(w, u)) : '', pc: g && v != null ? Math.max(0, Math.round((v / g) * 100)) : !g && u.s === ' %' ? Math.max(0, Math.min(100, v)) : null, r: k, kl: `c:${k}:${li}`, kv: `c:${k}:${a}`, kg: b >= 0 ? `c:${k}:${b}` : '' };
  }));
}
/* Lo mismo en dos o más columnas: previsto y real, ingresos y gastos, tres años… */
function chCmp(n, i, spec, blank) {
  const D = chRows(n, i, spec, blank);
  if (!D) return null;
  const { head, li, body, nums, own } = D, C = chSeries(spec, head, nums, own && !spec.col2 && spec.type !== 'line' ? Math.min(6, nums.length) : 2), M = C.length;
  if (M < 2) return null;
  const u = C.map(c => chUnit(body.map(({ r }) => r[c] || ''))).find(x => x.s || x.p) || {}, days = body.map(({ r }) => (isDateStr(r[li]) ? parseDateStr(r[li]) : null)), dated = body.length > 1 && days.every(Boolean), yr = dated && chYrs(days);
  let I = body.map(({ r, k }, j) => ({ label: dated ? chDay(days[j], yr) : (r[li] || '').trim(), d: days[j], vs: C.map(c => chNum(r[c]) || 0), ns: C.map(c => !(r[c] || '').trim()), r: k }));
  const time = I.length > 2 && I.filter(x => x.d || TIMEY(x.label)).length >= I.length * 0.8;
  if (!blank && dated) I.sort((a, b) => a.d - b.d);
  if (!blank && spec.sort) I.sort((x, y) => (spec.sort === 'desc' ? y.vs[M - 1] - x.vs[M - 1] : x.vs[M - 1] - y.vs[M - 1]));
  const pick = k => (k ? chCol(spec.pal, k - 1, 8) : null), plan = M === 2 && chPlan(head[C[0]]), lines = spec.type === 'line' || (time && I.length > 12), more = !blank && !lines && I.length > 12 ? I.length - 12 : 0, full = I;
  const S = C.map((c, j) => ({ c, name: head[c], col: pick(spec.cols[head[c]]) || (plan ? (j ? pick(spec.cols['*']) || chCol(spec.pal, 0, 4) : /^(kerno|sobrios)$/.test(spec.pal) ? 'var(--ch0)' : chCol(spec.pal, 2, 4)) : chCol(spec.pal, j, Math.max(3, M))) }));
  I = I.slice(0, more ? 12 : 120);
  // el total de la segunda frente a la primera, si tiene sentido sumarlas
  const t = C.map((c, j) => full.reduce((a, x) => a + x.vs[j], 0)), df = t[1] - t[0], F = v => chFmt(v, u), sum = M > 2 || u.s === ' %' || chMean(u, head[C[1]]) || C.some((c, j) => full.every(x => x.ns[j])) ? {} : { n: F(t[1]), s: `${esc(head[C[1]])} · ` + (!df ? LX(`igual que ${esc(head[C[0]])}`, `same as ${esc(head[C[0]])}`) : `<em class="${!plan ? '' : df > 0 ? 'dn' : 'up'}">${F(Math.abs(df))}</em> ${df > 0 ? LX('más que', 'more than') : LX('menos que', 'less than')} ${esc(head[C[0]])}`) };
  return { I, S, M, u, F, li, own, plan, lines, more, sum, auto: M === 2 ? LX(`${S[0].name} y ${S[1].name}`, `${S[0].name} and ${S[1].name}`) : '' };
}
function chCompare(n, i, spec, K, src) {
  const D = chCmp(n, i, spec, K.act && (!src.tb || CHA.add));
  if (!D) return spec.type === 'line' ? '' : chNoData(K, src);
  const { I, S, M, u, F, li, own, plan, more } = D, sg = v => (v > 0 ? '+' : '') + F(v), cls = v => (!v || !plan ? '' : v > 0 ? 'dn' : 'up');
  const lg = `<div class="ch-lg">${S.map(s => `<span data-ser="${s.c}"><button class="ch-sw" tabindex="-1" data-csw="h" data-lab="${esc(s.name)}" aria-label="${LX('Color de', 'Colour of')} ${esc(s.name)}"><i style="background:${s.col}"></i></button>${K.cell(own ? `c:0:${s.c}` : '', s.name, { cls: 'ch-l', ph: LX('Nombre', 'Name') })}${K.act && own && M > 2 ? `<button class="ch-del" data-cdc="${s.c}" tabindex="-1" aria-label="${LX('Quitar', 'Remove')}" title="${LX('Quitar', 'Remove')}">${IC.x}</button>` : ''}</span>`).join('')}${K.act && own && M < 6 ? `<button class="ch-add ca-s" data-cser>${sv('<path d="M12 5v14M5 12h14"/>', 14)}<span>${LX('Otra serie', 'Another series')}</span></button>` : ''}${more ? `<small>${LX(`se ven 12 de ${more + 12}`, `showing 12 of ${more + 12}`)}</small>` : ''}</div>`;
  const top = { auto: D.auto, ...D.sum, lg };
  if (D.lines) return K.card('ch-line', top, chLines(n.id + i, spec, K, { I, S, unit: u, kind: 'num', li, ghost: false }));
  const V = I.flatMap(x => x.vs), FC = chShort(V, u), lo = Math.min(0, ...V), hi = Math.max(1e-9, ...V), Y = v => (1 - (v - lo) / (hi - lo || 1)) * 100;
  const tip = x => chTipM(x.label, S.map((s, j) => [s.name, F(x.vs[j]), s.col]), M > 2 || x.vs[0] === x.vs[1] ? '' : sg(x.vs[1] - x.vs[0]));
  const cols = I.map((x, k) => `<div class="ch-c" data-k="${k}"${tip(x)}><div class="ch-gp">${S.map((s, j) => `<span data-cek="c:${x.r}:${s.c}"><i class="${x.vs[j] < 0 ? 'neg' : ''}" style="top:${Y(Math.max(x.vs[j], 0)).toFixed(2)}%;bottom:${(100 - Y(Math.min(0, x.vs[j]))).toFixed(2)}%;background:${s.col}"></i></span>`).join('')}</div></div>`).join('');
  const names = I.map((x, k) => {
    const dv = x.vs[1] - x.vs[0], vals = S.map((s, j) => K.cell(`c:${x.r}:${s.c}`, x.ns[j] ? '' : FC(x.vs[j]), { cls: 'ch-v', tag: 'b', ph: '0', at: ` style="--c:${s.col}"` })).join('');
    return `<div data-k="${k}">${K.cell(`c:${x.r}:${li}`, x.label, { cls: 'ch-l', ph: LX('Nombre', 'Name') })}${K.act ? `<span class="ch-ab">${vals}</span>` : spec.vals && M === 2 && !x.ns[0] && !x.ns[1] ? `<small class="${cls(dv)}">${dv ? sg(dv) : '='}</small>` : ''}${K.del(x.r)}</div>`;
  }).join('');
  return K.card('ch-cmp', top, `<div class="ch-pw${lo < 0 ? ' dn' : ''}" style="--m:${M}"><div class="ch-plot"><div class="ch-cw"><i class="ch-z" style="top:${Y(0).toFixed(2)}%"></i>${cols}</div></div><div class="ch-x">${names}</div></div>${K.add('ca-c')}`);
}
/* cifras: sin cajas, separadas por una línea fina */
function chCards(spec, K, L) {
  const c = spec.cols['*'] ? chCol(spec.pal, spec.cols['*'] - 1, 8) : chCol(spec.pal, 0, 1);
  // tres cifras cortas van en una sola fila también en el móvil
  const k3 = !K.act && L.length === 3 && L.reduce((s, x) => s + Math.max(String(x.l).length * 6.9, String(x.v).length * 13, x.of ? (String(x.of).length + 9) * 6.9 : 0) + 30, 0) < 336;
  return K.card('ch-kpi', { auto: K.act ? '' : tr('Cifras clave') }, `<div class="ch-kg${k3 ? ' ch-k3' : ''}">${L.map((x, k) => `<div class="ch-kc" data-k="${k}">${K.cell(x.kl, x.l, { cls: 'ch-kl', ph: LX('Nombre', 'Name') })}${K.cell(x.kv, x.v, { cls: 'ch-kv' + (x.neg ? ' neg' : ''), tag: 'b', ph: '0' })}${x.of || (K.act && x.kg) ? `<span class="ch-ks">${tr('de')} ${K.cell(x.kg, x.of, { cls: 'ch-g', ph: LX('objetivo', 'target') })}${x.pc != null && x.of ? `<em>${chPc(x.pc)}</em>` : ''}</span>` : K.act && x.r != null ? `<button class="ch-tg" data-cgoal="${x.r}">+ ${LX('Objetivo', 'Target')}</button>` : ''}${x.pc != null ? `<div class="ch-kb" style="--c:${x.over ? 'var(--dng)' : c}"><i style="width:${Math.min(100, x.pc)}%"></i></div>` : ''}${K.del(x.r)}</div>`).join('')}${K.add('ca-k', LX('Añadir cifra', 'Add a figure'))}</div>`);
}
function chFigs(n, spec, K) {
  return chCards(spec, { ...K, add: () => '' }, figList(n, spec).map(x => {
    const g = x.g && x.g.v != null ? x.g : null, ok = x.v != null && isFinite(x.v);
    return { l: x.l, v: figFmt(x), neg: ok && x.v < 0, of: g ? figFmt(g) : '', pc: g && g.v && ok ? Math.max(0, Math.round((x.v / g.v) * 100)) : !g && ok && x.u === '%' ? Math.max(0, Math.min(100, Math.round(x.v))) : null, over: g && ok && g.v > 0 && x.v > g.v && /gasta|gastos|spen|expens/i.test(nrm(x.l)) };
  }));
}

/* progreso: un tramo por tarea */
function chProgress(n, spec, K) {
  const L = progTasks(n, spec), own = spec.src === 'own', V = own && K.act ? L : L.filter(x => x.t.trim()), all = V.filter(x => x.t.trim()).length, done = V.filter(x => x.done && x.t.trim()).length, pc = all ? Math.round((done / all) * 100) : 0, c = spec.cols['*'] ? chCol(spec.pal, spec.cols['*'] - 1, 8) : chCol(spec.pal, 0, 1);
  const say = !all ? (own ? LX('Añade la primera tarea', 'Add the first task') : spec.src === 'sec' ? tr('No hay tareas en ese apartado') : spec.src === 'tbl' ? LX('Añade filas a la tabla', 'Add rows to the table') : tr('Añade tareas a esta nota')) : done === all ? LX('todo hecho', 'all done') : LX(`${done} de ${all} · ${all - done === 1 ? 'falta 1' : `faltan ${all - done}`}`, `${done} of ${all} · ${all - done} to go`);
  const seg = all && all <= 24, max = K.act ? 999 : 12, show = V.slice(0, max);
  const list = own && (all || K.act) ? `<ul class="ch-tl">${show.map(x => `<li><button class="ch-tk${x.done ? ' on' : ''}" data-pt="${x.k}" role="checkbox" aria-checked="${x.done}">${x.done ? sv('<path d="M5 12.5l4.2 4L19 7"/>', 12) : ''}</button>${K.cell(`k:${x.k}`, x.t ? inline(x.t) : '', { cls: 'ch-tt' + (x.done ? ' done' : ''), html: 1, ph: LX('Escribe una tarea', 'Write a task') })}${K.act ? `<button class="ch-del" data-cdt="${x.k}" tabindex="-1" aria-label="${LX('Quitar', 'Remove')}" title="${LX('Quitar', 'Remove')}">${IC.x}</button>` : ''}</li>`).join('')}${V.length > max ? `<li class="ch-more">+ ${V.length - max} ${tr('más')}</li>` : ''}</ul>${K.add('ca-r', tr('Añadir tarea'))}` : '';
  return K.card('ch-prog', { auto: spec.src === 'sec' ? spec.sec : tr('Progreso'), n: all ? chPc(pc) : '', s: say }, `<div class="ch-bar${seg ? ' ch-sg' : ''}" style="--c:${c}" role="progressbar" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100">${seg ? Array.from({ length: all }, (_, k) => `<i class="${k < done ? 'on' : ''}"></i>`).join('') : `<i class="on" style="width:${pc}%"></i>`}</div>${list}`);
}

/* ---------- que quepa todo ---------- */
/* Los nombres y los datos se miden una vez puestos: si no caben, se saltan algunos en vez de pisarse o cortarse. */
const chTW = (() => { let x; const M = new Map(); return (t, f) => { const k = f + t; let w = M.get(k); if (w == null) { if (!x) x = document.createElement('canvas').getContext('2d'); if (M.size > 3000) M.clear(); x.font = f; w = x.measureText(t).width; M.set(k, w); } return w; }; })();
const chFont = e => { const s = getComputedStyle(e); return `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; };
function chFit(el) {
  const P = el.querySelector('.ch-pw'), W = el.clientWidth;
  if (!P || !W) return;
  const X = [...P.querySelectorAll('.ch-x>div')], N = X.length;
  if (!N) return;
  const val = [...P.querySelectorAll('.ch-cw .ch-v')];
  if (val.length && !P.classList.contains('nov') && !P.classList.contains('multi') && N <= 14) {
    const f = chFont(val[0]), need = Math.max(...val.map(v => chTW(v.textContent, f))), slot = (P.clientWidth - (parseFloat(P.style.getPropertyValue('--rw')) || 0)) / N;
    P.classList.toggle('few', el.classList.contains('ch-line') ? N > 8 || need + 10 > slot : need + 6 > slot);
  }
  const L = X.map(x => x.querySelector('.ch-l')), f = chFont(L[0]), w = L.map(x => chTW(x.textContent, f)), slot = X[0].parentElement.clientWidth / N, mx = Math.max(...w);
  const words = L.every(x => !TIMEY(x.textContent)) && N <= 8, wrap = mx > slot - 8 && words, st = !wrap && mx > slot - 8 ? Math.ceil((mx + 12) / slot) : 1;
  X[0].parentElement.classList.toggle('wrap', wrap);
  X.forEach((x, k) => { x.classList.toggle('off', st > 1 && (N - 1 - k) % st !== 0); x.classList.toggle('e', k === N - 1 && !wrap && w[k] > slot); });
  const sm = X.map(x => x.querySelector('small')).filter(Boolean), end = val.at(-1);
  if (sm.length) { const g = chFont(sm[0]); P.classList.toggle('nos', Math.max(...sm.map(x => chTW(x.textContent, g))) > slot - 4); }
  if (!end || P.classList.contains('multi')) return;
  // el último dato puede asomar por la derecha: se arrima al borde o, si hay sitio para el objetivo, se apoya en su columna
  const rw = parseFloat(P.style.getPropertyValue('--rw')) || 0, over = chTW(end.textContent, chFont(end)) > slot + 4;
  end.classList.toggle('e', over && !rw);
  end.classList.toggle('s', over && !!rw);
  // con pocos datos escritos, los que se pisarían no se escriben: manda el más alto
  val.forEach(v => v.classList.remove('hid'));
  if (!P.classList.contains('few')) return;
  const H = P.querySelector('.ch-cw').clientHeight, vf = chFont(end), box = v => {
    const k = +v.parentElement.dataset.k, tw = chTW(v.textContent, vf), x = slot * (k + 0.5), l = v.classList.contains('e') ? slot * N - tw : v.classList.contains('s') ? slot * k : x - tw / 2, b = v.style.bottom ? H * (1 - parseFloat(v.style.bottom) / 100) - 7 : H * (parseFloat(v.style.top) / 100) + 26;
    return { v, l, r: l + tw, t: b - 18, b };
  }, seen = [];
  val.filter(v => v.parentElement.classList.contains('hi')).map(box).sort((a, b) => a.t - b.t).forEach(q => { if (seen.some(z => q.l < z.r + 6 && z.l < q.r + 6 && q.t < z.b && z.t < q.b)) q.v.classList.add('hid'); else seen.push(q); });
}
const chFitAll = root => (root || document).querySelectorAll('.chart').forEach(chFit);
{ let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => chFitAll(), 120); }); }

/* ---------- al pasar por encima ---------- */
{
  let tip;
  const off = () => { if (tip) tip.hidden = true; };
  document.addEventListener('mouseover', e => {
    const t = e.target.closest?.('.chart [data-k]'), ch = t?.closest('.chart');
    document.querySelectorAll('.chart.hl').forEach(c => { if (c !== ch) { c.classList.remove('hl'); chCenter(c); } });
    if (!t || !ch) return off();
    ch.classList.add('hl');
    ch.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x.dataset.k === t.dataset.k));
    chCenter(ch, t.dataset.k);
    const s = t.dataset.tv ? t : ch.querySelector(`[data-k="${t.dataset.k}"][data-tv]`);
    if (!s || (ch.classList.contains('cha') && (!s.closest('.multi') || CHA?.inp)) || matchMedia('(hover:none)').matches) return off();
    if (!tip) { tip = document.createElement('div'); tip.className = 'ch-tip'; document.body.append(tip); }
    const D = s.dataset, em = D.ts ? `<em>${esc(D.ts)}</em>` : '';
    tip.classList.toggle('m', !!D.tr);
    tip.innerHTML = D.tr ? `<div><strong>${esc(D.tl)}</strong>${em}</div>${JSON.parse(D.tr).map(([n, v, c]) => `<p><i style="background:${esc(c)}"></i><span>${esc(n)}</span><b>${esc(v)}</b></p>`).join('')}` : `<i style="background:${esc(D.tc || 'none')}"></i><b>${esc(D.tv)}</b><span>${esc(D.tl)}</span>${em}`;
    tip.hidden = false;
  });
  document.addEventListener('mousemove', e => { if (tip && !tip.hidden) { tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY - tip.offsetHeight - 12 < 4 ? e.clientY + 18 : e.clientY - tip.offsetHeight - 12) + 'px'; } }, { passive: true });
  document.addEventListener('scroll', off, true);
  document.addEventListener('mousedown', off, true);
}
/* el centro del anillo cuenta la porción por la que se pasa; al salir, la mayor */
function chCenter(ch, k) {
  const c = ch.querySelector('.ch-dc');
  if (!c || !c.firstElementChild) return;
  if (c._t == null) c._t = [c.children[0].textContent, c.children[1].textContent];
  const s = k != null && ch.querySelector(`svg [data-k="${k}"]`), [a, b] = s ? [s.dataset.ts, s.dataset.tl] : c._t;
  c.children[0].textContent = a; c.children[1].textContent = b;
  if (!s) c._t = null;
}
