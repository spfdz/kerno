/* ---------- tablas que calculan solas ---------- */
/* Cada columna puede llevar datos extra en b.cx, en el mismo orden que b.ct:
     cf   cálculo   {op, t, v, k, w, a, b, …}
     op   opciones de una lista o un estado
     def  valor con el que nace una fila nueva («hoy» o un texto)
   El resultado se guarda como texto normal en la tabla: se exporta, se busca y se dibuja igual que lo demás. */
const LX = (es, en) => (LANG === 'en' ? en : es);
const cxOf = (b, c) => (Array.isArray(b?.cx) && b.cx[c]) || {};
function setCx(b, c, o) {
  const x = Array.isArray(b.cx) ? b.cx.slice() : [];
  while (x.length <= c) x.push(null);
  const v = { ...(x[c] || {}), ...o };
  for (const k in v) if (v[k] == null) delete v[k];
  x[c] = Object.keys(v).length ? v : null;
  while (x.length && !x.at(-1)) x.pop();
  if (x.length) b.cx = x;
  else delete b.cx;
}
const ckey = s => nrm(stripInline(String(s ?? ''))).trim();
const colAt = (rows, h) => (h == null ? -1 : rows[0].findIndex(x => ckey(x) === ckey(h)));
const isDoneV = v => chSem(v) === '#2bb673';

/* moneda según dónde está la persona: la app en inglés puede usarse en España */
function CUR() {
  if (S?.settings?.cur) return S.settings.cur;
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  if (tz === 'Europe/London') return '£';
  if (/^(Europe|Atlantic\/(Canary|Madeira|Azores)|Africa\/Ceuta)/.test(tz)) return '€';
  return /^(America|US|Pacific|Australia)/.test(tz) || LANG === 'en' ? '$' : '€';
}
function fmtN(v, max = 2, min = 0) {
  const o = { maximumFractionDigits: max, minimumFractionDigits: min };
  try { return new Intl.NumberFormat(LOC(), { ...o, useGrouping: 'always' }).format(v); } catch (_) { return v.toLocaleString(LOC(), o); }
}
const fmtMoney = (v, u = CUR()) => { const m = Math.abs(v % 1) > 0.004 && Math.abs(v % 1) < 0.996 ? 2 : 0; return /^[$£]$/.test(u) ? (v < 0 ? '-' : '') + u + fmtN(Math.abs(v), m, m) : fmtN(v, m, m) + ' ' + u; };
const fmtPct = v => fmtN(v, 0) + (LANG === 'en' ? '%' : ' %');
const unitOf = s => (String(s).match(/[€$£]/) || [''])[0];
const fmtBy = (v, f, u) => (v == null || !isFinite(v) ? '' : f === 'money' ? fmtMoney(v, u || CUR()) : f === 'pct' ? fmtPct(v) : fmtN(v, f === 'n1' ? 1 : 2));

/* datos de una tabla listos para calcular, con caché por texto */
const TBC = new WeakMap();
function tblData(b) {
  const h = TBC.get(b);
  if (h && h.x === b.text && h.c === b.ct) return h.v;
  const rows = parseTable(b.text), ct = colTypes(b, rows), v = { rows, ct };
  TBC.set(b, { x: b.text, c: b.ct, v });
  return v;
}
const dataRows = rows => rows.slice(1).filter(r => !TOTR(r));
const tblRefs = (n, t) => [].concat(t || []).map(x => linkedTbl(n, x)).filter(Boolean);
/* ¿está hecha la fila? por su estado o por su casilla; undefined si la tabla no lleva ni una cosa ni otra */
function rowDone(rows, ct, r) {
  const s = ct.indexOf('status');
  if (s >= 0 && !rows.slice(1).every(x => /^(alta|media|baja|high|medium|low|)$/.test(ckey(x[s])))) return isDoneV(rows[r][s]);
  const c = ct.indexOf('check');
  return c >= 0 ? checkOn(rows[r][c]) : undefined;
}
const colMoney = (d, c) => c >= 0 && (d.ct[c] === 'money' || dataRows(d.rows).some(r => unitOf(r[c])));

/* un cálculo para una fila: {v, f, u} · undefined = no se puede calcular (se deja lo que había) */
function calcCell(n, b, rows, ct, r, cf) {
  const row = rows[r], key = ckey(row[0]);
  if (!key) return { v: null };
  if (['sum', 'avg', 'count', 'done', 'wavg', 'need', 'last'].includes(cf.op)) {
    const T = tblRefs(n, cf.t);
    if (!T.length) return undefined;
    const L = [];
    let money = false, u = '';
    for (const t of T) {
      const d = tblData(t), v = colAt(d.rows, cf.v), k = cf.k ? colAt(d.rows, cf.k) : 0, w = cf.w ? colAt(d.rows, cf.w) : -1;
      if ((cf.v && v < 0) || k < 0) continue;
      if (colMoney(d, v)) money = true;
      d.rows.forEach((x, i) => {
        if (!i || TOTR(x) || ckey(x[k]) !== key) return;
        u = u || unitOf(x[v]);
        L.push({ v: v >= 0 ? chNum(x[v]) : null, w: w >= 0 ? chNum(x[w]) : 1, d: rowDone(d.rows, d.ct, i) });
      });
    }
    const f = cf.f || (money ? 'money' : 'num'), N = L.filter(x => x.v != null), W = N.filter(x => x.w != null);
    const sw = W.reduce((a, x) => a + x.w, 0), sv = W.reduce((a, x) => a + x.v * x.w, 0);
    if (cf.op === 'count') return { v: L.length, f: 'num' };
    if (cf.op === 'done') return { v: L.filter(x => x.d).length, f: 'num' };
    if (cf.op === 'sum') return { v: N.reduce((a, x) => a + x.v, 0), f, u };
    if (cf.op === 'last') return { v: N.at(-1)?.v ?? null, f, u };
    if (cf.op === 'avg') return { v: N.length ? N.reduce((a, x) => a + x.v, 0) / N.length : null, f: money ? 'money' : 'n1', u };
    if (cf.op === 'wavg') return { v: sw ? sv / sw : null, f: 'n1' };
    // nota media que hace falta en lo que queda para llegar al objetivo
    const left = 100 - sw, goal = +cf.g || 5, need = left > 0.01 ? (goal * 100 - sv) / left : null;
    if (need == null) return { v: null, s: sv / 100 >= goal - 1e-9 ? '✓' : '—' };
    if (need <= 0) return { v: null, s: '✓' };
    return { v: need, f: 'n1', bad: need > (+cf.m || 10) };
  }
  const A = colAt(rows, cf.a), B = colAt(rows, cf.b), num = c => (c >= 0 ? chNum(row[c]) : null);
  const money = A >= 0 && (ct[A] === 'money' || !!unitOf(row[A]));
  const chk = ct.map((t, c) => (t === 'check' ? c : -1)).filter(c => c >= 0);
  switch (cf.op) {
    case 'ticks': return { v: chk.filter(c => checkOn(row[c])).length, f: 'num' };
    case 'tickp': if (B >= 0) return { v: num(B) ? (chk.filter(c => checkOn(row[c])).length / num(B)) * 100 : null, f: 'pct' };
      return { v: chk.length ? (chk.filter(c => checkOn(row[c])).length / chk.length) * 100 : null, f: 'pct' };
    case 'share': {
      if (A < 0) return undefined;
      const R = dataRows(rows).filter(x => ckey(x[0]));
      return { v: R.reduce((a, x) => a + (chNum(x[A]) || 0), 0) / (R.length || 1), f: colMoney({ rows, ct }, A) ? 'money' : 'num', u: unitOf(row[A]) };
    }
    case 'pct': return A < 0 || B < 0 ? undefined : { v: num(B) ? ((num(A) || 0) / num(B)) * 100 : null, f: 'pct' };
    case 'mul': return A < 0 || B < 0 ? undefined : { v: num(A) == null || num(B) == null ? null : num(A) * num(B), f: money || ct[B] === 'money' ? 'money' : 'num', u: unitOf(row[A]) || unitOf(row[B]) };
    case 'add':
    case 'sub': return A < 0 || B < 0 ? undefined : { v: num(A) == null && num(B) == null ? null : (num(A) || 0) + (cf.op === 'sub' ? -1 : 1) * (num(B) || 0), f: money || ct[B] === 'money' ? 'money' : 'num', u: unitOf(row[A]) || unitOf(row[B]) };
  }
  return undefined;
}
const hasCalc = b => Array.isArray(b?.cx) && b.cx.some(x => x?.cf);
const CALCD = new Set(); // tablas que hay que volver a dibujar
function syncCalcs(n) {
  const L = n.blocks.filter(b => isTbl(b) && hasCalc(b));
  if (!L.length) return;
  // las referencias «tabla 2» se guardan como identificador, así aguantan que se muevan las tablas
  for (const b of L) b.cx = b.cx.map(x => (x?.cf?.t ? { ...x, cf: { ...x.cf, t: [].concat(x.cf.t).map(t => linkedTbl(n, t)?.id || t) } } : x));
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (const b of L) {
      const { rows, ct } = tblData(b), R = rows.map(r => r.slice());
      let ch = false;
      // de izquierda a derecha: una columna puede usar la de al lado
      b.cx.forEach((x, c) => {
        if (!x?.cf || c >= R[0].length) return;
        for (let r = 1; r < R.length; r++) {
          if (TOTR(R[r])) continue;
          const o = calcCell(n, b, R, ct, r, x.cf);
          if (!o) continue;
          const t = o.s ?? fmtBy(o.v, o.f, o.u);
          if (R[r][c] !== t) { R[r][c] = t; ch = true; }
        }
      });
      if (ch) { b.text = tableToMd(R); CALCD.add(b.id); moved = true; }
    }
    if (!moved) break;
  }
}
function redrawTbl(b) {
  const el = blockEl(b.id);
  if (!el || editing === b.id) return;
  const w = el.querySelector('.tblw');
  if (w) {
    const x = w.querySelector('.tbl')?.scrollLeft || 0;
    w.outerHTML = tableHTML(b.text, b);
    if (x) el.querySelector('.tbl').scrollLeft = x;
    if (LANG === 'en' && typeof trNode === 'function') trNode(el);
  }
}
function refreshTables() {
  const n = S.notes[cur];
  if (!n || !CALCD.size) return;
  for (const b of n.blocks) if (CALCD.has(b.id)) redrawTbl(b);
  CALCD.clear();
}
/* si se cambia el nombre de una columna, los cálculos y gráficos que la usan la siguen */
function renameCol(n, b, a, z) {
  if (!a.trim() || !z.trim() || a === z) return;
  const same = x => x != null && ckey(x) === ckey(a);
  for (const t of n.blocks) {
    if (isTbl(t) && hasCalc(t))
      t.cx = t.cx.map(x => {
        if (!x?.cf) return x;
        const cf = { ...x.cf }, own = t === b;
        if ([].concat(cf.t || []).includes(b.id)) for (const k of ['v', 'k', 'w']) if (same(cf[k])) cf[k] = z;
        if (own) for (const k of ['a', 'b']) if (same(cf[k])) cf[k] = z;
        return { ...x, cf };
      });
    else if (CHRE.test(t.text) && t.text.includes(b.id))
      t.text = t.text.split('\n').map(l => {
        if (/^(cifra|figure):/i.test(l)) return l.includes(b.id) ? l.replace(/«([^»]+)»(?=[^«]*$|[^«]*«)/g, (m, x) => (same(x) ? `«${z}»` : m)) : l;
        const m = l.match(/^(columna|column|etiquetas|labels|comparar con|compare with|objetivo|target): (.*)$/i);
        return m && same(m[2]) ? `${m[1]}: ${z}` : l;
      }).join('\n');
  }
}

/* ---------- cifras que se calculan: «cifra: Gastos = suma «Importe» de tabla 2 ; objetivo 1500» ---------- */
const FREF = '(?:(?:tabla|table)\\s*\\d+|[\\w-]+)', FREFS = `${FREF}(?:\\s*&\\s*${FREF})*`;
const FAGG = new RegExp(`^(suma|sum|media|average|avg|contar|count|max|min|filas|rows|marcas|ticks)(?:\\s+«([^»]*)»)?\\s+(?:de|from)\\s+(${FREFS})(?:\\s+(?:donde|where)\\s+«([^»]+)»\\s*(=|≠)\\s*(.*))?$`, 'i');
function figTokens(e) {
  const out = [];
  let q = 0, last = 0;
  for (let i = 0; i < e.length; i++) {
    if (e[i] === '«') q++;
    else if (e[i] === '»') q--;
    else if (!q && /[-+*/%]/.test(e[i]) && e[i - 1] === ' ' && e[i + 1] === ' ') { out.push(e.slice(last, i).trim(), e[i]); last = i + 1; }
  }
  out.push(e.slice(last).trim());
  return out;
}
function figTerm(n, s, figs) {
  let m;
  if ((m = s.match(/^«([^»]+)»$/))) { const f = figs.get(ckey(m[1])); return f ? { v: f.v, u: f.u } : { v: null }; }
  if ((m = s.match(/^(?:d[ií]as hasta|days until)\s+(\d{4}-\d{2}-\d{2})$/i))) return { v: Math.round((+startOf(new Date(m[1] + 'T00:00')) - +startOf(Date.now())) / DAY), u: '', k: 'days' };
  if ((m = s.match(FAGG))) {
    const op = nrm(m[1]), T = tblRefs(n, m[3].split('&').map(x => x.trim()));
    if (!T.length) return { v: null };
    const vals = [];
    let rowsN = 0, tk = 0, tkAll = 0, u = '', money = false;
    for (const t of T) {
      const d = tblData(t), c = m[2] ? colAt(d.rows, m[2]) : -1, w = m[4] ? colAt(d.rows, m[4]) : -1, want = m[6] ? m[6].split('|').map(ckey) : [''];
      if (colMoney(d, c)) money = true;
      dataRows(d.rows).forEach(r => {
        if (!r.some(x => x.trim())) return;
        if (m[4]) { const x = w < 0 ? '' : d.ct[w] === 'check' ? (checkOn(r[w]) ? '✓' : '') : ckey(r[w]); if (want.includes(x) !== (m[5] === '=')) return; }
        rowsN++;
        d.ct.forEach((y, i) => { if (y === 'check') { tkAll++; if (checkOn(r[i])) tk++; } });
        if (c >= 0) { const x = chNum(r[c]); if (x != null) { vals.push(x); u = u || unitOf(r[c]) || (/%\s*$/.test(r[c]) ? '%' : ''); } }
      });
    }
    u = u || (money ? CUR() : '');
    const sum = vals.reduce((a, x) => a + x, 0);
    if (/^(filas|rows|contar|count)$/.test(op)) return { v: m[2] ? vals.length : rowsN, u: '' };
    if (/^(marcas|ticks)$/.test(op)) return { v: tk, u: '' };
    if (/^(suma|sum)$/.test(op)) return { v: sum, u };
    if (!vals.length) return { v: null, u };
    if (op === 'max') return { v: Math.max(...vals), u };
    if (op === 'min') return { v: Math.min(...vals), u };
    return { v: sum / vals.length, u, k: 'avg' };
  }
  const x = chNum(s);
  return { v: x, u: unitOf(s) || (/%/.test(s) ? '%' : '') };
}
function figEval(n, e, figs) {
  const T = figTokens(e);
  let a = figTerm(n, T[0], figs);
  for (let i = 1; i < T.length; i += 2) {
    const b = figTerm(n, T[i + 1], figs), op = T[i];
    if (op === '%') a = { v: b.v ? ((a.v || 0) / b.v) * 100 : null, u: '%' };
    else if (op === '/') a = { v: b.v ? (a.v || 0) / b.v : null, u: a.u };
    else a = { v: a.v == null && b.v == null ? null : op === '*' ? (a.v || 0) * (b.v || 0) : (a.v || 0) + (op === '-' ? -1 : 1) * (b.v || 0), u: a.u || b.u };
  }
  return a;
}
const figFmt = x => (x.v == null || !isFinite(x.v) ? '—' : /[€$£]/.test(x.u || '') ? fmtMoney(x.v, x.u) : x.u === '%' ? fmtPct(x.v) : fmtN(x.v, x.k === 'avg' ? 1 : 2));
function figList(n, spec) {
  const M = new Map();
  return spec.figs.map(f => {
    const x = figEval(n, f.e, M), g = f.g ? figEval(n, f.g, M) : null;
    if (g && !g.u) g.u = x.u;
    if (g && !x.u) x.u = g.u;
    const o = { l: f.l, ...x, g };
    M.set(ckey(f.l), o);
    return o;
  });
}
/* todas las cifras de una nota, para el historial de cada periodo */
function noteFigs(n) {
  const M = new Map();
  for (const b of n.blocks) if (CHRE.test(b.text)) { const s = chartSpec(parseCode(b.text).body); if (s.type === 'kpi' && s.figs?.length) for (const f of figList(n, s)) M.set(ckey(f.l), f); }
  return M;
}
/* cambia identificador ↔ «tabla 2» en las líneas de un gráfico que apuntan a tablas */
function mapRefs(text, fn) {
  return text.split('\n').map(l => {
    const m = l.match(/^((?:fuente|source): (?:tabla|table): )(.+)$/i);
    if (m) return m[1] + fn(m[2].trim());
    if (!/^(cifra|figure):/i.test(l)) return l;
    return l.replace(new RegExp(`( (?:de|from) )(${FREFS})(?=\\s*(?:$|;| donde | where | [-+*/%] ))`, 'gi'), (x, a, r) => a + r.split('&').map(y => fn(y.trim())).join(' & '));
  }).join('\n');
}

/* ---------- opciones de listas y estados ---------- */
/* Si otra tabla suma por esta columna, sus filas son las opciones: las categorías del presupuesto salen al apuntar un gasto. */
function relatedKeys(n, b, h) {
  const out = [];
  if (!n || !b) return out;
  const at = n.blocks.filter(isTbl).indexOf(b) + 1, mine = t => t === b.id || new RegExp(`^(tabla|table)\\s*${at}$`, 'i').test(t);
  for (const t of n.blocks) if (isTbl(t) && hasCalc(t)) for (const x of t.cx) if (x?.cf?.k && [].concat(x.cf.t || []).some(mine) && ckey(x.cf.k) === ckey(h)) { dataRows(tblData(t).rows).forEach(r => { const v = stripInline(r[0] || '').trim(); if (v && !out.some(y => ckey(y) === ckey(v))) out.push(v); }); break; }
  return out;
}
function listOptions(n, b, rows, c) {
  const op = cxOf(b, c).op || [], out = [], put = v => { v = String(v || '').trim(); if (v && !out.some(x => ckey(x) === ckey(v))) out.push(v); };
  op.forEach(put);
  relatedKeys(n, b, rows[0][c]).forEach(put);
  rows.slice(1).forEach(r => put(r[c]));
  return out;
}

/* ---------- filas nuevas ---------- */
function newRow(b, rows, ct) {
  return rows[0].map((h, c) => { const d = cxOf(b, c).def; return d === 'hoy' ? fmtDateStr(new Date()) : d ? String(d) : ''; });
}
const rowEmpty = (b, r) => r.every((x, c) => !x.trim() || cxOf(b, c).cf || cxOf(b, c).def);

/* ---------- fechas de las tablas en «Hoy» y en el calendario ---------- */
/* b.ag = 1 siempre, 0 nunca. Sin decir nada, entran las tablas con fecha y estado (o casilla), solo de hoy en adelante. */
const agendaOn = (b, ct) => (b.ag != null ? !!b.ag : ct.includes('date') && (ct.includes('status') || ct.includes('check')));
function tblItems(n, b, i) {
  const { rows, ct } = tblData(b);
  if (rows.length < 2 || !ct.includes('date') || !agendaOn(b, ct)) return [];
  const dc = ct.indexOf('date'), lc = Math.max(0, ct.findIndex((t, c) => c !== dc && (t === 'text' || t === 'select'))), t0 = +startOf(Date.now()), out = [];
  let sec = '';
  for (let j = i - 1; j > 0; j--) { const m = n.blocks[j].text.match(/^#{1,3} (.+)/); if (m || n.blocks[j].toggle) { sec = stripInline(m ? m[1] : n.blocks[j].text); break; } }
  const amtC = ct.indexOf('money');
  rows.forEach((r, k) => {
    if (!k || TOTR(r)) return;
    const d = parseDateStr(r[dc]), text = stripInline(r[lc] || '').trim();
    if (!d || !text) return;
    const done = rowDone(rows, ct, k), at = +startOf(d), tm = r.map(x => x.trim()).find(x => /^([01]?\d|2[0-3]):[0-5]\d$/.test(x));
    if (b.ag == null && at < t0) return;
    out.push({ n: n.id, b: b.id, r: k, k: done === undefined ? 'event' : 'task', d: at, t: tm ? tm.padStart(5, '0') : null, amt: amtC >= 0 && r[amtC].trim() ? r[amtC].trim() : null, text, clean: text, done: !!done, sec, tbl: 1, explicit: 1 });
  });
  return out;
}
/* marcar como hecha una fila desde «Hoy»; devuelve cómo deshacerlo */
function toggleRow(nid, bid, r) {
  const n = S.notes[nid], b = n?.blocks.find(x => x.id === bid);
  if (!b || !isTbl(b)) return null;
  const { rows, ct } = tblData(b), R = rows.map(x => x.slice()), old = b.text;
  if (!R[r]) return null;
  const done = !rowDone(rows, ct, r), s = ct.indexOf('status');
  if (s >= 0) { const O = statusOptions(rows, s, b); R[r][s] = done ? O.find(isDoneV) || LX('Hecho', 'Done') : O.find(x => !isDoneV(x)) || LX('Pendiente', 'To do'); }
  else { const c = ct.indexOf('check'); if (c < 0) return null; R[r][c] = done ? '✓' : ''; }
  if (!Array.isArray(b.ct) || !b.ct.length) b.ct = ct.slice();
  const put = t => { b.text = t; syncCalcs(n); syncLinks(n); n.updated = Date.now(); save(); if (nid === cur && !editing) renderNote(); renderSidebar(); };
  put(tableToMd(R));
  return { done, undo: () => put(old) };
}

/* ---------- cada fila se abre como una nota ---------- */
const ROWN = {
  asignatura: () => LX([['## Apuntes'], ['', 'Escribe aquí tus apuntes'], ['## Lo que entra en el examen'], ['- ', 'Un punto por línea'], ['## Tarjetas de repaso'], ['', 'Pregunta :: Respuesta']], [['## Class notes'], ['', 'Write your notes here'], ['## What is in the exam'], ['- ', 'One point per line'], ['## Review cards'], ['', 'Question :: Answer']]),
  libro: () => LX([['## En una frase'], ['', '¿De qué va, contado a un amigo?'], ['## Ideas que me llevo'], ['- ', 'Una idea por línea'], ['## Citas'], ['> ', 'Copia la frase y la página'], ['## Qué voy a hacer con esto'], ['- [ ] ', 'Algo concreto que probar']], [['## In one sentence'], ['', 'What is it about, as you would tell a friend?'], ['## Ideas I keep'], ['- ', 'One idea per line'], ['## Quotes'], ['> ', 'Copy the sentence and the page'], ['## What I will do with it'], ['- [ ] ', 'One concrete thing to try']]),
  tarea: () => LX([['## Qué hay que conseguir'], ['', '¿Cómo sabrás que está terminada?'], ['## Pasos'], ['- [ ] ', 'Primer paso'], ['## Notas'], ['', '']], [['## What has to be achieved'], ['', 'How will you know it is finished?'], ['## Steps'], ['- [ ] ', 'First step'], ['## Notes'], ['', '']]),
  reunion: () => LX([['## Temas'], ['- ', 'Lo que hay que tratar'], ['## Acuerdos'], ['- ', 'Qué se ha decidido'], ['## Tareas'], ['- [ ] ', 'Quién hace qué y para cuándo']], [['## Topics'], ['- ', 'What to go over'], ['## Agreements'], ['- ', 'What was decided'], ['## Tasks'], ['- [ ] ', 'Who does what and by when']]),
  objetivo: () => LX([['## Por qué me importa'], ['', 'La razón que recordarás cuando cueste'], ['## Siguientes pasos'], ['- [ ] ', 'Lo más pequeño que puedes hacer esta semana'], ['## Lo que voy aprendiendo'], ['- ', '']], [['## Why it matters to me'], ['', 'The reason you will remember when it gets hard'], ['## Next steps'], ['- [ ] ', 'The smallest thing you can do this week'], ['## What I am learning'], ['- ', '']]),
  libre: () => [['', LX('Escribe aquí', 'Write here')]],
};
function openRow(b, r) {
  if (editing) commitEdit();
  const n = S.notes[cur], { rows } = tblData(b), t = stripInline(rows[r]?.[0] || '').trim();
  if (!t) return;
  let x = notesList().find(y => ckey(titleOf(y)) === ckey(t));
  if (!x) {
    x = mkNote([t, `${LX('De', 'From')} [[${titleOf(n)}]]`, ...(ROWN[b.rn] || ROWN.libre)().map(([text, ph]) => ({ text, ...(ph ? { ph } : {}) }))], { folder: n.folder || '' });
    toast(LX('Nota creada y enlazada', 'Note created and linked'));
  }
  if (!/^\[\[.+\]\]$/.test(rows[r][0].trim())) { const R = rows.map(y => y.slice()); R[r][0] = `[[${t}]]`; b.text = tableToMd(R); touch(); }
  openNote(x.id);
}

/* ---------- elegir qué calcula una columna ---------- */
const CALCS = () => [
  [LX('Con otra tabla de la nota', 'With another table in the note'), [['sum', LX('Sumar', 'Add up')], ['count', LX('Contar filas', 'Count rows')], ['done', LX('Contar las hechas', 'Count the done ones')], ['avg', LX('Media', 'Average')], ['wavg', LX('Media ponderada', 'Weighted average')]]],
  [LX('Con esta misma tabla', 'With this same table'), [['sub', LX('Restar dos columnas', 'Subtract two columns')], ['add', LX('Sumar dos columnas', 'Add two columns')], ['mul', LX('Multiplicar dos columnas', 'Multiply two columns')], ['pct', LX('Porcentaje', 'Percentage')], ['ticks', LX('Contar casillas marcadas', 'Count ticked boxes')], ['tickp', LX('Porcentaje de casillas marcadas', 'Percentage of ticked boxes')], ['share', LX('Repartir el total a partes iguales', 'Split the total equally')]]],
];
const CALC_OUT = ['sum', 'count', 'done', 'avg', 'wavg'];
function tableName(n, t) {
  const { rows } = tblData(t), i = n.blocks.indexOf(t);
  for (let j = i - 1; j > 0; j--) { const m = n.blocks[j].text.match(/^#{1,3} (.+)/); if (m) return stripInline(m[1]); if (n.blocks[j].toggle) return stripInline(n.blocks[j].text); if (isTbl(n.blocks[j])) break; }
  return rows[0].filter(x => x.trim()).slice(0, 3).map(stripInline).join(', ') || tr('Tabla');
}
function calcDialog(b, ci, rows, ct, done) {
  const n = S.notes[cur], T = n.blocks.filter(x => isTbl(x) && x !== b), H = rows[0].map(stripInline), old = cxOf(b, ci).cf;
  const cf = { op: 'sub', ...(old || {}) };
  if (!old && T.length) cf.op = 'sum';
  const opt = (L, v) => L.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${ckey(k) === ckey(v) ? ' selected' : ''}>${esc(l || tr('Columna'))}</option>`; }).join('');
  const others = H.filter((h, c) => c !== ci && h.trim()), nums = H.filter((h, c) => c !== ci && h.trim() && (/^(number|money|progress|calc)$/.test(ct[c]) || rows.slice(1).some(r => chNum(r[c]) != null)));
  const sel = (k, l, L, v) => `<label class="chs-f"><span>${esc(l)}</span><select class="chc-sel" data-k="${k}">${opt(L, v)}</select></label>`;
  const d = modal(`<h2>${LX('Columna calculada', 'Calculated column')}</h2><p>${LX('Elige qué quieres ver y se pondrá al día sola.', 'Choose what you want to see and it will keep itself up to date.')}</p><div id="cdb"></div><p class="cd-s" id="cds"></p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" data-ok>${LX('Usar', 'Use')}</button></div>`);
  d.classList.add('cdm');
  const B = d.querySelector('#cdb'), out = () => CALC_OUT.includes(cf.op);
  const draw = () => {
    let h = `<label class="chs-f"><span>${LX('Qué calcula', 'What it calculates')}</span><select class="chc-sel" data-k="op">${CALCS().map(([g, L], i) => (i || T.length ? `<optgroup label="${esc(g)}">${opt(L, cf.op)}</optgroup>` : '')).join('')}</select></label>`;
    if (out()) {
      const t0 = tblRefs(n, cf.t)[0] || T[0];
      cf.t = [].concat(cf.t || []).length > 1 ? cf.t : t0.id;
      const D = tblData(t0), HH = D.rows[0].map(stripInline), N = HH.filter((x, c) => /^(number|money|progress|calc)$/.test(D.ct[c]) || dataRows(D.rows).some(r => chNum(r[c]) != null));
      if (!Array.isArray(cf.t)) h += sel('t', tr('Tabla'), T.map(x => [x.id, tableName(n, x)]), t0.id);
      if (!['count', 'done'].includes(cf.op)) { if (!HH.some(x => ckey(x) === ckey(cf.v))) cf.v = N[0] || HH[HH.length - 1]; h += sel('v', LX('Columna', 'Column'), N.length ? N : HH, cf.v); } else delete cf.v;
      if (!HH.some(x => ckey(x) === ckey(cf.k))) cf.k = HH.find(x => ckey(x) === ckey(H[0])) || HH.find((x, c) => c && /^(text|select)$/.test(D.ct[c])) || HH[0];
      h += sel('k', LX(`Coincide con «${H[0]}»`, `Matches “${H[0]}”`), HH, cf.k);
      if (cf.op === 'wavg') { if (!HH.some(x => ckey(x) === ckey(cf.w))) cf.w = HH.find(x => /peso|weight|%/i.test(x)) || N.at(-1) || HH[0]; h += sel('w', LX('Peso', 'Weight'), HH, cf.w); } else delete cf.w;
      delete cf.a; delete cf.b;
    } else {
      delete cf.t; delete cf.v; delete cf.k; delete cf.w;
      if (['sub', 'add', 'mul', 'pct', 'share'].includes(cf.op)) {
        const L = nums.length ? nums : others;
        if (!L.some(x => ckey(x) === ckey(cf.a))) cf.a = L[0];
        h += sel('a', cf.op === 'pct' ? LX('Parte', 'Part') : LX('Columna', 'Column'), L, cf.a);
        if (cf.op !== 'share') { if (!L.some(x => ckey(x) === ckey(cf.b))) cf.b = L.find(x => ckey(x) !== ckey(cf.a)) || L[0]; h += sel('b', cf.op === 'pct' ? LX('Del total', 'Of total') : cf.op === 'sub' ? LX('Menos', 'Minus') : cf.op === 'mul' ? LX('Por', 'Times') : LX('Más', 'Plus'), L, cf.b); }
      }
    }
    B.innerHTML = h;
    // un ejemplo con los datos de verdad: así se ve si es lo que querías
    const i = rows.findIndex((r, k) => k && r[0].trim()), x = i > 0 && calcCell(n, b, rows, ct, i, cf), v = x && (x.s ?? fmtBy(x.v, x.f, x.u));
    d.querySelector('#cds').innerHTML = i > 0 ? `<span>${esc(stripInline(rows[i][0]))}</span><b>${esc(v || '—')}</b>` : LX('Escribe algo en la primera columna para ver el resultado.', 'Type something in the first column to see the result.');
  };
  draw();
  d.addEventListener('change', e => { const k = e.target.dataset?.k; if (!k) return; cf[k] = e.target.value; if (k === 't') { delete cf.v; delete cf.k; delete cf.w; } draw(); B.querySelector(`[data-k="${k}"]`)?.focus(); });
  d.querySelector('[data-ok]').onclick = () => { closeModal(); const c = { ...cf }; if (cf.op !== 'need') { delete c.g; delete c.m; } done(c); };
}

/* ---------- cifras clave: editor ---------- */
const FIGOPS = () => [['suma', LX('Sumar una columna', 'Add up a column')], ['media', LX('Media de una columna', 'Average of a column')], ['filas', LX('Contar filas', 'Count rows')], ['max', LX('El valor más alto', 'The highest value')], ['min', LX('El valor más bajo', 'The lowest value')], ['-', LX('Restar dos cifras', 'Subtract two figures')], ['+', LX('Sumar dos cifras', 'Add two figures')], ['%', LX('Porcentaje entre dos cifras', 'Percentage of two figures')], ['dias', LX('Días que faltan hasta', 'Days left until')], ['txt', LX('Fórmula', 'Formula')]];
function figParse(e) {
  let m;
  if ((m = e.match(FAGG)) && figTokens(e).length === 1) { const op = { sum: 'suma', average: 'media', avg: 'media', rows: 'filas', count: 'filas', contar: 'filas' }[nrm(m[1])] || nrm(m[1]); if (['suma', 'media', 'filas', 'max', 'min'].includes(op)) return { op, v: m[2] || '', t: m[3].split('&').map(x => x.trim()), wc: m[4] || '', wo: m[5] || '=', wv: m[6] || '' }; }
  if ((m = e.match(/^«([^»]+)» ([-+%]) «([^»]+)»$/))) return { op: m[2], a: m[1], b: m[3] };
  if ((m = e.match(/^(?:d[ií]as hasta|days until)\s+(\d{4}-\d{2}-\d{2})$/i))) return { op: 'dias', d: m[1] };
  return { op: 'txt', e };
}
const figBuild = f => (['-', '+', '%'].includes(f.op) ? `«${f.a}» ${f.op} «${f.b}»` : f.op === 'dias' ? `días hasta ${f.d}` : f.op === 'txt' ? f.e : `${f.op}${f.v && f.op !== 'filas' ? ` «${f.v}»` : ''} de ${[].concat(f.t).join(' & ')}${f.wc ? ` donde «${f.wc}» ${f.wo || '='} ${f.wv}` : ''}`);
/* el objetivo es un número o, si sale de otra tabla, se dice de cuál */
function figGoal(n, f, i) {
  const p = f.g ? figParse(f.g) : null, t = p?.t ? tblRefs(n, p.t)[0] : null;
  if (t) return `<span class="fg-g">${p.op === 'filas' ? LX('Todas las filas de', 'All rows in') : `${LX('Total de', 'Total of')} «${esc(p.v)}» ${LX('en', 'in')}`} ${esc(tableName(n, t))}<button class="chd-dr" data-fz="${i}" aria-label="${LX('Quitar objetivo', 'Remove target')}">${IC.x}</button></span>`;
  return `<input class="chc-in" data-fg="${i}" value="${esc(f.g)}" inputmode="decimal" placeholder="${LX('Opcional', 'Optional')}">`;
}
function figsHTML(n, o) {
  const T = n.blocks.filter(isTbl), op = (L, v) => L.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}"${ckey(k) === ckey(v) ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
  return `<div class="chd-h"><b>${LX('Cifras', 'Figures')}</b><span>${LX('Se calculan con las tablas de esta nota', 'Calculated from the tables in this note')}</span></div><div class="chd-pbody fgs">${o.figs.map((f, i) => {
    const p = figParse(f.e), t = p.t ? tblRefs(n, p.t)[0] : null, D = t && tblData(t), H = D ? D.rows[0].map(stripInline) : [], prev = o.figs.slice(0, i).map(x => x.l), S1 = (k, L, v, l) => `<select class="chc-sel" data-fk="${i},${k}" aria-label="${esc(l)}">${op(L, v)}</select>`;
    let h = `<div class="fg"><div class="fg-1"><input class="chc-in" data-fl="${i}" value="${esc(f.l)}" maxlength="40" aria-label="${LX('Nombre', 'Name')}"><button class="chd-dr" data-fd="${i}" aria-label="${LX('Quitar cifra', 'Remove figure')}">${IC.x}</button></div><div class="fg-2">${S1('op', FIGOPS().filter(([k]) => !/^[-+%]$/.test(k) || prev.length > 1 || p.op === k).filter(([k]) => k !== 'txt' || p.op === 'txt'), p.op, LX('Qué calcula', 'What it calculates'))}`;
    if (D) {
      // una cifra puede sumar varias tablas: gastos y gastos fijos
      const TT = tblRefs(n, p.t);
      TT.forEach((x, j) => (h += S1('t' + j, [...T.map(y => [y.id, tableName(n, y)]), ...(j ? [['', LX('— quitar', '— remove')]] : [])], x.id, tr('Tabla'))));
      if (TT.length < T.length && TT.length < 4) h += `<button class="fg-t" data-ft="${i}">+ ${LX('otra tabla', 'another table')}</button>`;
      if (p.op !== 'filas') h += S1('v', H.filter((x, c) => /^(number|money|progress|calc|stars)$/.test(D.ct[c]) || ckey(x) === ckey(p.v)), p.v, LX('Columna', 'Column'));
      h += `</div><div class="fg-2 fg-w"><span>${LX('solo si', 'only if')}</span>${S1('wc', [['', LX('— todas las filas', '— all rows')], ...H], p.wc, LX('Condición', 'Condition'))}`;
      if (p.wc) h += S1('wo', [['=', LX('es', 'is')], ['≠', LX('no es', 'is not')]], p.wo, LX('Condición', 'Condition')) + `<input class="chc-in" data-fk="${i},wv" value="${esc(p.wv)}" list="fgl${i}" aria-label="${LX('Valor', 'Value')}"><datalist id="fgl${i}">${listOptions(n, t, D.rows, Math.max(0, colAt(D.rows, p.wc))).slice(0, 30).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
    } else if (/^[-+%]$/.test(p.op)) h += S1('a', prev, p.a, LX('Primera cifra', 'First figure')) + S1('b', prev, p.b, LX('Segunda cifra', 'Second figure'));
    else if (p.op === 'dias') h += `<input class="chc-in" type="date" data-fk="${i},d" value="${esc(p.d || '')}" aria-label="${tr('Fecha')}">`;
    else h += `<input class="chc-in" data-fk="${i},e" value="${esc(mapRefs('cifra: x = ' + p.e, y => tblNum(n, y)).slice(11))}" aria-label="${LX('Fórmula', 'Formula')}">`;
    return h + `</div><div class="fg-2 fg-w"><span>${LX('Objetivo', 'Target')}</span>${figGoal(n, f, i)}</div></div>`;
  }).join('')}<button class="chd-addr" data-fa>+ ${LX('Añadir una cifra', 'Add a figure')}</button></div>`;
}
/* devuelve true si el cambio era suyo */
function figsEdit(n, o, t, kind) {
  const T = n.blocks.filter(isTbl), fresh = t0 => { const D = tblData(t0), c = D.ct.findIndex(x => /^(money|number|calc|progress)$/.test(x)); return c >= 0 ? `suma «${stripInline(D.rows[0][c])}» de ${t0.id}` : `filas de ${t0.id}`; };
  if (kind === 'click') {
    if (t.dataset.fd != null) { o.figs.splice(+t.dataset.fd, 1); return 2; }
    if (t.dataset.fz != null) { o.figs[+t.dataset.fz].g = ''; return 2; }
    if (t.dataset.ft != null) { const f = o.figs[+t.dataset.ft], p = figParse(f.e), x = T.find(y => !p.t.includes(y.id)); if (!x) return 0; p.t = [...p.t, x.id]; f.e = figBuild(p); return 2; }
    if (t.dataset.fa != null) { if (!T.length) return 0; let l = LX('Total', 'Total'), k = 2; while (o.figs.some(f => ckey(f.l) === ckey(l))) l = LX('Cifra ', 'Figure ') + k++; o.figs.push({ l, e: fresh(T[0]), g: '' }); return 2; }
    return 0;
  }
  if (t.dataset.fl != null) { const f = o.figs[+t.dataset.fl], v = t.value.replace(/[=;«»]/g, '').trim(); if (v) { o.figs.forEach(x => { x.e = x.e.split(`«${f.l}»`).join(`«${v}»`); }); f.l = v; } return 1; }
  if (t.dataset.fg != null) { o.figs[+t.dataset.fg].g = t.value.replace(/;/g, '').trim(); return 1; }
  if (t.dataset.fk) {
    const [i, k] = t.dataset.fk.split(','), f = o.figs[+i], p = figParse(f.e);
    if (/^t\d$/.test(k)) { p.t = p.t.slice(); if (t.value) p.t[+k[1]] = t.value; else p.t.splice(+k[1], 1); }
    else p[k] = t.value;
    if (k === 'op') {
      const prev = o.figs.slice(0, +i).map(x => x.l);
      if (/^[-+%]$/.test(p.op)) { p.a = p.a || prev[0]; p.b = p.b || prev[1] || prev[0]; }
      else if (p.op === 'dias') p.d = p.d || isoOf(tDay(30));
      else if (p.op !== 'txt' && !tblRefs(n, p.t).length) p.t = T.length ? [T[0].id] : [];
    }
    if (p.t && tblRefs(n, p.t).length && !/^[-+%]$|dias|txt/.test(p.op)) { const D = tblData(tblRefs(n, p.t)[0]); if (p.op !== 'filas' && colAt(D.rows, p.v || null) < 0) { const c = D.ct.findIndex(x => /^(money|number|calc|progress|stars)$/.test(x)); if (c < 0) p.op = 'filas'; else p.v = stripInline(D.rows[0][c]); } if (p.wc && colAt(D.rows, p.wc) < 0) p.wc = ''; if (k === 'wc') p.wv = ''; }
    f.e = figBuild(p);
    return t.tagName === 'SELECT' ? 2 : 1;
  }
  return 0;
}
