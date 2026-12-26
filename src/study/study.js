/* ---------- el modo Estudio: las asignaturas ----------
   Una asignatura es una carpeta con algo más: { s: 1, c: color, x: 'AAAA-MM-DD' de su examen }, guardado junto a su icono en
   S.fic, que ya viaja entre dispositivos y sigue a la carpeta si cambia de nombre. Todo lo que hay dentro (apuntes,
   cuadernos, PDF, tarjetas) es suyo sin hacer nada más. El tiempo de cada día va en S.stt = { día: { carpeta: segundos } } y
   las sesiones en S.sess = [{ t, f, s: segundos, r: tarjetas, ok: bien, a, b: preparación antes y después, m, k: examen }]. */
const sbOf = f => S.fic?.[f] || {};
const sbSet = (f, o) => { (S.fic ||= {})[f] = { i: '', ...S.fic[f], ...o, t: Date.now() }; for (const k in S.fic[f]) if (S.fic[f][k] == null) delete S.fic[f][k]; };
const sbAll = () => S.folders.filter(f => sbOf(f).s).sort((a, b) => folderName(a).localeCompare(folderName(b), LOC()));
const sbIn = (f, p) => p === f || p.startsWith(f + '/');
const sbUp = f => { for (; f; f = f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '') if (sbOf(f).s) return f; return ''; };
const sbNotes = f => notesList().filter(n => sbIn(f, n.folder) && !isEmpty(n)).sort((a, b) => edOf(b) - edOf(a));
/* las carpetas que no son asignaturas ni están dentro de una */
const sbOther = () => S.folders.filter(f => !sbUp(f) && !f.includes('/')).sort((a, b) => a.localeCompare(b));
const sbOn = () => modeOf() === 'study', sbHas = () => sbOn() && sbAll().length > 0;
const homeTab = () => (sbOn() ? 'study' : 'today');
const sbCol = f => NBC[sbOf(f).c] || NBC.blue, sbIco = (f, z = 20) => `<i class="sbi" style="--nc:${sbCol(f)}">${isIco(folIc(f)) ? icoHTML(folIc(f), z) : sv('<path d="M12 6.500C10.300 5.200 8 4.700 4 5v13.500c4-.300 6.300.200 8 1.500 1.700-1.300 4-1.800 8-1.500V5c-4-.300-6.300.200-8 1.500zM12 6.500V20"/>', z)}</i>`;
const dayISO = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const sbExam = f => { const x = sbOf(f).x, d = x ? +startOf(new Date(x + 'T12:00')) : 0; return d >= today0() ? d : 0; };
const sbLeft = d => { const k = Math.round((d - today0()) / DAY); return k === 0 ? LX('Examen hoy', 'Exam today') : k === 1 ? LX('Examen mañana', 'Exam tomorrow') : LX(`Examen en ${k} días`, `Exam in ${k} days`); };
/* los exámenes también salen en Hoy y en el calendario */
const sbExams = d => (sbOn() ? sbAll().filter(f => sbExam(f) === d) : []);
const sbExRow = (d, when) => sbExams(d).map(f => `<button class="sb-er" data-sbj="${esc(f)}">${sbIco(f, 16)}<b><span translate="no">${esc(folderName(f))}</span></b><small>${when ? sbLeft(d) : LX('Examen', 'Exam')}</small></button>`).join('');
const sbNew = () => Object.keys(NBC)[sbAll().length % 8];
/* el examen que manda en una tarjeta: el de su asignatura o, si no tiene, el de Ajustes */
const cardExam = c => { const f = c && sbUp(S.notes[c.note]?.folder || ''); return (f && sbExam(f) && sbOf(f).x) || S.settings.exam; };

/* ---------- cómo vas ----------
   De cada tarjeta se sabe lo probable que es recordarla un día (FSRS). La media, el día del examen, es lo preparado que
   se está; lo que no se ha repasado nunca, o se falló y no se ha recuperado, cuenta como cero. Un tema es un título de los apuntes o, si no hay, la nota. */
function sbStat(f) {
  const x = sbExam(f), at = Math.max(Date.now(), x ? x + 9 * 36e5 : 0), T = new Map(), bad = new Map(), C = [];
  for (const l of S.log) if (l.g === 0 && l.t > Date.now() - 14 * DAY) bad.set(l.id, (bad.get(l.id) || 0) + 1);
  let sum = 0, seen = 0;
  for (const n of sbNotes(f)) {
    const L = n.lk ? [] : cardsIn(n);
    if (!L.length) continue;
    const H = new Map();
    let h = null;
    n.blocks.forEach((b, i) => { if (i && /^#{1,3} /.test(b.text)) h = b; H.set(b.id, h); });
    const one = new Set(L.map(c => H.get(c.block)?.id)).size < 2;
    for (const c of L) {
      const b = one ? null : H.get(c.block), k = n.id + '|' + (b?.id || ''), s = srsState(S.srs[c.id]), r = s?.last && !s.f ? fR(Math.max(0, (at - s.last) / DAY), s.st) : 0;
      let t = T.get(k);
      if (!t) T.set(k, (t = { n: n.id, b: b?.id, t: b ? stripMd(b.text).replace(/^#+\s*/, '').trim() : titleOf(n), sub: b ? titleOf(n) : '', C: [], sum: 0, seen: 0, bad: 0 }));
      t.C.push(c); t.sum += r; t.bad += bad.get(c.id) || 0;
      if (s?.last) { t.seen++; seen++; }
      sum += r;
      C.push(c);
    }
  }
  const tops = [...T.values()].map(t => ({ ...t, pct: Math.round((t.sum / t.C.length) * 100) }));
  const weak = tops.filter(t => t.seen && t.pct < 85).sort((a, b) => a.pct - a.bad * 6 - (b.pct - b.bad * 6)), fresh = tops.filter(t => !t.seen);
  return { C, x, seen, tops, weak: [...weak, ...fresh], due: C.filter(isDue), pct: C.length ? Math.round((sum / C.length) * 100) : null };
}
const sbSay = s => {
  if (!s.C.length) return LX('Haz tarjetas en tus apuntes y aquí verás cómo vas.', 'Make cards in your notes and you will see how you are doing here.');
  if (!s.seen) return LX('Aún no has repasado ninguna tarjeta.', 'You have not reviewed any card yet.');
  const k = Math.round(s.pct / 10);
  return s.x ? LX(`El día del examen recordarías ${k} de cada 10 tarjetas.`, `On exam day you would remember ${k} out of 10 cards.`) : LX(`Hoy recordarías ${k} de cada 10 tarjetas.`, `Today you would remember ${k} out of 10 cards.`);
};
const sbRing = (p, z = 84) => { const C = 2 * Math.PI * 26; return `<span class="sbr" style="width:${z}px;height:${z}px"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/>${p ? `<circle class="v" cx="30" cy="30" r="26" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p / 100)}"/>` : ''}</svg><b>${p == null ? '–' : p + '<small>%</small>'}</b></span>`; };

/* ---------- el tiempo, solo ----------
   Cuenta mientras se escribe, se lee o se repasa algo de una asignatura; si no se toca nada en dos minutos, se para. */
const STT = { at: 0, on: Date.now(), q: 0 };
for (const k of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove']) addEventListener(k, () => { STT.on = Date.now(); }, { passive: true, capture: true });
function sttAdd(f, s) {
  if (!f || s <= 0) return;
  const d = dayISO(Date.now()), D = ((S.stt ||= {})[d] ||= {});
  D[f] = Math.round((D[f] || 0) + s);
  const K = Object.keys(S.stt);
  if (K.length > 400) delete S.stt[K.sort()[0]];
  if ((STT.q += s) >= 60) { STT.q = 0; save(); }
}
const sttWhere = () => { const n = DW?.nb ? DW.nb.n : mode === 'review' ? S.notes[(PX && RV.px ? PX.Q[PX.i]?.c : RV.cards[RV.i])?.note] : VW.open || document.body.classList.contains('lp-open') && onPhone() ? null : S.notes[cur]; return n ? sbUp(n.folder) : ''; };
setInterval(() => { if (!S || ST || document.hidden || Date.now() - STT.on > 12e4) return; sttAdd(sttWhere(), 10); }, 10000);
const sttSum = (f, a, k = 7) => { let s = 0; for (let i = 0; i < k; i++) { const D = S.stt?.[dayISO(addDays(a, i))] || {}; for (const p in D) if (!f || sbIn(f, p)) s += D[p]; } return s; };
const sttTxt = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
function sttHTML(f) {
  const a = weekOf(Date.now()), D = [...Array(7)].map((_, i) => addDays(a, i)), V = D.map(d => sttSum(f, d, 1)), mx = Math.max(1800, ...V), all = V.reduce((x, y) => x + y, 0), was = sttSum(f, addDays(a, -7));
  if (!all && !was) return '';
  const by = f ? [] : sbAll().map(p => [p, sttSum(p, a)]).filter(x => x[1] >= 60).sort((x, y) => y[1] - x[1]).slice(0, 5);
  return `<section class="sb-s"><h2>${LX('Tu tiempo esta semana', 'Your time this week')}</h2><div class="sb-w"><p><b>${sttTxt(all)}</b>${was >= 60 ? `<span>${LX('La pasada', 'Last week')}: ${sttTxt(was)}</span>` : ''}</p><div class="sb-wd">${D.map((d, i) => `<div class="${d === today0() ? 'on' : ''}" title="${esc(dayLabel(d))}: ${sttTxt(V[i])}"><span>${V[i] >= 60 ? Math.round(V[i] / 60) : ''}</span><i style="height:${V[i] ? Math.max(4, Math.round((V[i] / mx) * 64)) : 2}px"></i><small>${esc(new Date(d).toLocaleDateString(LOC(), { weekday: 'narrow' }))}</small></div>`).join('')}</div>${by.length > 1 ? `<ul>${by.map(([p, s]) => `<li><u style="background:${sbCol(p)}"></u><span translate="no">${esc(folderName(p))}</span><b>${sttTxt(s)}</b></li>`).join('')}</ul>` : ''}</div></section>`;
}

/* ---------- la pantalla ---------- */
const sbBtns = L => `<div class="sb-b">${L.filter(Boolean).map(([k, l, p]) => `<button class="btn${p ? ' pri' : ''}" data-sb="${k}">${l}</button>`).join('')}</div>`;
/* lo último de todas las asignaturas, en una fila */
function sbRecent() {
  const L = notesList().filter(n => sbUp(n.folder) && !isEmpty(n)).sort((a, b) => edOf(b) - edOf(a)).slice(0, 12);
  return `<section class="sb-s"><h2>${LX('Reciente', 'Recent')}</h2><div class="mt-r">${mtNew()}${L.map(mtTile).join('')}</div></section>`;
}
function studyHTML() {
  const L = sbAll();
  if (!L.length) return sbFirst();
  const A = L.map(f => ({ f, ...sbStat(f) })), nx = A.slice().sort((a, b) => (a.x || 9e15) - (b.x || 9e15) || b.due.length - a.due.length || sttSum(a.f, weekOf(Date.now())) - sttSum(b.f, weekOf(Date.now())))[0];
  const other = notesList().filter(n => !isEmpty(n) && !sbUp(n.folder)).length;
  const card = a => { const N = sbNotes(a.f), bk = N.filter(isNb).length, k = N.length - bk; return `<button class="sbc" data-sbj="${esc(a.f)}">${sbIco(a.f, 22)}<b translate="no">${esc(folderName(a.f))}</b><small class="${a.x ? 'ex' : ''}">${a.x ? sbLeft(a.x) : [k && `${k} ${k === 1 ? LX('nota', 'note') : LX('notas', 'notes')}`, bk && `${bk} ${bk === 1 ? LX('cuaderno', 'notebook') : LX('cuadernos', 'notebooks')}`].filter(Boolean).join(' · ') || LX('Vacía', 'Empty')}</small><span class="sbp">${a.pct == null ? LX('Sin tarjetas', 'No cards') : `<i><u style="width:${a.pct}%"></u></i>${a.pct} %`}</span></button>`; };
  return `<section class="sb-h">${sbRing(nx.pct)}<div><h2 translate="no">${esc(folderName(nx.f))}</h2><p>${nx.x ? sbLeft(nx.x) + '. ' : ''}${sbSay(nx)}</p></div><button class="btn pri" data-sb="go" data-f="${esc(nx.f)}">${LX('Empezar sesión', 'Start session')}</button></section>
  ${mtGoOn('')}
  <section class="sb-s"><h2>${LX('Asignaturas', 'Subjects')}</h2><div class="sb-g">${A.map(card).join('')}<button class="sbc add" data-sb="new">${sv(PI.plus, 22)}<b>${LX('Añadir', 'Add')}</b></button></div></section>
  ${sbRecent()}${sttHTML('')}
  ${other ? `<button class="sb-o" data-sb="other">${sv(PI.notes, 20)}<span>${LX('Otras notas', 'Other notes')}</span><b>${other}</b>${sv('<path d="M9 5l7 7-7 7"/>', 16)}</button>` : ''}`;
}
/* la primera vez: qué se estudia. Las carpetas que ya hay valen tal cual */
const SBP = new Set();
function sbFirst() {
  const F = S.folders.slice().sort((a, b) => a.localeCompare(b));
  for (const f of SBP) if (!F.includes(f)) SBP.delete(f);
  return `<section class="sb-1"><h2>${LX('¿Qué estudias?', 'What do you study?')}</h2><p>${LX('Cada asignatura junta sus apuntes, cuadernos, PDF, tarjetas y exámenes, y te dice cómo vas.', 'Each subject keeps its notes, notebooks, PDFs, cards and exams together, and tells you how you are doing.')}</p><form class="sb-f"><input class="inp" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${LX('Biología, Inglés…', 'Biology, English…')}" aria-label="${LX('Nombre de la asignatura', 'Name of the subject')}"><button class="btn">${LX('Añadir', 'Add')}</button></form>${F.length ? `<h3>${LX('Elige también entre tus carpetas', 'You can also choose from your folders')}</h3><div class="sb-cs">${F.map(f => `<button data-sbf="${esc(f)}" aria-pressed="${SBP.has(f)}" class="${SBP.has(f) ? 'on' : ''}">${folIco(f)}<span translate="no">${esc(f.replace('/', ' › '))}</span></button>`).join('')}</div>` : ''}<button class="btn pri sb-go" data-sb="first"${SBP.size ? '' : ' disabled'}>${SBP.size > 1 ? LX(`Empezar con ${SBP.size} asignaturas`, `Start with ${SBP.size} subjects`) : LX('Empezar', 'Start')}</button></section>`;
}
const SBT = { mat: () => LX('Material', 'Material'), rev: () => tr('Repaso'), pro: () => LX('Progreso', 'Progress') };
function sbPage(f) {
  const s = sbStat(f), N = sbNotes(f), t = SBT[VW.st] ? VW.st : 'mat', fl = flList(f), badge = t0 => (t0 === 'mat' ? N.length : t0 === 'rev' ? s.due.length : 0);
  return `<section class="sb-h">${sbRing(s.pct, 96)}<div><p class="sb-say">${sbSay(s)}</p><button class="sb-x" data-sb="exam">${sv(PI.cal, 17)}${s.x ? `${sbLeft(s.x)} · ${esc(new Date(s.x).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }))}` : LX('Poner la fecha del examen', 'Set the exam date')}</button></div>${sbBtns([['go', LX('Empezar sesión', 'Start session'), 1]])}</section>
  <div class="sb-tb" role="tablist" aria-label="${esc(folderName(f))}">${Object.keys(SBT).map(k => `<button role="tab" data-st="${k}" aria-selected="${k === t}" tabindex="${k === t ? 0 : -1}">${SBT[k]()}${badge(k) ? `<span>${badge(k)}</span>` : ''}</button>`).join('')}</div>
  <div class="sb-tp" role="tabpanel" aria-label="${SBT[t]()}">${t === 'mat' ? mtGrid(N, f) : t === 'rev' ? sbRev(f, s, fl) : sbPro(f, s, N)}</div>`;
}
/* repasar: cuatro maneras y, debajo, dónde hace falta */
function sbRev(f, s, fl) {
  const ex = pxCards('f:' + f).length, act = (k, ic, b, t, on = 1) => (on ? `<button class="sb-ac" data-sb="${k}"><i>${sv(ic, 21)}</i><b>${b}</b><small>${t}</small></button>` : '');
  const top = t => `<li><button data-top="${t.n}|${t.b || ''}"><span><b translate="no">${esc(t.t)}</b><small>${t.seen ? `${LX('Recuerdas el', 'You remember')} ${t.pct} %${t.bad ? ` · ${t.bad} ${t.bad === 1 ? LX('fallo', 'miss') : LX('fallos', 'misses')}` : ''}` : LX('Sin repasar', 'Not reviewed yet')}</small></span><i><u style="width:${t.pct}%"></u></i></button><button class="ibx" data-topex="${t.n}|${t.b || ''}" aria-label="${LX('Explicar', 'Explain')} ${esc(t.t)}" title="${LX('Explícalo con tus palabras', 'Explain it in your own words')}">${sv(EXIC, 19)}</button><button class="btn sm" data-toprv="${t.n}|${t.b || ''}">${tr('Repasar')}</button></li>`;
  return `<div class="sb-as">${act('due', PI.review, s.due.length ? LX('Repasar lo de hoy', 'Review today’s cards') : LX('Practicar', 'Practise'), s.due.length ? `${s.due.length} ${s.due.length === 1 ? LX('tarjeta', 'card') : LX('tarjetas', 'cards')}` : LX('Hoy no toca nada', 'Nothing is due today'), s.C.length)}${act('test', STK.exam[0], LX('Examen de práctica', 'Practice exam'), LX('Con nota sobre 10', 'With a mark out of 10'), ex > 1)}${act('explain', EXIC, LX('Explícalo con tus palabras', 'Explain it in your own words'), LX('Y mira qué se te olvida', 'And see what you forget'))}${act('sheet', PI.notes, LX('Hacer la chuleta', 'Make the cheat sheet'), LX('Lo importante, para imprimir', 'What matters, to print'))}</div>
  ${fl.length ? `<section class="sb-s"><h2>${LX('Lo que más fallas', 'What you miss most')}<button data-sb="fails">${LX('Repasarlas', 'Review them')}</button></h2><ul class="sb-fl">${fl.slice(0, 6).map(flRow).join('')}</ul></section>` : ''}
  ${s.weak.length ? `<section class="sb-s"><h2>${LX('Lo que más flojea', 'What needs work')}</h2><ul class="sb-t">${s.weak.slice(0, 5).map(top).join('')}</ul></section>` : s.C.length ? `<p class="sb-ok">${sv('<path d="M5 12.500l4.500 4.500L19 7.500"/>', 18)}${LX('Lo llevas todo bien.', 'You have it all under control.')}</p>` : `<p class="sb-no">${LX('Aún no hay tarjetas. Escribe «pregunta :: respuesta» en tus apuntes, o tapa algo con cinta en un cuaderno.', 'There are no cards yet. Write “question :: answer” in your notes, or cover something with tape in a notebook.')}</p>`}`;
}
const EXIC = '<path d="M4.500 17.500V7a2.500 2.500 0 0 1 2.500-2.500h10A2.500 2.500 0 0 1 19.500 7v6a2.500 2.500 0 0 1-2.500 2.500H8.500z"/><path d="M8.500 8.800h7M8.500 11.500h4.500"/>';
function sbPro(f, s, N) {
  const H = (S.exams || []).filter(x => x.n === 'f:' + f || N.some(n => n.id === x.n)).slice(-8), Z = (S.sess || []).filter(x => x.f === f).slice(-5).reverse(), k = [0, 0, 0];
  for (const c of s.C) { const x = srsState(S.srs[c.id]); k[!x?.last ? 0 : x.st >= 21 ? 2 : 1]++; }
  const n = s.C.length, seg = (v, c, l) => (v ? `<li><u class="${c}"></u>${l}<b>${v}</b></li>` : ''), T = sttHTML(f);
  return `${n ? `<section class="sb-s"><h2>${LX('Tus tarjetas', 'Your cards')}</h2><div class="sb-w"><div class="sb-sg" role="img" aria-label="${k[2]} ${LX('dominadas', 'mastered')}, ${k[1]} ${LX('aprendiendo', 'learning')}, ${k[0]} ${LX('nuevas', 'new')}">${[2, 1, 0].map(i => (k[i] ? `<i class="k${i}" style="flex:${k[i]}"></i>` : '')).join('')}</div><ul class="sb-lg">${seg(k[2], 'k2', LX('Dominadas', 'Mastered'))}${seg(k[1], 'k1', LX('Aprendiendo', 'Learning'))}${seg(k[0], 'k0', LX('Nuevas', 'New'))}</ul></div></section>` : ''}${T}
  ${H.length ? `<section class="sb-s"><h2>${LX('Exámenes de práctica', 'Practice exams')}</h2><div class="px-h"><div>${pxBars(H)}</div></div></section>` : ''}
  ${Z.length ? `<section class="sb-s"><h2>${LX('Tus últimas sesiones', 'Your last sessions')}</h2><ul class="sb-ss">${Z.map(x => `<li><span>${esc(dayLabel(startOf(x.t)))}</span><small>${[sttTxt(x.s), x.r && `${x.ok} ${LX('de', 'of')} ${x.r} ${LX('bien', 'right')}`, x.k && `${LX('examen', 'exam')} ${pxNote(x.m, x.k)}`].filter(Boolean).join(' · ')}</small>${x.b > x.a ? `<b>+${x.b - x.a}</b>` : ''}</li>`).join('')}</ul></section>` : ''}
  ${n || T || H.length || Z.length ? '' : `<p class="sb-no">${LX('Aquí verás tu tiempo, tus exámenes y cuánto recuerdas en cuanto empieces a repasar.', 'Your time, your exams and how much you remember will show here once you start reviewing.')}</p>`}`;
}
/* de qué se puede hablar: lo que flojea primero, y luego el resto de los apuntes */
function sbExplain(at, f) {
  const T = sbStat(f).weak.map(t => [t.n, t.b || '', t.t]), have = new Set(T.map(t => t[0])), L = [...T, ...sbNotes(f).filter(n => !n.lk && !n.chs && !have.has(n.id)).map(n => [n.id, '', titleOf(n)])].filter(([n, b]) => exIdeas(S.notes[n], b).length > 1).slice(0, 9);
  if (!L.length) return toast(LX('Escribe antes unos apuntes: Kerno los compara con lo que cuentes', 'Write some notes first: Kerno compares them with what you explain'));
  if (L.length === 1) return exOpen(L[0][0], L[0][1]);
  popMenu(at, [{ head: LX('¿Qué quieres explicar?', 'What do you want to explain?') }, ...L.map(([n, b, t]) => ({ label: t, raw: 1, fn: () => exOpen(n, b) }))]);
}
/* el nombre de la pantalla, con la vuelta atrás y las opciones cuando es una asignatura */
function sbHead() {
  const f = VW.f;
  return f ? `<h1 class="sb-hd"><button class="ph-more" data-sb="back" aria-label="${LX('Volver', 'Back')}">${sv(PI.back, 24)}</button>${sbIco(f, 20)}<span translate="no">${esc(folderName(f))}</span><button class="ph-more" data-sb="more" aria-haspopup="menu" aria-label="${LX('Opciones de la asignatura', 'Subject options')}">${sv(DOTS, 24)}</button></h1>` : '';
}
const sbOpen = f => openView('study', { f });
const sbRedo = () => { if (VW.open && VW.tab === 'study') renderView(); renderSidebar(); };
function sbAdd(name, o = {}) {
  const f = name.replace(/\s*\/\s*/g, ' ').trim();
  if (!f) return '';
  const old = S.folders.find(x => x.toLowerCase() === f.toLowerCase());
  if (!old) S.folders.push(f);
  sbSet(old || f, { s: 1, c: sbNew(), ...o });
  save();
  return old || f;
}
/* crear una, o cambiar su color, su icono y su examen */
function sbDialog(f) {
  const x = f ? sbOf(f) : {}, d = modal(`<h2>${f ? esc(folderName(f)) : LX('Nueva asignatura', 'New subject')}</h2><form class="sb-d">${f ? '' : `<label for="sbn">${tr('Nombre')}</label>`}<div class="ficw">${folIcBtn(f ? folIc(f) : '')}${f ? `<span class="small">${LX('Icono', 'Icon')}</span>` : `<input class="inp" id="sbn" maxlength="40" autofocus autocomplete="off" placeholder="${LX('Biología, Inglés…', 'Biology, English…')}" list="sbl"><datalist id="sbl">${sbOther().map(x => `<option value="${esc(x)}">`).join('')}</datalist>`}</div><label>${LX('Color', 'Colour')}</label><div class="nb-cs" role="radiogroup" aria-label="${LX('Color', 'Colour')}">${Object.entries(NBC).map(([k, c]) => `<button type="button" role="radio" data-nc="${k}" aria-label="${k}"><i style="background:${c}"></i></button>`).join('')}</div><label for="sbx">${LX('Fecha del examen, si la sabes', 'Exam date, if you know it')}</label><input class="inp" type="date" id="sbx" min="${dayISO(Date.now())}" value="${x.x || ''}"><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${f ? tr('Guardar') : LX('Crear', 'Create')}</button></div></form>`), ic = folIcWire(d, f ? folIc(f) : '');
  let c = x.c || sbNew();
  const draw = () => d.querySelectorAll('[data-nc]').forEach(b => { const on = b.dataset.nc === c; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  draw();
  d.addEventListener('click', e => { const b = e.target.closest('[data-nc]'); if (b) { c = b.dataset.nc; draw(); } });
  d.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const o = { c, i: ic(), x: d.querySelector('#sbx').value || null }, n = f || d.querySelector('#sbn').value;
    if (!n.trim()) return d.querySelector('#sbn').focus();
    if (f) { sbSet(f, o); save(); } else { const g = sbAdd(n, o); closeModal(true); return sbOpen(g); }
    closeModal(true);
    sbRedo();
  });
}
function sbExamPick(at, f) { dayPick(at, sbExam(f) || null, d => { sbSet(f, { x: d ? dayISO(d) : null }); save(); sbRedo(); toast(d ? LX('Kerno acercará los repasos a ese día', 'Kerno will bring the reviews closer to that day') : LX('Sin fecha de examen', 'No exam date')); }, { clear: sbExam(f) ? LX('Quitar la fecha', 'Remove the date') : '' }); }
function sbMenu(at, f) {
  popMenu(at, [
    { label: LX('Color, icono y examen…', 'Colour, icon and exam…'), ic: PI.face, fn: () => sbDialog(f) },
    { label: tr('Renombrar'), ic: PI.pen, fn: () => renameFolderDialog(f) },
    { label: LX('Ver en Notas', 'See in Notes'), ic: PI.folder, fn: () => showList({ kind: 'folder', val: f }) },
    { label: LX('Dejar de ser asignatura', 'Stop being a subject'), ic: PI.x, sep: 1, fn: () => { const o = { ...sbOf(f) }; sbSet(f, { s: null }); save(); VW.f = ''; sbRedo(); toast(LX('Sus notas siguen en su carpeta', 'Its notes are still in their folder'), { label: 'Deshacer', fn: () => { sbSet(f, o); save(); sbRedo(); } }); } }]);
}
vwEl.addEventListener('click', e => {
  if (VW.tab !== 'study' && !e.target.closest('[data-sbj]')) return;
  const q = s => e.target.closest(s), b = q('[data-sb]'), k = b?.dataset.sb, f = VW.f || '';
  if (q('[data-sbj]')) return sbOpen(q('[data-sbj]').dataset.sbj);
  if (q('[data-sbf]')) { const p = q('[data-sbf]').dataset.sbf; if (!SBP.delete(p)) SBP.add(p); return renderView(); }
  if (q('[data-nbk]')) return openNote(q('[data-nbk]').dataset.nbk);
  if (q('[data-st]')) { VW.st = q('[data-st]').dataset.st; VW.cap = 120; const y = vwEl.scrollTop; renderView(); vwEl.scrollTop = y; return vwEl.querySelector(`[data-st=${VW.st}]`)?.focus({ preventScroll: true }); }
  if (q('[data-mf]')) { VW.mf = q('[data-mf]').dataset.mf; const y = vwEl.scrollTop; renderView(); vwEl.scrollTop = y; return vwEl.querySelector(`[data-mf=${VW.mf}]`)?.focus({ preventScroll: true }); }
  if (q('[data-topex]')) return exOpen(...q('[data-topex]').dataset.topex.split('|'));
  if (q('[data-fl]')) { const [n, bl] = q('[data-fl]').dataset.fl.split('|'); return openNote(n, { block: bl }); }
  if (q('[data-top]')) { const [n, bl] = q('[data-top]').dataset.top.split('|'); return openNote(n, bl ? { block: bl } : {}); }
  if (q('[data-toprv]')) { const [n, bl] = q('[data-toprv]').dataset.toprv.split('|'), t = sbStat(f).tops.find(x => x.n === n && (x.b || '') === bl); return t && startReview({ cards: t.C, label: t.t, sb: f }); }
  if (!k) return;
  if (k === 'first') { for (const p of SBP) sbSet(p, { s: 1, c: sbNew() }); SBP.clear(); save(); return sbRedo(); }
  if (k === 'back') { VW.f = ''; vwEl.scrollTop = 0; sbRedo(); if (onPhone()) phSync(); } else if (k === 'new') sbDialog();
  else if (k === 'go') stSetup(b.dataset.f || f);
  else if (k === 'test') pxSetup('f:' + f);
  else if (k === 'exam') sbExamPick(b, f);
  else if (k === 'more') sbMenu(b, f);
  else if (k === 'mtnew') mtMenu(b, f || (sbAll().length === 1 ? sbAll()[0] : ''));
  else if (k === 'due') { const s = sbStat(f); startReview({ cards: s.due.length ? s.due : s.C, label: folderName(f), sb: f }); }
  else if (k === 'fails') startReview({ cards: flList(f).map(x => x.c), label: LX('Lo que más fallas', 'What you miss most'), sb: f });
  else if (k === 'explain') sbExplain(b, f);
  else if (k === 'sheet') chuOpen(f);
  else if (k === 'other') showList({ kind: 'other' });
});
vwEl.addEventListener('submit', e => { if (!e.target.matches('.sb-f')) return; e.stopImmediatePropagation(); e.preventDefault(); const v = e.target.querySelector('input').value.replace(/\s*\/\s*/g, ' ').trim(); if (!v) return; const o = S.folders.find(x => x.toLowerCase() === v.toLowerCase()); if (!o) S.folders.push(v); SBP.add(o || v); save(); sbRedo(); vwEl.querySelector('.sb-f input')?.focus(); }, true);
vwEl.addEventListener('contextmenu', e => { const c = e.target.closest('.sbc[data-sbj]'), n = e.target.closest('.mt[data-id],.mt-go'); if (c) { e.preventDefault(); sbMenu(onPhone() ? phAt() : c, c.dataset.sbj); } else if (n) { e.preventDefault(); noteMenu({ x: e.clientX, y: e.clientY }, n.dataset.id); } });

/* las pestañas, con las flechas */
vwEl.addEventListener('keydown', e => { const t = e.target.closest?.('[data-st]'), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!t || !d) return; e.preventDefault(); e.stopPropagation(); const K = Object.keys(SBT); vwEl.querySelector(`[data-st=${K[(K.indexOf(t.dataset.st) + d + K.length) % K.length]}]`).click(); });

/* ---------- una nota nueva sin sitio: ¿de qué asignatura es? ---------- */
const sbqEl = document.createElement('div');
sbqEl.id = 'sbq';
sbqEl.hidden = true;
$('#blocks').after(sbqEl);
function sbAsk() {
  const n = S?.notes[cur], L = n && sbHas() && !n.folder && !n.nb && !n.lk && !n.nq && Date.now() - n.created < DAY && !(n.blocks[1]?.step) ? sbAll() : [];
  sbqEl.hidden = !L.length;
  const k = L.length ? L.join('|') + LANG : '';
  if (!L.length || sbqEl._k === k) return;
  sbqEl._k = k;
  sbqEl.innerHTML = `<span>${LX('¿De qué asignatura es?', 'Which subject is it?')}</span>${L.map(f => `<button data-q="${esc(f)}"><u style="background:${sbCol(f)}"></u><span translate="no">${esc(folderName(f))}</span></button>`).join('')}<button data-q="">${LX('De ninguna', 'None')}</button>`;
}
sbqEl.addEventListener('mousedown', e => e.preventDefault());
sbqEl.addEventListener('click', e => { const b = e.target.closest('[data-q]'), n = S.notes[cur]; if (!b || !n) return; const f = b.dataset.q; if (f) { n.folder = f; stamp(n); toast(LX(`Guardada en ${folderName(f)}`, `Saved in ${folderName(f)}`)); } else n.nq = 1; save(); sbAsk(); renderSidebar(); });

/* ---------- la barra lateral en Estudio: primero las asignaturas ---------- */
function sbSide(on, folder) {
  const L = sbAll(), here = VW.open && VW.tab === 'study' ? VW.f : '', o = sbOther();
  return `<div class="sec"><div class="sech"><span class="sp">${LX('Asignaturas', 'Subjects')}</span><button class="ibtn" data-sbnew aria-label="${LX('Nueva asignatura', 'New subject')}" title="${LX('Nueva asignatura', 'New subject')}">${IC.plus}</button></div>${L.map(f => { const x = sbExam(f), k = x ? Math.round((x - today0()) / DAY) : -1; return `<div class="row f sbj${here === f || on('folder', f) ? ' on' : ''}" role="button" tabindex="0" data-subj="${esc(f)}">${sbIco(f, 14)}<span class="nm" translate="no" title="${esc(f)}">${esc(folderName(f))}</span>${k >= 0 && k < 60 ? `<small title="${sbLeft(x)}">${k} d</small>` : ''}<button class="mini" data-smenu="${esc(f)}" aria-label="${LX('Opciones de', 'Options for')} ${esc(folderName(f))}">${IC.dots}</button></div>`; }).join('') || `<button class="row ghost" data-sbnew>${IC.plus}<span class="nm">${LX('Añadir una asignatura', 'Add a subject')}</span></button>`}</div>
  ${L.length ? `<div class="sec"><button class="sech" data-sbot aria-expanded="${!!S.settings.sbot}"><span class="sp">${LX('Otras notas', 'Other notes')}</span><span class="chev${S.settings.sbot ? ' open' : ''}">${IC.chev}</span></button>${S.settings.sbot ? `<div class="row f${on('other')}" role="button" tabindex="0" data-nav="other">${IC.all}<span class="nm">${tr('Todas')}</span></div>${o.map(folder).join('')}` : ''}</div>` : `<div class="sec"><div class="sech"><span class="sp">${tr('Carpetas')}</span></div>${o.map(folder).join('')}</div>`}`;
}
$('#sb').addEventListener('click', e => {
  const q = s => e.target.closest(s), eat = () => e.stopImmediatePropagation();
  if (q('[data-smenu]')) { eat(); return sbMenu(q('[data-smenu]'), q('[data-smenu]').dataset.smenu); }
  if (q('[data-sbnew]')) { eat(); return sbDialog(); }
  if (q('[data-sbot]')) { eat(); S.settings.sbot = !S.settings.sbot; save(); return renderSidebar(); }
  if (q('[data-subj]')) { eat(); if (document.body.classList.contains('lp-open')) closeList(); return sbOpen(q('[data-subj]').dataset.subj); }
}, true);
