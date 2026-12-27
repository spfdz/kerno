/* ---------- la ventana para traer notas ----------
   Se suelta el archivo, se ve lo que hay y se decide. Hasta que se pulsa «Traer» no se crea nada, y después se puede deshacer. */
const BRA_HOW = [
  ['Notion', () => LX(['En Notion, abre **Ajustes** y entra en **General**.', 'Pulsa **Exportar todo el contenido** y elige **Markdown y CSV**, con las subpáginas.', 'Trae aquí el .zip que te llega, sin abrirlo.'], ['In Notion, open **Settings** and go to **General**.', 'Press **Export all workspace content** and choose **Markdown & CSV**, with subpages.', 'Bring the .zip you get here, without opening it.'])],
  ['Google Keep', () => LX(['Entra en **takeout.google.com** y deja marcado solo **Keep**.', 'Crea la exportación. Google te avisa por correo cuando está.', 'Trae aquí el .zip, sin abrirlo.'], ['Go to **takeout.google.com** and leave only **Keep** ticked.', 'Create the export. Google emails you when it is ready.', 'Bring the .zip here, without opening it.'])],
  ['Evernote', () => LX(['En Evernote para ordenador, haz clic derecho en un cuaderno y elige **Exportar**.', 'Deja el formato **ENEX**.', 'Trae aquí los .enex. Cada cuaderno será una carpeta.'], ['In Evernote for desktop, right-click a notebook and choose **Export**.', 'Keep the **ENEX** format.', 'Bring the .enex files here. Each notebook becomes a folder.'])],
  ['Obsidian', () => LX(['Pulsa **Elegir carpeta** y busca la de tu bóveda.', 'Vienen las notas, sus subcarpetas, las imágenes y los enlaces entre ellas.'], ['Press **Choose folder** and find the one of your vault.', 'Your notes come with their subfolders, images and the links between them.'])],
  ['Joplin', () => LX(['En Joplin, abre **Archivo › Exportar todo**.', 'Elige **JEX** y trae aquí el archivo.'], ['In Joplin, open **File › Export all**.', 'Choose **JEX** and bring the file here.'])],
  ['Word', () => LX(['Elige uno o varios documentos **.docx**.', 'Los de Google Docs también sirven: **Archivo › Descargar › Microsoft Word**.'], ['Choose one or more **.docx** documents.', 'Google Docs works too: **File › Download › Microsoft Word**.'])],
  [() => LX('Otra', 'Other'), () => LX(['Valen los archivos de texto, Markdown, HTML y CSV, y los .zip que los llevan dentro.', 'Si tu app exporta en alguno de esos formatos, tráelo aquí.'], ['Text, Markdown, HTML and CSV files work, and .zip files with them inside.', 'If your app exports in any of those formats, bring it here.'])],
];
const BRF = { on: 0 }, BR_OK = /\.(zip|enex|jex|md|markdown|txt|html?|docx|csv|json)$/i;
const brNum = (n, a, b) => `${n.toLocaleString(LOC())} ${n === 1 ? a : b}`;
const brIn = (dir, fn) => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; if (dir) i.webkitdirectory = true; else i.accept = '.zip,.enex,.jex,.md,.markdown,.txt,.html,.htm,.docx,.csv,.json'; i.onchange = () => { if (i.files.length) fn([...i.files]); }; i.click(); };
/* lo que se suelta puede ser una carpeta */
async function brDrop(dt) {
  const E = [...(dt.items || [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean), out = [];
  if (!E.length) return [...dt.files];
  const go = async (e, p) => {
    if (e.isFile) { const f = await new Promise((r, x) => e.file(r, x)).catch(() => null); if (f) { f.relPath = p + e.name; out.push(f); } return; }
    const R = e.createReader();
    for (let L; (L = await new Promise(r => R.readEntries(r, () => r([])))).length;) for (const x of L) await go(x, `${p}${e.name}/`);
  };
  for (const e of E) await go(e, '');
  return out;
}
function bringDialog(files) {
  let k = 0;
  const d = modal(`<div class="br"><h2>${LX('Traer notas de otra app', 'Bring notes from another app')}</h2><div id="brB"></div></div>`), box = d.querySelector('#brB'), here = () => d.isConnected && !!box.isConnected;
  d.classList.add('brm');
  const first = err => {
    BRF.on = 0;
    box.innerHTML = `<div class="br-d" id="brD">${sv('<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 19.500h14"/>', 26)}<b>${onPhone() ? LX('Elige el archivo', 'Choose the file') : LX('Suelta aquí el archivo o la carpeta', 'Drop the file or folder here')}</b><span class="act"><button class="btn pri" id="brF">${LX('Elegir archivos…', 'Choose files…')}</button>${onPhone() ? '' : `<button class="btn" id="brC">${LX('Elegir carpeta…', 'Choose folder…')}</button>`}</span></div>
      ${err ? `<p class="br-e" role="alert">${err}</p>` : ''}
      <h3>${LX('¿Dónde las tienes ahora?', 'Where are they now?')}</h3><div class="chips" role="tablist">${BRA_HOW.map(([n], i) => `<button class="chip${i === k ? ' on' : ''}" role="tab" aria-selected="${i === k}" data-how="${i}">${typeof n === 'string' ? n : n()}</button>`).join('')}</div><ol class="br-h">${how()}</ol>
      <p class="small">${LX('Se leen en tu dispositivo: nada se envía a ningún sitio. Antes de crear las notas ves lo que hay.', 'They are read on your device: nothing is sent anywhere. You see what there is before any note is created.')}</p>`;
    box.querySelector('#brF').onclick = () => brIn(0, read);
    if (box.querySelector('#brC')) box.querySelector('#brC').onclick = () => brIn(1, read);
    const z = box.querySelector('#brD');
    z.ondragover = e => { e.preventDefault(); z.classList.add('in'); };
    z.ondragleave = e => { if (!z.contains(e.relatedTarget)) z.classList.remove('in'); };
    z.ondrop = async e => { e.preventDefault(); e.stopPropagation(); z.classList.remove('in'); const L = await brDrop(e.dataTransfer); if (L.length) read(L); };
  };
  const how = () => BRA_HOW[k][1]().map(x => `<li>${inline(x)}</li>`).join('');
  box.addEventListener('click', e => { const b = e.target.closest('[data-how]'); if (!b) return; k = +b.dataset.how; box.querySelectorAll('[data-how]').forEach((x, i) => { x.classList.toggle('on', i === k); x.setAttribute('aria-selected', i === k); }); box.querySelector('.br-h').innerHTML = how(); });
  const bar = (t, pc) => { let w = box.querySelector('.up-b'); if (!w) { box.innerHTML = '<div class="br-w"><div class="up-b" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="small" aria-live="polite"></p><div class="act"><button class="btn" data-close></button></div></div>'; box.querySelector('[data-close]').textContent = tr('Cancelar'); w = box.querySelector('.up-b'); } w.classList.toggle('go', pc == null); if (pc != null) { w.setAttribute('aria-valuenow', Math.round(pc)); w.firstChild.style.width = pc + '%'; } box.querySelector('p').textContent = t; };
  const read = async L => {
    BRF.on = 1;
    bar(LX('Leyendo…', 'Reading…'));
    let R;
    try { R = await brRead(L, (n, all) => here() && bar(all ? LX(`Leyendo ${n} de ${all}…`, `Reading ${n} of ${all}…`) : LX(`Leyendo… ${brNum(n, 'nota', 'notas')}`, `Reading… ${brNum(n, 'note', 'notes')}`), all ? n / all * 100 : null)); } catch (e) { console.warn(e); if (here()) first(e === 'zip' ? LX('Este .zip está dañado o incompleto. Vuelve a descargarlo y pruébalo otra vez.', 'This .zip is damaged or incomplete. Download it again and try once more.') : LX('No he podido leer ese archivo.', 'I could not read that file.')); return; }
    if (!here()) return;
    if (!R.notes.length) return first(LX('Ahí no he encontrado notas. Mira abajo cómo sacarlas de tu app.', 'I found no notes in there. See below how to get them out of your app.'));
    look(R);
  };
  const look = R => {
    const had = new Set(Object.values(S.notes).map(n => n.src).filter(Boolean)), N = R.notes.filter(n => !had.has(brKey(R, n))), old = R.notes.length - N.length, F = new Set();
    for (const n of N) n.folder.split('/').forEach((x, i, a) => x && F.add(a.slice(0, i + 1).join('/')));
    const tb = N.filter(n => n.table).length, fl = R.A.filter(e => !/\.(md|markdown|txt|html?|csv|json|enex|docx|xml|rels)$/i.test(e.path) && !/(^|\/)\./.test(e.path)).length + N.reduce((a, n) => a + (n.path && !R.A.some(e => e.path === n.path) || /\.docx$/i.test(n.path) ? n.files?.length || 0 : 0), 0), tg = new Set(N.flatMap(n => (n.tags || []).map(brTag))).size;
    const nums = [[N.length, LX('nota', 'note'), LX('notas', 'notes')], [F.size, LX('carpeta', 'folder'), LX('carpetas', 'folders')], [R.app === 'Joplin' ? R.A.filter(e => /resources\//.test(e.path)).length : fl, LX('foto o archivo', 'photo or file'), LX('fotos y archivos', 'photos and files')], [tb, LX('tabla', 'table'), LX('tablas', 'tables')], [tg, LX('etiqueta', 'tag'), LX('etiquetas', 'tags')]].filter((x, i) => !i || x[0]);
    const top = R.app || '';
    box.innerHTML = `<p class="br-s">${R.app ? LX(`Vienen de <b>${R.app}</b>.`, `They come from <b>${R.app}</b>.`) : LX('Esto es lo que hay:', 'This is what there is:')}</p><div class="br-n">${nums.map(([n, a, b]) => `<div><b>${n.toLocaleString(LOC())}</b><span>${n === 1 ? a : b}</span></div>`).join('')}</div>
      <div class="br-l">${N.slice().sort((a, b) => (b.u || 0) - (a.u || 0)).slice(0, 5).map(n => `<div>${sv(PI.notes, 17)}<b translate="no">${esc(n.title || LX('Sin título', 'Untitled'))}</b><small translate="no">${esc(n.folder.split('/').pop() || '')}</small></div>`).join('')}${N.length > 5 ? `<div class="mo">${LX(`y ${(N.length - 5).toLocaleString(LOC())} más`, `and ${(N.length - 5).toLocaleString(LOC())} more`)}</div>` : ''}</div>
      <label class="sw br-t"><span><b>${LX('Juntarlo todo en una carpeta', 'Keep it all in one folder')}</b><small>${LX('Así no se mezcla con lo que ya tienes.', 'So it does not mix with what you already have.')}</small></span><input type="checkbox" id="brT"${top ? ' checked' : ''}><i></i></label><input class="inp" id="brN" maxlength="60" value="${esc(top || LX('Importadas', 'Imported'))}" aria-label="${LX('Nombre de la carpeta', 'Name of the folder')}"${top ? '' : ' hidden'}>
      ${old ? `<p class="small">${LX(`${brNum(old, 'nota ya la trajiste', 'notas ya las trajiste')} y no se repite${old === 1 ? '' : 'n'}.`, `${brNum(old, 'note was', 'notes were')} already brought and will not be repeated.`)}</p>` : ''}${R.trash ? `<p class="small">${LX(`${brNum(R.trash, 'estaba', 'estaban')} en la papelera de ${R.app} y no viene${R.trash === 1 ? '' : 'n'}.`, `${brNum(R.trash, 'was', 'were')} in the ${R.app} trash and will be left out.`)}</p>` : ''}
      <div class="act"><button class="btn" id="brX">${LX('Elegir otra cosa', 'Choose something else')}</button><button class="btn pri" id="brG"${N.length ? '' : ' disabled'}>${N.length ? LX(`Traer ${brNum(N.length, 'nota', 'notas')}`, `Bring ${brNum(N.length, 'note', 'notes')}`) : LX('Ya están todas', 'They are all here')}</button></div>`;
    const t = box.querySelector('#brT'), nm = box.querySelector('#brN');
    t.onchange = () => { nm.hidden = !t.checked; if (t.checked) nm.select(); };
    box.querySelector('#brX').onclick = () => first();
    box.querySelector('#brG').onclick = () => make(R, t.checked ? nm.value.split('/').map(brName).filter(Boolean).join('/') : '');
    box.querySelector('#brG').focus();
  };
  const make = async (R, top) => {
    bar(LX('Creando las notas…', 'Creating the notes…'), 0);
    let r;
    try { r = await brMake(R, top, (n, all) => here() && bar(LX(`${n} de ${all}`, `${n} of ${all}`), n / all * 100), () => !here()); } catch (e) { console.warn(e); if (here()) first(LX('Algo ha fallado al crear las notas, y se han quitado las que había.', 'Something failed while creating the notes, and the ones already made were removed.')); return; }
    brDone(r, R, top);
  };
  first();
  if (files?.length) read(files);
  return d;
}
function brDone(r, R, top) {
  const all = () => { DET.clear?.(); findItems(() => { renderSidebar(); if (VW.open) renderView(); if (document.body.classList.contains('lp-open')) renderList(); if (onPhone()) phSync(); }); };
  if (!r) return all();
  closeModal();
  if (typeof closeSettings === 'function') closeSettings();
  all();
  if (r.made.length === 1) openNote(r.made[0]);
  else if (onPhone()) showList(top ? { kind: 'folder', val: S.folders.find(f => f.toLowerCase() === top.toLowerCase()) || top } : { kind: 'all' });
  else openView('books', { f: S.folders.find(f => f.toLowerCase() === top.toLowerCase()) || '' });
  const say = r.made.length === 1 ? LX('1 nota traída', '1 note brought') : LX(`${r.made.length.toLocaleString(LOC())} notas traídas`, `${r.made.length.toLocaleString(LOC())} notes brought`);
  toast(say + (R.left.length ? LX(` · ${brNum(R.left.length, 'archivo no se ha podido traer', 'archivos no se han podido traer')}`, ` · ${brNum(R.left.length, 'file could not be brought', 'files could not be brought')}`) : ''), { label: 'Deshacer', fn: () => { r.undo(); save(); if (!S.notes[cur]) openNote(mkNote(['']).id); if (VW.open) openView('books'); all(); } });
}
/* unos pocos archivos de texto, elegidos uno a uno, no necesitan preguntas */
async function importMd(files) {
  const L = files.filter(f => BR_OK.test(f.name));
  if (!L.length) return toast(LX('Ahí no hay notas', 'There are no notes in there'));
  if (L.length > 30 || L.some(f => f.webkitRelativePath || !/\.(md|markdown|txt)$/i.test(f.name))) return bringDialog(files);
  const R = await brRead(files), r = await brMake(R, '', () => {}, () => false);
  brDone(r, R, '');
}
CMDS.find(c => c.id === 'importmd').run = () => bringDialog();
/* soltar un archivo de notas en cualquier parte de Kerno también vale */
const brHas = e => [...(e.dataTransfer?.items || [])].some(i => i.kind === 'file' && !/^image\//.test(i.type));
addEventListener('dragover', e => { if (brHas(e)) e.preventDefault(); });
addEventListener('drop', async e => {
  if (e.defaultPrevented || !S || !brHas(e) || !$('#mdl').hidden) return;
  e.preventDefault();
  document.body.classList.remove('dropping');
  const L = await brDrop(e.dataTransfer);
  if (L.some(f => f.relPath?.includes('/') || BR_OK.test(f.name))) bringDialog(L);
});
