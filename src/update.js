/* ---------- versiones nuevas ----------
   Kerno pregunta a GitHub cuál es la última (src-tauri/src/update.rs) y lo enseña con un botón en la barra de arriba. No se
   descarga ni se instala nada hasta que se pulsa. S.settings.upd: avisar; en este ordenador, localStorage 'kerno-up' guarda
   lo último que se supo y, mientras se instala, de qué versión se venía y qué nota estaba abierta. */
const NEWS = /*@ news.json */;
const UP = { v: '', size: 0, news: null, can: true, live: 0, run: '', pc: 0 }, UPT = 12 * 3600e3;
const UPI = '<path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 19.500h14"/>';
const upKeep = () => { try { return JSON.parse(localStorage.getItem('kerno-up')) || {}; } catch (e) { return {}; } };
const upSave = o => { try { localStorage.setItem('kerno-up', JSON.stringify({ ...upKeep(), ...o })); } catch (e) {} };
const upNewer = (a, b) => { const [x, y] = [a, b].map(v => String(v || '').split('.').map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const upMB = n => Math.max(1, Math.round(n / 1e6)) + ' MB';
const upSet = (v, size, news) => { UP.v = v && upNewer(v, EXT.version) ? v : ''; UP.size = size || 0; UP.news = news || null; upDraw(); };

/* el botón de la barra */
const upB = document.createElement('button');
upB.id = 'tbUp';
upB.hidden = true;
$('#tbar .tb-r').prepend(upB);
upB.addEventListener('click', () => upDialog());
function upDraw() {
  const on = !!UP.v && !!S && S.settings.upd !== false;
  upB.hidden = !on;
  if (!on) return;
  const l = L(`Actualizar a Kerno ${UP.v}`, `Update to Kerno ${UP.v}`);
  upB.innerHTML = `${sv(UPI, 16)}<span>${L('Actualizar', 'Update')}</span>`;
  upB.title = l;
  upB.setAttribute('aria-label', l);
}

/* preguntar: sola, sin molestar si no hay internet; desde Ajustes, diciendo lo que pasa */
async function upCheck(auto) {
  if (auto && (!S || S.settings.upd === false || Date.now() - (upKeep().at || 0) < auto)) return;
  try {
    const r = await inv('update_check') || {};
    UP.live = 1;
    UP.store = !!r.store;
    UP.can = r.can !== false;
    upSave({ at: Date.now(), v: r.version || '', size: r.size || 0, news: r.news?.[r.version] || null });
    upSet(r.version, r.size, r.news?.[r.version]);
    return r.store ? 'store' : UP.v ? 'new' : 'last';
  } catch (e) { return 'offline'; }
}

/* ---------- la ventana ---------- */
const upErr = e => ({
  offline: L('No hay conexión, o se ha cortado. Inténtalo dentro de un rato.', 'There is no connection, or it dropped. Try again in a while.'),
  damaged: L('Lo que ha llegado no es igual que lo publicado, así que Kerno no lo ha instalado. Vuelve a intentarlo.', 'What arrived is not the same as what was published, so Kerno did not install it. Try again.'),
  nospace: L('No queda espacio en el disco.', 'There is no space left on the disk.'),
  save: L('No se han podido guardar tus últimos cambios, y Kerno no se cierra sin guardarlos.', 'Your last changes could not be saved, and Kerno does not close without saving them.'),
  allow: L('Android ha abierto sus ajustes: deja que Kerno instale apps, vuelve aquí y pulsa Reintentar.', 'Android has opened its settings: let Kerno install apps, come back and press Try again.'),
}[String(e).trim()] || L('No se ha podido actualizar.', 'It could not be updated.'));
const upList = n => { const a = n?.[LANG === 'en' ? 'en' : 'es']; return a?.length ? `<ul class="up-n">${a.slice(0, 8).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
function upDialog(auto) {
  const v = UP.v;
  if (!v) return;
  const d = modal(`<div class="up"><svg viewBox="0 0 236 236" width="44" height="44" aria-hidden="true"><use href="#logoc"/></svg><h2>${auto ? L(`Ya está aquí Kerno ${esc(v)}`, `Kerno ${esc(v)} is here`) : `Kerno ${esc(v)}`}</h2>${upList(UP.news)}<div id="upS" aria-live="polite"></div><div class="act"></div></div>`);
  const st = d.querySelector('#upS'), act = d.querySelector('.act'), alive = () => d.isConnected && !!d.querySelector('#upS');
  const ask = err => {
    st.innerHTML = err ? `<p class="up-e">${err}</p>` : `<p class="small">${UP.can ? DROID ? L(`${upMB(UP.size)}. Kerno guarda todo y Android la instala. Tus notas se quedan como están.`, `${upMB(UP.size)}. Kerno saves everything and Android installs it. Your notes stay as they are.`) : L(`${upMB(UP.size)}. Kerno guarda todo, se actualiza y se vuelve a abrir en la misma nota.`, `${upMB(UP.size)}. Kerno saves everything, updates and opens again on the same note.`) : L('Descárgala desde la web de Kerno.', 'Download it from the Kerno website.')}</p>`;
    act.innerHTML = `<button class="btn" data-close>${L('Ahora no', 'Not now')}</button><button class="btn pri" id="upGo">${!UP.can ? L('Ir a la descarga', 'Go to the download') : err ? L('Reintentar', 'Try again') : L('Actualizar', 'Update')}</button>`;
    act.querySelector('#upGo').onclick = () => UP.can ? go() : (inv('open_external', { url: 'https://github.com/spfdz/kerno/releases/latest' }), closeModal());
    act.querySelector('#upGo').focus();
  };
  const go = async () => {
    UP.run = v;
    st.innerHTML = `<div class="up-b" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="small" id="upT">${L('Descargando…', 'Downloading…')}</p>`;
    act.innerHTML = `<button class="btn" data-close>${tr('Cancelar')}</button>`;
    try {
      if (!UP.live && await upCheck() === 'offline') throw 'offline';
      await inv('update_get');
      if (!alive()) return;
      act.innerHTML = '';
      st.querySelector('#upT').textContent = L('Guardando tus notas y actualizando…', 'Saving your notes and updating…');
      await upInstall();
    } catch (e) { if (e !== 'cancelled' && alive()) ask(upErr(String(e))); } finally { UP.run = ''; }
  };
  ask();
  // cerrar la ventana a mitad es cancelar la descarga
  const o = new MutationObserver(() => { if (!alive()) { o.disconnect(); if (UP.run) inv('update_cancel'); } });
  o.observe($('#mdl'), { childList: true, subtree: true });
}
/* al entrar: si hay una versión nueva se dice con la ventana, que el botón de la barra se puede pasar por alto y en el teléfono
   no se ve. Nunca encima de otra cosa ni de quien ya está escribiendo, y con «Ahora no» calla tres días. */
const UPW = 3 * 864e5;
function upHello() {
  const k = upKeep();
  if (!UP.v || !S || S.settings.upd === false || UP.busy || UP.run || document.hidden) return;
  if (k.seen === UP.v && Date.now() - (k.seenAt || 0) < UPW) return;
  if (document.querySelector('#mdl:not([hidden]),#pop:not([hidden]),#lock:not([hidden]),#onb:not([hidden]),#setp:not([hidden])') || DIC.on) return;
  upSave({ seen: UP.v, seenAt: Date.now() });
  upDialog(true);
}
const upEnter = () => {
  UP.busy = false;
  clearTimeout(UP.h);
  UP.h = setTimeout(async () => { upHello(); await upCheck(4 * 3600e3); upHello(); }, 1500);
};
for (const t of ['input', 'keydown']) document.addEventListener(t, () => { UP.busy = true; }, true);
// en el teléfono Kerno casi nunca se cierra: volver a él después de un buen rato también es entrar
if (DROID) document.addEventListener('visibilitychange', () => { if (document.hidden) UP.left = Date.now(); else if (S && Date.now() - (UP.left || Date.now()) > 18e5) upEnter(); });
on('update-progress', p => {
  const b = $('#upS .up-b'), pc = p.total ? Math.min(100, Math.round(p.done / p.total * 100)) : 0;
  if (!b) return;
  b.setAttribute('aria-valuenow', pc);
  b.firstElementChild.style.width = pc + '%';
  if ($('#upT')) $('#upT').textContent = pc < 100 ? L(`Descargando… ${upMB(p.done)} de ${upMB(p.total)}`, `Downloading… ${upMB(p.done)} of ${upMB(p.total)}`) : L('Comprobando…', 'Checking…');
});
async function upInstall() {
  if (S) {
    if (editing) commitEdit();
    const back = dropEmpty();
    if (!await persist()) { back(); throw 'save'; }
    clearTimeout(mdT);
    await Promise.race([mdLast(), new Promise(r => setTimeout(r, 2500))]);
  }
  upSave({ from: EXT.version, note: S && !VW.open && mode === 'write' && S.notes[cur] ? cur : '' });
  try { await inv('update_install'); } catch (e) { upSave({ from: '', note: '' }); throw e; }
}

/* ---------- al volver ---------- */
const upNews = () => modal(`<div class="up"><svg viewBox="0 0 236 236" width="44" height="44" aria-hidden="true"><use href="#logoc"/></svg><h2>${L('Novedades de Kerno', 'What is new in Kerno')} ${esc(EXT.version)}</h2>${upList(NEWS[EXT.version])}<div class="act"><button class="btn pri" data-close autofocus>${tr('Listo')}</button></div></div>`);
EXT.upStart = () => {
  S.settings.upd ??= true;
  const k = upKeep();
  if (k.from) {
    upSave({ from: '', note: '' });
    if (upNewer(EXT.version, k.from)) {
      if (S.notes[k.note]) openNote(k.note);
      setTimeout(() => toast(L(`Kerno se ha actualizado a la ${EXT.version}`, `Kerno is now ${EXT.version}`), NEWS[EXT.version] ? { label: L('Novedades', 'What is new'), fn: upNews } : null), 900);
    }
  }
  if (k.v) upSet(k.v, k.size, k.news);
  if (!k.from) upEnter();
  clearInterval(UP.t);
  UP.t = setInterval(() => upCheck(UPT), 3600e3);
};

/* ---------- en Ajustes › Acerca de Kerno ---------- */
EXT.upRows = ({ row, tog }) => row(UP.v ? L(`Hay una versión nueva: ${UP.v}`, `There is a new version: ${UP.v}`) : L('Actualizaciones', 'Updates'), UP.v ? `<button class="btn sm pri" data-act="upgo">${L('Actualizar…', 'Update…')}</button>` : `<button class="btn sm" data-act="upck">${L('Buscar ahora', 'Check now')}</button>`, UP.said || '')
  + tog('upd', L('Avisar de versiones nuevas', 'Tell me about new versions'), L('Un par de veces al día, Kerno pregunta a GitHub cuál es la última. No envía nada tuyo, y no instala nada sin que lo pulses.', 'A couple of times a day, Kerno asks GitHub which one is the latest. It sends nothing of yours, and installs nothing unless you press it.'))
  + (NEWS[EXT.version] ? row(L('Novedades de esta versión', 'What is new in this version'), `<button class="btn sm" data-act="upnw">${L('Ver', 'See')}</button>`) : '');
EXT.act.upgo = () => upDialog();
EXT.act.upnw = () => upNews();
EXT.act.upck = async (b, redraw) => {
  b.disabled = true;
  b.textContent = L('Buscando…', 'Checking…');
  const r = await upCheck();
  UP.said = { last: L(`Tienes la última, la ${EXT.version}.`, `You have the latest, ${EXT.version}.`), offline: upErr('offline'), store: L('Esta copia la actualiza Microsoft Store.', 'This copy is updated by Microsoft Store.') }[r] || '';
  redraw();
  $('#setb :is([data-act=upgo],[data-act=upck])')?.focus();
  if (r === 'new') upDialog();
};
EXT.upd = upDraw;
EXT.upOne = () => (upB.hidden ? [] : [{ label: L(`Actualizar a Kerno ${UP.v}…`, `Update to Kerno ${UP.v}…`), fn: () => setTimeout(upDialog, 0) }]);
CMDS.push({ id: 'update', g: 'Vista', label: 'Buscar versiones nuevas', d: 'Mira si hay un Kerno más nuevo', kw: 'actualizar update version nueva upgrade novedades', gl: '⇡', run: async () => { const r = await upCheck(); r === 'new' ? upDialog() : toast(r === 'last' ? L(`Tienes la última, la ${EXT.version}`, `You have the latest, ${EXT.version}`) : r === 'store' ? L('Esta copia la actualiza Microsoft Store', 'This copy is updated by Microsoft Store') : upErr('offline')); } });
CMDI.update = UPI;
Object.assign(I18N, { 'Buscar versiones nuevas': 'Check for new versions', 'Mira si hay un Kerno más nuevo': 'See if there is a newer Kerno' });
