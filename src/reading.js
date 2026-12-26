/* ---------- modo lectura ----------
   La nota, sin nada que la cambie sin querer: se selecciona y se copia como en una página, se siguen los enlaces, se pliegan
   las secciones, se destapan los datos, se amplían las fotos y se marcan las tareas. Todo lo demás espera al modo escritura.
   Es del ordenador: en el móvil una nota ya se lee sin editarla hasta que se toca. */
const readHere = () => mode === 'write' && !VW.open && !$('#cx');
/* los dos botones: en Inicio, en Repaso o en el chat no hay ninguno puesto */
function readCap() {
  const at = readHere();
  $('.cap').classList.toggle('off', !at);
  $('#mW').setAttribute('aria-pressed', at && !READ.on);
  $('#mR').setAttribute('aria-pressed', at && READ.on);
  moveInd();
}
function readSet(on, quiet) {
  on = !!on && !onPhone() && !simOn();
  if (on === READ.on) return readCap();
  if (on) {
    if (editing) commitEdit();
    clearBsel(); clearTS(); selEnd(true); closeMenu();
    if (CHA) chClose();
    closePop(false);
    $('#selbar').hidden = true;
    if ($('#chs') && !$('#chs').hidden) csClose();
  }
  READ.on = on;
  document.body.classList.toggle('reading', on);
  getSelection()?.removeAllRanges();
  readCap();
  updateHint();
  if (!quiet) document.activeElement?.closest?.('#blocks') && document.activeElement.blur();
}
/* desde donde se esté, a la nota */
function readGo(on) {
  if ($('#cx')) EXT.chatClose();
  if (VW.open) closeView();
  if (mode !== 'write') setMode('write');
  if (on && isEmpty(S.notes[cur])) { readSet(false); return toast(LX('Esta nota está vacía: aún no hay nada que leer', 'This note is empty: there is nothing to read yet')); }
  readSet(on);
}
const readKey = () => { if (!onPhone() && !simOn() && $('#mdl').hidden && $('#pal').hidden) readGo(!(READ.on && readHere())); };
$('#mW').addEventListener('click', () => readGo(false));
$('#mR').addEventListener('click', () => readGo(true));

/* lo que sí funciona al leer */
const READOK = 'a.url,.wl,.tag,.cpy,.apl,.awv,[data-fo],.cz,.tg,.cb,.tck,.ch-tk,.prop,.prop-all,.ain,.bli';
const readIn = e => READ.on && readHere() && !document.body.classList.contains('lkd') && e.target.closest?.('#main');
for (const ev of ['pointerdown', 'mousedown', 'click', 'dblclick', 'contextmenu', 'dragstart', 'dragover', 'drop', 'beforeinput', 'cut']) addEventListener(ev, e => {
  const m = readIn(e);
  if (!m) return;
  if (/^(dragstart|dragover|drop|beforeinput)$/.test(ev)) { if (e.target.closest('.prop,.prop-all,.ain')) return; e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (e.target.closest(READOK)) return;
  e.stopImmediatePropagation();
  if (ev === 'mousedown') { closePop(false); if (e.target.closest('button,.img .im')) e.preventDefault(); else if (!e.button && !e.shiftKey && e.detail < 2) getSelection()?.removeAllRanges(); /* si no, arrastrar sobre lo ya elegido no elige */ return; }
  if (ev !== 'click') return;
  const im = e.target.closest('.img .im');
  if (im) imView(im.closest('.blk').dataset.id, +im.dataset.k);
}, true);
/* el teclado mueve la página */
addEventListener('keydown', e => {
  if (!READ.on || !readHere() || e.ctrlKey || e.metaKey || e.altKey || !$('#mdl').hidden || !$('#pal').hidden || !$('#pop').hidden || !$('#onb').hidden || !$('#lock').hidden || document.body.classList.contains('lkd') || ($('#setp') && !$('#setp').hidden)) return;
  const t = e.target;
  if (t !== document.body && !t.closest?.('#main') || t.matches?.('input,textarea,select') || (/^( |Enter)$/.test(e.key) && t.closest?.('button,a,[role=button]'))) return;
  const m = $('#main'), H = m.clientHeight, y = { ArrowDown: 60, ArrowUp: -60, PageDown: H * .9, PageUp: -H * .9, ' ': H * .9 * (e.shiftKey ? -1 : 1), Home: -1e7, End: 1e7 }[e.key];
  if (!y || (e.shiftKey && e.key !== ' ')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  m.scrollBy({ top: y, behavior: RM() || Math.abs(y) < 100 || e.repeat ? 'auto' : 'smooth' });
}, true);
/* Ctrl+A: solo la nota */
addEventListener('keydown', e => {
  if (!READ.on || !readHere() || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'a' || e.target.matches?.('input,textarea') || !$('#mdl').hidden || !$('#pal').hidden) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  getSelection().selectAllChildren($('#blocks'));
}, true);
CMDS.push({ id: 'read', g: 'Vista', note: 1, label: () => (READ.on ? tr('Modo escritura') : tr('Modo lectura')), d: 'Leer sin cambiar nada sin querer', kw: 'lectura leer reading read escritura writing editar edit bloquear', gl: '▤', hint: ALT + 'L', run: () => readGo(!READ.on) });
Object.assign(I18N, { 'Lectura': 'Reading', 'Modo lectura': 'Reading mode', 'Modo escritura': 'Writing mode', 'Leer sin cambiar nada sin querer': 'Read without changing anything by accident' });
