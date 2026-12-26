/* ---------- apuntar algo sin abrir ninguna nota ---------- */
/* Lo que se escribe desde Inicio va a la nota «Pendientes». De cada línea, Kerno ve si es una tarea, una cita o una idea, y para cuándo es. */
const inbox = () => notesList().filter(n => n.inbox && !n.lk).sort((a, b) => b.updated - a.updated)[0];

/* ¿Empieza por algo que hacer? Al apuntar vale cualquier infinitivo; en una nota, solo los de VERBS: «cortar la cebolla» es un paso de una receta. */
const TODO_EN = new Set('make get go do put drop wash iron cook feed walk drive measure hang paint change move look find try test fill apply request reply text message phone ring invite thank rent sell donate cut record edit publish export set research draft summarize translate design draw calculate compare choose decide hire sort empty load charge talk speak tell train run swim start mow vacuum pack unpack'.split(' '));
const NOT_INF = new Set('ayer mujer lugar hogar cancer placer taller lider azucar collar militar familiar celular titular particular popular similar altar radar solar escolar auxiliar primer tercer alfiler alquiler revolver caracter poster master'.split(' '));
function verbal(x) {
  const w = (nrm(x).match(/^[a-z]+/) || [''])[0];
  if (VERBS.has(w) || TODO_EN.has(w)) return true;
  // «medir», «apuntarme»; no «decirle», que habla de alguien que se acaba de nombrar
  return /^(?:[a-z]{2,}[aei]r(?:me|se|nos)?|ir|dar|ver)$/.test(w) && !NOT_INF.has(w) && (LANG === 'es' || /\s(?:el|la|los|las|del?|al|a|con|un|una)\s/i.test(x));
}

/* ---------- lo que se dice en voz alta ---------- */
// los rodeos antes de decir lo que hay que hacer: «vale, recuérdame que…», «mañana tengo que…», «el jueves tengo dentista»
const FILL = /^(?:(?:(?:oye|vale|bueno|a ver|eh+|ok|okay|hey|well|so)[,.]|y|e|and|luego|despu[eé]s(?! de)|tambi[eé]n|adem[aá]s(?! de)|then|also|plus),?\s+)+/iu;
const ASK = /^(?:recu[eé]rd[ae](?:me|nos)(?: que)?(?: (?:tengo que|tenemos que|hay que))?|acu[eé]rdate de(?: que)?|que no se me olvide|no (?:me )?olvid(?:ar|es)(?:me)?(?: de)?|ap[uú]nta(?:me)?(?: que)?|an[oó]ta(?:me)?(?: que)?|ag[eé]ndame|tengo que|tenemos que|hay que|(?:necesito|debo)(?=\s+\p{L}+[aei]r\b)|remind me to|remember to|don[’']?t (?:let me )?forget to|i(?:[’']ve)? (?:got to|need to|have to|must)|we (?:need|have) to|note to self:?)[,:]?\s+/iu;
const HAVE = /^(?:tengo|tenemos|hay|i(?:[’']ve got| have)|we(?:[’']ve got| have))\s+(?:una?|el|la|an?|the)?\s*/iu;
function plain(t) {
  let todo = false;
  const strip = x => {
    x = x.replace(FILL, '');
    if (ASK.test(x)) { todo = true; return x.replace(ASK, ''); }
    const y = x.replace(HAVE, '');
    return y !== x && EVW.test(nrm(y).split(/\s+/).slice(0, 2).join(' ')) ? y : x;
  };
  let x = strip(t.trim()), end = 0;
  // y otra vez detrás del día, si se dijo primero
  for (const [a, z] of parseWhen(x, Date.now(), true).sp.sort((a, b) => a[0] - b[0])) if (!x.slice(end, a).replace(WPRE, '').replace(/[\s,]+/g, '')) end = Math.max(end, z); else break;
  if (end) { const sep = x.slice(end).match(/^[\s,:]*/)[0]; x = x.slice(0, end) + sep + strip(x.slice(end + sep.length)); }
  return { x, todo };
}

/* Una frase lleva a menudo varias cosas: «mañana llamar a Ana y el jueves a las cinco dentista».
   Se corta donde empieza otra, con un verbo o con un día; ante la duda, no se corta. Devuelve [{ x: texto, day: el día que se dijo antes }]. */
const JOIN = /\s*[,;]\s+(?:(?:y|e|and|luego|despu[eé]s(?! de)|tambi[eé]n|adem[aá]s(?! de)|then|also|plus)\s+)*|\s+(?:y|e|and)\s+(?:(?:luego|despu[eé]s(?! de)|tambi[eé]n|adem[aá]s(?! de)|then|also)\s+)*/giu;
/* qué hay en un trozo: su fecha, si empieza por ella, lo que queda sin ella y si es algo que hacer */
function lookAt(t) {
  const { x: y, todo } = plain(t), x = stripInline(y).replace(/[.,;:\s]+$/, ''), { w, rep } = whenOf(x, Date.now(), true), left = noWhen(x, rep ? [...w.sp, rep.sp] : w.sp);
  const rest = (w.sp.length && left === x) || /^(?:(?:por la|in the) (?:mañana|tarde|noche|morning|afternoon|evening)|también|igual|too|as well)$/i.test(left) ? '' : left;
  return { w, rest, first: w.sp.length > 0 && !x.slice(0, Math.min(...w.sp.map(p => p[0]))).replace(WPRE, '').trim(), task: todo || verbal(rest) };
}
// «quedar para comer y hablar»: el segundo verbo sigue a «para»
function aims(x) {
  const inf = [...x.matchAll(/\p{L}{2,}[aei]r(?!\p{L})/giu)].at(-1), to = [...x.matchAll(/\bto ([a-z]+)/gi)].at(-1);
  return (inf && /(?:^|\s)(?:para|a|al|de|sin|por)\s+$/i.test(x.slice(0, inf.index))) || (to && verbal(to[1]));
}
function spoken(raw) {
  const out = [];
  for (const s0 of raw.replace(/([.!?…])\s+(?=[\p{Lu}¿¡])/gu, '$1\n').split(/\n+/)) {
    const s = s0.trim().replace(FILL, '');
    let from = 0, day = null;
    const cut = to => { const x = s.slice(from, to).trim(), l = lookAt(x); if (x) out.push({ x, day }); if (l.first && l.w.d) day = +startOf(l.w.d); };
    const M = [...s.matchAll(JOIN)], end = k => M[k]?.index ?? s.length;
    for (const [i, m] of M.entries()) {
      const at = m.index + m[0].length, L = lookAt(s.slice(from, m.index)), comma = /[,;]/.test(m[0]), and = /\p{L}/u.test(m[0]);
      let R = lookAt(s.slice(at, end(i + 1)));
      if (!R.rest && R.w.d && (and || L.w.d) && M[i + 1] && /,/.test(M[i + 1][0])) R = lookAt(s.slice(at, end(i + 2))); // «…y el jueves a las cinco, dentista»
      if (!L.rest || !R.rest) continue; // «el jueves, dentista» y «el viernes y el sábado» son una sola cosa
      const own = comma ? and || L.task || R.w.d : (/\s/.test(L.rest) || !verbal(L.rest)) && !aims(L.rest) && !/^(?:ir|venir|volver|pasar|bajar|go|come)\b/i.test(L.rest);
      const todo = R.task && own && !/^\S+ (?:him|her|them|it)\b/i.test(R.rest), when = (R.w.d && (R.first || L.w.d)) || (R.first && L.w.t && R.w.t);
      if (todo || when) { cut(m.index); from = at; }
    }
    cut(s.length);
  }
  return out;
}

/* Las cosas que hay en lo que se ha escrito o dicho. Escrito, una línea solo se parte si nombra varios días. */
function things(raw, said) {
  if (said) return spoken(raw);
  return raw.split(/\n+/).map(x => x.trim()).filter(Boolean).flatMap(x => {
    const P = /[,;]|\s(?:y|e|and)\s/i.test(x) ? spoken(x) : [];
    return P.filter(p => lookAt(p.x).w.d).length > 1 ? P : [{ x }];
  });
}
/* day: el día que vale si la línea no dice otro · want: 'idea' o 'task' cuando ya se sabe qué es, 'cal' si se apunta en el calendario · said: se ha dicho en voz alta */
function readLine(raw, day, want, said1) {
  const x = (said1 ? plain(raw).x : raw.trim()).replace(/(?<![.…]|\b(?:etc|sra?|dra?|av|n[uú]m|p[aá]g|ej|[ap]\.m|mrs?|st))\.$/iu, '').replace(/^(?:[-*•]\s+)?(?:\[[ xX]?\]\s*)?/, '').trim().replace(/^\p{Ll}(?!\p{Lu})/u, c => c.toUpperCase()), now = Date.now();
  const said = /^(idea|💡)\s*[:\-–]\s*/i;
  if (want === 'idea' || said.test(x)) { const y = x.replace(said, '').replace(/^\p{Ll}/u, c => c.toUpperCase()); return { k: 'idea', text: 'Idea: ' + y, txt: y, d: null, t: null }; }
  const y = stripInline(x), al = leadsOf(x), { w, rep } = whenOf(y, now, true), d = w.d ? +startOf(w.d) : day || null, low = nrm(x);
  const verb = verbal(noWhen(y, rep ? [...w.sp, rep.sp] : w.sp));
  if (rep) { // «Regar las plantas cada tres días»: la fecha no se escribe, se cuenta
    const cls = want !== 'task' && !verb && (w.t || EVW.test(low)), nx = repFirst(rep, Math.max(+startOf(now), d || 0));
    return { k: cls ? 'event' : 'task', text: (cls ? '- ' : '- [ ] ') + x, txt: noWhen(y, [...w.sp, rep.sp]), d: nx, t: w.t, rep, al, ...(cls ? {} : { nx, rk: repKey(rep, w.d), rd: new Date(nx).getDate() }) };
  }
  const k = want !== 'task' && !verb && d && (w.t || (w.d && w.whole) || (EVW.test(low) && (w.d || want === 'cal'))) ? 'event' : 'task';
  // «el día 3» del mes que viene, o el día que se está mirando: se escribe entero para que no dependa de nada
  const text = (w.d ? !parseWhen(stripInline(x), now).d : day) ? redate(x, now, d) : x;
  return { k, text: (k === 'task' ? '- [ ] ' : '- ') + text, txt: w.whole ? y : noWhen(y, w.sp), d, t: w.t, al };
}

/* Apunta una o varias líneas, escritas o dichas (o.said). Devuelve la nota, qué se ha entendido y cómo deshacerlo. */
function capture(raw, o = {}) {
  const L = things(String(raw), o.said).map(l => readLine(l.x, l.day || o.day, o.want, o.said));
  if (!L.length) return null;
  if (editing) commitEdit();
  let n = inbox();
  const fresh = !n;
  if (fresh) { n = mkNote([LX('Pendientes', 'To do')]); n.inbox = 1; n.icon = 'i:inbox'; }
  const add = L.map(x => ({ id: uid(), text: x.text, indent: 0, ...(x.nx ? { nx: x.nx, rk: x.rk, rd: x.rd } : {}) })), end = n.blocks.length > 1 && !n.blocks.at(-1).text.trim() ? n.blocks.length - 1 : n.blocks.length;
  n.blocks.splice(end, 0, ...add);
  const done = () => { stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); renderSidebar(); };
  done();
  return {
    n, items: L, ids: add.map(b => b.id),
    undo: () => {
      n.blocks = n.blocks.filter(b => !add.some(x => x.id === b.id));
      if (fresh && n.blocks.length < 2 && n.id !== cur) delete S.notes[n.id];
      done();
    },
  };
}

/* ---------- cambiar el día de una tarea o una cita ---------- */
/* it: lo que devuelve allItems(). day = null quita la fecha. Devuelve cómo deshacerlo. */
function moveItem(it, day) {
  const n = it && S.notes[it.n], b = n?.blocks.find(x => x.id === it.b);
  if (!b) return null;
  // lo que se repite solo cambia esta vez: la siguiente vuelve a su día
  if (it.rep && it.k === 'task') {
    if (!day) return null;
    const was = repKeys(b), on = repOn(b), go = o => { repPut(b, o); if (on) on.nx = b.nx; stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); renderSidebar(); };
    go({ nx: +startOf(day), pv: on ? b.pv : null });
    return () => go(was);
  }
  const old = { text: b.text, ref: b.ref };
  const put = (text, ref) => {
    b.text = text;
    if (ref) b.ref = ref; else delete b.ref;
    if (it.tbl) { syncCalcs(n); syncLinks(n); }
    stamp(n);
    DET.delete(n.id);
    save();
    if (n.id === cur && !editing) renderNote();
    renderSidebar();
  };
  if (it.tbl) {
    const { rows, ct } = tblData(b), R = rows.map(x => x.slice()), c = ct.indexOf('date');
    if (!R[it.r] || c < 0) return null;
    R[it.r][c] = day ? fmtDateStr(new Date(day)) : '';
    if (!Array.isArray(b.ct) || !b.ct.length) b.ct = ct.slice();
    put(tableToMd(R));
  } else put(redate(b.text, b.ref || n.updated, day));
  return () => put(old.text, old.ref);
}
function dropItem(it) {
  const n = S.notes[it.n], i = n ? n.blocks.findIndex(x => x.id === it.b) : -1;
  if (i < 1 || it.tbl) return null;
  const [b] = n.blocks.splice(i, 1), done = () => { stamp(n); DET.delete(n.id); save(); if (n.id === cur && !editing) renderNote(); renderSidebar(); };
  if (n.blocks.length < 2) n.blocks.push({ id: uid(), text: '', indent: 0 });
  done();
  // si ya ha vuelto por otro lado (Ctrl+Z en la nota, dos toques en «Deshacer»), no se pone dos veces
  return () => { if (!n.blocks.some(x => x.id === b.id)) n.blocks.splice(Math.min(i, n.blocks.length), 0, b); done(); };
}

/* ---------- elegir un día ---------- */
/* Un calendario pequeño junto a lo que se ha tocado. o.clear: qué dice el botón que quita la fecha · o.more: otro botón [texto, función] · o.rep: { now, set, only } para repetirlo. */
function dayPick(at, sel, done, o = {}) {
  if (onPhone()) $('#toast').classList.remove('on');
  const p = $('#pop'), t0 = +startOf(Date.now()), ws = S.settings.week === 0 ? 0 : 1, first = d => { const x = new Date(d); return new Date(x.getFullYear(), x.getMonth(), 1); };
  let day = sel || t0, mon = first(day);
  popFrom = document.activeElement;
  p.setAttribute('role', 'dialog');
  p.setAttribute('aria-label', LX('Elegir un día', 'Choose a day'));
  p.innerHTML = '<div class="dpk"></div>';
  const P = p.firstChild, long = d => d.toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const dh = new Set(o.rep?.dh || []);
  let days = [];
  const drawRep = () => {
    const D = new Date(day), wd = D.getDay(), md = D.getDate(), now = o.rep.now, k = r => (r ? repKey(r) : ''), last = md === new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate() && md > 27;
    const L = [null, { u: 'd', n: 1 }, { u: 'x', n: 1, days: [1, 2, 3, 4, 5] }, { u: 'x', n: 1, days: [wd] }, { u: 'x', n: 2, days: [wd] }, { u: 'm', n: 1, md: last ? 0 : md }, { u: 'y', n: 1, md, mo: D.getMonth() }];
    if (now && !L.some(r => k(r) === k(now)) && now.u !== 'x') L.splice(1, 0, now);
    days = now?.u === 'x' && now.n === 1 ? now.days.slice() : [];
    P._L = L;
    const cap = x => x.replace(/^./, c => c.toUpperCase()), ws1 = [...Array(7)].map((_, i) => (i + ws) % 7);
    P.innerHTML = `<div class="dpk-h dpk-rh">${o.rep.only ? '' : `<button class="dpk-n" data-rback aria-label="${LX('Volver', 'Back')}">${sv('<path d="M15 6l-6 6 6 6"/>', 16)}</button>`}<b>${LX('Repetir', 'Repeat')}</b></div>
      <div class="dpk-r">${L.map((r, i) => `<button data-ri="${i}" aria-pressed="${k(r) === k(now)}"><span>${esc(r ? cap(repText(r)) : LX('Nunca', 'Never'))}</span>${sv('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 16)}</button>`).join('')}</div>
      <div class="dpk-d"><span>${LX('O estos días', 'Or on these days')}</span><div>${ws1.map(d => `<button data-rd="${d}" aria-pressed="${days.includes(d)}" aria-label="${esc(wdName(d))}">${esc(wdName(d, 'narrow'))}</button>`).join('')}</div><button class="btn pri" data-rok hidden>${LX('Repetir estos días', 'Repeat on these days')}</button></div>`;
  };
  // con cuánto tiempo se avisa. o.lead: { now: los que dice la línea o null, def, timed, set }
  const drawLead = () => {
    const { now, def, timed, set } = o.lead, k = L => (L ? L.map(leadMark).join() || '=no=' : ''), opt = (l, t) => ({ L: l ? [l] : [], t: t || leadText(l) }), up = x => x.replace(/^./, c => c.toUpperCase());
    const std = [timed ? opt({ u: 'm', n: 0 }) : opt({ u: 'd', n: 0 }, LX('ese mismo día', 'on the day itself')), ...(timed ? [opt({ u: 'm', n: 30 }), opt({ u: 'h', n: 2 })] : []), opt({ u: 'd', n: 1 }), opt({ u: 'd', n: 2 }), opt({ u: 'w', n: 1 }), opt(null, LX('sin aviso', 'no reminder'))];
    const is = k(now || (def.u === 'no' ? [] : [def])), A = std.some(x => k(x.L) === is) ? std : [{ L: now, t: leadsText(now) }, ...std];
    P._A = A.map(x => (k(x.L) === k(def.u === 'no' ? [] : [def]) ? null : x.L)); // el de siempre no se escribe
    P.innerHTML = `<div class="dpk-h dpk-rh">${o.lead.only ? '' : `<button class="dpk-n" data-rback aria-label="${LX('Volver', 'Back')}">${sv('<path d="M15 6l-6 6 6 6"/>', 16)}</button>`}<b>${LX('Avisarme', 'Remind me')}</b></div>
      <div class="dpk-r">${A.map((x, i) => `<button data-li="${i}" aria-pressed="${k(x.L) === is}"><span>${esc(up(x.t))}</span>${sv('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 16)}</button>`).join('')}</div>
      <p class="dpk-l">${LX('También puedes escribirlo al lado de la tarea: <code>=2h=</code> o <code>=2d=</code>', 'You can also write it next to the task: <code>=2h=</code> or <code>=2d=</code>')}</p>`;
    P.querySelector('[data-li][aria-pressed=true]')?.focus({ preventScroll: true });
  };
  const draw = focus => {
    const y = mon.getFullYear(), m = mon.getMonth(), lead = (mon.getDay() + 7 - ws) % 7;
    const wd = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i - (ws ? 0 : 1)).toLocaleDateString(LOC(), { weekday: 'narrow' }));
    const nav = (k, l, d) => `<button class="dpk-n" data-dm="${k}" aria-label="${l}">${sv(d, 16)}</button>`;
    P.innerHTML = `<div class="dpk-h"><b aria-live="polite">${esc(mon.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }))}</b>${nav(-1, LX('Mes anterior', 'Previous month'), '<path d="M15 6l-6 6 6 6"/>')}${nav(1, LX('Mes siguiente', 'Next month'), '<path d="M9 6l6 6-6 6"/>')}</div>
      <div class="dpk-w" aria-hidden="true">${wd.map(x => `<span>${esc(x)}</span>`).join('')}</div>
      <div class="dpk-g">${[...Array(42)].map((_, i) => { const d = new Date(y, m, 1 - lead + i), k = +d; return `<button data-dd="${k}" tabindex="${k === day ? 0 : -1}" aria-label="${esc(long(d))}${dh.has(k) ? ', ' + LX('hecha', 'done') : ''}"${k === sel ? ' aria-pressed="true"' : ''} class="${dh.has(k) ? 'dh ' : ''}${d.getMonth() !== m ? 'out' : ''}${k === t0 ? ' td' : ''}${k === sel ? ' on' : ''}">${d.getDate()}</button>`; }).join('')}</div>
      <div class="dpk-f"><button data-dd="${t0}">${tr('Hoy')}</button>${o.clear && sel ? `<button data-dd="">${esc(o.clear)}</button>` : ''}${o.more ? `<button data-dmore>${esc(o.more[0])}</button>` : ''}</div>${dh.size ? `<p class="dpk-t"><i></i>${LX(`Hecha ${dh.size} ${dh.size === 1 ? 'vez' : 'veces'}`, dh.size === 1 ? 'Done once' : `Done ${dh.size} times`)}</p>` : ''}${o.rep ? `<button class="dpk-e" data-rgo>${sv(REPI, 16)}<span>${LX('Repetir', 'Repeat')}</span><i>${esc(o.rep.now ? repText(o.rep.now) : LX('Nunca', 'Never'))}</i>${sv('<path d="M9 6l6 6-6 6"/>', 14)}</button>` : ''}${o.lead ? `<button class="dpk-e" data-lgo>${sv(LEADI, 16)}<span>${LX('Avisarme', 'Remind me')}</span><i>${esc(leadsText(o.lead.now || (o.lead.def.u === 'no' ? [] : [o.lead.def]), 1))}</i>${sv('<path d="M9 6l6 6-6 6"/>', 14)}</button>` : ''}`;
    if (focus) P.querySelector(`.dpk-g [data-dd="${day}"]`)?.focus({ preventScroll: true });
  };
  o.rep?.only ? drawRep() : o.lead?.only ? drawLead() : draw();
  p.hidden = false;
  const r = at.getBoundingClientRect ? at.getBoundingClientRect() : { left: at.x, right: at.x, top: at.y, bottom: at.y }, w = p.offsetWidth, h = p.offsetHeight, below = innerHeight - r.bottom - 14;
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  p.style.top = Math.max(8, below >= h || below >= r.top - 14 ? Math.min(r.bottom + 6, innerHeight - h - 8) : r.top - h - 6) + 'px';
  p.onclick = e => {
    if (e.target.closest('[data-rgo]')) return drawRep();
    if (e.target.closest('[data-lgo]')) return drawLead();
    const li = e.target.closest('[data-li]');
    if (li) { closePop(); return o.lead.set(P._A[+li.dataset.li]); }
    if (e.target.closest('[data-rback]')) return draw();
    const ri = e.target.closest('[data-ri]'), rd = e.target.closest('[data-rd]'), choose = r => { closePop(); o.rep.set(r, sel || (r && r.u === 'x' ? null : day)); };
    if (ri) { const r = P._L[+ri.dataset.ri]; if (!r && !o.rep.now) return closePop(); return choose(r); }
    if (rd) {
      const x = +rd.dataset.rd;
      days = days.includes(x) ? days.filter(y => y !== x) : [...days, x].sort((a, b) => a - b);
      rd.setAttribute('aria-pressed', days.includes(x));
      P.querySelectorAll('[data-ri]').forEach(y => y.setAttribute('aria-pressed', 'false'));
      P.querySelector('[data-rok]').hidden = !days.length;
      return;
    }
    if (e.target.closest('[data-rok]')) return choose({ u: 'x', n: 1, days });
    const n = e.target.closest('[data-dm]'), d = e.target.closest('[data-dd]');
    if (n) { mon = new Date(mon.getFullYear(), mon.getMonth() + +n.dataset.dm, 1); draw(); p.querySelector(`[data-dm="${n.dataset.dm}"]`)?.focus({ preventScroll: true }); }
    if (d) { closePop(); done(d.dataset.dd ? +d.dataset.dd : null); }
    if (e.target.closest('[data-dmore]')) { closePop(); o.more[1](); }
  };
  P.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if ((!k && !/^Page(Up|Down)$/.test(e.key)) || !document.activeElement.matches('.dpk-g button')) return;
    e.preventDefault();
    e.stopPropagation();
    const d = new Date(day);
    if (k) d.setDate(d.getDate() + k); else d.setMonth(d.getMonth() + (e.key === 'PageDown' ? 1 : -1));
    day = +startOf(d);
    mon = first(day);
    draw(true);
  });
  P.querySelector('.dpk-g [tabindex="0"]')?.focus({ preventScroll: true });
}

/* Los campos de fecha abren este mismo calendario. En el móvil, el del teléfono; dentro de otra ventana flotante, el del sistema. */
const isoDay = d => { const x = new Date(d); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
function openDate(f) {
  dayPick(f, f.value ? +new Date(f.value + 'T00:00') : null, d => {
    f.value = d ? isoDay(d) : '';
    for (const k of ['input', 'change']) f.dispatchEvent(new Event(k, { bubbles: true }));
    f.focus({ preventScroll: true });
  }, { clear: LX('Quitar la fecha', 'Remove the date') });
}
const dateField = e => (e.target.matches?.('input[type=date]:not(.tdh)') && !e.target.closest('#pop') && matchMedia('(hover:hover)').matches ? e.target : null);
document.addEventListener('click', e => { const f = dateField(e); if (f && e.offsetX > f.clientWidth - 36) { e.preventDefault(); openDate(f); } }, true);
document.addEventListener('keydown', e => { const f = dateField(e); if (f && (e.key === ' ' || e.key === 'F4' || (e.altKey && e.key === 'ArrowDown'))) { e.preventDefault(); openDate(f); } }, true);
