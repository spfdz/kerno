/* ---------- tareas que se repiten ---------- */
/* «Sacar la basura cada lunes», «Pagar el alquiler el día 1 de cada mes», «Water the plants every 3 days».
   La línea guarda cuándo toca la próxima vez (b.nx) y qué días se hizo (b.dh). Al marcarla, pasa sola a la siguiente. */
const REPD = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const REPX = (() => {
  const es = 'lunes|martes|miercoles|jueves|viernes|sabados?|domingos?', en = '(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:days?)?', n = 'dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|two|three|four|five|six|seven|eight|nine|ten|\\d{1,2}', R = x => new RegExp(x);
  const list = d => `(?:${d})(?:(?:\\s*,\\s*|\\s+(?:y|e|and)\\s+|\\s*,\\s*and\\s+)(?:los\\s+|el\\s+|on\\s+)?(?:${d}))*`, end = '(?=\\s*(?:$|[,.;:·()!?]|(?:a|at|por|en|in|on|from|desde|hasta|until)\\b))';
  return {
    any: /\b(?:cada|todos|todas|los|diario|diariamente|entre|semanalmente|mensualmente|every|each|daily|weekly|monthly|yearly|weekdays?|last|ultimo|lunes a viernes|monday to friday)\b/,
    work: /\b(?:cada dia laborable|todos los dias laborables|entre semana|(?:de|cada) lunes a viernes|every weekday|on weekdays|(?:every )?monday (?:to|through) friday)\b/,
    wend: /\b(?:cada (?:fin de semana|finde)|(?:todos )?los (?:fines de semana|findes)|every weekend)\b/,
    last: /\b(?:el )?(?:ultimo dia (?:de cada|del) mes|(?:on )?the last day of (?:every|each|the) month)\b/,
    dom: /\b(?:(?:el )?(?:dia )?(\d{1,2}|uno|primero) de cada mes|cada dia (\d{1,2})(?! dias?\b)|(?:on )?the (\d{1,2})(?:st|nd|rd|th) of (?:every|each) month)\b/,
    year: R(`\\b(?:cada (\\d{1,2}) de (${MES.join('|')})|every (${MEN.join('|')}) (\\d{1,2})(?:st|nd|rd|th)?)\\b`),
    days: R(`\\b(?:cada|todos los|los)\\s+(${list(es)})\\b|\\bcada\\s+(${n})\\s+(${es})\\b|\\b(?:every|each)\\s+(?:(other)\\s+|(${n})\\s+)?(${list(en)})\\b`),
    num: R(`\\b(?:cada (${n}) (dia|semana|mes|ano)(?:e?s)?|every (?:(other)|(${n})) (day|week|month|year)s?)\\b`),
    one: R(`\\b(?:(cada dia|todos los dias|a diario|diariamente|every day|each day)|(cada semana|todas las semanas|semanalmente|every week|each week)|(cada mes|todos los meses|mensualmente|every month|each month)|(cada ano|todos los anos|every year|each year))\\b|\\b(?:(daily)|(weekly)|(monthly)|(yearly))\\b${end}`),
    words: R(`${es}|${en}`),
  };
})();
/* Qué dice una línea sobre repetirse: { u: 'd' días · 'w' semanas · 'x' días de la semana · 'm' meses · 'y' años, n: cada cuántos, days, md: día del mes (0, el último), mo, sp: dónde lo dice } */
function parseEvery(raw) {
  const s = nrm(raw).replace(LEADRE, hush).replace(/«[^»]*»|“[^”]*”|"[^"]{1,80}"|\[\[[^\]]*\]\]/g, hush);
  if (!REPX.any.test(s)) return null;
  let m;
  const out = (o, x = m) => ({ n: 1, ...o, sp: [x.index, x.index + x[0].length] }), num = x => (x ? NUMW[x] || +x : 1);
  if ((m = s.match(REPX.work))) return out({ u: 'x', days: [1, 2, 3, 4, 5] });
  if ((m = s.match(REPX.wend))) return out({ u: 'x', days: [6] });
  if ((m = s.match(REPX.last))) return out({ u: 'm', md: 0 });
  if ((m = s.match(REPX.dom))) { const d = m[1] || m[2] || m[3], k = /^[a-z]/.test(d) ? 1 : +d; if (k > 0 && k < 32) return out({ u: 'm', md: k }); }
  if ((m = s.match(REPX.year))) { const d = +(m[1] || m[4]), mo = m[2] ? MES.indexOf(m[2]) : MEN.indexOf(m[3]); if (d > 0 && d < 32) return out({ u: 'y', md: d, mo }); }
  // «los lunes» a secas: solo si con eso acaba o empieza lo que se dice («los lunes negros» no)
  if ((m = s.match(REPX.days)) && (!/^los /.test(m[0]) || !s.slice(0, m.index).trim() || /^\s*(?:$|[,.;:·()!?]|(?:a|por|en|desde|hasta|con|para)\b)/.test(s.slice(m.index + m[0].length)))) {
    const W = (m[1] || m[3] || m[6]).match(new RegExp(REPX.words, 'g')).map(x => REPD[x.replace(/^(sabado|domingo)s$/, '$1')] ?? REPD[x.slice(0, 3)]), n = num(m[2] || m[5]) * (m[4] ? 2 : 1);
    if (n) return out({ u: 'x', n, days: [...new Set(W)].sort((a, b) => a - b) });
  }
  if ((m = s.match(REPX.num))) { const n = m[3] ? 2 : num(m[1] || m[4]), u = m[2] || m[5]; if (n > 0) return out({ u: /^d/.test(u) ? 'd' : /^(s|w)/.test(u) ? 'w' : /^m/.test(u) ? 'm' : 'y', n }); }
  if ((m = s.match(REPX.one))) return out({ u: m[1] || m[5] ? 'd' : m[2] || m[6] ? 'w' : m[3] || m[7] ? 'm' : 'y' });
  return null;
}
/* La fecha y la hora de una línea, sin que «cada lunes y jueves» se tome por un jueves */
function whenOf(text, ref, fut) {
  const rep = parseEvery(text), w = parseWhen(rep ? text.slice(0, rep.sp[0]) + hush(text.slice(...rep.sp)) + text.slice(rep.sp[1]) : text, ref, fut);
  return { rep, w };
}
const repKey = (r, d) => [r.u, r.n, r.days?.join('') ?? '', r.md ?? '', r.mo ?? '', d ? +startOf(d) : ''].join('.');
const monthDay = (y, m, d) => { const z = new Date(y, m + 1, 0).getDate(); return +new Date(y, m, d ? Math.min(d, z) : z); };
/* La primera vez, desde un día (ese también vale) */
function repFirst(r, from) {
  const d = startOf(from), y = d.getFullYear(), m = d.getMonth();
  if (r.u === 'x') { for (let k = 0; k < 7; k++) { const x = new Date(y, m, d.getDate() + k); if (r.days.includes(x.getDay())) return +x; } }
  if (r.u === 'm' && r.md != null) { const a = monthDay(y, m, r.md); return a >= +d ? a : monthDay(y, m + 1, r.md); }
  if (r.u === 'y' && r.mo != null) { const a = monthDay(y, r.mo, r.md); return a >= +d ? a : monthDay(y + 1, r.mo, r.md); }
  return +d;
}
/* La siguiente a una fecha. md: el día del mes en que empezó («cada mes» desde el 31 es el último de los meses cortos) */
function repStep(r, at, md) {
  const d = new Date(at), y = d.getFullYear(), m = d.getMonth(), da = d.getDate();
  if (r.u === 'd') return +new Date(y, m, da + r.n);
  if (r.u === 'w') return +new Date(y, m, da + 7 * r.n);
  if (r.u === 'x') for (let k = 1; k < 8; k++) { const x = new Date(y, m, da + k); if (r.days.includes(x.getDay())) { const ws = S.settings.week === 0 ? 0 : 1, wk = q => (q.getDay() + 7 - ws) % 7; return +new Date(y, m, da + k + (r.n > 1 && wk(x) <= wk(d) ? 7 * (r.n - 1) : 0)); } }
  if (r.u === 'm') return monthDay(y, m + r.n, r.md ?? md ?? da);
  return monthDay(y + r.n, r.mo ?? m, r.md ?? md ?? da);
}
/* Marcada: la próxima es la que sigue, y nunca un día que ya ha pasado */
function repNext(r, at, md) {
  const t0 = +startOf(Date.now());
  let d = at;
  for (let k = 0; k < 4000; k++) { d = repStep(r, d, md); if (d > t0) break; }
  return d;
}
/* Las veces que caen entre dos días, sin contar la primera */
function repBetween(r, at, md, a, z) {
  const L = [];
  let d = at;
  for (let k = 0; k < 1500 && L.length < 80; k++) { d = repStep(r, d, md); if (d > z) break; if (d >= a) L.push(d); }
  return L;
}
/* Deja la línea al día: si dice algo nuevo sobre repetirse, se cuenta otra vez desde hoy */
function repKeep(b, rep, d) {
  const key = repKey(rep, d);
  if (b.rk !== key || !b.nx) { delete b.pv; b.rk = key; b.nx = repFirst(rep, Math.max(+startOf(Date.now()), d ? +startOf(d) : 0)); b.rd = new Date(b.nx).getDate(); }
  return b.nx;
}
const repOf = b => (/^(?:[-*]\s)?\[ \]\s/.test(b?.text || '') ? parseEvery(stripInline(b.text.replace(PREF, ''))) : null);
/* Lo marcado se queda marcado hasta cerrar Kerno (o hasta el día siguiente, si se deja abierto).
   La nota ya guarda la próxima vez: al volver a abrir, la tarea sale en su sitio con el día que le toca. */
const REPON = new Map();
function repOn(b) {
  const r = REPON.get(b.id);
  return r && r.nx === b.nx && r.rk === b.rk && r.day === +startOf(Date.now()) ? r : null;
}
const repKeys = b => Object.fromEntries(['nx', 'rk', 'rd', 'dh', 'pv'].map(k => [k, b[k]])), repPut = (b, o) => { for (const k in o) if (o[k] == null) delete b[k]; else b[k] = o[k]; };
/* Marca una vez hecha, o la quita si ya lo estaba: tocar varias veces no se salta ninguna. b.pv: la última vez que se hizo.
   Devuelve { on, next, back }; { wait } si ya está hecha por adelantado; null si la línea no se repite. */
function repDone(n, b) {
  const rep = S.settings.auto && repOf(b), now = repOn(b);
  if (!rep) return null;
  const seen = () => { stamp(n); DET.delete(n.id); save(); };
  if (now) { REPON.delete(b.id); repPut(b, now.was); seen(); return { on: false, back: () => 0 }; }
  const t0 = +startOf(Date.now()), at = repKeep(b, rep, whenOf(stripInline(b.text.replace(PREF, '')), b.ref || Date.now()).w.d);
  if (b.pv > t0) return { wait: at };
  const was = repKeys(b), d = Math.min(at, t0); // se apunta el día que tocaba; si se hace antes de tiempo, hoy
  b.dh = [...(b.dh || []).filter(x => x !== d), d].slice(-400);
  b.pv = at;
  b.nx = repNext(rep, at, b.rd);
  REPON.set(b.id, { nx: b.nx, rk: b.rk, day: t0, d, was });
  seen();
  return { on: true, next: b.nx, back: () => { REPON.delete(b.id); repPut(b, was); seen(); } };
}
/* «lun 4 ene» dentro de una frase */
const repDay = d => { const x = dayLabel(d, true); return LANG === 'en' && !/^To/.test(x) ? x : x[0].toLowerCase() + x.slice(1); };
function repToast(r, after) {
  if (r.wait) return toast(LX(`Ya está hecha · toca ${repDay(r.wait)}`, `Already done · next ${repDay(r.wait)}`));
  if (r.on) toast(LX(`Vuelve ${repDay(r.next)}`, `Back ${repDay(r.next)}`), { label: 'Deshacer', fn: () => { r.back(); after(); } });
}

/* ---------- decirlo con palabras ---------- */
const wdName = (d, o = 'long') => new Date(2024, 0, 7 + d).toLocaleDateString(LOC(), { weekday: o });
function repText(r) {
  const n = r.n || 1, j = L => (L.length < 2 ? L[0] : L.slice(0, -1).join(', ') + LX(' y ', ' and ') + L.at(-1)), ord = k => k + (k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th');
  if (r.u === 'x') {
    if (r.days.join() === '1,2,3,4,5') return LX('de lunes a viernes', 'every weekday');
    if (n > 1 && r.days.length < 2) return LX(`cada ${n === 2 ? 'dos' : n} ${wdName(r.days[0]).replace(/([^s])$/, '$1s')}`, n === 2 ? `every other ${wdName(r.days[0])}` : `every ${n} ${wdName(r.days[0])}s`);
    return LX('cada ', 'every ') + j([...r.days].sort((a, b) => (a || 7) - (b || 7)).map(d => wdName(d)));
  }
  if (r.u === 'm' && r.md != null) return r.md ? LX(`el día ${r.md} de cada mes`, `on the ${ord(r.md)} of every month`) : LX('el último día de cada mes', 'on the last day of every month');
  if (r.u === 'y' && r.mo != null) return LX(`cada ${r.md} de ${MES[r.mo]}`, `every ${new Date(2024, r.mo, 1).toLocaleDateString('en-GB', { month: 'long' })} ${r.md}`);
  const U = { d: [['día', 'días'], ['day', 'days']], w: [['semana', 'semanas'], ['week', 'weeks']], m: [['mes', 'meses'], ['month', 'months']], y: [['año', 'años'], ['year', 'years']] }[r.u][LANG === 'en' ? 1 : 0];
  return n > 1 ? LX(`cada ${n === 2 ? 'dos' : n} ${U[1]}`, `every ${n} ${U[1]}`) : LX('cada ', 'every ') + U[0];
}
/* Cambia o quita la repetición de una línea sin tocar lo demás. day: desde cuándo. */
function repSet(n, b, rep, day) {
  const al = leadsOf(b.text);
  if (al) { const was = b.text; b.text = leadPut(was, null); const back = repSet(n, b, rep, day); b.text = leadPut(b.text, al); stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); return () => { back(); b.text = was; stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); }; }
  const old = { ref: b.ref, ...repKeys(b) }, txt = b.text;
  let head = (b.text.match(PREF) || [''])[0], T = b.text.slice(head.length);
  const has = parseEvery(T), say = rep ? repText(rep) : '', tidy = x => x.replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  if (has) T = tidy(T.slice(0, has.sp[0]) + say + T.slice(has.sp[1]));
  else if (rep) {
    const sp = whenOf(T, b.ref || Date.now(), true).w.sp.filter(x => !x[2]).sort((a, z) => a[0] - z[0])[0], at = whenOf(T, Date.now()).w.sp.find(x => x[2]);
    if (sp) T = tidy(T.slice(0, sp[0]).replace(/(^|\s)(?:para el|para|el|este|esta|del?|al|on|this|next|by|for|the)\s*$/i, '$1') + ' ' + say + ' ' + T.slice(sp[1]).replace(/^\s*[·|–—-]\s*$/, ''));
    else T = at && !T.slice(at[1]).trim() ? tidy(T.slice(0, at[0]).trimEnd() + ' ' + say + ' ' + T.slice(at[0])) : tidy(T.trimEnd() + ' ' + say);
  }
  if (rep && !/\[[ xX]\]/.test(head)) head = '- [ ] ';
  if (rep) head = head.replace(/\[[xX]\]/, '[ ]');
  b.text = head + T;
  delete b.nx; delete b.rk; delete b.rd; delete b.pv;
  if (!rep) delete b.dh;
  if (rep) { const got = parseEvery(T); if (got) { b.nx = repFirst(got, Math.max(+startOf(Date.now()), day || 0)); b.rk = repKey(got, whenOf(T, b.ref || Date.now()).w.d); b.rd = new Date(b.nx).getDate(); } }
  const seen = () => { stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); renderSidebar(); };
  seen();
  return () => { b.text = txt; repPut(b, old); seen(); };
}
const REPI = CMDI.repeat;
const repCap = r => { const t = repText(r); return t[0].toUpperCase() + t.slice(1); };
