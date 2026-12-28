/* ---------- la IA no puede con el teléfono ----------
   KernoAI funciona dentro del teléfono, y uno antiguo puede quedarse sin memoria, ir a paso de tortuga o calentarse. Quien mira
   la memoria y la velocidad es src-tauri/src/guard.rs, que cierra el motor en el acto; el calor lo dice Android. Aquí se deja
   apagada y se explica, con la salida que haya: el modelo Rápido si era el Preciso, o seguir sin IA.
   localStorage 'kerno-ai-off' (es de este teléfono, no viaja con las notas): { id, why, at }, y swap si se está cambiando. */
const GDK = 'kerno-ai-off', GD = { hot: 0, hid: 0 };
const gdGet = () => { try { return JSON.parse(localStorage.getItem(GDK)) || null; } catch (e) { return null; } };
const gdSet = o => { try { o ? localStorage.setItem(GDK, JSON.stringify(o)) : localStorage.removeItem(GDK); } catch (e) { /* sin sitio donde apuntarlo */ } };
const GDI = {
  off: '<path d="M12 3.5v8M7 6.6a7.5 7.5 0 1 0 10 0"/>',
  // un teléfono con su termómetro, que es lo que está pasando
  hot: '<path d="M11 21H8.200a2.700 2.700 0 0 1-2.700-2.700V5.700A2.700 2.700 0 0 1 8.200 3h5.600a2.700 2.700 0 0 1 2.700 2.700v1.700M9.800 5.900h2.400"/><g class="gd-t"><path d="M15.700 16.300v-4.200a1.700 1.700 0 0 1 3.400 0v4.200a3 3 0 1 1-3.400 0z"/><path d="M17.400 18.600v-4.200"/><circle cx="17.400" cy="18.600" r="1.300" fill="currentColor" stroke="none"/></g>',
};
const gdHas = id => !!DK.ai?.models.some(m => m.id === id && m.installed);
const gdSize = id => fmtGB(DK.ai?.models.find(m => m.id === id)?.bytes || 0);
const gdBox = (ic, h, p, x, acts) => modal(`<div class="gd"><div class="gd-i ${ic}">${sv(GDI[ic], ic === 'hot' ? 34 : 26)}</div><h2>${h}</h2><p>${p}</p>${x || ''}<div class="act">${acts}</div></div>`);
const gdWhy = (w, lo) => (w === 'slow'
  ? L(`Iba tan despacio que ${lo} hemos apagado para no gastarte la batería.`, 'It was so slow that we turned it off to save your battery.')
  : L(`${lo === 'lo' ? 'Lo' : 'La'} hemos apagado para que tu teléfono no se bloquee.`, 'We turned it off so that your phone does not freeze.'));

/* la ventana que lo explica */
async function gdSay(o = gdGet()) {
  if (!o) return;
  await aiStatus();
  if (o.id === 'avanzado' && DK.ai?.models.some(m => m.id === 'ligero')) {
    const has = gdHas('ligero');
    const d = gdBox('off', L('El modelo Preciso necesita un teléfono más potente', 'The Precise model needs a more powerful phone'), `${gdWhy(o.why, 'lo')} ${L('Prueba con el Rápido: pide la mitad de memoria.', 'Try the Fast one: it needs half the memory.')}`,
      `<div class="gd-l"><div><span><b>${L('Rápido', 'Fast')}</b><small>${has ? L('Ya lo tienes', 'You already have it') : L('Se descarga, mejor con wifi', 'Is downloaded, better on wifi')}</small></span><em>${gdSize('ligero')}</em></div><div><span><b>${L('Preciso', 'Precise')}</b><small>${has ? L('Se elimina', 'Is deleted') : L('Se elimina al terminar', 'Is deleted when it finishes')}</small></span><em>${gdSize('avanzado')}</em></div></div>`,
      `<button class="btn" data-close>${L('Dejar KernoAI apagada', 'Leave KernoAI off')}</button><button class="btn pri" data-gd="swap">${L('Cambiar al Rápido', 'Switch to Fast')}</button>`);
    d.querySelector('[data-gd]').onclick = () => { closeModal(); gdSwap(); };
    return;
  }
  const on = DK.ai?.models.filter(m => m.installed) || [];
  const d = gdBox('off', L('KernoAI necesita un teléfono más potente', 'KernoAI needs a more powerful phone'), `${gdWhy(o.why, 'la')} ${L('Tus notas están a salvo y el resto de Kerno funciona igual.', 'Your notes are safe and the rest of Kerno works as always.')}`, '',
    `${on.length ? `<button class="btn" data-gd="del">${L('Eliminar el modelo y liberar', 'Delete the model and free')} ${fmtGB(on.reduce((s, m) => s + m.bytes, 0))}</button>` : ''}<button class="btn pri" data-close>${L('Entendido', 'Got it')}</button>`);
  const b = d.querySelector('[data-gd]');
  if (b) b.onclick = async () => {
    b.disabled = true;
    for (const m of on) await inv('ai_delete', { id: m.id }).catch(e => toast(kerr(e)));
    gdSet(null); // sin modelo ya no hay nada apagado: es como el primer día
    await aiStatus();
    closeModal();
    DK.redrawAI?.();
    toast(L('Modelo eliminado', 'Model deleted'));
  };
}

/* del Preciso al Rápido. Primero llega el nuevo y luego se borra el otro; si no caben los dos, al revés */
async function gdDone() {
  S.settings.aiModel = 'ligero';
  save();
  await inv('ai_unload').catch(() => {});
  await inv('ai_delete', { id: 'avanzado' }).catch(() => {});
  gdSet(null);
  obGot('ai');
  await aiStatus();
  DK.redrawAI?.();
  toast(L('KernoAI usa ahora el modelo Rápido', 'KernoAI now uses the Fast model'));
}
async function gdSwap() {
  gdSet({ ...(gdGet() || { id: 'avanzado', why: 'memory', at: Date.now() }), swap: 1 });
  await aiStatus();
  if (gdHas('ligero')) return gdDone();
  pillSay('ai');
  const get = () => getModel('ligero');
  try {
    await get().catch(async e => {
      if (!/^nospace/.test(String(e))) throw e;
      await inv('ai_delete', { id: 'avanzado' });
      return get();
    });
    await gdDone();
  } catch (e) {
    const o = gdGet();
    // sin internet se intenta otra vez al volver a abrir Kerno; si se ha cancelado, se olvida
    if (String(e) === 'cancelled') { if (o) gdSet({ ...o, swap: 0 }); } else toast(kerr(e));
  } finally { pill.hidden = true; await aiStatus(); DK.redrawAI?.(); }
}

/* ha ido mal: se apaga y se dice. Con Kerno detrás de otra app Android le quita sitio a cualquiera, así que entonces no cuenta */
const gdBack = () => document.hidden || Date.now() - GD.hid < 1e4;
function gdTrip(id, why) {
  inv('ai_unload').catch(() => {});
  if (gdBack()) return;
  gdSet({ id, why, at: Date.now() });
  gdSay();
}
const gdHot = () => !!GD.hot;
const gdHotSay = () => gdBox('hot', L('Tu teléfono está muy caliente', 'Your phone is very hot'), L('KernoAI se ha parado para que se enfríe. Podrás volver a usarla dentro de unos minutos.', 'KernoAI has stopped so that it cools down. You can use it again in a few minutes.'), '', `<button class="btn pri" data-close>${L('Entendido', 'Got it')}</button>`);
/* lo que dice Android, de 0 (fresco) a 6 (se va a apagar): desde 3 el teléfono ya se está frenando a sí mismo */
function gdHeat(s) {
  if (s >= 3) {
    const was = GD.hot;
    GD.hot = 1;
    if (DK.curReq) { GD.cut = DK.curReq; inv('ai_stop', { req: DK.curReq }).catch(() => {}); if (!was && !document.hidden) gdHotSay(); }
    inv('ai_unload').catch(() => {});
  } else if (s <= 1) GD.hot = 0;
  else if (GD.hot) { clearTimeout(GD.t); GD.t = setTimeout(() => { GD.hot = 0; }, 18e4); }
}

if (DROID) {
  EXT.aiClear = () => gdSet(null);
  EXT.aiOff = id => { const o = gdGet(); return !!o && o.id === id; };
  EXT.aiHot = gdHot;
  // si el modelo ya no está, no hay nada apagado: toca descargar uno
  EXT.aiOffSay = () => { const o = gdGet(); if (!o || !gdHas(o.id)) return false; gdSay(o); return true; };
  /* alrededor de cada petición (aiRun, en desktop.js) */
  EXT.aiAsk = () => { if (gdHot()) { gdHotSay(); throw new Error('guard:hot'); } };
  EXT.aiEnd = (req, model, e) => {
    if (GD.cut === req) { GD.cut = ''; throw new Error('guard:hot'); }
    const w = String(e?.message || e || '').match(/^guard:(\w+)/);
    if (w && w[1] !== 'hot') gdTrip(model, w[1]);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) GD.hid = Date.now(); });
  /* al abrir: ¿se cerró Kerno la última vez con la IA trabajando? Android sabe por qué */
  (async () => {
    const fell = await inv('ai_fell').catch(() => null), h = await droid('health').catch(() => null) || {};
    if (h.heat) gdHeat(h.heat);
    await new Promise(r => { const t = setInterval(() => { if (S && !document.querySelector('#lock:not([hidden]),#onb:not([hidden])')) { clearInterval(t); r(); } }, 150); });
    const o = gdGet();
    if (o?.swap) return gdSwap();
    if (!fell || o) return;
    let k = {};
    try { k = JSON.parse(localStorage.getItem('kerno-ai-fell')) || {}; } catch (e) { /* nada apuntado */ }
    // 2 señal del sistema, 3 sin memoria, 5 fallo, 6 no respondía, 9 gastaba demasiado. Quien la cierra a mano sale con otro número
    const sure = h.front && [2, 3, 5, 6, 9].includes(h.why), again = !h.why && k.id === fell && Date.now() - k.at < 7 * 864e5;
    if (sure || again) { localStorage.removeItem('kerno-ai-fell'); gdSet({ id: fell, why: 'memory', at: Date.now() }); setTimeout(gdSay, 900); }
    else if (!h.why) localStorage.setItem('kerno-ai-fell', JSON.stringify({ id: fell, at: Date.now() }));
  })();
}
/* en Ajustes › KernoAI: que se vea que está apagada y se pueda volver a probar */
EXT.aiOffRow = () => { const o = DROID && gdGet(); return !o || aiModel() || !gdHas(o.id) ? '' : `<div class="dk-card gd-c"><h4>${L('KernoAI está apagada', 'KernoAI is off')}</h4><div class="small">${o.id === 'avanzado' ? L('El modelo Preciso no iba bien en este teléfono.', 'The Precise model did not work well on this phone.') : L('No iba bien en este teléfono.', 'It did not work well on this phone.')}</div><div class="dk-row">${o.id === 'avanzado' ? `<button class="btn sm pri" data-act="gdswap">${L('Cambiar al Rápido', 'Switch to Fast')}</button>` : ''}<button class="btn sm" data-act="gdon">${L('Volver a probar', 'Try again')}</button></div></div>`; };
EXT.act.gdswap = () => { closeModal(); gdSwap(); };
EXT.act.gdon = (b, redraw) => { gdSet(null); redraw(); toast(L('KernoAI está encendida', 'KernoAI is on')); };
