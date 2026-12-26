/* ---------- el modo Simple ----------
   Dos sitios: la hoja en la que se escribe y la lista de tus notas. Kerno abre siempre en la hoja: la de antes si se vuelve
   pronto y, si no, una en blanco. Lo demás (tareas de hoy, tarjetas) solo asoma en la lista el día que hay algo. */
const simOn = () => modeOf() === 'simple';
const SIM_AGE = 2 * 36e5; // dos horas sin tocar una hoja: la siguiente es nueva
const simIco = '<path d="M5 7h14M5 12h14M5 17h9"/>';
function simOld() {
  const n = S.notes[S.settings.lastOpen];
  return !n || isEmpty(n) || lkShut(n) || Date.now() - Math.max(edOf(n), S.settings.simAt || 0) > SIM_AGE;
}
function simStart() {
  if (simOld()) openNote(mkNote(['']).id, { focus: true }); else openNote(S.settings.lastOpen);
  PH.root = 'sheet'; PH.stack = [];
  if (!onPhone() && S.settings.simL && innerWidth > 1000) toggleSidebar(true);
}
/* de la lista a la hoja que se estaba escribiendo */
function simSheet() {
  if (!S.notes[cur]) { mkNote(['']); cur = Object.keys(S.notes).at(-1); }
  PH.root = 'sheet'; PH.stack = [];
  document.body.classList.remove('lp-open');
  if (VW.open) closeView(true);
  if (mode !== 'write') setMode('write', true);
  if (!editing) renderNote();
  phSync();
}
document.addEventListener('visibilitychange', () => {
  if (!S || !simOn()) return;
  if (document.hidden) { S.settings.simAt = Date.now(); return; }
  if (Date.now() - (S.settings.simAt || 0) < SIM_AGE || ST || !$('#mdl').hidden || isEmpty(S.notes[cur] || { blocks: [] })) return;
  if (VW.open || document.body.classList.contains('lp-open') && onPhone() || mode !== 'write') return;
  newNoteOpen('');
  PH.root = 'sheet'; PH.stack = [];
  if (onPhone()) phSync();
});
/* lo que hay hoy, si hay algo: una sola línea */
function simDue() {
  const t0 = today0();
  return { k: uses('home') ? allItems().filter(x => !x.done && x.d && (x.k === 'task' ? x.d <= t0 : x.k === 'event' && x.d === t0)).length : 0, r: uses('rev') ? dueCards().length : 0 };
}
function simToday() {
  const { k, r } = simDue();
  return k || r ? `<button class="sm-r" data-sim="due"${k && r ? ' aria-haspopup="menu"' : ''}>${sv(PI.task, 20)}<b>${LX('Para hoy', 'For today')}</b><span>${[k && `${k} ${k === 1 ? LX('cosa', 'thing') : LX('cosas', 'things')}`, r && `${r} ${r === 1 ? LX('tarjeta', 'card') : LX('tarjetas', 'cards')}`].filter(Boolean).join(' · ')}</span></button>` : '';
}
/* la lista, agrupada por cuándo se tocó cada nota */
let SIMC = 90;
function simGroups(L) {
  if (/^(name|manual)$/.test(S.settings.sort)) return [['', L]];
  const by = S.settings.sort === 'created' ? n => n.created : edOf, t0 = today0(), G = new Map(), put = (k, n) => (G.has(k) ? G.get(k).push(n) : G.set(k, [n])), y = new Date().getFullYear();
  for (const n of L) {
    const d = startOf(by(n)), x = new Date(d), k = Math.round((t0 - d) / DAY);
    put(n.pinned && filt.kind !== 'pinned' ? tr('Fijadas') : k <= 0 ? tr('Hoy') : k === 1 ? tr('Ayer') : k < 8 ? LX('Últimos 7 días', 'Previous 7 days') : k < 31 ? LX('Últimos 30 días', 'Previous 30 days') : x.getFullYear() === y ? x.toLocaleDateString(LOC(), { month: 'long' }).replace(/^./, c => c.toUpperCase()) : String(x.getFullYear()), n);
  }
  const P = tr('Fijadas');
  return [...G].sort((a, b) => (b[0] === P) - (a[0] === P));
}
const simPic = n => {
  if (n.lk) return '';
  for (const b of n.blocks) if (/^!\[/.test(b.text) && b.text.includes('(img:')) { const a = S.assets[imParse(b.text)[0]?.id]; if (a?.d) return `<span class="sm-p"><img src="${a.d}" alt="" loading="lazy"></span>`; }
  return '';
};
function simRow(n) {
  const t = S.settings.sort === 'created' ? n.created : edOf(n), d = Math.round((today0() - startOf(t)) / DAY), when = d <= 0 ? new Date(t).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' }) : d === 1 ? tr('Ayer') : d < 7 ? new Date(t).toLocaleDateString(LOC(), { weekday: 'long' }).replace(/^./, c => c.toUpperCase()) : new Date(t).toLocaleDateString(LOC(), { day: 'numeric', month: 'numeric', year: '2-digit' });
  return `<button class="li sm-li${n.id === cur && !onPhone() ? ' on' : ''}" data-id="${n.id}"><i class="lic no">${selBox(n.id)}</i><span class="lit"><b translate="no">${esc(titleOf(n))}</b><span><time>${esc(when)}</time><u translate="no">${lkTag(n, 14)}${esc(sumUp(n) || tr('Sin contenido'))}</u></span>${n.folder && filt.kind !== 'folder' ? `<small translate="no">${sv(BKI, 13)}${esc(folderName(n.folder))}</small>` : ''}</span>${simPic(n)}</button>`;
}
const simList = L => simGroups(L.slice(0, SIMC)).map(([t, N]) => `<section class="sm-g">${t ? `<h3>${esc(t)}</h3>` : ''}<div class="sm-l">${N.map(simRow).join('')}</div></section>`).join('');
/* al llegar abajo, más */
function simMoreList() { const l = $('#lp .lpl'); if (!l || LR.length <= SIMC) return; const sc = l.scrollHeight > l.clientHeight + 4 && !onPhone() ? l : $('#lp'); if (sc.scrollTop + sc.clientHeight < sc.scrollHeight - 900) return; SIMC += 150; l.innerHTML = simList(LR); selPaint(); }
const simCount = () => `${LR.length} ${LR.length === 1 ? LX('nota', 'note') : LX('notas', 'notes')}`;
/* abajo, en el móvil: hablar, cuántas hay y escribir */
const SMIC = '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>';
const simBar = () => `<div class="sm-bar">${EXT.dictate ? `<button data-sim="say" aria-label="${LX('Dictar una nota', 'Dictate a note')}">${sv(SMIC, 24)}</button>` : '<i></i>'}<span>${simCount()}</span><button data-sim="new" aria-label="${tr('Nueva nota')}">${sv(PI.pen, 24)}</button></div>`;
const simNone = () => `<div class="ph-none">${sv(PI.notes, 34)}<b>${filt.kind === 'all' ? LX('Aquí estarán tus notas', 'Your notes will be here') : LX('No hay notas aquí', 'No notes here')}</b></div>`;
function simPhone(r) {
  const head = SEL.on ? `<div class="ph-h ph-sel"><h1 id="selT"></h1><button class="ph-more tx" id="selA"></button><button class="ph-more" id="selX" aria-label="${LX('Dejar de seleccionar', 'Stop selecting')}">${sv(PI.x, 24)}</button></div>` : `<div class="ph-h"><h1><button class="sm-n" data-sim="folder" aria-haspopup="menu"><span translate="no">${esc(simFolder())}</span>${sv('<path d="M7 10l5 5 5-5"/>', 20)}</button></h1>${phMore()}</div>${simFind()}${simToday()}`;
  return `${head}<div class="lpl">${r.length ? simList(r) : simNone()}</div>${SEL.on ? '' : simBar()}`;
}
const simFind = () => `<button class="sm-f" data-sim="find">${sv(PI.search, 19)}<span>${tr('Buscar')}</span>${onPhone() ? '' : `<kbd>${MOD}K</kbd>`}</button>`;
const simBack = () => (simOn() && onPhone() ? `<button class="ph-more sm-bk" data-sim="back" aria-label="${LX('Volver', 'Back')}">${sv(PI.back, 24)}</button>` : '');
/* en el ordenador, la lista es la única columna: arriba buscar y lo de hoy, abajo lo poco que hace falta */
const simFolder = () => (filt.kind === 'folder' ? folderName(filt.val) : filt.kind === 'pinned' ? tr('Fijadas') : filt.kind === 'arch' ? tr('Archivadas') : tr('Notas'));
function simHead() {
  return `<div class="lph sm-h"><button class="sm-n" data-sim="folder" aria-haspopup="menu"><span translate="no">${esc(simFolder())}</span>${sv('<path d="M7 10l5 5 5-5"/>', 16)}</button><span class="sp"></span>${EXT.dictate ? `<button class="ib" data-sim="say" aria-label="${LX('Dictar una nota', 'Dictate a note')}" title="${LX('Dictar una nota', 'Dictate a note')}">${sv(SMIC, 19)}</button>` : ''}<button class="ib" data-sim="new" aria-label="${tr('Nueva nota')}" title="${tr('Nueva nota')} (${ALT}N)">${sv(PI.pen, 19)}</button></div>${simFind()}${simToday()}`;
}
const simFoot = () => `<div class="sbf sm-b"><button class="ib" data-sim="set" aria-label="${tr('Ajustes')}" title="${tr('Ajustes')}">${IC.gear}</button><span class="sm-c">${simCount()}</span><button class="ib" data-sim="theme" aria-label="${tr('Cambiar tema')}" title="${tr('Cambiar tema')}">${effDark() ? IC.sun : IC.moon}</button><button class="ib" data-sim="more" aria-haspopup="menu" aria-label="${LX('Más', 'More')}" title="${LX('Más', 'More')}">${IC.dots}</button></div>`;
const simMore = () => [
  ...(uses('home') ? [{ label: LX('Tareas y calendario', 'Tasks and calendar'), ic: PI.cal, fn: () => openView('today') }] : []),
  ...(uses('rev') ? [{ label: tr('Repaso'), ic: PI.review, fn: () => { document.body.classList.remove('lp-open'); if (!onPhone()) toggleSidebar(true); setMode('review'); } }] : [])];
/* cambiar de modo sin pasar por Ajustes */
const modeItem = () => ({ label: `${LX('Modo', 'Mode')}: ${LX(...MODES[modeOf()])}`, ic: SET_ICON.modo, fn: () => popMenu(onPhone() ? phAt() : document.querySelector('[data-sim=more]') || $('#setB') || $('#sbBtn'), Object.entries(MODES).map(([k, m]) => ({ label: LX(m[0], m[1]), ck: modeOf() === k, fn: () => modeGo(k) }))) });
function modeGo(k) {
  if (k === modeOf()) return;
  modeSet(k);
  modeHome();
  toast(`${LX('Modo', 'Mode')}: ${LX(...MODES[k])}`);
}
/* al cambiar, se ve el principio del modo nuevo */
function modeHome() {
  if (simOn()) { if (!onPhone()) { if (VW.open) closeView(true); setMode('write', true); toggleSidebar(true); } else simSheet(); return; }
  if (PH.root === 'sheet') PH.root = 'home';
  if (!onPhone()) { document.body.classList.remove('lp-open'); toggleSidebar(true); }
  openView();
}
/* una nota dictada se queda con su primera frase de título */
function simSaid(id) {
  let seen = 0;
  const iv = setInterval(() => {
    const on = !!$('#dic:not([hidden])'), n = S?.notes[id];
    if (on) { seen = 1; return; }
    if (n && !seen && Date.now() - n.created < 8000) return; // aún no ha empezado
    clearInterval(iv);
    const b = n?.blocks[1], t = b?.text.trim();
    if (!t || n.blocks[0].text.trim() || /^(?:[-*#>|!]|\d+\.)/.test(t)) return;
    if (editing) commitEdit();
    const m = t.match(/^(.{4,60}?)[.!?](?:\s+|$)/s), cut = m ? m[1] : t.length <= 60 ? t : t.slice(0, 48).replace(/\s+\S*$/, '') + '…';
    n.blocks[0].text = cut;
    if (m || t.length <= 60) { b.text = m ? t.slice(m[0].length).trim() : ''; if (!b.text && n.blocks.length > 2) n.blocks.splice(1, 1); }
    stamp(n); save();
    if (cur === id) renderNote();
    renderSidebar();
  }, 300);
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-sim]'), k = b?.dataset.sim;
  if (!k || !S) return;
  if (k === 'find') openPalette();
  else if (k === 'back') { phBack(); if (onPhone()) phSync(); }
  else if (k === 'today') openView('today');
  else if (k === 'due') { const { k: a, r } = simDue(), rv = () => { document.body.classList.remove('lp-open'); startReview('queue'); if (!onPhone()) toggleSidebar(true); }; if (a && r) popMenu(b, [{ label: LX('Tareas y citas', 'Tasks and events'), ic: PI.task, n: a, fn: () => openView('today') }, { label: tr('Repasar'), ic: PI.review, n: r, fn: rv }]); else a ? openView('today') : rv(); }
  else if (k === 'say') { newNoteOpen(filt.kind === 'folder' ? filt.val : ''); setTimeout(() => { EXT.dictate?.(); simSaid(cur); }, onPhone() ? 420 : 120); }
  else if (k === 'review') { document.body.classList.remove('lp-open'); startReview('queue'); if (!onPhone()) toggleSidebar(true); }
  else if (k === 'new') newNoteOpen(filt.kind === 'folder' ? filt.val : '');
  else if (k === 'set') settingsDialog();
  else if (k === 'trash') showList({ kind: 'trash' });
  else if (k === 'theme') { toggleTheme(b); setTimeout(renderList, 60); }
  else if (k === 'more') popMenu(b, [...simMore(), { label: tr('Papelera'), ic: PI.bin, fn: () => showList({ kind: 'trash' }) }, ...(uses('tpl') ? [{ label: tr('Plantillas'), ic: PI.tpl, fn: () => templateDialog() }] : []), { label: tr('Ayuda y atajos'), ic: PI.help, fn: () => helpDialog() }, { ...modeItem(), sep: 1 }]);
  else if (k === 'folder') popMenu(b, [{ label: tr('Todas las notas'), ck: filt.kind === 'all', fn: () => showList({ kind: 'all' }) }, ...(notesList().some(n => n.pinned) ? [{ label: tr('Fijadas'), ck: filt.kind === 'pinned', fn: () => showList({ kind: 'pinned' }) }] : []), ...S.folders.slice().sort((a, b2) => a.localeCompare(b2)).map(f => ({ label: f.replace('/', ' › '), raw: 1, ck: filt.kind === 'folder' && filt.val === f, fn: () => showList({ kind: 'folder', val: f }) })), ...(allNotes().some(n => n.arch) ? [{ label: tr('Archivadas'), ck: filt.kind === 'arch', fn: () => showList({ kind: 'arch' }) }] : []), { label: LX('Nueva carpeta', 'New folder'), ic: PI.plus, sep: 1, fn: () => folderDialog('', v => showList({ kind: 'folder', val: v })) }]);
});
CMDS.push(...Object.entries(MODES).map(([k, m]) => ({ id: 'mode-' + k, g: 'Vista', note: 1, label: `Modo ${m[0]}`, d: m[2], kw: 'modo mode ' + m[1] + ' simple completo full', gl: '◫', run: () => setTimeout(() => modeGo(k), 30) })));
