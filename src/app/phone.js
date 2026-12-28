/* ---------- el móvil: barra de abajo, cabecera de la nota, botones sobre el teclado y volver atrás ----------
   En un teléfono no hay barra lateral. Todo cuelga de cuatro sitios (Inicio, Notas, Repaso y Buscar)
   y de cada uno se entra en una nota, que ocupa la pantalla entera. */
var PH = { on: false, root: 'home', stack: [], h: 0, skip: 0, kb: 0, low: 1e4, tall: 0, blind: window.top !== window, gone: false, at: 0, hold: 0, q: null, lang: '' };
function onPhone() { return PH.on; }
/* La tableta es lo mismo con más sitio: la barra va a la izquierda, y la lista y la nota se ven a la vez (body.tab). */
function onTab() { return !!PH.tab; }
const phIs = () => matchMedia('(pointer:coarse)').matches;
const tabIs = () => phIs() && innerWidth > 700 && Math.min(screen.width, screen.height) >= 500;
const DOTS = '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>';
const PI = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  notes: '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3"/>',
  review: '<rect x="4" y="7.5" width="12.5" height="12.5" rx="2.5"/><path d="M8.5 4H17a3 3 0 0 1 3 3v8.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.3 12.3 2.6 2.6 4.9-5.6"/>',
  list: '<path d="M10 6.5h10M10 12h10M10 17.5h10"/><circle cx="4.8" cy="6.5" r="1.1" fill="currentColor"/><circle cx="4.8" cy="12" r="1.1" fill="currentColor"/><circle cx="4.8" cy="17.5" r="1.1" fill="currentColor"/>',
  img: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="8.7" cy="10" r="1.6"/><path d="m4 17 4.6-4 3.2 2.6 3.7-3.9 5 4.8"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9h-9.500a5.500 5.500 0 0 0 0 11H14"/>',
  undo: '<path d="M8.5 5 4 9.5 8.5 14"/><path d="M4 9.5h10a5.5 5.5 0 0 1 0 11h-3"/>',
  hide: '<rect x="3" y="4" width="18" height="11.5" rx="2.5"/><path d="M7 8h.01M10.3 8h.01M13.7 8h.01M17 8h.01M8.5 11.8h7M9 19l3 2.2L15 19"/>',
  in: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M4 9.5 7 12l-3 2.5"/>',
  out: '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7 9.5 4 12l3 2.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  share: '<path d="M12 15V4M8 7.5 12 3.5l4 4M7 11H6a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6A2 2 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  sel: '<circle cx="6" cy="7" r="2.6"/><path d="m4.8 7 .9.9L7.4 6M12 7h8"/><circle cx="6" cy="17" r="2.6"/><path d="M12 17h8"/>',
  bin: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',
  tpl: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 9.5h16M10 9.5V20"/>',
  upd: '<path d="M12 4v11M7.5 11l4.5 4.5L16.5 11M5 19.5h14"/>',
  gear: GEAR,
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6M12 16.8h.01"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  sort: '<path d="M7 4.5v15M3.5 16 7 19.5l3.5-3.5M13 6h7.5M13 11h5.5M13 16h3.5"/>',
  folder: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
  face: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  pdf: '<path d="M7 3h6.5L19 8.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M13.5 3v4a1.5 1.5 0 0 0 1.5 1.5h4M12 11.5V17M9.5 14.7 12 17l2.5-2.3"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  next: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  week: '<path d="M4 12h9M9 7l5 5-5 5M19 5v14"/>',
  hist: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.3l3 1.8"/>',
};
// los cuatro sitios: en línea y, cuando se está en ellos, rellenos (.f)
const PBI = {
  home: '<path d="M4.5 10.6c0-.6.3-1.2.8-1.6l5.4-4.4a2 2 0 0 1 2.6 0L18.7 9c.5.4.8 1 .8 1.6V17a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z"/><path class="f" d="M4.5 10.6c0-.6.3-1.2.8-1.6l5.4-4.4a2 2 0 0 1 2.6 0L18.7 9c.5.4.8 1 .8 1.6V17a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z"/><path class="k" d="M12 16.4v-3"/>',
  notes: '<rect x="5" y="3.8" width="14" height="16.4" rx="3"/><rect class="f" x="5" y="3.8" width="14" height="16.4" rx="3"/><path class="k" pathLength="1" d="M9 8.7h6"/><path class="k" pathLength="1" d="M9 12h6"/><path class="k" pathLength="1" d="M9 15.3h3"/>',
  review: '<path class="b" d="M8.6 4.2H17a3 3 0 0 1 3 3v8.2"/><rect x="4" y="7.8" width="12.4" height="12.4" rx="3"/><rect class="f" x="4" y="7.8" width="12.4" height="12.4" rx="3"/><path class="k" d="m7.8 14.1 1.8 1.8 3.2-3.7"/>',
  search: '<circle cx="11" cy="11" r="6.8"/><circle class="f" cx="11" cy="11" r="6.8"/><path d="m20 20-3.9-3.9"/><path class="k" d="M8 11a3 3 0 0 1 3-3"/>',
  chat: (b => `${b}${b.replace('<path', '<path class="f"')}<path class="k ey" d="M9 10.4v2.2m6-2.2v2.2"/>`)(AIC.agent.match(/^<path[^>]*>/)[0]),
};
const pbEl = document.createElement('nav'), ptEl = document.createElement('header'), tbEl = document.createElement('div'), pscEl = document.createElement('div');
pbEl.id = 'pb';
ptEl.id = 'pt';
tbEl.id = 'tb';
pscEl.id = 'psc';
tbEl.hidden = true;
tbEl.setAttribute('role', 'toolbar');
$('#main').before(ptEl);
$('#pop').before(pscEl);
$('#menu').before(tbEl);
$('#pal').before(pbEl);

/* ---------- dónde se está ---------- */
function phWhere() {
  const c = document.body.classList;
  if (!$('#pal').hidden) return 'search';
  if (PH.tab) return VW.open ? 'home' : mode === 'review' ? (RV.home ? 'review' : 'study') : c.contains('lp-open') && filt.kind === 'trash' ? 'trash' : 'note';
  if (c.contains('lp-open')) return filt.kind === 'trash' ? 'trash' : 'notes';
  if (VW.open) return 'home';
  if (mode === 'review') return RV.home ? 'review' : 'study';
  return 'note';
}
// el chat abierto desde la barra: es un sitio más, con la barra a la vista
const phChat = () => !!$('#cx')?.classList.contains('root');
// dentro de una ventana también hay pasos: de una página de Ajustes se vuelve a la lista, y de una plantilla, a todas
function phIn() {
  const p = $('#setp');
  if (p && !p.hidden && innerWidth <= 760 && p.classList.contains('m-detail') && !p._go && $('#mdl').hidden) return p.querySelector('[data-back]');
  return $('#mdl').hidden ? null : $('#mdl .det-open .tg-back');
}
// cuántas veces se puede volver atrás desde aquí: es lo que se le cuenta al botón o al gesto del teléfono
function phDepth() {
  const h0 = hasHome() ? 0 : 1, root = w => (w === 'home' ? (VW.tab === homeTab() ? (VW.f ? 1 : 0) : 1) : w === 'notes' ? (filt.kind === 'all' ? 1 : filt.kind === 'folder' ? 1 + filt.val.split('/').length : 2) - h0 : w === 'home0' ? 0 : w === 'review' ? 1 : 2);
  const w = phWhere(), on = s => { const e = $(s); return e && !e.hidden && !/\b(closing|out)\b/.test(e.className) ? 1 : 0; };
  let d = simOn() ? (w === 'note' ? PH.stack.length + (PH.root === 'sheet' ? 0 : PH.root === 'notes' ? 2 : 3) : w === 'notes' ? (filt.kind === 'all' ? 1 : 2) : w === 'home' && VW.tab !== homeTab() ? 3 : w === 'study' ? 3 : 2) : w === 'note' ? 1 + (PH.root === 'home' || PH.tab ? 0 : 1) + PH.stack.length : w === 'search' ? 1 : root(w);
  return d + (phIn() ? 1 : 0) + (SW.el ? 1 : 0) + (SEL.on ? 1 : 0) + on('#pop') + on('#mdl') + on('#setp') + (M.mode || (PH.aa && PH.pan === 1) ? 1 : 0) + (CSH ? 1 : 0) + (IV ? 1 : 0) + (ICR ? 1 : 0) + ($('#kai') ? 1 : 0) + ($('#cx') ? EXT.chatSteps() : 0);
}
function phBack() {
  if (!$('#pop').hidden) return closePop(false);
  if (SW.el) return swClose();
  if (SEL.on && $('#mdl').hidden) return selEnd();
  if (PH.pan === 1) return phDone(); // sin teclado y con las opciones a la vista: se ha terminado de escribir
  if (M.mode) return closeMenu();
  if (ICR) return icEl.querySelector('[data-ic=no]').click();
  if (IV && $('#mdl').hidden) return ivClose();
  if (CSH && $('#mdl').hidden) return csClose();
  const step = phIn();
  if (step) return step.click();
  if (!$('#mdl').hidden) return closeModal();
  if ($('#setp') && !$('#setp').hidden) return closeSettings();
  if ($('#kai')) return EXT.closeAI?.();
  if ($('#cx')) return EXT.chatBack();
  const w = phWhere();
  if (w === 'search') return closePalette();
  if (w === 'notes' && filt.kind === 'folder' && bkUp(filt.val) && !simOn()) return bkShut(() => showList({ kind: 'folder', val: bkUp(filt.val) }));
  if (w === 'notes' && filt.kind === 'folder') return bkShut(() => showList({ kind: 'all' }));
  if (w === 'trash' || (w === 'notes' && filt.kind !== 'all')) return showList({ kind: 'all' });
  if (w === 'study') return rvOut();
  if (w === 'note') return phLeave();
  if (simOn()) return w === 'notes' ? simSheet() : w === 'home' && VW.tab !== homeTab() ? openView() : showList({ kind: 'all' });
  if (w === 'notes' && !hasHome()) return;
  if (w !== 'home' || VW.tab !== homeTab() || VW.f) openView();
}
// de una nota se vuelve a la nota desde la que se abrió y, si no la hay, al sitio del que se vino
function phLeave() {
  if (editing) commitEdit();
  if (!$('#find').hidden) closeFind();
  while (PH.stack.length) {
    const id = PH.stack.pop();
    if (S.notes[id] && id !== cur) { PH.bk = 1; openNote(id); PH.bk = 0; return; }
  }
  const r = PH.tab ? 'home' : PH.root, ch = PH.chat?.n === cur && PH.chat;
  PH.chat = 0;
  if (ch) setTimeout(() => EXT.chat({ id: ch.id, tab: ch.tab }), 0); // se vino del chat: se vuelve a él
  if (r === 'notes' || r === 'sheet') showList(r === 'sheet' ? { kind: 'all' } : filt);
  else if (r === 'review') setMode('review');
  else if (r === 'search' && PH.q) { simOn() ? showList({ kind: 'all' }) : openView(); openPalette(PH.q.q, PH.q.f); $('#pq').blur(); } else openView(PH.vt, { f: PH.vf });
}
// openNote avisa antes de cambiar de nota
function phFrom(id) {
  if (!PH.on || PH.bk) return;
  const w = document.body.dataset.ph || phWhere(); // donde se estaba: lo que se pulsó puede haberlo cerrado ya
  if (PH.tab && PH.list) { filt = filt.kind === 'trash' ? { kind: 'all' } : filt; document.body.classList.add('lp-open'); }
  if (PH.tab && PH.lpTap) PH.stack = [];
  else if (w === 'note') { if (cur && cur !== id && S.notes[cur] && !isEmpty(S.notes[cur])) PH.stack.push(cur); } else { PH.root = w === 'trash' ? 'notes' : w === 'study' ? 'review' : w; PH.stack = []; PH.vt = w === 'home' && VW.tab === 'study' ? 'study' : undefined; PH.vf = PH.vt && VW.f; }
  $('#main').classList.remove('phin');
  if (w !== 'note' && !PH.tab && !RM()) { void $('#main').offsetWidth; $('#main').classList.add('phin'); }
}
function phGo(t) {
  if (editing) commitEdit();
  closePop(false);
  closePanelAny();
  if (t === 'chat') { if (phChat()) return $('#cx .cx-l').scrollTo({ top: 1e6, behavior: 'smooth' }); if (phWhere() === 'search') closePalette(); return EXT.chat({ tab: 1 }); }
  if ($('#cx')) EXT.chatClose();
  const w = phWhere();
  if (t !== 'search' && w === 'search') closePalette();
  const in_ = phWhere();
  if (t === 'new') return newNoteOpen((in_ === 'notes' || (PH.tab && in_ === 'note' && document.body.classList.contains('lp-open'))) && filt.kind === 'folder' ? filt.val : (in_ === 'home' && VW.tab === 'study' && VW.f) || '');
  if (t === 'search') { if (w === 'search') { $('#pq').focus(); $('#pq').select(); } else openPalette(); return; }
  if (t === 'home') { if (in_ === 'home' && VW.tab === homeTab() && !VW.f) vwEl.scrollTo({ top: 0, behavior: 'smooth' }); else openView(); return; }
  if (t === 'notes' && PH.tab) { PH.list = 1; phList(1); if (in_ !== 'note') { PH.root = 'home'; PH.stack = []; } else if (filt.kind !== 'all') return showList({ kind: 'all' }); if (!S.notes[cur] || isEmpty(S.notes[cur])) { const n = notesList().find(x => !isEmpty(x)); if (n) { PH.lpTap = 1; openNote(n.id); PH.lpTap = 0; } } return showList(filt.kind === 'trash' ? { kind: 'all' } : filt); }
  if (t === 'notes') { if (in_ === 'notes') { if (filt.kind !== 'all') showList({ kind: 'all' }); else $('#lp').scrollTo({ top: 0, behavior: 'smooth' }); } else showList(filt.kind === 'trash' ? { kind: 'all' } : filt); return; }
  if (t === 'review' && in_ !== 'review') { document.body.classList.remove('lp-open'); setMode('review'); }
}
const closePanelAny = () => EXT.closeAI?.();
/* en la tableta, la lista se puede guardar para dejar la nota sola; se recuerda */
PH.list = 1;
function phList(on) {
  PH.list = on ? 1 : 0;
  try { localStorage.setItem('kerno-lista', PH.list); } catch (e) { /* sin sitio donde recordarlo */ }
  document.body.classList.toggle('lp-open', !!on);
  if (on) renderList();
  phSync();
}
try { PH.list = localStorage.getItem('kerno-lista') === '0' ? 0 : 1; } catch (e) { /* sin sitio donde recordarlo */ }

/* ---------- lo que se pinta fijo: la barra y la cabecera ---------- */
function phDraw() {
  const four = (EXT.chat ? 'chat' : 'search') + hasHome() + uses('rev') + modeOf(); // sin la IA, ese sitio es para buscar
  if (PH.lang === LANG + four && pbEl.firstChild) return;
  PH.lang = LANG + four;
  $('#pqb').innerHTML = sv(PI.back, 24);
  $('#pqb').setAttribute('aria-label', tr('Volver'));
  const b = (k, l) => `<button data-pb="${k}" class="pb-t"><svg class="i-${k}" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PBI[k]}</svg><span>${l}</span></button>`;
  pbEl.setAttribute('aria-label', 'Kerno');
  pbEl.innerHTML = `<svg class="pb-s" aria-hidden="true"><path/></svg>` + `<div class="pb-g">${hasHome() ? b('home', sbOn() ? LX('Estudio', 'Study') : tr('Inicio')) : ''}${b('notes', tr('Notas'))}</div>` + `<button data-pb="new" class="pb-n" aria-label="${tr('Nueva nota')}"><i>${sv(PI.plus, 26)}</i></button><div class="pb-g">${uses('rev') ? b('review', tr('Repaso')).replace('</button>', '<em></em></button>') : ''}${EXT.chat ? b('chat', LX('Chat', 'Chat')) : b('search', tr('Buscar'))}</div>`;
  PH.bar = 0;
  phBar();
  ptEl.innerHTML = `<button class="pt-b pt-l" data-pt="list" aria-label="${LX('Mostrar u ocultar la lista', 'Show or hide the list')}">${sv('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15M6 8.5h1M6 11.5h1"/>', 23)}</button><button class="pt-b" data-pt="back" aria-label="${simOn() ? LX('Tus notas', 'Your notes') : LX('Volver', 'Back')}">${sv(simOn() ? simIco : PI.back, 24)}</button><b></b>${simOn() ? `<button class="pt-b" data-sim="new" aria-label="${tr('Nueva nota')}">${sv(PI.pen, 22)}</button>` : ''}<button class="pt-b" data-pt="more" aria-haspopup="menu" aria-label="${LX('Opciones de la nota', 'Note options')}">${sv(DOTS, 24)}</button>`;
  tbEl.setAttribute('aria-label', tr('Formato'));
  tbEl._k = '';
}
/* La barra es un dibujo: el hueco sigue al botón. Al pulsarlo, los dos ceden y vuelven con un muelle. */
const PBS = { y: 0, v: 0, to: 0, raf: 0, at: 0, d: 0, dk: 0 };
function phBar() {
  const s = pbEl.querySelector('.pb-s'), W = innerWidth, H = pbEl.offsetHeight || 64;
  if (!s) return;
  const c = W / 2, R = 33, f = 22, cy = -7 + PBS.y - PBS.d * 26, dy = f - cy, dx = Math.sqrt(Math.max(0, (R + f) ** 2 - dy * dy)), k = R / (R + f), X = dx * k, Y = cy + dy * k, n = v => v.toFixed(2);
  if (PH.bar !== W + '/' + H) { PH.bar = W + '/' + H; s.setAttribute('viewBox', `0 -2 ${W} ${H + 2}`); s.style.cssText = `width:${W}px;height:${H + 2}px`; }
  s.firstChild.setAttribute('d', `M-2 0H${n(c - dx)}A${f} ${f} 0 0 1 ${n(c - X)} ${n(Y)}A${R} ${R} 0 0 0 ${n(c + X)} ${n(Y)}A${f} ${f} 0 0 1 ${n(c + dx)} 0H${W + 2}V${H + 4}H-2Z`);
  const i = pbEl.querySelector('.pb-n i').style;
  i.translate = `0 ${n(PBS.y + PBS.d * 39)}px`;
  i.scale = PBS.d ? n(1 - PBS.d * .17) : '';
}
/* En el chat, el sitio de encima de la barra es para escribir: el hueco se cierra y el botón baja dentro */
function phDock(on) {
  const to = on ? 1 : 0;
  if (PBS.dk === to) return;
  PBS.dk = to;
  const a = PBS.d, t0 = performance.now(), step = t => {
    if (PBS.dk !== to) return;
    const k = RM() ? 1 : Math.min(1, Math.max(0, t - t0) / 300);
    PBS.d = a + (to - a) * (1 - (1 - k) ** 3);
    phBar();
    if (k < 1) requestAnimationFrame(step);
  };
  step(t0 + (RM() ? 999 : 0));
}
function phSpring(to, kick = 0) {
  PBS.to = to;
  PBS.v += kick;
  if (RM()) { PBS.y = 0; return phBar(); }
  if (PBS.raf) return;
  PBS.at = performance.now();
  const step = t => {
    const d = Math.min(.032, (t - PBS.at) / 1000);
    PBS.at = t;
    for (let i = 0; i < 4; i++) { PBS.v += ((PBS.to - PBS.y) * 420 - PBS.v * 21) * d / 4; PBS.y += PBS.v * d / 4; }
    const still = Math.abs(PBS.to - PBS.y) < .05 && Math.abs(PBS.v) < .8;
    if (still) PBS.y = PBS.to;
    phBar();
    PBS.raf = still ? (PBS.v = 0) : requestAnimationFrame(step);
  };
  PBS.raf = requestAnimationFrame(step);
}
pbEl.addEventListener('pointerdown', e => { if (e.target.closest('.pb-n')) { phSpring(5); buzz('tap'); } });
for (const k of ['pointerup', 'pointercancel', 'pointerleave']) pbEl.addEventListener(k, () => { if (PBS.to) phSpring(0); });
pbEl.addEventListener('click', e => { const b = e.target.closest('[data-pb]'); if (b && !PH.long) phGo(b.dataset.pb); PH.long = 0; });
// en la tableta un menú sale junto a lo que se acaba de tocar; en el móvil sube desde abajo y da igual
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#pop,#mdl')) PH.at = e.target.closest?.('button,[role=button],.li'); }, true);
const phAt = () => (PH.tab && PH.at?.isConnected && PH.at.getClientRects().length ? PH.at : ptEl);
ptEl.addEventListener('click', e => { const b = e.target.closest('[data-pt]'); if (!b) return $('#main').scrollTo({ top: 0, behavior: 'smooth' }); if (b.dataset.pt === 'list') phList(!document.body.classList.contains('lp-open')); else if (b.dataset.pt === 'back') phLeave(); else noteSheet(); });
// mantener pulsado el + : otras formas de empezar
{
  let t = 0;
  pbEl.addEventListener('touchstart', e => { PH.long = 0; if (!e.target.closest('.pb-n')) return; t = setTimeout(() => { PH.long = 1; buzz('hold'); newSheet(); }, 420); }, { passive: true });
  for (const k of ['touchend', 'touchcancel', 'touchmove']) pbEl.addEventListener(k, () => clearTimeout(t), { passive: true });
  // soltar justo al notar la vibración no es una pulsación: cerraría el menú recién abierto
  pbEl.addEventListener('touchend', e => { if (PH.long) e.preventDefault(); }, { passive: false });
  pbEl.addEventListener('contextmenu', e => e.preventDefault());
}
function newSheet() {
  popMenu(pbEl, [
    { label: tr('Nueva nota'), ic: PI.pen, fn: () => phGo('new') },
    ...(uses('tpl') ? [{ label: tr('Usar una plantilla'), ic: PI.tpl, fn: () => templateDialog() }] : []),
    { label: tr('Nota de hoy'), ic: PI.notes, fn: () => todayNote() },
    { label: LX('Nueva carpeta', 'New folder'), ic: BKI, fn: () => folderDialog(phWhere() === 'notes' && filt.kind === 'folder' ? filt.val : '') }]);
}
function phSync() {
  if (!PH.on || !S) return;
  phDraw();
  const w = phChat() ? 'chat' : phWhere(), B = document.body;
  phDock(w === 'chat' && !PH.tab);
  if (B.dataset.ph !== w) { if (B.dataset.ph) $('#tipB')?.remove(); const up = /^(note|study)$/.test(B.dataset.ph || '') && !/^(note|study)$/.test(w); B.dataset.ph = w; if (up) { PBS.y = 9; phSpring(0); } if (w !== 'note') hideTb(); }
  const tab = w === 'search' && EXT.chat ? (hasHome() ? 'home' : 'notes') : w === 'trash' || w === 'note' ? 'notes' : w === 'study' ? 'review' : w;
  B.classList.toggle('pt-back', !PH.tab || PH.stack.length > 0);
  pbEl.querySelectorAll('[data-pb]').forEach(b => { const on = b.dataset.pb === tab; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const due = pbEl.querySelector('em');
  if (due) due.textContent = $('#mRn').textContent;
  const n = S.notes[cur];
  ptEl.querySelector('b').textContent = n && !isEmpty(n) ? titleOf(n) : '';
  phHead();
  phHist();
}
// medir obliga a colocar la nota entera: solo se hace al desplazarla
function phHead(e) { if (document.body.dataset.ph !== 'note') return; if (!e && PH.hd === cur + '|' + ptEl.className) return; const t0 = cur; const t = $('#blocks .t-title'); ptEl.classList.toggle('on', !!t && t.getBoundingClientRect().bottom < 50); PH.hd = t0 + '|' + ptEl.className; }
$('#main').addEventListener('scroll', () => { if (PH.on) phHead(1); }, { passive: true });

/* ---------- el gesto o el botón de volver del teléfono ----------
   Cada paso hacia dentro deja una entrada en el historial del navegador; volver la gasta y deshace un paso.
   Las que sobran (un menú que se cerró tocando fuera) no se quitan: se aprovechan en el siguiente paso. */
function phHist() {
  if (PH.skip === 2) return;
  try { for (const d = phDepth(); PH.h < d; PH.h++) history.pushState({ kerno: PH.h + 1 }, ''); } catch (e) { PH.skip = 2; }
}
addEventListener('popstate', e => {
  if (!PH.on || !S) return;
  const h = e.state?.kerno || 0, was = PH.h;
  PH.h = h;
  if (PH.skip === 1) { PH.skip = 0; return phSync(); }
  if (h >= was) return phSync();
  if (phDepth()) { phBack(); return phSync(); }
  if (h) { PH.skip = 1; history.go(-h); } // en Inicio ya no queda nada que deshacer: el siguiente gesto sale
});

/* ---------- el teclado ----------
   Todo lo de abajo se apoya en su borde. El navegador dice cuánto ocupa, menos cuando Kerno está dentro de otra
   página (la app de Claude, un visor): ahí se calcula, y la barra no se mueve de su sitio. */
const phText = a => !!a && (a.matches?.('textarea,[contenteditable="true"]') || (a.tagName === 'INPUT' && !/^(checkbox|radio|range|color|file|button)$/.test(a.type)));
const kbfEl = document.createElement('div'); // lo que tapa el teclado: si se puede tocar, es que ya no está
kbfEl.id = 'kbf';
kbfEl.innerHTML = `<span>${sv(PI.hide, 22)}<b></b></span>`; // solo se lee cuando el teclado ya se ha ido
tbEl.before(kbfEl);
kbfEl.addEventListener('touchend', e => { e.preventDefault(); phDone(); });
kbfEl.addEventListener('click', phDone);
function phDone() {
  clearTimeout(PH.gt);
  if (PH.pan !== 1) hideTb(1);
  PH.pan = 0;
  PH.aa = false;
  if (M.mode) closeMenu();
  if (TS) clearTS();
  if (editing) commitEdit();
  if ($('#kai .kai-tabs')) EXT.closeAI(); // las opciones de la IA se van con el teclado; una respuesta se queda para leerla
  document.activeElement?.blur();
  PH.gone = false;
  hideTb();
  phVV();
}
// dentro de otra página nadie dice cuánto ocupa el teclado, pero sí qué trozo de Kerno se ve
if (PH.blind) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1';
  document.body.append(el);
  new IntersectionObserver(L => {
    const r = L.at(-1).intersectionRect, c = r.height ? Math.max(0, Math.round(innerHeight - r.bottom)) : 0;
    if (!phText(document.activeElement)) PH.cut0 = c;
    PH.cut = c;
    if (PH.on) phVV();
  }, { threshold: Array.from({ length: 101 }, (_, i) => i / 100) }).observe(el);
}
addEventListener('touchstart', e => { const s = e.touches[0], d = Math.round(s.screenY - s.clientY); if (d > 0 && d < screen.height * .4) PH.sy = d; }, { passive: true, capture: true });
// lo que ocupa el teclado de la pantalla: en una tableta, menos de pie y más tumbada
const phShare = () => (PH.tab ? (innerWidth > innerHeight ? .46 : .32) : .446);
function phGuess(H) {
  const gap = PH.sy ? Math.max(0, screen.height - PH.sy - H) : 0, k = Math.round(screen.height * phShare());
  return Math.max(0, Math.min(Math.round(H * .62), k - gap));
}
function phVV() {
  const v = window.visualViewport, H = innerHeight, cut = PH.cut - (PH.cut0 || 0) > 100 ? PH.cut : 0, k = Math.max(cut, v && Math.abs(v.scale - 1) < .05 ? Math.max(0, Math.round(H - v.height - v.offsetTop)) : 0), s = document.documentElement.style;
  PH.tall = Math.max(PH.w === innerWidth ? PH.tall : 0, H);
  PH.w = innerWidth;
  const on = PH.on && !PH.gone && (phText(document.activeElement) || (!!PH.aa && PH.pan === 1 && !!TS)), pan = on && PH.pan, seen = k > 100 || PH.tall - H > 100;
  if (on && seen && !pan) { PH.blind = false; PH.last = Math.max(k, PH.tall - H); }
  if (pan === 2 && seen) PH.pan = 0;
  // el teclado estaba y se ha cerrado con el gesto de volver: se ha terminado de escribir
  if (PH.up === innerWidth && on && !seen && !pan && editing) setTimeout(() => { if (PH.on && editing && PH.up === 0 && !PH.seen && phText(document.activeElement) && document.activeElement.closest('#blocks')) tbDo('hide'); }, 220);
  if (PH.up === innerWidth && on && !seen && !pan && document.activeElement.id === 'kaiq') setTimeout(() => { if (PH.on && !PH.seen && document.activeElement?.id === 'kaiq' && $('#kai .kai-tabs')) phDone(); }, 160);
  const up = !PH.up && on && seen && !pan;
  PH.up = on && seen && !pan ? innerWidth : 0;
  PH.seen = seen;
  const guess = on && PH.blind;
  PH.kb = guess ? phGuess(H) : pan ? Math.max(k, PH.pk - Math.max(0, PH.tall - H)) : k;
  PH.low = H - PH.kb;
  s.setProperty('--kb', PH.kb + 'px');
  s.setProperty('--vvh', (v && k && !cut ? Math.round(v.height) : PH.low) + 'px');
  document.body.classList.toggle('kb', on && (seen || PH.blind || !!pan));
  document.body.classList.toggle('kbg', !!guess && PH.pan !== 1);
  // se puede escribir pero no hay teclado en la pantalla (la app acaba de abrirse, o hay uno de verdad): sus botones no pintan nada
  document.body.classList.toggle('nk', on && !seen && !PH.blind && !pan && (!!PH.last || document.documentElement.classList.contains('droid')) && performance.now() - (PH.fo || 0) > 480);
  document.body.classList.toggle('pan', pan === 1);
  if (guess) kbfEl.querySelector('b').textContent = LX('Toca aquí para terminar de escribir', 'Tap here to finish writing');
  if (up && !tbEl.hidden) tbSlide(true);
  if (on && phText(document.activeElement)) phReveal(document.activeElement);
}
/* «+» cambia el teclado por las opciones, en su mismo sitio y con su mismo alto. La línea sigue abierta, con el
   cursor donde estaba: solo se le dice al sistema que ahora no hace falta el teclado. */
const phKeys = (t, on) => { t.inputMode = on ? '' : 'none'; t.blur(); t.focus({ preventScroll: true }); };
const phPanH = () => (PH.blind ? phGuess(innerHeight) : Math.min(PH.last || Math.round(screen.height * phShare()), Math.round(PH.tall * .6)));
function phPan(t) {
  PH.pk = phPanH();
  PH.pan = 1;
  PH.pt = t;
  phKeys(t, false);
  phVV();
}
function phPanEnd() {
  if (PH.pan !== 1) return;
  const t = PH.pt;
  PH.pan = 2; // el teclado tarda un poco en volver: su sitio se guarda
  document.body.classList.remove('pan');
  // si lo elegido ha abierto otra línea, el teclado vuelve con ella
  setTimeout(() => { if (PH.pan === 1) return; if (t.isConnected && document.activeElement === t) phKeys(t, true); else t.inputMode = ''; phVV(); }, 0);
  setTimeout(() => { if (PH.pan === 2) { PH.pan = 0; phVV(); } }, 700);
}
/* Dentro de otra página nadie avisa de que el teclado se ha cerrado con el gesto de volver. Lo que sí se nota: el
   sistema se queda con el dedo que venía del borde, el teclado da por acabada la palabra que estaba a medias, o lo
   que mide la página vuelve a ser lo de antes de escribir. Los botones se van con él; si se sigue escribiendo, vuelven. */
function phGone(end) {
  if (!PH.on || !PH.blind || PH.gone || PH.pan === 1 || !phText(document.activeElement)) return;
  if (M.mode) closeMenu();
  PH.gone = true;
  if ($('#kai .kai-tabs')) $('#kai').classList.add('kai-gone');
  hideTb(1);
  phVV();
  // el gesto aún no ha terminado: si se soltara ya la línea, se llevaría también la pantalla
  if (end) PH.gt = setTimeout(() => { if (PH.gone) phDone(); }, 1200);
}
function phHere() {
  PH.at = performance.now();
  if (!PH.gone) return;
  clearTimeout(PH.gt);
  PH.gone = false;
  $('#kai')?.classList.remove('kai-gone');
  phVV();
  drawTb();
}
const phPrint = () => { const v = window.visualViewport; return [screen.availHeight, outerHeight, screenX, screenY, v?.height, v?.offsetTop, PH.cut].map(x => Math.round(x || 0)).join(); };
if (PH.blind) {
  let g = null;
  const o = { passive: true, capture: true };
  addEventListener('touchstart', e => {
    const t = e.touches[0];
    g = e.touches.length > 1 || tbEl.contains(e.target) ? null : { x: t.clientX, y: t.clientY, dx: 0, dy: 0, at: performance.now() };
    if (PH.gone && !kbfEl.contains(e.target)) phText(e.target) ? phHere() : phDone();
    PH.at = performance.now();
  }, o);
  addEventListener('touchmove', e => { if (g) { g.dx = e.touches[0].clientX - g.x; g.dy = e.touches[0].clientY - g.y; } }, o);
  addEventListener('touchcancel', () => {
    if (!g) return;
    const inw = g.x < 56 ? g.dx : g.x > innerWidth - 56 ? -g.dx : -1, was = g;
    g = null;
    // sin moverse y al cabo de un rato es una pulsación larga, no el gesto de volver
    if (inw >= 6 ? inw >= Math.abs(was.dy) : inw >= 0 && Math.abs(was.dy) < 6 && performance.now() - was.at < 350) phGone(true);
  }, o);
  for (const k of ['input', 'keydown', 'compositionstart']) addEventListener(k, () => { phHere(); if (k === 'input') PH.p1 = phPrint(); }, true);
  document.addEventListener('selectionchange', () => { PH.sel = performance.now(); });
  addEventListener('compositionend', () => {
    const t = performance.now();
    if (t - PH.at < 150) return; // lo acaba quien escribe: un espacio, una palabra de las que propone
    setTimeout(() => { if (PH.at < t && !(PH.sel > t + 40)) phGone(false); }, 400);
  }, true);
  addEventListener('focusin', () => { PH.gone = false; clearTimeout(PH.gt); }, true);
  setInterval(() => {
    if (!PH.on || !PH.blind || PH.gone || PH.pan || document.hidden) return;
    if (!phText(document.activeElement)) { PH.p0 = phPrint(); PH.p1 = ''; } else if (PH.p1 && PH.p1 !== PH.p0 && phPrint() === PH.p0) phGone(true);
  }, 250);
}
window.visualViewport?.addEventListener('resize', phVV);
window.visualViewport?.addEventListener('scroll', phVV);
// sin esto, la tecla de abajo a la derecha dice «Siguiente» y salta de campo en vez de hacer lo que toca
addEventListener('focusin', e => { const t = e.target; if (PH.on && t.tagName === 'INPUT' && phText(t) && !t.enterKeyHint) t.enterKeyHint = t.type === 'search' || /^(pq|fq|tgq|setq)$/.test(t.id) ? 'search' : t.closest('.ta-chips,.ta-pairs,#chs,.tbx') ? 'enter' : 'done'; }, true);
addEventListener('focusin', () => { PH.fo = performance.now(); if (PH.on) phVV(); setTimeout(phVV, 60); setTimeout(phVV, 500); });
addEventListener('focusout', () => setTimeout(phVV, 60));
// lo que se escribe queda siempre a la vista: entre lo que hay fijo arriba y los botones o el teclado
function phReveal(el) {
  if (!el?.isConnected) return;
  if (el.closest('#blocks')) return phSee();
  let r = el.getBoundingClientRect();
  if (r.height && r.bottom <= PH.low - 12 && r.top >= 8) return;
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.scrollHeight <= p.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
    r = el.getBoundingClientRect();
    p.scrollTop += r.top - Math.max(p.getBoundingClientRect().top + 24, PH.low * .4);
    if (el.getBoundingClientRect().bottom <= PH.low - 12) break;
  }
}
function phSee() {
  if (document.body.classList.contains('lkd')) return; // la pantalla de una nota bloqueada no se mueve
  const t = document.querySelector('#blocks .editing textarea.ed') || (document.activeElement?.closest?.('#blocks') ? document.activeElement : null);
  if (!t) return;
  if (t._i === 0 && t.offsetHeight < 160 && t.offsetTop < 260) { if ($('#main').scrollTop) $('#main').scrollTop = 0; return; } // en el título, la nota se ve desde arriba
  const r = t.classList.contains('ed') && t.offsetHeight > 60 ? caretXY(t, t.selectionStart) : (b => ({ y: b.top, h: b.height }))(t.getBoundingClientRect());
  const low = innerHeight - PH.kb - (tbEl.hidden ? 0 : tbEl.offsetHeight) - ($('#menu').hidden || PH.pan === 1 ? 0 : $('#menu').offsetHeight) - 12, top = 60;
  const d = r.y + r.h > low ? Math.min(r.y + r.h - low, r.y - top) : r.y < top ? r.y - top : 0;
  if (Math.abs(d) > 2) { PH.hold = performance.now() + 250; $('#main').scrollTop += d; }
}

/* ---------- los botones sobre el teclado ---------- */
const tbB = (k, ic, l, o = '') => `<button data-tb="${k}" aria-label="${l}"${o}>${sv(ic, 22)}</button>`;
const tbL = (k, t, l) => `<button data-tb="${k}" aria-label="${l}" class="tx x-${k}"><span>${t}</span></button>`;
const tbEd = () => document.querySelector('#blocks .editing textarea.ed');
function tbKind() {
  if (document.querySelector('#blocks .t-table.editing')) return 'table';
  const t = tbEd();
  if (!t) return '';
  return (t.selectionStart !== t.selectionEnd && document.activeElement === t) || TS ? 'sel' : 'text';
}
const WRAPS = noc => tbL('bold', 'B', tr('Negrita')) + tbL('it', 'I', tr('Cursiva')) + tbL('strike', 'S', tr('Tachado')) + tbL('mark', 'A', tr('Resaltar')) + (noc ? '' : `<button data-tb="col" aria-label="${tr('Color')}" aria-expanded="${PH.aa === 'col'}">${clIc(22)}</button>`) + tbB('icode', '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5"/>', tr('Código en línea'));
const TBT = { ul: 'bullet', ol: 'num', cinfo: 'callout' };
function drawTb() {
  if (!PH.on) return;
  const k = PH.gone ? '' : tbKind(), was = tbEl.hidden;
  tbEl.hidden = !k;
  document.body.classList.toggle('tb-on', !!k);
  if (!k) { if (PH.aa) fmtOff(); return; }
  const key = k + LANG + (EXT.dictate ? 'm' : '') + (EXT.askNote ? 'a' : '') + uses('more') + simOn();
  if (tbEl._k !== key) {
    tbEl._k = key;
    const hide = tbB('hide', PI.hide, LX('Esconder el teclado', 'Hide keyboard'));
    if (k === 'table') {
      tbEl.innerHTML = `<div class="tb-r">${tbL('t-row', tr('+ Fila'), tr('Añadir fila'))}${tbL('t-col', tr('+ Columna'), tr('Añadir columna'))}${tbB('t-tools', FUN, tr('Ordenar y filtrar'))}${tbB('t-chart', '<path d="M5 20V11M12 20V4M19 20v-6"/>', tr('Hacer un gráfico'))}${tbB('t-more', DOTS, LX('Más', 'More'))}${hide}</div>`;
    } else if (k === 'sel') {
      tbEl.innerHTML = `<div class="tb-r">${EXT.askSel ? tbB('ai', AIC.agent, 'KernoAI') : ''}${WRAPS()}${tbB('link', CMDI.link || '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', tr('Enlace a nota'))}${EXT.askSel ? '' : tbB('cloze', CMDI.cloze || PI.x, tr('Ocultar dato'))}${hide}</div>`;
    } else {
      const D = c => CMDI[c], more = [['undo', PI.undo, tr('Deshacer')], ['redo', PI.redo, tr('Rehacer')], ['out', PI.out, LX('Menos sangría', 'Outdent')], ['in', PI.in, LX('Más sangría', 'Indent')],
        ['day', D('day'), tr('Elegir un día')], ...(simOn() ? [] : [['link', D('link'), tr('Enlace a nota')], ['up', PI.up, tr('Subir bloque')], ['down', PI.down, tr('Bajar bloque')], ['delb', PI.bin, tr('Eliminar bloque')]])];
      const x = tbEl.querySelector('.tb-x')?.scrollLeft || 0;
      // en Simple, solo lo de cada día; el resto, detrás del +
      if (simOn()) tbEl.innerHTML = `<div class="tb-r tb-s"><div class="tb-x sm-x"><button data-tb="aa" class="tx" aria-label="${tr('Formato')}" aria-expanded="${!!PH.aa}"><span>Aa</span></button>${tbB('task', PI.task, tr('Tarea'))}${tbB('table', D('table'), tr('Tabla'))}${tbB('img', PI.img, tr('Imagen'))}${tbB('draw', D('draw'), tr('Dibujar a mano'))}${EXT.dictate ? tbB('mic', AIC.voice, LX('Dictar', 'Dictate')) : ''}${tbB('add', PI.plus, LX('Añadir algo', 'Add something'))}${tbB('undo', PI.undo, tr('Deshacer'))}${tbB('redo', PI.redo, tr('Rehacer'))}</div>${hide}</div>`;
      else tbEl.innerHTML = `<div class="tb-r tb-s"><div class="tb-x">${tbB('add', PI.plus, LX('Añadir algo', 'Add something'), ' class="tb-add"')}${EXT.askNote ? tbB('ai', AIC.agent, LX('Pedir a KernoAI', 'Ask KernoAI')) : ''}${tbB('task', PI.task, tr('Tarea'))}${tbB('ul', PI.list, tr('Lista'))}<button data-tb="aa" class="tx" aria-label="${tr('Formato')}" aria-expanded="${!!PH.aa}"><span>Aa</span></button>${tbB('img', PI.img, tr('Imagen'))}${uses('more') ? tbB('chart', D('chart'), tr('Gráfico')) : ''}${tbB('table', D('table'), tr('Tabla'))}${EXT.dictate ? tbB('mic', AIC.voice, LX('Dictar', 'Dictate')) : ''}${more.map(([k, ic, l]) => tbB(k, ic, l)).join('')}</div>${hide}</div>`;
      tbEl.querySelector('.tb-x').scrollLeft = x;
    }
  }
  if (was && !PH.nb && PH.pan !== 1) tbSlide(true);
  if (PH.aa && k === 'table') fmtOff();
  const t = tbEd(), ty = t && t._i > 0 ? infoOf(t._b, t._i).type : '';
  { const b = tbEl.querySelector('[data-tb=col]'), h = b && clIc(22); if (b) b.setAttribute('aria-expanded', !!PH.aa); if (b && b._h !== h) { b._h = h; b.innerHTML = h; } const a = tbEl.querySelector('[data-tb=aa]'); if (a) a.setAttribute('aria-expanded', !!PH.aa); }
  fmtDraw(k);
  document.querySelectorAll('#tb [data-tb],#fmt [data-tb]').forEach(b => b.classList.toggle('on', (TBT[b.dataset.tb] || b.dataset.tb) === ty || (/^(aa|col)$/.test(b.dataset.tb) && !!PH.aa) || (b.dataset.tb === 'add' && M.mode === 'slash')));
}
// los botones entran uno detrás de otro cuando vuelven a su sitio
function phBarIn() { PH.nb = 1; drawTb(); PH.nb = 0; tbEl.classList.remove('tb-in'); void tbEl.offsetWidth; tbEl.classList.add('tb-in'); clearTimeout(PH.bi); PH.bi = setTimeout(() => tbEl.classList.remove('tb-in'), 700); }
/* una hoja quieta: arrastrarla no mueve nada, salvo una lista que de verdad no cabe */
function phSheet(p) {
  let y = 0;
  const on = () => p.id === 'kai'; // dentro de la nota ya no es una hoja
  p.addEventListener('mousedown', e => { if (on() && !e.target.closest('input,textarea')) e.preventDefault(); });
  p.addEventListener('touchstart', e => { y = e.touches[0].clientY; }, { passive: true });
  p.addEventListener('touchmove', e => {
    const l = e.target.closest('.kai-list,.kai-out,.kai-ft'), d = e.touches[0].clientY - y;
    y = e.touches[0].clientY;
    if (!on() || !e.cancelable || (l && l.scrollWidth > l.clientWidth + 2)) return;
    if (l && l.scrollHeight > l.clientHeight + 4 && (d < 0 ? l.scrollTop + l.clientHeight < l.scrollHeight - 1 : l.scrollTop > 0)) return;
    e.preventDefault();
  }, { passive: false });
}
// go: el teclado también se va
function hideTb(go) {
  if (go && !tbEl.hidden && PH.kb > 100) tbSlide(false);
  tbEl.hidden = true;
  PH.aa = false;
  fmtEl.hidden = true;
  document.body.classList.remove('tb-on');
}
/* Los botones van con el teclado: suben detrás de su borde y bajan con él, con la misma curva y el mismo tiempo que usa
   Android. Si el navegador avisa del teclado (fuera de la app de Claude), esperan a ese aviso. */
const KBC = 'cubic-bezier(.2,0,0,1)';
function tbSlide(up) {
  PH.an?.cancel();
  if (RM()) return;
  const h = tbEl.offsetHeight || 43, k = PH.kb;
  if (up && !PH.seen && !PH.blind) { if (matchMedia('(pointer:coarse)').matches) PH.an = tbEl.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(100%)' }], { duration: 400 }); return; } // el aviso llega enseguida; con un teclado de verdad, no
  if (up) { PH.an = tbEl.animate([{ transform: `translateY(${k + h}px)` }, { transform: 'none' }], { duration: 285, delay: PH.blind ? 60 : 0, easing: KBC, fill: 'backwards' }); return; }
  tbEl.style.bottom = k + 'px';
  tbEl.classList.add('bye');
  const a = PH.an = tbEl.animate([{ transform: 'none' }, { transform: `translateY(${k + h}px)` }], { duration: 220, easing: KBC, fill: 'forwards' }), end = () => { if (PH.an === a || !PH.an) { tbEl.classList.remove('bye'); tbEl.style.bottom = ''; PH.an = null; } a.cancel(); };
  a.finished.then(end, () => { tbEl.classList.remove('bye'); tbEl.style.bottom = ''; });
}
tbEl.addEventListener('mousedown', e => e.preventDefault());
tbEl.addEventListener('click', e => { const b = e.target.closest('[data-tb]'); if (b) tbDo(b.dataset.tb); });
// el título no lleva formato: se sigue en la línea de debajo
function tbLine() {
  const t = tbEd();
  if (!t || t._i > 0) return t;
  const n = S.notes[cur];
  if (!n.blocks[1] || n.blocks[1].text.trim()) { n.blocks.splice(1, 0, { id: uid(), text: '', indent: 0 }); touch(); renderNote(); }
  editBlock(n.blocks[1].id, 0);
  return tbEd();
}
function tbDo(k) {
  if (k === 'hide') { if (M.mode) closeMenu(); PH.pan = 0; PH.aa = false; hideTb(1); commitEdit(); document.activeElement?.blur(); return; }
  if (k === 'undo' || k === 'redo') return undoRedo(k === 'redo');
  if (k.startsWith('t-')) return document.querySelector(`#blocks .tbt [data-t="${k.slice(2)}"]`)?.click();
  if (k === 'aa' || k === 'col') return phFmt(PH.aa ? false : k === 'col' ? 'col' : true); // «Aa» al escribir y la A de colores al seleccionar: nunca los dos a la vez
  if (PH.aa && /^(add|ai|mic|img|chart|table|link|day)$/.test(k)) fmtOff();
  if (k === 'add' && M.mode) { closeMenu(); return drawTb(); }
  if (k === 'mic') { if (M.mode) closeMenu(); return EXT.dictate(); }
  if (k === 'ai' && tbKind() === 'sel') return EXT.askSel();
  if (TS && CMDS.find(c => c.id === k)?.wrap) return wrapTS(CMDS.find(c => c.id === k).wrap);
  const t = tbLine();
  if (!t) return;
  if (M.mode) closeMenu();
  const b = t._b, at = t.selectionStart, c = CMDS.find(x => x.id === k);
  if (k === 'add') { PH.aa = false; phPan(t); openInsert(t); $('#menu').scrollTop = 0; drawTb(); return phSee(); }
  if (k === 'ai') { // en una línea vacía escribe ahí; si no, se pide algo sobre la nota
    if (b.text.trim()) return EXT.askNote();
    return CMDS.find(x => x.id === 'aiask2').run({ b });
  }
  if (k === 'img') { imgAfter = b.id; return $('#imgIn').click(); }
  if (k === 'in' || k === 'out') { t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: k === 'out', bubbles: true, cancelable: true })); return; }
  if (t._wrap && !/^(up|down|delb)$/.test(k)) return;
  if (k === 'link') return insLink(b, at);
  if (c.run) return c.run({ b, ta: t, s: at, e: at });
  if (c.wrap) {
    // sin nada seleccionado, se aplica a la palabra en la que se está
    if (at === t.selectionEnd) { const v = t.value; let s = at, e = at; while (s > 0 && /[\p{L}\p{N}]/u.test(v[s - 1])) s--; while (e < v.length && /[\p{L}\p{N}]/u.test(v[e])) e++; if (e > s) { t.setSelectionRange(s, e); applyWrap(t, c.wrap); const p = at + t.selectionStart - s; t.setSelectionRange(p, p); return; } } // y se sigue escribiendo donde se estaba, sin la palabra marcada
    return applyWrap(t, c.wrap);
  }
  const was = infoOf(b, t._i).type === (TBT[k] || k) && k !== 'p', d = setPrefix(b, was ? '' : c.block);
  done(b, Math.max(0, at + d));
}
document.addEventListener('selectionchange', () => { if (PH.on && (editing || TS)) { clearTimeout(PH.st); PH.st = setTimeout(drawTb, 40); } });
$('#blocks').addEventListener('focusin', () => { if (PH.on) { phVV(); drawTb(); phSee(); setTimeout(phSee, 80); } });
$('#blocks').addEventListener('input', () => { if (PH.on) requestAnimationFrame(phSee); });

/* ---------- la letra: tipo de línea, formato y color ----------
   Se abren en el sitio del teclado, como las opciones de «+», y se quedan para cambiar varias cosas. El teclado vuelve
   al tocar otra vez su botón o el texto. */
const fmtEl = document.createElement('div');
fmtEl.id = 'fmt';
fmtEl.hidden = true;
fmtEl.setAttribute('role', 'group');
tbEl.after(fmtEl);
function phFmt(v) {
  if (!v) { PH.aa = false; fmtEl.hidden = true; if (TS) { PH.pan = 0; phVV(); } else phPanEnd(); return drawTb(); }
  if (M.mode) closeMenu();
  const was = PH.aa;
  PH.aa = v;
  if (!was || PH.pan !== 1) {
    const t = tbEd();
    if (t) phPan(t); else { PH.pk = phPanH(); PH.pan = 1; PH.pt = null; }
  }
  drawTb();
  fmtEl.scrollTop = 0;
  phVV();
  if (TS) requestAnimationFrame(() => { const r = getSelection().rangeCount && getSelection().getRangeAt(0).getBoundingClientRect(), low = PH.low - tbEl.offsetHeight - 12; if (r && r.bottom > low) $('#main').scrollTop += Math.min(r.bottom - low, r.top - 70); });
}
// sin devolver el teclado: lo que viene después ya se ocupa
function fmtOff() {
  PH.aa = false;
  fmtEl.hidden = true;
  if (PH.pan === 1) { PH.pan = 0; if (PH.pt) PH.pt.inputMode = ''; document.body.classList.remove('pan'); setTimeout(phVV, 0); }
}
function fmtDraw(k) {
  const on = !!PH.aa && (k === 'sel' || k === 'text') && !tbEl.hidden;
  fmtEl.hidden = !on;
  if (!on) return;
  fmtEl.setAttribute('aria-label', tr('Formato'));
  const g = (c, x) => `<div class="fm-g ${c}">${x}</div>`, nm = (id, l, n) => `<button data-tb="${id}"${n ? ` aria-label="${n}"` : ''} class="fm-n x-${id}">${l}</button>`;
  const line = TS ? '' : g('n4', nm('p', tr('Texto')) + nm('h1', 'H1', tr('Título 1')) + nm('h2', 'H2', tr('Título 2')) + nm('h3', 'H3', tr('Título 3'))), mark = g('n5', WRAPS(1)), list = TS ? '' : g('n5', tbL('ol', '1.', tr('Lista numerada')) + tbB('quote', CMDI.quote || PI.list, tr('Cita')) + tbB('cinfo', CMDI.cinfo || PI.help, tr('Destacado')) + tbB('out', PI.out, LX('Menos sangría', 'Outdent')) + tbB('in', PI.in, LX('Más sangría', 'Indent'))), col = clPal();
  const h = PH.aa === 'col' ? col + mark + line + list : line + mark + list + col;
  if (fmtEl._h !== h) { const y = fmtEl.scrollTop; fmtEl._h = h; fmtEl.innerHTML = h; fmtEl.scrollTop = y; }
}
// un color sin nada seleccionado es para escribir con él: el teclado vuelve
fmtEl.addEventListener('mousedown', e => e.preventDefault());
fmtEl.addEventListener('click', e => { if (e.target.closest('[data-cl]') && tbEd()?._i === 0 && tbKind() === 'text') tbLine(); if (clPick(e)) { const t = tbEd(); return t && penOn(t) ? phFmt(false) : drawTb(); } const b = e.target.closest('[data-tb]'); if (b) { tbDo(b.dataset.tb); drawTb(); } });
// tocar el texto es seguir escribiendo
$('#blocks').addEventListener('click', () => { if (PH.aa && PH.pan === 1) phFmt(false); }, true);

/* ---------- las hojas de opciones ---------- */
// un botón de una ventana no cierra el teclado al tocarlo: la ventana se movería y el toque caería en otro sitio
$('#mdl').addEventListener('mousedown', e => { if (PH.on && phText(document.activeElement) && e.target.closest('button') && !e.target.closest('input,textarea')) e.preventDefault(); });
function noteSheet() {
  if (editing) commitEdit();
  noteMenu(ptEl, cur);
}
// lo que tiene la hoja de la nota abierta, por orden de uso
function phNoteItems(id, L) {
  const n = S.notes[id], by = l => L.find(x => x.label === l) || {}, f = l => by(l).fn, open = id === cur && phWhere() === 'note';
  const find = { label: tr('Buscar'), ic: PI.search, q: 1, fn: () => openFind(false) }, move = { label: LX('Mover', 'Move'), ic: BKIN, q: 1, fn: () => moveDialog(id) };
  const arch = { label: n.arch ? tr('Sacar del archivo') : tr('Archivar'), ic: n.arch ? ARCO : ARCI, fn: () => archNote(id, !n.arch) };
  // desde la lista, lo que se usa menos va aparte: así cabe el vistazo
  const rest = [
    { label: n.icon ? tr('Cambiar icono…') : tr('Añadir icono…'), ic: PI.face, fn: f(n.icon ? tr('Cambiar icono…') : tr('Añadir icono…')) },
    ...(open && hasTicks(n) ? [{ label: tr('Desmarcar todo'), ic: PI.task, fn: () => untickAll(id) }] : []),
    { label: n.per ? LX('Dejar de repetir', 'Stop repeating') : LX('Repetir cada semana o mes…', 'Repeat every week or month…'), ic: PI.hist, fn: () => repeatDialog(id) },
    ...(open ? [{ label: tr('Duplicar'), ic: PI.copy, fn: f('Duplicar') }, ...(n.lk ? [] : [{ label: tr('Guardar como plantilla'), ic: PI.tpl, fn: () => saveTplDialog() }]), { label: tr('Historial de versiones'), ic: PI.undo, fn: () => versionsDialog() }] : []),
    { label: LX('Exportar…', 'Export…'), ic: PI.pdf, fn: () => popMenu(phAt(), [{ label: tr('Exportar a PDF'), ic: PI.pdf, fn: f('Exportar a PDF') }, { label: tr('Exportar a Markdown'), ic: PI.notes, fn: f('Exportar a Markdown') }]) }].filter(x => x.fn);
  const out = [
    { label: n.pinned ? tr('Desfijar') : tr('Fijar'), ic: PI.pin, q: 1, ckd: n.pinned, fn: f(n.pinned ? 'Desfijar' : 'Fijar') },
    { label: tr('Compartir'), ic: PI.share, q: 1, fn: () => shareDialog(id) }, move,
    open ? find : { label: tr('Duplicar'), ic: PI.copy, q: 1, fn: f('Duplicar') },
    ...(n.folder ? [{ label: LX(`Sacar de ${folderName(n.folder)}`, `Take out of ${folderName(n.folder)}`), raw: 1, ic: BKOUT, fn: () => bkPut([n], '') }] : []),
    ...(open && EXT.askNote ? [{ label: LX('Preguntar a KernoAI', 'Ask KernoAI'), ic: AIC.agent, fn: () => EXT.askNote() }] : []),
    ...(open && !simOn() ? rest : [...(open ? [] : [{ label: LX('Seleccionar notas', 'Select notes'), ic: PI.sel, fn: () => selStart(id) }]), arch, ...lkItems(n), { label: LX('Más opciones…', 'More options…'), ic: PI.more || DOTS, fn: () => popMenu(phAt(), rest) }]),
    ...(open && !simOn() ? [...lkItems(n), arch] : []),
    { label: tr('Mover a la papelera'), ic: PI.bin, danger: 1, sep: 1, fn: () => trashNote(id) }];
  return out.filter(x => x.fn);
}
function moreSheet() {
  const w = phWhere(), F = w === 'notes' && filt.kind === 'folder' ? filt.val : '';
  const sim = simOn(), dark = effDark(), so = S.settings.sort;
  popMenu(phAt(), [
    ...(EXT.upOne?.() || []).map(x => ({ ...x, ic: PI.upd })),
    ...(F ? [{ label: LX(`Carpeta «${folderName(F)}»`, `Folder “${folderName(F)}”`), ic: BKI, fn: () => folderMenu({ dataset: { fmenu: F }, getBoundingClientRect: () => ptEl.getBoundingClientRect() }) }] : []),
    ...(w === 'notes' || (PH.tab && document.body.classList.contains('lp-open')) ? [{ label: LX('Seleccionar notas', 'Select notes'), ic: PI.sel, fn: () => selStart() }] : []),
    ...(w === 'notes' && sim ? [{ label: LX('Nueva carpeta', 'New folder'), ic: BKI, fn: () => folderDialog('') }] : w === 'notes' ? [{ label: tr('Ordenar'), ic: PI.sort, fn: () => popMenu(phAt(), [['updated', 'Última edición'], ['created', 'Fecha de creación'], ['name', 'Nombre (A–Z)']].map(([v, l]) => ({ label: tr(l), ck: so === v, fn: () => setSetting('sort', v) }))) }, { label: LX('Nueva carpeta', 'New folder'), ic: BKI, fn: () => folderDialog('') }] : []),
    ...(sim ? simMore() : []),
    ...(uses('tpl') ? [{ label: tr('Plantillas'), ic: PI.tpl, fn: () => templateDialog() }] : []),
    ...(sim && !allNotes().some(n => n.arch) ? [] : [{ label: tr('Archivadas'), ic: ARCI, n: allNotes().filter(n => n.arch).length || '', fn: () => showList({ kind: 'arch' }) }]),
    { label: tr('Papelera'), ic: PI.bin, fn: () => showList({ kind: 'trash' }) },
    ...(sim ? [] : [{ label: dark ? LX('Modo claro', 'Light mode') : LX('Modo oscuro', 'Dark mode'), ic: dark ? PI.sun : PI.moon, fn: () => toggleTheme() }]),
    ...(vaultKey ? [{ label: tr('Bloquear Kerno'), ic: PI.lock, fn: () => lockNow() }] : []),
    ...(sim ? [] : [{ label: tr('Ayuda'), ic: PI.help, fn: () => helpDialog() }]),
    modeItem(),
    { label: tr('Ajustes'), ic: PI.gear, fn: () => settingsDialog() }]);
}
// la ayuda del móvil habla de gestos, no de teclas
function phHelp() {
  const L = [
    [PI.plus, LX('Nota nueva', 'New note'), LX('El + azul. Si lo mantienes pulsado: plantillas, la nota de hoy o una carpeta.', 'The blue +. Hold it for templates, today’s note or a folder.')],
    [PI.pen, LX('Escribir', 'Write'), LX('Toca una línea. Sobre el teclado tienes casillas, listas, formato e imágenes.', 'Tap a line. Above the keyboard you have checkboxes, lists, format and images.')],
    [PI.list, LX('Mover una línea', 'Move a line'), LX('Mantenla pulsada y arrástrala.', 'Press and hold it, then drag.')],
    [PI.notes, LX('Opciones de una nota', 'Note options'), LX('En la lista, deslízala: a la derecha se fija, a la izquierda se archiva o se borra. Mantenla pulsada para lo demás.', 'In the list, swipe it: right to pin it, left to archive or delete it. Press and hold for the rest.')],
    [PI.sel, LX('Varias a la vez', 'Several at once'), LX('En los tres puntos, «Seleccionar notas». Toca las que quieras o arrastra por las casillas.', 'In the three dots, “Select notes”. Tap the ones you want, or drag along the circles.')],
    [CLI, LX('Color', 'Colour'), LX('Selecciona un texto y toca la A con la raya de colores. Para escribir con un color, elígelo en Aa.', 'Select some text and tap the A with the coloured line. To write in a colour, choose it in Aa.')],
    [BDI, LX('Tablero', 'Board'), LX('Debajo de una tabla, «Tablero». Mantén pulsada una tarjeta para moverla.', 'Under a table, “Board”. Press and hold a card to move it.')],
    ...(EXT.chat ? [[AIC.agent, 'Chat', LX('Pregunta sobre tus notas o pide un cambio, desde la barra de abajo.', 'Ask about your notes or request a change, from the bar below.')], [PI.search, tr('Buscar'), LX('La lupa de Inicio busca en todas tus notas.', 'The magnifying glass on Home searches all your notes.')]] : []),
    [BKI, LX('Carpetas', 'Folders'), LX('Están en Notas. Toca una para abrirla y mantenla pulsada para cambiarle el nombre o el icono.', 'They are in Notes. Tap one to open it, and press and hold it to change its name or its icon.')],
    [PI.cal, LX('Tareas y calendario', 'Tasks and calendar'), LX('Toca una tarea para cambiarla de día. En el calendario, desliza para cambiar de mes.', 'Tap a task to change its day. In the calendar, swipe to change month.')],
    [PI.pen, LX('Tamaño de la letra', 'Text size'), LX('Pellizca la nota con dos dedos.', 'Pinch the note with two fingers.')]];
  modal(`<h2>${LX('Cómo se usa', 'How it works')}</h2><ul class="phh">${L.map(([i, a, b]) => `<li>${sv(i, 22)}<div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ul><div class="act"><button class="btn pri" data-close>${tr('Entendido')}</button></div>`);
}
/* en el teléfono, Inicio, Notas y Repaso no llevan título a la vista: ya lo dice la barra de abajo. Sigue ahí para quien usa
   un lector de pantalla. Lo que está dentro de algo (una carpeta, la papelera, el modo Simple) sí lo lleva. */
const hd0 = () => (onPhone() && !PH.tab && !simOn() ? ' hd0' : '');
const phMore = () => `<button class="ph-more" data-phm aria-haspopup="menu" aria-label="${LX('Más opciones', 'More options')}">${sv(DOTS, 24)}</button>`;
/* desde el buscador se vuelve con la flecha, además de con el gesto del teléfono */
$('#pqb').addEventListener('click', () => { $('#pq').blur(); closePalette(); phSync(); });
const phFind = () => (EXT.chat ? `<button class="ph-more" data-phs aria-label="${tr('Buscar')}">${sv(PI.search, 23)}</button>` : '');
document.addEventListener('click', e => { if (e.target.closest?.('[data-phm]')) moreSheet(); if (e.target.closest?.('[data-phs]')) phGo('search'); });

/* ---------- Notas: las carpetas y, debajo, las notas sueltas ---------- */
function phTabs() {
  const L = [{ kind: 'all', t: LX('Carpetas', 'Folders') }, { kind: 'every', t: tr('Todas') }];
  if (filt.kind === 'pinned' || bkPins().length || notesList().some(n => n.pinned)) L.push({ kind: 'pinned', t: tr('Fijadas') });
  if (filt.kind === 'arch' || allNotes().some(n => n.arch)) L.push({ kind: 'arch', t: tr('Archivadas') });
  return L;
}
function phListHTML(r) {
  if (simOn() && filt.kind !== 'trash') return simPhone(r);
  const k = filt.kind, rows = L => L.slice(0, LCH).map(phLi).join('');
  const sel = SEL.on ? `<div class="ph-h ph-sel"><h1 id="selT"></h1><button class="ph-more tx" id="selA"></button><button class="ph-more" id="selX" aria-label="${LX('Dejar de seleccionar', 'Stop selecting')}">${sv(PI.x, 24)}</button></div>` : '';
  if (k === 'folder') {
    const f = filt.val, sub = bkUp(f), K = SEL.on ? '' : bkSubs(f);
    return `${sel || `<div class="ph-h bk-bar"><button class="bk-b" data-bkback>${sv('<path d="M15 5l-7 7 7 7"/>', 22)}<span${sub ? ' translate="no"' : ''}>${sub ? esc(folderName(sub)) : LX('Carpetas', 'Folders')}</span></button><span class="sp"></span>${phFind()}<button class="ph-more" data-bkmenu="${esc(f)}" aria-label="${LX('Opciones de la carpeta', 'Folder options')}">${sv('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', 22)}</button></div>${bkHead(f)}`}<div class="lpl">${K}${r.length ? rows(r) : K ? '' : bkEmpty(f)}</div>`;
  }
  const tags = [...new Set(notesList().flatMap(n => tagsOf(n)))];
  const chip = (x, i, on) => `<button class="pch" role="tab" aria-selected="${on}" data-pf="${i}">${esc(x.t)}</button>`;
  const tag = k === 'tag' ? `<button class="pch" role="tab" aria-selected="true" data-pf="0">#${esc(filt.val)}${sv(PI.x, 13)}</button>` : '';
  const none = /^(all|every)$/.test(k)
    ? `<div class="ph-none">${sv(PI.notes, 34)}<b>${LX('Aquí estarán tus notas', 'Your notes will be here')}</b><p>${LX('Pulsa + para escribir la primera, o empieza con una plantilla.', 'Tap + to write the first one, or start from a template.')}</p>${uses('tpl') ? `<button class="btn" data-ptpl>${LX('Ver plantillas', 'See templates')}</button>` : ''}</div>`
    : k === 'arch' ? `<div class="ph-none">${sv(ARCI, 34)}<b>${LX('No hay notas archivadas', 'No archived notes')}</b><p>${LX('Desliza una nota a la izquierda para guardarla aquí.', 'Swipe a note to the left to keep it here.')}</p></div>`
    : `<div class="ph-none">${sv(PI.notes, 34)}<b>${LX('No hay notas aquí', 'No notes here')}</b></div>`;
  const shelf = k === 'all' && !SEL.on ? bkShelf() + (r.length && S.folders.length ? `<h2 class="bk-t">${LX('Notas sueltas', 'Loose notes')}<span>${r.length}</span></h2>` : '') : k === 'pinned' && !SEL.on && bkPins().length ? bkGrid(bkPins(), '', 0) : '';
  return `${sel || `<div class="ph-h${hd0()}${tags.length && uses('tags') ? ' h3b' : ''}"><h1>${tr('Notas')}</h1><button class="ph-more" data-tags aria-label="${LX('Etiquetas', 'Tags')}"${tags.length && uses('tags') ? '' : ' hidden'}>${sv('<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>', 21)}</button>${phFind()}${phMore()}</div>`}
  <div class="pcw"><div class="pcs"><div role="tablist" style="display:contents">${tag}${phTabs().map((x, i) => chip(x, i, x.kind === k)).join('')}</div></div></div>
  <div class="lpl">${shelf}${r.length ? rows(r) : (notesList().some(n => !isEmpty(n)) && k === 'all') || shelf ? '' : none}</div>`;
}
function phLi(n) {
  const body = sumUp(n), where = n.folder && filt.kind !== 'folder' ? folderName(n.folder) : '';
  return `<button class="li${PH.tab && n.id === cur ? " on" : ""}" data-id="${n.id}"><i class="lic${isIco(n.icon) || SEL.on ? '' : ' no'}">${isIco(n.icon) ? icoHTML(n.icon, 22) : sv(PI.notes, 21)}${selBox(n.id)}</i><span class="lit"><b>${esc(titleOf(n))}${n.pinned && filt.kind !== 'pinned' ? sv(PI.pin, 13) : ''}</b><span>${lkTag(n, 15)}${esc(body || tr('Sin contenido'))}</span></span><small>${esc(phWhen(S.settings.sort === 'created' ? n.created : edOf(n)))}${where ? `<br>${esc(where)}` : ''}</small></button>`;
}
const phWhen = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? d.toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' }) : fmtDate(t); };
$('#lp').addEventListener('click', e => {
  if (!PH.on) return;
  const c = e.target.closest('[data-pf]');
  if (c) return showList(phTabs()[+c.dataset.pf]);
  if (e.target.closest('[data-ptpl]')) return templateDialog();
  if (e.target.closest('[data-tags]')) { const T = new Map(); notesList().forEach(n => tagsOf(n).forEach(t => T.set(t, (T.get(t) || 0) + 1))); popMenu(phAt(), [...T].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t, k]) => ({ label: `#${t}`, n: k, fn: () => showList({ kind: 'tag', val: t }) }))); }
});
/* la píldora de Inicio y de Notas: todas las pestañas en una, y lo elegido se desliza de una a otra. La pantalla se vuelve a
   dibujar al cambiar, así que se guarda dónde estaba para salir desde ahí */
const PL = {}, PLO = new ResizeObserver(() => { phPill('home', false); phPill('notes', false); });
function phPill(k, anim = true) {
  const p = document.querySelector(k === 'home' ? '#vw .hd0>.vbar .vtabs' : '#lp .hd0+.pcw>.pcs'), on = p?.querySelector('[aria-selected=true]');
  if (!on) { delete PL[k]; return; }
  if (PL[k]?.el !== p) { PLO.disconnect(); PLO.observe(p); }
  if (!on.offsetWidth) return; // aún no se ve: el observador avisa cuando lo haga
  // tienen que verse todas: si no caben, primero se van los números, luego se juntan y luego la letra baja un poco
  const wide = () => p.scrollWidth > p.clientWidth + 1;
  p.classList.add('pl');
  p.classList.remove('f1', 'f2');
  // en Notas, la misma letra que en Inicio, que es donde hay más
  let f = k === 'notes' && PL.f || 14;
  p.style.setProperty('--plf', f + 'px');
  for (const c of ['f1', 'f2']) if (wide()) p.classList.add(c);
  while (f > 11 && wide()) p.style.setProperty('--plf', (f -= .5) + 'px');
  if (k === 'home') PL.f = f;
  const t = p.querySelector('.pl-t') || p.insertBefore(document.createElement('i'), p.firstChild), id = on.dataset.vt || on.dataset.pf + on.textContent, was = PL[k], to = { x: on.offsetLeft, w: on.offsetWidth };
  t.className = 'pl-t';
  t.style.cssText = `width:${to.w}px;transform:translateX(${to.x}px)`;
  const s = Math.max(0, Math.min(p.scrollWidth - p.clientWidth, to.x - (p.clientWidth - to.w) / 2));
  p.scrollLeft = was ? was.s : s;
  PL[k] = { ...to, id, s, el: p };
  if (!was || was.id === id || !anim || RM()) { p.scrollLeft = s; return; }
  const o = { duration: 340, easing: 'cubic-bezier(.3,1.25,.45,1)' }, c = { duration: 200, easing: 'ease-out' }, old = [...p.querySelectorAll('[role=tab]')].find(b => (b.dataset.vt || b.dataset.pf + b.textContent) === was.id);
  t.animate([{ width: was.w + 'px', transform: `translateX(${was.x}px)` }, { width: to.w + 'px', transform: `translateX(${to.x}px)` }], o);
  const C = b => getComputedStyle(b).color, a = C(on), z = old && C(old);
  if (z) { on.animate([{ color: z }, { color: a }], c); old.animate([{ color: a }, { color: z }], c); }
  if (s !== was.s) p.scrollTo({ left: s, behavior: 'smooth' });
  if (!was.held) buzz('tick');
}
/* y se arrastra: lo elegido va con el dedo, cambia de ancho al pasar por cada nombre y al soltar encaja en el más cercano */
{
  let d = null;
  const put = c => {
    const { B, t } = d;
    c = Math.max(B[0].c, Math.min(B.at(-1).c, c));
    let i = 0;
    while (i < B.length - 2 && c > B[i + 1].c) i++;
    const a = B[i], z = B[i + 1], f = (c - a.c) / (z.c - a.c), w = a.w + (z.w - a.w) * f, n = f < .5 ? a : z;
    d.x = c - w / 2;
    d.w = w;
    t.style.width = w + 'px';
    t.style.transform = `translateX(${d.x}px)`;
    if (n !== d.n) { d.n?.b.classList.remove('near'); n.b.classList.add('near'); if (d.n) buzz('tick'); d.n = n; }
  };
  document.addEventListener('touchstart', e => {
    d = null;
    const p = e.touches.length === 1 && e.target.closest?.('.pl'), on = p && p.querySelector('[role=tab][aria-selected=true]'), b = [...(p?.querySelectorAll('[role=tab]') || [])];
    if (!on || b.length < 2) return;
    // si no caben todas, el dedo desliza la fila, salvo que se coja lo elegido
    if (p.scrollWidth > p.clientWidth + 1 && !on.contains(e.target)) return;
    const u = e.touches[0];
    d = { p, on, t: p.querySelector('.pl-t'), k: p.closest('#vw') ? 'home' : 'notes', B: b.map(b => ({ b, w: b.offsetWidth, c: b.offsetLeft + b.offsetWidth / 2 })), x0: u.clientX, y0: u.clientY, go: false };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!d) return;
    const u = e.touches[0], dx = u.clientX - d.x0, dy = u.clientY - d.y0;
    if (!d.go) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { d = null; return; }
      if (Math.abs(dx) < 6) return;
      d.go = true;
      d.x0 = u.clientX;
      d.c0 = d.on.offsetLeft + d.on.offsetWidth / 2;
      d.t.getAnimations().forEach(a => a.cancel());
      d.p.classList.add('held');
    }
    e.preventDefault();
    put(d.c0 + u.clientX - d.x0);
  }, { passive: false });
  const end = e => {
    const D = d;
    d = null;
    if (!D?.go) return;
    if (e.cancelable) e.preventDefault(); // no es una pulsación en lo que haya debajo del dedo
    D.p.classList.remove('held');
    D.n?.b.classList.remove('near');
    PL[D.k] = { ...PL[D.k], x: D.x, w: D.w, id: '', held: 1 }; // sale desde donde se ha soltado
    if (e.type === 'touchend' && D.n && D.n.b !== D.on) D.n.b.click(); else phPill(D.k);
  };
  document.addEventListener('touchend', end, { passive: false });
  document.addEventListener('touchcancel', end);
}
function phChips() { document.querySelectorAll('.pcs:not(.pl),.vtabs:not(.pl)').forEach(p => { const on = p.querySelector('[aria-selected=true]'); if (on) p.scrollLeft = on.offsetLeft - (p.clientWidth - on.offsetWidth) / 2; }); }
// deslizar a un lado: la pestaña o el mes de al lado
function phSwipe(el, fn) {
  let x = 0, y = 0, on = false;
  el.addEventListener('touchstart', e => { const t = e.touches[0]; on = PH.on && e.touches.length === 1 && t.clientX > 24 && t.clientX < innerWidth - 24 && !e.target.closest('.pcs,.vtabs,.vi.vsw,input,textarea,.noswipe'); x = t.clientX; y = t.clientY; }, { passive: true });
  el.addEventListener('touchend', e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - x, dy = t.clientY - y; if (Math.abs(dx) > 64 && Math.abs(dx) > 2.2 * Math.abs(dy)) fn(dx < 0 ? 1 : -1); }, { passive: true });
}

/* ---------- deslizar una nota de la lista ----------
   A la derecha se fija, de una vez. A la izquierda se abren dos botones: archivar y papelera; nada se borra solo con el gesto.
   La línea va con el dedo y lo que hay debajo se ve mientras tanto. */
const SW = { el: null, w: 0 }; // la que está abierta
const swW = () => Math.round(80 + ((parseFloat(document.documentElement.style.getPropertyValue('--ts')) || 1) - 1) * 46);
/* D dice qué hay a cada lado: left(li) = [icono, nombre, si se va de la lista], btns(li) = [[clave, nombre, icono]] */
function swMake(li, D) {
  const [ic, l, out] = D.left(li), w = document.createElement('div');
  w.className = 'swp';
  w.style.setProperty('--sw', swW() + 'px');
  w.innerHTML = `<div class="swp-l${out ? ' ar' : ''}"><i>${sv(ic, 23)}<span>${l}</span></i></div><div class="swp-r">${D.btns(li).map(([k, t, i]) => `<button data-sw="${k}" tabindex="-1">${sv(i, 22)}<span>${t}</span></button>`).join('')}</div>`;
  li.replaceWith(w);
  w.append(li);
  return w;
}
const swRow = w => w.querySelector(':scope>.li,:scope>.vi,:scope>.cxl-r');
const swUndo = w => { const li = swRow(w); if (!w.isConnected || !li) return; li.style.cssText = ''; w.replaceWith(li); };
function swSet(w, x) {
  swRow(w).style.transform = `translateX(${x}px)`;
  w.style.setProperty('--dx', Math.abs(x) + 'px');
  w.classList.toggle('to-r', x > 0);
  w.classList.toggle('to-l', x < 0);
}
/* la suelta en un sitio; al acabar, fn */
function swTo(w, x, fn, ms = 240) {
  w.classList.add('rest');
  void w.offsetWidth;
  w.style.setProperty('--dx', Math.abs(x) + 'px');
  swRow(w).style.transform = x ? `translateX(${x}px)` : 'none';
  clearTimeout(w._t);
  w._t = setTimeout(() => { if (w.isConnected) fn?.(); }, RM() ? 0 : ms);
}
function swClose(now) {
  const w = SW.el;
  SW.el = null;
  if (w?.isConnected) now ? swUndo(w) : swTo(w, 0, () => swUndo(w));
  if (w) phSync();
}
/* lo elegido se va por la izquierda y las de abajo suben */
function swGo(w, k, D) {
  const li = swRow(w);
  SW.el = null;
  phSync();
  w.classList.add('gone');
  swTo(w, -w.offsetWidth, () => collapse(w, 200).then(() => D.pick(li, k)), 200);
}
function swList(lp, D) {
  let g = null, eat = 0; // el dedo que desliza, y si el toque siguiente no abre la nota
  lp.addEventListener('touchstart', e => {
    g = null;
    const t = e.touches[0], li = e.target.closest(D.sel), on = SW.el;
    if (on && !e.target.closest('.swp-r')) { if (on !== li?.parentNode) swClose(); eat = 1; } else eat = 0;
    if (!PH.on || SEL.on || !li || D.off?.(li) || e.touches.length > 1 || t.clientX < 24 || t.clientX > innerWidth - 24) return;
    g = { li, x: t.clientX, y: t.clientY, x0: on && on === li.parentNode ? -SW.w : 0, dx: 0, at: performance.now(), v: 0 };
  }, { passive: true });
  lp.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.w) {
      if (Math.abs(dy) > 9 && Math.abs(dy) >= Math.abs(dx)) { g = null; return; }
      if (Math.abs(dx) < 9 || !g.li.isConnected) return;
      g.w = g.li.parentNode.classList.contains('swp') ? g.li.parentNode : swMake(g.li, D);
      clearTimeout(g.w._t);
      g.w.classList.remove('rest');
      g.R = 2 * swW();
      g.x += Math.sign(dx) * 9; // que no dé un salto al empezar
      if (SW.el && SW.el !== g.w) swClose();
    }
    if (e.cancelable) e.preventDefault();
    const now = performance.now(), raw = g.x0 + t.clientX - g.x;
    g.v = .6 * g.v + .4 * (t.clientX - (g.px ?? t.clientX)) / Math.max(1, now - g.at);
    g.px = t.clientX;
    g.at = now;
    const ease = (v, m) => (v > m ? m + (v - m) * .28 : v);
    g.dx = raw > 0 ? (g.x0 ? 0 : ease(raw, 104)) : -ease(-raw, g.R);
    swSet(g.w, g.dx);
    const hit = g.dx >= 72;
    if (hit !== !!g.hit) { g.hit = hit; g.w.classList.toggle('hit', hit); if (hit) buzz('tick'); }
  }, { passive: false });
  const end = e => {
    const s = g;
    g = null;
    if (!s?.w) return;
    eat = 1;
    setTimeout(() => { eat = 0; }, 350);
    if (e.type === 'touchcancel') { SW.el = s.w; return swClose(); }
    if (s.dx >= 72) {
      if (SW.el === s.w) SW.el = null;
      if (D.left(s.li)[2]) return swTo(s.w, s.w.offsetWidth, () => collapse(s.w, 200).then(() => D.right(s.li)), 200);
      return swTo(s.w, 0, () => D.right(s.li));
    }
    if (s.dx < -s.R * .36 && s.v < .25 || (s.dx < -24 && s.v < -.35)) { SW.el = s.w; SW.w = s.R; swTo(s.w, -s.R); return phSync(); }
    SW.el = s.w;
    swClose();
  };
  lp.addEventListener('touchend', end);
  lp.addEventListener('touchcancel', end);
  lp.addEventListener('scroll', () => { if (SW.el && !g?.w) swClose(); }, { passive: true });
  lp.addEventListener('click', e => {
    const b = e.target.closest('[data-sw]');
    if (b) { e.stopImmediatePropagation(); return swGo(b.closest('.swp'), b.dataset.sw, D); }
    if (eat) { eat = 0; e.stopImmediatePropagation(); e.preventDefault(); if (SW.el) swClose(); }
  }, true);
}
const PINO = PI.pin + '<path d="M4 4l16 16"/>'; // desfijar
swList($('#lp'), {
  sel: '.li[data-id]',
  left: li => { const a = filt.kind === 'arch', p = S.notes[li.dataset.id].pinned; return a ? [ARCO, LX('Sacar', 'Take out'), 1] : p ? [PINO, LX('Desfijar', 'Unpin')] : [PI.pin, LX('Fijar', 'Pin')]; },
  btns: () => [filt.kind === 'arch' ? ['out', LX('Sacar', 'Take out'), ARCO] : ['arch', LX('Archivar', 'Archive'), ARCI], ['bin', LX('Papelera', 'Trash'), PI.bin]],
  right: li => { const n = S.notes[li.dataset.id]; if (filt.kind === 'arch') return archNote(n.id, false); flagNote(n, 'pinned', !n.pinned); save(); renderList(); renderSidebar(); toast(n.pinned ? 'Nota fijada' : 'Nota desfijada'); },
  pick: (li, k) => (k === 'bin' ? trashNote(li.dataset.id) : archNote(li.dataset.id, k === 'arch')),
});
phSwipe(vwEl, d => {
  if (VW.tab === 'cal') return vwEl.querySelectorAll('.chd2 .ib')[d > 0 ? 1 : 0]?.click();
  if (VW.f) return;
  const T = [...vwEl.querySelectorAll('.vtabs [data-vt]')].map(b => [b.dataset.vt]), x = T[T.findIndex(t => t[0] === VW.tab) + d];
  if (x) openView(x[0]);
});
// arrastrar hacia abajo cierra una hoja
{
  let el = null, y = 0, d = 0;
  addEventListener('touchstart', e => { el = null; if (!PH.on) return; const s = !PH.tab && e.target.closest?.('#pop,#chs,#mdl .mdl:not(.tgm)'); if (!s) return; const r = s.getBoundingClientRect(); y = e.touches[0].clientY; if (y - r.top > 34) return; el = s; d = 0; }, { passive: true });
  addEventListener('touchmove', e => { if (!el) return; d = Math.max(0, e.touches[0].clientY - y); el.style.transition = 'none'; el.style.translate = `0 ${d}px`; }, { passive: true });
  const end = () => { if (!el) return; const s = el; el = null; s.style.transition = ''; s.style.translate = ''; if (d > 70) s.id === 'pop' ? closePop(false) : s.id === 'chs' ? csClose() : closeModal(); };
  addEventListener('touchend', end, { passive: true });
  addEventListener('touchcancel', end, { passive: true });
}

/* ---------- entrar y salir del modo móvil ---------- */
/* En Android la letra del sistema puede ser más grande: crece el texto, pero no lo que mide el estilo. Aquí se mira cuánto,
   para que las casillas, los puntos y los iconos sigan a la altura de su línea. */
function phLetter() {
  const e = document.createElement('div');
  e.textContent = 'x';
  e.style.cssText = 'position:absolute;top:0;left:0;width:300px;visibility:hidden;font-size:100px;line-height:1;padding:0;border:0';
  document.body.append(e);
  const k = Math.max(.8, Math.min(2, Math.round(e.offsetHeight) / 100));
  e.remove();
  document.documentElement.style.setProperty('--ts', k);
}
function phCheck() {
  phLetter();
  const on = phIs(), tab = tabIs();
  if (tab !== !!PH.tab) {
    PH.tab = tab;
    document.body.classList.toggle('tab', tab);
    PH.stack = [];
    if (S && on && PH.on) { const w = document.body.dataset.ph; if (tab && PH.list) document.body.classList.add('lp-open'); else if (!tab && w === 'note') document.body.classList.remove('lp-open'); if (document.body.classList.contains('lp-open')) renderList(); refreshView(); }
  }
  if (on !== PH.on) {
    PH.on = on;
    document.body.classList.toggle('ph', on);
    if (on) document.body.classList.remove('sb-open');
    else { hideTb(); delete document.body.dataset.ph; document.body.classList.remove('kb'); }
    if (S) { if (document.body.classList.contains('lp-open')) { if (on) renderList(); else closeList(); } refreshView(); }
  }
  phVV();
  phSync();
  phBar();
}
addEventListener('resize', phCheck);
addEventListener('visibilitychange', () => { if (!document.hidden) phLetter(); });
phCheck();
for (const [s, o] of [['body', { attributes: true, attributeFilter: ['class'] }], ['#pal', { attributes: true, attributeFilter: ['hidden'] }], ['#pop', { attributes: true, attributeFilter: ['hidden'] }], ['#mdl', { attributes: true, attributeFilter: ['hidden'] }], ['#rv', { childList: true }], ['#vw', { childList: true }], ['#blocks', { childList: true }], ['#menu', { attributes: true, attributeFilter: ['hidden'] }]]) new MutationObserver(() => { if (PH.on) { phSync(); if (s === '#blocks' || s === '#menu') drawTb(); if (s === '#vw') phChips(); } }).observe(document.querySelector(s), o);
