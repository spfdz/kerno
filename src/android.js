/* ---------- la app de Android ----------
   Es la misma Kerno, con su diseño de teléfono. Aquí está lo que en un teléfono se hace de otra manera: los márgenes de las
   barras del sistema, los avisos con Kerno cerrado, la huella, compartir, enlazar con el ordenador y las versiones nuevas.
   Al otro lado está KernoPlugin.kt (src-tauri/gen/android). */
const droid = (what, args = {}) => inv('phone', { what, args });
const FGI = '<path d="M5 11.500a7 7 0 0 1 13.200-3.200M19 12c0 2.500-.300 4.500-1 6.500M8 13a4 4 0 0 1 8-1c0 3.500-.500 6-1.700 8.500M12 12.500c0 3.500-.800 6-2.300 8.200M7.800 16.500c-.200 1-.600 2-1.100 2.800"/>';
if (DROID) EXT.buzz = k => { droid('buzz', { k }).catch(() => {}); }; // la da Android, no la página
const AND = { wait: [], back: 0 };

/* ---------- el QR que enlaza el ordenador con el teléfono: el código de siempre y dónde está ---------- */
const pairQR = i => `KERNO:${i.code}@${i.ip}`;
EXT.pairQR = i => { try { return qrSVG(pairQR(i)); } catch (e) { return ''; } };
/* escanear con la cámara. Lo lee jsQR, que solo se carga al abrirla */
const qrLib = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
async function scanQR() {
  const d = document.createElement('div');
  d.id = 'qrs';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-label', L('Escanear el código', 'Scan the code'));
  d.innerHTML = `<video playsinline muted></video><i></i><p>${L('Apunta al código que enseña el otro dispositivo', 'Point at the code shown on the other device')}</p><button class="btn">${tr('Cancelar')}</button>`;
  document.body.append(d);
  let st = null, on = true;
  const end = () => { on = false; st?.getTracks().forEach(t => t.stop()); d.remove(); }, v = d.querySelector('video'), p = d.querySelector('p');
  return new Promise(async res => {
    const out = r => { if (!on) return; end(); res(r); };
    d.querySelector('button').onclick = () => out(null);
    AND.qr = () => out(null);
    try {
      [st] = await Promise.all([navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }), qrLib()]);
    } catch (e) { out(null); return toast(e?.name === 'NotAllowedError' ? L('Kerno no tiene permiso para usar la cámara. También puedes escribir el código.', 'Kerno is not allowed to use the camera. You can also type the code.') : L('No se ha podido abrir la cámara. También puedes escribir el código.', 'The camera could not be opened. You can also type the code.')); }
    if (!on) return st.getTracks().forEach(t => t.stop());
    v.srcObject = st;
    await v.play().catch(() => {});
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const look = () => {
      if (!on) return;
      if (v.videoWidth) {
        const s = Math.min(v.videoWidth, v.videoHeight), k = Math.min(1, 640 / s);
        c.width = c.height = Math.round(s * k);
        x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, c.width, c.height);
        const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || '', m = /^KERNO:([\w-]+@[\d.]+)$/i.exec(r.trim());
        if (m) return out(m[1]);
        if (r) p.textContent = L('Ese código no es de Kerno', 'That is not a Kerno code');
      }
      setTimeout(look, 120);
    };
    look();
  });
}
EXT.act.synscan = async () => {
  const code = await scanQR();
  if (!code) return;
  const d = modal(`<h2>${tr('Vincular un dispositivo')}</h2><p id="qrm"><span class="dk-spin"></span> ${tr('Buscando el otro dispositivo…')}</p><div class="act"><button class="btn" data-close>${tr('Cancelar')}</button></div>`);
  try {
    const p = await inv('sync_pair_join', { code });
    closeModal();
    toast(`${tr('Dispositivo vinculado')}: ${p.name}`);
    await syncStatus();
    setTimeout(() => settingsDialog('dispositivos'), 200);
  } catch (e) { const m = d.querySelector('#qrm'); if (m) { m.className = 'br-e'; m.textContent = kerr(String(e).replace(/^NET\|/, '')); } }
};

if (DROID) {
  document.documentElement.classList.add('droid');
  const room = r => { const s = document.documentElement.style; s.setProperty('--nsat', (r.top || 0) + 'px'); s.setProperty('--nsab', (r.bottom || 0) + 'px'); };
  const about = droid('about').then(r => { room(r); return r; }).catch(() => ({}));

  /* lo que el sistema dice mientras Kerno está abierto */
  window.__phone = (what, x) => {
    if (what === 'room') room(x);
    else if (what === 'news') news();
    else if (what === 'heat') gdHeat(x.s);
    else if (what === 'install') { if ($('#upS')) { closeModal(); if (x.why !== 'cancelled') toast(L('Android no ha podido instalar la versión nueva', 'Android could not install the new version')); } }
    else if (what === 'front') { AND.back = 0; if (S && DK.sync?.enabled) setTimeout(() => { for (const p of DK.sync?.peers || []) syncWith(p.id, false); }, 700); plan(); }
    // Android puede cerrar Kerno en cualquier momento a partir de aquí: todo guardado, y sin KernoAI ocupando memoria
    else if (what === 'back') { AND.back = 1; if (S) persist().then(plan); if (!EXT.aiBusy?.()) inv('ai_unload').catch(() => {}); }
  };

  /* las barras del sistema, con los iconos que se lean sobre el tema de ahora */
  let dk = null;
  const bars = () => { const v = effDark(); if (v !== dk) { dk = v; droid('bars', { dark: v }).catch(() => {}); } };
  new MutationObserver(bars).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setTimeout(bars, 50));
  setTimeout(bars, 0);

  /* «este ordenador» es aquí este dispositivo */
  const OWN = [[/\b(este|tu) ordenador\b/g, '$1 dispositivo'], [/\bEste ordenador\b/g, 'Este dispositivo'], [/\b(this|your) computer\b/g, '$1 device'], [/\bThis computer\b/g, 'This device'], [/Para ordenadores con/g, 'Para dispositivos con'], [/For computers with/g, 'For devices with']];
  const word = n => { if (n.nodeType === 3) { const t = OWN.reduce((s, [a, b]) => s.replace(a, b), n.data); if (t !== n.data) n.data = t; } else if (n.nodeType === 1 && !n.closest('textarea,[contenteditable],[translate=no]')) n.childNodes.forEach(word); };
  const wm = new MutationObserver(M => { for (const m of M) m.addedNodes.forEach(word); });
  for (const s of ['#mdl', '#toast']) wm.observe($(s), { childList: true, subtree: true });
  new MutationObserver(() => { const p = $('#setp'); if (p && !p._own) { p._own = 1; word(p); wm.observe(p, { childList: true, subtree: true }); } }).observe(document.body, { childList: true });

  /* compartir y copiar los hace Android */
  navigator.share = async ({ title = '', text = '', url = '', files }) => { const f = files?.[0]; await droid('share', f ? { title, name: f.name, b64: await toB64(f) } : { title, text: [text, url].filter(Boolean).join('\n') }); };
  navigator.canShare = () => true;
  try { navigator.clipboard.writeText = t => droid('copy', { text: String(t) }); } catch (e) {}

  /* ---------- Ajustes: fuera lo que es de un ordenador ---------- */
  SET_GROUPS[1][1] = SET_GROUPS[1][1].filter(x => x[0] !== 'rapida');
  for (const id of ['fullscreen']) { const i = CMDS.findIndex(c => c.id === id); if (i >= 0) CMDS.splice(i, 1); }
  const disp = EXT.tab.dispositivos;
  EXT.tab.dispositivos = o => { const h = disp(o), a = h.indexOf('<h3>' + tr('Vincular otro dispositivo')); if (a < 0) return h; const b = h.indexOf('<h3>', a + 4); return h.slice(0, a) + `<h3>${L('Vincular con el ordenador', 'Link with the computer')}</h3>${o.row(L('Escanear el código', 'Scan the code'), `<button class="btn sm pri" data-act="synscan">${L('Escanear', 'Scan')}</button>`, L('En el ordenador: Ajustes › Dispositivos › Mostrar mi código. Los dos en la misma wifi.', 'On the computer: Settings › Devices › Show my code. Both on the same wifi.'))}${o.row(L('Sin la cámara', 'Without the camera'), `<span class="act"><button class="btn sm" data-act="synjoin">${tr('Tengo un código')}</button><button class="btn sm" data-act="synshow">${tr('Mostrar mi código')}</button></span>`)}` + (b > 0 ? h.slice(b) : ''); };
  SET_DESC.dispositivos = 'Tus notas en el móvil y en el ordenador por tu wifi, cifradas y sin cuentas.';
  I18N[SET_DESC.dispositivos] = 'Your notes on your phone and on the computer over your wifi, encrypted and with no accounts.';

  /* ---------- avisos: Kerno deja apuntados los siguientes y Android los da a su hora ----------
     Con las notas cifradas, lo apuntado queda fuera del cifrado: el aviso no dice de qué es. */
  const plan = () => {
    clearTimeout(AND.pt);
    if (!S || !FOUND) return;
    const now = Date.now(), N = [];
    if (S.settings.rm?.on) for (const it of rmItems()) {
      const k = rmKey(it), M = S.rmd || (S.rmd = {});
      if (!M[k]) M[k] = [Math.min(now, S.notes[it.n].updated || now)];
      for (const p of leadPlan(it, rmDef(), M[k][0])) { const at = p.day ? +new Date(new Date(p.at).setHours(9, 0, 0, 0)) : p.at; if (at > now + 2000) N.push({ id: String(hash(k + p.at)), at, ...(vaultKey ? { title: L('Tienes un aviso', 'You have a reminder'), body: L('Desbloquea Kerno para verlo', 'Unlock Kerno to see it'), done: '' } : { title: rmName(it), body: rmWhen(it, at) + (S.notes[it.n]?.lk || S.notes[it.n]?.inbox ? '' : ' · ' + titleOf(S.notes[it.n])), done: it.k === 'task' ? L('Hecha', 'Done') : '' }), k }); }
    }
    N.sort((a, b) => a.at - b.at);
    const L0 = N.slice(0, 60), key = JSON.stringify(L0);
    if (key === AND.plan) return;
    AND.plan = key;
    try { // los de antes también: su aviso puede seguir a la vista
      const was = (JSON.parse(localStorage.getItem('kerno-plan')) || []).filter(([i]) => !L0.some(x => x.id === i)).slice(-150); localStorage.setItem('kerno-plan', JSON.stringify([...was, ...L0.map(x => [x.id, x.k])])); } catch (e) {}
    droid('plan', { next: L0.map(({ k, ...x }) => x) }).catch(() => { AND.plan = ''; });
  };
  const saved = EXT.onSave;
  EXT.onSave = () => { saved?.(); clearTimeout(AND.pt); AND.pt = setTimeout(plan, 2500); };
  /* en vez de estar en marcha, se pide permiso la primera vez */
  const turn = rmTurn;
  rmPhone = async yes => { if (yes && !(await droid('notices', { ask: true }).catch(() => ({}))).ok) { rmCan = false; S.settings.rm = { ...S.settings.rm, on: 0 }; save(); return toast(L('Android no deja que Kerno avise. Se cambia en los ajustes del teléfono, en Kerno › Notificaciones.', 'Android does not let Kerno remind you. You can change it in the settings of the phone, in Kerno › Notifications.')), false; } rmCan = true; const r = await turn(yes); plan(); return r; };
  const avisos = EXT.tab.avisos;
  EXT.tab.avisos = o => avisos(o).replace(/<label class="sw"><span><b>[^<]*<\/b><small>[^<]*<\/small><\/span><input type="checkbox" data-rm="a"[^]*?<\/label>/, '').replace(L('Con un aviso del sistema, aunque la ventana de Kerno esté cerrada: se queda junto al reloj.', 'With a system notification, even with Kerno’s window closed: it stays next to the clock.'), L('Con una notificación, aunque Kerno esté cerrado.', 'With a notification, even with Kerno closed.')).replace(L('Si no tiene hora, al ponerte con el ordenador.', 'If it has no time, when you start using the computer.'), L('Si no tiene hora, a las 9 de la mañana.', 'If it has no time, at 9 in the morning.'));

  /* ---------- lo que llega de fuera: algo compartido, un aviso tocado o una tarea hecha desde el aviso ---------- */
  const news = async () => { let r; try { r = await droid('taken'); } catch (e) { return; } if (r) AND.wait.push(r); bring(); };
  const fileBack = f => new File([Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))], f.name, { type: f.mime });
  async function bring() {
    if (!S || !FOUND || !$('#lock').hidden || !$('#onb').hidden) return;
    while (AND.wait.length) {
      const r = AND.wait.shift();
      let K = {};
      try { K = Object.fromEntries(JSON.parse(localStorage.getItem('kerno-plan')) || []); } catch (e) {}
      for (const a of r.acts || []) if (K[a.id]) rmDo([K[a.id]], a.act);
      if (r.open) K[r.open] ? rmDo([K[r.open]], '') : r.open === 'updated' || openView('today');
      if (r.shared) await take(r.shared);
    }
  }
  async function take(s) {
    const F = (s.files || []).map(fileBack), docs = F.filter(f => BR_OK.test(f.name) && !/^image\//.test(f.type)), own = F.find(f => /\.kerno$/i.test(f.name));
    if (own) { try { return shareImportDialog(JSON.parse(await own.text())); } catch (e) { return toast(L('No se pudo abrir la nota compartida', 'The shared note could not be opened')); } }
    if (docs.length) return bringDialog(docs);
    const url = /^https?:\/\/\S+$/.test(s.text.trim()) ? s.text.trim() : '', host = url ? url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : '';
    const n = s.text.trim() || s.title ? qkNote(url ? `${s.title || host}\n${url}` : s.title && !s.text.startsWith(s.title) ? `${s.title}\n${s.text}` : s.text) : F.length ? mkNote([F.length > 1 ? L('Fotos', 'Photos') : L('Foto', 'Photo')]) : null;
    if (!n) return toast(L('No se ha podido leer lo que has compartido', 'What you shared could not be read'));
    const pics = [];
    for (const f of F) {
      const R = { left: [] }, x = await brAsset({ e: { path: f.name.includes('.') ? f.name : f.name + '.' + (f.type.split('/')[1] || 'bin'), size: f.size, blob: async () => f }, name: f.name }, R);
      if (x) pics.push(x);
    }
    const img = pics.filter(x => /\(img:/.test(x)), rest = pics.filter(x => !/\(img:/.test(x));
    if (n.blocks.length > 1 && !n.blocks.at(-1).text) n.blocks.pop();
    if (img.length) n.blocks.push({ id: uid(), text: img.join(' '), indent: 0 });
    for (const x of rest) n.blocks.push({ id: uid(), text: x, indent: 0 });
    n.blocks.push({ id: uid(), text: '', indent: 0 });
    save();
    openNote(n.id);
    renderSidebar();
    toast(s.lost ? L(`Guardado en Kerno. ${s.lost} no se han podido traer.`, `Saved in Kerno. ${s.lost} could not be brought.`) : L('Guardado en Kerno', 'Saved in Kerno'));
  }
  setInterval(() => { if (S) { AND.seen = 1; bring(); } }, 700);
  news();

  /* ---------- la huella ---------- */
  const bio = { title: () => L('Abrir Kerno', 'Open Kerno'), args: () => ({ title: bio.title(), cancel: L('Usar la contraseña', 'Use the password') }) };
  EXT.onLock = async (el, copy) => {
    if (copy) return;
    const r = await droid('bioReady').catch(() => ({}));
    if (!r.has || !el.querySelector('#lf')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn lkf';
    b.innerHTML = `${sv(FGI, 18)}${L('Usar la huella', 'Use your fingerprint')}`;
    el.querySelector('#lf .btn.pri').after(b);
    const go = async () => { const x = await droid('bioOpen', bio.args()).catch(() => ({})); if (!x.secret) { if (!(await droid('bioReady').catch(() => ({}))).has) b.remove(); return; } const i = el.querySelector('#lp1'); if (!i) return; i.value = x.secret; AND.by = 1; el.querySelector('#lf').requestSubmit(); };
    b.onclick = go;
    // al abrir Kerno sale sola; si se ha bloqueado a mano, espera a que se pida
    if (AND.seen) return;
    document.activeElement?.blur?.();
    go();
  };
  /* recién abierto con la contraseña: se ofrece una vez */
  EXT.opened = async pw => {
    if (AND.by) return void (AND.by = 0);
    const r = await droid('bioReady').catch(() => ({}));
    if (!r.can || r.has || S?.settings.bio === 0) return;
    setTimeout(async () => { const ok = await ask(L('¿Abrir Kerno con la huella?', 'Open Kerno with your fingerprint?'), L('La próxima vez no tendrás que escribir la contraseña. Sigue siendo la que protege tus notas: no la olvides.', 'Next time you will not have to type the password. It is still what protects your notes: do not forget it.'), L('Usar la huella', 'Use my fingerprint')); if (!ok) { S.settings.bio = 0; return save(); } const x = await droid('bioSave', { secret: pw, ...bio.args() }).catch(() => ({})); if (S) { S.settings.bio = x.ok ? 1 : 0; save(); } toast(x.ok ? L('La próxima vez, con la huella', 'Next time, with your fingerprint') : L('No se ha activado la huella', 'The fingerprint was not set up')); }, 700);
  };
  /* en Ajustes › Privacidad. Para ponerla hace falta escribir la contraseña una vez */
  let bioSt = null;
  EXT.bioRow = row => { if (!vaultKey) return ''; if (!bioSt) { droid('bioReady').then(r => { bioSt = r; SETDRAW?.('privacidad'); }).catch(() => {}); return ''; } return bioSt.can || bioSt.has ? row(L('Abrir con la huella', 'Open with your fingerprint'), `<button class="btn sm" data-act="bio">${bioSt.has ? L('Quitar', 'Remove') : L('Activar…', 'Turn on…')}</button>`, L('En vez de escribir la contraseña. La contraseña sigue valiendo.', 'Instead of typing the password. The password still works.')) : ''; };
  EXT.act.bio = async () => {
    if (bioSt?.has) { await droid('bioClear').catch(() => {}); S.settings.bio = 0; save(); bioSt = null; return SETDRAW?.('privacidad'); }
    const d = modal(`<h2>${L('Abrir con la huella', 'Open with your fingerprint')}</h2><p>${L('Escribe tu contraseña una vez para guardarla detrás de la huella.', 'Type your password once to keep it behind your fingerprint.')}</p><form id="pfb">${pwFields(false)}<div class="act"><button type="button" class="btn" data-close>${tr('Cancelar')}</button><button class="btn pri">${L('Seguir', 'Continue')}</button></div></form>`);
    d.querySelector('#pfb').addEventListener('submit', async e => {
      e.preventDefault();
      const pw = d.querySelector('#p1').value;
      try { await openSealed(await readVault(), pw); } catch (x) { d.querySelector('#pe').textContent = tr('Contraseña incorrecta.'); return; }
      closeModal();
      const x = await droid('bioSave', { secret: pw, ...bio.args() }).catch(() => ({}));
      S.settings.bio = x.ok ? 1 : 0; save(); bioSt = null; SETDRAW?.('privacidad');
      toast(x.ok ? L('La próxima vez, con la huella', 'Next time, with your fingerprint') : L('No se ha activado la huella', 'The fingerprint was not set up'));
    });
  };
  EXT.rekeyed = () => { bioSt = null; droid('bioClear').catch(() => {}); if (S) delete S.settings.bio; };

  /* el nombre del teléfono, para reconocerlo en el ordenador */
  about.then(async r => { const s = await syncStatus(); if (s && r.name && /^(Android|localhost|Kerno|Mi ordenador|My computer)?$/i.test(s.name || '')) { await inv('sync_rename', { name: r.name }).catch(() => {}); syncStatus(); } });
  /* la pantalla no se apaga a mitad de un dictado o de una descarga */
  setInterval(() => { const on = !!(DIC?.on || DK.dl || UP.run); if (on !== !!AND.aw) { AND.aw = on; droid('awake', { on }).catch(() => {}); } }, 1000);
  /* el PDF lo elige la página, no el programa */
  EXT.pickPdf = () => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/pdf'; i.onchange = async () => { const f = i.files[0]; if (!f) return res(null); try { res(await inv('pdf_pick_text', { name: f.name.replace(/\.pdf$/i, ''), b64: await toB64(f) })); } catch (e) { toast(kerr(e)); res(null); } }; i.oncancel = () => res(null); i.click(); });
}
css.textContent += `
#qrs{position:fixed;inset:0;z-index:calc(var(--z-top) + 6);background:#000;color:#fff}#qrs video{width:100%;height:100%;object-fit:cover}#qrs i{position:absolute;left:50%;top:44%;width:min(68vw,320px);aspect-ratio:1;border-radius:28px;translate:-50% -50%;box-shadow:0 0 0 100vmax rgba(0,0,0,.5),inset 0 0 0 3px rgba(255,255,255,.92)}#qrs p{position:absolute;left:24px;right:24px;top:calc(var(--sat,0px) + 48px);margin:0;text-align:center;font:600 17px/1.4 var(--sans)}#qrs .btn{position:absolute;left:50%;bottom:calc(var(--sab,0px) + 36px);translate:-50% 0;min-width:150px;background:rgba(255,255,255,.18);border-color:transparent;color:#fff}
.dk-qr{width:min(236px,70%);margin:2px auto 14px}.dk-qr>svg{display:block;width:100%;height:auto;aspect-ratio:1;border-radius:var(--r4);box-shadow:0 0 0 1px var(--line)}
.lkf{display:flex;align-items:center;justify-content:center;gap:9px;width:100%}`;
