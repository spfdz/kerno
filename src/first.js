/* ---------- la primera vez: KernoAI y el dictado ----------
   No vienen dentro de Kerno: son unos cuantos cientos de megas que se descargan una vez. Al entrar por primera vez se
   pregunta, con el modelo que va mejor en este equipo ya elegido, para que nadie crea que ya están puestos. */
const OBX = { L: [], pick: {}, off: {} };
const obHere = (es, en) => (DROID ? L(es.replace('*', 'móvil'), en.replace('*', 'phone')) : L(es.replace('*', 'ordenador'), en.replace('*', 'computer')));
const OBT = {
  ai: { name: () => 'KernoAI', ic: () => sv(AIC.agent, 22), what: () => L('Resume, corrige y contesta sobre tus notas.', 'Summarises, fixes and answers about your notes.') },
  voice: { name: () => L('Dictado', 'Dictation'), ic: () => sv(MIC, 22), what: () => L('Hablas y Kerno lo escribe.', 'You speak and Kerno writes it.') },
};
const OBM = {
  ligero: () => [L('Rápido', 'Fast'), L('Contesta enseguida.', 'Answers right away.')],
  avanzado: () => [L('Preciso', 'Precise'), L('Mejor con textos largos.', 'Better with long texts.')],
  'voz-ligera': () => [L('Ligero', 'Light'), L('Escribe mientras hablas.', 'Writes as you speak.')],
  voz: () => [L('Preciso', 'Precise'), obHere('Acierta más. Pide un * potente.', 'More accurate. Needs a strong *.')],
};
/* lo que falta por instalar, y no se está descargando ya porque se eligió en el instalador */
async function obLoad() {
  const [a, v, pa, pv] = await Promise.all([aiStatus(), voiceStatus(), inv('ai_pending').catch(() => null), inv('voice_pending').catch(() => null)]), out = [], busy = obWant();
  if (a?.engine && !a.models.some(m => m.installed) && !pa && !a.downloading && !busy.ai) out.push({ k: 'ai', M: a.models, slow: m => a.ram_gb < m.min_ram_gb });
  if (v?.engine && !v.model && !pv && !busy.voice) out.push({ k: 'voice', M: v.models, slow: () => false });
  for (const x of out) { x.M = [...x.M].sort((m, n) => !!n.recommended - !!m.recommended); if (!x.M.some(m => m.id === OBX.pick[x.k])) OBX.pick[x.k] = x.M[0].id; }
  OBX.L = out;
}
const obList = () => OBX.L.filter(x => uses(x.k));
const obSum = () => obList().filter(x => !OBX.off[x.k]).reduce((s, x) => s + x.M.find(m => m.id === OBX.pick[x.k]).bytes, 0);
function obHTML() {
  const A = obList(), both = A.length > 1;
  return `<div class="obc ob2 ob3" role="dialog" aria-modal="true" aria-labelledby="ob3h"><div class="obs"><h2 id="ob3h">${both ? L('¿Instalamos la IA y el dictado?', 'Shall we install the AI and dictation?') : A[0].k === 'ai' ? L('¿Instalamos la IA?', 'Shall we install the AI?') : L('¿Instalamos el dictado?', 'Shall we install dictation?')}</h2><p>${both ? L('No vienen con Kerno. Se descargan una vez y luego funcionan sin internet.', 'They do not come with Kerno. They download once and then work offline.') : L('No viene con Kerno. Se descarga una vez y luego funciona sin internet.', 'It does not come with Kerno. It downloads once and then works offline.')}</p>
  <div class="obx">${A.map(x => { const t = OBT[x.k], on = !OBX.off[x.k]; return `<section class="obx-c${on ? ' on' : ''}" data-obx="${x.k}"><label class="sw"><span class="obx-i">${t.ic()}</span><span><b>${t.name()}</b><small>${t.what()}</small></span><input type="checkbox" ${on ? 'checked' : ''} aria-label="${L('Instalar', 'Install')} ${t.name()}"><i></i></label>
  <div class="obx-m" role="radiogroup" aria-label="${L('Modelo de', 'Model for')} ${t.name()}">${x.M.map(m => { const [n, d] = OBM[m.id]?.() || [m.name, '']; return `<button type="button" role="radio" data-obm="${m.id}" aria-checked="${m.id === OBX.pick[x.k]}"><span><b>${esc(n)}</b>${m.recommended ? `<em>${L('Recomendado', 'Recommended')}</em>` : ''}<small>${x.slow(m) ? obHere('Puede ir lento en este *.', 'It may be slow on this *.') : esc(d)}</small></span><i>${fmtMB(m.bytes)}</i></button>`; }).join('')}</div></section>`; }).join('')}</div></div>
  <div class="obf"><button class="btn pri" data-ob="get"></button><div class="obx-l"><button class="oblnk" data-ob="back">${tr('Volver')}</button><button class="oblnk" data-ob="later">${L('Ahora no', 'Not now')}</button></div><p class="obx-n">${obHere('Elegidos para este *.', 'Chosen for this *.')} ${DROID ? L('Descárgalos con wifi.', 'Download them on wifi.') : ''} ${L('Se cambian en Ajustes.', 'Change them in Settings.')}</p></div></div>`;
}
function obPaint() {
  const o = $('#onb');
  for (const x of obList()) {
    const s = o.querySelector(`[data-obx="${x.k}"]`), on = !OBX.off[x.k];
    s.classList.toggle('on', on);
    s.querySelector('.obx-m').inert = !on;
    s.querySelectorAll('[data-obm]').forEach(b => b.setAttribute('aria-checked', b.dataset.obm === OBX.pick[x.k]));
  }
  const b = o.querySelector('[data-ob=get]'), n = obSum();
  b.textContent = n ? `${L('Instalar y entrar', 'Install and enter')} · ${fmtMB(n)}` : LX('Entrar en Kerno', 'Enter Kerno');
}
/* lo elegido se apunta en este equipo: si se cierra Kerno a medias, sigue la próxima vez */
const obWant = () => { try { return JSON.parse(localStorage.getItem('kerno-get')) || {}; } catch (e) { return {}; } };
const obKeep = o => { try { Object.keys(o).length ? localStorage.setItem('kerno-get', JSON.stringify(o)) : localStorage.removeItem('kerno-get'); } catch (e) { /* sin sitio donde apuntarlo */ } };
const obGot = k => { const o = obWant(); delete o[k]; obKeep(o); };
async function getAI(id) {
  try {
    await getModel(id);
    S.settings.aiModel = id;
    save();
    toast(L('KernoAI ya funciona', 'KernoAI is ready'));
  } catch (e) { if (String(e) !== 'cancelled') toast(kerr(e)); } finally { pill.hidden = true; await aiStatus(); DK.redrawAI?.(); }
}
async function obGet(w) {
  // primero lo que menos ocupa: se puede empezar a usar antes
  // lo que se cancela se olvida; lo que falla (sin internet, sin sitio) se intenta otra vez al volver a abrir Kerno
  for (const [k, id, go] of [['voice', w.voice, installVoice], ['ai', w.ai, getAI]]) {
    if (!id) continue;
    pillSay(k);
    OBX.stop = false;
    await go(id);
    const M = (k === 'ai' ? DK.ai : await voiceStatus())?.models;
    if (OBX.stop || M?.some(m => m.id === id && m.installed)) obGot(k);
  }
}
const pillSay = k => { pill.hidden = false; pill.dataset.id = k === 'ai' ? k : 'voz'; pill.innerHTML = `<span class="dk-spin"></span> ${k === 'ai' ? 'KernoAI' : tr('Dictado')}`; };
const obCancel = EXT.act.aicancel;
EXT.act.aicancel = (...a) => { OBX.stop = true; return obCancel(...a); };
EXT.first = {
  load: obLoad,
  left: () => obList().length > 0,
  html: obHTML,
  paint: obPaint,
  /* lo que se toca en este paso; devuelve si ya se ha acabado */
  click(e) {
    const b = e.target.closest('[data-obm]'), s = e.target.closest('[data-obx]');
    if (b) { OBX.pick[s.dataset.obx] = b.dataset.obm; obPaint(); return false; }
    if (s) { OBX.off[s.dataset.obx] = !s.querySelector('input').checked; obPaint(); return false; }
    const a = e.target.closest('[data-ob]')?.dataset.ob;
    if (a === 'later') return true;
    if (a !== 'get') return null;
    const w = {};
    obList().forEach(x => { if (!OBX.off[x.k]) w[x.k] = OBX.pick[x.k]; });
    obKeep(w);
    setTimeout(() => obGet(w), 60);
    return true;
  },
};
/* lo que se quedó a medias la última vez */
(async () => {
  const w = obWant();
  if (!w.ai && !w.voice) return;
  await new Promise(r => { const t = setInterval(() => { if (S) { clearInterval(t); r(); } }, 100); });
  const [a, v] = await Promise.all([aiStatus(), voiceStatus()]);
  if (!w.ai || a?.models.some(m => m.id === w.ai && m.installed)) { delete w.ai; obGot('ai'); }
  if (!w.voice || v?.models.some(m => m.id === w.voice && m.installed)) { delete w.voice; obGot('voice'); }
  obGet(w);
})();
