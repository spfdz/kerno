/* ---------- los chats guardados ----------
   La lista, con su buscador: los fijados arriba y los demás por fechas. En el ordenador va en una columna, a la derecha de la
   conversación, que se abre con el chat; en el móvil es una página del chat. Cada conversación lleva, además de lo suyo, pin, arch y de quién es su
   nombre: by 'me' (lo ha escrito quien usa Kerno) o 'ai' (lo ha puesto KernoAI). Sin by, son las primeras palabras. */
const CLI = { pen: '<path d="M5 19l1.100-4.300L15.800 5a2 2 0 0 1 2.800 0l.400.400a2 2 0 0 1 0 2.800L9.300 17.900z"/><path d="M14 6.800l3.200 3.200"/>', side: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M14.500 5v14"/>', bin: PI.bin, pin: PI.pin };
const CL = { q: '', arch: false, on: true };
const clTitle = c => c.title || L('Chat nuevo', 'New chat');
/* las primeras palabras de lo que se pregunta, sin cortar ninguna */
function clFirst(q) {
  let t = q.replace(/\s+/g, ' ').trim().replace(/^[¿¡"“«(]+/, '');
  if (t.length > 52) t = t.slice(0, 52).replace(/\s+\S*$/, '') + '…';
  return t.replace(/[?!.,;:]+$/, '').replace(/^\p{Ll}/u, x => x.toUpperCase());
}

/* ---------- la lista ---------- */
const clBox = () => CH.el?.querySelector('.cxl');
const clWide = () => !!CH.el && CH.el.clientWidth >= (onPhone() ? 820 : 700); // caben la lista y la conversación
const clOn = () => clWide() && CL.on;
/* pone cada cosa en su sitio: columna, página o nada */
function clLay() {
  const el = CH.el;
  if (!el) return;
  const w = clWide();
  if (w) CH.list = false;
  el.classList.toggle('wide', w);
  el.classList.toggle('col', clOn());
  el.classList.toggle('lst', !!CH.list);
  document.body.classList.toggle('cxls', !!CH.list);
  el.querySelector('.cx-mn').inert = !!CH.list;
  clDraw();
  EXT.bar?.();
}
function clOpen() {
  if (clWide()) { CL.on = !CL.on; clLay(); chatHead(); return; }
  if (CH.list) return clClose();
  CH.list = true;
  CL.q = '';
  CL.arch = false;
  document.activeElement?.blur();
  clLay();
  phSync();
}
function clClose() { CH.list = false; CL.q = ''; CL.arch = false; clLay(); phSync(); }
/* un paso atrás dentro del chat, para el botón o el gesto del teléfono */
function chatBack() {
  if (CL.arch && (CH.list || clOn())) { CL.arch = false; clDraw(); return phSync(); }
  if (CH.list) return clClose();
  chatClose();
}
const chatSteps = () => 1 + (CH.list ? 1 : 0) + (CH.list && CL.arch ? 1 : 0);

/* lo que se lee de una conversación, para buscar en ella */
const CLC = new WeakMap();
function clText(c) {
  let x = CLC.get(c);
  const k = c.title + '|' + c.msgs.length + '|' + (c.msgs.at(-1)?.x || '').length;
  if (x?.k === k) return x;
  const M = c.msgs.map(m => stripMd(m.r === 'a' ? mthFlat(m.x) : m.x || '').replace(/\*\*|\[\d+\]/g, '').replace(/\s+/g, ' ').trim());
  CLC.set(c, x = { k, M, N: M.map(nrm), t: nrm(c.title || ''), all: nrm([c.title, ...M].join(' ')) });
  return x;
}
/* [{ c, i }]: i es el mensaje donde sale, o -1 si es el nombre */
function clFind(q) {
  const A = chats().filter(c => c.msgs.length), K = sqTerms(parseQ(q).words, A.map(clText)), out = [];
  if (!K.length) return { K, L: A.map(c => ({ c, i: -1 })) };
  for (const c of A) {
    const X = clText(c), in_ = K.map(k => sqLvl(X.all, k));
    if (!in_.every(Boolean)) continue;
    let i = -1, best = 0;
    X.N.forEach((t, j) => { const s = K.reduce((a, k) => a + sqLvl(t, k), 0); if (s > best) { best = s; i = j; } });
    const T = K.map(k => sqLvl(X.t, k));
    out.push({ c, i, s: T.reduce((a, b) => a + b * 10, 0) + best * 3 + (c.pin ? 4 : 0) - (c.arch ? 8 : 0) + 8 / (1 + (Date.now() - c.t) / DAY / 7) });
  }
  return { K, L: out.sort((a, b) => b.s - a.s) };
}
const clAsk = c => clText(c).M[c.msgs.findLastIndex(m => m.r === 'a' && m.x)] || clText(c).M[0] || '';
function clRow(c, sub, K = []) {
  const on = c.id === CH.id && !CH.list, run = CH.run?.c === c;
  return `<div class="cxl-r${on ? ' on' : ''}" data-cl="${c.id}"><button class="cxl-b"${on ? ' aria-current="true"' : ''}><span><b translate="no">${K.length ? sqMark(clTitle(c), K) : esc(clTitle(c))}</b><time>${c.pin ? sv(CLI.pin, 13) : ''}${esc(phWhen(c.t))}</time></span><small translate="no">${run ? `<i>${L('Contestando…', 'Answering…')}</i>` : c.arch && !CL.arch ? `<i>${L('Archivado', 'Archived')} · </i>${sub}` : sub}</small></button><button class="ib cxl-m" data-clm aria-haspopup="menu" aria-label="${L('Opciones de', 'Options for')} ${esc(clTitle(c))}">${sv(DOTS, 18)}</button></div>`;
}
function clGroups(A) {
  const t0 = today0(), y = new Date().getFullYear(), G = new Map();
  for (const c of A) {
    const x = new Date(c.t), d = Math.round((t0 - startOf(c.t)) / DAY);
    const g = c.pin ? L('Fijados', 'Pinned') : d <= 0 ? tr('Hoy') : d === 1 ? tr('Ayer') : d < 8 ? L('Últimos 7 días', 'Previous 7 days') : d < 31 ? L('Últimos 30 días', 'Previous 30 days') : x.getFullYear() === y ? x.toLocaleDateString(LOC(), { month: 'long' }).replace(/^./, k => k.toUpperCase()) : String(x.getFullYear());
    (G.get(g) || G.set(g, []).get(g)).push(c);
  }
  return [...G].sort((a, b) => !!b[1][0].pin - !!a[1][0].pin);
}
/* la cabecera y el buscador no se rehacen: se está escribiendo en él */
function clMake() {
  const el = clBox();
  el.innerHTML = `<header class="cxl-h">${cxBtn('lback', CXI.back, L('Volver', 'Back'))}<h2></h2>${cxBtn('new', CXI.add, L('Chat nuevo', 'New chat'))}${cxBtn('hist', CLI.side, L('Esconder la lista', 'Hide the list'))}</header><div class="cxl-q">${sv(PI.search, 18)}<input type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="${L('Buscar en tus chats', 'Search your chats')}" placeholder="${L('Buscar en tus chats', 'Search your chats')}"><button data-clx aria-label="${L('Borrar la búsqueda', 'Clear the search')}" hidden>${sv(CXI.x, 16)}</button></div><div class="cxl-l"></div>`;
  swList(el.querySelector('.cxl-l'), {
    sel: '.cxl-r',
    left: r => { const c = chatOf(r.dataset.cl); return c.arch ? [ARCO, L('Sacar', 'Take out'), CL.arch] : c.pin ? [PINO, L('Desfijar', 'Unpin')] : [PI.pin, L('Fijar', 'Pin')]; },
    btns: r => [chatOf(r.dataset.cl).arch ? ['out', L('Sacar', 'Take out'), ARCO] : ['arch', L('Archivar', 'Archive'), ARCI], ['bin', L('Borrar', 'Delete'), PI.bin]],
    right: r => { const c = chatOf(r.dataset.cl); c.arch ? clArch(c, false) : clPin(c); },
    pick: (r, k) => { const c = chatOf(r.dataset.cl); k === 'bin' ? clDel(c) : clArch(c, k === 'arch'); },
  });
}
function clDraw() {
  const el = clBox();
  if (!el || !(CH.list || clOn())) return;
  if (SW.el && el.contains(SW.el)) swClose(true);
  const box = el.querySelector('.cxl-l'), inp = el.querySelector('input'), q = CL.q.trim(), A = chats().filter(c => c.msgs.length), y = box.scrollTop, n = A.filter(c => c.arch).length;
  if (!n) CL.arch = false;
  el.classList.toggle('arc', CL.arch);
  el.querySelector('h2').textContent = CL.arch ? L('Archivados', 'Archived') : 'Chats';
  el.querySelector('.cxl-q').hidden = CL.arch || !A.length;
  if (inp.value !== CL.q) inp.value = CL.q;
  el.querySelector('[data-clx]').hidden = !CL.q;
  let h = '';
  if (q && !CL.arch) {
    const { K, L: R } = clFind(q), bad = K.filter(k => k.typo);
    CL.K = K;
    if (R.length && bad.length) h += `<p class="p-note" role="status">${esc(L(`Nada con «${bad.map(k => k.w).join(' ')}». Se muestra «${bad.map(k => k.typo).join(' ')}».`, `Nothing with “${bad.map(k => k.w).join(' ')}”. Showing “${bad.map(k => k.typo).join(' ')}”.`))}</p>`;
    h += R.map(x => clRow(x.c, x.i >= 0 ? sqMark(sqCut(clText(x.c).M[x.i], K, 34), K) : esc(clAsk(x.c)), K)).join('') || `<div class="p-0"><b>${esc(L(`Nada con «${q}»`, `Nothing with “${q}”`))}</b><p>${L('Busca en los nombres y en todo lo que se ha dicho.', 'It searches the names and everything that was said.')}</p></div>`;
  } else {
    CL.K = [];
    const V = A.filter(c => !!c.arch === CL.arch);
    h = CL.arch ? V.map(c => clRow(c, esc(clAsk(c)))).join('') : clGroups(V).map(([t, X]) => `<section aria-label="${esc(t)}"><h3>${esc(t)}</h3>${X.map(c => clRow(c, esc(clAsk(c)))).join('')}</section>`).join('');
    if (!A.length) h = `<div class="cxl-0">${sv(AIC.agent, 34)}<b>${L('Aquí estarán tus chats', 'Your chats will be here')}</b><p>${L('Pregunta algo sobre tus notas y se guardará solo.', 'Ask something about your notes and it is kept by itself.')}</p><button class="btn pri" data-cx="new">${L('Empezar un chat', 'Start a chat')}</button></div>`;
    else if (!CL.arch && n) h += `<button class="cxl-a" data-cla>${sv(ARCI, 20)}<span>${L('Archivados', 'Archived')}</span><small>${n}</small>${sv(CXI.see, 16)}</button>`;
  }
  box.innerHTML = h;
  box.scrollTop = y;
}

/* ---------- lo que se hace con uno ---------- */
function clSync() { save(); clLay(); chatHead(); }
function clPin(c) { c.pin ? delete c.pin : (c.pin = 1); delete c.arch; clSync(); toast(c.pin ? L('Chat fijado', 'Chat pinned') : L('Chat desfijado', 'Chat unpinned')); }
function clArch(c, on) {
  const was = { pin: c.pin, arch: c.arch };
  if (on) { c.arch = 1; delete c.pin; } else delete c.arch;
  clSync();
  toast(on ? L('Chat archivado', 'Chat archived') : L('El chat vuelve a la lista', 'The chat is back in the list'), { label: 'Deshacer', fn: () => { was.pin ? (c.pin = was.pin) : delete c.pin; was.arch ? (c.arch = was.arch) : delete c.arch; clSync(); } });
}
function clDel(c) {
  const A = chats(), i = A.indexOf(c), here = CH.id === c.id;
  if (i < 0) return;
  if (CH.run?.c === c) chatStop();
  A.splice(i, 1);
  if (here) { CH.tmp = chatNew(); CH.id = CH.tmp.id; if (CH.el) chatPaint(); }
  clSync();
  phSync();
  toast(L('Chat borrado', 'Chat deleted'), { label: 'Deshacer', fn: () => { if (!chats().includes(c)) chats().splice(Math.min(i, chats().length), 0, c); if (here && CH.el && !cxC().msgs.length) { CH.id = c.id; CH.tmp = null; chatPaint(); } clSync(); phSync(); } });
}
function clName(c) {
  const d = modal(`<h2>${L('Nombre del chat', 'Name of the chat')}</h2><form><input class="inp" id="clN" maxlength="80" autocomplete="off" aria-label="${L('Nombre del chat', 'Name of the chat')}" value="${esc(c.title)}" autofocus><p class="cxl-t">${L('Si lo dejas vacío, lo pone KernoAI.', 'If you leave it empty, KernoAI chooses it.')}</p><div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${tr('Guardar')}</button></div></form>`), i = d.querySelector('input');
  i.select();
  d.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const t = i.value.replace(/\s+/g, ' ').trim();
    if (t && t !== c.title) { c.title = t; c.by = 'me'; } else if (!t) { delete c.by; c.title = clFirst(c.msgs.find(m => m.r === 'u')?.x || ''); clAuto(c); }
    closeModal();
    clSync();
  });
}
/* la conversación, en una nota */
function clNote(c) {
  const B = c.msgs.filter(m => m.x && !m.er).flatMap(m => (m.r === 'u' ? [{ text: '## ' + m.x.replace(/\s+/g, ' ').trim() }] : mdToBlocks(cxT(m.x).replace(/\s*\[\d+\]/g, '')))), n = mkNote([clTitle(c), ...B], { folder: c.folders.length === 1 && S.folders.includes(c.folders[0]) ? c.folders[0] : '' });
  save();
  renderSidebar();
  chatGo(n.id);
  toast(L('Guardado en una nota', 'Kept in a note'));
}
/* de cuál es el menú: su fila se queda marcada mientras está abierto y, en el teléfono, donde el menú puede taparla,
   encima se ve el chat, igual que al mantener pulsada una nota */
function clHeld(r, c) {
  const p = $('#pop');
  r.classList.add('held');
  const O = new MutationObserver(() => { if (!p.hidden) return; O.disconnect(); r.classList.remove('held'); });
  O.observe(p, { attributes: true, attributeFilter: ['hidden'] });
  if (!onPhone()) return;
  const n = c.msgs.filter(m => m.r === 'u').length, i = c.msgs.findLastIndex(m => m.r === 'a' && m.x && !m.er), q = c.msgs.slice(0, i < 0 ? undefined : i).findLast(m => m.r === 'u'), a = c.msgs[i];
  PK = null;
  pscEl.innerHTML = `<div class="npk npk-c" data-cl="${c.id}"><button class="npk-h" aria-label="${tr('Abrir')} ${esc(clTitle(c))}">${FACE.svg(26)}<span><b translate="no">${esc(clTitle(c))}</b><small>${[c.pin ? L('Fijado', 'Pinned') : c.arch ? L('Archivado', 'Archived') : '', esc(phWhen(c.t)), n === 1 ? L('1 pregunta', '1 question') : L(`${n} preguntas`, `${n} questions`)].filter(Boolean).join(' · ')}</small></span>${sv('<path d="M9 5l7 7-7 7"/>', 18)}</button><div class="npk-b">${q ? `<p class="npk-q">${esc(q.x.slice(0, 240))}</p>` : ''}${a ? `<div class="npk-x">${renderPreview(cxT(a.x).slice(0, 900))}</div>` : ''}</div></div>`;
  pscEl.style.setProperty('--popy', p.offsetHeight + 'px');
  pkEdge();
}
pscEl.addEventListener('click', e => { const k = e.target.closest('.npk-c'); if (!k) return; e.preventDefault(); e.stopPropagation(); closePop(false); clPick(k.dataset.cl); });
function clMenu(at, c, r) {
  setTimeout(() => r?.isConnected && !$('#pop').hidden && clHeld(r, c));
  popMenu(at, [
    { label: L('Cambiar el nombre…', 'Rename…'), ic: CLI.pen, fn: () => clName(c) },
    ...(c.arch ? [] : [{ label: c.pin ? L('Desfijar', 'Unpin') : L('Fijar arriba', 'Pin to the top'), ic: c.pin ? PINO : PI.pin, fn: () => clPin(c) }]),
    { label: c.arch ? L('Sacar del archivo', 'Take out of the archive') : L('Archivar', 'Archive'), ic: c.arch ? ARCO : ARCI, fn: () => clArch(c, !c.arch) },
    { label: L('Guardar en una nota', 'Keep in a note'), ic: CXI.put, fn: () => clNote(c) },
    { label: L('Borrar', 'Delete'), ic: PI.bin, danger: 1, sep: 1, fn: () => clDel(c) }]);
}

/* ---------- el nombre lo pone KernoAI ----------
   Al terminar la primera respuesta, si ya está en marcha: no se arranca solo para esto, y si se pregunta otra cosa, lo deja. */
const clClean = s => String(s || '').split('\n')[0].replace(/^(t[íi]tulo|title)\s*:\s*/i, '').replace(/^["“«'*#\s]+|["”»'*.:;,\s]+$/g, '');
async function clAuto(c) {
  const u = c.msgs.find(m => m.r === 'u'), a = c.msgs.find(m => m.r === 'a' && m.x && !m.er);
  if (c.by || !u || !a || CH.run || CH.nm || !DK.ai?.running) return;
  const N = CH.nm = { c };
  try {
    const lang = langName(detLang(u.x) || uiLang()), shot = EN() ? [['When do I have to plant the tomatoes and what do I need?', 'Planting the tomatoes'], ['summarise what we said in the meeting with Ana', 'Meeting with Ana']] : [['¿Cuándo tengo que plantar los tomates y qué me hace falta?', 'Plantar los tomates'], ['resume lo que hablamos en la reunión con Ana', 'Reunión con Ana']];
    const r = aiJSON(await aiRun([{ role: 'system', content: `You give a conversation its name, like the title of a note: 2 to 5 words that say what it is about, in ${lang}. No quotes, no full stop, not a sentence and not the question itself. Return JSON: {"titulo":"..."}` }, ...shot.flatMap(([q, t]) => [{ role: 'user', content: q }, { role: 'assistant', content: JSON.stringify({ titulo: t }) }]), { role: 'user', content: u.x.slice(0, 500) + (u.x.length < 40 ? `\n\n(${stripMd(a.x).slice(0, 200)})` : '') }], { max: 40, temp: .2, json: true, schema: { type: 'object', properties: { titulo: { type: 'string' } }, required: ['titulo'] } })), t = clClean(r?.titulo);
    if (N.stop || c.by || !t || t.length < 3 || t.length > 56 || t.split(' ').length > 9 || /^(t[íi]tulo|title|chat|conversaci[óo]n|conversation|\.+)$/i.test(t)) return;
    c.title = t.replace(/^\p{Ll}/u, x => x.toUpperCase());
    c.by = 'ai';
    save();
    if (CH.el) { if (CH.id === c.id) chatHead(); clDraw(); }
  } catch (e) { /* se queda con las primeras palabras */ } finally { if (CH.nm === N) CH.nm = null; }
}
const clHush = () => { if (CH.nm) { CH.nm.stop = true; if (DK.curReq) inv('ai_stop', { req: DK.curReq }); } };

/* ---------- los toques ---------- */
function clPick(id) {
  const c = chatOf(id), K = CL.K || [], hit = K.length ? clFind(CL.q).L.find(x => x.c === c)?.i ?? -1 : -1;
  if (!c) return;
  CH.id = id;
  CH.tmp = null;
  if (CH.list) { CH.list = false; CL.arch = false; clLay(); phSync(); }
  chatPaint();
  if (hit >= 0) { const m = CH.el?.querySelector(`[data-m="${hit}"]`), R = m && skPaint('seekpv', m, K); (R?.[0] || m) && m.scrollIntoView({ block: 'center' }); }
}
function clWire(el) {
  el.addEventListener('input', e => { if (e.target.closest('.cxl-q')) { CL.q = e.target.value; clBox().querySelector('.cxl-l').scrollTop = 0; clDraw(); } });
  el.addEventListener('contextmenu', e => { const r = e.target.closest('.cxl-r'); if (!r) return; e.preventDefault(); e.stopPropagation(); buzz('hold'); clMenu({ x: e.clientX, y: e.clientY }, chatOf(r.dataset.cl), r); });
  // con el dedo encima ya se ve cuál es, antes de que salga su menú
  let hold = 0, at = null;
  const free = () => { clearTimeout(hold); if (at && $('#pop').hidden) at.classList.remove('held'); at = null; };
  el.addEventListener('touchstart', e => { free(); const r = e.target.closest('.cxl-r'); if (!r || e.touches.length > 1) return; hold = setTimeout(() => { at = r; r.classList.add('held'); }, 110); }, { passive: true });
  for (const k of ['touchmove', 'touchend', 'touchcancel']) el.addEventListener(k, free, { passive: true });
  // con el teclado: flechas para moverse, F2 para el nombre y Supr para borrar
  el.addEventListener('keydown', e => {
    const q = e.target.closest('.cxl-q'), r = e.target.closest('.cxl-r');
    if ((!q && !r) || e.defaultPrevented || CH.el !== el) return; // Escape ya ha cerrado el chat
    const B = [...clBox().querySelectorAll('.cxl-b')], i = r ? B.indexOf(r.querySelector('.cxl-b')) : -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = i + (e.key === 'ArrowDown' ? 1 : -1); (j < 0 ? clBox().querySelector('input') : B[Math.min(j, B.length - 1)])?.focus(); }
    else if (e.key === 'Enter' && q) { e.preventDefault(); onPhone() ? e.target.blur() : B[0]?.click(); }
    else if (e.key === 'F2' && r) { e.preventDefault(); clName(chatOf(r.dataset.cl)); }
    else if (e.key === 'Delete' && r) { e.preventDefault(); clDel(chatOf(r.dataset.cl)); clBox()?.querySelectorAll('.cxl-b')[Math.min(i, B.length - 2)]?.focus(); }
  });
  const O = new ResizeObserver(() => { if (CH.el !== el) return O.disconnect(); if (el.clientWidth && el.classList.contains('col') !== clOn()) { clLay(); chatHead(); } });
  O.observe(el);
}
EXT.chatBack = chatBack;
EXT.chatSteps = chatSteps;
