/* ---------- la clase grabada, unida a lo que se escribe ----------
   Mientras se graba, cada trazo se queda con su segundo: { …, r: id del audio, k: segundos }. Al escucharlo, la tinta aparece
   cuando se escribió, y tocando algo escrito se oye lo que se decía en ese momento. El audio es un bloque más del cuaderno,
   ![…](aud:ID) con b.rc = { t: cuándo, pg: [[segundo, hoja]] }, así que se guarda, se cifra y se sincroniza como lo demás. */
const LCI = {
  mic: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  play: '<path d="M8 5.500l10.500 6.500L8 18.500z"/>', pau: '<path d="M8.500 6v12M15.500 6v12"/>',
};
const lcRecs = n => n.blocks.filter(b => b.rc && /\(aud:/.test(b.text)).map(b => ({ b, id: b.text.match(/\(aud:([\w-]+)\)/)[1] })).filter(x => S.assets[x.id]);
const lcSec = R => (R.pau ? R.pau - R.t0 : Date.now() - R.t0) / 1000 - R.off;
async function lcStart() {
  const D = DW;
  if (!D?.nb || D.rec) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Este navegador no puede grabar audio');
  let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast(e.name === 'NotFoundError' ? LX('No encuentro ningún micrófono. Conecta uno y vuelve a intentarlo.', 'I can’t find a microphone. Connect one and try again.') : LX('Kerno no tiene permiso para usar el micrófono. Actívalo en la configuración de privacidad de tu sistema.', 'Kerno is not allowed to use the microphone. Turn it on in your system’s privacy settings.')); }
  if (DW !== D) return st.getTracks().forEach(t => t.stop());
  lcStop();
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', ''].find(m => !m || MediaRecorder.isTypeSupported(m)), rec = new MediaRecorder(st, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : {}), R = { id: uid(), rec, st, C: [], t0: Date.now(), off: 0, pau: 0, pg: [[0, D.nb.P[D.i].id]] };
  rec.ondataavailable = e => e.data.size && R.C.push(e.data);
  rec.start(1000);
  D.rec = R;
  if (D.read) nbRead(0);
  try { navigator.wakeLock?.request('screen').then(l => (D.rec === R ? (R.wl = l) : l.release()), () => 0); } catch (e) { /* la pantalla se apaga como siempre */ }
  R.iv = setInterval(() => { if (lcSec(R) > 3 * 3600) lcEnd(); lcBar(); }, 500);
  lcBar();
}
/* al terminar, el audio queda en el cuaderno */
async function lcEnd() {
  const D = DW, R = D?.rec;
  if (!R) return;
  const s = lcSec(R);
  D.rec = null;
  clearInterval(R.iv);
  R.wl?.release?.();
  await new Promise(r => { R.rec.onstop = r; try { R.rec.stop(); } catch (e) { r(); } setTimeout(r, 1500); });
  R.st.getTracks().forEach(t => t.stop());
  const n = S?.notes[D.nid], blob = new Blob(R.C, { type: R.rec.mimeType || 'audio/webm' });
  if (n && s > 1.5 && blob.size) {
    S.assets[R.id] = { t: 'aud', d: await readURL(blob), mime: blob.type, dur: s, size: blob.size };
    assetsDirty = true;
    n.blocks.push({ id: uid(), text: `![${LX('Clase', 'Class')} · ${fmtDur(s)}](aud:${R.id})`, indent: 0, rc: { t: R.t0, pg: R.pg } });
    stamp(n);
    save();
    if (DW === D) toast(LX('Clase guardada con tus apuntes', 'Class saved with your notes'), { label: LX('Escuchar', 'Listen'), fn: () => DW === D && lcPlay(R.id) });
  }
  if (DW === D) lcBar();
}
/* cada trazo nuevo se queda con su momento; se llama antes de guardarlo */
function lcMark(L) { const R = DW.rec; if (!R || R.pau) return; const was = new Set(DW.L), k = Math.max(0, Math.round(lcSec(R) * 10) / 10); for (const s of L) if (!was.has(s) && !s.r) { s.r = R.id; s.k = k; } }
const lcPage = () => { const R = DW.rec, p = DW.nb.P[DW.i]; if (R && !R.pau && R.pg.at(-1)[1] !== p.id) R.pg.push([Math.round(lcSec(R)), p.id]); };

/* ---------- escuchar ---------- */
function lcPlay(id, at = 0) {
  const D = DW, n = S.notes[D?.nid], x = n && lcRecs(n).find(r => r.id === id);
  if (!x || D.rec) return;
  lcStop();
  const a = S.assets[id], au = new Audio(a.d), Y = { id, au, dur: a.dur || 0, pg: x.b.rc.pg || [], t: at, own: 0 };
  D.lis = Y;
  const tick = () => { if (D.lis !== Y) return; Y.t = au.currentTime; lcFollow(); lcBar(); lcInk(); };
  for (const ev of ['timeupdate', 'play', 'pause', 'seeked']) au.addEventListener(ev, tick);
  au.addEventListener('ended', () => { Y.t = Y.dur; lcBar(); lcInk(); });
  au.playbackRate = Y.v = S.settings.lcv || 1;
  if (at) au.currentTime = at;
  au.play().catch(() => 0);
  if (!D.read) nbRead(1); else dwDraw();
  lcBar();
}
function lcStop() { const D = DW, Y = D?.lis; if (!Y) return; Y.au.pause(); D.lis = null; D.nb.P.forEach(p => { p.c = null; }); lcBar(); dwDraw(); }
/* si se está mirando otra hoja por gusto, no se cambia */
function lcFollow() { const D = DW, Y = D.lis, p = Y.pg.findLast(q => q[0] <= Y.t + 0.2); if (!p || p[1] === Y.at) return; Y.at = p[1]; const i = D.nb.P.findIndex(q => q.id === p[1]); if (i >= 0 && i !== D.i && !Y.au.paused && Date.now() - Y.own > 4000) nbGo(i); }
/* solo se repinta cuando aparece algo nuevo */
const lcSeen = (L, Y) => L.reduce((k, s) => k + (s.r === Y.id && s.k <= Y.t + 0.05), 0);
function lcInk() { const D = DW, Y = D.lis, k = D.nb.P.map((p, i) => lcSeen(i === D.i ? D.L : p.L, Y)).join(); if (k !== Y.key) { Y.key = k; dwDraw(); } }
/* tocar algo escrito mientras se grababa: a ese momento, un poco antes */
function lcTap(x, y) {
  const D = DW, n = S.notes[D.nid], s = (D.lis || D.read) && dwPick(x, y);
  if (!s?.r || !lcRecs(n).some(r => r.id === s.r)) return false;
  const t = Math.max(0, s.k - 3);
  if (D.lis?.id === s.r) { D.lis.au.currentTime = t; D.lis.au.play().catch(() => 0); } else lcPlay(s.r, t);
  return true;
}
/* la píldora de arriba: grabando o escuchando */
function lcBar() {
  const D = DW, el = dwEl.querySelector('.lc');
  if (!el) return;
  const R = D.rec, Y = D.lis, k = R ? 'r' + !!R.pau : Y ? 'y' + Y.au.paused + Y.v : '';
  el.hidden = !k;
  dwEl.classList.toggle('lcon', !!k);
  if (!k) { el._k = ''; return; }
  const B = (c, l, i, t = '') => `<button data-lc="${c}" aria-label="${l}" title="${l}" class="${t}">${i}</button>`;
  if (el._k !== k) {
    el._k = k;
    el.innerHTML = R ? `<i class="${R.pau ? '' : 'on'}"></i><b role="timer"></b><span>${R.pau ? LX('En pausa', 'Paused') : LX('Grabando', 'Recording')}</span>${B('pau', R.pau ? LX('Seguir', 'Resume') : LX('Pausa', 'Pause'), sv(R.pau ? LCI.play : LCI.pau, 20))}${B('end', LX('Terminar', 'Finish'), LX('Terminar', 'Finish'), 'fin')}`
      : `${B('pp', Y.au.paused ? tr('Reproducir') : LX('Pausa', 'Pause'), sv(Y.au.paused ? LCI.play : LCI.pau, 22))}<b role="timer"></b><input type="range" min="0" max="1000" aria-label="${LX('Momento de la clase', 'Point in the class')}"><button data-lc="v" class="v" aria-label="${LX('Velocidad', 'Speed')}">${String(Y.v).replace('.', LANG === 'en' ? '.' : ',')}×</button>${B('x', LX('Dejar de escuchar', 'Stop listening'), sv(PI.x, 19))}`;
  }
  el.querySelector('b').textContent = fmtDur(R ? lcSec(R) : Y.t);
  const i = el.querySelector('input');
  if (i) { const p = Y.dur ? (Y.t / Y.dur) * 100 : 0; if (!i.matches(':active')) i.value = p * 10; i.style.setProperty('--p', p + '%'); i.setAttribute('aria-valuetext', `${fmtDur(Y.t)} / ${fmtDur(Y.dur)}`); }
}
function lcDo(k) {
  const D = DW, R = D.rec, Y = D.lis;
  if (k === 'end') return lcEnd();
  if (k === 'pau') { if (R.pau) { R.off += (Date.now() - R.pau) / 1000; R.pau = 0; R.rec.resume(); } else { R.pau = Date.now(); R.rec.pause(); } return lcBar(); }
  if (k === 'x') return lcStop();
  if (k === 'pp') { if (Y.au.paused) { if (Y.t >= Y.dur - 0.3) Y.au.currentTime = 0; Y.au.play().catch(() => 0); } else Y.au.pause(); return; }
  if (k === 'v') { const V = [1, 1.25, 1.5, 2]; Y.v = V[(V.indexOf(Y.v) + 1) % V.length]; Y.au.playbackRate = Y.v; S.settings.lcv = Y.v; save(); lcBar(); }
}
dwEl.addEventListener('input', e => { const Y = DW?.lis; if (!Y || !e.target.closest('.lc')) return; Y.t = (e.target.value / 1000) * Y.dur; Y.own = 0; try { Y.au.currentTime = Y.t; } catch (x) { /* aún no se puede */ } lcFollow(); lcInk(); lcBar(); });
/* en el menú del cuaderno: grabar y lo grabado */
function lcItems(at) {
  const D = DW, n = D.nb.n, L = lcRecs(n), when = t => new Date(t).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' });
  if (D.rec) return [];
  return [{ label: LX('Grabar la clase', 'Record the class'), ic: LCI.mic, fn: lcStart },
    ...(L.length === 1 ? [{ label: LX('Escuchar la clase', 'Listen to the class') + ' · ' + fmtDur(S.assets[L[0].id].dur), ic: LCI.play, fn: () => lcPlay(L[0].id) }] : L.length ? [{ label: LX('Clases grabadas…', 'Recorded classes…'), ic: LCI.play, n: L.length, fn: () => setTimeout(() => popMenu(at, L.map(x => ({ label: `${when(x.b.rc.t)} · ${fmtDur(S.assets[x.id].dur)}`, ic: LCI.play, fn: () => lcPlay(x.id) }))), 30) }] : [])];
}
