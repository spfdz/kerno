/* ---------- el chat de Kerno ----------
   Una conversación con tus notas: con todas o con las notas y carpetas que se elijan. Contesta y dice de dónde sale, y si se
   le pide un cambio lo deja preparado en la nota, en gris, para aceptarlo o no. Las conversaciones se guardan en el dispositivo:
   S.chats = [{ id, t, title, notes, folders, msgs: [{ r: 'u' | 'a', x, src, ed, st }] }]. La lista está en chat-list.js. */
const CH = { id: null, el: null, run: null };
const CXI = {
  send: '<path d="M12 19V5.5M6 11l6-6 6 6"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/>',
  hist: '<path d="M4 6.500h16M4 12h16M4 17.500h10"/>'.replace(/\.500/g, '.5'), add: '<path d="M20 11.500a7.500 7.500 0 0 1-7.500 7.500H5l1.600-2.600A7.500 7.500 0 1 1 20 11.500zM12.500 8.500v6M9.500 11.500h6"/>'.replace(/\.(\d)00/g, '.$1'),
  note: '<path d="M7 3.500h7l4 4v13H7z"/><path d="M14 3.500v4h4M9.500 12h6M9.500 15.500h4"/>'.replace(/\.500/g, '.5'), copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  put: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M12.500 11v6M9.500 14h6"/>'.replace(/\.500/g, '.5'), see: '<path d="M9 6l6 6-6 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="M6 9l6 6 6-6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const cxAll = () => notesList().filter(n => !n.lk); // una nota protegida no entra en el chat
const chats = () => S.chats || (S.chats = []);
const chatOf = id => chats().find(c => c.id === id);
const chatNow = () => chatOf(CH.id);
const chatNew = (o = {}) => ({ id: uid(), t: Date.now(), title: '', notes: o.notes || [], folders: o.folders || [], msgs: [] });
function chatSave(c) {
  c.t = Date.now();
  const L = chats(), i = L.indexOf(c);
  if (i > 0) L.splice(i, 1);
  if (i) L.unshift(c);
  c.msgs = c.msgs.slice(-400);
  save();
  clDraw();
}
/* las notas elegidas; null si son todas */
function chatScope(c) {
  if (!c.notes.length && !c.folders.length) return null;
  const N = c.notes.map(id => S.notes[id]).filter(n => n && !n.lk && !isEmpty(n)), F = cxAll().filter(n => c.folders.some(f => n.folder === f || n.folder.startsWith(f + '/')));
  return [...new Set([...N, ...F])];
}

/* ---------- la pantalla ---------- */
const cxBtn = (k, ic, l, c = 'ib') => `<button class="${c}" data-cx="${k}" aria-label="${l}" title="${l}">${sv(ic, 22)}</button>`;
function chatOpen(o = {}) {
  if (editing) commitEdit();
  closePanel();
  closePop(false);
  if (!$('#pal').hidden) closePalette();
  const last = chats().find(c => !c.arch);
  if (o.id) CH.id = o.id;
  else if (o.notes || o.fresh || !last || Date.now() - last.t > 30 * 60e3) { const c = chatNew(o); CH.id = c.id; CH.tmp = c; } else CH.id = last.id;
  CH.tab = !!o.tab && onPhone();
  if (!CH.el) {
    const el = CH.el = document.createElement('section');
    el.id = 'cx';
    el.className = 'cx';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', L('Chat de KernoAI', 'KernoAI chat'));
    el.innerHTML = `<aside class="cxl" aria-label="${L('Tus chats', 'Your chats')}"></aside><div class="cx-mn"></div>`;
    document.body.append(el);
    CH.list = false;
    CL.q = '';
    CL.arch = false;
    CL.on = true; // al abrir KernoAI se ven los chats
    chatWire(el);
    clWire(el);
    clMake();
  }
  CH.el.classList.toggle('root', CH.tab);
  clLay();
  chatPaint();
  kaiWarm();
  $('#tipB')?.remove();
  phSync();
  renderSidebar();
  if (!onPhone()) setTimeout(() => { if (CH.el && !CH.el.contains(document.activeElement)) CH.el.querySelector('textarea')?.focus({ preventScroll: true }); }, 60);
}
function chatClose() {
  const el = CH.el;
  if (!el) return;
  CH.el = null;
  CH.list = false;
  document.body.classList.remove('cxls');
  window.CSS?.highlights?.delete('seekpv');
  if (el.contains(document.activeElement)) document.activeElement.blur();
  el.classList.add('out');
  el.removeAttribute('id');
  oSync();
  el.inert = true;
  setTimeout(() => el.remove(), RM() ? 0 : 200);
  phSync();
  renderSidebar();
}
const cxC = () => (CH.tmp?.id === CH.id ? CH.tmp : chatNow()) || (CH.tmp = chatNew(), CH.id = CH.tmp.id, CH.tmp);
/* lo que se puede pedir de entrada, con lo que hay en las notas */
function chatIdeas(c) {
  const sc = chatScope(c), one = sc?.length === 1, n = one ? titleOf(sc[0]) : '';
  return one ? [L('Resume esta nota', 'Summarise this note'), L('¿Qué queda por hacer?', 'What is left to do?'), L('Corrige la ortografía de la nota', 'Fix the spelling of the note'), L('Añade a la nota los siguientes pasos', 'Add the next steps to the note')]
    : sc ? [L('Resume lo más importante', 'Summarise the most important things'), L('¿Qué queda por hacer?', 'What is left to do?'), L('¿Qué fechas hay?', 'What dates are there?')]
      : [L('¿Qué tengo esta semana?', 'What do I have this week?'), L('¿Qué tareas van atrasadas?', 'Which tasks are overdue?'), L('Resume mis últimas notas', 'Summarise my latest notes'), L('Crea una nota para planear el fin de semana', 'Create a note to plan the weekend')];
}
function chatScopeHTML(c) {
  const all = !c.notes.length && !c.folders.length, chip = (k, id, ic, t) => `<span class="cx-c">${ic}<b>${esc(t)}</b><button data-cxrm="${k}:${esc(id)}" aria-label="${L('Quitar', 'Remove')} ${esc(t)}">${sv(CXI.x, 13)}</button></span>`;
  return `<button class="cx-p" data-cx="pick" aria-haspopup="dialog">${sv(all ? CXI.note : '<path d="M12 5v14M5 12h14"/>', 16)}${all ? `<b>${L('Todas tus notas', 'All your notes')}</b>${sv(CXI.chev, 13)}` : `<span class="vh">${L('Elegir notas', 'Choose notes')}</span>`}</button>${c.folders.map(f => chip('f', f, folIco(f), folderName(f))).join('')}${c.notes.filter(id => S.notes[id]).map(id => chip('n', id, isIco(S.notes[id].icon) ? icoHTML(S.notes[id].icon, 15) : sv(CXI.note, 15), titleOf(S.notes[id]))).join('')}`;
}
function chatMsg(c, m, i) {
  if (m.r === 'u') return `<div class="cx-m u" data-m="${i}"><div>${esc(m.x).replace(/\n/g, '<br>')}</div></div>`;
  const V = CH.rev?.m === m, run = m.st === 'run' || V, open = (id, t) => `<button data-cxnote="${id}">${isIco(S.notes[id]?.icon) ? icoHTML(S.notes[id].icon, 14) : sv(CXI.note, 14)}<span>${esc(t)}</span></button>`;
  let h = m.x && !V ? renderPreview(cxT(m.x)) : '';
  if (run && !m.x) h = `<div class="cx-w"><span class="cx-st">${esc(m.sx || L('Pensando…', 'Thinking…'))}</span></div>`;
  if (m.er) h = `<div class="kai-err">${esc(m.er)}</div>`;
  const ed = m.ed && S.notes[m.ed.n], left = ed ? (ed.props || []).filter(p => m.ed.p.includes(p.id)).length : 0;
  const src = (m.src || []).filter(id => S.notes[id]);
  return `<div class="cx-m a${run ? ' run' : ''}${run && !m.x ? ' wait' : ''}" data-m="${i}"><span class="cx-av" aria-hidden="true">${FACE.svg(28)}</span><div class="cx-t"><div class="cx-x">${h}</div>
    ${m.no && !V ? `<p class="cx-no">${L('No he encontrado nada en tus notas: esto lo contesta KernoAI por su cuenta.', 'I found nothing in your notes: KernoAI answers this on its own.')}</p>` : ''}
    ${ed && !V ? `<div class="cx-ed"><span>${isIco(ed.icon) ? icoHTML(ed.icon, 20) : sv(CXI.note, 20)}</span><div><b>${esc(titleOf(ed))}</b><small>${left ? (left === 1 ? L('1 cambio por decidir', '1 change to decide') : L(`${left} cambios por decidir`, `${left} changes to decide`)) : L('Decidido', 'Decided')}</small></div><button class="btn sm${left ? ' pri' : ''}" data-cxsee="${i}">${left ? L('Ver cambios', 'See changes') : L('Abrir', 'Open')}</button></div>` : ''}
    ${m.mk && !V ? `<div class="cx-ed"><span>${sv(CXI.put, 20)}</span><div><b>${esc(m.mk.t)}</b><small>${m.mk.id && S.notes[m.mk.id] ? L('Nota creada', 'Note created') : L('Nota nueva', 'New note')}</small></div><button class="btn sm${m.mk.id ? '' : ' pri'}" data-cxmk="${i}">${m.mk.id && S.notes[m.mk.id] ? L('Abrir', 'Open') : L('Crear', 'Create')}</button></div>` : ''}
    ${m.ask && !V ? `<div class="cx-q">${m.ask.map(id => S.notes[id] ? `<button data-cxto="${id}">${esc(titleOf(S.notes[id]))}</button>` : '').join('')}<button data-cxto="">${L('Elegir otra…', 'Choose another…')}</button></div>` : ''}
    ${m.go && !V ? `<button class="btn sm" data-cxgo="${m.go}">${m.go === 'ia' ? L('Ir a KernoAI', 'Go to KernoAI') : L('Abrir Inicio', 'Open Home')}</button>` : ''}
    ${src.length && !run ? `<div class="cx-src"><small>${L('De', 'From')}</small>${src.map(id => open(id, titleOf(S.notes[id]))).join('')}</div>` : ''}
    ${!run && m.x && !m.ed && !m.ask ? `<div class="cx-act">${cxBtn('copy', CXI.copy, L('Copiar', 'Copy'), 'ib sm')}<button class="cx-put" data-cx="put">${sv(CXI.put, 17)}<span>${L('Poner en una nota', 'Put in a note')}</span></button></div>` : ''}</div></div>`;
}
function chatPaint() {
  const el = CH.el, c = cxC(), old = el.querySelector('textarea')?.value || '';
  if (CH.pend) { const p = CH.pend; CH.pend = null; if (p.c === c.id) setTimeout(() => chatSend(p.q), 0); }
  window.CSS?.highlights?.delete('seekpv');
  el.querySelector('.cx-mn').innerHTML = `<header class="cx-h"></header>
    <div class="cx-l" role="log" aria-live="polite"><div class="cx-i"></div></div>
    <div class="cx-b"><div class="cx-s"></div><form class="cx-f"><textarea rows="1" aria-label="${L('Escribe a KernoAI', 'Write to KernoAI')}" placeholder="${L('Escribe a KernoAI…', 'Message KernoAI…')}"></textarea><button class="cx-go" aria-label="${L('Enviar', 'Send')}">${sv(CXI.send, 22)}</button></form></div>`;
  el.querySelector('textarea').value = old;
  chatHead();
  clDraw();
  chatBar();
  chatList(true);
  chatEnd(true);
}
/* la cabecera: el nombre abre lo que se puede hacer con la conversación */
function chatHead() {
  const h = CH.el?.querySelector('.cx-h'), c = h && cxC();
  if (!h) return;
  const has = c.msgs.length > 0, col = clOn();
  h.innerHTML = `${cxBtn('close', onPhone() ? CXI.back : CXI.x, onPhone() ? L('Volver', 'Back') : L('Cerrar', 'Close'))}${has ? `<button class="cx-tt" data-cx="menu" aria-haspopup="menu" title="${L('Opciones del chat', 'Chat options')}">${c.pin ? sv(PI.pin, 14) : ''}<b translate="no">${esc(clTitle(c))}</b>${sv(CXI.chev, 14)}</button>` : CH.tab ? `<h1>Chat</h1>` : `<b>${L('Chat nuevo', 'New chat')}</b>`}${col ? '' : cxBtn('new', CXI.add, L('Chat nuevo', 'New chat')) + (onPhone() ? cxBtn('hist', clWide() ? CLI.side : CXI.hist, L('Tus chats', 'Your chats')) : '')}`;
}
function chatList(hello) {
  const el = CH.el, c = cxC(), box = el?.querySelector('.cx-i');
  if (!box) return;
  box.innerHTML = c.msgs.length ? c.msgs.map((m, i) => chatMsg(c, m, i)).join('') : `<div class="cx-0"><button type="button" class="cx-face" aria-label="Kerno"><canvas aria-hidden="true"></canvas></button><h2>${L('¿Qué quieres saber o cambiar?', 'What do you want to know or change?')}</h2><p>${L('Todo pasa en tu dispositivo.', 'Everything happens on your device.')}</p><div>${chatIdeas(c).map(x => `<button data-cxask>${esc(x)}</button>`).join('')}</div></div>`;
  if (!c.msgs.length) for (const l = el.querySelector('.cx-l'), I = box.querySelectorAll('[data-cxask]'), k = { n: I.length }; k.n > 2 && l.scrollHeight > l.clientHeight + 1;) I[--k.n].remove(); // las que caben sin tener que bajar
  if (!c.msgs.length) FACE.put(box.querySelector('.cx-face'), el.querySelector('.cx-l'), hello);
  chatLava();
  chatEnd(true);
}
function chatBar() {
  const el = CH.el, c = cxC();
  if (!el) return;
  el.querySelector('.cx-s').innerHTML = chatScopeHTML(c);
  const t = el.querySelector('textarea'), go = el.querySelector('.cx-go'), run = !!CH.run;
  go.innerHTML = sv(run ? CXI.stop : CXI.send, 22);
  go.setAttribute('aria-label', run ? L('Detener', 'Stop') : L('Enviar', 'Send'));
  go.disabled = !run && !t.value.trim();
  chatGrow(t);
}
const chatGrow = t => { t.style.height = 'auto'; t.style.height = t.value ? Math.min(t.scrollHeight, 140) + 'px' : ''; }; // vacío, siempre una línea
// se sigue lo último mientras no se haya subido a leer otra cosa
function chatEnd(force) { const l = CH.el?.querySelector('.cx-l'); if (l?.querySelector('.cx-0')) return; if (l && (force || l.scrollHeight - l.scrollTop - l.clientHeight < 120)) l.scrollTop = l.scrollHeight; }
const chatLava = () => FACE.think(CH.el?.querySelector('.cx-m.wait .cx-av')); // mientras piensa
// el mensaje, si está a la vista
const chatEl = (c, m) => (CH.el && CH.id === c.id ? CH.el.querySelector(`[data-m="${c.msgs.indexOf(m)}"]`) : null);
function chatDraw(c, m, cls) {
  if (!CH.el || CH.id !== c.id) return;
  const el = chatEl(c, m);
  if (!el) return chatList();
  el.outerHTML = chatMsg(c, m, c.msgs.indexOf(m));
  chatLava();
  if (cls) { chatEl(c, m)?.classList.add(cls); if (!RM()) return chatGlide(); }
  chatEnd();
}
/* baja hasta el final sin salto, si se estaba leyendo lo último */
function chatGlide() {
  const l = CH.el?.querySelector('.cx-l');
  if (!l || l.scrollHeight - l.scrollTop - l.clientHeight > 260) return;
  let y = l.scrollTop, t = performance.now();
  const go = now => {
    const end = l.scrollHeight - l.clientHeight, dt = Math.min(.1, Math.max(0, now - t) / 1000);
    t = now;
    if (Math.abs(l.scrollTop - y) > 2 || end - y < .5 || !l.isConnected) return; // la ha movido quien lee, o ya está
    y = Math.min(end, y + Math.max(.4, (end - y) * dt * 9));
    l.scrollTop = y;
    requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}
/* lo que está haciendo, sin rehacer el mensaje: una frase se va y entra la otra */
function chatSay(c, m) {
  const o = chatEl(c, m)?.querySelector('.cx-st');
  if (!o) return chatDraw(c, m);
  if (o.textContent === m.sx) return;
  const n = o.cloneNode();
  n.textContent = m.sx;
  o.replaceWith(n);
  if (!RM()) n.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

/* ---------- cómo aparece la respuesta ----------
   Las palabras no salen según llegan, a tirones, sino a un ritmo constante y cada una con un fundido: se va siempre un poco
   por detrás de la IA (un segundo, más o menos) y ese margen absorbe los parones. La vista acompaña sin saltos.
   V = { m, n: cuántas se ven, v: palabras por segundo, W: las que hay, at: cuándo salió cada una } */
const CXF = 520; // lo que tarda en verse del todo una palabra
function revOn(c, m) {
  if (CH.rev?.m === m) return CH.rev;
  revEnd();
  const V = CH.rev = { c, m, n: 0, v: 8, at: [], x: null, box: null, W: [], done: false, t: performance.now(), y: null };
  chatEl(c, m)?.classList.remove('wait');
  const step = now => { if (CH.rev !== V) return; revStep(V, now); requestAnimationFrame(step); };
  requestAnimationFrame(step);
  return V;
}
/* enseña ya todo lo que falte */
function revEnd(cls) {
  const V = CH.rev;
  if (!V) return;
  const free = V.free;
  CH.rev = null;
  const l = CH.el?.querySelector('.cx-l'), y = l?.scrollTop;
  chatDraw(V.c, V.m, cls);
  if (free && l) l.scrollTop = y;
  V.ok?.();
}
function revStep(V, now) {
  const dt = Math.min(.1, Math.max(0, now - V.t) / 1000), el = chatEl(V.c, V.m), box = el?.querySelector('.cx-x');
  V.t = now;
  if (box !== V.box || V.m.x !== V.x) revTree(V, box, now);
  const k = V.W.length, left = k - V.n, want = V.done ? Math.max(26, left / .8) : Math.min(60, Math.max(3, left / .9));
  V.v += (want - V.v) * Math.min(1, dt * (V.done ? 6 : 3));
  const to = Math.min(k, V.n + V.v * dt);
  for (let i = Math.floor(V.n); i < Math.floor(to) || (to === k && i < k); i++) { V.at[i] = now; revWord(V.W[i], 0); }
  V.n = to;
  if (el) revFollow(V, dt);
  if (V.done && to >= k && now - (V.at[k - 1] || 0) > CXF * .6) revEnd('fin');
}
/* El texto con su formato, cada palabra que aún no se ve del todo en su sitio, y lo que no ha salido, sin ocupar. */
const cxT = (x, live) => mthFix(x, true, live); // lo que ha escrito, con sus cuentas como las escribe una persona
function revTree(V, box, now) {
  V.box = box; V.x = V.m.x; V.W = [];
  const l = cxT(V.x, !V.done).split('\n'), z = l.length - 1;
  if (!V.done && (l[z].match(/\*\*/g) || []).length % 2) l[z] = l[z].endsWith('**') ? l[z].slice(0, -2) : l[z] + '**'; // la negrita que aún no se ha cerrado
  const t = document.createElement('div');
  t.innerHTML = (V.html || renderPreview)(l.join('\n'));
  const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), T = [];
  while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 3 ? n.data.trim() && !n.parentElement.closest('svg,style,math') : /^(HR|IMG|BR|math)$/.test(n.tagName)) T.push(n); }
  for (const n of T) {
    if (n.nodeType !== 3) { V.W.push(n); continue; }
    const f = document.createDocumentFragment();
    let plain = '';
    for (const p of n.data.match(/\s*\S+|\s+$/g) || []) {
      const i = V.W.length;
      if (!p.trim()) { plain += p; continue; }
      if (i < V.n - .999 && now - (V.at[i] || 0) > CXF) { plain += p; V.W.push(null); continue; }
      if (plain) { f.append(plain); plain = ''; }
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = p;
      f.append(s); V.W.push(s);
    }
    if (plain) f.append(plain);
    n.replaceWith(f);
  }
  // lo que contiene una palabra que no ha salido tampoco se ve: viñetas, filas, títulos
  for (let i = V.W.length - 1; i >= Math.floor(V.n); i--) for (let e = V.W[i]; e && e !== t; e = e.parentElement) if (!e.querySelector || !revSeen(e, V)) e.classList.add('no'); else break;
  for (let i = Math.max(0, Math.floor(V.n) - 60); i < Math.min(V.W.length, Math.floor(V.n)); i++) if (V.W[i]?.className === 'w') revWord(V.W[i], now - (V.at[i] || 0));
  if (V.n > V.W.length) V.n = V.W.length;
  if (box) box.replaceChildren(...t.childNodes);
}
/* ¿hay ya algo a la vista dentro de esto? */
function revSeen(e, V) { const r = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (r.nextNode()) if (r.currentNode.data.trim()) { const s = r.currentNode.parentElement; return s.className !== 'w' || V.W.indexOf(s) < Math.floor(V.n); } return false; }
function revWord(e, ago) {
  if (!e) return;
  for (let p = e; p && !p.classList.contains('cx-x'); p = p.parentElement) p.classList.remove('no');
  if (e.className !== 'w' && e.tagName !== 'SPAN') return;
  if (ago) e.style.animationDelay = -Math.round(ago) + 'ms';
  e.classList.add('on');
}
/* baja con el texto, suave, mientras no se haya subido a leer */
function revFollow(V, dt) {
  const l = CH.el.querySelector('.cx-l'), end = l.scrollHeight - l.clientHeight;
  if (V.y == null || Math.abs(l.scrollTop - V.y) > 2) { if (V.y != null || end - l.scrollTop > 160) V.free = end - l.scrollTop > 60; V.y = l.scrollTop; }
  if (V.free || end - V.y < .5) return;
  V.y = Math.min(end, V.y + Math.max(.4, (end - V.y) * Math.min(1, dt * 9)));
  l.scrollTop = V.y;
}

/* ---------- elegir de qué se habla ---------- */
/* one: elegir una sola nota. Devuelve lo elegido a fn. */
function chatPick(c, one, fn) {
  const N = new Set(one ? [] : c.notes), F = new Set(one ? [] : c.folders), all = cxAll().sort((a, b) => edOf(b) - edOf(a));
  const d = modal(`<h2>${one ? L('¿En qué nota?', 'In which note?') : L('¿Sobre qué hablamos?', 'What shall we talk about?')}</h2><input class="inp" id="cxq" autocomplete="off" placeholder="${L('Buscar notas y carpetas', 'Search notes and folders')}" aria-label="${L('Buscar notas y carpetas', 'Search notes and folders')}"><div class="cx-pl"></div><div class="act">${one ? `<button class="btn" data-close${onPhone() ? ' autofocus' : ''}>${tr('Cancelar')}</button>` : `<button class="btn" data-none>${L('Todas tus notas', 'All your notes')}</button><button class="btn pri" data-ok${onPhone() ? ' autofocus' : ''}></button>`}</div>`);
  d.classList.add('cx-pk');
  const row = (k, id, ic, t, s, on) => `<button class="cx-r" data-k="${k}" data-id="${esc(id)}"${one ? '' : ` role="checkbox" aria-checked="${on}"`}><i>${ic}</i><span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${one ? '' : `<em>${sv(CXI.check, 15)}</em>`}</button>`;
  const draw = () => {
    const q = nrm(d.querySelector('#cxq').value.trim()), Fs = one ? [] : bkTree().filter(f => !q || nrm(f).includes(q)), Ns = all.filter(n => !q || nrm(titleOf(n)).includes(q)).sort((a, b) => N.has(b.id) - N.has(a.id)).slice(0, 80);
    d.querySelector('.cx-pl').innerHTML = (one && !q ? row('new', '', sv(CXI.put, 19), L('Una nota nueva', 'A new note'), '') : '') + (Fs.length ? `<h4>${tr('Carpetas')}</h4>` + Fs.map(f => { const k = all.filter(n => n.folder === f || n.folder.startsWith(f + '/')).length; return row('f', f, folIco(f), f.replaceAll('/', ' › '), k === 1 ? L('1 nota', '1 note') : L(`${k} notas`, `${k} notes`), F.has(f)); }).join('') : '') + (Ns.length ? `<h4>${tr('Notas')}</h4>` + Ns.map(n => row('n', n.id, isIco(n.icon) ? icoHTML(n.icon, 19) : sv(CXI.note, 19), titleOf(n), n.folder ? folderName(n.folder) : '', N.has(n.id))).join('') : '') || `<p class="cx-none">${L('No hay nada con ese nombre', 'Nothing with that name')}</p>`;
    const ok = d.querySelector('[data-ok]'), k = N.size + F.size;
    if (ok) { ok.textContent = k ? L(`Usar ${k}`, `Use ${k}`) : L('Listo', 'Done'); }
  };
  draw();
  d.querySelector('#cxq').addEventListener('input', draw);
  d.addEventListener('click', e => {
    const r = e.target.closest('.cx-r');
    if (r) {
      const { k, id } = r.dataset;
      if (one) { closeModal(true); return fn(k === 'new' ? null : id); }
      const T = k === 'f' ? F : N, y = d.querySelector('.cx-pl').scrollTop;
      T.has(id) ? T.delete(id) : T.add(id);
      r.setAttribute('aria-checked', T.has(id));
      const ok = d.querySelector('[data-ok]'), t = N.size + F.size;
      ok.textContent = t ? L(`Usar ${t}`, `Use ${t}`) : L('Listo', 'Done');
      d.querySelector('.cx-pl').scrollTop = y;
    }
    if (e.target.closest('[data-none]')) { N.clear(); F.clear(); }
    if (e.target.closest('[data-none],[data-ok]')) { closeModal(true); fn([...N], [...F]); }
  });
}
function chatStart(o) { CH.tmp = chatNew(o); CH.id = CH.tmp.id; if (CH.list) clClose(); chatPaint(); if (!onPhone()) CH.el.querySelector('textarea').focus(); }

/* ---------- los botones ---------- */
function chatWire(el) {
  el.addEventListener('submit', e => { e.preventDefault(); const t = el.querySelector('textarea'); if (CH.run) return chatStop(); const q = t.value.trim(); if (!q) return; t.value = ''; if (onPhone()) t.blur(); chatSend(q); });
  el.addEventListener('input', e => { if (e.target.matches('textarea')) chatBar(); });
  el.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !onPhone() && e.target.matches('textarea')) { e.preventDefault(); if (!CH.run) el.querySelector('form').requestSubmit(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (CL.q && e.target.closest('.cxl-q')) { CL.q = ''; clDraw(); } else chatBack(); }
    e.stopPropagation();
  });
  for (const k of ['pointermove', 'pointerdown']) el.addEventListener(k, e => FACE.look(e.clientX, e.clientY), { passive: true });
  el.addEventListener('click', e => {
    const av = e.target.closest('.cx-av');
    if (av) return FACE.poke(av);
    const b = e.target.closest('button'), c = cxC(), m = c.msgs[b?.closest('[data-m]')?.dataset.m];
    if (!b) return;
    const k = b.dataset.cx;
    if (k === 'close') return chatClose();
    if (k === 'new') return chatStart({ notes: c.notes.slice(), folders: c.folders.slice() });
    if (k === 'hist') return clOpen();
    if (k === 'lback') return chatBack();
    if (k === 'menu') return clMenu(b, c);
    if (b.hasAttribute('data-cla')) { CL.arch = true; clBox().querySelector('.cxl-l').scrollTop = 0; clDraw(); if (!CH.list) return; return phSync(); }
    if (b.hasAttribute('data-clx')) { CL.q = ''; clDraw(); return clBox().querySelector('input').focus(); }
    const row = b.closest('.cxl-r');
    if (row) return b.hasAttribute('data-clm') ? clMenu(b, chatOf(row.dataset.cl), row) : clPick(row.dataset.cl);
    if (k === 'pick') return chatPick(c, false, (N, F) => { c.notes = N; c.folders = F; if (c.msgs.length) chatSave(c); chatBar(); if (!c.msgs.length) chatList(); });
    if (k === 'copy') { navigator.clipboard?.writeText(cxT(m.x)).then(() => toast(L('Copiado', 'Copied')), () => toast(tr('No se pudo copiar'))); return; }
    if (k === 'put') { const sc = chatScope(c), put = id => chatPut(c, m, id); return sc?.length === 1 ? put(sc[0].id) : chatPick(c, true, put); }
    if (b.dataset.cxrm) { const [w, ...r] = b.dataset.cxrm.split(':'), id = r.join(':'); if (w === 'f') c.folders = c.folders.filter(x => x !== id); else c.notes = c.notes.filter(x => x !== id); if (c.msgs.length) chatSave(c); chatBar(); if (!c.msgs.length) chatList(); return; }
    if (b.hasAttribute('data-cxask')) return chatSend(b.textContent);
    if (b.dataset.cxnote) return chatGo(b.dataset.cxnote);
    if (b.dataset.cxsee != null) { const n = S.notes[m.ed.n], p = n?.props?.find(x => m.ed.p.includes(x.id)); return n && chatGo(n.id, p?.id); }
    if (b.dataset.cxmk != null) { if (!m.mk.id || !S.notes[m.mk.id]) { const n = mkNote([m.mk.t, ...mdToBlocks(cxT(m.mk.x))], { folder: c.folders.length === 1 ? c.folders[0] : '' }); m.mk.id = n.id; chatSave(c); renderSidebar(); } return chatGo(m.mk.id); }
    if (b.dataset.cxto != null) { const go = id => { if (!id) return; m.ask = null; m.x = L(`En «${titleOf(S.notes[id])}».`, `In “${titleOf(S.notes[id])}”.`); chatDraw(c, m); chatRun(c, m.q, id); }; return b.dataset.cxto ? go(b.dataset.cxto) : chatPick(c, true, id => go(id || mkNote([L('Nota nueva', 'New note'), '']).id)); }
    if (b.dataset.cxgo) { const g = b.dataset.cxgo; chatClose(); return g === 'ia' ? settingsDialog('ia') : openView(); }
  });
}
/* abre una nota desde el chat; al volver de ella se vuelve al chat */
function chatGo(id, pid) {
  const at = CH.id, from = document.body.dataset.ph;
  chatClose();
  if (pid) propShow(id, pid); else openNote(id);
  if (onPhone()) PH.chat = { n: id, id: at, from, tab: CH.tab };
}
function chatPut(c, m, id) {
  const B = mdToBlocks(cxT(m.x).replace(/\s*\[\d+\]/g, ''));
  if (!B.length) return;
  if (!id) { const h = /^#{1,3} /.test(B[0].text) ? B.shift().text.replace(/^#+ /, '') : c.title || L('Nota nueva', 'New note'), n = mkNote([h, ...B]); save(); renderSidebar(); return chatGo(n.id); }
  const n = S.notes[id], P = propAdd(n, [{ after: n.blocks.at(-1).id, b: B }]);
  m.ed = { n: id, p: P };
  chatSave(c);
  chatGo(id, P[0]);
}

/* ---------- qué se pide ---------- */
const CXQ = /^\W*(que|cual(es)?|quien(es)?|como|cuando|donde|cuant[oa]s?|por que|para que|hay|tengo|es|esta|son|what|which|who|how|when|where|why|is|are|do|does|did|have)\b/;
const CXNEW = /\b(crea\w*|haz\w*|escrib\w*|prepara\w*|genera\w*|redacta\w*|create|make|write|draft|prepare|generate|start)\b.{0,24}?\b(una?|otra|nueva|a|another|new)\s+(nueva\s+|new\s+)?(nota|note)\b/;
const CXADD = /\b(anade\w*|anadir|agrega\w*|incluye\w*|inserta\w*|completa|pon|ponle|ponme|mete|add|append|insert|include|put)\b/;
const CXALL = /\b(corrig\w+|corregir|mejora\w*|reescrib\w+|acorta\w*|alarga\w*|simplifica\w*|traduc\w+|resumela|fix|proofread|improve|rewrite|shorten|lengthen|simplify|translate)\b/;
const CXCHG = /\b(cambia\w*|sustitu\w+|reemplaza\w*|quita\w*|elimina\w*|borra\w*|marca\w*|desmarca\w*|renombra\w*|pasa\w*|convierte\w*|convertir|orden\w+|reordena\w*|reorganiza\w*|actualiza\w*|change|replace|remove|delete|tick|untick|mark|rename|convert|turn|sort|reorder|reorgani[sz]e|update|move)\b/;
function chatKind(q) {
  const k = nrm(q).trim(), ask = /^\W*(puedes|podrias|me puedes|can you|could you|please|por favor)\b/.test(k);
  if (CXNEW.test(k)) return 'new';
  if (CXQ.test(k) && !ask) return '';
  if (/:\s*\S+(\s+\S+){3}/.test(q) && CXALL.test(k)) return ''; // «traduce esto: …» no es de ninguna nota
  return CXADD.test(k) && !/^\W*(cambia|borra|quita|elimina|change|delete|remove)/.test(k) ? 'add' : CXALL.test(k) ? 'all' : CXCHG.test(k) ? 'chg' : '';
}
/* la nota de la que se habla: la única elegida, la que se nombra, la última que se cambió */
function chatTarget(c, q) {
  const sc = chatScope(c), P = sc || cxAll(), k = ' ' + nrm(q) + ' ';
  if (sc?.length === 1) return sc[0];
  const by = P.map(n => ({ n, t: nrm(titleOf(n)).replace(/[^\p{L}\p{N}]+/gu, ' ').trim() })).filter(x => x.t.length > 3 && k.replace(/[^\p{L}\p{N}]+/gu, ' ').includes(x.t)).sort((a, b) => b.t.length - a.t.length);
  if (by[0]) return by[0].n;
  const last = c.msgs.slice(-7).reverse().find(m => m.ed && S.notes[m.ed.n]);
  return last ? S.notes[last.ed.n] : null;
}

/* ---------- contestar ---------- */
function chatStop() { if (!CH.run) return; CH.run.stop = true; if (DK.curReq) inv('ai_stop', { req: DK.curReq }); }
function chatSend(q) {
  const c = cxC();
  if (CH.run) return;
  clHush();
  revEnd();
  if (CH.tmp === c) CH.tmp = null;
  delete c.arch;
  if (!c.msgs.length && !c.by) c.title = clFirst(q);
  c.msgs.push({ r: 'u', x: q });
  chatSave(c);
  clLay();
  chatHead();
  chatList();
  CH.el?.querySelector('.cx-m.u:last-child')?.classList.add('in');
  return chatRun(c, q);
}
async function chatRun(c, q, to) {
  const m = { r: 'a', x: '', st: 'run' }, R = CH.run = { c, m, stop: false }, t0 = Date.now();
  c.msgs.push(m);
  if (CH.id === c.id && CH.el) { CH.el.querySelector('.cx-i').insertAdjacentHTML('beforeend', chatMsg(c, m, c.msgs.length - 1)); chatEl(c, m).classList.add('in'); chatLava(); chatEnd(true); chatBar(); }
  R.say = t => { m.sx = t; if (!m.x) chatSay(c, m); };
  R.put = t => { m.x = aiClean(t); if (!m.x) return; if (RM()) chatDraw(c, m); else revOn(c, m); };
  try { await chatDo(c, m, q, R, to && S.notes[to]); if (R.stop && !m.x && !m.ed && !m.mk) m.x = L('Detenido.', 'Stopped.'); } catch (e) {
    if (R.stop) m.x = m.x || L('Detenido.', 'Stopped.');
    else if (String(e.message || e) === 'no-model') { if (EXT.aiOffSay?.()) m.x = L('KernoAI está apagada en este teléfono.', 'KernoAI is off on this phone.'); else { closeModal(true); m.x = L('Para contestar necesito KernoAI, que se descarga una sola vez.', 'To answer I need KernoAI, which is downloaded only once.'); } m.go = 'ia'; } else m.er = kerr(String(e.message || e)).slice(0, 300);
  }
  delete m.st;
  delete m.sx;
  CH.run = null;
  if (chats().includes(c)) chatSave(c);
  chatBar();
  if (!R.stop && Date.now() - t0 > 5000) buzz('ok'); // ha tardado: se nota que ya está, aunque se mire a otro lado
  if (!c.by && m.x && !m.er && !R.stop) setTimeout(() => clAuto(c), 400);
  // termina de salir lo que falte, también lo que se contesta de golpe; si se ha parado, se queda como está
  if (m.x && !m.er && !R.stop && !RM() && chatEl(c, m)) { const V = revOn(c, m); V.done = true; return new Promise(ok => { V.ok = ok; }); }
  if (CH.rev?.m === m) revEnd(); else chatDraw(c, m, 'fin');
}
const chatDay = () => new Date().toLocaleDateString(EN() ? 'en-GB' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
async function chatDo(c, m, q, R, to) {
  const sc = chatScope(c), kind = to ? chatKind(q) || 'chg' : chatKind(q);
  if (!kind && !sc) {
    // lo que Kerno sabe hacer solo se contesta al momento
    const J = jot(q), W = J && capture(J, { said: 1 });
    if (W) { m.x = (W.items.length > 1 ? L('Apuntado:', 'Noted down:') : L('Apuntado:', 'Noted down:')) + '\n' + W.items.map(x => `- ${x.txt}${x.d ? ' · ' + dayLabel(x.d) : ''}${x.t ? ' · ' + x.t : ''}`).join('\n'); m.src = [W.n.id]; m.go = 'home'; return; }
    const A = agenda(q);
    if (A) { m.x = A.items.length ? `**${A.name}**\n${agendaMd(A)}` : L('No tienes nada apuntado para eso.', 'You have nothing noted down for that.'); if (A.late) m.x += `\n${A.late === 1 ? L('Además hay 1 tarea atrasada.', 'There is also 1 overdue task.') : L(`Además hay ${A.late} tareas atrasadas.`, `There are also ${A.late} overdue tasks.`)}`; m.src = [...new Set(A.items.map(x => x.n))].slice(0, 4); m.go = 'home'; return; }
    const H = howTo(q);
    if (H) { m.x = `**${H[0].t[EN() ? 1 : 0]}**\n${H[0].a[EN() ? 1 : 0].replace(/Ctrl\+/g, MOD)}`; return; }
  }
  await aiStatus();
  if (!aiModel()) throw new Error('no-model');
  if (!DK.ai?.running) R.say(L('Preparando KernoAI…', 'Getting KernoAI ready…'));
  if (kind === 'new') return chatMake(c, m, q, R, sc);
  if (kind) {
    const n = to || chatTarget(c, q);
    if (!n) { m.x = L('¿En qué nota lo hago?', 'In which note shall I do it?'); m.ask = (sc || cxAll().sort((a, b) => edOf(b) - edOf(a))).slice(0, 5).map(x => x.id); m.q = q; return; }
    return chatEdit(c, m, q, R, n, kind);
  }
  return chatTell(c, m, q, R, sc);
}
/* las dos últimas vueltas, para que «¿y el martes?» se entienda */
const chatPast = (c, m) => c.msgs.slice(0, c.msgs.indexOf(m) - 1).filter(x => x.x && !x.er).slice(-4).map(x => ({ role: x.r === 'u' ? 'user' : 'assistant', content: x.x.replace(/\s*\[\d+\]/g, '').slice(0, 700) }));
async function chatTell(c, m, q, R, sc) {
  // «resume mis últimas notas»: no se busca por palabras
  const late = !sc && /\b(ultimas|recientes|latest|recent|last)\b/.test(nrm(q)) && /\b(notas|notes)\b/.test(nrm(q)), past = chatPast(c, m), room = roomy();
  const T = late ? cxAll().sort((a, b) => edOf(b) - edOf(a)).slice(0, 5) : figureTables(q).filter(t => !sc || sc.includes(t.n));
  if (!late && T.length && (/^\W*(cuant|que|cual|suma|media|total|how|what|which|sum|average)/.test(nrm(q)))) {
    R.say(L('Haciendo la cuenta…', 'Doing the sum…'));
    try { const A = figureAsk(q, T), r = figureDo(aiJSON(await aiRun(A.messages, { max: 220, temp: 0, json: true, schema: A.schema })), T, q); if (R.stop) return; if (r && r.none == null) { m.x = `**${r.big}**\n${r.what}${r.cond ? ' · ' + r.cond : ''}${r.n ? ` · ${r.n} ${r.n === 1 ? L('fila', 'row') : L('filas', 'rows')}` : ''}${r.G ? '\n' + tableToMd(r.G.slice(0, 12)) : ''}`; m.src = [r.t.n.id]; return; } } catch (e) { if (R.stop) return; }
  }
  let hits = late ? T : sc, extra = [];
  if (!late) {
    const all = sc || cxAll(), whole = all.reduce((k, n) => k + noteText(n, room).length, 0) <= room;
    if (whole && all.length <= 12) hits = all;
    else {
      R.say(L('Buscando en tus notas…', 'Searching your notes…'));
      try { const r = aiJSON(await aiRun([{ role: 'system', content: SYS_EDIT() }, { role: 'user', content: `List 6 to 12 search words for finding notes that answer this question: synonyms, related words, typical words that would appear in the answer, and the main words translated into Spanish and English. Short words only, no explanations. Return JSON: {"palabras":["..."]}\n\nQUESTION: ${q}` }], { max: 160, temp: .2, json: true, schema: { type: 'object', properties: { palabras: { type: 'array', items: { type: 'string' } } }, required: ['palabras'] } })); extra = (r?.palabras || []).map(String).slice(0, 14); } catch (e) { if (R.stop) return; }
      if (R.stop) return;
      const before = [...c.msgs].reverse().find(x => x.r === 'u' && x.x !== q)?.x || '';
      hits = retrieve(q + ' ' + before, 6, extra, all);
      if (!hits.length && sc) hits = sc.slice(0, 6);
    }
  }
  hits = (hits || []).filter(n => !isEmpty(n));
  R.say(L('Pensando…', 'Thinking…'));
  const lang = langName(detLang(q) || uiLang()), ctx = hits.map((n, i) => `[${i + 1}] ${titleOf(n)}\n${bestParts(n, q, extra, Math.max(700, Math.floor(room / hits.length)))}`).join('\n\n');
  let acc = '';
  const r = aiClean(await aiRun([{ role: 'system', content: L('Eres Kerno, el asistente de una app de notas. Hablas con naturalidad, claro y breve.', 'You are Kerno, the assistant of a notes app. You speak naturally, clearly and briefly.') + ` You answer in ${lang}. Today is ${chatDay()}. ` + (hits.length ? 'Use only the notes for anything about the user, combine several notes when needed, and if the answer is not in them say so instead of guessing.' : 'The user has no note about this: answer from general knowledge and never invent facts about the user.') + ' Simple Markdown: short paragraphs, "- " for lists.' }, ...past, { role: 'user', content: hits.length ? `${L('NOTAS', 'NOTES')}:\n${ctx}\n\n${L('PREGUNTA', 'QUESTION')}: ${q}\n\n${L('Cita cada nota que uses con su número entre corchetes, por ejemplo [1].', 'Cite each note you use with its number in brackets, e.g. [1].')}` : q }], { max: 900, temp: .3, onToken: t => { acc += t; R.put(acc); } }));
  if (!r) return;
  const used = [...new Set([...r.matchAll(/\[(\d+)\]/g)].map(x => +x[1] - 1))].filter(i => hits[i]);
  m.x = used.length < 2 ? r.replace(/\s*\[\d+\]/g, '').trim() : r;
  m.src = (used.length ? used : hits.length < 3 ? hits.map((_, i) => i) : []).map(i => hits[i].id);
  if (used.length > 1) m.x = m.x.replace(/\[(\d+)\]/g, (x, d) => (used.includes(d - 1) ? `[${used.indexOf(d - 1) + 1}]` : ''));
  if (!hits.length && cxAll().length) m.no = 1;
}
/* una nota nueva: se enseña y se crea al aceptarla */
async function chatMake(c, m, q, R, sc) {
  R.say(L('Escribiendo…', 'Writing…'));
  const from = sc ? sc.slice(0, 6).map(n => `${titleOf(n)}\n${noteText(n, Math.floor(roomy() / Math.min(6, sc.length)))}`).join('\n\n') : '';
  let acc = '';
  const r = aiClean(await aiRun([{ role: 'system', content: SYS_EDIT() }, { role: 'user', content: `${L('Escribe una nota completa y útil para esta petición', 'Write a complete, useful note for this request')}: "${q}". ${L('La primera línea es el título, con "# ". Después, el contenido en Markdown sencillo: "## " para apartados, "- " para listas, "- [ ] " para lo que hay que hacer. No inventes datos personales.', 'The first line is the title, with "# ". Then the content in simple Markdown: "## " for sections, "- " for lists, "- [ ] " for things to do. Do not invent personal facts.')} ${L('Escríbela en', 'Write it in')} ${langName(detLang(q) || uiLang())}. ${L('Hoy es', 'Today is')} ${chatDay()}.${from ? `\n\n${L('NOTAS', 'NOTES')}:\n${from}` : ''}` }], { max: 1100, temp: .5, onToken: t => { acc += t; R.put(acc); } }));
  if (!r) return;
  const l = r.split('\n'), i = l.findIndex(x => x.trim()), h = /^#\s+/.test(l[i]) ? l.splice(i, 1)[0].replace(/^#+\s*/, '').trim() : c.title;
  m.x = l.join('\n').trim();
  m.mk = { t: h.slice(0, 90), x: m.x };
}

/* ---------- cambiar una nota: queda en gris en su sitio ---------- */
const CXRAW = t => SOLID(t) || !t.trim();
const cxPre = t => (t.match(PREF) || [''])[0];
/* las líneas con su número, para que la IA diga cuál */
const cxLines = n => n.blocks.map((b, i) => (i && b.text.trim() ? `[${i}] ${'  '.repeat(b.indent || 0)}${CXRAW(b.text) && !/^\|/.test(b.text) ? L('(imagen, gráfico o código)', '(picture, chart or code)') : b.text.replace(/\n/g, ' ⏎ ')}` : '')).filter(Boolean).join('\n').slice(0, roomy());
/* solo lo que de verdad cambia, juntando las líneas seguidas */
function cxDiff(B, T) {
  const out = [];
  B.forEach((b, k) => {
    if (T[k] == null || T[k].trim() === b.text.trim()) return;
    const l = out.at(-1);
    if (l && l._k === k - 1 && B[k - 1].id === l.rep.at(-1)) { l.rep.push(b.id); l.b.push({ text: T[k], indent: b.indent }); l._k = k; } else out.push({ rep: [b.id], after: b.id, b: [{ text: T[k], indent: b.indent }], _k: k });
  });
  return out;
}
async function chatEdit(c, m, q, R, n, kind) {
  if (n.id === cur && editing) commitEdit();
  R.say(L(`Leyendo «${titleOf(n)}»…`, `Reading “${titleOf(n)}”…`));
  const P = [], signal = { get stop() { return R.stop; } };
  if (kind === 'all') {
    const tl = toLang(q) || AI_LANGS.find(([k, es, en]) => new RegExp(`\\b(${nrm(es)}|${nrm(en)}|${nrm(k)})\\b`).test(nrm(q)))?.[0], a = /\b(traduc|translat)/.test(nrm(q)) && tl ? ACTIONS.find(x => x.id === 'translate') : editAction(q), o = tl ? { sub: tl } : {};
    const runs = [];
    let size = 0;
    n.blocks.forEach((b, i) => { if (!i || CXRAW(b.text) || CHRE.test(b.text)) { size = 1e9; return; } if (size + b.text.length > 1400) { runs.push([]); size = 0; } runs.at(-1).push(b); size += b.text.length; });
    for (const [k, B] of runs.entries()) {
      if (R.stop) break;
      R.say(runs.length > 1 ? L(`Cambiando… ${k + 1} de ${runs.length}`, `Changing… ${k + 1} of ${runs.length}`) : L('Escribiendo…', 'Writing…'));
      const r = (await runAction(a, o, B.map(b => b.text).join('\n'), null, signal)).split('\n').filter(x => x.trim());
      if (R.stop || !r.length) break;
      if (r.length === B.length) P.push(...cxDiff(B, r.map((x, j) => { const p = cxPre(B[j].text); return p && !cxPre(x.trim()) ? p + x.trim() : x.trim(); })));
      else P.push({ rep: B.map(b => b.id), after: B.at(-1).id, b: mdToBlocks(r.join('\n')) });
    }
  } else {
    const add = kind === 'add', acts = add ? ['insertar_debajo'] : ['cambiar', 'quitar', 'insertar_debajo'];
    const sys = `You edit a note. You get its lines with their number and a request, and you return ONLY the lines that change, as JSON. "linea" is the number of the line. "accion": ${add ? '"insertar_debajo" puts new text below that line' : '"cambiar" replaces that line, "quitar" removes it, "insertar_debajo" puts new text below it'}. "texto" is the full new text in Markdown, keeping the marks of the note ("- [ ] " tasks, "- " lists, "## " headings); several lines are separated by \\n. Change nothing that was not asked for and invent no facts. Write in the language of the note. Today is ${chatDay()}.`;
    const last = n.blocks.length - 1, ask = `${L('NOTA', 'NOTE')} «${titleOf(n)}»:\n${cxLines(n) || '[0] ' + titleOf(n)}\n\n${L('PETICIÓN', 'REQUEST')}: ${q}`;
    R.say(L('Escribiendo…', 'Writing…'));
    const opt = { max: 1100, temp: .2, json: true, schema: { type: 'object', properties: { cambios: { type: 'array', items: { type: 'object', properties: { linea: { type: 'integer' }, accion: { type: 'string', enum: acts }, texto: { type: 'string' } }, required: ['linea', 'accion', 'texto'] } } }, required: ['cambios'] } };
    const shot = [{ role: 'user', content: 'NOTA «Viaje»:\n[1] ## Pendiente\n[2] - [ ] Comprar billetes\n[3] - [ ] Reservar hotel\n[4] ## Gastos\n\nPETICIÓN: ' + (add ? 'añade mirar el tiempo' : 'cambia el hotel por un piso y quita los billetes') }, { role: 'assistant', content: add ? '{"cambios":[{"linea":3,"accion":"insertar_debajo","texto":"- [ ] Mirar el tiempo"}]}' : '{"cambios":[{"linea":3,"accion":"cambiar","texto":"- [ ] Reservar un piso"},{"linea":2,"accion":"quitar","texto":""}]}' }];
    const j = aiJSON(await aiRun([{ role: 'system', content: sys }, ...shot, { role: 'user', content: ask }], opt));
    for (const x of (j?.cambios || []).slice(0, 40)) {
      const i = Math.max(0, Math.min(last, Math.round(x.linea))), b = n.blocks[i], t = mthFix(x.texto).replace(/\\n/g, '\n').replace(/ ⏎ /g, '\n').replace(/^\[\d+\]\s*/gm, '').trim();
      if (x.accion === 'quitar') { if (i) P.push({ rep: [b.id], after: b.id, b: [] }); continue; }
      if (!t || (x.accion === 'cambiar' && t === b.text.trim())) continue;
      const B = SOLID(t) ? [{ text: t, indent: b.indent || 0 }] : mdToBlocks(t);
      if (x.accion === 'cambiar' && i) { const p = cxPre(b.text); if (p && !cxPre(B[0].text)) B[0].text = p + B[0].text; P.push({ rep: [b.id], after: b.id, b: B }); } else P.push({ after: (i ? b : n.blocks[last]).id, b: B });
    }
  }
  const ids = P.length ? propAdd(n, P) : [];
  if (!ids.length) { m.x = R.stop ? L('Detenido.', 'Stopped.') : L(`No he encontrado nada que cambiar en «${titleOf(n)}». Prueba a decirlo con otras palabras.`, `I found nothing to change in “${titleOf(n)}”. Try saying it in other words.`); return; }
  m.x = ids.length === 1 ? L('Lo he dejado preparado en la nota, en gris. No cambia nada hasta que lo aceptes.', 'I have left it ready in the note, in grey. Nothing changes until you accept it.') : L(`He dejado ${ids.length} cambios preparados en la nota, en gris. No cambia nada hasta que los aceptes.`, `I have left ${ids.length} changes ready in the note, in grey. Nothing changes until you accept them.`);
  m.ed = { n: n.id, p: ids };
}
EXT.chat = chatOpen;
EXT.chatClose = chatClose;
EXT.chats = () => clOpen();
KAI.chat = { kind: chatKind, target: chatTarget, diff: cxDiff };
