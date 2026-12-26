/* ---------- la sesión de estudio ----------
   Se elige asignatura y tiempo, y Kerno pone el orden: repasar lo que toca, volver a lo que flojea y un examen corto; sin
   tarjetas, leer, escribir de memoria y hacerlas. Cada paso abre lo suyo y una píldora lleva el tiempo. Nada obliga: al
   acabarse el tiempo solo avisa. */
let ST = null;
const STK = {
  rev: ['<rect x="4" y="7.500" width="12.500" height="12.500" rx="2.500"/><path d="M8.500 4H17a3 3 0 0 1 3 3v8.500"/>'],
  read: ['<path d="M12 6.500C10.300 5.200 8 4.700 4 5v13.500c4-.300 6.300.200 8 1.500 1.700-1.300 4-1.800 8-1.500V5c-4-.300-6.300.200-8 1.500zM12 6.500V20"/>'],
  mem: ['<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>'],
  cards: ['<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="M12 9v6M9 12h6"/>'],
  exam: ['<path d="M9 11.500l2 2 4-4.500"/><rect x="4.500" y="3.500" width="15" height="17" rx="2.500"/>'],
  brk: ['<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.500a2.500 2.500 0 0 1 0 5H16"/>'],
};
const stName = s => ({
  rev: () => LX(`Repasar ${s.cards.length} ${s.cards.length === 1 ? 'tarjeta' : 'tarjetas'}`, `Review ${s.cards.length} ${s.cards.length === 1 ? 'card' : 'cards'}`),
  read: () => (s.t ? LX(`Leer «${s.t}»`, `Read “${s.t}”`) : LX('Escribir apuntes', 'Write notes')),
  mem: () => LX('Escribirlo de memoria', 'Write it from memory'),
  cards: () => LX('Hacer tarjetas', 'Make cards'),
  exam: () => LX(`Examen: ${s.k} preguntas`, `Exam: ${s.k} questions`),
  brk: () => LX('Descanso', 'Break'),
})[s.k0]();
const stWhy = s => ({
  rev: () => LX('Lo que toca y lo que peor recuerdas', 'What is due and what you remember least'),
  read: () => (s.why ? s.why : LX('Léelo con calma y marca lo importante', 'Read it calmly and mark what matters')),
  mem: () => LX('Sin mirar. Luego compáralo con tus apuntes', 'Without looking. Then compare it with your notes'),
  cards: () => LX('Pregunta y respuesta de lo más importante', 'Question and answer for what matters most'),
  exam: () => LX('Para ver qué se ha quedado', 'To see what has stuck'),
  brk: () => LX('Lejos de la pantalla', 'Away from the screen'),
})[s.k0]();
function stPlan(f, T) {
  const s = sbStat(f), N = sbNotes(f), brk = T >= 45 ? 5 : 0, left = T - brk, P = [], read = (t, m) => ({ k0: 'read', min: m, n: t.n, b: t.b, t: t.t, why: t.seen == null ? '' : t.seen ? LX(`Lo recuerdas al ${t.pct} %`, `You remember ${t.pct} % of it`) : LX('Aún sin repasar', 'Not reviewed yet') });
  const last = N.find(n => !n.lk), note = last && { n: last.id, t: titleOf(last) };
  if (s.C.length) {
    // primero lo que toca; si sobra sitio, lo que peor se recuerda
    const q = Math.max(5, Math.round((left * 0.4) / 0.2)), back = c => { const x = srsState(S.srs[c.id]); return x?.last && !x.f ? recallNow(x) : 0; };
    const L = [...s.due.slice().sort((a, b) => (S.srs[a.id]?.due || 9e15) - (S.srs[b.id]?.due || 9e15)), ...s.C.filter(c => !isDue(c)).sort((a, b) => back(a) - back(b))].slice(0, q);
    const rm = Math.max(2, Math.ceil(L.length * 0.25)), xk = Math.min(pxCards('f:' + f).length, T < 25 ? 5 : 10), xm = xk > 1 ? Math.max(2, Math.ceil(xk * 0.5)) : 0, rest = left - rm - xm;
    P.push({ k0: 'rev', min: rm, cards: L });
    const W = (s.weak.length ? s.weak : note ? [note] : []).slice(0, T >= 45 ? 2 : 1), m = W.length ? Math.floor(rest / W.length) : 0;
    if (m >= 2) W.forEach((t, k) => {
      const all = k ? rest - m * k : m, a = all >= 7 ? Math.ceil(all / 2) : all;
      P.push(read(t, a));
      if (all > a) P.push({ k0: 'mem', min: all - a, t: t.t });
      if (brk && !k) P.push({ k0: 'brk', min: brk });
    }); else { P[0].min += rest; if (brk) P.push({ k0: 'brk', min: brk }); }
    if (xm) P.push({ k0: 'exam', min: xm, k: xk });
  } else {
    const a = Math.round(left * 0.45), b = Math.round(left * 0.3);
    P.push(note ? read(note, a) : { k0: 'read', min: left - b, t: '' });
    if (brk) P.push({ k0: 'brk', min: brk });
    if (note) P.push({ k0: 'mem', min: b, n: note.n, t: note.t }, { k0: 'cards', min: left - a - b, n: note.n });
    else P.push({ k0: 'mem', min: b, t: folderName(f) });
  }
  return P.map(x => ({ ...x, on: 1 }));
}

/* ---------- prepararla ---------- */
function stSetup(f) {
  const L = sbAll();
  if (ST) return toast(LX('Ya hay una sesión en marcha', 'There is already a session running'));
  if (!L.length) return openView('study');
  f = L.includes(f) ? f : L[0];
  let T = S.settings.stt0 || 25, P = [];
  const d = modal(`<h2>${LX('Sesión de estudio', 'Study session')}</h2>${L.length > 1 ? `<div class="sb-cs" role="radiogroup" aria-label="${LX('Asignatura', 'Subject')}">${L.map(p => `<button type="button" role="radio" data-f="${esc(p)}"><u style="background:${sbCol(p)}"></u><span translate="no">${esc(folderName(p))}</span></button>`).join('')}</div>` : `<p class="small" translate="no">${esc(folderName(f))}</p>`}<div class="sg st-t" role="group" aria-label="${LX('Tiempo', 'Time')}">${[15, 25, 45, 60].map(m => `<button type="button" data-m="${m}">${m} min</button>`).join('')}</div><ol class="st-p"></ol><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri" data-go autofocus>${LX('Empezar', 'Start')}</button></div>`);
  d.classList.add('stm');
  const sum = () => P.reduce((a, s) => a + (s.on ? s.min : 0), 0);
  const list = () => {
    d.querySelector('.st-p').innerHTML = P.map((s, i) => `<li class="${s.on ? '' : 'off'}"><i>${sv(STK[s.k0][0], 20)}</i><span><b translate="no">${esc(stName(s))}</b><small>${esc(stWhy(s))}</small></span><button type="button" class="st-m" data-i="${i}" aria-label="${LX('Cambiar los minutos', 'Change the minutes')}">${s.min} min</button><button type="button" class="st-o" role="switch" aria-checked="${!!s.on}" data-o="${i}" aria-label="${esc(stName(s))}"></button></li>`).join('');
    const go = d.querySelector('[data-go]');
    go.disabled = !sum();
    go.textContent = LX(`Empezar · ${sum()} min`, `Start · ${sum()} min`);
  };
  const draw = () => {
    d.querySelectorAll('[data-f]').forEach(b => { const on = b.dataset.f === f; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    d.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === T));
    P = stPlan(f, T);
    list();
  };
  draw();
  d.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.f) { f = b.dataset.f; draw(); } else if (b.dataset.m) { T = +b.dataset.m; S.settings.stt0 = T; save(); draw(); } else if (b.dataset.o) { P[+b.dataset.o].on ^= 1; list(); d.querySelector(`[data-o="${b.dataset.o}"]`).focus(); } else if (b.dataset.i) { const s = P[+b.dataset.i], O = [2, 3, 5, 8, 10, 15, 20, 30, 45]; s.min = O.find(m => m > s.min) || O[0]; list(); d.querySelector(`[data-i="${b.dataset.i}"]`).focus(); } else if ('go' in b.dataset) { const L2 = P.filter(s => s.on); closeModal(true); setTimeout(() => stStart(f, L2), 200); }
  });
}

/* ---------- hacerla ---------- */
const stEl = document.createElement('section');
stEl.id = 'stp';
stEl.hidden = true;
stEl.setAttribute('aria-label', 'Sesión');
document.body.append(stEl);
function stStart(f, P) {
  if (editing) commitEdit();
  ST = { f, P, i: -1, t: Date.now(), at: Date.now(), left: 0, s: 0, a: sbStat(f).pct, sb: document.body.classList.contains('sb-open'), iv: 0 };
  if (!onPhone() && ST.sb) toggleSidebar(false);
  document.body.classList.add('st-on');
  try { navigator.wakeLock?.request('screen').then(l => (ST ? (ST.wl = l) : l.release()), () => 0); } catch (e) { /* sin permiso: la pantalla se apaga como siempre */ }
  ST.iv = setInterval(stTick, 1000);
  stGo(0);
}
function stGo(i) {
  if (!ST) return;
  if (i >= ST.P.length) return stEnd();
  const s = ST.P[i];
  ST.i = i; ST.left = s.min * 60; ST.at = Date.now(); ST.pau = 0; ST.hot = 0;
  stTidy();
  if (DW) nbClose();
  closePop(false);
  if (s.k0 === 'rev') { s.g0 = S.log.length; startReview({ cards: s.cards.filter(c => S.notes[c.note]), label: folderName(ST.f), sb: ST.f }); }
  else if (s.k0 === 'exam') pxStart('f:' + ST.f, { n: s.k, how: (S.settings.px || {}).how || 'mix', fix: 1, time: 0 });
  else if (s.k0 === 'cards' && S.notes[s.n]) { openNote(s.n); setTimeout(() => ST && nbCards(S.notes[s.n]), 350); }
  else if (s.k0 === 'mem') { const n = mkNote([LX(`Lo que recuerdo de ${s.t}`, `What I remember about ${s.t}`), ''], { folder: ST.f }); ST.mem = n.id; openNote(n.id); if (!onPhone()) editBlock(n.blocks[1].id); }
  else if (s.k0 === 'read') { if (S.notes[s.n]) openNote(s.n, s.b ? { block: s.b } : {}); else newNoteOpen(ST.f); }
  stDraw();
  if (onPhone()) phSync();
}
/* si no se ha escrito nada de memoria, esa nota no se queda */
function stTidy() {
  const n = S.notes[ST?.mem];
  if (editing) commitEdit();
  if (n && n.blocks.slice(1).every(b => !b.text.trim())) n.blocks[0].text = ''; // vacía del todo: se va sola al abrir otra
  if (ST) ST.mem = '';
}
function stTick() {
  if (!ST || !S) return;
  const now = Date.now(), s = ST.P[ST.i], d = Math.min((now - ST.at) / 1000, Math.max(60, ST.left + 60));
  ST.at = now;
  if (ST.pau) return;
  ST.left -= d;
  if (s.k0 !== 'brk') { ST.s += d; sttAdd(ST.f, d); }
  const done = s.k0 === 'rev' ? mode === 'review' && !RV.px && RV.i >= RV.cards.length : s.k0 === 'exam' ? !!PX?.done : false, hot = done || ST.left <= 0;
  if (s.k0 === 'exam' && PX?.done && !s.m) { s.m = [PX.Q.filter(q => q.ok).length, PX.Q.length]; }
  if (hot && !ST.hot) { ST.hot = 1; if (!done) navigator.vibrate?.(20); return stDraw(); }
  const t = stEl.querySelector('.st-c');
  if (t) t.textContent = stClock();
  stEl.style.setProperty('--p', Math.min(1, 1 - ST.left / (s.min * 60)));
}
const stClock = () => { const s = Math.max(0, Math.ceil(ST.left)); return ST.left <= 0 ? LX('Tiempo', 'Time') : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function stDraw() {
  const s = ST.P[ST.i], brk = s.k0 === 'brk', last = ST.i === ST.P.length - 1;
  stEl.className = (brk ? 'brk' : '') + (ST.hot ? ' hot' : '');
  stEl.hidden = false;
  stEl.style.setProperty('--p', Math.min(1, 1 - ST.left / (s.min * 60)));
  const b = (k, l, i, c = '') => `<button data-st="${k}" class="${c}" aria-label="${l}" title="${l}">${i}</button>`, pau = b('pau', ST.pau ? LX('Seguir', 'Resume') : LX('Pausa', 'Pause'), sv(ST.pau ? '<path d="M8 5.500l10.500 6.500L8 18.500z"/>' : '<path d="M8.500 6v12M15.500 6v12"/>', 20));
  stEl.innerHTML = brk ? `<div class="st-b"><h2>${LX('Descansa', 'Take a break')}</h2><p class="st-c" role="timer">${stClock()}</p><p>${LX('Levántate, bebe agua y mira lejos.', 'Stand up, drink some water and look into the distance.')}</p><div class="act">${b('end', LX('Terminar', 'Finish'), LX('Terminar', 'Finish'), 'btn')}${b('next', LX('Seguir ya', 'Continue now'), LX('Seguir ya', 'Continue now'), 'btn pri')}</div></div>`
    : `<div class="st-r"><i>${sv(STK[s.k0][0], 19)}</i><span class="st-n"><b translate="no">${esc(stName(s))}</b><small><span class="st-c" role="timer">${stClock()}</span> · ${LX('paso', 'step')} ${ST.i + 1} ${LX('de', 'of')} ${ST.P.length}</small></span>${pau}${b('next', last ? LX('Terminar', 'Finish') : LX('Siguiente', 'Next'), ST.hot ? `<span>${last ? LX('Terminar', 'Finish') : LX('Siguiente', 'Next')}</span>` : sv('<path d="M6 5.500l8.500 6.500L6 18.500zM18 5.500v13"/>', 20), 'st-x')}${b('end', LX('Dejar la sesión', 'Leave the session'), sv(PI.x, 19))}</div>`;
}
stEl.addEventListener('click', e => {
  const k = e.target.closest('[data-st]')?.dataset.st;
  if (!k || !ST) return;
  if (k === 'pau') { ST.pau = ST.pau ? 0 : 1; ST.at = Date.now(); stDraw(); } else if (k === 'next') stGo(ST.i + 1);
  else if (k === 'end') { if (ST.s < 60) return stStop(); pxAsk(LX('¿Terminar la sesión?', 'Finish the session?'), LX('Lo que llevas se guarda.', 'What you have done is saved.'), LX('Terminar', 'Finish')).then(ok => ok && ST && setTimeout(stEnd, 200)); }
});
function stStop() {
  const x = ST;
  stTidy();
  clearInterval(x.iv);
  x.wl?.release?.();
  ST = null;
  stEl.hidden = true;
  document.body.classList.remove('st-on');
  if (editing) commitEdit();
  if (DW) nbClose();
  if (PX) { clearInterval(PX.iv); PX = null; }
  if (!onPhone() && x.sb) toggleSidebar(true);
  sbOpen(x.f);
  return x;
}
/* cómo ha ido */
function stEnd() {
  const x = stStop(), ids = new Set(sbStat(x.f).C.map(c => c.id)), G = S.log.filter(l => l.t >= x.t && ids.has(l.id)), ok = G.filter(l => l.g > 0).length, ex = x.P.find(s => s.m)?.m, b = sbStat(x.f).pct;
  if (x.s < 30) return;
  (S.sess ||= []).push({ t: x.t, f: x.f, s: Math.round(x.s), r: G.length, ok, a: x.a, b, ...(ex ? { m: ex[0], k: ex[1] } : {}) });
  if (S.sess.length > 300) S.sess.shift();
  save();
  renderView();
  const up = b != null && x.a != null ? b - x.a : 0, row = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  setTimeout(() => { const d = modal(`<div class="st-e">${sbRing(b, 128)}<h2>${LX('Sesión terminada', 'Session finished')}</h2><p>${up > 0 ? LX(`${folderName(x.f)} ha subido ${up} ${up === 1 ? 'punto' : 'puntos'}.`, `${folderName(x.f)} went up ${up} ${up === 1 ? 'point' : 'points'}.`) : esc(folderName(x.f))}</p><div class="st-g">${row(sttTxt(x.s), LX('de estudio', 'of study'))}${G.length ? row(G.length, LX(G.length === 1 ? 'tarjeta' : 'tarjetas', G.length === 1 ? 'card' : 'cards')) + row(Math.round((ok / G.length) * 100) + ' %', LX('bien', 'right')) : ''}${ex ? row(pxNote(...ex), LX('en el examen', 'in the exam')) : ''}</div></div><div class="act"><button class="btn" data-again>${LX('Otra sesión', 'Another session')}</button><button class="btn pri" data-close autofocus>${LX('Listo', 'Done')}</button></div>`); d.classList.add('stf'); d.querySelector('[data-again]').onclick = () => { closeModal(true); setTimeout(() => stSetup(x.f), 200); }; }, 250);
}
CMDS.push({ id: 'session', g: 'Nota', note: 1, label: 'Sesión de estudio', d: 'Kerno la prepara: repaso, lo que flojea y un examen corto', kw: 'estudiar sesion pomodoro tiempo concentracion temporizador study session timer focus', gl: '◷', run: () => setTimeout(() => stSetup(sbUp(S.notes[cur]?.folder || '')), 30) },
  { id: 'subject', g: 'Nota', note: 1, label: 'Nueva asignatura', d: 'Con su color y la fecha de su examen', kw: 'asignatura materia curso clase subject course', gl: '▤', run: () => setTimeout(() => sbDialog(), 30) });
