/* ---------- la barra de arriba ----------
   En la app es también la barra de la ventana: se arrastra por cualquier hueco y lleva a la derecha los botones de Windows.
   En la web es la misma, sin ellos. En el móvil no existe. */
const TB = { L: [], i: -1, t: 0, lang: '' };

/* ---------- atrás y adelante ----------
   Se apunta cada sitio en el que se está (una nota, una pestaña de Inicio, el repaso o el chat), no cada clic. */
const tbHere = () => $('#cx') ? 'chat' : VW.open ? `view|${VW.tab}|${VW.f || ''}` : mode === 'review' ? 'review' : S.notes[cur] ? `note|${cur}` : '';
const tbCan = k => (k.startsWith('note|') ? !!S.notes[k.slice(5)] && !S.notes[k.slice(5)].trash : k === 'chat' ? !!EXT.chat : k === 'review' ? uses('rev') : k.startsWith('view|books') || hasHome());
function tbStep(d) {
  for (let j = TB.i + d; j >= 0 && j < TB.L.length; j += d) if (TB.L[j] !== TB.L[TB.i] && tbCan(TB.L[j])) return j;
  return -1;
}
function tbMark() {
  TB.t = 0;
  if (!S || onPhone()) return;
  const k = tbHere();
  if (k && k !== TB.L[TB.i]) {
    TB.L = TB.L.slice(0, TB.i + 1).concat(k).slice(-80);
    TB.i = TB.L.length - 1;
  }
  $('#tbBack').disabled = tbStep(-1) < 0;
  $('#tbFwd').disabled = tbStep(1) < 0;
}
function tbGo(d) {
  if (!S || onPhone() || !$('#lock').hidden || !$('#onb').hidden || !$('#mdl').hidden) return;
  if (TB.t) { clearTimeout(TB.t); tbMark(); }
  const j = tbStep(d);
  if (j < 0) return;
  TB.i = j;
  const [k, a, f] = TB.L[j].split('|');
  if (k === 'note') openNote(a);
  else if (k === 'view') openView(a, { f });
  else if (k === 'chat') EXT.chat();
  else { if ($('#cx')) EXT.chatClose(); setMode('review'); }
  tbMark();
}

/* ---------- el menú ---------- */
const tbNote = () => !$('#cx') && !VW.open && mode === 'write' && S.notes[cur];
const tbSub = (t, L) => setTimeout(() => { $('#tbMenu').setAttribute('aria-expanded', true); popMenu($('#tbMenu'), [{ head: t }, ...L]); }, 0);
/* la nota tal como se ve, siempre en claro; el resto de la app no sale en el papel */
function tbPrint() {
  if (editing) commitEdit();
  if (!tbNote()) return toast(LX('Abre la nota que quieres imprimir', 'Open the note you want to print'));
  if (isEmpty(S.notes[cur])) return toast(tr('La nota está vacía'));
  const t = document.title;
  document.title = safeName(titleOf(S.notes[cur])); // el nombre con el que se guarda si se elige PDF
  addEventListener('afterprint', () => { document.title = t; }, { once: true });
  setTimeout(() => window.print(), 60);
}
function tbMenu() {
  $('#tbMenu').setAttribute('aria-expanded', true);
  const n = tbNote(), full = !simOn();
  popMenu($('#tbMenu'), [
    ...(EXT.upOne?.() || []),
    { label: tr('Nueva nota'), k: MOD + 'N', fn: () => newNoteOpen() },
    { sep: 1, label: LX('Importar…', 'Import…'), fn: () => tbSub(LX('Importar', 'Import'), [
      { label: LX('Notas de otra app…', 'Notes from another app…'), fn: () => bringDialog() },
      { label: LX('Una nota compartida', 'A shared note'), fn: () => impIn.click() },
      { sep: 1, label: LX('Una copia de seguridad', 'A backup'), fn: () => settingsDialog('copias') }]) },
    { label: LX('Exportar…', 'Export…'), fn: () => tbSub(LX('Exportar', 'Export'), [
      ...(n ? [{ label: LX('Esta nota en PDF', 'This note as PDF'), k: MOD + 'P', fn: () => exportPdf() }, { label: LX('Esta nota en Markdown', 'This note as Markdown'), fn: () => exportMd() }] : []),
      { sep: 1, label: LX('Todas las notas', 'All your notes'), fn: () => exportZip() },
      { label: LX('Copia de seguridad cifrada', 'Encrypted backup'), fn: () => backupDialog() }]) },
    { label: LX('Imprimir…', 'Print…'), fn: tbPrint },
    { sep: 1, label: LX('Copias de seguridad', 'Backups'), fn: () => settingsDialog('copias') },
    { label: tr('Ajustes'), k: MOD + ',', fn: () => settingsDialog() },
    { label: tr('Ayuda y atajos'), k: 'F1', fn: () => helpDialog() },
    ...($('#themeB').offsetWidth ? [] : [{ label: effDark() ? LX('Modo claro', 'Light mode') : LX('Modo oscuro', 'Dark mode'), fn: () => toggleTheme($('#tbMenu')) }]),
  ]);
}

/* ---------- los botones ---------- */
const tbName = (id, l, k) => { const b = $(id); b.setAttribute('aria-label', l); b.title = k ? `${l} (${k})` : l; };
EXT.bar = () => {
  if (onPhone()) return;
  const sb = document.body.classList.contains('sb-open'), cx = $('#cx'), li = !!cx && (cx.classList.contains('col') || cx.classList.contains('lst')), dk = effDark(), at = readHere(), key = [LANG, sb, !!cx, li, dk, at, simOn()].join();
  if (!TB.t) TB.t = setTimeout(tbMark, 0);
  if (TB.lang === key) return;
  TB.lang = key;
  if (READ.on && simOn()) readSet(false, true); else readCap();
  tbName('#tbMenu', LX('Menú', 'Menu'));
  tbName('#sbBtn', sb ? LX('Cerrar la barra lateral', 'Close the sidebar') : LX('Abrir la barra lateral', 'Open the sidebar'), MOD + '.');
  $('#sbBtn').setAttribute('aria-expanded', sb);
  tbName('#tbBack', LX('Atrás', 'Back'), isMac ? '⌘[' : 'Alt+←');
  tbName('#tbFwd', LX('Adelante', 'Forward'), isMac ? '⌘]' : 'Alt+→');
  tbName('#mW', LX('Modo escritura', 'Writing mode'), ALT + 'L');
  tbName('#mR', LX('Modo lectura', 'Reading mode'), ALT + 'L');
  tbName('#srchBtn', tr('Buscar'), MOD + 'K');
  tbName('#helpB', LX('Atajos del teclado', 'Keyboard shortcuts'), 'F1');
  tbName('#themeB', dk ? LX('Pasar a modo claro', 'Switch to light mode') : LX('Pasar a modo oscuro', 'Switch to dark mode'));
  $('#themeB').innerHTML = dk ? IC.sun : IC.moon;
  $('#tbChats').hidden = !cx;
  tbName('#tbChats', li ? LX('Cerrar los chats', 'Close the chats') : LX('Abrir los chats', 'Open the chats'));
  $('#tbChats').setAttribute('aria-expanded', li);
  winNames();
  EXT.upd?.();
};
$('#helpB').innerHTML = IC.keys;
$('#tbMenu').addEventListener('click', tbMenu);
$('#tbBack').addEventListener('click', () => tbGo(-1));
$('#tbFwd').addEventListener('click', () => tbGo(1));
$('#helpB').addEventListener('click', () => helpDialog());
$('#themeB').addEventListener('click', () => toggleTheme($('#themeB')));
$('#tbChats').addEventListener('click', () => EXT.chats());
new MutationObserver(() => { if ($('#pop').hidden) $('#tbMenu').setAttribute('aria-expanded', false); EXT.bar(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('keydown', e => {
  const d = isMac ? e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey && ({ '[': -1, ']': 1 })[e.key] : e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && ({ ArrowLeft: -1, ArrowRight: 1 })[e.key];
  if (!d || e.defaultPrevented) return;
  e.preventDefault();
  if (!e.repeat) tbGo(d);
});
/* los botones de los lados del ratón */
if (DESK) addEventListener('mouseup', e => { const d = { 3: -1, 4: 1 }[e.button]; if (d) { e.preventDefault(); tbGo(d); } });

/* ---------- la ventana ---------- */
const WIN = { w: null, max: false };
const WI = { min: '<path d="M0 5.500h10"/>', max: '<rect x=".5" y=".5" width="9" height="9" rx="1"/>', rest: '<rect x=".5" y="2.500" width="7" height="7" rx="1"/><path d="M2.500 2.500v-1a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1"/>', close: '<path d="M.5.5l9 9M9.500.5l-9 9"/>' };
function winNames() {
  const el = $('#wc');
  if (!el) return;
  const set = (k, ic, l) => { const b = el.querySelector(`[data-w=${k}]`); b.innerHTML = `<svg viewBox="0 0 10 10" aria-hidden="true">${WI[ic]}</svg>`; b.title = l; b.setAttribute('aria-label', l); };
  set('min', 'min', LX('Minimizar', 'Minimize'));
  set('max', WIN.max ? 'rest' : 'max', WIN.max ? LX('Restaurar', 'Restore') : LX('Maximizar', 'Maximize'));
  set('close', 'close', tr('Cerrar'));
}
if (DESK && !DROID) (() => {
  const W = WIN.w = window.__TAURI__?.window?.getCurrentWindow?.();
  if (!W?.minimize) return;
  if (LNX) document.documentElement.classList.add('lnx'); // ahí el sistema no le pone sombra ni borde a una ventana sin barra
  const el = document.createElement('div'), run = f => Promise.resolve().then(f).catch(() => {});
  el.id = 'wc';
  el.innerHTML = '<button data-w="min" tabindex="-1"></button><button data-w="max" tabindex="-1"></button><button data-w="close" tabindex="-1"></button>';
  $('#tbar').after(el);
  document.documentElement.style.setProperty('--wcw', '138px');
  const full = () => document.documentElement.classList.contains('dk-fs');
  const size = () => run(async () => { const m = full() || await W.isMaximized(); if (m !== WIN.max) { WIN.max = m; document.documentElement.classList.toggle('w-max', m); winNames(); } });
  const maxi = () => run(async () => { if (full()) await EXT.full(); else await W.toggleMaximize(); size(); });
  el.addEventListener('mousedown', e => e.preventDefault()); // no quita el cursor de la nota
  el.addEventListener('click', e => { const k = e.target.closest('[data-w]')?.dataset.w; if (k === 'min') run(() => W.minimize()); else if (k === 'max') maxi(); else if (k === 'close') run(() => W.close()); });
  addEventListener('resize', size);
  addEventListener('blur', () => document.documentElement.classList.add('w-off'));
  addEventListener('focus', () => document.documentElement.classList.remove('w-off'));
  /* se mueve cogiéndola por un hueco; con doble clic se agranda. También cuando algo la tapa: la bienvenida, el candado o una ventana */
  document.addEventListener('mousedown', e => {
    const t = e.target;
    if (e.button || onPhone() || full() || e.clientY >= 44 || !(t.closest('#tbar') || t.matches('.ov,#onb,#lock,#splash,.iv-h,.ic-h,.iv-s,.iv-i')) || t.closest('button,input,a,[role=button]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (!$('#pop').hidden) closePop(false);
    e.detail === 2 ? maxi() : run(() => W.startDragging());
  }, true);
  /* sin ratón, Kerno se ve como en un teléfono: ahí la barra la pone Windows */
  const mq = matchMedia('(pointer:coarse)'), deco = () => run(() => W.setDecorations(mq.matches));
  mq.addEventListener?.('change', deco);
  deco();
  winNames();
  run(async () => { if (await W.isFullscreen()) document.documentElement.classList.add('dk-fs'); size(); }); // si se cerró a pantalla completa, vuelve así
})();
