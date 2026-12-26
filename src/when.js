/* ---------- fechas y horas escritas como se dicen ---------- */
/* «el viernes a las 5», «dentro de dos semanas», «12/01», «May 3rd at noon»: qué día y a qué hora. */
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MEN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MAB = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], MABE = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WDN = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
const NUMW = { un: 1, una: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, once: 11, eleven: 11, doce: 12, twelve: 12 };
const numOf = x => NUMW[x] || +x;
const startOf = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
// «3 de enero» escrito en diciembre es el del año que viene
function yearFix(d, ref) { if (d < ref - 120 * DAY) d.setFullYear(d.getFullYear() + 1); return d; }

const WHEN = (() => {
  const wd = Object.keys(WDN).join('|'), nES = 'un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce', nEN = 'an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
  const yr = '(?:,?\\s+(?:del?\\s+)?(\\d{4}))?', R = x => new RegExp(x);
  return {
    // si no hay nada de esto, no hay fecha: así las notas largas no cuestan
    any: R(`\\d|\\b(?:hoy|manana|today|tomorrow|tonight|noche|tarde|morning|afternoon|evening|semana|finde|week|weekend|dentro|noon|midday|mediodia|a las?|in|at|half|quarter|${wd})\\b`),
    long: R(`\\b(\\d{1,2})[ºo]?\\s+(?:de\\s+)?(${MES.join('|')})\\b${yr}`),
    dmy: R(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MEN.join('|')})\\b${yr}`),
    mdy: R(`\\b(${MEN.join('|')})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?:%|:\\d))${yr}`),
    dm3: /\b(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sept?|oct|nov|dic|jan|apr|aug|dec)\.?(?![a-z])(?:\s+(\d{4}))?/,
    m3d: /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?!\s*(?:%|:\d))(?:,?\s+(\d{4}))?/,
    // «del 3 al 10 de agosto», «12-14 March»: empieza el primero
    span: R(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?:,\\s*\\d{1,2})*\\s*(?:al?|to|-|–|y|and|hasta|until)\\s*(?:el\\s+|the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:de\\s+|of\\s+)?(${MES.join('|')}|${MEN.join('|')})\\b${yr}`),
    iso: /(?<![\w-])(\d{4})-(\d{2})-(\d{2})(?![\w-])/,
    dots: /(?<![\w.-])(\d{1,2})([.-])(\d{1,2})\2(20\d\d)(?![\w-])/,
    bar: /(?:^|[^\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])/,
    day: /\b(?<!\b(?:en|in) )(pasado manana|(?:the )?day after tomorrow|hoy|today|tomorrow|esta (?:noche|tarde|manana)|tonight|this (?:morning|afternoon|evening))\b|(?:^|[^a-z])(?<!(?:la|una|cada|toda la|primera hora de la) )(manana)\b/,
    ago: R(`\\b(?:dentro de (${nES}|\\d{1,3}) (dia|semana|mes)(?:e?s)?|in (${nEN}|\\d{1,3}) (day|week|month)s?)\\b`),
    nextw: /\b(?:(?:la )?(?:semana (?:que viene|proxima)|proxima semana)|next week)\b/,
    wend: /\b(?:este (?:fin de semana|finde)|this weekend)\b/,
    wday: R(`\\b(${wd})\\b`),
    wto: R(`^\\s*(?:al?|hasta el|to|through|until|-|–)\\s*(?:${wd})\\b`),
    nth: /\b(?:(?:el|del|al) dia (\d{1,2})|on the (\d{1,2})(?:st|nd|rd|th))\b(?!\s*(?:de\b|of\b|[/.:-]\d))/,
    hm: /(?:\b(?:a las?|sobre las|at|from|de)\s+)?\b([01]?\d|2[0-3]):([0-5]\d)\b(?:\s*([ap])\.?m\b\.?|\s+de la (manana|tarde|noche))?(?:\s*(?:-|–|a|to)\s*(?:las\s+)?(?:[01]?\d|2[0-3]):[0-5]\d\b)?/,
    las: R(`\\ba las? (${nES}|\\d{1,2})\\b(?![:/%€$]|[.,]\\d)(?:\\s+(?:y (media|cuarto)|(menos) cuarto))?(?:\\s+(?:de|por) la (manana|tarde|noche)\\b)?(?!\\s+(?:de la|del|personas|veces|semanas|dias|meses|horas)\\b)`),
    half: R(`\\b(?:at\\s+)?(half|quarter) (past|to) (${nEN}|\\d{1,2})\\b`),
    ap: /(?:\b(?:at|from)\s+)?\b(\d{1,2})\s?([ap])\.?m\b\.?(?:\s*(?:-|–|to)\s*\d{1,2}(?::\d\d)?\s?[ap]m\b)?/,
    at: R(`\\bat (${nEN.replace('an?|', '')}|\\d{1,2})(?=\\s*(?:$|[,.;)!?]|:(?!\\d)|\\b(?:on|in|with|for|today|tomorrow|tonight|sharp|next|this|${wd})\\b))`),
    noon: /\b(?:(?:a|al) mediodia|at (?:noon|midday))\b/,
    hs: /(?:\ba las\s+)?\b(\d{1,2})\s?h(?:s|rs)?\b(?!\s+(?:de|of|al|a la|por|per)\b)/,
  };
})();

/* Lo que parece una fecha y no lo es: «1/2 cebolla», «nota: 7/10», «24/7», «3/4 hechas». Y en «pasa del lunes al jueves» solo cuenta el jueves. */
const FRAC = /(?<![\d/])(?:\d+ )?(?:1\/[2-8]|2\/3|[35]\/[48]|7\/8)(?![\d/])(?=\s+([a-z]+))/g, SCORE = /\b(?:nota|puntuacion|valoracion|calificacion|score[ds]?|grade[ds]?|rating|rated|marks?|puntos|media|average)\b[^.;\d]{0,14}\d{1,2}\/(?:5|10|20)(?![\d/])/g;
const DONE = /(?<![\d/])\d{1,2}\/\d{1,2}(?=\s+(?:hech|done|complet|terminad|leid|read\b|tareas|tasks|paginas|pages))/g, AROUND = /(?<!\b(?:el|al|del|on|dia) )(?<![\d/])24\/7(?![\d/])/g;
const MOVED = /\b(?:pasa[rn]?|mueven?|mover|cambi[ao]\w*|aplaz\w*|retras\w*|adelant\w*|traslad\w*|move[sd]?|moving|chang\w+|reschedul\w*|postpon\w*|shift\w*|push\w*)\b/, MFROM = /\b(?:del?|desde el|from)\s+[\w\s,/]{2,24}?\s+(?=(?:al|para el|hasta el|a (?:manana|hoy|pasado|la semana|este)|to|until)\s)/;
const hush = x => ' '.repeat(x.length);
function onlyDates(s, out) {
  if (s.includes('/')) {
    s = s.replace(SCORE, hush).replace(DONE, hush).replace(AROUND, hush);
    s = s.replace(FRAC, (x, w, at) => (EVW.test(s) || VERBS.has(w) || /\b(?:el|al|del|dia|on|by|until|before) $/.test(s.slice(0, at)) ? x : hush(x)));
  }
  if (MOVED.test(s) && MFROM.test(s)) { out.whole = true; s = s.replace(MFROM, hush); }
  return s;
}

/* Devuelve:
   d   el día (Date) o null · t  la hora «HH:MM» o null
   sp  los trozos del texto que lo dicen: [desde, hasta, esHora]
   rel depende del día en que se escribió («mañana», «el viernes»)
   abs lleva su número («15 de enero», «viernes 15») · ny  le falta el año
   whole  la frase dice más de un día («del 3 al 10»): se enseña entera
   Con fut, «el día 3» puede ser el del mes que viene: se está apuntando algo por hacer. */
function parseWhen(raw, ref, fut) {
  // lo que va entre comillas se nombra, no se dice: «Empezar la semana que viene» no es una fecha
  const out = { d: null, t: null, sp: [], rel: false, abs: false, ny: false, whole: false };
  let s = nrm(raw).replace(LEADRE, hush).replace(/«[^»]*»|“[^”]*”|"[^"]{1,80}"/g, hush);
  if (!WHEN.any.test(s)) return out;
  s = onlyDates(s, out);
  const r0 = startOf(ref), Y = r0.getFullYear(), plus = k => { const x = new Date(r0); x.setDate(x.getDate() + k); return x; };
  const mk = (y, mo, da) => { const x = new Date(y, mo, da); return x.getMonth() === mo && x.getDate() === da ? x : null; };
  const mark = (m, time, more = 0) => {
    let a = m.index + (m[0].match(/^[^\w]*/) || [''])[0].length;
    if (!time) { const p = s.slice(0, a).match(new RegExp(`(?:(?:${Object.keys(WDN).join('|')}),?\\s*)?(?:\\b(?:dia|day)\\s+)?$`)); if (p) a -= p[0].length; }
    out.sp.push(time ? [a, m.index + m[0].length + more, 1] : [a, m.index + m[0].length + more]);
  };
  // día y mes; sin año, el más cercano
  const dated = (m, da, mo, y) => { let d = mk(y ? +y : Y, mo, +da); if (!d) return false; if (!y) { d = yearFix(d, +r0); out.ny = true; } out.d = d; out.abs = true; mark(m); return true; };
  const near = (m, d, more) => { out.d = d; out.rel = true; mark(m, 0, more); return true; };
  let m;
  const T = [
    () => {
      if (!(m = s.match(WHEN.span)) || +m[1] >= +m[2]) return false;
      const es = MES.includes(m[3]);
      if (!dated(m, m[1], (es ? MES : MEN).indexOf(m[3]), m[4])) return false;
      out.span = [m.index, m.index + m[0].length];
      if (es) out.sp = [[m.index, m.index + m[1].length]]; // al cambiarlo de día solo se toca el primero
      return true;
    },
    () => (m = s.match(WHEN.long)) && dated(m, m[1], MES.indexOf(m[2]), m[3]),
    () => (m = s.match(WHEN.dmy)) && dated(m, m[1], MEN.indexOf(m[2]), m[3]),
    () => {
      if (!(m = s.match(WHEN.mdy)) || !dated(m, m[2], MEN.indexOf(m[1]), m[3])) return false;
      const to = s.slice(m.index + m[0].length).match(/^\s*(?:-|–|to|and|until)\s*(?:the\s+)?\d{1,2}(?:st|nd|rd|th)?\b(?!:)/);
      if (to) out.span = [m.index, m.index + m[0].length + to[0].length];
      return true;
    },
    () => (m = s.match(WHEN.dm3)) && dated(m, m[1], m[2] === 'sept' ? 8 : MAB.includes(m[2]) ? MAB.indexOf(m[2]) : MABE.indexOf(m[2]), m[3]),
    () => (m = s.match(WHEN.m3d)) && dated(m, m[2], m[1] === 'sept' ? 8 : MABE.indexOf(m[1]), m[3]),
    () => (m = s.match(WHEN.iso)) && dated(m, m[3], m[2] - 1, m[1]),
    () => (m = s.match(WHEN.dots)) && dated(m, m[1], m[3] - 1, m[4]),
    () => {
      if (!(m = s.match(WHEN.bar))) return false;
      let a = +m[1], b = +m[2];
      if (LOC().startsWith('en-US') ? a <= 12 : b > 12 && a <= 12) [a, b] = [b, a];
      return b > 0 && b < 13 && dated(m, a, b - 1, m[3] ? (+m[3] < 100 ? 2000 + +m[3] : m[3]) : '');
    },
    () => (m = s.match(WHEN.day)) && near(m, plus(/pasado|day after/.test(m[0]) ? 2 : /tomorrow/.test(m[0]) || m[2] ? 1 : 0)),
    () => {
      if (!(m = s.match(WHEN.ago))) return false;
      const k = numOf(m[1] || m[3]), u = m[2] || m[4];
      let d = plus(k * (/^(semana|week)/.test(u) ? 7 : 1));
      if (/^m/.test(u)) { d = new Date(Y, r0.getMonth() + k, 1); d.setDate(Math.min(r0.getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
      out.abs = true;
      return near(m, d);
    },
    () => (m = s.match(WHEN.nextw)) && near(m, plus(((8 - r0.getDay()) % 7) || 7)),
    () => (m = s.match(WHEN.wend)) && near(m, plus((6 - r0.getDay() + 7) % 7)),
    () => {
      if (!(m = s.match(WHEN.wday)) || /\b(los|cada|todos los|every|on all)\s+$/.test(s.slice(0, m.index)) || /^(?:lunes al? viernes|monday (?:to|through|-|–) friday)\b/.test(s.slice(m.index))) return false;
      const w = WDN[m[1]], rest = s.slice(m.index + m[0].length), pre = s.slice(0, m.index);
      // «jueves 14»: si ese 14 cae en jueves, es ese día
      const n = rest.match(/^,?\s+(?:dia |the )?(\d{1,2})(?:st|nd|rd|th)?\b(?!\s*(?:[:/%€$]|[.,-]\d|h\b|[ap]m\b|de\b|a\b(?! las?\b)|y\b|x\b)|\s+[a-z]+s\b)/);
      if (n) for (let k = 0; k < 63; k++) { const d = plus(k); if (d.getDate() === +n[1] && d.getDay() === w) { out.abs = true; return near(m, d, n[0].length); } }
      const later = rest.match(/^\s+(?:que viene|proximo)\b/), nx = pre.match(/\b(?:proximo|next)\s+$/);
      let k = (w - r0.getDay() + 7) % 7;
      if (!k && (later || nx)) k = 7;
      near(m, plus(k), later ? later[0].length : 0);
      if (nx) out.sp[out.sp.length - 1][0] -= nx[0].length;
      const to = rest.match(WHEN.wto); // «del lunes al miércoles»
      if (to) out.span = [m.index, m.index + m[0].length + to[0].length];
      return true;
    },
    () => {
      if (!(m = s.match(WHEN.nth))) return false;
      const da = +(m[1] || m[2]), now = da >= r0.getDate();
      if (!da || da > 31 || (!now && !fut)) return false;
      let d = null;
      for (let k = now ? 0 : 1; k < 4 && !d; k++) { const f = new Date(Y, r0.getMonth() + k, 1); d = mk(f.getFullYear(), f.getMonth(), da); }
      if (!d) return false;
      out.abs = true;
      return near(m, d);
    },
  ];
  // Si dice varios, vale el primero: «llamar mañana por la cita del 15 de enero». Lo que se pisa («viernes 15 de enero») lo decide lo más concreto, que va antes en la lista.
  const C = [], none = { d: null, rel: false, abs: false, ny: false };
  for (const f of T) {
    Object.assign(out, none, { sp: [], span: null });
    if (!f()) continue;
    const c = { d: out.d, rel: out.rel, abs: out.abs, ny: out.ny, sp: out.sp, span: out.span }, [a, z] = c.span || c.sp[0];
    if (!C.some(x => a < x.z && x.a < z)) C.push({ ...c, a, z });
  }
  const best = C.sort((x, y) => x.a - y.a)[0];
  Object.assign(out, none, { sp: [] }, best && { d: best.d, rel: best.rel, abs: best.abs, ny: best.ny, sp: best.sp });
  if (best?.span) out.whole = true;
  delete out.span;

  const hh = (h, mi) => { out.t = `${String((h + 24) % 24).padStart(2, '0')}:${String(mi).padStart(2, '0')}`; mark(m, 1); };
  // «a las 5» son las cinco de la tarde, salvo que se diga otra cosa; una cena a las 9 es de noche
  const eve = /\b(?:cena[rs]?|cenamos|copas|concierto|cine|teatro|pelicula|esta noche|tonight|dinner|supper|concert|movie|evening)\b/.test(s);
  const pm = (h, part) => (part ? (/tarde|noche|^p/.test(part) ? (h < 12 ? h + 12 : h) : h === 12 && /^a/.test(part) ? 0 : h) : h >= 1 && h <= (eve ? 11 : 6) ? h + 12 : h);
  if ((m = s.match(WHEN.hm))) { const said = /^(a la|sobre|at|from)/.test(m[0]) && !/^0/.test(m[1]); hh(m[3] || m[4] || said || (eve && !/\b0/.test(m[0])) ? pm(+m[1], m[3] || m[4]) : +m[1], +m[2]); }
  else if ((m = s.match(WHEN.noon))) hh(12, 0);
  else if ((m = s.match(WHEN.half)) && numOf(m[3]) <= 12) { const h = pm(numOf(m[3])), q = m[1] === 'half' ? 30 : 15; hh(m[2] === 'to' ? h - 1 : h, m[2] === 'to' ? 60 - q : q); }
  else if ((m = s.match(WHEN.ap)) && +m[1] >= 1 && +m[1] <= 12) hh(pm(+m[1], m[2]), 0);
  else if ((m = s.match(WHEN.las)) && numOf(m[1]) <= 24) { const h = pm(numOf(m[1]), m[4]); hh(m[3] ? h - 1 : h, m[2] === 'media' ? 30 : m[2] ? 15 : m[3] ? 45 : 0); }
  else if ((m = s.match(WHEN.at)) && numOf(m[1]) <= 24) hh(pm(numOf(m[1])), 0);
  else if ((m = s.match(WHEN.hs)) && (+m[1] >= 7 || /^a las/.test(m[0])) && +m[1] < 24) hh(+m[1], 0);
  return out;
}
/* Lo que queda de una línea sin su día ni su hora: «El jueves a las 5, dentista» → «Dentista» */
const WPRE = /(^|\s)(?:antes del?|hasta el|para el|para|el|la|este|esta|del?|al|a las|próximo|on|by|before|until|at|for|of|the|this|next)\s*$/i;
function noWhen(c, sp) {
  if (!sp.length) return c;
  const L = [];
  for (const x of sp.slice().sort((a, b) => a[0] - b[0])) { const l = L.at(-1); if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else L.push([x[0], x[1]]); }
  const head = !c.slice(0, L[0][0]).replace(WPRE, '').trim();
  let x = c;
  for (const [a, z] of L.reverse()) x = x.slice(0, a).replace(WPRE, '$1') + x.slice(z).replace(/^[’']s\b/, '');
  x = x.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/,(?:\s*,)+/g, ',').replace(/[,\s·•|–—-]+$/, '').replace(/\s+(?:es|son|será|is|are|will be)$/i, '').replace(/[,:\s·•|–—-]+$/, '').trim();
  if (head) x = x.replace(/^[\s,;:.·•|–—-]+/, '').replace(/^\p{Ll}(?!\p{Lu})/u, y => y.toUpperCase());
  return x || c;
}
// las palabras que dicen el día: si cambian, el día se cuenta otra vez desde hoy
const dayWords = t => { const x = stripInline(t); return parseWhen(x, 0, true).sp.filter(p => !p[2]).map(([a, z]) => nrm(x.slice(a, z))).join(); };

/* Cómo se escribe un día dentro de una frase: «15 de enero», «January 15» */
const dayText = d => { const x = new Date(d), o = { day: 'numeric', month: 'long' }; if (x.getFullYear() !== new Date().getFullYear()) o.year = 'numeric'; return x.toLocaleDateString(LOC(), o); };
/* Cambia el día de una línea sin tocar lo demás: «Llamar a Ana mañana a las 5» → «Llamar a Ana el 15 de enero a las 5». Sin día, lo quita. */
function redate(text, ref, day) {
  const al = leadsOf(text);
  if (al) return leadPut(redate(leadPut(text, null), ref, day), al);
  const head = (text.match(PREF) || [''])[0], T = text.slice(head.length), S0 = parseWhen(T, ref, true).sp.filter(x => !x[2]).sort((a, b) => a[0] - b[0]), es = LANG !== 'en', txt = day ? dayText(day) : '';
  const tidy = x => x.replace(/\(\s*\)/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  if (!S0.length) return head + (day ? `${T.trimEnd()} ${es ? 'el' : 'on'} ${txt}` : T);
  const [a, z] = S0[0];
  let pre = T.slice(0, a), post = T.slice(z);
  if (!day) {
    const x = tidy(pre.replace(/(^|\s)(?:antes del?|hasta el|para el|para|el|del?|al|los?|este|esta|before|until|by|for|on|the|this|next)\s*$/i, '$1') + post).replace(/^[\s,:;·|–—-]+|[\s,:;·|–—-]+$/g, '');
    return head + (a < 12 && !pre.trim() ? x.replace(/^\p{Ll}/u, c => c.toUpperCase()) : x);
  }
  pre = pre.replace(/(^|\s)(?:este|esta|próximo|this|next)\s+$/i, '$1');
  if (es) {
    if (/(^|\s)(del|al|el)\s+$/i.test(pre)) return head + tidy(pre + txt + post);
    if (/(^|\s)de\s+$/i.test(pre)) return head + tidy(pre.replace(/de\s+$/i, 'del ') + txt + post);
    if (/(^|\s)a\s+$/i.test(pre)) return head + tidy(pre.replace(/a\s+$/i, 'al ') + txt + post);
    return head + tidy(pre + (/^\s*:/.test(post) || /[(:·|–—-]\s*$/.test(pre) ? '' : pre.trim() ? 'el ' : 'El ') + txt + post);
  }
  return head + tidy(pre + (/^\s*:/.test(post) || /(?:[(:·|–—-]|\b(?:on|by|before|until|till|for|since|from|after|the|to))\s*$/i.test(pre) ? '' : pre.trim() ? 'on ' : 'On ') + txt + post);
}
